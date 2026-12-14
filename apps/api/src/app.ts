import { Controller, Get, INestApplication, Module, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AuthGuard, Public } from './common/auth.js';
import { RateLimitGuard } from './common/rate-limit.js';
import { AppConfig, CONFIG } from './config.js';
import { AdminModule } from './modules/admin.js';
import { AuthModule } from './modules/auth.js';
import { CommunitiesModule } from './modules/communities.js';
import { ModerationModule } from './modules/moderation.js';
import { PostsModule } from './modules/posts.js';
import { ProfilesModule } from './modules/profiles.js';
import { RoundsModule } from './modules/rounds.js';
import { SocialModule } from './modules/social.js';
import { CoreModule } from './supabase.js';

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
    AuthModule,
    AdminModule,
    ProfilesModule,
    CommunitiesModule,
    PostsModule,
    RoundsModule,
    SocialModule,
    ModerationModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: RateLimitGuard },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}

export function configureApp(app: INestApplication): void {
  const config = app.get<AppConfig>(CONFIG);
  // Los tipos de helmet se resuelven distinto según el compilador (local vs. Vercel)
  app.use((helmet as unknown as () => Parameters<INestApplication["use"]>[0])());
  app.enableCors({ origin: config.corsOrigins });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableShutdownHooks();

  const doc = new DocumentBuilder().setTitle('Stream Follows API').setVersion('0.1').addBearerAuth().build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, doc));
}
