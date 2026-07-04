import { Router } from 'express';
import { authenticate } from '../middlewares/authenticate';
import { validate } from '../middlewares/validate';
import { workPolicyController } from '../controllers/workPolicy.controller';
import { updateWorkPolicySchema, workPolicyQuerySchema } from '../validators/workPolicy.validator';

const router: Router = Router();
router.use(authenticate);

router.get('/', validate(workPolicyQuerySchema), workPolicyController.get);
router.patch('/', validate(updateWorkPolicySchema), workPolicyController.update);

export default router;
