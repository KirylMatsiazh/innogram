import { Module } from '@nestjs/common';
import { Post as PostEntity } from '../database/entities/post.entity.js'; 
import { PostsController } from './posts.controller.js';
import { PostsService } from './posts.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Profile as ProfileEntity } from '../database/entities/profile.entity.js';
import { User } from '../database/entities/user.entity.js';
import { AssetsModule } from '../assets/assets.module.js';
import { PostAsset } from '../database/entities/post-asset.entity.js';
import { Asset } from '../database/entities/asset.entity.js';
import { ProfileFollow } from '../database/entities/profile-follow.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([PostEntity, ProfileEntity, User, PostAsset, Asset, ProfileFollow]),
    AssetsModule
  ],
  controllers: [PostsController],
  providers: [PostsService]
})
export class PostsModule {}
