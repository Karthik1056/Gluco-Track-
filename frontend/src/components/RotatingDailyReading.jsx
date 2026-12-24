import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { GlucoseRangeBar } from '@/components/GlucoseRangeBar';
import { SLOT_MAP, getGlucoseStatus } from '@/utils/slots';

export function RotatingDailyReading({ readings = [] }) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const count = readings.length;

  useEffect(() => {
    setIndex(0);
    if (count < 2) return undefined;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), 3000);
    return () => window.clearInterval(timer);
  }, [readings, count]);

  if (!count) return null;
  const activeIndex = index % count;
  const reading = readings[activeIndex];
  const status = getGlucoseStatus(reading.value);
  const color = SLOT_MAP[reading.slot]?.color ?? '#0d9488';
  const move = (step) => setIndex((current) => (current + step + count) % count);

  return (
    <section className="flex min-h-[6.5rem] flex-col gap-2" aria-label="Daily readings by slot">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Readings by slot</p>
        {count > 1 ? (
          <div className="flex items-center gap-1">
            <span className="mr-1 text-[11px] tabular-nums text-muted-foreground">{activeIndex + 1} / {count}</span>
            <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Previous reading" onClick={() => move(-1)}><ChevronLeft /></Button>
            <Button type="button" variant="ghost" size="icon" className="size-7" aria-label="Next reading" onClick={() => move(1)}><ChevronRight /></Button>
          </div>
        ) : null}
      </div>
      <div className="relative h-12 overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={reading.id}
            className="absolute inset-0 flex flex-col justify-center gap-1"
            initial={reduceMotion ? false : { opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -7 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            aria-live="polite"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
              <span className="truncate">{reading.slotLabel}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pl-4">
              <span className="text-sm font-semibold tabular-nums">{reading.value} <span className="text-xs font-normal text-muted-foreground">mg/dl</span></span>
              <GlucoseRangeBar value={reading.value} className="hidden w-16 sm:block" />
              <Badge variant={status.variant}>{status.label}</Badge>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
