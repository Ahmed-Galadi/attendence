import { Router } from 'express';
import { brandController } from '../controllers/brand.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { Role } from '@prisma/client';
import { brandIdSchema, createBrandSchema, updateBrandSchema } from '../validators/brand.validator';

const router: Router = Router();
router.use(authenticate);

router.use(authorize(Role.TIER1_GLOBAL_ADMIN));
router.get('/', brandController.list);
router.get('/:id', validate(brandIdSchema), brandController.getById);
router.post('/', validate(createBrandSchema), brandController.create);
router.patch('/:id', validate(updateBrandSchema), brandController.update);

export default router;
