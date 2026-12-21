import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/typeorm.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { PostsModule } from './posts/posts.module.js';
import { CommentsModule } from './comments/comments.module.js';
import { ChatsModule } from './chats/chats.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/jwt-auth.guard.js';
import { AssetsModule } from './assets/assets.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({envFilePath: [
      '../../.env',
      '.env',
    ],
    isGlobal: true,}),
    ThrottlerModule.forRoot([{
      ttl: 60000, // 60 seconds
      limit: 100,  // max 100 requests per IP per minute
    }]),
    DatabaseModule,
    AuthModule,
    UsersModule,
    PostsModule,
    CommentsModule,
    ChatsModule,
    NotificationsModule,
    AssetsModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { 
      provide: APP_GUARD,
      useClass: ThrottlerGuard
    },
    {
        provide: APP_GUARD,
        useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}