import { Request, Response, NextFunction } from 'express';
import { brandService } from '../services/brand.service';

export const brandController = {
  async list(_req: Request, res: Response, next: NextFunction) {
    try { res.json(await brandService.findAll()); } catch (err) { next(err); }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try { res.json(await brandService.findById(req.params.id)); } catch (err) { next(err); }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    try { res.status(201).json(await brandService.create(req.body)); } catch (err) { next(err); }
  },

  async update(req: Request, res: Response, next: NextFunction) {
    try { res.json(await brandService.update(req.params.id, req.body)); } catch (err) { next(err); }
  },
};
