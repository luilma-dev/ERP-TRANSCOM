'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  BellIcon,
  CaretDownIcon,
  CaretRightIcon,
  GearSixIcon,
  ListIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  SidebarSimpleIcon,
  SignOutIcon,
  SunIcon,
  UserCircleIcon,
} from '@phosphor-icons/react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { errorMessage, identityRequest, type Account } from '@/lib/identity';
import { findRouteMeta, type NavGroup } from '@/lib/navigation';
import { cn } from '@/lib/utils';

export type HeaderNotification = {
  id: string;
  title: string;
  detail: string;
  href: string;
};

export function AppHeader({
  account,
  groups,
  collapsed,
  notifications,
  theme,
  onToggleCollapse,
  onOpenMobile,
  onToggleTheme,
}: {
  account: Account;
  groups: NavGroup[];
  collapsed: boolean;
  notifications: HeaderNotification[];
  theme: 'light' | 'dark';
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  onToggleTheme: (origin?: { x: number; y: number }) => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const routeMeta = findRouteMeta(pathname);

  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
        setNotifOpen(false);
        setUserOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const searchableItems = groups.flatMap((group) =>
    group.items.map((item) => ({ ...item, groupLabel: group.label })),
  );
  const query = search.trim().toLowerCase();
  const filteredResults = query
    ? searchableItems
        .filter(
          (entry) =>
            entry.label.toLowerCase().includes(query) ||
            entry.groupLabel.toLowerCase().includes(query) ||
            entry.keywords?.some((kw) => kw.includes(query)),
        )
        .slice(0, 7)
    : [];

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError('');
    try {
      await identityRequest('logout', 'POST');
      router.replace('/entrar');
    } catch (err) {
      setLogoutError(errorMessage(err));
      setLoggingOut(false);
    }
  }

  const primaryRole = account.roles?.[0] ?? 'Acesso autenticado';

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6"
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Abrir menu lateral"
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:scale-95 lg:hidden"
        >
          <ListIcon size={19} weight="bold" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-label={
            collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'
          }
          title={
            collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'
          }
          className="hidden size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:scale-95 lg:grid"
        >
          <SidebarSimpleIcon size={18} weight="regular" aria-hidden="true" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex"
        >
          <Link
            href="/"
            className="truncate text-muted-foreground transition-colors hover:text-foreground"
          >
            TRANSCOM
          </Link>
          {routeMeta && (
            <>
              {routeMeta.group.label !== routeMeta.item.label && (
                <>
                  <CaretRightIcon
                    size={13}
                    aria-hidden="true"
                    className="shrink-0 text-muted-foreground/70"
                  />
                  <span className="truncate text-muted-foreground">
                    {routeMeta.group.label}
                  </span>
                </>
              )}
              <CaretRightIcon
                size={13}
                aria-hidden="true"
                className="shrink-0 text-muted-foreground/70"
              />
              <span className="truncate font-semibold text-foreground">
                {routeMeta.item.label}
              </span>
            </>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <div className="relative hidden md:block">
          <MagnifyingGlassIcon
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={search}
            onFocus={() => setSearchOpen(true)}
            onChange={(event) => {
              setSearch(event.currentTarget.value);
              setSearchOpen(true);
            }}
            placeholder="Pesquisar módulos ou rotinas..."
            aria-label="Pesquisa global"
            className="h-9 w-60 pr-3 pl-9 text-xs lg:w-72"
          />
          {searchOpen && query.length > 0 && (
            <div
              role="listbox"
              aria-label="Resultados da pesquisa"
              className="luma-popover-enter absolute top-11 right-0 z-40 w-80 origin-top-right rounded-3xl border border-border bg-popover p-2 text-popover-foreground shadow-lg"
            >
              {filteredResults.length === 0 ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  Nenhum módulo encontrado para “{search}”.
                </p>
              ) : (
                <ul className="grid gap-0.5">
                  {filteredResults.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => {
                          setSearch('');
                          setSearchOpen(false);
                        }}
                        className="flex items-center justify-between gap-2 rounded-2xl px-3 py-2 text-xs transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        <span className="grid gap-0.5">
                          <span className="font-semibold">{item.label}</span>
                          <span className="text-[11px] text-muted-foreground">
                            {item.groupLabel}
                          </span>
                        </span>
                        {!item.available && (
                          <Badge variant="secondary">Em breve</Badge>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            onToggleTheme({
              x: rect.left + rect.width / 2,
              y: rect.top + rect.height / 2,
            });
          }}
          aria-label={
            theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'
          }
          title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
          className="grid size-9 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
        >
          <span className="relative grid size-[18px] place-items-center">
            <SunIcon
              size={18}
              weight="regular"
              aria-hidden="true"
              className={cn(
                'absolute transition-all duration-300 ease-out motion-reduce:transition-none',
                theme === 'dark'
                  ? 'scale-100 rotate-0 opacity-100'
                  : 'scale-50 -rotate-90 opacity-0',
              )}
            />
            <MoonIcon
              size={18}
              weight="regular"
              aria-hidden="true"
              className={cn(
                'absolute transition-all duration-300 ease-out motion-reduce:transition-none',
                theme === 'dark'
                  ? 'scale-50 rotate-90 opacity-0'
                  : 'scale-100 rotate-0 opacity-100',
              )}
            />
          </span>
        </button>

        <div className="relative">
          <button
            type="button"
            aria-label="Central de notificações"
            aria-expanded={notifOpen}
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setUserOpen(false);
            }}
            className="relative grid size-9 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
          >
            <BellIcon size={18} weight="regular" aria-hidden="true" />
            {notifications.length > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-2 size-2 rounded-full bg-primary"
              />
            )}
          </button>

          {notifOpen && (
            <div className="luma-popover-enter absolute top-11 right-0 z-40 w-80 origin-top-right rounded-3xl border border-border bg-popover p-3 text-popover-foreground shadow-lg">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold">Notificações</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {notifications.length}
                </span>
              </div>
              {notifications.length === 0 ? (
                <p className="rounded-2xl bg-muted/60 px-3 py-3 text-xs text-muted-foreground">
                  Nenhuma notificação pendente no momento.
                </p>
              ) : (
                <ul className="grid gap-1">
                  {notifications.map((notif) => (
                    <li key={notif.id}>
                      <Link
                        href={notif.href}
                        onClick={() => setNotifOpen(false)}
                        className="grid gap-0.5 rounded-2xl px-3 py-2 text-xs transition-colors hover:bg-accent"
                      >
                        <span className="font-semibold text-foreground">
                          {notif.title}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {notif.detail}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            aria-expanded={userOpen}
            aria-label="Menu do usuário"
            onClick={() => {
              setUserOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-border bg-card pr-3 pl-2 text-left text-xs transition-[background-color,transform] duration-150 hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.98]"
          >
            <UserCircleIcon
              size={22}
              weight="duotone"
              aria-hidden="true"
              className="text-primary"
            />
            <span className="hidden max-w-36 truncate font-semibold text-foreground sm:inline">
              {account.name}
            </span>
            <CaretDownIcon
              size={12}
              weight="bold"
              aria-hidden="true"
              className={cn(
                'text-muted-foreground transition-transform duration-200',
                userOpen && 'rotate-180',
              )}
            />
          </button>

          {userOpen && (
            <div className="luma-popover-enter absolute top-11 right-0 z-40 w-64 origin-top-right rounded-3xl border border-border bg-popover p-2 text-popover-foreground shadow-lg">
              <div className="grid gap-1 border-b border-border px-3 py-2.5">
                <span className="truncate text-sm font-semibold text-foreground">
                  {account.name}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {account.login}
                </span>
                <Badge variant="secondary" className="mt-1">
                  {primaryRole}
                </Badge>
              </div>
              <div className="grid gap-0.5 pt-1.5">
                <Link
                  href="/configuracoes-conta"
                  onClick={() => setUserOpen(false)}
                  className="flex items-center gap-2.5 rounded-2xl px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <GearSixIcon size={16} aria-hidden="true" />
                  Configurações da conta
                </Link>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-2xl px-3 py-2 text-left text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                >
                  <SignOutIcon size={16} aria-hidden="true" />
                  {loggingOut ? 'Saindo...' : 'Sair do sistema'}
                </button>
              </div>
              {logoutError && (
                <p
                  role="alert"
                  className="px-3 py-1.5 text-[11px] font-medium text-destructive"
                >
                  {logoutError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
