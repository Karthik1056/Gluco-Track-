import { useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Empty } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { SLOTS } from '@/utils/slots';
import { formatDisplayDate, formatMonthLabel, formatShortDate, shiftMonth } from '@/utils/dates';
import { cn } from '@/lib/utils';

const SERIES = [
  { key: 'average', label: 'Daily Average', color: '#0f766e', strokeWidth: 2.5, defaultOn: true },
  ...SLOTS.map((s) => ({
    key: s.key,
    label: s.label,
    color: s.color,
    strokeWidth: 1.75,
    defaultOn: false,
  })),
];

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card/95 p-3 text-xs shadow-elevated backdrop-blur-sm">
      <p className="font-display font-semibold text-foreground">{formatDisplayDate(point.date)}</p>
      <div className="flex flex-col gap-1.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="inline-block size-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-foreground tabular-nums">
              {entry.value} mg/dl
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GlucoseTrendChart({
  month,
  onMonthChange,
  trendData,
  loading = false,
  title = 'Monthly Glucose Trend',
}) {
  const [visibleSeries, setVisibleSeries] = useState(() =>
    Object.fromEntries(SERIES.map((s) => [s.key, s.defaultOn])),
  );

  function toggleSeries(key) {
    setVisibleSeries((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!Object.values(next).some(Boolean)) return prev;
      return next;
    });
  }

  const points = trendData?.points ?? [];
  const showAvgArea = visibleSeries.average;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            {formatMonthLabel(month)} · Shaded green zone marks the 70–180 mg/dl target range
          </CardDescription>
        </div>

        <div className="flex items-center gap-1 rounded-xl border bg-muted/40 p-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Previous month"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-24 text-center text-sm font-medium text-foreground">
            {formatMonthLabel(month)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Next month"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
          >
            <ChevronRight />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Chart series">
          {SERIES.map((s) => {
            const active = visibleSeries[s.key];
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSeries(s.key)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] cursor-pointer',
                  active
                    ? 'border-border bg-card text-foreground shadow-xs'
                    : 'border-transparent bg-muted/70 text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: active ? s.color : '#94a3b8' }}
                />
                {s.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <Skeleton className="h-80 w-full rounded-xl" />
        ) : points.length === 0 ? (
          <Empty
            icon={TrendingUp}
            title={`No readings in ${formatMonthLabel(month)}`}
            description="Record readings for this month to see your glucose trend curve."
            className="h-72"
          />
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={points} margin={{ top: 12, right: 20, left: -8, bottom: 8 }}>
                <defs>
                  <linearGradient id="avgFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <ReferenceArea y1={70} y2={180} fill="#10b981" fillOpacity={0.06} />
                <ReferenceLine y={180} stroke="#f59e0b" strokeDasharray="4 4" strokeOpacity={0.65} />
                <ReferenceLine y={70} stroke="#f43f5e" strokeDasharray="4 4" strokeOpacity={0.55} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatShortDate}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  dy={8}
                />
                <YAxis
                  domain={[
                    (min) => Math.max(40, Math.min(60, Math.floor(min / 10) * 10)),
                    (max) => Math.min(600, Math.max(200, Math.ceil(max / 20) * 20)),
                  ]}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  dx={-4}
                />
                <Tooltip content={<CustomTooltip />} />
                {showAvgArea ? (
                  <Area
                    type="monotone"
                    dataKey="average"
                    name="Daily Average"
                    stroke="#0f766e"
                    strokeWidth={2.5}
                    fill="url(#avgFill)"
                    dot={{ r: 3.5, fill: '#0f766e', strokeWidth: 0 }}
                    activeDot={{ r: 5.5, fill: '#0f766e', stroke: '#ffffff', strokeWidth: 2 }}
                    connectNulls
                  />
                ) : null}
                {SERIES.filter((s) => s.key !== 'average' && visibleSeries[s.key]).map((s) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color}
                    strokeWidth={s.strokeWidth}
                    dot={{ r: 3, fill: s.color, strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: s.color, stroke: '#ffffff', strokeWidth: 2 }}
                    connectNulls
                  />
                ))}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
