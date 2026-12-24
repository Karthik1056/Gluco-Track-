import { getUserReports, getUserMonthlyTrend } from './reports.service.js';

export async function getReports(req, res) {
  const data = await getUserReports(req.user.id, req.validated.query.date);
  return res.status(200).json({ data });
}

export async function getTrend(req, res) {
  const data = await getUserMonthlyTrend(req.user.id, req.validated.query.month);
  return res.status(200).json({ data });
}
