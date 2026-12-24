import {
  listReadings,
  getReadingById,
  createReading,
  updateReading,
  deleteReading,
} from './readings.service.js';

export async function list(req, res) {
  const result = await listReadings(req.user.id, req.validated.query);
  return res.status(200).json(result);
}

export async function getOne(req, res) {
  const reading = await getReadingById(req.user.id, req.validated.params.id);
  return res.status(200).json({ data: reading });
}

export async function create(req, res) {
  const reading = await createReading(req.user.id, req.validated.body);
  return res
    .status(201)
    .location(`/api/v1/readings/${reading.id}`)
    .json({ data: reading });
}

export async function update(req, res) {
  const reading = await updateReading(req.user.id, req.validated.params.id, req.validated.body);
  return res.status(200).json({ data: reading });
}

export async function remove(req, res) {
  await deleteReading(req.user.id, req.validated.params.id);
  return res.status(204).send();
}
