import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';

// Pass one or more roles that are allowed to access the route
export const authorize =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    if (!roles.includes(req.user.role as Role)) {
      res.status(403).json({ message: 'Insufficient permissions' });
      return;
    }

    next();
  };
