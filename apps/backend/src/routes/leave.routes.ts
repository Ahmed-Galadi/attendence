import { Router } from 'express';
import { leaveController } from '../controllers/leave.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { createLeaveSchema, leaveQuerySchema, reviewLeaveSchema } from '../validators/leave.validator';
import { Role } from '@prisma/client';

const router: Router = Router();
router.use(authenticate);

router.get('/', validate(leaveQuerySchema), leaveController.list);
router.post('/', validate(createLeaveSchema), leaveController.create);
router.patch(
  '/:id/review',
  authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER),
  validate(reviewLeaveSchema),
  leaveController.review
);

export default router;
