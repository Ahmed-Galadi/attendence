import { Request, Response, NextFunction } from 'express';
import { analyticsService } from '../services/analytics.service';
import { Role } from '@prisma/client';

export const analyticsController = {
  async me(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await analyticsService.employeeSummary(req.user!.sub);
      res.json(data);
    } catch (err) { next(err); }
  },

  async dashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await analyticsService.adminDashboard(
        req.user!.role as Role,
        req.user!.brandId
      );
      res.json(data);
    } catch (err) { next(err); }
  },

  async groupStats(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await analyticsService.groupAttendanceStats(
        req.params.brandId,
        req.user!.role as Role,
        req.user!.brandId
      );
      res.json(data);
    } catch (err) { next(err); }
  },
};
