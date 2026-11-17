'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { NavBar } from '@/components/layout/nav-bar';
import {
  createProject,
  deleteTemplate,
  getCurrentUser,
  getToken,
  listTemplates,
  type AuthUser,
  type TemplateSummary,
} from '@/lib/api';
import { extractErrorMessage } from '@/lib/error-utils';
import { formatDate } from '@/lib/utils';

export default function TemplatesPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [templates, setTemplates] = useState<TemplateSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      const me = await getCurrentUser();
      if (!cancelled) setUser(me);
      try {
        setTemplates(await listTemplates());
      } catch (e) {
        if (!cancelled) setError(extractErrorMessage(e, 'Failed to load templates.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const useTemplate = useCallback(
    async (t: TemplateSummary) => {
      setBusyId(t.id);
      setError(null);
      try {
        if (getToken()) {
          // signed in: create a project from the template and open it
          const { getTemplate } = await import('@/lib/api');
          const full = await getTemplate(t.id);
          const project = await createProject(`${t.name} copy`, full.sceneGraph);
          router.push(`/editor?project=${project.id}`);
        } else {
          // signed out: open the template anonymously in the editor
          router.push(`/editor?template=${t.id}`);
        }
      } catch (e) {
        setError(extractErrorMessage(e, 'Could not open template.'));
        setBusyId(null);
      }
    },
    [router],
  );

  const removeTemplate = useCallback(
    async (t: TemplateSummary) => {
      if (!window.confirm('Delete this template?')) return;
      try {
        await deleteTemplate(t.id);
        setTemplates((prev) => prev.filter((x) => x.id !== t.id));
      } catch (e) {
        setError(extractErrorMessage(e, 'Delete failed.'));
      }
    },
    [],
  );

  return (
    <div className="min-h-screen bg-base">
      <NavBar user={user} onUserChange={setUser} />

      <main className="relative">
        <div className="relative mx-auto max-w-6xl px-5 pb-24 pt-14 sm:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-[clamp(2rem,4vw,2.75rem)] leading-[1.05] text-primary">
                Templates
              </h1>
              <p className="mt-3 max-w-md text-[13px] leading-relaxed text-secondary">
                Templates are editable projects. Open one and change whatever you
                need.
              </p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="btn btn-outline self-start sm:self-auto"
            >
              Upload an image
            </button>
          </div>

          {error && (
            <p className="mt-6 rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger" role="alert">
              {error}
            </p>
          )}

          {loading ? (
            <div className="mt-24 flex items-center justify-center gap-3 text-[13px] text-secondary">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent border-t-transparent" />
              Loading templates…
            </div>
          ) : templates.length === 0 ? (
            <div className="mt-12 rounded-xl border border-dashed border-bordered-strong bg-surface/40 px-6 py-16 text-center">
              <p className="font-display text-[22px] text-primary">No templates yet</p>
              <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-secondary">
                Save a project as a template from the editor.
              </p>
              <button
                type="button"
                onClick={() => router.push('/')}
                className="btn btn-primary mt-7"
              >
                Start from an image
              </button>
            </div>
          ) : (
            <ul
              className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              data-testid="template-grid"
            >
              {templates.map((t, index) => (
                <li
                  key={t.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-bordered bg-surface transition-colors hover:border-bordered-strong"
                  data-testid="template-card"
                >
                  <div className="relative aspect-[3/2] overflow-hidden border-b border-bordered bg-base">
                    <TemplatePreview index={index} />
                    <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-black/40 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-white/80 backdrop-blur-sm">
                      Template
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <p className="truncate font-display text-[17px] tracking-[-0.015em] text-primary">
                      {t.name}
                    </p>
                    <p className="mt-1 text-[11px] text-muted">
                      Added {formatDate(t.createdAt)}
                    </p>

                    <div className="mt-auto flex items-center gap-2 pt-5">
                      <button
                        type="button"
                        onClick={() => void useTemplate(t)}
                        disabled={busyId === t.id}
                        className="btn btn-primary btn-sm flex-1"
                        data-testid="use-template-btn"
                      >
                        {busyId === t.id ? 'Opening…' : 'Use template'}
                      </button>
                      {user?.id === t.ownerId && (
                        <button
                          type="button"
                          onClick={() => void removeTemplate(t)}
                          className="btn btn-sm text-danger hover:bg-danger/10"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}

function TemplatePreview({ index }: { index: number }) {
  const variant = index % 3;

  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <div className="relative h-full w-full max-w-[240px] overflow-hidden rounded-[3px] border border-white/10 bg-[#e9e5da] shadow-[0_18px_50px_-20px_rgba(0,0,0,0.8)] transition-transform duration-500 group-hover:scale-[1.02]">
        {variant === 0 && (
          <>
            <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full bg-[#238365]" />
            <div className="absolute bottom-5 left-5 right-5">
              <div className="h-2 w-4/5 bg-[#0b100d]" />
              <div className="mt-1.5 h-2 w-3/5 bg-[#0b100d]" />
              <div className="mt-4 h-px w-full bg-[#0b100d]/20" />
              <div className="mt-3 flex items-center justify-between">
                <div className="h-1 w-14 bg-[#0b100d]/40" />
                <div className="h-1 w-8 bg-[#0b100d]/30" />
              </div>
            </div>
          </>
        )}

        {variant === 1 && (
          <>
            <div className="absolute inset-y-0 left-0 w-[38%] bg-[#0b100d]" />
            <div className="absolute inset-y-5 left-[18%] w-px bg-[#e9e5da]/30" />
            <div className="absolute bottom-5 right-5 top-5 left-[48%] flex flex-col justify-end">
              <div className="mb-auto h-6 w-6 rounded-full border border-[#0b100d]/40" />
              <div className="h-2 w-full bg-[#0b100d]" />
              <div className="mt-1.5 h-2 w-2/3 bg-[#0b100d]" />
              <div className="mt-3 h-1 w-20 bg-[#0b100d]/35" />
            </div>
            <div className="absolute bottom-4 left-4 font-mono text-[7px] uppercase tracking-[0.2em] text-[#e9e5da]/60">
              02
            </div>
          </>
        )}

        {variant === 2 && (
          <>
            <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
              <div className="h-1.5 w-10 bg-[#0b100d]" />
              <div className="h-1.5 w-4 bg-[#0b100d]/40" />
            </div>
            <div className="absolute left-4 right-4 top-1/2 grid -translate-y-1/2 grid-cols-2 gap-1.5">
              <div className="h-12 rounded-[2px] bg-[#238365]" />
              <div className="h-12 rounded-[2px] border border-[#0b100d]/20 bg-[#0b100d]/5" />
              <div className="h-8 rounded-[2px] border border-[#0b100d]/20 bg-[#0b100d]/5" />
              <div className="h-8 rounded-[2px] bg-[#0b100d]" />
            </div>
            <div className="absolute bottom-4 left-4 right-4 h-1 bg-[#0b100d]/25" />
          </>
        )}
      </div>
    </div>
  );
}
