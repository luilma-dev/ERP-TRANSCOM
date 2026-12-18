export type FleetVehicleType =
  'TOCO' | 'TRUCK' | 'BITRUCK' | 'VUC' | 'TRES_QUARTOS' | 'CARRETA';

export type FleetVehicle = {
  id: string;
  plate: string;
  type: FleetVehicleType;
  client: string;
  driver: string;
  helper: string;
  mileageKm: number;
};

export type FleetVehicleDraft = Omit<FleetVehicle, 'id'> & { id?: string };

export const FLEET_VEHICLE_TYPE_LABELS: Record<FleetVehicleType, string> = {
  TOCO: 'Toco',
  TRUCK: 'Truck',
  BITRUCK: 'Bitruck',
  VUC: 'VUC',
  TRES_QUARTOS: '3/4',
  CARRETA: 'Carreta',
};

export const FLEET_STORAGE_KEY = 'transcom.catalogs.fleet.v1';
const FLEET_CHANGE_EVENT = 'transcom:fleet-change';
export const DEFAULT_FLEET_JSON = '[]';
export const DEMO_FLEET_ID_PREFIX = 'demo-fleet-';

let memoryFleetRaw = DEFAULT_FLEET_JSON;

export function subscribeFleet(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', onChange);
  window.addEventListener(FLEET_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(FLEET_CHANGE_EVENT, onChange);
  };
}

export function readFleetRaw(): string {
  if (typeof window === 'undefined') return DEFAULT_FLEET_JSON;
  try {
    return window.localStorage.getItem(FLEET_STORAGE_KEY) ?? memoryFleetRaw;
  } catch {
    return memoryFleetRaw;
  }
}

export function parseFleetRaw(raw: string): FleetVehicle[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as FleetVehicle[]) : [];
  } catch {
    return [];
  }
}

export function updateStoredFleet(
  updater: (prev: FleetVehicle[]) => FleetVehicle[],
) {
  const nextRaw = JSON.stringify(updater(parseFleetRaw(readFleetRaw())));
  memoryFleetRaw = nextRaw;
  try {
    window.localStorage.setItem(FLEET_STORAGE_KEY, nextRaw);
  } catch {
    // Mantém apenas em memória quando o armazenamento local falha
  }
  window.dispatchEvent(new Event(FLEET_CHANGE_EVENT));
}

const DEMO_FLEET: Omit<FleetVehicle, 'id'>[] = [
  {
    plate: 'RWP4E26',
    type: 'TOCO',
    client: 'BRF S.A',
    driver: 'Manoel Almeida',
    helper: 'Aury da Luz Dias do Nascimento',
    mileageKm: 264993,
  },
  {
    plate: 'RWP4E56',
    type: 'TOCO',
    client: 'BRF S.A',
    driver: 'Rodrigo Nonato da Silva Oliveira',
    helper: 'Fabricio Reis de Sousa',
    mileageKm: 249700,
  },
  {
    plate: 'RWP4E66',
    type: 'TOCO',
    client: 'BRF S.A',
    driver: 'Felipe Anderson Honorio da Silva',
    helper: 'Alexandre Monteiro Santos',
    mileageKm: 255219,
  },
  {
    plate: 'RWP4E76',
    type: 'TOCO',
    client: 'BRF S.A',
    driver: 'Edivaldo Nascimento da Silva',
    helper: 'Abel Rian dos Santos',
    mileageKm: 245763,
  },
  {
    plate: 'QVU9I79',
    type: 'VUC',
    client: 'Cooperativa Central Aurora Alimentos',
    driver: 'Carlos Roberto Tavares da Costa',
    helper: 'Thiago Santos da Silva',
    mileageKm: 184128,
  },
  {
    plate: 'ROI1G31',
    type: 'VUC',
    client: 'Cooperativa Central Aurora Alimentos',
    driver: 'Francisco Valdreane de Castro',
    helper: 'Claudio da Costa Sousa',
    mileageKm: 1678007,
  },
  {
    plate: 'ROJ6A37',
    type: 'VUC',
    client: 'Cooperativa Central Aurora Alimentos',
    driver: 'Ernade Pereira Costa',
    helper: 'Edir da Silva Modesto',
    mileageKm: 208309,
  },
  {
    plate: 'SEA2B14',
    type: 'TRUCK',
    client: 'Seara Alimentos',
    driver: 'Josué Ribeiro Lima',
    helper: 'Marcos Vinícius Prado',
    mileageKm: 312450,
  },
  {
    plate: 'SEA2B19',
    type: 'CARRETA',
    client: 'Seara Alimentos',
    driver: 'Paulo Henrique Matos',
    helper: '',
    mileageKm: 498112,
  },
  {
    plate: 'QVU3C02',
    type: 'TRES_QUARTOS',
    client: 'Cooperativa Central Aurora Alimentos',
    driver: 'Wesley Batista Rocha',
    helper: 'Igor Fernandes Melo',
    mileageKm: 96540,
  },
  {
    plate: 'RWP5F10',
    type: 'BITRUCK',
    client: 'BRF S.A',
    driver: 'Antônio Carlos Freitas',
    helper: 'Daniel Gomes Pereira',
    mileageKm: 401876,
  },
];

export function loadFictitiousFleetDemo() {
  updateStoredFleet((prev) => {
    const plates = new Set(prev.map((v) => v.plate));
    const additions = DEMO_FLEET.filter((v) => !plates.has(v.plate)).map(
      (v, index) => ({ ...v, id: `${DEMO_FLEET_ID_PREFIX}${index + 1}` }),
    );
    return [...prev, ...additions];
  });
}

export function clearFictitiousFleetDemo() {
  updateStoredFleet((prev) =>
    prev.filter((v) => !v.id.startsWith(DEMO_FLEET_ID_PREFIX)),
  );
}

export function formatPlateDisplay(plate: string): string {
  return plate.length === 7 ? `${plate.slice(0, 3)}-${plate.slice(3)}` : plate;
}
