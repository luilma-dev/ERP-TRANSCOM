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
import type { HeaderNotification } from '@/lib/notifications';
import { cn } from '@/lib/utils';

export function AppHeader({
  account,
  groups,
  collapsed,
  notifications,
  canSeeFinanceNotifications = false,
  hasDemoNotifications = false,
  onLoadDemoNotifications,
  onClearDemoNotifications,
  theme,
  onToggleCollapse,
  onOpenMobile,
  onToggleTheme,
}: {
  account: Account;
  groups: NavGroup[];
  collapsed: boolean;
  notifications: HeaderNotification[];
  canSeeFinanceNotifications?: boolean;
  hasDemoNotifications?: boolean;
  onLoadDemoNotifications?: () => void;
  onClearDemoNotifications?: () => void;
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
      className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-background px-4 sm:px-6"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Abrir menu lateral"
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-4xl border border-border bg-input/30 text-foreground transition-[background-color,color,transform] duration-150 hover:bg-input/50 focus-visible:outline-2 focus-visible:outline-ring active:scale-95 lg:hidden"
        >
          <ListIcon size={18} weight="bold" aria-hidden="true" />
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
          className="hidden size-9 shrink-0 cursor-pointer place-items-center rounded-4xl border border-border bg-input/30 text-foreground transition-[background-color,color,transform] duration-150 hover:bg-input/50 focus-visible:outline-2 focus-visible:outline-ring active:scale-95 lg:grid"
        >
          <SidebarSimpleIcon size={17} weight="regular" aria-hidden="true" />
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
                    weight="regular"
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
                weight="regular"
                size={13}
                aria-hidden="true"
                className="shrink-0 text-muted-foreground/70"
              />
              <span className="font-heading truncate font-semibold text-foreground">
                {routeMeta.item.label}
              </span>
            </>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        <div className="relative hidden md:block">
          <MagnifyingGlassIcon
            weight="regular"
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
            placeholder="Pesquisar módulos"
            aria-label="Pesquisa global"
            className="glass-search-input h-9 w-60 pr-3 pl-9 text-xs lg:w-72"
          />
          {searchOpen && query.length > 0 && (
            <div
              role="listbox"
              aria-label="Resultados da pesquisa"
              className="luma-popover-enter luma-popover-shadow absolute top-11 right-0 z-40 w-80 origin-top-right overflow-hidden rounded-2xl border border-border bg-popover p-2 text-popover-foreground"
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
          className="grid size-9 cursor-pointer place-items-center rounded-4xl border border-border bg-input/30 text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-input/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
        >
          <span className="relative grid size-4.5 place-items-center">
            <SunIcon
              size={18}
              weight="regular"
              aria-hidden="true"
              className={cn(
                'absolute transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none',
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
                'absolute transition-[transform,opacity] duration-300 ease-out motion-reduce:transition-none',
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
            className="relative grid size-9 cursor-pointer place-items-center rounded-4xl border border-border bg-input/30 text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-input/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring active:scale-95"
          >
            <BellIcon size={18} weight="regular" aria-hidden="true" />
            {notifications.length > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  'luma-check-pop absolute top-2 right-2 size-2 rounded-full',
                  notifications.some((n) => n.tone === 'danger')
                    ? 'bg-destructive'
                    : 'bg-primary',
                )}
              />
            )}
          </button>

          {notifOpen && (
            <div className="luma-popover-enter luma-popover-shadow absolute top-11 right-0 z-40 w-88 max-w-[calc(100vw-2rem)] origin-top-right overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground">
              <div className="flex items-center justify-between border-b border-border/70 px-4 py-3">
                <span className="text-xs font-semibold text-foreground">
                  Notificações
                </span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                  {notifications.length}
                </span>
              </div>
              {notifications.length === 0 ? (
                <div className="grid gap-2.5 px-4 py-4 text-xs text-muted-foreground">
                  <p>Nenhuma notificação pendente no momento.</p>
                  {canSeeFinanceNotifications && onLoadDemoNotifications && (
                    <button
                      type="button"
                      onClick={onLoadDemoNotifications}
                      className="inline-flex h-8 w-full cursor-pointer items-center justify-center rounded-lg border border-border/80 bg-card px-3 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted"
                    >
                      Carregar exemplo fictício
                    </button>
                  )}
                </div>
              ) : (
                <ul className="fluent-no-scrollbar max-h-80 divide-y divide-border/60 overflow-y-auto overscroll-contain">
                  {notifications.map((notif, index) => {
                    const pillClass =
                      notif.tone === 'danger'
                        ? 'status-pill-danger'
                        : notif.tone === 'open'
                          ? 'status-pill-open'
                          : 'status-pill-info';

                    return (
                      <li
                        key={notif.id}
                        style={{
                          animationDelay: `${Math.min(index, 6) * 24}ms`,
                        }}
                        className="luma-fade-enter"
                      >
                        <Link
                          href={notif.href}
                          onClick={() => setNotifOpen(false)}
                          className="grid gap-1 px-4 py-3 text-xs transition-colors hover:bg-muted/35"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="leading-snug font-semibold text-foreground">
                              {notif.title}
                            </span>
                            <span
                              className={cn(
                                'inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[10px] font-medium whitespace-nowrap',
                                pillClass,
                              )}
                            >
                              {notif.badgeLabel}
                            </span>
                          </div>
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            {notif.detail}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
              {canSeeFinanceNotifications &&
                (notifications.length > 0 || hasDemoNotifications) && (
                  <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/30 px-4 py-2.5 text-[11px] text-muted-foreground">
                    <span className="leading-snug">
                      Contas até 7 dias e IPVA na janela
                    </span>
                    {hasDemoNotifications
                      ? onClearDemoNotifications && (
                          <button
                            type="button"
                            onClick={onClearDemoNotifications}
                            className="inline-flex h-7 shrink-0 cursor-pointer items-center rounded-lg border border-border/80 bg-card px-2.5 text-xs font-medium text-foreground transition-colors duration-150 hover:bg-muted"
                          >
                            Limpar exemplo
                          </button>
                        )
                      : onLoadDemoNotifications && (
                          <button
                            type="button"
                            onClick={onLoadDemoNotifications}
                            className="inline-flex h-7 shrink-0 cursor-pointer items-center rounded-full bg-primary/10 px-2.5 font-medium text-primary transition-[background-color,transform] duration-150 hover:bg-primary/15 active:scale-[0.97]"
                          >
                            Testar exemplo
                          </button>
                        )}
                  </div>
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
            className="flex h-9 cursor-pointer items-center gap-2 rounded-4xl border border-border bg-input/30 pr-2.5 pl-2 text-left text-xs transition-[background-color,transform] duration-150 hover:bg-input/50 focus-visible:outline-2 focus-visible:outline-ring active:scale-[0.98]"
          >
            <UserCircleIcon
              size={22}
              weight="regular"
              aria-hidden="true"
              className="text-muted-foreground"
            />
            <span className="hidden max-w-36 truncate font-semibold text-foreground sm:inline">
              {account.name}
            </span>
            <span
              aria-hidden="true"
              className="hidden w-px self-stretch bg-border sm:inline-block"
            />
            <CaretDownIcon
              size={12}
              weight="regular"
              aria-hidden="true"
              className={cn(
                'text-muted-foreground transition-transform duration-200',
                userOpen && 'rotate-180',
              )}
            />
          </button>

          {userOpen && (
            <div className="luma-popover-enter luma-popover-shadow absolute top-11 right-0 z-40 w-64 origin-top-right overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground">
              <div className="grid gap-1 border-b border-border px-3.5 py-3">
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
              <div className="grid">
                <Link
                  href="/configuracoes-conta"
                  onClick={() => setUserOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted/70"
                >
                  <GearSixIcon weight="regular" size={16} aria-hidden="true" />
                  Configurações da conta
                </Link>
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                >
                  <SignOutIcon weight="regular" size={16} aria-hidden="true" />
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
