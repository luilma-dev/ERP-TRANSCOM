'use client';

import { useEffect, useRef, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import {
  ArrowsClockwiseIcon,
  CalendarBlankIcon,
  CheckIcon,
  ReceiptIcon,
  TrashIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react';
import {
  InstitutionIcon,
  institutions,
  type PaymentInstitutionKey,
} from '@/components/finance/payment-method-badge';
import { Button } from '@/components/ui/button';
import { CustomSelect } from '@/components/ui/custom-select';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { formatCurrencyCents } from '@/lib/navigation';
import { cn } from '@/lib/utils';

export type ExpenseDraft = {
  id?: string;
  dueDate: string;
  amountCents: number;
  installment: string;
  description: string;
  details: string;
  plate?: string;
  supplier?: string;
  category?: string;
  status: 'PAGO' | 'EM_ABERTO';
  institution: PaymentInstitutionKey;
  paymentMethod: string;
  discountCents: number;
  interestCents: number;
  fineCents: number;
  paidDate: string | null;
  paidAmountCents: number;
};

export const institutionKeys: PaymentInstitutionKey[] = [
  'itau',
  'itau_unibanco',
  'bradesco',
  'banco_do_brasil',
  'basa',
  'caixa',
  'dinheiro',
];

export const paymentMethodOptions = [
  'Boleto',
  'Pix',
  'Transferência bancária',
  'Débito automático',
  'Cartão de crédito',
  'Cartão de débito',
  'Dinheiro em espécie',
];

const fieldClass =
  'luma-input h-10 w-full min-w-0 rounded-md px-3.5 text-sm text-foreground transition-[color,border-color,background-color] outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

export function buildPaymentFormLabel(
  institution: PaymentInstitutionKey,
  method: string,
) {
  return institution === 'dinheiro' && method === 'Dinheiro em espécie'
    ? 'Dinheiro em espécie'
    : `${institutions[institution].label} · ${method}`;
}

function formatEditableReais(cents: number): string {
  if (cents <= 0) return '';
  const intPart = String(Math.floor(cents / 100));
  const decPart = cents % 100;
  if (decPart === 0) return intPart;
  return `${intPart},${String(decPart).padStart(2, '0')}`;
}

function parseCurrencyCents(raw: string): number | null {
  const cleaned = raw.trim().replace(/[^\d.,]/g, '');
  if (!cleaned) return null;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let intRaw: string;
  let decRaw = '';

  if (lastComma !== -1 && lastDot !== -1) {
    const splitIndex = Math.max(lastComma, lastDot);
    intRaw = cleaned.slice(0, splitIndex).replace(/\D/g, '');
    decRaw = cleaned.slice(splitIndex + 1).replace(/\D/g, '');
  } else if (lastComma !== -1) {
    const commaCount = (cleaned.match(/,/g) ?? []).length;
    if (commaCount > 1) {
      intRaw = cleaned.replace(/\D/g, '');
    } else {
      intRaw = cleaned.slice(0, lastComma).replace(/\D/g, '');
      decRaw = cleaned.slice(lastComma + 1).replace(/\D/g, '');
    }
  } else if (lastDot !== -1) {
    const dotCount = (cleaned.match(/\./g) ?? []).length;
    const afterDot = cleaned.slice(lastDot + 1).replace(/\D/g, '');
    if (dotCount > 1 || afterDot.length === 3) {
      intRaw = cleaned.replace(/\D/g, '');
    } else {
      intRaw = cleaned.slice(0, lastDot).replace(/\D/g, '');
      decRaw = afterDot;
    }
  } else {
    intRaw = cleaned.replace(/\D/g, '');
  }

  if (!intRaw && !decRaw) return null;
  const twoDec = (decRaw + '00').slice(0, 2);
  const roundUp = decRaw.length > 2 && decRaw[2] >= '5' ? 1 : 0;
  const digits = `${intRaw || '0'}${twoDec}`;
  const cents = Number.parseInt(digits, 10) + roundUp;
  return Math.min(cents, 99_999_999_999);
}

function isoToBrDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function normalizeDateSegment(
  digits: string,
  firstDigitMax: string,
  segmentMax: number,
): { value: string; rest: string; complete: boolean } {
  if (!digits) return { value: '', rest: '', complete: false };
  const first = digits[0];
  if (first > firstDigitMax) {
    return { value: `0${first}`, rest: digits.slice(1), complete: true };
  }
  if (digits.length === 1) {
    return { value: first, rest: '', complete: false };
  }
  const pair = `${first}${digits[1]}`;
  const num = Number.parseInt(pair, 10);
  if (num >= 1 && num <= segmentMax) {
    return { value: pair, rest: digits.slice(2), complete: true };
  }
  return { value: first, rest: '', complete: false };
}

function normalizeYearSegment(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (!digits) return '';
  if (digits[0] !== '2') return '';
  if (digits.length === 1) return '2';
  if (digits[1] !== '0') return '2';
  return digits;
}

function formatBrDateTyping(nextRaw: string, prevRaw: string): string {
  const cleaned = nextRaw.replace(/[^\d/]/g, '');
  if (!cleaned) return '';

  const parts = cleaned.split('/').slice(0, 3);
  const isDeleting = nextRaw.length < prevRaw.length;

  // Edição com ano já presente (dd/mm/aaaa): mantém as barras e limita dia <= 31, mês <= 12, ano 20xx.
  if (parts.length === 3 && parts[2].length > 0) {
    const day = normalizeDateSegment(parts[0], '3', 31).value;
    const month = normalizeDateSegment(parts[1], '1', 12).value;
    const year = normalizeYearSegment(parts[2]);
    return `${day}/${month}/${year}`;
  }

  if (isDeleting) {
    if (parts.length === 3 && parts[2] === '') {
      return `${parts[0].slice(0, 2)}/${parts[1].slice(0, 2)}/`;
    }
    if (parts.length === 2 && nextRaw.endsWith('/') && parts[1] === '') {
      return `${parts[0].slice(0, 2)}/`;
    }
    const digits = cleaned.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  }

  if (nextRaw.endsWith('/') && parts.length === 2 && parts[0].length === 1) {
    const padded = parts[0] === '0' ? '01' : `0${parts[0]}`;
    return `${padded}/`;
  }
  if (nextRaw.endsWith('/') && parts.length === 3 && parts[1].length === 1) {
    const day = normalizeDateSegment(parts[0], '3', 31).value.padStart(2, '0');
    const paddedMonth = parts[1] === '0' ? '01' : `0${parts[1]}`;
    return `${day}/${paddedMonth}/`;
  }

  const digits = cleaned.replace(/\D/g, '');
  const dayRes = normalizeDateSegment(digits, '3', 31);
  if (!dayRes.complete) return dayRes.value;
  if (!dayRes.rest) return `${dayRes.value}/`;

  const monthRes = normalizeDateSegment(dayRes.rest, '1', 12);
  if (!monthRes.complete) return `${dayRes.value}/${monthRes.value}`;
  if (!monthRes.rest) return `${dayRes.value}/${monthRes.value}/`;

  return `${dayRes.value}/${monthRes.value}/${normalizeYearSegment(monthRes.rest)}`;
}

function parsePastedIsoDate(raw: string): string | null {
  const trimmed = raw.trim();
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  const brMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/.exec(trimmed);

  let year: number;
  let month: number;
  let day: number;

  if (isoMatch) {
    year = Number.parseInt(isoMatch[1], 10);
    month = Number.parseInt(isoMatch[2], 10);
    day = Number.parseInt(isoMatch[3], 10);
  } else if (brMatch) {
    day = Number.parseInt(brMatch[1], 10);
    month = Number.parseInt(brMatch[2], 10);
    const rawYear = Number.parseInt(brMatch[3], 10);
    year = brMatch[3].length === 2 ? 2000 + rawYear : rawYear;
  } else {
    return null;
  }

  if (
    year < 2000 ||
    year > 2099 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
}

function parsePastedInstallment(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^fix[oa]?$/i.test(trimmed)) return 'FIXO';
  const match = /^(\d{1,3})\s*(?:\/|-|\bde\b)\s*(\d{1,3})$/i.exec(trimmed);
  if (!match) return null;
  const current = String(Number.parseInt(match[1], 10));
  const total = String(Number.parseInt(match[2], 10));
  return `${current}/${total}`;
}

function todayIsoDate() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function initialFormState(initial?: ExpenseDraft | null) {
  if (initial) {
    return {
      dueDate: initial.dueDate,
      amountCents: initial.amountCents,
      installment: initial.installment,
      description: initial.description,
      details: initial.details,
      status: initial.status,
      institution: initial.institution,
      paymentMethod: initial.paymentMethod,
      discountCents: initial.discountCents,
      interestCents: initial.interestCents,
      fineCents: initial.fineCents,
      paidDate: initial.paidDate ?? todayIsoDate(),
    };
  }
  return {
    dueDate: todayIsoDate(),
    amountCents: 0,
    installment: '',
    description: '',
    details: '',
    status: 'EM_ABERTO' as const,
    institution: 'itau' as PaymentInstitutionKey,
    paymentMethod: 'Boleto',
    discountCents: 0,
    interestCents: 0,
    fineCents: 0,
    paidDate: todayIsoDate(),
  };
}

function MoneyField({
  id,
  cents,
  required,
  className,
  onChangeCents,
}: {
  id: string;
  cents: number;
  required?: boolean;
  className?: string;
  onChangeCents: (nextCents: number) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [draftText, setDraftText] = useState('');
  const pointerDownRef = useRef(false);
  const selectOnMouseUpRef = useRef(false);

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      required={required}
      placeholder="R$ 0,00"
      value={focused ? draftText : formatCurrencyCents(cents)}
      onMouseDown={() => {
        pointerDownRef.current = true;
      }}
      onFocus={(event) => {
        const editable = formatEditableReais(cents);
        setDraftText(editable);
        setFocused(true);
        if (pointerDownRef.current) {
          pointerDownRef.current = false;
          selectOnMouseUpRef.current = Boolean(editable);
        }
        if (editable) {
          event.currentTarget.select();
        }
      }}
      onMouseUp={(event) => {
        pointerDownRef.current = false;
        if (selectOnMouseUpRef.current) {
          selectOnMouseUpRef.current = false;
          event.preventDefault();
          event.currentTarget.select();
        }
      }}
      onBlur={() => {
        pointerDownRef.current = false;
        selectOnMouseUpRef.current = false;
        setFocused(false);
      }}
      onPaste={(event) => {
        const pasted = event.clipboardData.getData('text');
        const parsed = parseCurrencyCents(pasted);
        if (parsed === null) return;
        event.preventDefault();
        setDraftText(formatEditableReais(parsed));
        onChangeCents(parsed);
      }}
      onChange={(event) => {
        const nextText = event.currentTarget.value.replace(/[^\d.,]/g, '');
        setDraftText(nextText);
        if (!nextText.trim()) {
          onChangeCents(0);
          return;
        }
        const parsed = parseCurrencyCents(nextText);
        if (parsed !== null) {
          onChangeCents(parsed);
        }
      }}
      className={cn(fieldClass, 'text-right', className)}
    />
  );
}

function DateField({
  id,
  isoDate,
  required,
  onChangeIso,
}: {
  id: string;
  isoDate: string;
  required?: boolean;
  onChangeIso: (nextIso: string) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [invalidInput, setInvalidInput] = useState(false);
  const pickerRef = useRef<HTMLInputElement>(null);
  const pointerDownRef = useRef(false);
  const displayValue = focused
    ? draftText
    : invalidInput
      ? draftText
      : isoToBrDate(isoDate);

  function openPicker() {
    const picker = pickerRef.current;
    if (!picker) return;
    if (typeof picker.showPicker === 'function') {
      picker.showPicker();
    } else {
      picker.focus();
      picker.click();
    }
  }

  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        inputMode="numeric"
        required={required}
        placeholder="dd/mm/aaaa"
        aria-invalid={invalidInput || undefined}
        value={displayValue}
        onMouseDown={() => {
          pointerDownRef.current = true;
        }}
        onFocus={(event) => {
          const initialText = invalidInput ? draftText : isoToBrDate(isoDate);
          setDraftText(initialText);
          setFocused(true);
          if (!pointerDownRef.current && initialText) {
            event.currentTarget.select();
          }
          pointerDownRef.current = false;
        }}
        onBlur={() => {
          setFocused(false);
          const trimmed = draftText.trim();
          if (!trimmed) {
            setInvalidInput(false);
            onChangeIso('');
            return;
          }
          const parsed = parsePastedIsoDate(trimmed);
          if (parsed) {
            setInvalidInput(false);
            setDraftText(isoToBrDate(parsed));
            onChangeIso(parsed);
          } else {
            setInvalidInput(true);
            onChangeIso('');
          }
        }}
        onPaste={(event) => {
          const parsed = parsePastedIsoDate(
            event.clipboardData.getData('text'),
          );
          if (!parsed) return;
          event.preventDefault();
          setInvalidInput(false);
          setDraftText(isoToBrDate(parsed));
          onChangeIso(parsed);
        }}
        onChange={(event) => {
          const masked = formatBrDateTyping(
            event.currentTarget.value,
            draftText,
          );
          setDraftText(masked);
          setInvalidInput(false);
          if (!masked.trim()) {
            onChangeIso('');
            return;
          }
          if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(masked)) {
            const parsed = parsePastedIsoDate(masked);
            if (parsed) {
              setInvalidInput(false);
              onChangeIso(parsed);
            } else {
              setInvalidInput(true);
              onChangeIso('');
            }
          }
        }}
        className={cn(fieldClass, 'pr-10')}
      />

      <button
        type="button"
        tabIndex={-1}
        aria-label="Abrir calendário"
        onClick={openPicker}
        className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
      >
        <CalendarBlankIcon weight="duotone" size={16} aria-hidden="true" />
      </button>

      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={isoDate}
        onChange={(event) => {
          const nextIso = event.currentTarget.value;
          setInvalidInput(false);
          setDraftText(isoToBrDate(nextIso));
          onChangeIso(nextIso);
        }}
        className="pointer-events-none absolute right-3 bottom-1 h-0 w-0 opacity-0"
      />
    </div>
  );
}

const FORM_ENTER_FLOW_SELECTOR = [
  'input:not([type="hidden"]):not([tabindex="-1"]):not(:disabled)',
  'button[aria-haspopup="listbox"]:not(:disabled)',
  'button[role="radio"][tabindex="0"]:not(:disabled)',
  'button[type="submit"]:not(:disabled)',
].join(', ');

function ExpenseFormBody({
  initialExpense,
  onClose,
  onSave,
  onDelete,
}: {
  initialExpense: ExpenseDraft | null;
  onClose: () => void;
  onSave: (draft: ExpenseDraft, options?: { keepOpen?: boolean }) => void;
  onDelete?: (id: string) => void;
}) {
  const [form, setForm] = useState(() => initialFormState(initialExpense));
  const [error, setError] = useState('');
  const [batchNotice, setBatchNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const descriptionRef = useRef<HTMLInputElement>(null);
  const installmentRef = useRef<HTMLInputElement>(null);
  const openStatusRef = useRef<HTMLButtonElement>(null);
  const paidStatusRef = useRef<HTMLButtonElement>(null);
  const paidDateManualRef = useRef(Boolean(initialExpense));

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      descriptionRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const isPaid = form.status === 'PAGO';
  const isFixed = form.installment.trim().toUpperCase() === 'FIXO';
  const [installmentCurrent = '', installmentTotal = ''] = isFixed
    ? ['1', '1']
    : form.installment.split('/');
  const isInstallmentBothEmpty = !form.installment.trim();
  const parsedCurrent = isInstallmentBothEmpty
    ? 1
    : Number.parseInt(installmentCurrent || '0', 10);
  const parsedTotal = isInstallmentBothEmpty
    ? 1
    : Number.parseInt(installmentTotal || '0', 10);
  const netPaidCents = isPaid
    ? form.amountCents +
      form.interestCents +
      form.fineCents -
      form.discountCents
    : 0;

  function handleInstitutionChange(nextInstitution: PaymentInstitutionKey) {
    setForm((prev) => {
      let nextMethod = prev.paymentMethod;
      if (nextInstitution === 'dinheiro') {
        nextMethod = 'Dinheiro em espécie';
      } else if (prev.paymentMethod === 'Dinheiro em espécie') {
        nextMethod = 'Pix';
      }
      return {
        ...prev,
        institution: nextInstitution,
        paymentMethod: nextMethod,
      };
    });
  }

  function submitExpense(keepOpen: boolean) {
    setError('');
    setBatchNotice('');

    if (!form.description.trim()) {
      setError('Informe a descrição da despesa.');
      descriptionRef.current?.focus();
      return;
    }
    if (form.amountCents <= 0) {
      setError('Informe um valor maior que R$ 0,00.');
      return;
    }
    if (!form.dueDate) {
      setError('Informe a data de vencimento.');
      return;
    }
    if (!isFixed) {
      if (
        !Number.isInteger(parsedCurrent) ||
        parsedCurrent < 1 ||
        !Number.isInteger(parsedTotal) ||
        parsedTotal < 1
      ) {
        setError('Informe a parcela atual e o total de parcelas (mínimo 1).');
        return;
      }
      if (parsedCurrent > parsedTotal) {
        setError('A parcela atual não pode ser maior que o total.');
        return;
      }
    }
    if (isPaid && !form.paidDate) {
      setError('Informe a data de pagamento.');
      return;
    }
    if (isPaid && netPaidCents < 0) {
      setError('O desconto não pode deixar o valor pago negativo.');
      return;
    }

    const description = form.description.trim();
    onSave(
      {
        id: initialExpense?.id,
        dueDate: form.dueDate,
        amountCents: form.amountCents,
        installment: isFixed ? 'FIXO' : `${parsedCurrent}/${parsedTotal}`,
        description,
        details: form.details.trim() || 'Lançamento manual',
        status: form.status,
        institution: form.institution,
        paymentMethod: form.paymentMethod,
        discountCents: isPaid ? form.discountCents : 0,
        interestCents: isPaid ? form.interestCents : 0,
        fineCents: isPaid ? form.fineCents : 0,
        paidDate: isPaid ? form.paidDate : null,
        paidAmountCents: isPaid ? netPaidCents : 0,
      },
      { keepOpen },
    );

    if (keepOpen) {
      setForm((prev) => ({
        ...prev,
        description: '',
        amountCents: 0,
        installment: '',
        details: '',
        discountCents: 0,
        interestCents: 0,
        fineCents: 0,
      }));
      if (form.dueDate === form.paidDate) {
        paidDateManualRef.current = false;
      }
      setBatchNotice(`"${description}" salva.`);
      requestAnimationFrame(() => {
        descriptionRef.current?.focus();
      });
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    submitExpense(false);
  }

  function handleFormKeyDown(event: React.KeyboardEvent<HTMLFormElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      submitExpense(!initialExpense);
      return;
    }

    if (
      event.key !== 'Enter' ||
      event.defaultPrevented ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (!target) return;

    // Botões de ação (Fechar, Salvar e nova, Salvar) preservam o Enter nativo.
    if (
      target instanceof HTMLButtonElement &&
      target.getAttribute('aria-haspopup') !== 'listbox' &&
      target.getAttribute('role') !== 'radio'
    ) {
      return;
    }

    const focusables = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        FORM_ENTER_FLOW_SELECTOR,
      ),
    );
    const currentIndex = focusables.indexOf(target);
    if (currentIndex === -1) return;

    const nextElement = focusables[currentIndex + 1];
    if (!nextElement) return;

    event.preventDefault();
    nextElement.focus();
  }

  function handleStatusKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight' ||
      event.key === 'ArrowUp' ||
      event.key === 'ArrowDown'
    ) {
      event.preventDefault();
      const nextStatus = isPaid ? 'EM_ABERTO' : 'PAGO';
      setForm((prev) => ({ ...prev, status: nextStatus }));
      if (nextStatus === 'PAGO') {
        paidStatusRef.current?.focus();
      } else {
        openStatusRef.current?.focus();
      }
    }
  }

  const selectableInstitutionKeys =
    form.institution === 'a_definir'
      ? (['a_definir', ...institutionKeys] as PaymentInstitutionKey[])
      : institutionKeys;

  const institutionSelectOptions = selectableInstitutionKeys.map((key) => ({
    value: key,
    label: institutions[key].label,
    icon: <InstitutionIcon institution={key} size="md" />,
  }));

  const methodSelectOptions = paymentMethodOptions.map((method) => ({
    value: method,
    label: method,
  }));

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleFormKeyDown}
      noValidate
      className="grid"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-foreground">
            <ReceiptIcon size={16} weight="duotone" aria-hidden="true" />
          </div>
          <Dialog.Title className="text-base font-semibold tracking-tight text-foreground">
            {initialExpense ? 'Editar despesa' : 'Nova despesa'}
          </Dialog.Title>
        </div>

        <Dialog.Close
          aria-label="Fechar"
          className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
        >
          <XIcon size={16} weight="bold" aria-hidden="true" />
        </Dialog.Close>
      </div>

      <div className="grid gap-3.5 px-6 py-4">
        {error && (
          <div
            role="alert"
            className="luma-panel-enter flex items-center gap-2 rounded-2xl bg-destructive/10 px-4 py-2 text-sm font-medium text-destructive"
          >
            <WarningCircleIcon size={17} weight="duotone" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="expense-description">Descrição</Label>
            <input
              ref={descriptionRef}
              id="expense-description"
              type="text"
              required
              placeholder="Ex.: Manutenção, abastecimento, telefonia"
              value={form.description}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setBatchNotice('');
                setForm((prev) => ({ ...prev, description: value }));
              }}
              className={fieldClass}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="expense-amount">Valor</Label>
            <MoneyField
              id="expense-amount"
              cents={form.amountCents}
              required
              className="font-semibold"
              onChangeCents={(amountCents) =>
                setForm((prev) => ({ ...prev, amountCents }))
              }
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="expense-due-date">Vencimento</Label>
            <DateField
              id="expense-due-date"
              required
              isoDate={form.dueDate}
              onChangeIso={(nextIso) =>
                setForm((prev) => ({
                  ...prev,
                  dueDate: nextIso,
                  paidDate: paidDateManualRef.current
                    ? prev.paidDate
                    : nextIso || prev.paidDate,
                }))
              }
            />
          </div>

          <div className="grid min-w-0 gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="expense-installment">Parcela</Label>
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="expense-fixed"
                  className="cursor-pointer font-normal text-muted-foreground"
                >
                  Fixa
                </Label>
                <Switch
                  id="expense-fixed"
                  size="sm"
                  checked={isFixed}
                  onCheckedChange={(checked) =>
                    setForm((prev) => ({
                      ...prev,
                      installment: checked ? 'FIXO' : '',
                    }))
                  }
                />
              </div>
            </div>

            {isFixed ? (
              <div className="flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-md bg-muted px-3.5">
                <span className="status-pill-info inline-flex items-center gap-1.5 rounded-md px-2.5 py-0.5 text-xs font-medium">
                  <ArrowsClockwiseIcon
                    size={12}
                    weight="regular"
                    aria-hidden="true"
                  />
                  Fixo
                </span>
                <span className="text-xs text-muted-foreground">
                  Sem parcelas
                </span>
              </div>
            ) : (
              <div
                onMouseDown={(event) => {
                  if (event.target !== installmentRef.current) {
                    event.preventDefault();
                    const input = installmentRef.current;
                    if (!input) return;
                    input.focus();
                    const end = input.value.length;
                    input.setSelectionRange(end, end);
                  }
                }}
                className="luma-input flex h-10 w-full min-w-0 cursor-text items-center justify-between gap-2 rounded-md px-3.5 transition-[color,border-color,background-color]"
              >
                <input
                  ref={installmentRef}
                  id="expense-installment"
                  type="text"
                  size={1}
                  inputMode="numeric"
                  aria-label="Parcela"
                  value={form.installment}
                  onKeyDown={(event) => {
                    if (
                      event.key === 'Enter' &&
                      !event.ctrlKey &&
                      !event.metaKey &&
                      !event.shiftKey &&
                      !event.altKey &&
                      installmentCurrent.trim() &&
                      !form.installment.includes('/')
                    ) {
                      event.preventDefault();
                      setForm((prev) => ({
                        ...prev,
                        installment: `${installmentCurrent}/`,
                      }));
                    }
                  }}
                  onPaste={(event) => {
                    const parsed = parsePastedInstallment(
                      event.clipboardData.getData('text'),
                    );
                    if (!parsed) return;
                    event.preventDefault();
                    setForm((prev) => ({ ...prev, installment: parsed }));
                  }}
                  onChange={(event) => {
                    const cleaned = event.currentTarget.value.replace(
                      /[^\d/]/g,
                      '',
                    );
                    const parts = cleaned.split('/');
                    const current = (parts[0] ?? '').slice(0, 3);
                    const hasSlash = parts.length > 1;
                    const total = hasSlash
                      ? parts.slice(1).join('').replace(/\D/g, '').slice(0, 3)
                      : '';
                    setForm((prev) => ({
                      ...prev,
                      installment: hasSlash ? `${current}/${total}` : current,
                    }));
                  }}
                  className="w-full min-w-0 flex-1 bg-transparent text-[15px] font-medium text-foreground outline-none"
                />

                <span
                  className={cn(
                    'shrink-0 text-xs font-medium whitespace-nowrap select-none',
                    parsedTotal > 1 && parsedCurrent === parsedTotal
                      ? 'text-emerald-600'
                      : 'text-muted-foreground',
                  )}
                >
                  {isInstallmentBothEmpty ||
                  (parsedCurrent === 1 && parsedTotal === 1)
                    ? 'À vista'
                    : parsedTotal <= 0
                      ? 'Parcelada'
                      : parsedCurrent === parsedTotal
                        ? 'Última'
                        : 'Parcelada'}
                </span>
              </div>
            )}
          </div>

          <div className="grid min-w-0 gap-2">
            <Label htmlFor="expense-details">Detalhes / Veículo</Label>
            <input
              id="expense-details"
              type="text"
              placeholder="Opcional"
              value={form.details}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setForm((prev) => ({ ...prev, details: value }));
              }}
              className={fieldClass}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-2">
            <Label htmlFor="expense-institution">Conta financeira</Label>
            <CustomSelect
              id="expense-institution"
              label="Conta financeira"
              value={form.institution}
              options={institutionSelectOptions}
              onChange={handleInstitutionChange}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="expense-payment-method">Meio de pagamento</Label>
            <CustomSelect
              id="expense-payment-method"
              label="Meio de pagamento"
              value={form.paymentMethod}
              options={methodSelectOptions}
              onChange={(value) =>
                setForm((prev) => ({ ...prev, paymentMethod: value }))
              }
            />
          </div>

          <div className="grid gap-2">
            <Label>Situação</Label>
            <div
              role="radiogroup"
              aria-label="Situação do pagamento"
              onKeyDown={handleStatusKeyDown}
              className="grid h-10 grid-cols-2 gap-1 rounded-md bg-muted p-1"
            >
              <button
                ref={openStatusRef}
                type="button"
                role="radio"
                tabIndex={isPaid ? -1 : 0}
                aria-checked={!isPaid}
                onClick={() =>
                  setForm((prev) => ({ ...prev, status: 'EM_ABERTO' }))
                }
                className={cn(
                  'cursor-pointer rounded-2xl text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                  !isPaid
                    ? 'bg-background text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Em aberto
              </button>
              <button
                ref={paidStatusRef}
                type="button"
                role="radio"
                tabIndex={isPaid ? 0 : -1}
                aria-checked={isPaid}
                onClick={() => setForm((prev) => ({ ...prev, status: 'PAGO' }))}
                className={cn(
                  'cursor-pointer rounded-2xl text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                  isPaid
                    ? 'bg-background text-foreground shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Pago
              </button>
            </div>
          </div>
        </div>

        {isPaid && (
          <div className="luma-panel-enter grid gap-4 pt-1">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="expense-discount">Desconto</Label>
                <MoneyField
                  id="expense-discount"
                  cents={form.discountCents}
                  onChangeCents={(discountCents) =>
                    setForm((prev) => ({ ...prev, discountCents }))
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="expense-interest">Juros</Label>
                <MoneyField
                  id="expense-interest"
                  cents={form.interestCents}
                  onChangeCents={(interestCents) =>
                    setForm((prev) => ({ ...prev, interestCents }))
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="expense-fine">Multa</Label>
                <MoneyField
                  id="expense-fine"
                  cents={form.fineCents}
                  onChangeCents={(fineCents) =>
                    setForm((prev) => ({ ...prev, fineCents }))
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="expense-paid-date">Data Pagto</Label>
                <DateField
                  id="expense-paid-date"
                  required
                  isoDate={form.paidDate}
                  onChangeIso={(nextIso) => {
                    paidDateManualRef.current = true;
                    setForm((prev) => ({ ...prev, paidDate: nextIso }));
                  }}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="expense-paid-amount">Valor Pago</Label>
                <input
                  id="expense-paid-amount"
                  type="text"
                  readOnly
                  tabIndex={-1}
                  value={formatCurrencyCents(Math.max(0, netPaidCents))}
                  className={cn(
                    fieldClass,
                    'cursor-default text-right font-semibold opacity-80',
                  )}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-7 pt-2 pb-5">
        <div className="min-h-5">
          {initialExpense?.id && onDelete ? (
            confirmDelete ? (
              <div className="luma-panel-enter flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="destructive"
                  size="lg"
                  onClick={() => onDelete(initialExpense.id!)}
                >
                  <TrashIcon size={15} weight="regular" aria-hidden="true" />
                  Confirmar exclusão
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => setConfirmDelete(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Cancelar
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={() => setConfirmDelete(true)}
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              >
                <TrashIcon size={15} weight="regular" aria-hidden="true" />
                Excluir
              </Button>
            )
          ) : (
            batchNotice && (
              <span className="luma-panel-enter inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckIcon size={13} weight="bold" aria-hidden="true" />
                {batchNotice}
              </span>
            )
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <Button type="button" variant="outline" size="lg" onClick={onClose}>
            Fechar
          </Button>
          {!initialExpense && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              title="Salvar e iniciar a próxima (Ctrl+Enter)"
              onClick={() => submitExpense(true)}
            >
              Salvar e nova
            </Button>
          )}
          <Button type="submit" size="lg">
            Salvar
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * Diálogo de cadastro e edição de despesa no padrão visual da TRANSCOM.
 */
export function ExpenseFormDialog({
  open,
  initialExpense,
  onOpenChange,
  onSave,
  onDelete,
}: {
  open: boolean;
  initialExpense: ExpenseDraft | null;
  onOpenChange: (open: boolean) => void;
  onSave: (draft: ExpenseDraft, options?: { keepOpen?: boolean }) => void;
  onDelete?: (id: string) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="luma-dialog-backdrop fixed inset-0 z-50 bg-foreground/15 backdrop-blur-sm" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex overflow-y-auto p-4">
          <Dialog.Popup className="luma-dialog-popup glass-surface mx-auto my-auto w-full max-w-3xl rounded-xl outline-none">
            {open && (
              <ExpenseFormBody
                key={initialExpense?.id ?? 'new'}
                initialExpense={initialExpense}
                onClose={() => onOpenChange(false)}
                onSave={onSave}
                onDelete={onDelete}
              />
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
