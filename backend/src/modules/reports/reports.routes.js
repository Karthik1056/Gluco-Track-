import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/requireRole.js';
import { validate } from '../../middleware/validate.js';
import { reportsQuerySchema, trendQuerySchema } from './reports.schema.js';
import { getReports, getTrend } from './reports.controller.js';

const router = Router();

router.use(requireAuth, requireRole('patient'));

router.get('/', validate(reportsQuerySchema), getReports);
router.get('/trend', validate(trendQuerySchema), getTrend);

export default router;
