import Link from 'next/link';

import { Logo } from '@/components/layout/logo';

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-base">
      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" aria-label="Pixel2Layer home">
          <Logo />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[12px] text-secondary transition-colors hover:text-primary"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M19 12H5M11 18l-6-6 6-6" />
          </svg>
          Back to home
        </Link>
      </header>

      <div className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-[420px]">
          <div className="rounded-xl border border-bordered bg-surface/90 p-7 shadow-[0_40px_120px_-60px_rgba(0,0,0,0.9)] backdrop-blur-sm sm:p-9">
            <h1 className="text-[30px] leading-[1.1] text-primary">{title}</h1>
            <p className="mt-2.5 text-[13px] leading-relaxed text-secondary">{subtitle}</p>

            <div className="mt-7">{children}</div>
          </div>
          <div className="mt-5 text-center text-[12px] text-secondary">{footer}</div>
        </div>
      </div>
    </main>
  );
}
