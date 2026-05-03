import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { getAccounts, createAccount, updateAccount, deleteAccount } from '../controllers/accounts.controller';

const router = Router();
router.use(authMiddleware);

router.get('/',     getAccounts);
router.post('/',    createAccount);
router.put('/:id',  updateAccount);
router.delete('/:id', deleteAccount);

export default router;
