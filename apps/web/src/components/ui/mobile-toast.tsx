'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircleIcon, InfoIcon, XIcon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

export type MobileToastData = {
  id: number;
  message: string;
  tone?: 'success' | 'info';
  action?: {
    label: string;
    icon?: ReactNode;
    onClick: () => void;
  };
};

function MobileToastCard({
  toast,
  durationMs,
  onDismiss,
}: {
  toast: MobileToastData;
  durationMs: number;
  onDismiss: () => void;
}) {
  const [closing, setClosing] = useState(false);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startedAtRef = useRef(0);
  const remainingRef = useRef(durationMs);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  function clearTimers() {
    if (dismissTimerRef.current !== null) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }

  function startExit() {
    clearTimers();
    setClosing(true);
    exitTimerRef.current = setTimeout(() => onDismissRef.current(), 210);
  }

  function handleMouseEnter() {
    if (closing) return;
    clearTimers();
    const elapsed =
      startedAtRef.current > 0 ? Date.now() - startedAtRef.current : 0;
    remainingRef.current = Math.max(250, remainingRef.current - elapsed);
  }

  function handleMouseLeave() {
    if (closing) return;
    startedAtRef.current = Date.now();
    clearTimers();
    dismissTimerRef.current = setTimeout(() => {
      setClosing(true);
      exitTimerRef.current = setTimeout(() => onDismissRef.current(), 210);
    }, remainingRef.current);
  }

  useEffect(() => {
    remainingRef.current = durationMs;
    startedAtRef.current = Date.now();
    dismissTimerRef.current = setTimeout(() => {
      setClosing(true);
      exitTimerRef.current = setTimeout(() => onDismissRef.current(), 210);
    }, durationMs);
    return clearTimers;
  }, [durationMs]);

  const isSuccess = toast.tone !== 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={cn(
        'luma-popover-shadow pointer-events-auto relative flex w-fit max-w-[min(94vw,34rem)] min-w-[min(88vw,20rem)] items-stretch overflow-hidden rounded-2xl bg-popover text-popover-foreground ring-1 ring-foreground/10 motion-reduce:animate-none',
        closing ? 'luma-toast-exit' : 'luma-toast-enter',
      )}
    >
      <div className="flex flex-1 items-center gap-3 py-2.5 pr-3.5 pl-3">
        <span
          className={cn(
            'luma-toast-icon-pop grid size-7 shrink-0 place-items-center rounded-full motion-reduce:animate-none',
            isSuccess
              ? 'bg-[#1E9E5A]/12 text-[#1E9E5A]'
              : 'bg-primary/12 text-primary',
          )}
        >
          {isSuccess ? (
            <CheckCircleIcon size={18} weight="fill" aria-hidden="true" />
          ) : (
            <InfoIcon size={18} weight="fill" aria-hidden="true" />
          )}
        </span>

        <span className="line-clamp-2 flex-1 text-[13px] leading-snug font-medium text-foreground">
          {toast.message}
        </span>

        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action?.onClick();
            }}
            className="inline-flex h-7.5 shrink-0 cursor-pointer items-center gap-1.5 rounded-4xl border border-border bg-input/30 px-3 text-xs font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.97]"
          >
            {toast.action.icon}
            <span>{toast.action.label}</span>
          </button>
        )}
      </div>

      <span
        aria-hidden="true"
        className="w-px shrink-0 self-stretch bg-border"
      />

      <button
        type="button"
        onClick={startExit}
        aria-label="Fechar notificação"
        className="flex w-10 shrink-0 cursor-pointer items-center justify-center self-stretch text-muted-foreground transition-colors duration-150 hover:bg-muted/70 hover:text-foreground active:bg-muted"
      >
        <XIcon size={14} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * Notificação flutuante no topo central da tela, montada no body para
 * sobrepor o cabeçalho sem linhas ou bordas atravessando o cartão.
 */
export function MobileToast({
  toast,
  durationMs = 3600,
  onDismiss,
}: {
  toast: MobileToastData | null;
  durationMs?: number;
  onDismiss: () => void;
}) {
  if (!toast || typeof document === 'undefined') return null;

  return createPortal(
    <div className="pointer-events-none fixed top-18 left-1/2 z-50 flex -translate-x-1/2 justify-center px-4">
      <MobileToastCard
        key={toast.id}
        toast={toast}
        durationMs={durationMs}
        onDismiss={onDismiss}
      />
    </div>,
    document.body,
  );
}
