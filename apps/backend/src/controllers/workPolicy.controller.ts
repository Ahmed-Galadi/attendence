import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { workPolicyService } from '../services/workPolicy.service';

export const workPolicyController = {
  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const policy = await workPolicyService.getPolicy(
        req.user!.role as Role,
        req.user!.brandId,
        typeof req.query.brandId === 'string' ? req.query.brandId : null
      );
      res.json(policy);
    } catch (err) { next(err); }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const policy = await workPolicyService.updatePolicy(
        req.user!.role as Role,
        typeof req.query.brandId === 'string' ? req.query.brandId : null,
        req.body
      );
      res.json(policy);
    } catch (err) { next(err); }
  },
};
