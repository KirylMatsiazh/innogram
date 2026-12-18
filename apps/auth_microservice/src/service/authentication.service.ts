import { randomUUID } from "node:crypto";
import { LoginDTO } from "../dto/login.dto.js";
import { RegisterDTO } from "../dto/register.dto.js";
import { AppError } from "../error/app-error.js";
import { userStore } from "../store/user.store.js";
import { passwordUtil } from "../util/password.util.js";
import { tokenUtil } from "../util/token.util.js";
import { AuthResultDTO } from "../dto/auth-result.dto.js";
import { sessionStore } from "../store/session.store.js";
//TODO: must not use dto's inside service

const dummyHash = await passwordUtil.hashPassword('random-string');

async function buildAuthResult(account: { userId: string; email: string; username: string }): Promise<AuthResultDTO> {
    const refreshToken = tokenUtil.createRefreshToken(account.userId);

    await sessionStore.save(refreshToken.tokenId, account.userId, refreshToken.expiresAt)

    return {
        user: { // account will hold a full user info including password hash, so not returning raw account
            email: account.email,
            username: account.username,
            id: account.userId
        },
        accessToken: tokenUtil.createAccessToken(account.userId),
        refreshToken: refreshToken.token
    }
}

class AuthenticationService{

    async register(dto: RegisterDTO): Promise<void> {
        if(await userStore.findByEmail(dto.email)){
            throw new AppError(409, `Account with ${dto.email} email already exists.`);
        }

        const passwordHash = await passwordUtil.hashPassword(dto.password);

        await userStore.create({
            email: dto.email,
            username: dto.username,
            passwordHash: passwordHash,
            provider: 'local',
            displayName: dto.displayName ?? dto.username,
            birthday: dto.birthday,
            bio: dto.bio,
            avatarUrl: dto.avatarUrl,
            isPublic: dto.isPublic
        });
    }

    async login(dto: LoginDTO): Promise<AuthResultDTO>{
        const user = await userStore.findByEmail(dto.email);

        const hashToCompare = user?.passwordHash ?? dummyHash;
        const compareResult = await passwordUtil.comparePassword(dto.password, hashToCompare);

        if(!user || !user.passwordHash || !compareResult){
            throw new AppError(401, "Invalid credentials");
        }

        return buildAuthResult(user);
    }

    async refresh(refreshToken: string): Promise<AuthResultDTO>{
        const verifyRes = tokenUtil.verifyRefreshToken(refreshToken);

        const sessionTerminationRes = await sessionStore.remove(verifyRes.tokenId);
        if(!sessionTerminationRes){
            throw new AppError(401, 'Invalid refresh token.');
        }

        const targetUser = await userStore.findById(verifyRes.userId);
        if(!targetUser){
            throw new AppError(401, 'Invalid refresh token.');
        }

        return buildAuthResult({
            userId: targetUser.userId,
            email: targetUser.email,
            username: targetUser.username
        })

    }

    async logout(refreshToken: string): Promise<void>{
        let verifyRes: {
            userId: string;
            tokenId: string;
        }

        try{
            verifyRes = tokenUtil.verifyRefreshToken(refreshToken);
        }
        catch{
            return;
        }

        await sessionStore.remove(verifyRes.tokenId);
    }

    async getCurrentUser(userId: string):
    Promise<{id: string, email: string, username: string}>
    {
        const record = await userStore.findById(userId);
        if(!record){
            throw new AppError(401, "Current user not found.")
        }

        return {
            id: record.userId,
            email: record.email,
            username: record.username
        }
    }

    //-------------------------GOOGLE---------------------------------

    async signInWithGoogle(signInData: {sub: string, email: string}): Promise<AuthResultDTO>{
        const lowerCaseEmail = signInData.email.toLowerCase();
        const googleUser = await userStore.findByProvider('google', signInData.sub);

        if(googleUser){
            return buildAuthResult(googleUser);
        }
        if(await userStore.findByEmail(lowerCaseEmail)){
            throw new AppError(409, 'An account with this email already exists. Sign in with your password.')
        }

        const username = lowerCaseEmail.split('@')[0].replace(/[^a-zA-Z0-9_.]/g, '').substring(0, 20) + `_${randomUUID().slice(0, 6)}`;
        const newUser = await userStore.create({
            email: lowerCaseEmail,
            username: username,
            provider: 'google',
            providerId: signInData.sub,
            displayName: username
        }) 

        return buildAuthResult(newUser);
        
    }
}

export const authenticationService = new AuthenticationService();