import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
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
import { DailyProgress } from '@/components/DailyProgress';
import { GlucoseRangeBar } from '@/components/GlucoseRangeBar';
import { SLOTS } from '@/utils/slots';
import { formatDisplayDate, getLocalToday } from '@/utils/dates';
import { cn } from '@/lib/utils';

export function DashboardPage() {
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

  const [adding, setAdding] = useState(false);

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
            <DailyProgress date={selectedDate} readings={dailyReport?.readings ?? []} loading={loading} />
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




