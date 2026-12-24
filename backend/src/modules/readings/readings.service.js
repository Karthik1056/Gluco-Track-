import { query, withClient } from '../../config/db.js';
import { conflict, notFound } from '../../utils/errors.js';
import { duplicateSlotMessage, getSlotLabel } from '../../utils/slots.js';

const MAX_READINGS_PER_DAY = 4;

const SLOT_ORDER_SQL = `
  CASE slot
    WHEN 'morning_fasting' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    WHEN 'after_dinner' THEN 4
    ELSE 99
  END
`;

export function formatReading(row) {
  return {
    id: row.id,
    date: row.reading_date,
    slot: row.slot,
    slotLabel: getSlotLabel(row.slot),
    value: row.value_mg_dl,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listReadings(userId, { date, from, to, slot, page, limit }) {
  const conditions = ['user_id = $1'];
  const params = [userId];

  if (date) {
    params.push(date);
    conditions.push(`reading_date = $${params.length}::date`);
  } else {
    if (from) {
      params.push(from);
      conditions.push(`reading_date >= $${params.length}::date`);
    }
    if (to) {
      params.push(to);
      conditions.push(`reading_date <= $${params.length}::date`);
    }
  }

  if (slot) {
    params.push(slot);
    conditions.push(`slot = $${params.length}`);
  }

  const whereClause = conditions.join(' AND ');

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`,
    params,
  );
  const total = countResult.rows[0].total;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const offset = (page - 1) * limit;

  const dataParams = [...params, limit, offset];
  const { rows } = await query(
    `SELECT id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date, slot, value_mg_dl, created_at, updated_at
     FROM readings
     WHERE ${whereClause}
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  );

  return {
    data: rows.map(formatReading),
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getReadingById(userId, readingId) {
  const { rows } = await query(
    `SELECT id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date, slot, value_mg_dl, created_at, updated_at
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId],
  );
  if (rows.length === 0) {
    throw notFound('Reading not found.');
  }
  return formatReading(rows[0]);
}

export async function createReading(userId, { date, slot, value }) {
  return withClient(async (client) => {
    await client.query('BEGIN');
    try {
      // Serialize concurrent writes per user/date inside the transaction
      await client.query(
        'SELECT pg_advisory_xact_lock(hashtext($1::text), hashtext($2))',
        [String(userId), date],
      );

      // Precedence rule: check max 4/day first, then duplicate slot
      const countRes = await client.query(
        `SELECT COUNT(*)::int AS count
         FROM readings
         WHERE user_id = $1 AND reading_date = $2::date`,
        [userId, date],
      );
      if (countRes.rows[0].count >= MAX_READINGS_PER_DAY) {
        throw conflict('You can add only 4 readings per day.', 'MAX_DAILY_READINGS');
      }

      const dupRes = await client.query(
        `SELECT 1 FROM readings
         WHERE user_id = $1 AND reading_date = $2::date AND slot = $3`,
        [userId, date, slot],
      );
      if (dupRes.rowCount > 0) {
        throw conflict(duplicateSlotMessage(slot), 'DUPLICATE_SLOT');
      }

      const { rows } = await client.query(
        `INSERT INTO readings (user_id, reading_date, slot, value_mg_dl)
         VALUES ($1, $2::date, $3, $4)
         RETURNING id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date, slot, value_mg_dl, created_at, updated_at`,
        [userId, date, slot, value],
      );

      await client.query('COMMIT');
      return formatReading(rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      if (err?.code === '23505') {
        throw conflict(duplicateSlotMessage(slot), 'DUPLICATE_SLOT');
      }
      throw err;
    }
  });
}

export async function updateReading(userId, readingId, { date, slot, value }) {
  return withClient(async (client) => {
    await client.query('BEGIN');
    try {
      await client.query(
        'SELECT pg_advisory_xact_lock(hashtext($1::text), hashtext($2))',
        [String(userId), date],
      );

      const existingRes = await client.query(
        `SELECT id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date, slot
         FROM readings
         WHERE id = $1 AND user_id = $2`,
        [readingId, userId],
      );
      if (existingRes.rowCount === 0) {
        throw notFound('Reading not found.');
      }

      const existing = existingRes.rows[0];
      const movingToDifferentDate = existing.reading_date !== date;

      if (movingToDifferentDate) {
        const countRes = await client.query(
          `SELECT COUNT(*)::int AS count
           FROM readings
           WHERE user_id = $1 AND reading_date = $2::date`,
          [userId, date],
        );
        if (countRes.rows[0].count >= MAX_READINGS_PER_DAY) {
          throw conflict('You can add only 4 readings per day.', 'MAX_DAILY_READINGS');
        }
      }

      const dupRes = await client.query(
        `SELECT 1 FROM readings
         WHERE user_id = $1 AND reading_date = $2::date AND slot = $3 AND id <> $4`,
        [userId, date, slot, readingId],
      );
      if (dupRes.rowCount > 0) {
        throw conflict(duplicateSlotMessage(slot), 'DUPLICATE_SLOT');
      }

      const { rows } = await client.query(
        `UPDATE readings
         SET reading_date = $1::date,
             slot = $2,
             value_mg_dl = $3,
             updated_at = now()
         WHERE id = $4 AND user_id = $5
         RETURNING id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date, slot, value_mg_dl, created_at, updated_at`,
        [date, slot, value, readingId, userId],
      );

      await client.query('COMMIT');
      return formatReading(rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      if (err?.code === '23505') {
        throw conflict(duplicateSlotMessage(slot), 'DUPLICATE_SLOT');
      }
      throw err;
    }
  });
}

export async function deleteReading(userId, readingId) {
  const { rowCount } = await query(
    'DELETE FROM readings WHERE id = $1 AND user_id = $2',
    [readingId, userId],
  );
  if (rowCount === 0) {
    throw notFound('Reading not found.');
  }
}
