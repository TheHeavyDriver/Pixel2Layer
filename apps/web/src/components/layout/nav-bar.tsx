'use client';

import { useRouter } from 'next/navigation';

import type { AuthUser } from '@/lib/api';
import { logout } from '@/lib/api';
import { Logo } from '@/components/layout/logo';

interface NavBarProps {
  user: AuthUser | null;
  onUserChange?: (user: AuthUser | null) => void;
  showTemplatesLink?: boolean;
}

export function NavBar({ user, onUserChange, showTemplatesLink = false }: NavBarProps) {
  const router = useRouter();

  function handleLogout() {
    logout();
    onUserChange?.(null);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-bordered bg-base/80 backdrop-blur-xl">
      <nav className="flex h-[68px] w-full items-center justify-between gap-4 px-5 sm:px-8">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="shrink-0"
          aria-label="Pixel2Layer home"
        >
          <Logo />
        </button>

        <div className="hidden items-center gap-1 md:flex">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded-md px-3 py-2 text-[13px] text-secondary transition-colors hover:text-primary"
          >
            Upload
          </button>
          <button
            type="button"
            onClick={() => router.push('/templates')}
            className="rounded-md px-3 py-2 text-[13px] text-secondary transition-colors hover:text-primary"
          >
            Templates
          </button>
          <button
            type="button"
            onClick={() => router.push(user ? '/dashboard' : '/login')}
            className="rounded-md px-3 py-2 text-[13px] text-secondary transition-colors hover:text-primary"
          >
            Projects
          </button>
        </div>

        <div className="flex items-center gap-2">
          {showTemplatesLink && (
            <button
              type="button"
              onClick={() => router.push('/templates')}
              className="hidden h-9 rounded-md border border-bordered-strong px-4 text-[12px] font-medium text-secondary transition-colors hover:border-[#47524a] hover:text-primary sm:inline-flex sm:items-center"
            >
              Templates
            </button>
          )}
          {user ? (
            <>
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="hidden h-9 items-center rounded-md px-3 text-[12px] font-medium text-secondary transition-colors hover:text-primary sm:inline-flex"
              >
                My projects
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-9 items-center rounded-md border border-bordered-strong px-4 text-[12px] font-medium text-secondary transition-colors hover:border-[#47524a] hover:text-primary"
                data-testid="logout-btn"
              >
                Log out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => router.push('/login')}
              className="inline-flex h-9 items-center rounded-md bg-accent px-4 text-[12px] font-medium text-white transition-colors hover:bg-accent-hover"
            >
              Sign in
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
