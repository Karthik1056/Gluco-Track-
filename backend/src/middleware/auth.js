import { query } from '../config/db.js';
import { unauthorized } from '../utils/errors.js';
import { verifyAccessToken } from '../utils/jwt.js';

export async function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(unauthorized('Missing or invalid authorization token.'));
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return next(unauthorized('Missing or invalid authorization token.'));
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return next(unauthorized('Invalid or expired token.'));
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    return next(unauthorized('Invalid token subject.'));
  }

  const { rows } = await query(
    'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
    [userId],
  );
  if (rows.length === 0) {
    return next(unauthorized('User account no longer exists.'));
  }

  const user = rows[0];
  req.user = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  };
  return next();
}
