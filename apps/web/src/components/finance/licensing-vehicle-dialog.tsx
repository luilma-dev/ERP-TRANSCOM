'use client';

import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { CalendarBlankIcon, TruckIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDateBr } from '@/lib/navigation';
import {
  findCalendarRuleForPlate,
  formatBandRange,
  isValidBrazilianPlate,
  normalizePlate,
  type LicensingCalendar,
  type TrackedVehicle,
} from '@/lib/vehicle-licensing';

type VehicleFormBodyProps = {
  initialVehicle: TrackedVehicle | null;
  calendar: LicensingCalendar;
  existingPlates: Set<string>;
  onSave: (plate: string) => void;
  onClose: () => void;
};

function VehicleFormBody({
  initialVehicle,
  calendar,
  existingPlates,
  onSave,
  onClose,
}: VehicleFormBodyProps) {
  const [plateInput, setPlateInput] = useState(initialVehicle?.plate ?? '');
  const [error, setError] = useState('');

  const normalized = normalizePlate(plateInput);
  const isEditing = Boolean(initialVehicle);
  const validPlate = isValidBrazilianPlate(normalized);
  const matchedRule = validPlate
    ? findCalendarRuleForPlate(normalized, calendar)
    : null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validPlate) {
      setError(
        'Informe uma placa válida no padrão antigo ou Mercosul (ex.: AAA1A01).',
      );
      return;
    }

    const unchanged = isEditing && normalized === initialVehicle?.plate;
    if (!unchanged && existingPlates.has(normalized)) {
      setError('Esta placa já está cadastrada no acompanhamento.');
      return;
    }

    onSave(normalized);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border px-7 py-5">
        <div className="flex items-center gap-3.5">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <TruckIcon size={20} weight="duotone" aria-hidden="true" />
          </div>
          <div className="grid gap-0.5">
            <Dialog.Title className="font-heading text-lg leading-tight font-semibold tracking-tight text-foreground">
              {isEditing ? 'Editar placa' : 'Adicionar placa'}
            </Dialog.Title>
            <Dialog.Description className="text-xs text-muted-foreground">
              As datas do calendário {calendar.year} são calculadas pelo final
              da placa.
            </Dialog.Description>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="grid size-8.5 shrink-0 cursor-pointer place-items-center rounded-4xl text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
        >
          <XIcon size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-5 px-7 py-6">
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor="licensing-plate-input"
              className="text-xs font-medium text-muted-foreground"
            >
              Placa do veículo
            </Label>
            {matchedRule && (
              <span
                key={matchedRule.finalDigit}
                className="luma-check-pop inline-flex h-5.5 items-center rounded-full bg-primary/10 px-2.5 text-[11px] leading-none font-semibold text-primary tabular-nums"
              >
                Final {matchedRule.finalDigit}
              </span>
            )}
          </div>
          <Input
            id="licensing-plate-input"
            value={plateInput}
            maxLength={8}
            placeholder="Ex.: AAA1A01"
            onChange={(event) => {
              setPlateInput(event.currentTarget.value.toUpperCase());
              setError('');
            }}
            aria-invalid={Boolean(error)}
            className="h-11 rounded-4xl px-4 text-base tabular-nums"
          />
        </div>

        {matchedRule ? (
          <div className="luma-expand-enter rounded-2xl border border-border bg-card">
            <div className="surface-band flex items-center justify-between gap-2 border-b border-border px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-6.5 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <CalendarBlankIcon
                    size={14}
                    weight="duotone"
                    aria-hidden="true"
                  />
                </span>
                <span className="font-heading text-[13px] font-semibold text-foreground">
                  Calendário {calendar.year}
                </span>
              </div>
              <span
                key={`${matchedRule.bandMin}-${matchedRule.bandMax}`}
                className="luma-check-pop inline-flex h-5.5 items-center rounded-full bg-primary/10 px-2.5 text-[11px] leading-none font-semibold text-primary tabular-nums"
              >
                Faixa{' '}
                {formatBandRange(matchedRule.bandMin, matchedRule.bandMax)}
              </span>
            </div>

            <div className="divide-y divide-border/70 text-[13px] tabular-nums">
              {[
                { label: 'Cota Única', date: matchedRule.singleQuotaDate },
                { label: '1ª Cota (3x)', date: matchedRule.quota1Date },
                { label: '2ª Cota', date: matchedRule.quota2Date },
                { label: '3ª Cota', date: matchedRule.quota3Date },
                {
                  label: 'Licenciamento final',
                  date: matchedRule.licensingDate,
                  highlight: true,
                },
              ].map((item, index) => (
                <div
                  key={`${matchedRule.finalDigit}-${item.label}`}
                  style={{ animationDelay: `${index * 28}ms` }}
                  className={
                    item.highlight
                      ? 'luma-row-enter flex items-center justify-between gap-3 bg-muted/30 px-4 py-3 transition-colors duration-150 hover:bg-muted/45'
                      : 'luma-row-enter flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-muted/30'
                  }
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={
                        item.highlight
                          ? 'size-2 shrink-0 rounded-full bg-primary ring-4 ring-primary/15'
                          : 'size-1.5 shrink-0 rounded-full bg-muted-foreground/45'
                      }
                    />
                    <span
                      className={
                        item.highlight
                          ? 'font-semibold text-foreground'
                          : 'font-medium text-muted-foreground'
                      }
                    >
                      {item.label}
                    </span>
                  </div>
                  <span className="font-semibold text-foreground">
                    {formatDateBr(item.date)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="luma-fade-enter flex items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/35 px-4 py-3.5 text-xs text-muted-foreground">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-card text-muted-foreground ring-1 ring-border">
              <CalendarBlankIcon
                size={14}
                weight="regular"
                aria-hidden="true"
              />
            </span>
            <span>
              Digite uma placa válida (ex.: AAA1A01) para visualizar as datas de
              IPVA e licenciamento de {calendar.year}.
            </span>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="luma-fade-enter text-xs font-medium text-destructive"
          >
            {error}
          </p>
        )}
      </div>

      <div className="surface-band flex items-center justify-end gap-2.5 border-t border-border px-7 py-4">
        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={onClose}
          className="active:scale-[0.98]"
        >
          Cancelar
        </Button>
        <Button type="submit" size="lg" className="active:scale-[0.98]">
          {isEditing ? 'Salvar alterações' : 'Adicionar placa'}
        </Button>
      </div>
    </form>
  );
}

/**
 * Modal compacto para cadastro ou edição de placa da frota com cálculo
 * automático das datas de licenciamento e cotas do IPVA.
 */
export function LicensingVehicleDialog({
  open,
  vehicle,
  calendar,
  existingPlates,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  vehicle: TrackedVehicle | null;
  calendar: LicensingCalendar;
  existingPlates: Set<string>;
  onOpenChange: (nextOpen: boolean) => void;
  onSave: (plate: string) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="luma-dialog-backdrop fixed inset-0 z-50 bg-foreground/15 backdrop-blur-sm" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Popup className="luma-dialog-popup w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl outline-none">
            {open && (
              <VehicleFormBody
                key={vehicle?.id ?? 'new'}
                initialVehicle={vehicle}
                calendar={calendar}
                existingPlates={existingPlates}
                onSave={onSave}
                onClose={() => onOpenChange(false)}
              />
            )}
          </Dialog.Popup>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
