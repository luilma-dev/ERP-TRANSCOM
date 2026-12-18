import { cn } from '@/lib/utils';

export type StatusChipVariant = 'neutral' | 'open' | 'info' | 'paid' | 'danger';

const variantClasses: Record<StatusChipVariant, string> = {
  neutral: 'status-pill-neutral',
  open: 'status-pill-open',
  info: 'status-pill-info',
  paid: 'status-pill-paid',
  danger: 'status-pill-danger',
};

function StatusChipIcon({ variant }: { variant: StatusChipVariant }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 shrink-0">
      {variant === 'neutral' && (
        <circle
          cx="8"
          cy="8"
          r="5.75"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeDasharray="2.2 2.2"
          strokeLinecap="round"
        />
      )}
      {variant === 'open' && (
        <>
          <circle
            cx="8"
            cy="8"
            r="6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M8 3.75a4.25 4.25 0 0 1 0 8.5Z" fill="currentColor" />
        </>
      )}
      {variant === 'info' && (
        <>
          <circle
            cx="8"
            cy="8"
            r="6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path d="M8 8V3.75A4.25 4.25 0 1 0 12.25 8H8Z" fill="currentColor" />
        </>
      )}
      {variant === 'paid' && (
        <>
          <circle cx="8" cy="8" r="6.75" fill="currentColor" />
          <path
            d="M5.3 8.15 7.1 9.95 10.8 6.15"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {variant === 'danger' && (
        <>
          <circle cx="8" cy="8" r="6.75" fill="currentColor" />
          <path
            d="M8 4.8v3.7"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <circle cx="8" cy="11.1" r="0.85" fill="#ffffff" />
        </>
      )}
    </svg>
  );
}

/**
 * Chip de status com preenchimento suave e ícone de estado.
 */
export function StatusChip({
  variant,
  label,
  className,
}: {
  variant: StatusChipVariant;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-full text-xs font-medium whitespace-nowrap transition-colors duration-200 select-none motion-reduce:transition-none',
        label ? 'h-7 gap-1.5 px-3' : 'size-7',
        variantClasses[variant],
        className,
      )}
    >
      <StatusChipIcon variant={variant} />
      {label ? <span className="leading-none">{label}</span> : null}
    </span>
  );
}
