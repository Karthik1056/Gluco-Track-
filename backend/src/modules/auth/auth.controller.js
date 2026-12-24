import { registerPatient, loginUser } from './auth.service.js';

export async function register(req, res) {
  const result = await registerPatient(req.validated.body);
  return res.status(201).json({ data: result });
}

export async function login(req, res) {
  const result = await loginUser(req.validated.body);
  return res.status(200).json({ data: result });
}

export async function me(req, res) {
  return res.status(200).json({ data: { user: req.user } });
}

export async function logout(_req, res) {
  // Stateless Bearer JWT: client discards token
  return res.status(204).send();
}
