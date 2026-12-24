import { query } from '../../config/db.js';
import { env } from '../../config/env.js';
import { getTodayInTimezone, getReportRanges, getMonthRange } from '../../utils/dateUtils.js';
import { formatReading } from '../readings/readings.service.js';

const SLOT_ORDER_SQL = `
  CASE slot
    WHEN 'morning_fasting' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    WHEN 'after_dinner' THEN 4
    ELSE 99
  END
`;

async function queryRangeStats(userId, startDate, endDate) {
  const { rows } = await query(
    `SELECT
       COUNT(*)::int AS count,
       COUNT(*) FILTER (WHERE value_mg_dl < 70)::int AS low_count,
       COUNT(*) FILTER (WHERE value_mg_dl BETWEEN 70 AND 180)::int AS in_range_count,
       COUNT(*) FILTER (WHERE value_mg_dl > 180)::int AS high_count,
       MAX(value_mg_dl)::int AS highest,
       MIN(value_mg_dl)::int AS lowest,
       ROUND(AVG(value_mg_dl)::numeric, 1)::float AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date BETWEEN $2::date AND $3::date`,
    [userId, startDate, endDate],
  );
  const row = rows[0];
  return {
    startDate,
    endDate,
    count: row.count,
    levels: {
      low: row.low_count,
      inRange: row.in_range_count,
      high: row.high_count,
    },
    highest: row.count > 0 ? row.highest : null,
    lowest: row.count > 0 ? row.lowest : null,
    average: row.count > 0 ? row.average : null,
  };
}

export async function getUserReports(userId, requestedDate) {
  const selectedDate = requestedDate || getTodayInTimezone(env.APP_TIMEZONE);
  const ranges = getReportRanges(selectedDate);

  const [dailyStats, mtdStats, monthlyStats, dailyReadingsRes] = await Promise.all([
    queryRangeStats(userId, ranges.daily.startDate, ranges.daily.endDate),
    queryRangeStats(userId, ranges.monthToDate.startDate, ranges.monthToDate.endDate),
    queryRangeStats(userId, ranges.monthly.startDate, ranges.monthly.endDate),
    query(
      `SELECT id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date, slot, value_mg_dl, created_at, updated_at
       FROM readings
       WHERE user_id = $1 AND reading_date = $2::date
       ORDER BY ${SLOT_ORDER_SQL} ASC`,
      [userId, selectedDate],
    ),
  ]);

  return {
    selectedDate,
    daily: {
      ...dailyStats,
      readings: dailyReadingsRes.rows.map(formatReading),
    },
    monthToDate: mtdStats,
    monthly: monthlyStats,
  };
}

export async function getUserMonthlyTrend(userId, requestedMonth) {
  const defaultMonth = getTodayInTimezone(env.APP_TIMEZONE).slice(0, 7);
  const { month, startDate, endDate } = getMonthRange(requestedMonth || defaultMonth);

  const { rows } = await query(
    `SELECT
       to_char(reading_date, 'YYYY-MM-DD') AS date,
       ROUND(AVG(value_mg_dl)::numeric, 1)::float AS average,
       MAX(value_mg_dl) FILTER (WHERE slot = 'morning_fasting')::int AS morning_fasting,
       MAX(value_mg_dl) FILTER (WHERE slot = 'after_breakfast')::int AS after_breakfast,
       MAX(value_mg_dl) FILTER (WHERE slot = 'after_lunch')::int AS after_lunch,
       MAX(value_mg_dl) FILTER (WHERE slot = 'after_dinner')::int AS after_dinner
     FROM readings
     WHERE user_id = $1
       AND reading_date BETWEEN $2::date AND $3::date
     GROUP BY reading_date
     ORDER BY reading_date ASC`,
    [userId, startDate, endDate],
  );

  return {
    month,
    startDate,
    endDate,
    points: rows,
  };
}
