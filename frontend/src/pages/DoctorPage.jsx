import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle2, UserMinus, UserPlus, Users } from 'lucide-react';
import {
  assignPatientApi,
  getPatientReportsApi,
  getPatientTrendApi,
  listAvailablePatientsApi,
  listPatientsApi,
  unassignPatientApi,
} from '@/api/doctor';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Empty } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Field, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ReportCard } from '@/components/ReportCard';
import { DailyProgress } from '@/components/DailyProgress';
import { DailyReadingsList } from '@/components/DailyReadingsList';
import { RotatingDailyReading } from '@/components/RotatingDailyReading';
import { GlucoseTrendChart } from '@/components/GlucoseTrendChart';
import { formatDisplayDate, getCurrentLocalMonth, getLocalToday } from '@/utils/dates';
import { getGlucoseStatus } from '@/utils/slots';
import { cn } from '@/lib/utils';

function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
}

export function DoctorPage() {
  const location = useLocation();
  const showingReports = location.pathname === '/doctor/reports';
  const today = getLocalToday();
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(today);
  const [trendMonth, setTrendMonth] = useState(getCurrentLocalMonth());
  const [reports, setReports] = useState(null);
  const [trendData, setTrendData] = useState(null);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingReports, setLoadingReports] = useState(false);
  const [loadingTrend, setLoadingTrend] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [availablePatients, setAvailablePatients] = useState([]);
  const [availableLoading, setAvailableLoading] = useState(false);
  const [selectedAssignableId, setSelectedAssignableId] = useState('');
  const [assignError, setAssignError] = useState('');
  const [notice, setNotice] = useState(null);
  const [assigning, setAssigning] = useState(false);

  const loadPatients = useCallback(async (preferredId = null) => {
    setLoadingPatients(true);
    try {
      const res = await listPatientsApi();
      const list = res.data;
      setPatients(list);
      setSelectedPatientId((prev) => {
        if (preferredId && list.some((patient) => patient.id === preferredId)) return preferredId;
        if (prev && list.some((patient) => patient.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } finally {
      setLoadingPatients(false);
    }
  }, []);

  useEffect(() => { loadPatients(); }, [loadPatients]);

  useEffect(() => {
    if (!assignOpen) return;
    let current = true;
    setAvailableLoading(true);
    listAvailablePatientsApi()
      .then((res) => {
        if (!current) return;
        setAvailablePatients(res.data);
        setSelectedAssignableId('');
      })
      .catch((error) => {
        if (current) setAssignError(error?.message || 'Unable to load patient accounts.');
      })
      .finally(() => { if (current) setAvailableLoading(false); });
    return () => { current = false; };
  }, [assignOpen]);

  useEffect(() => {
    if (!selectedPatientId) {
      setReports(null);
      setTrendData(null);
      return;
    }
    let current = true;
    setLoadingReports(true);
    getPatientReportsApi(selectedPatientId, selectedDate)
      .then((res) => { if (current) setReports(res.data); })
      .catch(() => { if (current) setReports(null); })
      .finally(() => { if (current) setLoadingReports(false); });
    return () => { current = false; };
  }, [selectedPatientId, selectedDate]);

  useEffect(() => {
    if (!selectedPatientId) return;
    let current = true;
    setLoadingTrend(true);
    getPatientTrendApi(selectedPatientId, trendMonth)
      .then((res) => { if (current) setTrendData(res.data); })
      .catch(() => { if (current) setTrendData(null); })
      .finally(() => { if (current) setLoadingTrend(false); });
    return () => { current = false; };
  }, [selectedPatientId, trendMonth]);

  async function handleAssign(event) {
    event.preventDefault();
    setAssignError('');
    setNotice(null);
    const patient = availablePatients.find((item) => String(item.id) === selectedAssignableId);
    if (!patient) {
      setAssignError('Choose a patient account to assign.');
      return;
    }
    setAssigning(true);
    try {
      const res = await assignPatientApi(patient.email);
      setSelectedAssignableId('');
      setAssignOpen(false);
      setNotice({ variant: 'success', text: `Assigned ${res.data.name} (${res.data.email}).` });
      await loadPatients(res.data.id);
    } catch (error) {
      setAssignError(error?.message || 'Unable to assign patient.');
    } finally {
      setAssigning(false);
    }
  }

  async function handleUnassign(patient) {
    setNotice(null);
    await unassignPatientApi(patient.id);
    setNotice({ variant: 'success', text: `Removed ${patient.name} from your patient list.` });
    await loadPatients();
  }

  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId) ?? null;
  const dailyReadings = reports?.daily?.readings ?? [];

  return (
    <div className="flex flex-col gap-5">
      {notice ? <Alert variant={notice.variant}><CheckCircle2 /><AlertDescription>{notice.text}</AlertDescription></Alert> : null}

      <div className={showingReports ? 'flex flex-col gap-5' : 'grid grid-cols-1 items-start gap-5 lg:grid-cols-12'}>
        <aside className={cn('flex flex-col gap-4 lg:col-span-4', showingReports && 'hidden')}>
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3 pb-3">
              <div className="flex flex-col gap-1">
                <CardTitle>Assigned patients ({patients.length})</CardTitle>
                <CardDescription>Select a patient to view their glucose records.</CardDescription>
              </div>
              <Button type="button" size="sm" onClick={() => { setAssignError(''); setAssignOpen(true); }}>
                <UserPlus data-icon="inline-start" />Assign
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {loadingPatients ? (
                <div className="flex flex-col gap-2"><Skeleton className="h-16 w-full rounded-xl" /><Skeleton className="h-16 w-full rounded-xl" /></div>
              ) : patients.length === 0 ? (
                <Empty icon={Users} title="No patients assigned" description="Assign a patient account to view their readings." />
              ) : patients.map((patient) => {
                const active = patient.id === selectedPatientId;
                const latestStatus = getGlucoseStatus(patient.latestValue);
                return (
                  <div key={patient.id} className={cn('flex items-start justify-between gap-2 rounded-xl border p-3 transition-colors', active ? 'border-primary/60 bg-accent/55' : 'border-border/80 bg-card hover:bg-muted/40')}>
                    <button type="button" onClick={() => setSelectedPatientId(patient.id)} aria-pressed={active} className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left">
                      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold', active ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>{initials(patient.name)}</span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="truncate text-sm font-semibold text-foreground">{patient.name}</span>
                        <span className="truncate text-xs text-muted-foreground">{patient.email}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-1.5">
                          {patient.latestValue !== null ? <Badge variant={latestStatus.variant}>{patient.latestValue} mg/dl</Badge> : null}
                          <span className="text-[11px] text-muted-foreground tabular-nums">{patient.totalReadings} logs</span>
                        </span>
                      </span>
                    </button>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Unassign ${patient.name}`} onClick={() => handleUnassign(patient)}><UserMinus /></Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </aside>

        <section className={cn('flex min-w-0 flex-col gap-5', !showingReports && 'lg:col-span-8')}>
          {!selectedPatient ? (
            <Empty icon={Users} title="Select a patient" description="Choose an assigned patient to view their glucose records." className="min-h-64" />
          ) : <>
            <Card>
              <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                {showingReports ? (
                  <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <Field className="w-full sm:max-w-sm">
                      <FieldLabel>Patient</FieldLabel>
                      <Select value={String(selectedPatientId)} onValueChange={(value) => setSelectedPatientId(Number(value))}>
                        <SelectTrigger aria-label="Choose patient"><SelectValue placeholder="Choose a patient" /></SelectTrigger>
                        <SelectContent>
                          {patients.map((patient) => <SelectItem key={patient.id} value={String(patient.id)}>{patient.name} · {patient.email}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </Field>
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="doctor-date" className="text-xs font-medium text-muted-foreground">Report date</Label>
                      <Input id="doctor-date" type="date" max={today} value={selectedDate} onChange={(event) => { if (!event.target.value) return; setSelectedDate(event.target.value); setTrendMonth(event.target.value.slice(0, 7)); }} className="w-44" />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3.5">
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{initials(selectedPatient.name)}</div>
                      <div className="flex flex-col gap-0.5">
                        <h1 className="font-display text-lg font-bold text-foreground">{selectedPatient.name}</h1>
                        <p className="text-xs text-muted-foreground">{selectedPatient.email}{selectedPatient.latestReadingDate ? ` · Latest reading ${formatDisplayDate(selectedPatient.latestReadingDate)}` : ''}</p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="doctor-date" className="text-xs font-medium text-muted-foreground">Viewing date</Label>
                      <Input id="doctor-date" type="date" max={today} value={selectedDate} onChange={(event) => { if (!event.target.value) return; setSelectedDate(event.target.value); setTrendMonth(event.target.value.slice(0, 7)); }} className="w-44" />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {showingReports ? (
              <div className="flex flex-col gap-5">
                {loadingReports ? <div className="grid grid-cols-1 gap-4 md:grid-cols-3"><Skeleton className="h-56 w-full rounded-2xl" /><Skeleton className="h-56 w-full rounded-2xl" /><Skeleton className="h-56 w-full rounded-2xl" /></div> : (
                  <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-3">
                    <ReportCard title="Daily" stats={reports?.daily} emptyMessage="No readings logged for this date."><RotatingDailyReading readings={dailyReadings} /></ReportCard>
                    <ReportCard title="Month-to-date" stats={reports?.monthToDate} emptyMessage="No readings logged from the 1st through this date." />
                    <ReportCard title="Previous month" stats={reports?.monthly} emptyMessage="No readings logged in the previous month." />
                  </div>
                )}
                <GlucoseTrendChart month={trendMonth} onMonthChange={setTrendMonth} trendData={trendData} loading={loadingTrend} title={`${selectedPatient.name} — Monthly Trend`} />
              </div>
            ) : loadingReports ? (
              <Skeleton className="h-[28rem] w-full rounded-2xl" />
            ) : (
              <ReportCard title="Daily Summary" stats={reports?.daily} showRange={false} showStatus={false} showCountBadge={false} emptyMessage={`No readings recorded for ${formatDisplayDate(selectedDate)} yet.`}>
                <DailyProgress date={`${selectedPatientId}-${selectedDate}`} readings={dailyReadings} loading={loadingReports} />
                <DailyReadingsList readings={dailyReadings} readOnly />
              </ReportCard>
            )}
          </>}
        </section>
      </div>

      <Dialog open={assignOpen} onOpenChange={(open) => { setAssignOpen(open); if (!open) setAssignError(''); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign patient</DialogTitle>
            <DialogDescription>Link an existing patient account by email.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAssign} noValidate className="flex flex-col gap-4">
            {assignError ? <Alert variant="destructive"><AlertCircle /><AlertDescription>{assignError}</AlertDescription></Alert> : null}
            <Field>
              <FieldLabel>Patient account</FieldLabel>
              <Select value={selectedAssignableId} onValueChange={(value) => { setSelectedAssignableId(value); setAssignError(''); }} disabled={availableLoading || availablePatients.length === 0}>
                <SelectTrigger aria-label="Patient account">
                  <SelectValue placeholder={availableLoading ? 'Loading patients…' : availablePatients.length ? 'Choose a patient' : 'No available patients'} />
                </SelectTrigger>
                <SelectContent>
                  {availablePatients.map((patient) => <SelectItem key={patient.id} value={String(patient.id)}>{patient.name} · {patient.email}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={assigning || availableLoading || !selectedAssignableId}><UserPlus data-icon="inline-start" />{assigning ? 'Assigning…' : 'Assign patient'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
