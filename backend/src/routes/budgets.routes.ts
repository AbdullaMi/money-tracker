import { Router } from 'express';
import { getBudget, setBudget, deleteBudget } from '../controllers/budgets.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/', getBudget);
router.post('/', setBudget);
router.delete('/:id', deleteBudget);

export default router;
