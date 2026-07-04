import { Router } from 'express';
import { chatController } from '../controllers/chat.controller';
import { authenticate } from '../middlewares/authenticate';
import { validate } from '../middlewares/validate';
import {
  chatMessagesSchema,
  createDirectMessageSchema,
  sendMessageSchema,
} from '../validators/chat.validator';

const router: Router = Router();
router.use(authenticate);

router.get('/rooms', chatController.rooms);
router.get('/users', chatController.directMessageCandidates);
router.get('/rooms/:roomId/messages', validate(chatMessagesSchema), chatController.messages);
router.post('/rooms/:roomId/messages', validate(sendMessageSchema), chatController.sendMessage);
router.post('/dm', validate(createDirectMessageSchema), chatController.createDM);

export default router;
