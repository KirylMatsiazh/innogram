export class AccountRecord{
    constructor(
        email: string,
        username: string,
        provider: 'local' | 'google' = 'local',
        userId: string,
        passwordHash: string | null = null,
        providerId: string | null = null
    ){
        this.email = email;
        this.username = username;
        this.passwordHash = passwordHash ?? null;
        this.userId = userId;
        this.provider = provider;
        this.providerId = providerId ?? null;
    }

    email: string;
    username: string;
    passwordHash?: string | null;
    userId: string;
    provider: 'local' | 'google';
    providerId: string | null;
}