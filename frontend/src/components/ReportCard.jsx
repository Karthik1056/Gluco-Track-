import { BarChart3 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Empty } from '@/components/ui/empty';
import { formatDateRange } from '@/utils/dates';
import { getGlucoseStatus } from '@/utils/slots';

export function ReportCard({ title, stats, emptyMessage = 'No readings recorded in this period.', children, showRange = true, showStatus = true, showCountBadge = true, headerAction }) {
  const reduceMotion = useReducedMotion();
  const rangeLabel = stats ? formatDateRange(stats.startDate, stats.endDate) : '';
  const hasData = stats && stats.count > 0;
  const avgStatus = hasData ? getGlucoseStatus(stats.average) : null;
  const animatedValue = (value, key, delay = 0) => (
    <motion.span key={`${key}-${value}`} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay, ease: 'easeOut' }}>{value}</motion.span>
  );

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex-row items-start justify-between gap-2 pb-4">
        <div className="flex flex-col gap-1">
          <CardTitle>{title}</CardTitle>
          {showRange ? <p className="text-sm text-muted-foreground">{rangeLabel || '—'}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {headerAction}
          {showStatus && avgStatus ? <Badge variant={avgStatus.variant}>{avgStatus.label}</Badge> : null}
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-5">
        {hasData ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-end justify-between gap-4 rounded-2xl bg-gradient-to-br from-teal-50 via-white to-emerald-50/70 px-5 py-4 ring-1 ring-primary/10">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-primary/75">Daily average</p>
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-4xl font-bold tracking-tight text-foreground tabular-nums">{animatedValue(stats.average.toFixed(1), 'average')}</span>
                  <span className="text-sm font-medium text-muted-foreground">mg/dl</span>
                </div>
              </div>
              {showCountBadge ? <span className="mb-1 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-primary shadow-sm">{stats.count} {stats.count === 1 ? 'reading' : 'readings'}</span> : null}
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: 'Highest', value: stats.highest, key: 'highest' },
                { label: 'Lowest', value: stats.lowest, key: 'lowest' },
                { label: 'Readings', value: stats.count, key: 'count' },
              ].map((metric, index) => (
                <div key={metric.key} className="min-w-0 rounded-xl border border-border/80 bg-card px-2.5 py-3 sm:px-3">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:text-[11px]">{metric.label}</span>
                  <span className="mt-1 block whitespace-nowrap font-display text-xl font-bold text-foreground tabular-nums">
                    {animatedValue(metric.value, metric.key, index * 0.04)}
                    {metric.key !== 'count' ? <span className="ml-1 text-[10px] font-medium text-muted-foreground">mg/dl</span> : null}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <Empty icon={BarChart3} title="No readings yet" description={emptyMessage} className="flex-1 py-7" />
        )}
        {children ? children : null}
      </CardContent>
    </Card>
  );
}
