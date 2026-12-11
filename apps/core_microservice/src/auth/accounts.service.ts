import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { CreateAccountDTO } from "./create-account.dto.js";
import { DataSource, FindOptionsWhere, QueryFailedError } from "typeorm";
import { User } from "../database/entities/user.entity.js";
import { Account } from "../database/entities/account.entity.js";
import { Profile } from "../database/entities/profile.entity.js";
import { AccountRecord } from "./AccountRecord.js"

@Injectable()
export class AccountService{
    private dataSource: DataSource;

    constructor(dataSource: DataSource){
        this.dataSource = dataSource;
    }

    private toRecord(account: Account, profile: Profile): AccountRecord{
        if(account.provider !== 'local' && account.provider !== 'google'){
            throw new BadRequestException("Invalid provider.");
        }
        return new AccountRecord(
            account.email,
            profile.username,
            account.provider,
            account.user.id,
            account.passwordHash ?? null,
            account.providerId ?? null,
        )
    }

    async findRecord(where: FindOptionsWhere<Account>): Promise<AccountRecord>{
        const account = await this.dataSource.manager.findOne(
            Account,
            {
                where: where,
                relations: {user: true}
            }
        );
        if(!account){
            throw new NotFoundException('Account not found.');
        }
        const profile = await this.dataSource.manager.findOne(
            Profile,
            {
                where: {user: {id: account.user.id}}
            }
        );
        if(!profile){
            throw new Error('No profile linked to the account.')
        }
        return this.toRecord(account, profile);
    }

    async findByEmail(email: string){
        return await this.findRecord({email: email});
    }

    async findByProvider(provider: string, providerId: string){
        return await this.findRecord({
            provider: provider,
            providerId: providerId
        })
    }

    async findById(userId: string){
        return await this.findRecord({user: {id: userId}});
    }

    async create(dtoData: CreateAccountDTO): Promise<AccountRecord>{
        if((!dtoData.providerId && dtoData.provider === 'google') || (dtoData.provider === 'local' && !dtoData.passwordHash)){
            throw new Error('Invalid or missing provider.');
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
                        isPublic: dtoData.isPublic
                    }
                );
                await manager.save(profile);

                return this.toRecord(account, profile);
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