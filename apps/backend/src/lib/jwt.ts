import jwt, { JwtPayload } from 'jsonwebtoken';
import { config } from '../config/env';

export interface AccessTokenPayload {
  sub: string;       // userId
  email: string;
  role: string;
  brandId: string | null;
}

export interface RefreshTokenPayload {
  sub: string;       // userId
  tokenId: string;   // RefreshToken.id in DB — used for rotation
}

export const signAccessToken = (payload: AccessTokenPayload): string =>
  jwt.sign(payload as object, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiresIn,
  } as jwt.SignOptions);

export const signRefreshToken = (payload: RefreshTokenPayload): string =>
  jwt.sign(payload as object, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn,
  } as jwt.SignOptions);

export const verifyAccessToken = (token: string): AccessTokenPayload =>
  jwt.verify(token, config.jwt.accessSecret) as AccessTokenPayload;

export const verifyRefreshToken = (token: string): RefreshTokenPayload =>
  jwt.verify(token, config.jwt.refreshSecret) as RefreshTokenPayload;
