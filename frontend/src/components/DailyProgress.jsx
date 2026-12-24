import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2 } from 'lucide-react';
import { SLOTS, getGlucoseStatus } from '@/utils/slots';
import { cn } from '@/lib/utils';

export function DailyProgress({ date, readings = [], loading = false }) {
  const reduceMotion = useReducedMotion();
  const bySlot = new Map(readings.map((reading) => [reading.slot, reading]));
  const loggedCount = readings.length;
  const [showSlotStatus, setShowSlotStatus] = useState(false);

  useEffect(() => {
    setShowSlotStatus(false);
    if (!loggedCount) return undefined;
    const timer = window.setInterval(() => setShowSlotStatus((show) => !show), 2600);
    return () => window.clearInterval(timer);
  }, [date, loggedCount]);

  return (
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
            <motion.div key={`${date}-${slot.key}`} initial={reduceMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: reduceMotion ? 0 : index * 0.045 }} className="relative z-10 flex min-w-0 flex-col items-center text-center">
              <motion.span className="mb-2 flex size-[30px] items-center justify-center rounded-full border-[3px] border-card shadow-sm" style={{ backgroundColor: reading ? slot.color : '#e3e9ef' }} animate={reading ? { scale: [0.86, 1], backgroundColor: slot.color } : { scale: 1, backgroundColor: '#e3e9ef' }} transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : 0.08 + index * 0.05, ease: [0.16, 1, 0.3, 1] }}>
                {reading ? <CheckCircle2 className="size-4 text-white" strokeWidth={2.5} /> : <span className="text-[10px] font-bold text-slate-500">{index + 1}</span>}
              </motion.span>
              <span className={cn('w-full truncate text-[11px] font-semibold sm:text-sm', reading ? 'text-foreground' : 'text-muted-foreground')}>{slot.shortLabel}</span>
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
  );
}
