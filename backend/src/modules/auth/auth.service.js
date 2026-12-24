import bcrypt from 'bcrypt';
import { query } from '../../config/db.js';
import { conflict, unauthorized } from '../../utils/errors.js';
import { signAccessToken } from '../../utils/jwt.js';

const BCRYPT_ROUNDS = 10;

function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

export async function registerPatient({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await query('SELECT id FROM users WHERE lower(email) = $1', [normalizedEmail]);
  if (existing.rowCount > 0) {
    throw conflict('An account with this email already exists.', 'EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // Public registration ALWAYS assigns role='patient' (ignores any client-supplied role)
  let row;
  try {
    const result = await query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'patient')
       RETURNING id, name, email, role, created_at`,
      [name.trim(), normalizedEmail, passwordHash],
    );
    row = result.rows[0];
  } catch (err) {
    if (err?.code === '23505') {
      throw conflict('An account with this email already exists.', 'EMAIL_TAKEN');
    }
    throw err;
  }

  const user = formatUser(row);
  const token = signAccessToken(user);
  return { token, user };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const { rows } = await query(
    `SELECT id, name, email, role, password_hash, created_at
     FROM users
     WHERE lower(email) = $1`,
    [normalizedEmail],
  );

  if (rows.length === 0) {
    throw unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const row = rows[0];
  const validPassword = await bcrypt.compare(password, row.password_hash);
  if (!validPassword) {
    throw unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const user = formatUser(row);
  const token = signAccessToken(user);
  return { token, user };
}
