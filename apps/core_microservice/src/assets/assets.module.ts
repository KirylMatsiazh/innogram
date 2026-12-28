import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Asset } from '../database/entities/asset.entity.js';
import { AssetsController } from './assets.controller.js';
import { AssetsService } from './assets.service.js';
import { ConfigModule, ConfigType } from '@nestjs/config';
import assetsConfig from './assets.config.js';
import { MulterModule } from '@nestjs/platform-express';
import { User } from '../database/entities/user.entity.js';
import { PostAsset } from '../database/entities/post-asset.entity.js';

@Module({
  imports: [
    ConfigModule.forFeature(assetsConfig),

    MulterModule.registerAsync({
      imports: [ConfigModule.forFeature(assetsConfig)],
      inject: [assetsConfig.KEY],
      useFactory: (config: ConfigType<typeof assetsConfig>) => ({
        limits: {
          fileSize: config.maxFileSize,
        },
      }),
    }),

    TypeOrmModule.forFeature([Asset, User, PostAsset])
  ],
  exports: [AssetsService],
  controllers: [AssetsController],
  providers: [AssetsService]
})
export class AssetsModule {}
