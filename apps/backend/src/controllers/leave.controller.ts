import { Request, Response, NextFunction } from 'express';
import { leaveService } from '../services/leave.service';
import { LeaveStatus, Role } from '@prisma/client';

export const leaveController = {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user!.brandId) {
        res.status(400).json({ message: 'User has no group assigned' });
        return;
      }
      const leave = await leaveService.create(req.user!.sub, req.user!.brandId, {
        ...req.body,
        startDate: new Date(req.body.startDate),
        endDate: new Date(req.body.endDate),
      });
      res.status(201).json(leave);
    } catch (err) { next(err); }
  },

  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as LeaveStatus | undefined;
      const leaves = await leaveService.findAll(
        req.user!.role as Role, req.user!.sub, req.user!.brandId, status
      );
      res.json(leaves);
    } catch (err) { next(err); }
  },

  async review(req: Request, res: Response, next: NextFunction) {
    try {
      const leave = await leaveService.review(
        req.params.id,
        req.user!.sub,
        req.user!.role as Role,
        req.user!.brandId,
        { status: req.body.status, reviewNote: req.body.reviewNote }
      );
      res.json(leave);
    } catch (err) { next(err); }
  },
};
