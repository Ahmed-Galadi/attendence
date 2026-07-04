import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { Role } from '@prisma/client';

const router: Router = Router();
router.use(authenticate);

// Personal summary — any authenticated user.
router.get('/me', analyticsController.me);

// Workforce dashboard — managers and global admins only.
router.get(
  '/dashboard',
  authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER),
  analyticsController.dashboard
);

// Group attendance stats — global admins any group, group admins only their own.
router.get(
  '/groups/:brandId',
  authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER),
  analyticsController.groupStats
);

export default router;
