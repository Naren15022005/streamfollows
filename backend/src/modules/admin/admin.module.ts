import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { UsersModule } from '../users/users.module';
import { PostsModule } from '../posts/posts.module';
import { CollaborationsModule } from '../collaborations/collaborations.module';

@Module({
  imports: [UsersModule, PostsModule, CollaborationsModule],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}
