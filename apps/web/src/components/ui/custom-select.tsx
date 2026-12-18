'use client';

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { CaretDownIcon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

export type CustomSelectOption<T extends string> = {
  value: T;
  label: string;
  triggerLabel?: string;
  icon?: ReactNode;
  triggerIcon?: ReactNode;
  triggerContent?: ReactNode;
};

type PortalMenuPosition = {
  fixed: boolean;
  openUp: boolean;
  alignRight: boolean;
  top: number;
  bottom: number;
  left: number;
  right: number;
  minWidth: number;
};

const fieldTriggerClass =
  'luma-input h-10 w-full min-w-0 rounded-4xl px-4 text-sm text-foreground transition-[color,border-color,background-color,box-shadow] outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

const pillTriggerClass =
  'h-9 min-w-0 rounded-4xl border border-input bg-input/30 px-3.5 text-xs font-medium text-foreground transition-[color,background-color,border-color,transform] duration-150 outline-none hover:bg-input/50 active:scale-[0.98] focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20';

const chipTriggerClass =
  'min-w-0 rounded-full text-xs font-medium transition-[filter,background-color,transform] duration-150 active:scale-[0.97] outline-none focus-visible:ring-2 focus-visible:ring-primary/35';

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
  portalToBody = false,
  triggerClassName,
  menuClassName,
}: {
  id?: string;
  label: string;
  value: T;
  options: CustomSelectOption<T>[];
  onChange: (next: T) => void;
  variant?: 'field' | 'pill' | 'chip';
  prefixLabel?: string;
  prefixIcon?: ReactNode;
  hoverOpen?: boolean;
  disabled?: boolean;
  hideTriggerIcon?: boolean;
  hideCaret?: boolean;
  portalContainer?: HTMLElement | null;
  portalToBody?: boolean;
  triggerClassName?: string;
  menuClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [portalPos, setPortalPos] = useState<PortalMenuPosition | null>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedByHoverRef = useRef(false);

  const isCompactMenu = variant !== 'field';
  const allowHoverOpen = hoverOpen ?? !isCompactMenu;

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
    const scrollTarget = portalContainer ?? (portalToBody ? window : null);
    if (!open || !scrollTarget) return;

    function handleScroll(event: Event) {
      if (menuRef.current?.contains(event.target as Node)) return;
      clearCloseTimer();
      openedByHoverRef.current = false;
      setOpen(false);
    }

    scrollTarget.addEventListener('scroll', handleScroll, true);
    return () => {
      scrollTarget.removeEventListener('scroll', handleScroll, true);
    };
  }, [open, portalContainer, portalToBody]);

  useEffect(() => {
    if (!open) return;
    optionRefs.current[activeIndex]?.scrollIntoView({ block: 'nearest' });
    const frameId = requestAnimationFrame(() => {
      const el = menuRef.current;
      if (!el) return;
      setHasMoreBelow(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
    });
    return () => cancelAnimationFrame(frameId);
  }, [open, activeIndex, options.length]);

  function openMenu(byHover: boolean, initialIndex = selectedIndex) {
    if (disabled) return;
    clearCloseTimer();
    const triggerRect = rootRef.current?.getBoundingClientRect();
    const estimatedHeight = Math.min(options.length * 36 + 18, 320);
    const spaceBelow = triggerRect
      ? window.innerHeight - triggerRect.bottom
      : 320;
    const shouldOpenUp = spaceBelow < estimatedHeight;
    setOpenUp(shouldOpenUp);

    if (portalContainer && triggerRect) {
      const containerRect = portalContainer.getBoundingClientRect();
      const estimatedWidth = Math.max(triggerRect.width, 196);
      const leftOffset = triggerRect.left - containerRect.left;
      const alignRight = leftOffset + estimatedWidth > containerRect.width - 16;

      setPortalPos({
        fixed: false,
        openUp: shouldOpenUp,
        alignRight,
        top: triggerRect.bottom - containerRect.top + 6,
        bottom:
          containerRect.height - (triggerRect.top - containerRect.top) + 6,
        left: leftOffset,
        right: containerRect.width - (triggerRect.right - containerRect.left),
        minWidth: triggerRect.width,
      });
    } else if (portalToBody && triggerRect) {
      const estimatedWidth = Math.max(triggerRect.width, 196);
      const alignRight =
        triggerRect.left + estimatedWidth > window.innerWidth - 16;

      setPortalPos({
        fixed: true,
        openUp: shouldOpenUp,
        alignRight,
        top: triggerRect.bottom + 6,
        bottom: window.innerHeight - triggerRect.top + 6,
        left: triggerRect.left,
        right: window.innerWidth - triggerRect.right,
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

  const isOpeningUp =
    portalContainer || portalToBody ? Boolean(portalPos?.openUp) : openUp;

  const listbox = (
    <div
      className={cn(
        'luma-popover-shadow relative overflow-hidden rounded-2xl border border-border bg-popover p-1 text-popover-foreground',
        isOpeningUp ? 'luma-popover-enter-up' : 'luma-popover-enter',
        isCompactMenu ? 'w-max min-w-44' : 'w-full',
        menuClassName,
      )}
    >
      <ul
        ref={menuRef}
        role="listbox"
        aria-label={label}
        onScroll={(event) => {
          const el = event.currentTarget;
          setHasMoreBelow(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
        }}
        className="fluent-no-scrollbar flex max-h-60 flex-col gap-0.5 overflow-y-auto"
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
                  'relative flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl text-left transition-colors duration-100',
                  isCompactMenu ? 'px-3 py-2 text-xs' : 'px-3 py-2 text-[13px]',
                  selected
                    ? 'bg-primary/10 font-semibold text-foreground'
                    : highlighted
                      ? 'bg-muted text-foreground'
                      : 'text-foreground/85 hover:bg-muted/80 hover:text-foreground',
                )}
              >
                <span
                  className={cn(
                    'flex min-w-0 items-center',
                    isCompactMenu ? 'gap-2' : 'gap-2.5',
                  )}
                >
                  {opt.icon}
                  <span className="truncate">{opt.label}</span>
                </span>
                {selected && (
                  <span className="luma-check-pop flex size-4.5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <svg
                      viewBox="0 0 12 12"
                      fill="none"
                      aria-hidden="true"
                      className={cn(isCompactMenu ? 'size-2.5' : 'size-3')}
                    >
                      <path
                        d="M2.5 6.2 4.85 8.55 9.5 3.6"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {hasMoreBelow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-9 bg-linear-to-t from-popover via-popover/85 to-transparent"
        />
      )}
    </div>
  );

  const portalTarget =
    portalContainer ??
    (portalToBody && typeof document !== 'undefined' ? document.body : null);

  const portalStyle: CSSProperties | undefined = portalPos
    ? {
        position: portalPos.fixed ? 'fixed' : 'absolute',
        zIndex: portalPos.fixed ? 60 : 40,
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
      className={cn('relative', isCompactMenu && 'inline-block')}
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
          variant === 'chip'
            ? chipTriggerClass
            : variant === 'pill'
              ? pillTriggerClass
              : fieldTriggerClass,
          'flex items-center justify-between gap-2 text-left',
          disabled ? 'cursor-default opacity-70' : 'cursor-pointer',
          triggerClassName,
        )}
      >
        {current?.triggerContent ?? (
          <span
            className={cn(
              'flex min-w-0 items-center',
              isCompactMenu ? 'gap-2' : 'gap-2.5',
            )}
          >
            {prefixIcon}
            {prefixLabel && (
              <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                {prefixLabel}
              </span>
            )}
            {!hideTriggerIcon && (current?.triggerIcon ?? current?.icon)}
            <span className="truncate">
              {current?.triggerLabel ?? current?.label}
            </span>
          </span>
        )}
        {!disabled && !hideCaret && (
          <span
            className={cn(
              'flex shrink-0 items-center self-stretch',
              variant === 'chip' ? 'gap-1.5' : '-mr-1 gap-2',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'w-px self-stretch',
                variant === 'chip' ? 'bg-current/20' : 'bg-border',
              )}
            />
            <CaretDownIcon
              weight="regular"
              size={isCompactMenu ? 11 : 12}
              aria-hidden="true"
              className={cn(
                'shrink-0 transition-transform',
                variant === 'chip'
                  ? 'translate-y-[-0.5px] opacity-80'
                  : 'text-muted-foreground',
                open && 'rotate-180',
              )}
            />
          </span>
        )}
      </button>

      {open &&
        (portalTarget && portalPos ? (
          createPortal(
            <div
              style={portalStyle}
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              {listbox}
            </div>,
            portalTarget,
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
