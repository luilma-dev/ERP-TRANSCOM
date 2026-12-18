'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface SplitButtonMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
  onSelect: () => void;
}

interface SplitButtonProps {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  items: SplitButtonMenuItem[];
  menuAriaLabel?: string;
  variant?: 'default' | 'outline' | 'secondary';
  size?: 'default' | 'sm';
  disabled?: boolean;
  className?: string;
}

export function SplitButton({
  label,
  icon,
  onClick,
  items,
  menuAriaLabel = 'Mais opções',
  variant = 'default',
  size = 'sm',
  disabled = false,
  className,
}: SplitButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const isPrimary = variant === 'default';

  return (
    <div
      ref={containerRef}
      className={cn('relative inline-flex items-stretch', className)}
    >
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={disabled}
        onClick={() => {
          setOpen(false);
          onClick();
        }}
        className={cn('rounded-r-none', !isPrimary && 'border-r-0')}
      >
        {icon}
        <span>{label}</span>
      </Button>

      <span
        aria-hidden="true"
        className={cn(
          'w-px self-stretch',
          isPrimary ? 'bg-white/28' : 'bg-border',
        )}
      />

      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={disabled}
        aria-label={menuAriaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn('rounded-l-none px-2', !isPrimary && 'border-l-0')}
      >
        <CaretDownIcon
          size={12}
          weight="bold"
          aria-hidden="true"
          className={cn(
            'transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </Button>

      {open && items.length > 0 && (
        <div
          role="menu"
          aria-label={menuAriaLabel}
          className="luma-popover-enter absolute top-full left-0 z-40 mt-1.5 min-w-56 origin-top-left rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition-colors duration-100 hover:bg-muted disabled:pointer-events-none disabled:opacity-45"
            >
              {item.icon && (
                <span className="shrink-0 text-muted-foreground">
                  {item.icon}
                </span>
              )}
              <span className="grid min-w-0 gap-0.5">
                <span className="font-medium text-foreground">
                  {item.label}
                </span>
                {item.description && (
                  <span className="text-[11px] text-muted-foreground">
                    {item.description}
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
