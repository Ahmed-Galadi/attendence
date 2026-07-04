import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { createUserSchema, updateUserSchema, transferUserSchema, userProfileSchema } from '../validators/user.validator';
import { uploadAvatar } from '../middlewares/upload';
import { Role } from '@prisma/client';

const router: Router = Router();
router.use(authenticate);

router.get('/', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER, Role.TIER3_EMPLOYEE), userController.list);
router.get('/:id/profile', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER, Role.TIER3_EMPLOYEE), validate(userProfileSchema), userController.profile);
router.get('/:id', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER, Role.TIER3_EMPLOYEE), userController.getById);
router.post('/', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER), validate(createUserSchema), userController.create);
router.patch('/:id', authorize(Role.TIER1_GLOBAL_ADMIN, Role.TIER2_BRAND_MANAGER), validate(updateUserSchema), userController.update);
// Avatar upload — permission (self / manager / admin) handled in the service.
router.post('/:id/avatar', uploadAvatar, userController.uploadAvatar);
router.post('/:id/transfer', authorize(Role.TIER1_GLOBAL_ADMIN), validate(transferUserSchema), userController.transfer);

export default router;
