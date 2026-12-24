import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/requireRole.js';
import { validate } from '../../middleware/validate.js';
import {
  assignPatientSchema,
  patientIdParamSchema,
  patientReportsSchema,
  patientTrendSchema,
} from './doctor.schema.js';
import {
  listPatients,
  listAssignablePatients,
  assignPatient,
  removePatient,
  getPatientReports,
  getPatientTrend,
} from './doctor.controller.js';

const router = Router();

router.use(requireAuth, requireRole('doctor'));

router.get('/patients', listPatients);
router.get('/available-patients', listAssignablePatients);
router.post('/patients', validate(assignPatientSchema), assignPatient);
router.delete('/patients/:patientId', validate(patientIdParamSchema), removePatient);
router.get('/patients/:patientId/reports', validate(patientReportsSchema), getPatientReports);
router.get('/patients/:patientId/trend', validate(patientTrendSchema), getPatientTrend);

export default router;
