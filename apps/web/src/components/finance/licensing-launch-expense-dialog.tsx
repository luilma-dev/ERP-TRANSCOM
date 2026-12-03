'use client';

import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import {
  ArrowUpRightIcon,
  CalendarBlankIcon,
  XIcon,
} from '@phosphor-icons/react';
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
      setError(
        'Este licenciamento já foi lançado em Despesas para este exercício.',
      );
      return;
    }

    onLaunched({ mode, count: addedCount });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-6 py-4">
        <div>
          <Dialog.Title className="text-base font-semibold tracking-tight text-foreground">
            Lançar licenciamento em Despesas
          </Dialog.Title>
          <Dialog.Description className="text-xs text-muted-foreground">
            Placa <strong className="text-foreground">{vehicle.plate}</strong>{' '}
            referente ao IPVA {year} (sem duplicidade)
          </Dialog.Description>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
        >
          <XIcon size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-4 px-6 py-5">
        <div className="grid gap-1.5">
          <Label>Forma de pagamento do IPVA</Label>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
            {(
              [
                {
                  id: 'COTA_UNICA',
                  label: 'Cota Única (1x)',
                  sub: formatDateBr(schedule.singleQuotaDate),
                },
                {
                  id: 'PARCELADO_3X',
                  label: 'Parcelado em 3x',
                  sub: `${formatDateBr(schedule.quota1Date)} → ${formatDateBr(schedule.quota3Date)}`,
                },
              ] as const
            ).map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setMode(opt.id);
                    setError('');
                  }}
                  className={cn(
                    'flex cursor-pointer flex-col items-center rounded-full px-3 py-1.5 text-center transition-all',
                    active
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span className="text-xs font-semibold">{opt.label}</span>
                  <span className="text-[10px] text-muted-foreground tabular-nums">
                    {opt.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="licensing-launch-amount">Valor total (R$)</Label>
          <Input
            id="licensing-launch-amount"
            inputMode="decimal"
            value={amountInput}
            placeholder="Ex.: 2.450,00"
            onChange={(event) => {
              setAmountInput(event.currentTarget.value);
              setError('');
            }}
            aria-invalid={Boolean(error)}
            className="tabular-nums"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="licensing-launch-bank">Conta financeira</Label>
            <CustomSelect
              id="licensing-launch-bank"
              label="Conta financeira"
              value={institution}
              options={institutionOptions}
              onChange={setInstitution}
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="licensing-launch-method">Meio de pagamento</Label>
            <CustomSelect
              id="licensing-launch-method"
              label="Meio de pagamento"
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

        {previewItems.length > 0 && (
          <div className="luma-panel-enter grid gap-2 rounded-2xl bg-muted/65 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <CalendarBlankIcon
                  size={14}
                  weight="duotone"
                  aria-hidden="true"
                  className="text-primary"
                />
                Prévia dos lançamentos em Despesas
              </span>
              <span className="font-semibold text-foreground tabular-nums">
                {formatCurrencyCents(totalCents)}
              </span>
            </div>

            <div className="grid gap-1.5">
              {previewItems.map((item, index) => (
                <div
                  key={item.id}
                  style={{
                    animationDelay: `${index * 30}ms`,
                  }}
                  className="luma-row-enter flex items-center justify-between rounded-xl bg-card px-3 py-2 text-xs shadow-xs tabular-nums"
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 items-center rounded-full bg-muted px-2 text-[11px] font-medium text-muted-foreground">
                      {item.installment}
                    </span>
                    <span className="font-medium text-foreground">
                      {formatDateBr(item.dueDate)}
                    </span>
                  </div>
                  <span className="font-semibold text-foreground">
                    {formatCurrencyCents(item.amountCents)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="luma-panel-enter text-xs font-medium text-destructive"
          >
            {error}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-border/70 px-6 py-3.5">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit">
          <ArrowUpRightIcon size={14} weight="bold" aria-hidden="true" />
          Lançar em Despesas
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
        <Dialog.Backdrop className="luma-dialog-backdrop fixed inset-0 z-50 bg-foreground/25 backdrop-blur-[2px]" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Popup className="luma-dialog-popup w-full max-w-md overflow-hidden rounded-3xl bg-card shadow-xl ring-1 ring-foreground/5 outline-none">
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
