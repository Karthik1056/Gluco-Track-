import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/requireRole.js';
import { validate } from '../../middleware/validate.js';
import {
  listReadingsSchema,
  getReadingSchema,
  createReadingSchema,
  updateReadingSchema,
  deleteReadingSchema,
} from './readings.schema.js';
import { list, getOne, create, update, remove } from './readings.controller.js';

const router = Router();

router.use(requireAuth, requireRole('patient'));

router.get('/', validate(listReadingsSchema), list);
router.get('/:id', validate(getReadingSchema), getOne);
router.post('/', validate(createReadingSchema), create);
router.put('/:id', validate(updateReadingSchema), update);
router.delete('/:id', validate(deleteReadingSchema), remove);

export default router;
