import { Module } from '@nestjs/common';
import { AuthController } from '../auth/auth.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../database/entities/user.entity.js';
import { Account } from '../database/entities/account.entity.js';
import { Profile } from '../database/entities/profile.entity.js';
import { AccountService } from './accounts.service.js';

@Module({
    imports: [TypeOrmModule.forFeature([User, Account, Profile])],
    controllers: [AuthController],
    providers: [AccountService]
})
export class AuthModule {}
