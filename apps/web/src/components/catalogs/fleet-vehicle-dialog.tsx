'use client';

import { useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { TruckIcon, XIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { CustomSelect } from '@/components/ui/custom-select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  FLEET_VEHICLE_TYPE_LABELS,
  type FleetVehicle,
  type FleetVehicleDraft,
  type FleetVehicleType,
} from '@/lib/fleet-registry';
import { isValidBrazilianPlate, normalizePlate } from '@/lib/vehicle-licensing';

const typeOptions = (
  Object.keys(FLEET_VEHICLE_TYPE_LABELS) as FleetVehicleType[]
).map((value) => ({ value, label: FLEET_VEHICLE_TYPE_LABELS[value] }));

const kmFormatter = new Intl.NumberFormat('pt-BR');

type FormBodyProps = {
  initial: FleetVehicle | null;
  existingPlates: Set<string>;
  onSave: (draft: FleetVehicleDraft) => void;
  onClose: () => void;
};

function FleetVehicleFormBody({
  initial,
  existingPlates,
  onSave,
  onClose,
}: FormBodyProps) {
  const isEditing = Boolean(initial);
  const [plate, setPlate] = useState(initial?.plate ?? '');
  const [type, setType] = useState<FleetVehicleType>(initial?.type ?? 'TOCO');
  const [client, setClient] = useState(initial?.client ?? '');
  const [driver, setDriver] = useState(initial?.driver ?? '');
  const [helper, setHelper] = useState(initial?.helper ?? '');
  const [mileage, setMileage] = useState(
    initial ? kmFormatter.format(initial.mileageKm) : '',
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizePlate(plate);
    const nextErrors: Record<string, string> = {};

    if (!isValidBrazilianPlate(normalized)) {
      nextErrors.plate = 'Informe uma placa válida (ex.: AAA1A01).';
    } else if (
      normalized !== initial?.plate &&
      existingPlates.has(normalized)
    ) {
      nextErrors.plate = 'Esta placa já está cadastrada.';
    }
    if (!client.trim()) nextErrors.client = 'Informe o cliente.';
    if (!driver.trim()) nextErrors.driver = 'Informe o motorista.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSave({
      id: initial?.id,
      plate: normalized,
      type,
      client: client.trim(),
      driver: driver.trim(),
      helper: helper.trim(),
      mileageKm: Number.parseInt(mileage.replace(/\D/g, ''), 10) || 0,
    });
    onClose();
  }

  function fieldError(key: string) {
    return errors[key] ? (
      <p
        role="alert"
        className="luma-fade-enter text-xs font-medium text-destructive"
      >
        {errors[key]}
      </p>
    ) : null;
  }

  function clearError(key: string) {
    if (!errors[key]) return;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col">
      <div className="flex items-center justify-between gap-3 border-b border-border px-7 py-5">
        <div className="flex items-center gap-3.5">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <TruckIcon size={20} weight="duotone" aria-hidden="true" />
          </div>
          <div className="grid gap-0.5">
            <Dialog.Title className="font-heading text-lg leading-tight font-semibold tracking-tight text-foreground">
              {isEditing ? 'Editar veículo' : 'Novo veículo'}
            </Dialog.Title>
            <Dialog.Description className="text-xs text-muted-foreground">
              Dados de identificação, operação e equipe do veículo.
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

      <div className="grid gap-5 px-7 py-6 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label
            htmlFor="fleet-plate"
            className="text-xs font-medium text-muted-foreground"
          >
            Placa
          </Label>
          <Input
            id="fleet-plate"
            value={plate}
            maxLength={8}
            placeholder="Ex.: AAA1A01"
            autoFocus
            onChange={(event) => {
              setPlate(event.currentTarget.value.toUpperCase());
              clearError('plate');
            }}
            aria-invalid={Boolean(errors.plate)}
            className="h-10 rounded-4xl px-4 tabular-nums"
          />
          {fieldError('plate')}
        </div>

        <div className="grid gap-2">
          <Label
            htmlFor="fleet-type"
            className="text-xs font-medium text-muted-foreground"
          >
            Tipo de veículo
          </Label>
          <CustomSelect
            id="fleet-type"
            label="Tipo de veículo"
            portalToBody
            value={type}
            options={typeOptions}
            onChange={setType}
            triggerClassName="h-10"
          />
        </div>

        <div className="grid gap-2 sm:col-span-2">
          <Label
            htmlFor="fleet-client"
            className="text-xs font-medium text-muted-foreground"
          >
            Cliente
          </Label>
          <Input
            id="fleet-client"
            value={client}
            placeholder="Ex.: BRF S.A"
            onChange={(event) => {
              setClient(event.currentTarget.value);
              clearError('client');
            }}
            aria-invalid={Boolean(errors.client)}
            className="h-10 rounded-4xl px-4"
          />
          {fieldError('client')}
        </div>

        <div className="grid gap-2">
          <Label
            htmlFor="fleet-driver"
            className="text-xs font-medium text-muted-foreground"
          >
            Motorista
          </Label>
          <Input
            id="fleet-driver"
            value={driver}
            placeholder="Nome do motorista"
            onChange={(event) => {
              setDriver(event.currentTarget.value);
              clearError('driver');
            }}
            aria-invalid={Boolean(errors.driver)}
            className="h-10 rounded-4xl px-4"
          />
          {fieldError('driver')}
        </div>

        <div className="grid gap-2">
          <Label
            htmlFor="fleet-helper"
            className="text-xs font-medium text-muted-foreground"
          >
            Ajudante{' '}
            <span className="text-muted-foreground/70">(opcional)</span>
          </Label>
          <Input
            id="fleet-helper"
            value={helper}
            placeholder="Nome do ajudante"
            onChange={(event) => setHelper(event.currentTarget.value)}
            className="h-10 rounded-4xl px-4"
          />
        </div>

        <div className="grid gap-2 sm:col-span-2">
          <Label
            htmlFor="fleet-mileage"
            className="text-xs font-medium text-muted-foreground"
          >
            Km rodado
          </Label>
          <div className="relative">
            <Input
              id="fleet-mileage"
              inputMode="numeric"
              value={mileage}
              placeholder="0"
              onChange={(event) => {
                const digits = event.currentTarget.value
                  .replace(/\D/g, '')
                  .slice(0, 9);
                setMileage(
                  digits ? kmFormatter.format(Number.parseInt(digits, 10)) : '',
                );
              }}
              className="h-10 rounded-4xl pr-12 pl-4 tabular-nums"
            />
            <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs font-medium text-muted-foreground">
              km
            </span>
          </div>
        </div>
      </div>

      <div className="surface-band flex items-center justify-end gap-2.5 border-t border-border px-7 py-4">
        <Button type="button" size="lg" variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" size="lg">
          {isEditing ? 'Salvar alterações' : 'Cadastrar veículo'}
        </Button>
      </div>
    </form>
  );
}

export function FleetVehicleDialog({
  open,
  vehicle,
  existingPlates,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  vehicle: FleetVehicle | null;
  existingPlates: Set<string>;
  onOpenChange: (nextOpen: boolean) => void;
  onSave: (draft: FleetVehicleDraft) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="luma-dialog-backdrop fixed inset-0 z-50 bg-foreground/15 backdrop-blur-sm" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Popup className="luma-dialog-popup w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl outline-none">
            {open && (
              <FleetVehicleFormBody
                key={vehicle?.id ?? 'new'}
                initial={vehicle}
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
