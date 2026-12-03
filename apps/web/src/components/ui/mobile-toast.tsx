'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, InfoIcon, XIcon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

export type MobileToastData = {
  id: number;
  message: string;
  tone?: 'success' | 'info';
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
        'luma-toast-surface pointer-events-auto flex w-fit max-w-[min(94vw,34rem)] min-w-[min(88vw,20rem)] items-center gap-3 rounded-full bg-card py-2 pr-2.5 pl-2.5 text-card-foreground motion-reduce:animate-none',
        closing ? 'luma-toast-exit' : 'luma-toast-enter',
      )}
    >
      <span
        className={cn(
          'luma-toast-icon-pop grid size-7 shrink-0 place-items-center rounded-full motion-reduce:animate-none',
          isSuccess ? 'status-pill-paid' : 'bg-primary/10 text-primary',
        )}
      >
        {isSuccess ? (
          <CheckIcon size={15} weight="bold" aria-hidden="true" />
        ) : (
          <InfoIcon size={16} weight="duotone" aria-hidden="true" />
        )}
      </span>

      <span className="line-clamp-2 flex-1 text-sm leading-snug font-medium text-foreground">
        {toast.message}
      </span>

      <button
        type="button"
        onClick={startExit}
        aria-label="Fechar notificação"
        className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground/75 transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-90"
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
