import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { createReadingApi, deleteReadingApi, updateReadingApi } from '@/api/readings';
import { getReportsApi } from '@/api/reports';
import { useAuth } from '@/context/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ReadingForm } from '@/components/ReadingForm';
import { ReadingModal } from '@/components/ReadingModal';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { ReportCard } from '@/components/ReportCard';
import { DailyReadingsList } from '@/components/DailyReadingsList';
import { GlucoseRangeBar } from '@/components/GlucoseRangeBar';
import { SLOTS, getGlucoseStatus } from '@/utils/slots';
import { formatDisplayDate, getLocalToday } from '@/utils/dates';
import { cn } from '@/lib/utils';

export function DashboardPage() {
  const reduceMotion = useReducedMotion();
  const { user } = useAuth();
  const today = getLocalToday();
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedSlot, setSelectedSlot] = useState('morning_fasting');
  const [dailyReport, setDailyReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const loadDay = useCallback(async (date) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await getReportsApi(date);
      const daily = res.data.daily;
      setDailyReport(daily);

      const used = new Set(daily.readings.map((r) => r.slot));
      const nextOpen = SLOTS.find((s) => !used.has(s.key));
      if (nextOpen) {
        setSelectedSlot(nextOpen.key);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load daily readings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDay(selectedDate);
  }, [selectedDate, loadDay]);

  function flash(message) {
    setToastMsg(message);
    setTimeout(() => setToastMsg(''), 3000);
  }

  async function handleCreate(payload) {
    await createReadingApi(payload);
    flash(`Saved reading for ${formatDisplayDate(payload.date)}.`);
    if (payload.date === selectedDate) {
      await loadDay(selectedDate);
    } else {
      setSelectedDate(payload.date);
    }
  }

  async function handleUpdate(id, payload) {
    const response = await updateReadingApi(id, payload);
    const savedReading = response?.data;
    if (payload.date === selectedDate && savedReading) {
      setDailyReport((current) => {
        if (!current) return current;
        const readings = current.readings
          .map((reading) => reading.id === id ? savedReading : reading)
          .sort((a, b) => SLOTS.findIndex((slot) => slot.key === a.slot) - SLOTS.findIndex((slot) => slot.key === b.slot));
        const values = readings.map((reading) => reading.value);
        const count = values.length;
        return {
          ...current,
          readings,
          count,
          highest: count ? Math.max(...values) : null,
          lowest: count ? Math.min(...values) : null,
          average: count ? Number((values.reduce((sum, value) => sum + value, 0) / count).toFixed(1)) : null,
          levels: {
            low: values.filter((value) => value < 70).length,
            inRange: values.filter((value) => value >= 70 && value <= 180).length,
            high: values.filter((value) => value > 180).length,
          },
        };
      });
    } else if (savedReading) {
      setSelectedDate(savedReading.date);
    } else {
      await loadDay(selectedDate);
    }
    flash('Reading updated.');
  }

  async function handleDelete(id) {
    await deleteReadingApi(id);
    flash('Reading deleted.');
    await loadDay(selectedDate);
  }

  const bySlot = new Map((dailyReport?.readings ?? []).map((r) => [r.slot, r]));
  const loggedCount = dailyReport?.count ?? 0;
  const [adding, setAdding] = useState(false);
  const [showSlotStatus, setShowSlotStatus] = useState(false);

  useEffect(() => {
    if (!loggedCount) return undefined;
    const timer = window.setInterval(() => setShowSlotStatus((show) => !show), 2600);
    return () => window.clearInterval(timer);
  }, [loggedCount, selectedDate]);

  return (
    <div className="flex flex-col gap-6">
      {toastMsg ? (
        <Alert variant="success">
          <CheckCircle2 />
          <AlertDescription>{toastMsg}</AlertDescription>
        </Alert>
      ) : null}

      {errorMsg ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMsg}</AlertDescription>
        </Alert>
      ) : null}

      <div className="w-full">
          <ReportCard
            title="Daily Summary"
            showRange={false}
            showStatus={false}
            showCountBadge={false}
            headerAction={<Button type="button" size="sm" onClick={() => setAdding(true)}><Plus data-icon="inline-start" />Add reading</Button>}
            stats={dailyReport}
            emptyMessage={`No readings recorded for ${formatDisplayDate(selectedDate)} yet.`}
          >
            <section className="rounded-2xl border border-border bg-card px-4 py-5 shadow-card sm:px-6" aria-label="Daily reading progress">
              <div className="relative grid grid-cols-4 gap-1">
                <div className="absolute top-[15px] right-[12.5%] left-[12.5%] h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <motion.div className="h-full rounded-full bg-primary" initial={reduceMotion ? false : { scaleX: 0 }} animate={{ scaleX: loggedCount ? Math.min(1, loggedCount / (SLOTS.length - 1)) : 0 }} style={{ transformOrigin: 'left center' }} transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }} />
                </div>
                {SLOTS.map((slot, index) => {
                  const reading = bySlot.get(slot.key);
                  const loggedTime = reading?.createdAt
                    ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(reading.createdAt))
                    : null;
                  const status = reading ? getGlucoseStatus(reading.value) : null;
                  return (
                    <motion.div key={`${selectedDate}-${slot.key}`} initial={reduceMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: reduceMotion ? 0 : index * 0.045 }} className="relative z-10 flex min-w-0 flex-col items-center text-center">
                      <motion.span className="mb-2 flex size-[30px] items-center justify-center rounded-full border-[3px] border-card shadow-sm" style={{ backgroundColor: reading ? slot.color : '#e3e9ef' }} animate={reading ? { scale: [0.86, 1], backgroundColor: slot.color } : { scale: 1, backgroundColor: '#e3e9ef' }} transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.08 + index * 0.05, ease: [0.16, 1, 0.3, 1] }}>
                        {reading ? <CheckCircle2 className="size-4 text-white" strokeWidth={2.5} /> : <span className="text-[10px] font-bold text-slate-500">{index + 1}</span>}
                      </motion.span>
                      <span className={cn('w-full truncate text-[11px] font-semibold sm:text-sm', reading ? 'text-foreground' : 'text-muted-foreground group-hover:text-primary')}>{slot.shortLabel}</span>
                      <span className="relative mt-1 h-4 w-full overflow-hidden text-[10px] tabular-nums text-muted-foreground sm:text-xs" aria-live="off">
                        {loading ? ' ' : reading ? <AnimatePresence mode="wait" initial={false}>
                          <motion.span key={showSlotStatus ? `${status.label}-${reading.value}` : `${loggedTime}-${reading.updatedAt ?? reading.createdAt}`} className="absolute inset-x-0 block truncate" initial={reduceMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -5 }} transition={{ duration: 0.2 }}>
                            {showSlotStatus ? status.label : `Logged · ${loggedTime ?? 'Recorded'}`}
                          </motion.span>
                        </AnimatePresence> : 'Not logged'}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            </section>
            <DailyReadingsList
              readings={dailyReport?.readings ?? []}
              onEdit={(r) => setEditing(r)}
              onDelete={(r) => setDeleting(r)}
            />
          </ReportCard>
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Add reading</DialogTitle></DialogHeader>
          <ReadingForm initialDate={selectedDate} initialSlot={selectedSlot} submitLabel="Add reading" onSubmit={async (payload) => { await handleCreate(payload); setAdding(false); }} onCancel={() => setAdding(false)} />
        </DialogContent>
      </Dialog>

      <ReadingModal
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
        reading={editing}
        onSave={handleUpdate}
      />

      <DeleteConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        reading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}




