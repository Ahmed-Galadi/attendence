import { Request, Response, NextFunction } from 'express';
import { userService } from '../services/user.service';
import { AppError } from '../middlewares/errorHandler';
import { Role } from '@prisma/client';

export const userController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const brandId = req.query.brandId as string | undefined;
      const users = await userService.findAll(
        req.user!.role as Role, req.user!.brandId, brandId
      );
      res.json(users);
    } catch (err) { next(err); }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.findById(
        req.params.id, req.user!.role as Role, req.user!.brandId
      );
      res.json(user);
    } catch (err) { next(err); }
  },

  async profile(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await userService.attendanceProfile(
        req.params.id,
        req.user!.sub,
        req.user!.role as Role,
        req.user!.brandId,
        Number(req.query.days ?? 30)
      );
      res.json(data);
    } catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.create(
        req.body,
        req.user!.role as Role,
        req.user!.brandId
      );
      res.status(201).json(user);
    } catch (err) { next(err); }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.update(
        req.params.id,
        req.body,
        req.user!.role as Role,
        req.user!.brandId
      );
      res.json(user);
    } catch (err) { next(err); }
  },

  async uploadAvatar(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) throw new AppError(400, 'No image uploaded (field name must be "avatar")');
      const user = await userService.setAvatar(
        req.params.id,
        { buffer: req.file.buffer, mimetype: req.file.mimetype },
        req.user!.sub,
        req.user!.role as Role,
        req.user!.brandId
      );
      res.json(user);
    } catch (err) { next(err); }
  },

  async transfer(req: Request, res: Response, next: NextFunction) {
    try {
      const user = await userService.transferBrand(
        req.params.id, req.body.targetBrandId, req.user!.role as Role
      );
      res.json(user);
    } catch (err) { next(err); }
  },
};
