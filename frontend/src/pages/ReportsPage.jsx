import { useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts';
import { getReportsApi, getTrendApi } from '@/api/reports';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ReportCard } from '@/components/ReportCard';
import { RotatingDailyReading } from '@/components/RotatingDailyReading';
import ActivityRibbon from '@/components/ActivityRibbon';
import { getCurrentLocalMonth, getLocalToday, formatMonthLabel, formatShortDate, shiftMonth } from '@/utils/dates';
import { SLOTS } from '@/utils/slots';
import { cn } from '@/lib/utils';

const SERIES = [
  { key: 'average', label: 'Daily Average', color: '#0f766e' },
  ...SLOTS.map((slot) => ({ key: slot.key, label: slot.label, color: slot.color })),
];

export function ReportsPage() {
  const reduceMotion = useReducedMotion();
  const today = getLocalToday();
  const [selectedDate, setSelectedDate] = useState(today);
  const [activeSeries, setActiveSeries] = useState(['average']);
  const [graphIndex, setGraphIndex] = useState(0);
  const [trendMonth, setTrendMonth] = useState(getCurrentLocalMonth());
  const [reports, setReports] = useState(null);
  const [trendData, setTrendData] = useState(null);
  const [loadingReports, setLoadingReports] = useState(true);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [error, setError] = useState('');
  const [trendError, setTrendError] = useState('');

  useEffect(() => {
    let active = true;
    setLoadingReports(true);
    setError('');
    getReportsApi(selectedDate)
      .then(({ data }) => { if (active) setReports(data); })
      .catch((err) => { if (active) setError(err?.message || 'Unable to load reports.'); })
      .finally(() => { if (active) setLoadingReports(false); });
    return () => { active = false; };
  }, [selectedDate]);
  const loadTrend = useCallback(async (month) => {
    setLoadingTrend(true);
    setTrendError('');
    try {
      const res = await getTrendApi(month);
      setTrendData(res.data);
    } catch (err) {
      setTrendError(err?.message || 'Unable to load trend chart.');
    } finally {
      setLoadingTrend(false);
    }
  }, []);
  useEffect(() => { loadTrend(trendMonth); }, [trendMonth, loadTrend]);

  const selectedSeries = SERIES.filter((series) => activeSeries.includes(series.key));
  const graphPoints = (trendData?.points ?? [])
    .filter((point) => activeSeries.length > 1 || (activeSeries[0] === 'average' ? point.average != null : point[activeSeries[0]] != null))
    .map((point) => ({
      ...point,
      label: formatShortDate(point.date),
      value: Number(activeSeries[0] === 'average' ? point.average : point[activeSeries[0]]),
    }));
  useEffect(() => {
    setGraphIndex(Math.max(0, graphPoints.length - 1));
  }, [trendMonth, activeSeries, trendData]);
  const focusedPoint = graphPoints[Math.min(graphIndex, Math.max(0, graphPoints.length - 1))];
  const focusedSeries = selectedSeries[0];
  const focusedValue = focusedPoint && focusedSeries
    ? focusedSeries.key === 'average' ? focusedPoint.average : focusedPoint[focusedSeries.key]
    : null;
  const previousValue = focusedSeries
    ? graphPoints.slice(0, graphIndex).reverse().find((point) => point[focusedSeries.key] != null)?.[focusedSeries.key]
    : null;
  const focusedDelta = previousValue > 0 && focusedValue != null
    ? ((focusedValue - previousValue) / previousValue) * 100
    : null;
  function toggleSeries(key) {
    setActiveSeries((current) => current.includes(key)
      ? current.length > 1 ? current.filter((item) => item !== key) : current
      : [...current, key]);
  }
  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="patient-report-date">Report date</Label>
          <Input
            id="patient-report-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(event) => {
              const date = event.target.value;
              if (!date || !event.target.validity.valid) return;
              setSelectedDate(date);
            }}
            className="w-44"
          />
        </div>
      </div>
      {error && !loadingReports ? (
        <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>
      ) : <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3" aria-busy={loadingReports}>
        {loadingReports ? <><Skeleton className="h-64 w-full" /><Skeleton className="h-64 w-full" /><Skeleton className="h-64 w-full" /></> : <>
          <ReportCard title="Daily" stats={reports?.daily} emptyMessage="No readings logged for this date.">
            <RotatingDailyReading readings={reports?.daily?.readings ?? []} />
          </ReportCard>
          <ReportCard title="Month-to-date" stats={reports?.monthToDate} emptyMessage="No readings logged from the start of the month through this date." />
          <ReportCard title="Previous month" stats={reports?.monthly} emptyMessage="No readings logged during the previous calendar month." />
        </>}
      </div>}
      <Card className="overflow-hidden">
        <CardContent className="p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Glucose trend</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{formatMonthLabel(trendMonth)} · Select one or more series</p>
            </div>
            <div className="flex shrink-0 items-center gap-1 rounded-full border border-border bg-muted/40 p-1">
              <button type="button" aria-label="Previous month" onClick={() => setTrendMonth(shiftMonth(trendMonth, -1))} className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"><ChevronLeft className="size-4" /></button>
              <button type="button" aria-label="Next month" onClick={() => setTrendMonth(shiftMonth(trendMonth, 1))} className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground"><ChevronRight className="size-4" /></button>
            </div>
          </div>
          <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Glucose series">
            {SERIES.map((series) => (
              <button key={series.key} type="button" aria-pressed={activeSeries.includes(series.key)} onClick={() => toggleSeries(series.key)} className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition-colors', activeSeries.includes(series.key) ? 'border-primary/20 bg-accent text-accent-foreground' : 'border-transparent bg-muted/60 text-muted-foreground hover:text-foreground')}>
                <span className="size-1.5 rounded-full" style={{ backgroundColor: series.color }} />{series.label}
              </button>
            ))}
          </div>
          {loadingTrend ? <Skeleton className="h-56 w-full rounded-xl" /> : trendError ? (
            <Alert variant="destructive"><AlertDescription>{trendError}</AlertDescription></Alert>
          ) : graphPoints.length ? activeSeries.length === 1 ? <ActivityRibbon key={`${trendMonth}-${activeSeries[0]}`} data={graphPoints} label={selectedSeries[0].label} unit="mg/dl" width={1100} height={160} color={selectedSeries[0].color} showDelta showRange /> : (
            <div className="overflow-hidden rounded-[1.5rem] border border-border/80 bg-card px-4 pb-3 pt-4 sm:px-6 sm:pt-5">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 text-sm font-medium text-foreground"><span className="size-2 rounded-full" style={{ backgroundColor: focusedSeries.color }} />{focusedSeries.label}</p>
                  <p className="mt-1 flex items-baseline gap-2 font-display text-3xl font-semibold tracking-tight text-foreground tabular-nums sm:text-4xl">
                    {focusedValue ?? '—'} <span className="font-sans text-xs font-normal text-muted-foreground">mg/dl</span>
                    {focusedPoint ? <span className="ml-1 font-sans text-xs font-medium text-muted-foreground">{focusedPoint.label}</span> : null}
                  </p>
                </div>
                {focusedDelta != null ? <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums', focusedDelta >= 0 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700')}>{focusedDelta >= 0 ? '+' : ''}{focusedDelta.toFixed(1)}% from prior reading</span> : null}
              </div>
              <div className="h-64 w-full" aria-label={`Compare ${selectedSeries.map((series) => series.label).join(', ')}`}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={graphPoints} margin={{ top: 10, right: 10, left: 0, bottom: 2 }} onMouseMove={(state) => { if (Number.isInteger(state?.activeTooltipIndex)) setGraphIndex(state.activeTooltipIndex); }} onClick={(state) => { if (Number.isInteger(state?.activeTooltipIndex)) setGraphIndex(state.activeTooltipIndex); }}>
                    <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#dce4eb" />
                    <ReferenceArea y1={70} y2={180} fill="#10b981" fillOpacity={0.055} />
                    {focusedPoint ? <ReferenceLine x={focusedPoint.label} stroke="#94a3b8" strokeOpacity={0.55} /> : null}
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} minTickGap={26} interval="preserveStartEnd" />
                    <YAxis domain={[40, 'auto']} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={38} />
                    {selectedSeries.map((series) => <Line key={series.key} type="monotone" dataKey={series.key} name={series.label} stroke={series.color} strokeWidth={series.key === focusedSeries.key ? 2.75 : 2} strokeOpacity={series.key === focusedSeries.key ? 1 : 0.82} dot={{ r: 2.5, fill: series.color, strokeWidth: 0 }} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} connectNulls={false} isAnimationActive={!reduceMotion} animationDuration={380} />)}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : <p className="flex h-40 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">No readings for the selected series in {formatMonthLabel(trendMonth)}.</p>}
        </CardContent>
      </Card>


    </div>
  );
}

