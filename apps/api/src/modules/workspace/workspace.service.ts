import { ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { Permission } from '../../generated/prisma/enums';
import { AuthService } from '../identity/auth.service';
import { parse } from '../identity/identity-security';

export const overviewQuerySchema = z
  .object({
    period: z
      .enum(['month', 'first-half', 'second-half', 'custom'])
      .optional()
      .default('month'),
    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    mode: z.enum(['demo', 'empty']).optional().default('demo'),
  })
  .strict();

export type OverviewQuery = z.infer<typeof overviewQuerySchema>;

export type WorkspaceGroupId =
  | 'dashboard'
  | 'cadastros'
  | 'logistica'
  | 'financeiro'
  | 'relatorios'
  | 'seguranca';

const financeReadPerms: Permission[] = [
  'FINANCE_READ',
  'FINANCE_WRITE',
  'FINANCE_PAYMENTS_WRITE',
  'FINANCE_REVERSAL_WRITE',
  'FINANCE_CANCEL_WRITE',
  'FINANCE_REPORTS_READ',
];

const reportPerms: Permission[] = [
  'FINANCE_REPORTS_READ',
  'FINANCE_REPORTS_EXPORT',
];

const securityPerms: Permission[] = [
  'USERS_READ',
  'USERS_WRITE',
  'ROLES_READ',
  'ROLES_WRITE',
  'AUDIT_READ',
];

const catalogPerms: Permission[] = ['CATALOGS_READ', 'CATALOGS_WRITE'];

export function hasAnyPermission(
  granted: Permission[],
  required: Permission[],
) {
  return required.some((perm) => granted.includes(perm));
}

export function canAccessGroup(
  group: WorkspaceGroupId,
  granted: Permission[],
  isSystemAdmin: boolean,
) {
  if (group === 'dashboard') return true;
  if (group === 'financeiro')
    return hasAnyPermission(granted, financeReadPerms);
  if (group === 'cadastros') {
    return isSystemAdmin || hasAnyPermission(granted, catalogPerms);
  }
  if (group === 'relatorios') return hasAnyPermission(granted, reportPerms);
  if (group === 'seguranca') return hasAnyPermission(granted, securityPerms);
  return isSystemAdmin;
}

export function resolvePeriodRange(
  query: OverviewQuery,
  reference = new Date(),
) {
  const year = reference.getUTCFullYear();
  const month = reference.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const ym = `${year}-${pad(month + 1)}`;

  if (query.period === 'first-half') {
    return {
      kind: 'first-half' as const,
      label: '1ª quinzena',
      start: `${ym}-01`,
      end: `${ym}-15`,
    };
  }
  if (query.period === 'second-half') {
    return {
      kind: 'second-half' as const,
      label: '2ª quinzena',
      start: `${ym}-16`,
      end: `${ym}-${pad(lastDay)}`,
    };
  }
  if (
    query.period === 'custom' &&
    query.from &&
    query.to &&
    query.from <= query.to
  ) {
    return {
      kind: 'custom' as const,
      label: 'Intervalo personalizado',
      start: query.from,
      end: query.to,
    };
  }
  return {
    kind: 'month' as const,
    label: 'Mês atual',
    start: `${ym}-01`,
    end: `${ym}-${pad(lastDay)}`,
  };
}

function buildDemoFinanceData(period: ReturnType<typeof resolvePeriodRange>) {
  const scale =
    period.kind === 'first-half'
      ? 55
      : period.kind === 'second-half'
        ? 45
        : period.kind === 'custom'
          ? 70
          : 100;
  const scaled = (cents: number) => Math.round((cents * scale) / 100);

  return {
    isDemo: true,
    period,
    kpis: {
      totalPayableCents: scaled(4825000),
      totalPaidCents: scaled(3190000),
      overdueCents: scaled(645000),
      upcomingCents: scaled(4180000),
      missingReceiptsCount: period.kind === 'second-half' ? 2 : 4,
    },
    upcomingDue: [
      {
        id: 'demo-1',
        description: 'Manutenção preventiva — conjunto exemplo',
        supplier: 'Oficina Modelo Ltda',
        installment: '2/3',
        dueDate: period.start,
        amountCents: 385000,
        status: 'vencida' as const,
      },
      {
        id: 'demo-2',
        description: 'Abastecimento mensal — posto referência',
        supplier: 'Auto Posto Exemplo',
        installment: '1/1',
        dueDate: period.end,
        amountCents: 1240000,
        status: 'a_vencer' as const,
      },
      {
        id: 'demo-3',
        description: 'Parcela de equipamento rodoviário',
        supplier: 'Financeira Demonstração',
        installment: '14/36',
        dueDate: period.end,
        amountCents: 890000,
        status: 'a_vencer' as const,
      },
      {
        id: 'demo-4',
        description: 'Seguro anual de frota — parcela',
        supplier: 'Seguradora Exemplo',
        installment: '4/10',
        dueDate: period.end,
        amountCents: 520000,
        status: 'parcial' as const,
      },
    ],
    alerts: [
      {
        id: 'alert-overdue',
        kind: 'overdue' as const,
        title: 'Contas vencidas',
        count: 2,
        amountCents: scaled(645000),
        href: '/financeiro/despesas?status=vencidas',
      },
      {
        id: 'alert-due-soon',
        kind: 'due-soon' as const,
        title: 'Contas próximas do vencimento',
        count: 5,
        amountCents: scaled(1650000),
        href: '/financeiro/despesas?status=proximas',
      },
      {
        id: 'alert-receipts',
        kind: 'missing-receipt' as const,
        title: 'Pagamentos sem comprovantes',
        count: period.kind === 'second-half' ? 2 : 4,
        amountCents: scaled(930000),
        href: '/financeiro/despesas?comprovante=pendente',
      },
      {
        id: 'alert-recurrence',
        kind: 'recurrence-review' as const,
        title: 'Recorrências pendentes de atualização',
        count: 3,
        amountCents: scaled(410000),
        href: '/financeiro/despesas?revisao=pendente',
      },
    ],
    byCategory: [
      {
        label: 'Abastecimento e diesel (exemplo)',
        amountCents: scaled(2150000),
        href: '/financeiro/despesas?categoria=abastecimento',
      },
      {
        label: 'Manutenção e peças (exemplo)',
        amountCents: scaled(1380000),
        href: '/financeiro/despesas?categoria=manutencao',
      },
      {
        label: 'Financiamento e seguro (exemplo)',
        amountCents: scaled(1410000),
        href: '/financeiro/despesas?categoria=financiamento',
      },
      {
        label: 'Administrativo e fixas (exemplo)',
        amountCents: scaled(695000),
        href: '/financeiro/despesas?categoria=administrativo',
      },
    ],
    byOrigin: [
      {
        label: 'Abastecimento',
        amountCents: scaled(2150000),
        href: '/financeiro/despesas?origem=ABASTECIMENTO',
      },
      {
        label: 'Lançamento manual',
        amountCents: scaled(1720000),
        href: '/financeiro/despesas?origem=MANUAL',
      },
      {
        label: 'Manutenção',
        amountCents: scaled(1180000),
        href: '/financeiro/despesas?origem=MANUTENCAO',
      },
      {
        label: 'Tarifas',
        amountCents: scaled(585000),
        href: '/financeiro/despesas?origem=TARIFAS',
      },
    ],
    periodEvolution: [
      { label: 'Jul', totalCents: 4120000 },
      { label: 'Ago', totalCents: 4580000 },
      { label: 'Set', totalCents: 3960000 },
      { label: 'Out', totalCents: 4910000 },
      { label: 'Nov', totalCents: scaled(4825000) },
    ],
    recentMovements: [
      {
        id: 'mov-1',
        title: 'Baixa por boleto — Fornecedor Exemplo A',
        detail: 'Conta Bancária Exemplo · Boleto',
        date: period.start,
        amountCents: 485000,
        hasReceipt: false,
        href: '/financeiro/despesas?comprovante=pendente',
      },
      {
        id: 'mov-2',
        title: 'Baixa via Pix — Oficina Modelo',
        detail: 'Conta Movimento Exemplo · Pix',
        date: period.start,
        amountCents: 215000,
        hasReceipt: true,
        href: '/financeiro/despesas',
      },
      {
        id: 'mov-3',
        title: 'Despesa lançada — Recorrência energia',
        detail: 'Lançamento manual · Previsão a conferir',
        date: period.end,
        amountCents: 142000,
        hasReceipt: true,
        href: '/financeiro/despesas?revisao=pendente',
      },
    ],
  };
}

function buildEmptyFinanceData(period: ReturnType<typeof resolvePeriodRange>) {
  return {
    isDemo: false,
    period,
    kpis: {
      totalPayableCents: 0,
      totalPaidCents: 0,
      overdueCents: 0,
      upcomingCents: 0,
      missingReceiptsCount: 0,
    },
    upcomingDue: [],
    alerts: [],
    byCategory: [],
    byOrigin: [],
    periodEvolution: [],
    recentMovements: [],
  };
}

@Injectable()
export class WorkspaceService {
  constructor(private readonly auth: AuthService) {}

  async getOverview(req: Request, rawQuery: unknown) {
    const query = parse(overviewQuerySchema, rawQuery);
    const actor = await this.auth.authorize(req);
    const period = resolvePeriodRange(query);

    const activeProfiles = {
      finance: canAccessGroup(
        'financeiro',
        actor.permissions,
        actor.isSystemAdmin,
      ),
      reports: canAccessGroup(
        'relatorios',
        actor.permissions,
        actor.isSystemAdmin,
      ),
      logistics: canAccessGroup(
        'logistica',
        actor.permissions,
        actor.isSystemAdmin,
      ),
      security: canAccessGroup(
        'seguranca',
        actor.permissions,
        actor.isSystemAdmin,
      ),
      catalogs: canAccessGroup(
        'cadastros',
        actor.permissions,
        actor.isSystemAdmin,
      ),
    };

    return {
      actor: {
        id: actor.id,
        name: actor.name,
        login: actor.login,
        roles: actor.roles,
        isSystemAdmin: actor.isSystemAdmin,
      },
      activeProfiles,
      finance: activeProfiles.finance
        ? query.mode === 'empty'
          ? buildEmptyFinanceData(period)
          : buildDemoFinanceData(period)
        : null,
      notifications: activeProfiles.finance
        ? query.mode === 'empty'
          ? []
          : [
              {
                id: 'notif-1',
                title: 'Contas vencidas aguardando conferência',
                detail: 'Modo demonstrativo · clique para filtrar vencidas',
                href: '/financeiro/despesas?status=vencidas',
              },
              {
                id: 'notif-2',
                title: 'Pagamentos com comprovante pendente',
                detail: 'Modo demonstrativo · clique para filtrar pendentes',
                href: '/financeiro/despesas?comprovante=pendente',
              },
            ]
        : [],
    };
  }

  async checkModuleAccess(req: Request, group: WorkspaceGroupId) {
    const actor = await this.auth.authorize(req);
    if (!canAccessGroup(group, actor.permissions, actor.isSystemAdmin)) {
      throw new ForbiddenException('Permissão insuficiente para este módulo.');
    }
    return { allowed: true, group };
  }
}
