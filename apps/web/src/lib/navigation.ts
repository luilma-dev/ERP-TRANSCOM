import type { Account } from '@/lib/identity';

export type NavGroupId =
  | 'dashboard'
  | 'cadastros'
  | 'logistica'
  | 'financeiro'
  | 'relatorios'
  | 'seguranca';

export type NavItem = {
  href: string;
  label: string;
  available: boolean;
  phaseNote: string;
  keywords?: string[];
};

export type NavGroup = {
  id: NavGroupId;
  label: string;
  requiredPermissions: string[];
  systemAdminOnly?: boolean;
  items: NavItem[];
};

export const navigationGroups: NavGroup[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    requiredPermissions: [],
    items: [
      {
        href: '/',
        label: 'Dashboard',
        available: true,
        phaseNote: 'Painel principal em construção incremental',
        keywords: ['inicio', 'visao geral', 'indicadores', 'pendencias'],
      },
    ],
  },
  {
    id: 'cadastros',
    label: 'Cadastros',
    requiredPermissions: ['CATALOGS_READ', 'CATALOGS_WRITE'],
    items: [
      {
        href: '/cadastros/veiculos',
        label: 'Veículos',
        available: true,
        phaseNote: 'Cadastro da frota com placa, tipo, cliente e equipe',
        keywords: ['frota', 'placa'],
      },
      {
        href: '/cadastros/funcionarios',
        label: 'Funcionários',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
        keywords: ['colaboradores', 'equipe'],
      },
      {
        href: '/cadastros/parceiros',
        label: 'Parceiros',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
        keywords: ['fornecedores', 'postos', 'oficinas'],
      },
      {
        href: '/cadastros/clientes',
        label: 'Clientes',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
        keywords: ['aurora', 'seara', 'brf'],
      },
    ],
  },
  {
    id: 'logistica',
    label: 'Logística',
    requiredPermissions: [],
    systemAdminOnly: true,
    items: [
      {
        href: '/logistica/rotas-viagens',
        label: 'Rotas / Viagens',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/logistica/tarifas',
        label: 'Tarifas',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/logistica/abastecimento',
        label: 'Abastecimento',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/logistica/manutencao',
        label: 'Manutenção',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/logistica/tacografo',
        label: 'Tacógrafo',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/logistica/teste-fumaca',
        label: 'Teste de Fumaça',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
    ],
  },
  {
    id: 'financeiro',
    label: 'Financeiro',
    requiredPermissions: [
      'FINANCE_READ',
      'FINANCE_WRITE',
      'FINANCE_PAYMENTS_WRITE',
      'FINANCE_REVERSAL_WRITE',
      'FINANCE_CANCEL_WRITE',
      'FINANCE_REPORTS_READ',
    ],
    items: [
      {
        href: '/financeiro/credito-posto',
        label: 'Crédito Posto Combustível',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/financeiro/financiamento',
        label: 'Financiamento',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/financeiro/licenciamento',
        label: 'Licenciamento',
        available: true,
        phaseNote:
          'Acompanhamento de vencimentos do IPVA e licenciamento da frota',
        keywords: ['ipva', 'licenciamento', 'placas', 'frota', 'cotas'],
      },
      {
        href: '/financeiro/seguro',
        label: 'Seguro',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/financeiro/despesas',
        label: 'Despesas',
        available: true,
        phaseNote: 'Protótipo visual de despesas com exemplos fictícios',
        keywords: ['contas a pagar', 'parcelas', 'pagamentos', 'recorrencias'],
      },
      {
        href: '/financeiro/faturamento',
        label: 'Faturamento',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
    ],
  },
  {
    id: 'relatorios',
    label: 'Relatórios',
    requiredPermissions: ['FINANCE_REPORTS_READ', 'FINANCE_REPORTS_EXPORT'],
    items: [
      {
        href: '/relatorios/disponibilidade',
        label: 'Disponibilidade',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/relatorios/faturamento',
        label: 'Faturamento',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/relatorios/abastecimento',
        label: 'Abastecimento',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
      },
      {
        href: '/relatorios/despesas',
        label: 'Despesas',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
        keywords: ['quinzenal', 'excel', 'pdf', 'contabilidade'],
      },
    ],
  },
  {
    id: 'seguranca',
    label: 'Segurança',
    requiredPermissions: [
      'USERS_READ',
      'USERS_WRITE',
      'ROLES_READ',
      'ROLES_WRITE',
      'AUDIT_READ',
    ],
    items: [
      {
        href: '/seguranca/perfis-usuarios',
        label: 'Perfis - Usuários',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
        keywords: ['usuarios', 'perfis', 'permissoes'],
      },
      {
        href: '/seguranca/auditoria',
        label: 'Auditoria',
        available: false,
        phaseNote: 'Aba estrutural · ainda não funcional nesta etapa',
        keywords: ['logs', 'historico'],
      },
    ],
  },
];

export function canSeeGroup(group: NavGroup, account: Account) {
  if (group.id === 'dashboard') return true;
  if (group.systemAdminOnly) return Boolean(account.isSystemAdmin);
  return group.requiredPermissions.some((permission) =>
    account.permissions.includes(permission),
  );
}

export function getAccessibleGroups(account: Account) {
  return navigationGroups.filter((group) => canSeeGroup(group, account));
}

export function findRouteMeta(pathname: string) {
  if (pathname === '/configuracoes-conta') {
    return {
      group: {
        id: 'dashboard' as const,
        label: 'Conta',
        requiredPermissions: [] as string[],
        items: [],
      },
      item: {
        href: '/configuracoes-conta',
        label: 'Configurações da conta',
        available: true,
        phaseNote: 'Dados da sessão e permissões ativas',
      },
    };
  }
  for (const group of navigationGroups) {
    const item = group.items.find((entry) => entry.href === pathname);
    if (item) return { group, item };
  }
  return null;
}

export function formatCurrencyCents(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatDateBr(isoDate: string) {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
