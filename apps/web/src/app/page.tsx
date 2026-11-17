'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { BatchProgressScreen } from '@/components/batch-progress-screen';
import { Logo } from '@/components/layout/logo';
import { NavBar } from '@/components/layout/nav-bar';
import { extractErrorMessage } from '@/lib/error-utils';
import { ProgressScreen } from '@/components/progress-screen';
import { UploadModal } from '@/components/upload-modal';
import {
  createBatch,
  createJob,
  getCurrentUser,
  uploadImage,
  type AuthUser,
  type Batch,
  type JobResponse,
} from '@/lib/api';

const WORKFLOWS = [
  {
    index: '01',
    title: 'Upload an image',
    description:
      'Drop in a PNG, JPG, or WebP. The app finds text, shapes, colors, vectors, and photo regions, and puts each one on its own layer.',
    meta: 'About 5 seconds',
  },
  {
    index: '02',
    title: 'Edit the layers',
    description:
      'Change text, fonts, fills, and colors. Crop or cut out photos and edit vector paths on the canvas.',
    meta: 'Layer editing',
  },
  {
    index: '03',
    title: 'Export the result',
    description:
      'Download a PNG, JPG, SVG, or PDF, or save a .p2l project file to open later.',
    meta: '5 formats',
  },
];

const FEATURES = [
  {
    title: 'Text and fonts',
    description:
      'OCR extracts copy and matches it to a font from the built-in list.',
  },
  {
    title: 'Shapes and vectors',
    description:
      'Rectangles, circles, lines, and traced SVG paths stay editable.',
  },
  {
    title: 'Photo cutouts',
    description:
      'Foreground regions are separated from the rest of the artwork.',
  },
  {
    title: 'Layer editing',
    description:
      'Move, scale, rotate, group, rename, lock, and reorder layers.',
  },
  {
    title: 'Batch upload',
    description:
      'Process several images at once and open each result separately.',
  },
  {
    title: 'Templates and versions',
    description:
      'Save a layout as a template, or keep a version history for each project.',
  },
];

const LAYERS = [
  { glyph: 'T', name: 'Headline', meta: 'Text' },
  { glyph: '▭', name: 'Accent panel', meta: 'Shape' },
  { glyph: '○', name: 'Hero circle', meta: 'Shape' },
  { glyph: '▣', name: 'Product cutout', meta: 'Photo' },
  { glyph: '∿', name: 'Vector mark', meta: 'Vector' },
];

