import { AppError } from "../error/app-error.js";
import { AccountRecordDTO } from "../dto/store-account-record.dto.js";
import { coreRequest } from "../client/core.client.js";

class UserStore {
    //FIND BY EMAIL
    async findByEmail(email: string): Promise<AccountRecordDTO | null>{
        return coreRequest<AccountRecordDTO>("GET", "/internal/accounts/by-email", {
            query: {email: email}
        });
    }

    //FIND BY PROVIDER
    async findByProvider(
        provider: 'local' | 'google',
        providerId: string
    ): Promise<AccountRecordDTO | null>{
        return coreRequest<AccountRecordDTO>("GET", "/internal/accounts/by-provider", {
            query: {
                provider: provider,
                providerId: providerId
            }
        });
    }

    //FIND BY ID
    async findById(userId: string): Promise<AccountRecordDTO | null>{
        return coreRequest<AccountRecordDTO>("GET", `/internal/accounts/${userId}`, {
            query: {id: userId}
        });
    }

    //CREATE USER
    async create(
        data: {
            email: string,
            username: string,
            passwordHash?: string,
            provider: 'local' | 'google',
            providerId?: string,
            displayName: string,
            birthday?: string, 
            bio?: string,
            avatarUrl?: string,
            isPublic?: boolean
        }
    ): Promise<AccountRecordDTO>{
        const result = await coreRequest<AccountRecordDTO>("POST", "/internal/accounts", {
            body: data
        })

        if(!result){
            throw new AppError(502, "Couldn't create a new user.");
        }
        else{
            return result
        }
    }
}

export const userStore = new UserStore();