import { Request, Response, NextFunction } from 'express';
import { chatService } from '../services/chat.service';
import { Role } from '@prisma/client';

export const chatController = {
  async rooms(req: Request, res: Response, next: NextFunction) {
    try {
      const rooms = await chatService.getRoomsForUser(req.user!.sub);
      res.json(rooms);
    } catch (err) { next(err); }
  },

  async directMessageCandidates(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await chatService.getDirectMessageCandidates(req.user!.sub));
    } catch (err) { next(err); }
  },

  async messages(req: Request, res: Response, next: NextFunction) {
    try {
      const page = Number(req.query.page ?? 1);
      const limit = Number(req.query.limit ?? 50);
      const data = await chatService.getMessages(req.params.roomId, req.user!.sub, page, limit);
      res.json(data);
    } catch (err) { next(err); }
  },

  async sendMessage(req: Request, res: Response, next: NextFunction) {
    try {
      const message = await chatService.sendMessage(
        req.params.roomId, req.user!.sub, req.body.content, req.user!.role as Role
      );
      res.status(201).json(message);
    } catch (err) { next(err); }
  },

  async createDM(req: Request, res: Response, next: NextFunction) {
    try {
      const room = await chatService.createDirectRoom(
        req.user!.sub,
        req.body.targetUserId,
        req.user!.role as Role
      );
      res.status(201).json(room);
    } catch (err) { next(err); }
  },
};