export default function Home() {
  const router = useRouter();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadMultiple, setUploadMultiple] = useState(false);
  const [activeJob, setActiveJob] = useState<string | null>(null);
  const [activeBatch, setActiveBatch] = useState<Batch | null>(null);
  const [batchBusy, setBatchBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getCurrentUser().then((me) => {
      if (!cancelled) setUser(me);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleUpload(files: File[]) {
    setUploadOpen(false);
    setError(null);
    try {
      if (files.length === 1) {
        const upload = await uploadImage(files[0]);
        const job = await createJob(upload.uploadId);
        setActiveJob(job.id);
      } else {
        setBatchBusy(true);
        const uploads = [];
        for (const file of files) {
          uploads.push(await uploadImage(file));
        }
        const batch = await createBatch(uploads.map((u) => u.uploadId));
        setActiveBatch(batch);
      }
    } catch (e) {
      setError(extractErrorMessage(e, 'Upload failed.'));
    } finally {
      setBatchBusy(false);
    }
  }

  function openUpload(multiple: boolean) {
    setUploadMultiple(multiple);
    setUploadOpen(true);
  }

  function handleDone(job: JobResponse | undefined) {
    router.push(`/editor?job=${job?.id ?? ''}`);
  }

  if (activeBatch) {
    return (
      <BatchProgressScreen
        batchId={activeBatch.id}
        initialJobs={activeBatch.jobs}
        onCancel={() => setActiveBatch(null)}
      />
    );
  }

  if (activeJob) {
    return <ProgressScreen jobId={activeJob} onDone={handleDone} onCancel={() => setActiveJob(null)} />;
  }

  return (
    <div className="min-h-screen bg-base">
      <NavBar user={user} onUserChange={setUser} showTemplatesLink />

      <main>
        {/* Hero */}
        <section className="relative isolate overflow-hidden">
          <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-20 sm:px-8 md:pb-24 md:pt-28">
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="text-[clamp(2.6rem,6.2vw,4.6rem)] leading-[1.02] tracking-[-0.035em] text-primary">
                Turn a flat image
                <br />
                <span className="text-secondary">into editable layers.</span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-[15px] leading-relaxed text-secondary sm:text-[16px]">
                Upload a PNG, JPG, or WebP. Text, shapes, photos, and vectors
                come back as separate layers you can edit and export.
              </p>

              <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openUpload(false)}
                  disabled={batchBusy}
                  className="btn btn-primary"
                >
                  {batchBusy ? 'Uploading…' : 'Upload an image'}
                  <ArrowIcon />
                </button>
                <button
                  type="button"
                  onClick={() => openUpload(true)}
                  disabled={batchBusy}
                  className="btn btn-outline"
                >
                  Upload multiple
                </button>
                <button
                  type="button"
                  onClick={() => router.push('/templates')}
                  className="btn-link px-2"
                >
                  Templates
                  <ArrowIcon />
                </button>
              </div>

              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                PNG, JPG, and WebP / up to 25 MB / no install
              </p>

              {error && (
                <p className="mt-6 text-center text-[13px] text-danger" data-testid="upload-error">
                  {error}
                </p>
              )}
            </div>

            <ProductPreview />
          </div>
        </section>

        {/* Workflows */}
        <section className="border-t border-bordered/70">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 md:py-24">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="max-w-xl text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.1] text-primary">
                  From one image to
                  <br className="hidden sm:block" /> separate layers.
                </h2>
              </div>
              <p className="max-w-sm text-[14px] leading-relaxed text-secondary md:text-right">
                The app handles the detection and export. You handle the edits.
              </p>
            </div>

            <div className="mt-12 grid gap-3 md:grid-cols-3">
              {WORKFLOWS.map((flow) => (
                <article
                  key={flow.index}
                  className="group flex flex-col rounded-xl border border-bordered bg-surface p-6 transition-colors hover:border-bordered-strong"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] tracking-[0.16em] text-accent-fg">
                      {flow.index}
                    </span>
                    <span className="rounded-full border border-bordered px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-muted">
                      {flow.meta}
                    </span>
                  </div>
                  <h3 className="mt-8 text-[21px] leading-tight text-primary">
                    {flow.title}
                  </h3>
                  <p className="mt-3 flex-1 text-[13px] leading-relaxed text-secondary">
                    {flow.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => openUpload(false)}
                    className="mt-7 inline-flex items-center gap-2 text-[12px] font-medium text-accent-fg transition-colors group-hover:text-[#a2e7cd]"
                  >
                    Start with an image
                    <ArrowIcon className="transition-transform group-hover:translate-x-0.5" />
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="border-t border-bordered/70 bg-surface/40">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 md:grid-cols-[0.85fr_1.15fr] md:py-28">
            <div>
              <h2 className="max-w-md text-[clamp(1.9rem,3.4vw,2.75rem)] leading-[1.1] text-primary">
                A layer for every element.
              </h2>
              <p className="mt-5 max-w-sm text-[14px] leading-relaxed text-secondary">
                Pixel2Layer builds editable objects from the image itself, so
                each element can be selected and changed on its own.
              </p>
              <div className="mt-8 flex flex-wrap gap-1.5">
                {['PNG', 'JPG', 'SVG', 'PDF', '.p2l'].map((format) => (
                  <span
                    key={format}
                    className="rounded-md border border-bordered bg-base px-3 py-1.5 font-mono text-[11px] text-secondary"
                  >
                    {format}
                  </span>
                ))}
              </div>
            </div>

            <ul className="grid gap-x-8 sm:grid-cols-2">
              {FEATURES.map((feature, index) => (
                <li
                  key={feature.title}
                  className="border-t border-bordered py-5 first:border-t-0 sm:[&:nth-child(2)]:border-t-0"
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[10px] text-muted">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-[15px] tracking-[-0.01em] text-primary">
                      {feature.title}
                    </h3>
                  </div>
                  <p className="mt-2 pl-7 text-[12.5px] leading-relaxed text-secondary">
                    {feature.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-bordered/70">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 md:py-28">
            <div className="relative overflow-hidden rounded-2xl border border-bordered bg-surface px-6 py-16 text-center sm:px-12 md:py-20">
              <div className="relative">
                <h2 className="mx-auto max-w-2xl text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] text-primary">
                  Try it with one image.
                </h2>
                <p className="mx-auto mt-5 max-w-lg text-[14px] leading-relaxed text-secondary">
                  No account needed to convert an image. Sign in to save
                  projects, keep versions, or share a design.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => openUpload(false)}
                    disabled={batchBusy}
                    className="btn btn-primary"
                  >
                    Start with an image
                    <ArrowIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/templates')}
                    className="btn btn-outline"
                  >
                    Browse templates
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <UploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUpload={(files) => void handleUpload(files)}
        multiple={uploadMultiple}
      />
    </div>
  );
}

function ProductPreview() {
  return (
    <div className="relative mx-auto mt-16 max-w-5xl">
      <div className="relative overflow-hidden rounded-xl border border-bordered-strong/70 bg-surface shadow-[0_50px_140px_-50px_rgba(0,0,0,0.95)]">
        <div className="flex items-center justify-between border-b border-bordered px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-bordered-strong" />
            <span className="h-2 w-2 rounded-full bg-bordered-strong" />
            <span className="h-2 w-2 rounded-full bg-bordered-strong" />
            <span className="ml-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              design.p2l
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            5 layers
          </span>
        </div>

        <div className="grid gap-2 p-2 md:grid-cols-[1fr_236px]">
          <PosterMock />
          <LayerPanelMock />
        </div>
      </div>
    </div>
  );
}

function PosterMock() {
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-bordered bg-[#0b100d] p-5 sm:p-8">
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[2px] bg-[#e9e5da] p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)] sm:p-8">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#0b100d]" />
            <span className="font-display text-[10px] font-medium uppercase tracking-[0.2em] text-[#0b100d]">
              Forma
            </span>
          </div>
          <span className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#0b100d]/50">
            No. 04 / 2026
          </span>
        </div>

        <div className="relative mt-auto">
          <div className="absolute -right-2 bottom-0 h-[92px] w-[92px] rounded-full bg-[#238365] sm:h-[120px] sm:w-[120px]" />
          <div className="absolute -right-1 bottom-[76px] h-[34px] w-[34px] rounded-full border border-[#0b100d]/30 sm:bottom-[98px] sm:h-[44px] sm:w-[44px]" />
          <div className="relative max-w-[78%]">
            <p className="font-display text-[clamp(1.3rem,2.6vw,2.1rem)] leading-[0.98] tracking-[-0.04em] text-[#0b100d]">
              Objects
              <br />
              for daily
              <br />
              life.
            </p>
            <div className="mt-4 space-y-1">
              <span className="block h-[2px] w-24 bg-[#0b100d]/70" />
              <span className="block h-[2px] w-16 bg-[#0b100d]/40" />
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between border-t border-[#0b100d]/15 pt-2.5">
          <span className="font-mono text-[7px] uppercase tracking-[0.16em] text-[#0b100d]/50">
            Poster study
          </span>
          <span className="font-mono text-[7px] uppercase tracking-[0.16em] text-[#0b100d]/50">
            900 × 600
          </span>
        </div>

        {/* selection outline on the headline */}
        <div className="pointer-events-none absolute left-[18%] top-[38%] hidden h-[34%] w-[58%] border border-[#238365] sm:block">
          <span className="absolute -left-[3px] -top-[3px] h-1.5 w-1.5 border border-[#238365] bg-[#e9e5da]" />
          <span className="absolute -right-[3px] -top-[3px] h-1.5 w-1.5 border border-[#238365] bg-[#e9e5da]" />
          <span className="absolute -bottom-[3px] -left-[3px] h-1.5 w-1.5 border border-[#238365] bg-[#e9e5da]" />
          <span className="absolute -bottom-[3px] -right-[3px] h-1.5 w-1.5 border border-[#238365] bg-[#e9e5da]" />
          <span className="absolute -top-6 left-0 rounded-sm bg-[#238365] px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.12em] text-white">
            Text
          </span>
        </div>
      </div>
    </div>
  );
}

function LayerPanelMock() {
  return (
    <aside className="hidden flex-col rounded-lg border border-bordered bg-base/60 md:flex">
      <div className="flex items-center justify-between border-b border-bordered px-3 py-2.5">
        <span className="text-[11px] font-medium text-primary">Layers</span>
        <span className="font-mono text-[10px] text-muted">{LAYERS.length}</span>
      </div>
      <ul className="flex flex-1 flex-col p-1.5">
        {LAYERS.map((layer, index) => (
          <li
            key={layer.name}
            className={`flex items-center gap-2 rounded-md px-2 py-2 ${
              index === 0 ? 'bg-accent/10' : ''
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded border border-bordered bg-raised text-[10px] text-secondary">
              {layer.glyph}
            </span>
            <span className={`flex-1 truncate text-[11px] ${index === 0 ? 'text-primary' : 'text-secondary'}`}>
              {layer.name}
            </span>
            <span className="font-mono text-[9px] text-muted">{layer.meta}</span>
          </li>
        ))}
      </ul>
      <div className="border-t border-bordered p-2.5">
        <div className="flex items-center justify-between text-[9px] text-muted">
          <span className="font-mono uppercase tracking-[0.12em]">Canvas</span>
          <span className="font-mono">900 × 600</span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1">
          {['#e9e5da', '#0b100d', '#238365', '#8fa398'].map((color) => (
            <span
              key={color}
              className="h-5 rounded-[3px] border border-white/10"
              style={{ background: color }}
              aria-hidden
            />
          ))}
        </div>
      </div>
    </aside>
  );
}

function Footer() {
  const router = useRouter();
  return (
    <footer className="border-t border-bordered">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[12.5px] leading-relaxed text-secondary">
              Convert flat images into editable layers. Open source and free to use.
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Product</p>
            <ul className="mt-4 space-y-2.5 text-[12.5px] text-secondary">
              <li>
                <button type="button" onClick={() => router.push('/')} className="transition-colors hover:text-primary">
                  Upload
                </button>
              </li>
              <li>
                <button type="button" onClick={() => router.push('/templates')} className="transition-colors hover:text-primary">
                  Templates
                </button>
              </li>
              <li>
                <button type="button" onClick={() => router.push('/dashboard')} className="transition-colors hover:text-primary">
                  Projects
                </button>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Formats</p>
            <ul className="mt-4 space-y-2.5 font-mono text-[11px] text-secondary">
              <li>PNG / JPG rasters</li>
              <li>SVG vector paths</li>
              <li>PDF print export</li>
              <li>.p2l project files</li>
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t border-bordered pt-6 text-[11px] text-muted">
          <p>© 2026 Pixel2Layer. Open source and free to use.</p>
        </div>
      </div>
    </footer>
  );
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden
      className={className}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
