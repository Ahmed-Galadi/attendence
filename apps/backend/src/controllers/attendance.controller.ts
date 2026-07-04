import { Request, Response, NextFunction } from 'express';
import { attendanceService } from '../services/attendance.service';
import { Role } from '@prisma/client';

export const attendanceController = {
  async checkIn(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.checkIn(req.user!.sub, req.body.note);
      res.status(201).json(record);
    } catch (err) { next(err); }
  },

  async checkOut(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.checkOut(req.user!.sub, req.body.note);
      res.json(record);
    } catch (err) { next(err); }
  },

  async checkInUser(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.checkInForUser(
        req.params.userId,
        req.user!.role as Role,
        req.user!.brandId,
        req.body.note
      );
      res.status(201).json(record);
    } catch (err) { next(err); }
  },

  async markUserAbsent(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.markAbsentForUser(
        req.params.userId,
        req.user!.role as Role,
        req.user!.brandId,
        req.body.note
      );
      res.json(record);
    } catch (err) { next(err); }
  },

  async history(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId, startDate, endDate, page = 1, limit = 30 } = req.query as unknown as {
        userId?: string;
        startDate?: string;
        endDate?: string;
        page?: number;
        limit?: number;
      };
      const data = await attendanceService.getHistory(
        req.user!.sub,
        req.user!.role as Role,
        req.user!.brandId,
        {
          userId,
          startDate: startDate ? new Date(startDate) : undefined,
          endDate: endDate ? new Date(endDate) : undefined,
          page: Number(page),
          limit: Number(limit),
        }
      );
      res.json(data);
    } catch (err) { next(err); }
  },

  async today(req: Request, res: Response, next: NextFunction) {
    try {
      const record = await attendanceService.getTodayStatus(req.user!.sub);
      res.json(record ?? { checkedIn: false });
    } catch (err) { next(err); }
  },
};
