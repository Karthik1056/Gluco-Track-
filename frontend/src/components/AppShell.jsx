import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Activity, BarChart3, ClipboardList, Droplets, LogOut, Stethoscope } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const PATIENT_LINKS = [
  { to: '/', label: 'Dashboard', icon: Activity, end: true },
  { to: '/readings', label: 'Readings', icon: ClipboardList },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
];

const DOCTOR_LINKS = [
  { to: '/doctor', label: 'Patients', icon: Stethoscope, end: true },
  { to: '/doctor/reports', label: 'Reports', icon: BarChart3 },
];

function getInitials(name = '') {
  return name
    .replace(/^Dr\.\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);

  const links = user?.role === 'doctor' ? DOCTOR_LINKS : PATIENT_LINKS;

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-card/95 backdrop-blur-md">
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <NavLink
              to={user?.role === 'doctor' ? '/doctor' : '/'}
              className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-foreground"
            >
              <span className="flex size-8.5 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-card">
                <Droplets className="size-4.5" />
              </span>
              <span>Sweety</span>
            </NavLink>

          </div>

          <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-7 sm:flex" aria-label="Main navigation">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => cn('inline-flex items-center gap-1.5 py-2 text-sm font-medium transition-colors', isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground')}>
                <Icon className="size-4" />{label}
              </NavLink>
            ))}
          </nav>

          <div className="relative ml-auto">
            <button type="button" aria-label="Open profile menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)} onBlur={(event) => { if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) setProfileOpen(false); }} className="flex size-9 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground ring-1 ring-primary/10 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {getInitials(user?.name)}
            </button>
            {profileOpen ? <div className="absolute top-12 right-0 z-50 w-56 rounded-xl border border-border bg-card p-2 shadow-elevated" role="menu">
              <div className="border-b border-border px-3 py-2">
                <p className="text-sm font-semibold text-foreground">{user?.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
              </div>
              <button type="button" role="menuitem" onClick={handleLogout} className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                <LogOut className="size-4" /> Log out
              </button>
            </div> : null}
          </div>
        </div>

        <nav
          className="flex items-center justify-center gap-5 overflow-x-auto px-4 pb-2 sm:hidden"
          aria-label="Mobile navigation"
        >
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )
              }
            >
              <Icon className="size-3.5" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="animate-page-enter mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-7 sm:px-6">
        {children}
      </main>
    </div>
  );
}
