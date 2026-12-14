import { Controller, Get, INestApplication, Module, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import helmet from 'helmet';
import { AuthGuard, Public } from './common/auth';
import { AppConfig, CONFIG } from './config';
import { AuthModule } from './modules/auth';
import { CommunitiesModule } from './modules/communities';
import { ModerationModule } from './modules/moderation';
import { PostsModule } from './modules/posts';
import { ProfilesModule } from './modules/profiles';
import { RoundsModule } from './modules/rounds';
import { CoreModule } from './supabase';

@Controller('health')
class HealthController {
  @Public() @Get()
  check() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    CoreModule,
    ThrottlerModule.forRoot([{ limit: 120, ttl: 60_000 }]),
    AuthModule,
    ProfilesModule,
    CommunitiesModule,
    PostsModule,
    RoundsModule,
    ModerationModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}

export function configureApp(app: INestApplication): void {
  const config = app.get<AppConfig>(CONFIG);
  app.use(helmet());
  app.enableCors({ origin: config.corsOrigins });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableShutdownHooks();

  const doc = new DocumentBuilder().setTitle('Stream Follows API').setVersion('0.1').addBearerAuth().build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, doc));
}
