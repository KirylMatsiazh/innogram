import { IsBoolean, IsEmail, IsIn, IsISO8601, IsNotEmpty, IsOptional, IsString, Length, Matches, MaxLength } from "class-validator";

export class CreateAccountDTO{
    @IsNotEmpty()
    @MaxLength(255)
    @IsEmail()
    email: string;

    @IsString()
    @MaxLength(255)
    @IsOptional()
    passwordHash?: string;
    
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    displayName: string;

    @IsBoolean()
    @IsOptional()
    isPublic?: boolean;

    @IsNotEmpty()
    @IsIn(['local', 'google'])
    provider: 'local' | 'google';

    @IsString()
    @IsNotEmpty()
    @IsOptional()
    @MaxLength(255)
    providerId?: string;

    @IsString()
    @IsOptional()
    bio?: string;

    @IsString()
    @MaxLength(500)
    @IsOptional()
    avatarUrl?: string;

    @IsNotEmpty()
    @IsString()
    @Length(3, 50)
    @Matches(/^[a-zA-Z0-9_.]{3,50}$/, {message: "Username must be a combination of letters, digits, _ or ."})
    username: string

    @IsISO8601({ strict: true })
    @IsOptional()
    birthday?: string
}