'use client';

import { useCallback, useRef, useState } from 'react';

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  onUpload: (files: File[]) => void;
  multiple?: boolean;
}

const ACCEPTED = 'image/png,image/jpeg,image/webp';
const MAX_MB = 25;

export function UploadModal({ open, onClose, onUpload, multiple = false }: UploadModalProps) {
  const [previews, setPreviews] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validate = useCallback((files: FileList | File[]) => {
    const list = Array.from(files);
    for (const f of list) {
      if (!ACCEPTED.split(',').includes(f.type)) {
        setError('Unsupported file type. Please use PNG, JPG/JPEG, or WebP.');
        return false;
      }
      if (f.size > MAX_MB * 1024 * 1024) {
        setError(`File is over ${MAX_MB}MB. Please choose a smaller image.`);
        return false;
      }
    }
    setError(null);
    return true;
  }, []);

  const pick = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      if (!validate(list)) return;
      setPreviews(multiple ? list : list.slice(0, 1));
    },
    [multiple, validate],
  );

  const confirm = () => {
    if (previews.length > 0) onUpload(previews);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      data-testid="upload-modal"
    >
      <div
        className="w-full max-w-[540px] rounded-xl border border-bordered-strong bg-surface p-6 shadow-[0_50px_140px_-40px_rgba(0,0,0,0.95)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Upload an image"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[26px] leading-tight text-primary">
              {previews.length === 0
                ? multiple
                  ? 'Upload images'
                  : 'Upload an image'
                : 'Confirm upload'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-bordered text-secondary transition-colors hover:border-bordered-strong hover:text-primary"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {previews.length === 0 ? (
          <>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                pick(e.dataTransfer.files);
              }}
              className={`mt-6 flex min-h-[190px] w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-10 transition-colors ${
                dragging
                  ? 'border-accent-fg bg-accent-soft'
                  : 'border-bordered-strong bg-base/40 hover:border-accent/70 hover:bg-base/70'
              }`}
              data-testid="dropzone"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-bordered bg-raised text-accent-fg">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <path d="M12 16V4M7 9l5-5 5 5" />
                  <path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
                </svg>
              </span>
              <span className="text-[14px] font-medium text-primary">
                {dragging
                  ? 'Drop to upload'
                  : multiple
                    ? 'Drag & drop your images'
                    : 'Drag & drop an image'}
              </span>
              <span className="text-[12px] text-secondary">
                or{' '}
                <span className="font-medium text-accent-fg underline decoration-accent/40 underline-offset-4">
                  browse files
                </span>
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                PNG · JPG · WebP / up to {MAX_MB} MB {multiple ? 'each' : ''}
              </span>
            </button>

            <div className="mt-5 flex items-center justify-between">
              <p className="max-w-[260px] text-[11px] leading-relaxed text-muted">
                {multiple
                  ? 'Each image is converted separately in one batch.'
                  : 'Pixel2Layer separates the image into editable layers.'}
              </p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
                Cancel
              </button>
            </div>

            {error && <p className="mt-3 text-[12px] text-danger">{error}</p>}
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED}
              multiple={multiple}
              className="hidden"
              onChange={(e) => {
                if (e.target.files) pick(e.target.files);
              }}
            />
          </>
        ) : (
          <>
            <p className="mt-2 text-[12px] text-secondary">
              {previews.length} {previews.length === 1 ? 'image' : 'images'} ready to
              convert.
            </p>
            <ul className="mt-5 flex max-h-[300px] flex-col gap-2 overflow-y-auto">
              {previews.map((preview, i) => (
                <li
                  key={`${preview.name}-${i}`}
                  className="flex items-center gap-3 rounded-lg border border-bordered bg-base/40 p-2.5"
                >
                  <img
                    src={URL.createObjectURL(preview)}
                    alt="preview"
                    className="h-14 w-20 rounded-[4px] border border-bordered bg-raised object-contain"
                    data-testid={i === 0 ? 'upload-preview' : undefined}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-primary">{preview.name}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted">
                      {(preview.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${preview.name}`}
                    onClick={() => setPreviews((prev) => prev.filter((_, j) => j !== i))}
                    className="btn btn-sm text-secondary hover:text-danger"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>

            {error && <p className="mt-3 text-[12px] text-danger">{error}</p>}

            <div className="mt-6 flex items-center justify-between border-t border-bordered pt-5">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setPreviews([])}
              >
                Choose different files
              </button>
              <div className="flex items-center gap-2">
                <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={confirm}
                  data-testid="reconstruct-button"
                >
                  Convert {multiple && previews.length > 1 ? `(${previews.length})` : ''}
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
