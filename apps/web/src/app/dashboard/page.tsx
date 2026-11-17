'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { NavBar } from '@/components/layout/nav-bar';
import {
  deleteProject,
  getCurrentUser,
  listProjects,
  updateProject,
  type AuthUser,
  type ProjectSummary,
} from '@/lib/api';
import { extractErrorMessage } from '@/lib/error-utils';
import { formatDate } from '@/lib/utils';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const me = await getCurrentUser();
      if (cancelled) return;
      if (!me) {
        router.replace(`/login?redirect=/dashboard`);
        return;
      }
      setUser(me);
      try {
        setProjects(await listProjects());
      } catch (e) {
        setError(extractErrorMessage(e, 'Failed to load projects.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleDelete = useCallback(
    async (id: string) => {
      if (!window.confirm('Delete this project? This cannot be undone.')) return;
      try {
        await deleteProject(id);
        setProjects((prev) => prev.filter((p) => p.id !== id));
      } catch (e) {
        setError(extractErrorMessage(e, 'Delete failed.'));
      }
    },
    [],
  );

  const startRename = useCallback((id: string, name: string) => {
    setRenamingId(id);
    setRenameValue(name);
  }, []);

  const commitRename = useCallback(
    async (id: string) => {
      const name = renameValue.trim();
      if (!name) {
        setRenamingId(null);
        return;
      }
      try {
        await updateProject(id, { name });
        setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
      } catch (e) {
        setError(extractErrorMessage(e, 'Rename failed.'));
      } finally {
        setRenamingId(null);
      }
    },
    [renameValue],
  );

  const openProject = useCallback(
    (id: string) => router.push(`/editor?project=${id}`),
    [router],
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-base">
        <NavBar user={null} />
        <main className="flex min-h-[60vh] items-center justify-center">
          <div className="flex items-center gap-3 text-[13px] text-secondary">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
            Loading…
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base">
      <NavBar
        user={user}
        onUserChange={(newUser) => {
          if (!newUser) router.push('/');
        }}
      />

      <main className="relative">
        <div className="relative mx-auto max-w-5xl px-5 pb-24 pt-14 sm:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[clamp(2rem,4vw,2.75rem)] leading-[1.05] text-primary">
                Your projects
              </h1>
              <p className="mt-3 max-w-md text-[13px] leading-relaxed text-secondary">
                Open a saved project or start a new one. Every save keeps a version
                history.
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="btn btn-primary self-start sm:self-auto"
            >
              New from image
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>

          {error && (
            <p className="mt-6 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger" role="alert">
              {error}
            </p>
          )}

          {projects.length === 0 ? (
            <div className="mt-12 rounded-xl border border-dashed border-bordered-strong bg-surface/40 px-6 py-16 text-center">
              <p className="font-display text-[22px] text-primary">No projects yet</p>
              <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-secondary">
                Upload an image, save the project, and it will show up here.
              </p>
              <button
                type="button"
                onClick={() => router.push('/')}
                className="btn btn-primary mt-7"
              >
                Start a project from an image
              </button>
            </div>
          ) : (
            <div className="mt-10 overflow-hidden rounded-xl border border-bordered bg-surface">
              <div className="flex items-center justify-between border-b border-bordered px-5 py-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                  All projects
                </span>
                <span className="font-mono text-[10px] text-muted">
                  {String(projects.length).padStart(2, '0')}
                </span>
              </div>
              <ul className="flex flex-col" data-testid="project-list">
                {projects.map((p, index) => (
                  <li
                    key={p.id}
                    className={`group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-raised/60 ${
                      index > 0 ? 'border-t border-bordered' : ''
                    }`}
                    data-testid="project-row"
                  >
                    <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-md border border-bordered bg-base text-[12px] text-accent-fg sm:flex">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                        <path d="M4 4h10l6 6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />
                        <path d="M14 4v6h6" />
                      </svg>
                    </span>
                    <button
                      type="button"
                      onClick={() => openProject(p.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      {renamingId === p.id ? (
                        <input
                          autoFocus
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onBlur={() => void commitRename(p.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void commitRename(p.id);
                            if (e.key === 'Escape') setRenamingId(null);
                          }}
                          className="h-8 w-full max-w-xs rounded-[6px] border border-bordered-strong bg-raised px-2 text-[13px] outline-none focus:border-accent"
                        />
                      ) : (
                        <span className="block truncate font-display text-[16px] text-primary transition-colors group-hover:text-accent-fg">
                          {p.name}
                        </span>
                      )}
                      <span className="mt-1 block text-[11px] text-muted">
                        Edited {formatDate(p.updatedAt)}
                      </span>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startRename(p.id, p.name)}
                        className="btn btn-ghost btn-sm"
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(p.id)}
                        className="btn btn-sm text-danger hover:bg-danger/10"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => openProject(p.id)}
                        aria-label={`Open ${p.name}`}
                        className="ml-1 hidden h-8 w-8 items-center justify-center rounded-md border border-bordered text-secondary transition-colors hover:border-bordered-strong hover:text-primary sm:flex"
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
