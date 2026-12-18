import { Module } from '@nestjs/common';
import { Post as PostEntity } from '../database/entities/post.entity.js'; 
import { PostsController } from './posts.controller.js';
import { PostsService } from './posts.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Profile as ProfileEntity } from '../database/entities/profile.entity.js';
import { User } from '../database/entities/user.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PostEntity, ProfileEntity, User])
  ],
  controllers: [PostsController],
  providers: [PostsService]
})
export class PostsModule {}
