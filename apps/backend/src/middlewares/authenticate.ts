import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../lib/jwt';
import { prisma } from '../lib/prisma';

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Access token required' });
    return;
  }

  const token = authHeader.slice(7);
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    res.status(401).json({ message: 'Invalid or expired access token' });
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, brandId: true, isActive: true },
    });
    if (!user?.isActive) {
      res.status(401).json({ message: 'User account is unavailable' });
      return;
    }

    req.user = {
      sub: user.id,
      email: user.email,
      role: user.role,
      brandId: user.brandId,
    };
    next();
  } catch (err) {
    next(err);
  }
};
