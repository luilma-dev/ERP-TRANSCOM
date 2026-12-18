'use client';

import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { CalendarBlankIcon, ReceiptIcon, XIcon } from '@phosphor-icons/react';
import {
  buildPaymentFormLabel,
  institutionKeys,
  paymentMethodOptions,
} from '@/components/finance/expense-form-dialog';
import {
  InstitutionIcon,
  institutions,
  type PaymentInstitutionKey,
} from '@/components/finance/payment-method-badge';
import { Button } from '@/components/ui/button';
import {
  CustomSelect,
  type CustomSelectOption,
} from '@/components/ui/custom-select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  appendExpensesWithoutDuplicates,
  calculateDaysToDue,
  type StoredExpense,
} from '@/lib/finance-expenses-store';
import { formatCurrencyCents, formatDateBr } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import {
  buildLicensingExpenseItems,
  type LicensingLaunchMode,
  type TrackedVehicle,
  type VehicleYearSchedule,
} from '@/lib/vehicle-licensing';

const launchInstitutionKeys: PaymentInstitutionKey[] = [
  'a_definir',
  ...institutionKeys,
];

const institutionOptions: CustomSelectOption<PaymentInstitutionKey>[] =
  launchInstitutionKeys.map((key) => ({
    value: key,
    label: institutions[key].label,
    icon: <InstitutionIcon institution={key} size="sm" />,
  }));

const methodOptions: CustomSelectOption<string>[] = paymentMethodOptions.map(
  (method) => ({
    value: method,
    label: method,
  }),
);

function parseBrlInputToCents(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;

  let normalized = cleaned;
  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d+\.\d{3}$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '');
  }

  const [wholePart, fracPart = ''] = normalized.split('.');
  const whole = Number.parseInt(wholePart || '0', 10);
  if (Number.isNaN(whole) || whole < 0) return 0;
  const paddedFrac = `${fracPart}00`.slice(0, 2);
  const cents = Number.parseInt(paddedFrac, 10);
  if (Number.isNaN(cents)) return whole * 100;
  return whole * 100 + cents;
}

type LaunchFormBodyProps = {
  vehicle: TrackedVehicle;
  year: number;
  schedule: VehicleYearSchedule;
  onLaunched: (result: { mode: LicensingLaunchMode; count: number }) => void;
  onClose: () => void;
};

