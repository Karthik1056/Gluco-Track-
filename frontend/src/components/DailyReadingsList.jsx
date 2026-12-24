import { Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { GlucoseRangeBar } from '@/components/GlucoseRangeBar';
import SwipeRow from '@/components/SwipeRow';
import { SLOT_MAP, getGlucoseStatus } from '@/utils/slots';

export function DailyReadingsList({ readings = [], readOnly = false, onEdit, onDelete }) {
  if (!readings.length) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Readings by slot</p>
        {!readOnly ? <span className="text-xs text-muted-foreground">Swipe left to edit or delete</span> : null}
      </div>
      <div className="flex flex-col gap-2">
        {readings.map((reading) => {
          const status = getGlucoseStatus(reading.value);
          const color = SLOT_MAP[reading.slot]?.color ?? '#0d9488';
          const actions = readOnly ? [] : [
            { id: 'delete', label: 'Delete', icon: <Trash2 size={19} />, color: '#dc3545' },
            { id: 'edit', label: 'Edit', icon: <Pencil size={19} />, color: '#0f766e', dismiss: true, onSelect: () => onEdit?.(reading) },
          ];
          const content = (
            <div className="flex h-full min-w-0 flex-1 items-center justify-between gap-3 px-1 text-sm">
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                  <span className="truncate font-medium">{reading.slotLabel}</span>
                </div>
                <div className="flex items-center gap-2.5 pl-4">
                  <span className="font-semibold tabular-nums">{reading.value} <span className="text-xs font-normal text-muted-foreground">mg/dl</span></span>
                  <GlucoseRangeBar value={reading.value} className="hidden w-16 sm:block" />
                  <Badge variant={status.variant}>{status.label}</Badge>
                </div>
              </div>
            </div>
          );
          return readOnly ? <div key={reading.id} className="flex h-16 items-center border-b border-border/80">{content}</div> : (
            <SwipeRow key={reading.id} actions={actions} onCommit={(action) => action.id === 'delete' && onDelete?.(reading)} actionColor="#dc3545" drawerColor="#e8edf1" rowColor="#ffffff" textColor="#172033" height={64} radius={12} actionWidth={76} direction="left" fullSwipe commitAt={0.82} resistance={0.55} snapBounce={0.12} label={`${reading.slotLabel}, ${reading.value} milligrams per deciliter`} style={{ marginBottom: 2 }}>
              {content}
            </SwipeRow>
          );
        })}
      </div>
    </div>
  );
}
