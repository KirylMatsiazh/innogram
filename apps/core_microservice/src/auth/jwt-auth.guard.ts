import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';
import jwt from "jsonwebtoken"
import { IS_PUBLIC_KEY } from './public.decorator.js';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    private jwtSecret: string;

    constructor(
        private readonly reflector: Reflector,
        private readonly configService: ConfigService,
    ) {
        const jwtSecret = this.configService.get<string>('JWT_SECRET');
        if(!jwtSecret){
            throw new Error(`Jwt secret is not set`);
        }

        this.jwtSecret = jwtSecret;
    }

    private verifyToken(token: string): { userId: string }{
        let verifyResult;

        try{
            verifyResult = jwt.verify(
                token,
                this.jwtSecret,
                {
                    algorithms: ['HS256']
                }
            ) 
        }
        catch(error){
            if(error instanceof jwt.TokenExpiredError){
                throw new UnauthorizedException('Access token expired.');
            }
            throw new UnauthorizedException('Invalid access token.');
        }

        if(typeof verifyResult === 'string' || !verifyResult.sub || typeof verifyResult.sub !== 'string'){
            throw new UnauthorizedException('Invalid access token.');
        }

        return {
            userId: verifyResult.sub
        }
    }

    // If the route is public, allow it. Ask Reflector.getAllAndOverride about
    // both the handler and the class.

    // Read the Bearer header.
    // Verify it with HS256, as verifyAccessToken does in auth.

    // Put { userId } on request.user. The user id is the token's sub.

    // Every failure throws UnauthorizedException.

    canActivate(context: ExecutionContext): boolean {

        const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            context.getHandler(), // label on the method?
            context.getClass(),   // label on the whole controller?
        ]);

        if(isPublic){
            return true;
        }

        const request = context.switchToHttp().getRequest();
        const authorization = request.headers.authorization;

        if (!authorization || !authorization.startsWith('Bearer ')) {
            throw new UnauthorizedException('Bearer token is missing.');
        }

        const bearer = authorization.substring(7);

        const { userId } = this.verifyToken(bearer);

        request.user = { userId }

        return true;
    }
}