function LaunchFormBody({
  vehicle,
  year,
  schedule,
  onLaunched,
  onClose,
}: LaunchFormBodyProps) {
  const [mode, setMode] = useState<LicensingLaunchMode>('PARCELADO_3X');
  const [amountInput, setAmountInput] = useState('');
  const [institution, setInstitution] =
    useState<PaymentInstitutionKey>('a_definir');
  const [paymentMethod, setPaymentMethod] = useState('Boleto');
  const [error, setError] = useState('');

  const totalCents = parseBrlInputToCents(amountInput);
  const previewItems = buildLicensingExpenseItems({
    plate: vehicle.plate,
    vehicleLabel: vehicle.label,
    year,
    schedule,
    mode,
    totalAmountCents: totalCents,
  });

  const displayRows =
    mode === 'COTA_UNICA'
      ? [
          {
            id: 'preview-unica',
            label: 'Cota única',
            dueDate: schedule.singleQuotaDate,
            amountCents: previewItems[0]?.amountCents ?? 0,
          },
        ]
      : [
          {
            id: 'preview-q1',
            label: '1ª parcela',
            dueDate: schedule.quota1Date,
            amountCents: previewItems[0]?.amountCents ?? 0,
          },
          {
            id: 'preview-q2',
            label: '2ª parcela',
            dueDate: schedule.quota2Date,
            amountCents: previewItems[1]?.amountCents ?? 0,
          },
          {
            id: 'preview-q3',
            label: '3ª parcela',
            dueDate: schedule.quota3Date,
            amountCents: previewItems[2]?.amountCents ?? 0,
          },
        ];

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (totalCents <= 0) {
      setError('Informe o valor total do IPVA / licenciamento em reais.');
      return;
    }

    const effectiveMethod =
      institution === 'dinheiro' ? 'Dinheiro em espécie' : paymentMethod;
    const paymentForm = buildPaymentFormLabel(institution, effectiveMethod);

    const expensesToAdd: StoredExpense[] = previewItems.map((item) => ({
      id: item.id,
      dueDate: item.dueDate,
      amountCents: item.amountCents,
      installment: item.installment,
      description: item.description,
      details: item.details,
      status: 'EM_ABERTO',
      daysToDue: calculateDaysToDue(item.dueDate, 'EM_ABERTO'),
      discountCents: 0,
      interestCents: 0,
      fineCents: 0,
      paidAmountCents: 0,
      paidDate: null,
      institution,
      paymentMethod: effectiveMethod,
      paymentForm,
    }));

    const { addedCount } = appendExpensesWithoutDuplicates(expensesToAdd);
    if (addedCount === 0) {
      setError('Este licenciamento já foi lançado em Despesas para este ano.');
      return;
    }

    onLaunched({ mode, count: addedCount });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      {/* Cabeçalho shadcn base-maia */}
      <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <ReceiptIcon size={19} weight="duotone" aria-hidden="true" />
          </div>
          <div className="grid gap-0.5">
            <Dialog.Title className="font-heading text-lg leading-tight font-semibold tracking-tight text-foreground">
              Lançar IPVA em Despesas
            </Dialog.Title>
            <Dialog.Description className="text-xs text-muted-foreground tabular-nums">
              {vehicle.plate} · IPVA {year}
            </Dialog.Description>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="grid size-8.5 shrink-0 cursor-pointer place-items-center rounded-4xl text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
        >
          <XIcon size={15} weight="bold" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-4 bg-card px-6 py-5">
        {/* Opção do IPVA */}
        <div className="grid gap-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            Opção do IPVA
          </Label>
          <div
            role="radiogroup"
            aria-label="Opção do IPVA"
            className="grid grid-cols-2 gap-1 rounded-4xl bg-muted p-1"
          >
            {(
              [
                {
                  id: 'COTA_UNICA',
                  label: 'Cota única',
                },
                {
                  id: 'PARCELADO_3X',
                  label: 'Parcelado em 3x',
                },
              ] as const
            ).map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setMode(opt.id);
                    setError('');
                  }}
                  className={cn(
                    'flex h-9 cursor-pointer items-center justify-center gap-2 rounded-4xl px-3 text-[13px] transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.985]',
                    active
                      ? 'bg-card font-semibold text-foreground shadow-2xs'
                      : 'font-medium text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex size-4 shrink-0 items-center justify-center rounded-full transition-colors',
                      active
                        ? 'luma-check-pop bg-primary text-primary-foreground'
                        : 'border-[1.5px] border-muted-foreground/45 bg-transparent',
                    )}
                  >
                    {active && (
                      <svg
                        viewBox="0 0 12 12"
                        fill="none"
                        aria-hidden="true"
                        className="size-2.5"
                      >
                        <path
                          d="M2.5 6.2 4.85 8.55 9.5 3.6"
                          stroke="currentColor"
                          strokeWidth={1.8}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Valor total com prefixo R$ */}
        <div className="grid gap-1.5">
          <Label
            htmlFor="licensing-launch-amount"
            className="text-xs font-medium text-muted-foreground"
          >
            Valor total
          </Label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-muted-foreground"
            >
              R$
            </span>
            <Input
              id="licensing-launch-amount"
              inputMode="decimal"
              value={amountInput}
              placeholder="0,00"
              onKeyDown={(event) => {
                if (
                  event.ctrlKey ||
                  event.metaKey ||
                  event.altKey ||
                  event.key.length > 1
                ) {
                  return;
                }
                if (!/^[\d.,]$/.test(event.key)) {
                  event.preventDefault();
                }
              }}
              onChange={(event) => {
                const sanitized = event.currentTarget.value.replace(
                  /[^\d.,]/g,
                  '',
                );
                setAmountInput(sanitized);
                setError('');
              }}
              aria-invalid={Boolean(error)}
              className="h-10 pr-3.5 pl-10 tabular-nums"
            />
          </div>
        </div>

        {/* Conta financeira e Meio de pagamento */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label
              htmlFor="licensing-launch-bank"
              className="text-xs font-medium text-muted-foreground"
            >
              Conta financeira
            </Label>
            <CustomSelect
              id="licensing-launch-bank"
              label="Conta financeira"
              portalToBody
              value={institution}
              options={institutionOptions}
              onChange={setInstitution}
            />
          </div>

          <div className="grid gap-1.5">
            <Label
              htmlFor="licensing-launch-method"
              className="text-xs font-medium text-muted-foreground"
            >
              Meio de pagamento
            </Label>
            <CustomSelect
              id="licensing-launch-method"
              label="Meio de pagamento"
              portalToBody
              disabled={institution === 'dinheiro'}
              value={
                institution === 'dinheiro'
                  ? 'Dinheiro em espécie'
                  : paymentMethod
              }
              options={methodOptions}
              onChange={setPaymentMethod}
            />
          </div>
        </div>

        {/* Prévia das parcelas no padrão shadcn base-maia */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="surface-band flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="grid size-6 place-items-center rounded-lg bg-primary/10 text-primary">
                <CalendarBlankIcon
                  size={14}
                  weight="duotone"
                  aria-hidden="true"
                />
              </span>
              <span className="font-heading text-xs font-semibold text-foreground">
                Prévia do lançamento
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <span key={mode} className="luma-fade-enter">
                {mode === 'PARCELADO_3X'
                  ? 'Parcelas em aberto'
                  : 'Cota única em aberto'}
              </span>
              <span
                key={displayRows.length}
                className="luma-check-pop inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/12 px-1 text-[10px] leading-none font-semibold text-primary tabular-nums"
              >
                {displayRows.length}
              </span>
            </span>
          </div>

          <div className="divide-y divide-border/70 text-xs tabular-nums">
            {displayRows.map((row, index) => (
              <div
                key={`${mode}-${row.id}`}
                style={{ animationDelay: `${index * 30}ms` }}
                className="luma-row-enter grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-2.5 transition-colors duration-150 hover:bg-muted/30"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full bg-primary ring-4 ring-primary/15"
                  />
                  <span className="font-medium text-foreground">
                    {row.label}
                  </span>
                </div>
                <span className="text-muted-foreground">
                  {formatDateBr(row.dueDate)}
                </span>
                <span
                  className={cn(
                    'text-right font-semibold transition-colors duration-150',
                    totalCents > 0
                      ? 'text-foreground'
                      : 'text-muted-foreground/55',
                  )}
                >
                  {formatCurrencyCents(row.amountCents)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="luma-panel-enter text-xs font-medium text-destructive"
          >
            {error}
          </p>
        )}
      </div>

      {/* Rodapé Fluent 2 */}
      <div className="surface-band flex items-center justify-end gap-2 border-t border-border px-6 py-3.5">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onClose}
          className="active:scale-[0.98]"
        >
          Cancelar
        </Button>
        <Button type="submit" size="sm" className="active:scale-[0.98]">
          <span key={mode} className="luma-fade-enter">
            {mode === 'PARCELADO_3X' ? 'Criar 3 parcelas' : 'Criar cota única'}
          </span>
        </Button>
      </div>
    </form>
  );
}

/**
 * Modal de ponte entre Licenciamento e Despesas: gera 1 ou 3 despesas em aberto
 * com as datas oficiais do calendário IPVA e bloqueio determinístico contra
 * duplicidade por placa e exercício.
 */
export function LicensingLaunchExpenseDialog({
  open,
  vehicle,
  year,
  schedule,
  onOpenChange,
  onLaunched,
}: {
  open: boolean;
  vehicle: TrackedVehicle | null;
  year: number;
  schedule: VehicleYearSchedule | null;
  onOpenChange: (nextOpen: boolean) => void;
  onLaunched: (result: { mode: LicensingLaunchMode; count: number }) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="luma-dialog-backdrop fixed inset-0 z-50 bg-foreground/15 backdrop-blur-sm" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Popup className="luma-dialog-popup w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl outline-none">
            {open && vehicle && schedule && (
              <LaunchFormBody
                key={`${vehicle.id}-${year}`}
                vehicle={vehicle}
                year={year}
                schedule={schedule}
                onLaunched={onLaunched}
                onClose={() => onOpenChange(false)}
              />
            )}
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
