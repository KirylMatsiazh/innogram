import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { timingSafeEqual } from "crypto";
import { Request } from "express";

@Injectable()
export class ApiKeyGuard implements CanActivate{

    private internalApiKey: string;

    constructor(private readonly configService: ConfigService){
        this.configService = configService;
        try{
            this.internalApiKey = this.configService.getOrThrow('INTERNAL_API_KEY');
        }
        catch{
            throw new Error('INTERNAL_API_KEY is not set');
        }
    }

    canActivate(context: ExecutionContext): boolean{
        const request = context.switchToHttp().getRequest<Request>();
        const key = request.get('x-internal-key');
        if(!key || typeof key !== 'string' || !timingSafeEqual(Buffer.from(key), Buffer.from(this.internalApiKey))){
            throw new UnauthorizedException('Internal key is missing or invalid.');
        }

        return true;
    }

}