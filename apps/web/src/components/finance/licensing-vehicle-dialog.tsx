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
  onSave: (plate: string, label: string) => void;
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
  const [labelInput, setLabelInput] = useState(initialVehicle?.label ?? '');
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

    if (!isEditing && existingPlates.has(normalized)) {
      setError('Esta placa já está cadastrada no acompanhamento.');
      return;
    }

    onSave(normalized, labelInput.trim());
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-full bg-muted text-foreground">
            <TruckIcon size={16} weight="duotone" aria-hidden="true" />
          </div>
          <div>
            <Dialog.Title className="text-base font-semibold tracking-tight text-foreground">
              {isEditing ? 'Editar veículo' : 'Adicionar placa'}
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
          className="grid size-8 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground active:scale-95"
        >
          <XIcon size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>

      <div className="grid gap-4 px-6 py-5">
        <div className="grid gap-1.5">
          <Label htmlFor="licensing-plate-input">Placa do veículo</Label>
          <Input
            id="licensing-plate-input"
            value={plateInput}
            disabled={isEditing}
            maxLength={8}
            placeholder="Ex.: AAA1A01"
            onChange={(event) => {
              setPlateInput(event.currentTarget.value.toUpperCase());
              setError('');
            }}
            aria-invalid={Boolean(error)}
            className="uppercase tabular-nums"
          />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="licensing-label-input">
            Identificação / apelido{' '}
            <span className="font-normal text-muted-foreground">
              (opcional)
            </span>
          </Label>
          <Input
            id="licensing-label-input"
            value={labelInput}
            maxLength={60}
            placeholder="Ex.: Caminhão baú 01, Cavalo mecânico..."
            onChange={(event) => setLabelInput(event.currentTarget.value)}
          />
        </div>

        {matchedRule && (
          <div className="luma-panel-enter grid gap-2.5 rounded-2xl bg-muted/65 p-4">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <CalendarBlankIcon
                  size={14}
                  weight="duotone"
                  aria-hidden="true"
                  className="text-primary"
                />
                Calendário {calendar.year} para final {matchedRule.finalDigit}{' '}
                (faixa{' '}
                {formatBandRange(matchedRule.bandMin, matchedRule.bandMax)})
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs tabular-nums sm:grid-cols-3">
              <div className="rounded-xl bg-card px-3 py-2 shadow-xs">
                <div className="text-[11px] text-muted-foreground">
                  Cota Única
                </div>
                <div className="font-semibold text-foreground">
                  {formatDateBr(matchedRule.singleQuotaDate)}
                </div>
              </div>
              <div className="rounded-xl bg-card px-3 py-2 shadow-xs">
                <div className="text-[11px] text-muted-foreground">
                  1ª Cota (3x)
                </div>
                <div className="font-semibold text-foreground">
                  {formatDateBr(matchedRule.quota1Date)}
                </div>
              </div>
              <div className="rounded-xl bg-card px-3 py-2 shadow-xs">
                <div className="text-[11px] text-muted-foreground">2ª Cota</div>
                <div className="font-semibold text-foreground">
                  {formatDateBr(matchedRule.quota2Date)}
                </div>
              </div>
              <div className="rounded-xl bg-card px-3 py-2 shadow-xs">
                <div className="text-[11px] text-muted-foreground">3ª Cota</div>
                <div className="font-semibold text-foreground">
                  {formatDateBr(matchedRule.quota3Date)}
                </div>
              </div>
              <div className="col-span-2 rounded-xl bg-card px-3 py-2 shadow-xs sm:col-span-2">
                <div className="text-[11px] text-muted-foreground">
                  Licenciamento final
                </div>
                <div className="font-semibold text-foreground">
                  {formatDateBr(matchedRule.licensingDate)}
                </div>
              </div>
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
  onSave: (plate: string, label: string) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="luma-dialog-backdrop fixed inset-0 z-50 bg-foreground/25 backdrop-blur-[2px]" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Popup className="luma-dialog-popup w-full max-w-md overflow-hidden rounded-3xl bg-card shadow-xl ring-1 ring-foreground/5 outline-none">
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
