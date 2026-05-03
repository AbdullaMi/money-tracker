import { Router } from 'express';
import { authMiddleware } from '../middleware/auth.middleware';
import { getNetWorth, getAssets, createAsset, updateAsset, deleteAsset } from '../controllers/networth.controller';

const router = Router();
router.use(authMiddleware);

router.get('/',               getNetWorth);
router.get('/assets',         getAssets);
router.post('/assets',        createAsset);
router.put('/assets/:id',     updateAsset);
router.delete('/assets/:id',  deleteAsset);

export default router;
