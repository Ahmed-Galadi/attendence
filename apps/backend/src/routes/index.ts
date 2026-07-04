import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import brandRoutes from './brand.routes';
import attendanceRoutes from './attendance.routes';
import leaveRoutes from './leave.routes';
import chatRoutes from './chat.routes';
import analyticsRoutes from './analytics.routes';
import workPolicyRoutes from './workPolicy.routes';

const router: Router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/brands', brandRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/leave', leaveRoutes);
router.use('/chat', chatRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/work-policies', workPolicyRoutes);

export default router;
