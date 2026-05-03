import { Router } from 'express';
import { getMonthlyReport, getYearlyReport, getDashboardSummary } from '../controllers/reports.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

router.use(authMiddleware);

router.get('/monthly', getMonthlyReport);
router.get('/yearly', getYearlyReport);
router.get('/summary', getDashboardSummary);

export default router;
