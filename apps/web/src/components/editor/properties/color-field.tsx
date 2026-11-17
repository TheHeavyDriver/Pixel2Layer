'use client';

import { useEffect, useState } from 'react';
import { Field, normalizeHex } from './shared';

/**
 * Color wheel + hex input pair used across the properties panel.
 *
 * The native color input opens the platform color wheel; the text field lets
 * you type an exact hex value. While nothing is selected the swatch shows a
 * slash so an "unset" color is not confused with black.
 */
export function ColorField({
  value,
  onChange,
  onClear,
  label = 'Color',
  ariaLabel = 'color',
  testIdPrefix = 'color',
}: {
  value?: string | null;
  onChange: (hex: string) => void;
  onClear?: () => void;
  label?: string;
  ariaLabel?: string;
  testIdPrefix?: string;
}) {
  const [hex, setHex] = useState(value ?? '');

  // Keep the text field in sync when the selected element changes.
  useEffect(() => {
    setHex(value ?? '');
  }, [value]);

  function commit(next: string) {
    const normalized = normalizeHex(next);
    setHex(normalized);
    onChange(normalized);
  }

  function applyTyped() {
    if (!hex.trim()) {
      onClear?.();
      return;
    }
    commit(hex);
  }

  return (
    <>
      <Field label={label}>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="relative h-7 w-9 shrink-0">
            <input
              type="color"
              value={normalizeHex(value ?? '#000000')}
              onChange={(e) => commit(e.target.value)}
              className="h-7 w-9 cursor-pointer rounded border border-bordered bg-raised p-0.5"
              aria-label={`${ariaLabel} wheel`}
              data-testid={`${testIdPrefix}-wheel`}
            />
            {!value && (
              <svg
                className="pointer-events-none absolute inset-0 h-7 w-9"
                viewBox="0 0 36 28"
                aria-hidden
              >
                <line x1="5" y1="23" x2="31" y2="5" stroke="var(--danger)" strokeWidth="1.5" />
              </svg>
            )}
          </span>
          <input
            value={hex}
            placeholder="#RRGGBB"
            onChange={(e) => setHex(e.target.value)}
            onBlur={applyTyped}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                applyTyped();
                e.currentTarget.blur();
              } else if (e.key === 'Escape') {
                setHex(value ?? '');
              }
            }}
            className="h-7 min-w-0 flex-1 rounded-md border border-bordered bg-raised px-2 font-mono text-[12px] focus:border-bordered-strong focus:outline-none"
            aria-label={`${ariaLabel} hex`}
            data-testid={`${testIdPrefix}-hex`}
          />
        </div>
      </Field>
      {onClear && value && (
        <button
          type="button"
          className="mt-0.5 rounded px-1 py-0.5 text-[11px] font-medium text-secondary transition-colors hover:bg-bordered"
          onClick={() => {
            setHex('');
            onClear();
          }}
          data-testid={`${testIdPrefix}-clear`}
        >
          Clear color
        </button>
      )}
    </>
  );
}
