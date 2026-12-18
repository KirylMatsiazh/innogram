import { RequestHandler} from "express";
import { AppError } from "../error/app-error.js";
import { tokenUtil } from "../util/token.util.js";

export const authMiddleware: RequestHandler = (request, response, next) => {
    
    const headers = request.headers.authorization;
    if(headers?.slice(0, 7) !== 'Bearer '){
        throw new AppError(401, 'Missing access token');
    }

    const verifyResult = tokenUtil.verifyAccessToken(
        headers.substring(7, headers.length)
    );

    response.locals.user = {userId: verifyResult.userId};

    next();
    
}