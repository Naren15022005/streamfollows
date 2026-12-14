import 'reflect-metadata';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { AppModule, configureApp } from '../src/app.js';
import { toHttpError } from '../src/common/errors.js';

let app: INestApplication;
const http = () => request(app.getHttpServer());

before(async () => {
  process.loadEnvFile('.env');
  app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  await app.init();
});
after(() => app.close());

test('health responde sin sesión', async () => {
  await http().get('/health').expect(200, { status: 'ok' });
});

test('las rutas privadas exigen sesión', async () => {
  await http().get('/auth/me').expect(401);
  await http().post('/communities').send({ name: 'Prueba' }).expect(401);
  await http().get('/admin/overview').expect(401);
  await http().delete('/auth/me').send({ password: 'x', confirm: 'x' }).expect(401);
});

test('un token inválido se rechaza, incluso en rutas públicas', async () => {
  await http().get('/communities').set('Authorization', 'Bearer falso').expect(401);
});

test('se validan las entradas', async () => {
  await http().post('/auth/register').send({ email: 'x', password: '1', username: '!' }).expect(400);
  await http().post('/auth/login').send({ email: 'a@b.co', password: 'x', role: 'admin' }).expect(400);
  await http().get('/communities?limit=500').expect(400);
});

test('lee comunidades reales de Supabase', async () => {
  const res = await http().get('/communities').expect(200);
  assert.ok(Array.isArray(res.body));
});

test('los errores de la base se traducen', () => {
  assert.equal(toHttpError({ message: 'comment_first' }).getStatus(), 409);
  assert.equal(toHttpError({ message: 'x', code: '23505' }).getStatus(), 409);
  assert.equal(toHttpError({ message: 'detalle interno', code: 'XX000' }).message, 'internal_error');
});

test('el acceso limita los intentos por IP', async () => {
  let status = 0;
  for (let i = 0; i < 12; i++) status = (await http().post('/auth/refresh').send({})).status;
  assert.equal(status, 429);
});
