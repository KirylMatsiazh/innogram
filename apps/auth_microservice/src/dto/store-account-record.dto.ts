export interface AccountRecordDTO{
    email: string;
    username: string;
    passwordHash: string | null;
    userId: string;
    provider: 'local' | 'google';
    providerId: string | null;
}