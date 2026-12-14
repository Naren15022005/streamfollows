import { HttpException, HttpStatus, Logger } from '@nestjs/common';

interface DbError {
  code?: string;
  message: string;
}

// Códigos que lanzan las funciones de Postgres → estado HTTP
const RULES: Record<string, HttpStatus> = {
  auth_required: 401,
  not_member: 403,
  banned: 403,
  suspended: 403,
  already_reported: 409,
  group_closed: 409,
  confirmation_required: 400,
  forbidden: 403,
  owner_cannot_leave: 409,
  not_found: 404,
  invalid_invite: 404,
  own_entry: 409,
  comment_first: 409,
  round_closed: 409,
  daily_limit: 429,
  rate_limited: 429,
  invalid_url: 400,
  url_required: 400,
  invalid_target: 400,
  invalid_duration: 400,
  title_too_short: 400,
  comment_too_short: 400,
};

// Códigos de PostgreSQL / PostgREST
const PG: Record<string, [HttpStatus, string]> = {
  '23505': [409, 'already_exists'],
  '23503': [404, 'not_found'],
  '23514': [400, 'invalid_value'],
  '22P02': [400, 'invalid_value'],
  '42501': [403, 'forbidden'],
  PGRST116: [404, 'not_found'],
};

export function toHttpError(error: DbError): HttpException {
  const rule = RULES[error.message];
  if (rule) return new HttpException(error.message, rule);
  const pg = error.code ? PG[error.code] : undefined;
  if (pg) return new HttpException(pg[1], pg[0]);
  // No se filtran detalles internos al cliente
  new Logger('Database').error(`${error.code ?? '?'}: ${error.message}`);
  return new HttpException('internal_error', HttpStatus.INTERNAL_SERVER_ERROR);
}

/** Devuelve data o lanza el error HTTP correspondiente */
export async function unwrap<T = any>(query: PromiseLike<{ data: unknown; error: DbError | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw toHttpError(error);
  return data as T;
}
