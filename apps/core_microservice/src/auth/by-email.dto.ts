import { IsEmail, IsNotEmpty } from "class-validator";

export class ByEmailDTO{
    @IsEmail()
    @IsNotEmpty()
    email: string;
}