import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { getInvestments, createInvestment, updateInvestment, deleteInvestment } from '../controllers/investments.controller';

const router = Router();
router.use(authMiddleware);

router.get('/',     getInvestments);
router.post('/',    createInvestment);
router.put('/:id',  updateInvestment);
router.delete('/:id', deleteInvestment);

export default router;
