import type { StoredExpense } from '@/lib/finance-expenses-store';
import { formatCurrencyCents, formatDateBr } from '@/lib/navigation';
import {
  DEFAULT_IPVA_2026_CALENDAR,
  diffDaysIso,
  evaluateLicensingAlert,
  formatCountdownLabel,
  resolveVehicleSchedule,
  type StoredLicensingState,
} from '@/lib/vehicle-licensing';

export const EXPENSE_ALERT_WINDOW_DAYS = 7;

export type NotificationTone = 'danger' | 'open' | 'info';

export type HeaderNotification = {
  id: string;
  source: 'despesa' | 'licenciamento';
  tone: NotificationTone;
  badgeLabel: string;
  title: string;
  detail: string;
  href: string;
  sortPriority: number;
  daysDelta: number;
};

/**
 * Gera a fila consolidada de alertas do sino a partir das parcelas/despesas
 * em aberto (janela até N dias) e dos vencimentos ativos de IPVA/Licenciamento.
 */
export function buildFinanceNotifications(params: {
  expenses: StoredExpense[];
  licensing: StoredLicensingState;
  todayIso: string;
  expenseWindowDays?: number;
}): HeaderNotification[] {
  const expenseWindowDays =
    params.expenseWindowDays ?? EXPENSE_ALERT_WINDOW_DAYS;
  const items: HeaderNotification[] = [];

  for (const exp of params.expenses) {
    if (exp.status !== 'EM_ABERTO') continue;
    const daysDelta = diffDaysIso(params.todayIso, exp.dueDate);
    if (daysDelta > expenseWindowDays) continue;

    let tone: NotificationTone;
    let badgeLabel: string;
    let sortPriority: number;

    if (daysDelta < 0) {
      tone = 'danger';
      badgeLabel = 'Vencida';
      sortPriority = 0;
    } else if (daysDelta === 0) {
      tone = 'danger';
      badgeLabel = 'Vence hoje';
      sortPriority = 1;
    } else {
      tone = 'open';
      badgeLabel = daysDelta === 1 ? 'Em 1 dia' : `Em ${daysDelta} dias`;
      sortPriority = 2;
    }

    const cleanInstallment = exp.installment.trim();
    const hasParcelLabel =
      cleanInstallment.length > 0 && cleanInstallment !== '1/1';
    const title = hasParcelLabel
      ? `${exp.description} (${cleanInstallment})`
      : exp.description;

    const overdueSuffix =
      daysDelta < 0
        ? ` (${Math.abs(daysDelta)} ${Math.abs(daysDelta) === 1 ? 'dia' : 'dias'} atrás)`
        : '';

    items.push({
      id: `notif-expense:${exp.id}`,
      source: 'despesa',
      tone,
      badgeLabel,
      title,
      detail: `${formatCurrencyCents(exp.amountCents)}, venc. ${formatDateBr(exp.dueDate)}${overdueSuffix}`,
      href: `/financeiro/despesas?q=${encodeURIComponent(exp.description)}`,
      sortPriority,
      daysDelta,
    });
  }

  if (params.licensing.vehicles.length > 0) {
    const currentYear = Number.parseInt(params.todayIso.slice(0, 4), 10);
    const activeCalendar =
      params.licensing.calendars.find((c) => c.year === currentYear) ??
      params.licensing.calendars[0] ??
      DEFAULT_IPVA_2026_CALENDAR;

    for (const vehicle of params.licensing.vehicles) {
      const yearTracking = vehicle.trackingByYear[activeCalendar.year];
      const status = yearTracking?.status ?? 'ABERTO';
      const schedule = resolveVehicleSchedule(
        vehicle.plate,
        activeCalendar,
        yearTracking?.customSchedule,
      );
      if (!schedule) continue;

      const evaluation = evaluateLicensingAlert(
        schedule,
        status,
        params.todayIso,
        params.licensing.leadDays,
      );
      if (!evaluation.isActionable) continue;

      let tone: NotificationTone;
      let badgeLabel: string;
      let sortPriority: number;

      if (evaluation.stage === 'VENCIDO') {
        tone = 'danger';
        badgeLabel = 'IPVA vencido';
        sortPriority = 0;
      } else if (evaluation.stage === 'JANELA_ABERTA') {
        tone = evaluation.daysUntilMilestone === 0 ? 'danger' : 'open';
        badgeLabel =
          evaluation.daysUntilMilestone === 0 ? 'Vence hoje' : 'Janela aberta';
        sortPriority = evaluation.daysUntilMilestone === 0 ? 1 : 2;
      } else {
        tone = 'info';
        badgeLabel = evaluation.stageLabel;
        sortPriority = 3;
      }

      items.push({
        id: `notif-licensing:${vehicle.id}`,
        source: 'licenciamento',
        tone,
        badgeLabel,
        title: `IPVA / Licenciamento ${vehicle.plate}`,
        detail: `${evaluation.nextMilestoneLabel} em ${formatDateBr(evaluation.nextMilestoneDate)} (${formatCountdownLabel(evaluation.daysUntilMilestone)})`,
        href: '/financeiro/licenciamento',
        sortPriority,
        daysDelta: evaluation.daysUntilMilestone,
      });
    }
  }

  return items.sort((a, b) => {
    if (a.sortPriority !== b.sortPriority) {
      return a.sortPriority - b.sortPriority;
    }
    if (a.daysDelta !== b.daysDelta) {
      return a.daysDelta - b.daysDelta;
    }
    return a.title.localeCompare(b.title, 'pt-BR');
  });
}
