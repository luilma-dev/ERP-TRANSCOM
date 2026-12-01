'use client';

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { CaretDownIcon, CheckIcon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

export type CustomSelectOption<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
};

type PortalMenuPosition = {
  openUp: boolean;
  alignRight: boolean;
  top: number;
  bottom: number;
  left: number;
  right: number;
  minWidth: number;
};

const fieldTriggerClass =
  'luma-input h-11 w-full min-w-0 rounded-3xl px-4 text-[15px] text-foreground transition-[color,border-color,background-color] outline-none placeholder:text-muted-foreground/55 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

const pillTriggerClass =
  'h-9 min-w-0 rounded-full bg-card px-3.5 text-xs font-medium text-foreground shadow-xs transition-colors outline-none hover:bg-card/90 focus-visible:ring-2 focus-visible:ring-primary/35';

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Seletor flutuante com visual Luma (sem caixa nativa do sistema), suporte a ícones,
 * navegação completa por teclado e posicionamento seguro dentro de tabelas roláveis.
 */
export function CustomSelect<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  variant = 'field',
  prefixLabel,
  prefixIcon,
  hoverOpen,
  disabled = false,
  hideTriggerIcon = false,
  hideCaret = false,
  portalContainer,
  triggerClassName,
  menuClassName,
}: {
  id?: string;
  label: string;
  value: T;
  options: CustomSelectOption<T>[];
  onChange: (next: T) => void;
  variant?: 'field' | 'pill';
  prefixLabel?: string;
  prefixIcon?: ReactNode;
  hoverOpen?: boolean;
  disabled?: boolean;
  hideTriggerIcon?: boolean;
  hideCaret?: boolean;
  portalContainer?: HTMLElement | null;
  triggerClassName?: string;
  menuClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [portalPos, setPortalPos] = useState<PortalMenuPosition | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedByHoverRef = useRef(false);

  const allowHoverOpen = hoverOpen ?? variant === 'field';

  const selectedIndex = Math.max(
    0,
    options.findIndex((opt) => opt.value === value),
  );
  const current = options[selectedIndex] ?? options[0];

  function clearCloseTimer() {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        rootRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      clearCloseTimer();
      openedByHoverRef.current = false;
      setOpen(false);
    }

    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      clearCloseTimer();
    };
  }, []);

  useEffect(() => {
    if (!open || !portalContainer) return;

    function handleScroll(event: Event) {
      if (menuRef.current?.contains(event.target as Node)) return;
      clearCloseTimer();
      openedByHoverRef.current = false;
      setOpen(false);
    }

    portalContainer.addEventListener('scroll', handleScroll, true);
    return () => {
      portalContainer.removeEventListener('scroll', handleScroll, true);
    };
  }, [open, portalContainer]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  function openMenu(byHover: boolean, initialIndex = selectedIndex) {
    if (disabled) return;
    clearCloseTimer();
    const triggerRect = rootRef.current?.getBoundingClientRect();
    const spaceBelow = triggerRect
      ? window.innerHeight - triggerRect.bottom
      : 320;
    const shouldOpenUp = spaceBelow < 320;
    setOpenUp(shouldOpenUp);

    if (portalContainer && triggerRect) {
      const containerRect = portalContainer.getBoundingClientRect();
      const estimatedWidth = Math.max(triggerRect.width, 196);
      const leftOffset = triggerRect.left - containerRect.left;
      const alignRight = leftOffset + estimatedWidth > containerRect.width - 16;

      setPortalPos({
        openUp: shouldOpenUp,
        alignRight,
        top: triggerRect.bottom - containerRect.top + 6,
        bottom:
          containerRect.height - (triggerRect.top - containerRect.top) + 6,
        left: leftOffset,
        right: containerRect.width - (triggerRect.right - containerRect.left),
        minWidth: triggerRect.width,
      });
    } else {
      setPortalPos(null);
    }

    openedByHoverRef.current = byHover;
    setActiveIndex(initialIndex);
    setOpen(true);
  }

  function selectAndClose(nextValue: T) {
    clearCloseTimer();
    openedByHoverRef.current = false;
    onChange(nextValue);
    setOpen(false);
  }

  function handleMouseEnter() {
    if (!allowHoverOpen) return;
    clearCloseTimer();
    if (!open) {
      openMenu(true);
    }
  }

  function handleMouseLeave() {
    if (!allowHoverOpen) return;
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      openedByHoverRef.current = false;
      setOpen(false);
      closeTimerRef.current = null;
    }, 120);
  }

  function handleToggle() {
    clearCloseTimer();
    if (open && openedByHoverRef.current) {
      openedByHoverRef.current = false;
      return;
    }
    if (open) {
      openedByHoverRef.current = false;
      setOpen(false);
      return;
    }
    openMenu(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (disabled || options.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        openMenu(false, selectedIndex);
      } else {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openMenu(false, selectedIndex);
      } else {
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      }
      return;
    }

    if (event.key === 'Home' && open) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (event.key === 'End' && open) {
      event.preventDefault();
      setActiveIndex(options.length - 1);
      return;
    }

    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      clearCloseTimer();
      openedByHoverRef.current = false;
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === 'Tab' && open) {
      clearCloseTimer();
      openedByHoverRef.current = false;
      setOpen(false);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      if (open) {
        event.preventDefault();
        const chosen = options[activeIndex];
        if (chosen) {
          selectAndClose(chosen.value);
          triggerRef.current?.focus();
        }
      } else if (event.key === ' ') {
        event.preventDefault();
        openMenu(false);
      }
      return;
    }

    if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const letter = normalizeSearchText(event.key);
      if (!/[a-z0-9]/.test(letter)) return;
      event.preventDefault();

      const startFrom = open ? activeIndex : selectedIndex;
      for (let offset = 1; offset <= options.length; offset += 1) {
        const candidateIdx = (startFrom + offset) % options.length;
        if (
          normalizeSearchText(options[candidateIdx].label).startsWith(letter)
        ) {
          if (open) {
            setActiveIndex(candidateIdx);
          } else {
            onChange(options[candidateIdx].value);
          }
          return;
        }
      }
    }
  }

  const isOpeningUp = portalContainer ? Boolean(portalPos?.openUp) : openUp;

  const listbox = (
    <ul
      ref={menuRef}
      role="listbox"
      aria-label={label}
      className={cn(
        'flex max-h-80 flex-col overflow-y-auto bg-popover',
        isOpeningUp ? 'luma-popover-enter-up' : 'luma-popover-enter',
        variant === 'pill'
          ? 'w-max min-w-44 gap-px rounded-xl border border-border/80 p-1 shadow-lg'
          : 'luma-popover-shadow w-full gap-0.5 rounded-xl p-1.5',
        menuClassName,
      )}
    >
      {options.map((opt, index) => {
        const selected = opt.value === value;
        const highlighted = index === activeIndex;
        return (
          <li key={opt.value}>
            <button
              ref={(el) => {
                optionRefs.current[index] = el;
              }}
              type="button"
              role="option"
              tabIndex={-1}
              aria-selected={selected}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => selectAndClose(opt.value)}
              className={cn(
                'flex w-full cursor-pointer items-center justify-between gap-3 text-left transition-colors',
                variant === 'pill'
                  ? 'rounded-lg px-2 py-1.5 text-[13px]'
                  : 'rounded-lg px-2.5 py-2 text-[14px]',
                selected
                  ? 'bg-muted/80 font-medium text-foreground'
                  : highlighted
                    ? 'bg-muted/50 text-foreground'
                    : 'text-foreground/85 hover:bg-muted/50 hover:text-foreground',
              )}
            >
              <span
                className={cn(
                  'flex min-w-0 items-center',
                  variant === 'pill' ? 'gap-2' : 'gap-2.5',
                )}
              >
                {opt.icon}
                <span className="truncate">{opt.label}</span>
              </span>
              {selected && (
                <CheckIcon
                  size={variant === 'pill' ? 13 : 15}
                  weight="bold"
                  aria-hidden="true"
                  className="shrink-0 text-primary"
                />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );

  const portalStyle: CSSProperties | undefined = portalPos
    ? {
        position: 'absolute',
        zIndex: 40,
        minWidth: portalPos.minWidth,
        ...(portalPos.openUp
          ? { bottom: portalPos.bottom }
          : { top: portalPos.top }),
        ...(portalPos.alignRight
          ? { right: portalPos.right }
          : { left: portalPos.left }),
      }
    : undefined;

  return (
    <div
      ref={rootRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onKeyDown={handleKeyDown}
      className={cn('relative', variant === 'pill' && 'inline-block')}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={handleToggle}
        className={cn(
          variant === 'pill' ? pillTriggerClass : fieldTriggerClass,
          'flex items-center justify-between gap-2 text-left',
          disabled ? 'cursor-default opacity-70' : 'cursor-pointer',
          triggerClassName,
        )}
      >
        <span
          className={cn(
            'flex min-w-0 items-center',
            variant === 'pill' ? 'gap-2' : 'gap-2.5',
          )}
        >
          {prefixIcon}
          {prefixLabel && (
            <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
              {prefixLabel}
            </span>
          )}
          {!hideTriggerIcon && current?.icon}
          <span className="truncate">{current?.label}</span>
        </span>
        {!disabled && !hideCaret && (
          <CaretDownIcon
            size={variant === 'pill' ? 12 : 13}
            aria-hidden="true"
            className={cn(
              'shrink-0 text-muted-foreground transition-transform',
              open && 'rotate-180',
            )}
          />
        )}
      </button>

      {open &&
        (portalContainer && portalPos ? (
          createPortal(
            <div style={portalStyle}>{listbox}</div>,
            portalContainer,
          )
        ) : (
          <div
            className={cn(
              'absolute left-0 z-30',
              variant === 'field' && 'w-full',
              openUp ? 'bottom-full pb-2' : 'top-full pt-2',
            )}
          >
            {listbox}
          </div>
        ))}
    </div>
  );
}
