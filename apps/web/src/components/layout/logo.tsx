interface LogoProps {
  className?: string;
  showWordmark?: boolean;
}

/**
 * Layered-squares mark for Pixel2Layer.
 * Three offset outlines read as stacked design layers.
 */
export function Logo({ className, showWordmark = true }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ''}`}>
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden
        className="shrink-0 text-accent-fg"
      >
        <rect x="7" y="2.75" width="14.25" height="14.25" rx="2.5" stroke="currentColor" strokeWidth="1.2" opacity="0.4" />
        <rect x="4.25" y="5.5" width="14.25" height="14.25" rx="2.5" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
        <rect x="1.5" y="8.25" width="14.25" height="14.25" rx="2.5" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      {showWordmark && (
        <span className="font-display text-[17px] tracking-[-0.02em] text-primary">
          Pixel2Layer
        </span>
      )}
    </span>
  );
}
