import { describe, expect, it } from 'vitest';
import { canAccessGroup, resolvePeriodRange } from './workspace.service';

describe('regras do painel principal e permissões por módulo', () => {
  it('calcula mês, 1ª quinzena, 2ª quinzena e intervalo personalizado', () => {
    const ref = new Date(Date.UTC(2026, 10, 18));
    expect(resolvePeriodRange({ period: 'month', mode: 'demo' }, ref)).toEqual({
      kind: 'month',
      label: 'Mês atual',
      start: '2026-11-01',
      end: '2026-11-30',
    });
    expect(
      resolvePeriodRange({ period: 'first-half', mode: 'demo' }, ref),
    ).toEqual({
      kind: 'first-half',
      label: '1ª quinzena',
      start: '2026-11-01',
      end: '2026-11-15',
    });
    expect(
      resolvePeriodRange({ period: 'second-half', mode: 'demo' }, ref),
    ).toEqual({
      kind: 'second-half',
      label: '2ª quinzena',
      start: '2026-11-16',
      end: '2026-11-30',
    });
    expect(
      resolvePeriodRange(
        {
          period: 'custom',
          from: '2026-11-05',
          to: '2026-11-20',
          mode: 'demo',
        },
        ref,
      ),
    ).toEqual({
      kind: 'custom',
      label: 'Intervalo personalizado',
      start: '2026-11-05',
      end: '2026-11-20',
    });
  });

  it('restringe módulos conforme permissões do usuário', () => {
    expect(canAccessGroup('dashboard', [], false)).toBe(true);
    expect(canAccessGroup('financeiro', ['FINANCE_READ'], false)).toBe(true);
    expect(canAccessGroup('seguranca', ['FINANCE_READ'], false)).toBe(false);
    expect(canAccessGroup('logistica', ['FINANCE_READ'], false)).toBe(false);
    expect(canAccessGroup('logistica', [], true)).toBe(true);
  });
});
