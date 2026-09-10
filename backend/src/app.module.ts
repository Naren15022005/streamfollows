import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { FirebaseModule } from './modules/firebase/firebase.module';
import { UsersModule } from './modules/users/users.module';
import { PostsModule } from './modules/posts/posts.module';
import { AuthModule } from './modules/auth/auth.module';
import { CommunitiesModule } from './modules/communities/communities.module';
import { CollaborationsModule } from './modules/collaborations/collaborations.module';
import { EventsModule } from './modules/events/events.module';
import { GiphyModule } from './modules/giphy/giphy.module';
import { StickersModule } from './modules/stickers/stickers.module';
import { MediaModule } from './modules/media/media.module';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    FirebaseModule,
    UsersModule,
    PostsModule,
    AuthModule,
    CommunitiesModule,
    CollaborationsModule,
    EventsModule,
    GiphyModule,
    StickersModule,
    MediaModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
