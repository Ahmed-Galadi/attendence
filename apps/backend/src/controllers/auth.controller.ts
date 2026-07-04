import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { config } from '../config/env';

const COOKIE_NAME = 'refresh_token';
const cookieOptions = {
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: 'strict' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const authController = {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const { accessToken, refreshToken, user } = await authService.login(email, password);
      res.cookie(COOKIE_NAME, refreshToken, cookieOptions);
      res.json({ accessToken, user });
    } catch (err) { next(err); }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.[COOKIE_NAME];
      if (!token) { res.status(401).json({ message: 'No refresh token' }); return; }
      const { accessToken, refreshToken } = await authService.refresh(token);
      res.cookie(COOKIE_NAME, refreshToken, cookieOptions);
      res.json({ accessToken });
    } catch (err) { next(err); }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.[COOKIE_NAME];
      if (token) await authService.logout(token);
      res.clearCookie(COOKIE_NAME);
      res.json({ message: 'Logged out' });
    } catch (err) { next(err); }
  },

  async logoutAll(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.logoutAll(req.user!.sub);
      res.clearCookie(COOKIE_NAME);
      res.json({ message: 'All sessions terminated' });
    } catch (err) { next(err); }
  },

  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.getCurrentUser(req.user!.sub);
      res.json({ user });
    } catch (err) { next(err); }
  },

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await authService.updateProfile(req.user!.sub, req.body);
      res.json({ user });
    } catch (err) { next(err); }
  },

  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.changePassword(req.user!.sub, req.body.currentPassword, req.body.newPassword);
      res.json({ message: 'Password changed successfully' });
    } catch (err) { next(err); }
  },
};
