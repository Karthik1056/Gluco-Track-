import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, UserMinus, UserPlus, Users } from 'lucide-react';
import {
  assignPatientApi,
  getPatientReportsApi,
  getPatientTrendApi,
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
import { ReportCard } from '@/components/ReportCard';
import { DailyReadingsList } from '@/components/DailyReadingsList';
import { GlucoseTrendChart } from '@/components/GlucoseTrendChart';
import { formatDisplayDate, getCurrentLocalMonth, getLocalToday } from '@/utils/dates';
import { getGlucoseStatus } from '@/utils/slots';
import { cn } from '@/lib/utils';

function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function DoctorPage() {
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

  const [assignEmail, setAssignEmail] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignSuccess, setAssignSuccess] = useState('');
  const [assigning, setAssigning] = useState(false);

  const loadPatients = useCallback(async (preferredId = null) => {
    setLoadingPatients(true);
    try {
      const res = await listPatientsApi();
      const list = res.data;
      setPatients(list);
      setSelectedPatientId((prev) => {
        if (preferredId && list.some((p) => p.id === preferredId)) return preferredId;
        if (prev && list.some((p) => p.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
    } finally {
      setLoadingPatients(false);
    }
  }, []);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  useEffect(() => {
    if (!selectedPatientId) {
      setReports(null);
      setTrendData(null);
      return;
    }
    setLoadingReports(true);
    getPatientReportsApi(selectedPatientId, selectedDate)
      .then((res) => setReports(res.data))
      .catch(() => setReports(null))
      .finally(() => setLoadingReports(false));
  }, [selectedPatientId, selectedDate]);

  useEffect(() => {
    if (!selectedPatientId) return;
    setLoadingTrend(true);
    getPatientTrendApi(selectedPatientId, trendMonth)
      .then((res) => setTrendData(res.data))
      .catch(() => setTrendData(null))
      .finally(() => setLoadingTrend(false));
  }, [selectedPatientId, trendMonth]);

  async function handleAssign(e) {
    e.preventDefault();
    setAssignError('');
    setAssignSuccess('');

    const email = assignEmail.trim();
    if (!email) {
      setAssignError('Please enter a patient email address.');
      return;
    }

    setAssigning(true);
    try {
      const res = await assignPatientApi(email);
      setAssignEmail('');
      setAssignSuccess(`Assigned ${res.data.name} (${res.data.email}).`);
      await loadPatients(res.data.id);
    } catch (err) {
      setAssignError(err?.message || 'Unable to assign patient.');
    } finally {
      setAssigning(false);
    }
  }

  async function handleUnassign(patient) {
    setAssignError('');
    setAssignSuccess('');
    await unassignPatientApi(patient.id);
    setAssignSuccess(`Removed ${patient.name} from your patient list.`);
    await loadPatients();
  }

  const selectedPatient = patients.find((p) => p.id === selectedPatientId) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Doctor Portal
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage assigned patients and inspect their read-only glucose reports and trends.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Assign patient</CardTitle>
              <CardDescription>Link an existing patient account by email.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAssign} noValidate className="flex flex-col gap-3">
                {assignSuccess ? (
                  <Alert variant="success">
                    <CheckCircle2 />
                    <AlertDescription>{assignSuccess}</AlertDescription>
                  </Alert>
                ) : null}

                {assignError ? (
                  <Alert variant="destructive">
                    <AlertCircle />
                    <AlertDescription>{assignError}</AlertDescription>
                  </Alert>
                ) : null}

                <Field>
                  <FieldLabel htmlFor="assign-email">Patient email</FieldLabel>
                  <Input
                    id="assign-email"
                    type="email"
                    placeholder="meera@glucotrack.local"
                    value={assignEmail}
                    onChange={(e) => {
                      setAssignEmail(e.target.value);
                      setAssignError('');
                    }}
                  />
                </Field>

                <Button type="submit" disabled={assigning}>
                  <UserPlus data-icon="inline-start" />
                  {assigning ? 'Assigning...' : 'Assign patient'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Assigned patients ({patients.length})</CardTitle>
              <CardDescription>Select a patient to view read-only reports.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {loadingPatients ? (
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>
              ) : patients.length === 0 ? (
                <Empty
                  icon={Users}
                  title="No patients assigned"
                  description="Use the form above to link a patient by email."
                />
              ) : (
                patients.map((patient) => {
                  const active = patient.id === selectedPatientId;
                  const latestStatus = getGlucoseStatus(patient.latestValue);

                  return (
                    <div
                      key={patient.id}
                      className={cn(
                        'flex items-start justify-between gap-2 rounded-xl border p-3 transition-[background-color,border-color] duration-150',
                        active
                          ? 'border-primary/60 bg-accent/55'
                          : 'border-border/80 bg-card hover:bg-muted/40',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPatientId(patient.id)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left cursor-pointer"
                      >
                        <div
                          className={cn(
                            'flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                            active
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {initials(patient.name)}
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {patient.name}
                          </span>
                          <span className="truncate text-xs text-muted-foreground">
                            {patient.email}
                          </span>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            {patient.latestValue !== null ? (
                              <Badge variant={latestStatus.variant}>
                                {patient.latestValue} mg/dl
                              </Badge>
                            ) : null}
                            <span className="text-[11px] text-muted-foreground tabular-nums">
                              {patient.totalReadings} logs
                            </span>
                          </div>
                        </div>
                      </button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Unassign ${patient.name}`}
                        onClick={() => handleUnassign(patient)}
                      >
                        <UserMinus />
                      </Button>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-8">
          {!selectedPatient ? (
            <Empty
              icon={Users}
              title="Select a patient"
              description="Choose an assigned patient on the left to inspect their reports and trend chart."
              className="min-h-64"
            />
          ) : (
            <>
              <Card>
                <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3.5">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      {initials(selectedPatient.name)}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-foreground">
                          {selectedPatient.name}
                        </h2>
                        <Badge variant="outline">Read-only</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {selectedPatient.email}
                        {selectedPatient.latestReadingDate
                          ? ` · Latest reading ${formatDisplayDate(selectedPatient.latestReadingDate)}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label htmlFor="doctor-date" className="text-xs font-medium text-muted-foreground">
                      Report date
                    </Label>
                    <Input
                      id="doctor-date"
                      type="date"
                      max={today}
                      value={selectedDate}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        setSelectedDate(e.target.value);
                        setTrendMonth(e.target.value.slice(0, 7));
                      }}
                      className="w-44"
                    />
                  </div>
                </CardContent>
              </Card>

              {loadingReports ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <Skeleton className="h-56 w-full rounded-2xl" />
                  <Skeleton className="h-56 w-full rounded-2xl" />
                  <Skeleton className="h-56 w-full rounded-2xl" />
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <ReportCard
                    title="Daily"
                    stats={reports?.daily}
                    emptyMessage="No readings logged for this date."
                  >
                    <DailyReadingsList readings={reports?.daily?.readings ?? []} readOnly />
                  </ReportCard>
                  <ReportCard
                    title="Month-to-date"
                    stats={reports?.monthToDate}
                    emptyMessage="No readings logged from the 1st through this date."
                  />
                  <ReportCard
                    title="Previous month"
                    stats={reports?.monthly}
                    emptyMessage="No readings logged in the previous month."
                  />
                </div>
              )}

              <GlucoseTrendChart
                month={trendMonth}
                onMonthChange={setTrendMonth}
                trendData={trendData}
                loading={loadingTrend}
                title={`${selectedPatient.name} — Monthly Trend`}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
