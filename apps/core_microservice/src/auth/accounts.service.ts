import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { CreateAccountDTO } from "./create-account.dto.js";
import { DataSource, QueryFailedError } from "typeorm";
import { User } from "../database/entities/user.entity.js";
import { Account } from "../database/entities/account.entity.js";
import { Profile } from "../database/entities/profile.entity.js";

@Injectable()
export class AccountService{
    private dataSource: DataSource;

    constructor(dataSource: DataSource){
        this.dataSource = dataSource;
    }

    async create(dtoData: CreateAccountDTO): Promise<{
        userId: string;
        email: string;
        username: string;
        passwordHash: string | null;
        provider: string;
        providerId: string | null;
    }>{
        if((!dtoData.providerId && dtoData.provider === 'google') || (dtoData.provider === 'local' && !dtoData.passwordHash)){
            throw new BadRequestException();
        }

        try{
            return await this.dataSource.transaction(async (manager) => {
                const user = manager.create(
                    User,
                    {
                        updatedAt: new Date()
                    }
                );
                await manager.save(user);

                const account = manager.create(
                    Account,
                    {   
                        user: user,
                        createdBy: user,
                        updatedAt: new Date(),
                        email: dtoData.email,
                        passwordHash: dtoData.passwordHash,
                        provider: dtoData.provider,
                        providerId: dtoData.providerId
                    }
                );
                await manager.save(account);

                const profile = manager.create(
                    Profile,
                    {
                        user: user,
                        createdBy: user,
                        updatedAt: new Date(),
                        username: dtoData.username,
                        displayName: dtoData.displayName,
                        birthday: dtoData.birthday,
                        bio: dtoData.bio,
                        avatarUrl: dtoData.avatarUrl,
                    }
                );
                await manager.save(profile);

                return {
                    userId: user.id,
                    email: account.email,
                    username: profile.username,
                    passwordHash: account.passwordHash,
                    provider: account.provider,
                    providerId: account.providerId
                };
            }
        
        )}
        catch (error) {
            if (error instanceof QueryFailedError && error.driverError?.code === '23505') {
                throw new ConflictException('Email or username already in use');
            }
            throw error;
        }
    }
}