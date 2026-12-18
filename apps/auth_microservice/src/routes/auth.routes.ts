import { CookieOptions, Router } from "express";
import { type Request, type Response } from 'express';
import { validateBody } from "../middleware/validation.middleware.js";
import { RegisterDTO } from "../dto/register.dto.js";
import { authenticationService } from "../service/authentication.service.js";
import { LoginDTO } from "../dto/login.dto.js";
import { randomBytes } from "node:crypto";
import { clientId, googleClient } from "../config/google.js";
import { AppError } from "../error/app-error.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { authLimiter } from "../middleware/rate-limit.middleware.js";

export const authRouter = Router();

const options: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/auth',
}

function setResponseCookie(response: Response, refreshToken: string): void{
  response.cookie(
    'refresh_token',
    refreshToken,
    {
      ...options,
      maxAge: 7 * 24 * 60 * 60 * 1000, //must match JWT_REFRESH_EXPIRES_IN
    }
  )
}

authRouter.post(
  '/refresh',

  async (req: Request, res: Response) => {
    const refreshToken = req.cookies.refresh_token;
    if(!refreshToken || typeof refreshToken !== 'string'){
      throw new AppError(401, 'Missing refresh token');
    }

    const refreshResponse = await authenticationService.refresh(refreshToken);

    setResponseCookie(res, refreshResponse.refreshToken);
    res.status(200).json({
      message: "Refreshed token successfully.",
      user: refreshResponse.user,
      accessToken: refreshResponse.accessToken
    });
  }
)

authRouter.post(
  '/register',
  authLimiter,

  validateBody(RegisterDTO),

  async (req: Request, res: Response) => {
    const dto = req.body as RegisterDTO;
    await authenticationService.register(dto);
    res.status(201).json({
      message: "User registered successfully"
    });
  }
);

authRouter.post(
  '/login',
  authLimiter,

  validateBody(LoginDTO),

  async (req: Request, res: Response) => {
    const dto = req.body as LoginDTO;
    const response = await authenticationService.login(dto);
    setResponseCookie(res, response.refreshToken);
    res.status(200).json({
      message: "User logged in successfully",
      user: response.user,
      accessToken: response.accessToken
    });
  }
);

authRouter.post(
  '/logout',

  async (req: Request, res: Response) => {
    const refreshToken = req.cookies.refresh_token;
    if(refreshToken && typeof refreshToken === 'string'){
      await authenticationService.logout(refreshToken);
    }

    res.clearCookie('refresh_token', options);
    res.status(200).json({ message: 'Logged out' });
  }
)

authRouter.get(
  '/me',
  authMiddleware,
  async (req, res) => {
    const userId = res.locals.user.userId;

    const user = await authenticationService.getCurrentUser(userId);

    res.json({
      user: user
    });
  }
)

authRouter.get(
  '/google',
  (req, res) => {
    const state = randomBytes(32).toString('hex');
    const url = googleClient.generateAuthUrl({
      scope: ['openid', 'email', 'profile'],
      prompt: 'select_account',
      state: state
    });

    res.cookie('oauth_state', state, {
      ...options,
      maxAge: 10 * 60 * 1000,  //10 minutes
    });

    res.redirect(url);
  }
)

authRouter.get(
  '/google/callback',
  async (req, res) => {
    const {code, error} = req.query;

    if(error){
      throw new AppError(400, 'Google sign in was canceled or denied');
    }

    if(!req.query.state || !req.cookies.oauth_state || req.query.state !== req.cookies.oauth_state){
      throw new AppError(400, 'Invalid or missing OAuth state');
    }
    res.clearCookie('oauth_state', options)

    if(!code || typeof code !== 'string'){
      throw new AppError(400, 'Missing authorisation code');
    }

    try{
      var tokens = (await googleClient.getToken(code)).tokens;
    }
    catch{
      throw new AppError(400, 'Invalid or expired authorization code');
    }

    const idToken = tokens.id_token;
    if(!idToken){
      throw new AppError(502, 'Missing id token');
    } 
    else{
      try{
        var ticket = await googleClient.verifyIdToken({
          idToken: idToken,
          audience: clientId
        })
      }
      catch{
        throw new AppError(401, 'Invalid Google identity token');
      }

    }

    const payload = ticket.getPayload();
    if(!payload || !payload.sub || !payload.email){
      throw new AppError(502, 'Missing or invalid ticket payload');
    }
    if(!payload.email_verified){
      throw new AppError(403, 'Email not verified');
    }

    const result = await authenticationService.signInWithGoogle({ sub: payload.sub, email: payload.email });
    setResponseCookie(res, result.refreshToken);

    res.json({ 
      message: 'Signed in with Google', 
      user: result.user,
      accessToken: result.accessToken
    })
  }
);
