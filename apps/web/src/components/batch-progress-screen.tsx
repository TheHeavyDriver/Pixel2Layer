'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import { type BatchJob, type JobResponse, subscribeToJob } from '@/lib/api';

interface BatchProgressScreenProps {
  batchId: string;
  initialJobs: BatchJob[];
  onCancel: () => void;
}

type RowState = Record<string, JobResponse>;

export function BatchProgressScreen({
  batchId,
  initialJobs,
  onCancel,
}: BatchProgressScreenProps) {
  const router = useRouter();
  const [jobs, setJobs] = useState<BatchJob[]>(initialJobs);
  const [rows, setRows] = useState<RowState>({});
  const [done, setDone] = useState(0);
  const [failed, setFailed] = useState(0);
  const rowRef = useRef<RowState>({});

  const updateRow = useCallback((jobId: string, job: JobResponse) => {
    rowRef.current = { ...rowRef.current, [jobId]: job };
    setRows(rowRef.current);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const controllers: AbortController[] = [];

    const count = () => {
      if (!cancelled) {
        setDone(Object.values(rowRef.current).filter((r) => r.status === 'done').length);
        setFailed(Object.values(rowRef.current).filter((r) => r.status === 'failed').length);
      }
    };

    initialJobs.forEach((j) => {
      const controller = new AbortController();
      controllers.push(controller);
      import('@/lib/api').then(({ subscribeToJob }) =>
        subscribeToJob(j.id, (snap) => {
          updateRow(j.id, snap);
          if (snap.status === 'done' || snap.status === 'failed') count();
        }).catch(() => {
          updateRow(j.id, { id: j.id, uploadId: j.uploadId, status: 'failed', stage: 'failed', stageProgress: 0, progress: 0, error: 'failed' });
          count();
        }),
      );
    });

    return () => {
      cancelled = true;
      controllers.forEach((c) => c.abort());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const total = jobs.length;
  const completed = done + failed;
  const overallPct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const openResult = useCallback(
    (j: BatchJob) => {
      const row = rows[j.id];
      if (row?.status === 'done' || row?.status === 'failed') {
        router.push(`/editor?job=${j.id}`);
      }
    },
    [rows, router],
  );

  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-base">
      <div className="relative flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-[600px]">
          <div className="text-center">
            <h1 className="text-[clamp(2rem,4.5vw,2.75rem)] leading-[1.05] text-primary">
              Processing {total} {total === 1 ? 'image' : 'images'}
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-secondary">
              Each image is converted separately in the same batch.
            </p>
          </div>

          <div className="mt-9 overflow-hidden rounded-xl border border-bordered bg-surface">
            <div className="flex items-center justify-between border-b border-bordered px-5 py-4">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                Batch
              </span>
              <div className="flex items-center gap-3 font-mono text-[10px] text-muted">
                <span className="text-accent-fg">{done} done</span>
                {failed > 0 && <span className="text-danger">{failed} failed</span>}
                <span>{total} total</span>
              </div>
            </div>

            <ul className="flex flex-col" data-testid="batch-list">
              {jobs.map((j, index) => {
                const row = rows[j.id];
                const status = row?.status ?? j.status;
                const pct = row?.progress ?? j.progress;
                return (
                  <li
                    key={j.id}
                    className={`px-5 py-3.5 ${index > 0 ? 'border-t border-bordered' : ''}`}
                    data-testid="batch-row"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                          status === 'done'
                            ? 'border-accent/50 bg-accent/15 text-accent-fg'
                            : status === 'failed'
                              ? 'border-danger/50 bg-danger/15 text-danger'
                              : 'animate-pulse border-accent bg-accent/10 text-accent-fg'
                        }`}
                      >
                        {status === 'done' ? '✓' : status === 'failed' ? '✕' : ''}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-[11px] text-secondary">
                            {j.uploadId.slice(0, 8)}…
                          </span>
                          <span className="font-mono text-[10px] text-muted">
                            {Math.round(pct * 100)}%
                          </span>
                        </div>
                        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-raised">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              status === 'failed' ? 'bg-danger' : 'bg-accent'
                            }`}
                            style={{ width: `${Math.round(pct * 100)}%` }}
                          />
                        </div>
                      </div>
                      {(status === 'done' || status === 'failed') && (
                        <button
                          type="button"
                          onClick={() => openResult(j)}
                          className="btn btn-outline btn-sm shrink-0"
                          data-testid={`open-${j.id}`}
                        >
                          Open
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-bordered px-5 py-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-raised">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${overallPct}%` }}
                />
              </div>
              <p className="mt-2 text-right font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                {completed}/{total} done
              </p>
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <button type="button" onClick={onCancel} className="btn btn-ghost btn-sm">
              Cancel batch
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
