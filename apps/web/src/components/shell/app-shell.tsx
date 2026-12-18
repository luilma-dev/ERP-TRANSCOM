'use client';

import { flushSync } from 'react-dom';
import { usePathname } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { AppHeader } from '@/components/shell/app-header';
import { AppSidebar } from '@/components/shell/app-sidebar';
import {
  clearFictitiousExpensesDemo,
  DEFAULT_EXPENSES_JSON,
  hasFictitiousExpensesDemo,
  loadFictitiousExpensesDemo,
  parseExpensesRaw,
  readExpensesRaw,
  subscribeExpenses,
} from '@/lib/finance-expenses-store';
import type { Account } from '@/lib/identity';
import {
  canSeeGroup,
  getAccessibleGroups,
  navigationGroups,
  type NavGroupId,
} from '@/lib/navigation';
import {
  buildFinanceNotifications,
  type HeaderNotification,
} from '@/lib/notifications';
import { cn } from '@/lib/utils';
import {
  clearFictitiousLicensingDemo,
  DEFAULT_LICENSING_STATE_JSON,
  DEMO_VEHICLE_ID_PREFIX,
  getTodayIso,
  loadFictitiousLicensingDemo,
  parseLicensingRaw,
  readLicensingRaw,
  subscribeLicensing,
} from '@/lib/vehicle-licensing';

const SIDEBAR_COLLAPSED_KEY = 'transcom.sidebar.collapsed';
const SIDEBAR_GROUPS_KEY = 'transcom.sidebar.groups';
const THEME_KEY = 'transcom.theme';
const PREFS_EVENT = 'transcom:prefs-change';

type ShellContextValue = {
  account: Account;
  setNotifications: (items: HeaderNotification[]) => void;
};

const ShellContext = createContext<ShellContextValue | null>(null);

export function useAppShell() {
  const ctx = useContext(ShellContext);
  if (!ctx) {
    throw new Error('useAppShell deve ser utilizado dentro de AppShell.');
  }
  return ctx;
}

const closedGroups: Record<string, boolean> = {
  dashboard: false,
  cadastros: false,
  logistica: false,
  financeiro: false,
  relatorios: false,
  seguranca: false,
};

const defaultOpenGroups: Record<string, boolean> = {
  ...closedGroups,
};

function subscribePrefs(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(PREFS_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(PREFS_EVENT, onChange);
  };
}

function readPref(key: string, fallback: string) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writePref(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    window.dispatchEvent(new Event(PREFS_EVENT));
  } catch {
    // Ignora falhas de armazenamento local
  }
}

