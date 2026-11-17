'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { AuthShell } from '@/components/layout/auth-shell';
import { register } from '@/lib/api';

function SignupForm() {
  const router = useRouter();
  const redirect = useSearchParams().get('redirect') ?? '/dashboard';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register({ email, password, name: name || undefined });
      router.replace(redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create an account."
      subtitle="Save projects, keep version history, and open them from any browser."
      footer={
        <>
          Already have an account?{' '}
          <Link
            href={`/login${redirect !== '/dashboard' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
            className="font-medium text-accent-fg transition-colors hover:text-[#a2e7cd]"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit} data-testid="signup-form">
        <label className="flex flex-col gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
            Name <span className="normal-case tracking-normal text-muted/70">(optional)</span>
          </span>
          <input
            type="text"
            placeholder="Ada Lovelace"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="field"
            autoComplete="name"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Email</span>
          <input
            type="email"
            required
            placeholder="you@studio.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
            autoComplete="email"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">Password</span>
          <input
            type="password"
            required
            minLength={8}
            placeholder="8+ characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
            autoComplete="new-password"
          />
        </label>
        {error && (
          <p className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[12px] text-danger" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn btn-primary mt-1 w-full">
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
