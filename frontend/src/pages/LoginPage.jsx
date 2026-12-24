import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Droplets, Eye, EyeOff } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import SwarmCursor from '@/components/SwarmCursor';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function AuthBrandPanel() {
  const reduceMotion = useReducedMotion();
  return (
    <div className="relative hidden overflow-hidden bg-gradient-to-br from-teal-950 via-teal-900 to-slate-900 p-10 text-white lg:flex lg:w-[46%]">
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 25%, #2dd4bf 0%, transparent 45%), radial-gradient(circle at 80% 80%, #0d9488 0%, transparent 40%)',
        }}
      />

      <div className="absolute top-10 left-10 z-20 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-white/12 ring-1 ring-white/20 backdrop-blur-sm">
          <Droplets className="size-5 text-teal-200" />
        </span>
        <span className="font-display text-xl font-bold tracking-tight">Sweety</span>
      </div>

      <div className="relative z-10 flex h-full w-full items-center justify-center">
        <div className="flex h-full w-full items-center justify-center">
          <div className="flex w-full max-w-3xl flex-col gap-6">
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white">Clear daily glucose tracking for patients and care teams.</h2>
            <div className="rounded-2xl border border-white/12 bg-white/6 p-5 backdrop-blur-sm">
              <div className="mb-3 flex items-center justify-between text-xs text-teal-100/75"><span>Target Range Preview</span><span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 font-medium text-emerald-200">70–180 mg/dl</span></div>
              <svg viewBox="0 0 360 110" className="h-24 w-full overflow-visible" aria-hidden="true">
                <rect x="0" y="28" width="360" height="52" rx="6" fill="#2dd4bf" fillOpacity="0.12" />
                <line x1="0" y1="28" x2="360" y2="28" stroke="#5eead4" strokeOpacity="0.3" strokeDasharray="4 4" />
                <line x1="0" y1="80" x2="360" y2="80" stroke="#5eead4" strokeOpacity="0.3" strokeDasharray="4 4" />
                <motion.path d="M0 64 C40 50, 70 72, 110 54 C150 36, 180 62, 220 46 C260 32, 300 58, 360 40" fill="none" stroke="#5eead4" strokeWidth="2.75" strokeLinecap="round" initial={reduceMotion ? false : { pathLength: 0, opacity: 0.55 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1], delay: 0.15 }} />
                {[[0, 64], [110, 54], [220, 46], [360, 40]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="4.5" fill="#0f766e" stroke="#99f6e4" strokeWidth="2" />)}
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    const nextErrors = {};
    if (!cleanEmail) nextErrors.email = 'Please enter your email.';
    if (!password) nextErrors.password = 'Please enter your password.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login({ email: cleanEmail, password });
      navigate(user.role === 'doctor' ? '/doctor' : '/', { replace: true });
    } catch (err) {
      setError(err?.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-background">
      <AuthBrandPanel />

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-md flex-col gap-7">
          <div className="flex items-center gap-2.5 lg:hidden">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-card">
              <Droplets className="size-4.5" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-foreground">
              Sweety
            </span>
          </div>

          <section className="w-full rounded-[1.75rem] border border-white/80 bg-white/85 p-7 shadow-[0_24px_70px_-30px_rgba(15,118,110,0.28)] ring-1 ring-slate-900/[0.035] backdrop-blur-xl sm:p-9">
          <div className="mb-7 flex items-start gap-3.5">
            <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-primary ring-1 ring-primary/10">
              <Droplets className="size-5" />
            </span>
            <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
            Sign in to your account
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Welcome back to Sweety.</p>
            </div>
          </div>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            {error ? (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : null}

            <FieldGroup>
              <Field invalid={Boolean(fieldErrors.email)}>
                <FieldLabel htmlFor="login-email">Email</FieldLabel>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  aria-invalid={Boolean(fieldErrors.email)}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                />
                <FieldError>{fieldErrors.email}</FieldError>
              </Field>

              <Field invalid={Boolean(fieldErrors.password)}>
                <FieldLabel htmlFor="login-password">Password</FieldLabel>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    aria-invalid={Boolean(fieldErrors.password)}
                    className="pr-10"
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <FieldError>{fieldErrors.password}</FieldError>
              </Field>
            </FieldGroup>

            <Button type="submit" size="lg" className="mt-1 w-full" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>
          </section>

          <p className="rounded-full border border-border/70 bg-white/65 px-5 py-3 text-center text-sm text-muted-foreground shadow-sm">
            New patient?{' '}
            <Link to="/register" className="font-medium text-primary hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}