export function AppShell({
  account,
  children,
}: {
  account: Account;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [notifications, setNotifications] = useState<HeaderNotification[]>([]);

  const collapsed =
    useSyncExternalStore(
      subscribePrefs,
      () => readPref(SIDEBAR_COLLAPSED_KEY, 'false'),
      () => 'false',
    ) === 'true';

  const groupsRaw = useSyncExternalStore(
    subscribePrefs,
    () => readPref(SIDEBAR_GROUPS_KEY, ''),
    () => '',
  );

  let openGroups = defaultOpenGroups;
  if (groupsRaw) {
    try {
      openGroups = {
        ...defaultOpenGroups,
        ...(JSON.parse(groupsRaw) as Record<string, boolean>),
      };
    } catch {
      openGroups = defaultOpenGroups;
    }
  }

  const theme = (
    useSyncExternalStore(
      subscribePrefs,
      () => readPref(THEME_KEY, 'light'),
      () => 'light',
    ) === 'dark'
      ? 'dark'
      : 'light'
  ) as 'light' | 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  function toggleCollapse() {
    writePref(SIDEBAR_COLLAPSED_KEY, String(!collapsed));
  }

  function collapseSidebar() {
    if (!collapsed) {
      writePref(SIDEBAR_COLLAPSED_KEY, 'true');
    }
  }

  function toggleGroup(id: NavGroupId) {
    const isOpen = Boolean(openGroups[id]);
    const next = isOpen ? { ...closedGroups } : { ...closedGroups, [id]: true };
    writePref(SIDEBAR_GROUPS_KEY, JSON.stringify(next));
  }

  function expandAndOpenGroup(id: NavGroupId) {
    const next = { ...closedGroups, [id]: true };
    writePref(SIDEBAR_COLLAPSED_KEY, 'false');
    writePref(SIDEBAR_GROUPS_KEY, JSON.stringify(next));
  }

  function closeAllGroups() {
    writePref(SIDEBAR_GROUPS_KEY, JSON.stringify(closedGroups));
  }

  function toggleTheme(origin?: { x: number; y: number }) {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (reduceMotion || typeof document.startViewTransition !== 'function') {
      writePref(THEME_KEY, nextTheme);
      return;
    }

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 0;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        writePref(THEME_KEY, nextTheme);
      });
      document.documentElement.classList.toggle('dark', nextTheme === 'dark');
    });

    void transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 480,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    });
  }

  const groups = getAccessibleGroups(account);
  const isHoverPeeking = collapsed && hoverExpanded;
  const financeGroup = navigationGroups.find((g) => g.id === 'financeiro')!;
  const canSeeFinance = canSeeGroup(financeGroup, account);

  const rawExpenses = useSyncExternalStore(
    subscribeExpenses,
    readExpensesRaw,
    () => DEFAULT_EXPENSES_JSON,
  );
  const expenses = useMemo(() => parseExpensesRaw(rawExpenses), [rawExpenses]);

  const rawLicensing = useSyncExternalStore(
    subscribeLicensing,
    readLicensingRaw,
    () => DEFAULT_LICENSING_STATE_JSON,
  );
  const licensing = useMemo(
    () => parseLicensingRaw(rawLicensing),
    [rawLicensing],
  );

  const financeNotifications = useMemo(() => {
    if (!canSeeFinance) return [];
    if (expenses.length === 0 && licensing.vehicles.length === 0) return [];
    return buildFinanceNotifications({
      expenses,
      licensing,
      todayIso: getTodayIso(),
    });
  }, [canSeeFinance, expenses, licensing]);

  const allNotifications = useMemo(
    () => [...financeNotifications, ...notifications],
    [financeNotifications, notifications],
  );

  const hasDemoNotifications =
    hasFictitiousExpensesDemo(expenses) ||
    licensing.vehicles.some((v) => v.id.startsWith(DEMO_VEHICLE_ID_PREFIX));

  function handleLoadDemoNotifications() {
    const currentYear = Number.parseInt(getTodayIso().slice(0, 4), 10);
    loadFictitiousExpensesDemo();
    loadFictitiousLicensingDemo(currentYear);
  }

  function handleClearDemoNotifications() {
    clearFictitiousExpensesDemo();
    clearFictitiousLicensingDemo();
  }

  return (
    <ShellContext.Provider value={{ account, setNotifications }}>
      <div className="glass-shell-bg relative flex min-h-dvh w-full text-foreground">
        <div className="relative z-10 flex min-w-0 flex-1">
          <AppSidebar
            groups={groups}
            collapsed={collapsed}
            hoverExpanded={hoverExpanded}
            openGroups={openGroups}
            mobileOpen={mobileOpen}
            onHoverExpandedChange={setHoverExpanded}
            onToggleGroup={toggleGroup}
            onExpandAndOpenGroup={expandAndOpenGroup}
            onCloseAllGroups={closeAllGroups}
            onCollapseSidebar={collapseSidebar}
            onCloseMobile={() => setMobileOpen(false)}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <AppHeader
              account={account}
              groups={groups}
              collapsed={collapsed}
              notifications={allNotifications}
              canSeeFinanceNotifications={canSeeFinance}
              hasDemoNotifications={hasDemoNotifications}
              onLoadDemoNotifications={handleLoadDemoNotifications}
              onClearDemoNotifications={handleClearDemoNotifications}
              theme={theme}
              onToggleCollapse={toggleCollapse}
              onOpenMobile={() => setMobileOpen(true)}
              onToggleTheme={toggleTheme}
            />

            <div className="relative flex flex-1 flex-col overflow-x-hidden bg-background">
              <div
                className={cn(
                  'flex w-full flex-1 flex-col transition-[width] duration-200 ease-out motion-reduce:transition-none',
                  isHoverPeeking &&
                    'pointer-events-none select-none lg:w-[calc(100%+12.5rem)]',
                )}
              >
                <main className="mx-auto flex w-full max-w-360 flex-1 flex-col gap-6 p-4 sm:p-7">
                  <div
                    key={pathname}
                    className="luma-page-enter flex flex-1 flex-col gap-6"
                  >
                    {children}
                  </div>
                </main>
              </div>

              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 z-10 hidden bg-foreground/5 backdrop-blur-[2px] transition-opacity duration-200 motion-reduce:transition-none lg:block',
                  isHoverPeeking ? 'opacity-100' : 'opacity-0',
                )}
              />
            </div>
          </div>
        </div>
      </div>
    </ShellContext.Provider>
  );
}
