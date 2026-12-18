import { IsIn, IsNotEmpty, IsString, MaxLength } from "class-validator";

export class ByProviderDTO{
    @IsIn(['local','google'])
    provider: 'local' | 'google';

    @IsNotEmpty()
    @IsString()
    @MaxLength(255)
    providerId: string;
}