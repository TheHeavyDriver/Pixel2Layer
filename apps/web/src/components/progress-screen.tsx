'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { getJob, subscribeToJob, STAGES, type JobResponse, type Stage } from '@/lib/api';
import { extractErrorMessage } from '@/lib/error-utils';

interface ProgressScreenProps {
  jobId: string;
  onDone: (job: JobResponse) => void;
  onCancel: () => void;
}

const STAGE_LABELS: Record<(typeof STAGES)[number], string> = {
  uploading: 'Uploading',
  analyzing: 'Analyzing image',
  text: 'Detecting text',
  shapes: 'Finding shapes',
  colors: 'Extracting colors',
  segmenting: 'Segmenting photos',
  vectorizing: 'Vectorizing graphics',
  building: 'Building layers',
  exporting: 'Exporting',
};

type StageState = 'pending' | 'running' | 'done' | 'failed';

export function ProgressScreen({ jobId, onDone, onCancel }: ProgressScreenProps) {
  const [job, setJob] = useState<JobResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [displayPercent, setDisplayPercent] = useState(0);
  const [finishedJob, setFinishedJob] = useState<JobResponse | null>(null);

  useEffect(() => {
    let cancelled = false;

    // import api lazily to avoid evaluating on the server
    import('@/lib/api').then(async ({ subscribeToJob }) => {
      try {
        const final = await subscribeToJob(jobId, (j) => {
          if (!cancelled) setJob(j);
        });
        if (cancelled) return;
        setJob(final);
        if (final.status === 'done') {
          // Navigation waits for the on-screen counter to reach 100%.
          setFinishedJob(final);
        } else {
          onDone(final);
        }
      } catch (e) {
        if (!cancelled) setError(extractErrorMessage(e, 'Processing failed.'));
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  const targetPercent = Math.min(
    100,
    Math.max(0, Math.round((job?.progress ?? 0) * 100)),
  );
  const targetPercentRef = useRef(targetPercent);
  targetPercentRef.current = targetPercent;

  // Ease the displayed number toward the latest server value. Steps are at
  // least one point so the counter always reaches its target, even when the
  // SSE stream delivers every stage almost instantly.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setDisplayPercent((current) => {
        const target = targetPercentRef.current;
        if (current >= target) return current;
        const remaining = target - current;
        const step = Math.max(1, Math.ceil(remaining * 0.12));
        return Math.min(target, current + step);
      });
    }, 50);
    return () => window.clearInterval(timer);
  }, []);

  // Hold at 100% briefly so completion is visible before opening the canvas.
  useEffect(() => {
    if (!finishedJob || displayPercent < 100) return;
    const timer = window.setTimeout(() => onDone(finishedJob), 700);
    return () => window.clearTimeout(timer);
  }, [finishedJob, displayPercent, onDone]);

  const stageStates = useMemo(() => {
    if (!job) return {} as Record<Stage, StageState>;
    const idx = STAGES.indexOf(job.stage as Stage);
    const out = {} as Record<Stage, StageState>;
    STAGES.forEach((s, i) => {
      if (job.status === 'failed' && s === job.stage) out[s] = 'failed';
      else if (i < idx || job.status === 'done') out[s] = 'done';
      else if (i === idx) out[s] = 'running';
      else out[s] = 'pending';
    });
    return out;
  }, [job]);

  const percent = Math.round(displayPercent);
  const complete = percent >= 100;
  const finalizing = job?.status === 'done' && !complete;

  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-base">
      <div className="relative flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-[560px]">
          <div className="text-center">
            <h1 className="text-[clamp(2rem,4.5vw,2.75rem)] leading-[1.05] text-primary">
              {complete ? 'Layers ready' : 'Building your layers'}
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-[13px] leading-relaxed text-secondary">
              {complete
                ? 'Opening the editor…'
                : 'Simple posters take about 5 seconds. Complex photos can take longer.'}
            </p>
          </div>

          <div className="mt-9 overflow-hidden rounded-xl border border-bordered bg-surface">
            <div className="flex items-end justify-between border-b border-bordered px-5 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                  Progress
                </p>
                <p className="mt-1 text-[13px] text-primary">
                  {complete
                    ? 'Opening editor'
                    : finalizing
                      ? 'Finishing up'
                      : job?.stage
                        ? STAGE_LABELS[job.stage as (typeof STAGES)[number]] ?? 'Preparing'
                        : 'Preparing'}
                </p>
              </div>
              <span className="font-display text-[34px] leading-none text-accent-fg">
                {percent}
                <span className="ml-0.5 text-[15px] text-muted">%</span>
              </span>
            </div>

            <div className="px-5 py-3">
              {STAGES.map((s, index) => {
                const state = stageStates[s];
                const isCurrent = state === 'running';
                return (
                  <div
                    key={s}
                    className={`flex items-center gap-3 border-b border-bordered/60 py-2.5 text-[12.5px] last:border-b-0 ${
                      state === 'pending' ? 'text-muted' : 'text-primary'
                    }`}
                    data-testid={`stage-${s}`}
                  >
                    <span className="w-5 shrink-0 font-mono text-[9px] text-muted">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {state === 'done' ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full border border-accent/50 bg-accent/15 text-[9px] text-accent-fg">
                        ✓
                      </span>
                    ) : state === 'failed' ? (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full border border-danger/50 bg-danger/15 text-[9px] text-danger">
                        ✕
                      </span>
                    ) : isCurrent ? (
                      <span className="h-4 w-4 animate-pulse rounded-full border-2 border-accent bg-accent/20" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-bordered-strong" />
                    )}
                    <span className="flex-1">{STAGE_LABELS[s]}</span>
                    {state === 'running' && isCurrent && (
                      <span className="font-mono text-[11px] text-accent-fg">
                        {Math.round((job?.stageProgress ?? 0) * 100)}%
                      </span>
                    )}
                    {state === 'done' && <span className="font-mono text-[10px] text-muted">done</span>}
                  </div>
                );
              })}
            </div>

            <div className="border-t border-bordered px-5 py-4">
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-raised"
                data-testid="overall-progress"
              >
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="mt-2 text-right font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                {complete ? 'Opening editor…' : `${percent}% complete`}
              </p>
            </div>

            {error && (
              <div className="mx-5 mb-5 rounded-md border border-danger/30 bg-danger/10 p-3 text-[12px] text-danger">
                {error}
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-center">
            <button type="button" onClick={onCancel} className="btn btn-ghost btn-sm">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
