import { Router } from 'express';
import { attendanceController } from '../controllers/attendance.controller';
import { authenticate } from '../middlewares/authenticate';
import { validate } from '../middlewares/validate';
import { checkInSchema, checkOutSchema, attendanceQuerySchema, targetAttendanceSchema } from '../validators/attendance.validator';

const router: Router = Router();
router.use(authenticate);

router.get('/today', attendanceController.today);
router.get('/', validate(attendanceQuerySchema), attendanceController.history);
router.post('/check-in', validate(checkInSchema), attendanceController.checkIn);
router.post('/check-out', validate(checkOutSchema), attendanceController.checkOut);
router.post('/users/:userId/check-in', validate(targetAttendanceSchema), attendanceController.checkInUser);
router.post('/users/:userId/absent', validate(targetAttendanceSchema), attendanceController.markUserAbsent);

export default router;
