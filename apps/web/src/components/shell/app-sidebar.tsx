'use client';

import { useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowsDownUpIcon,
  CaretRightIcon,
  ChartBarIcon,
  GaugeIcon,
  ListBulletsIcon,
  LockKeyIcon,
  PiggyBankIcon,
  XIcon,
  type Icon,
} from '@phosphor-icons/react';
import type { NavGroup, NavGroupId } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const groupIcons: Record<NavGroupId, Icon> = {
  dashboard: GaugeIcon,
  cadastros: ListBulletsIcon,
  logistica: ArrowsDownUpIcon,
  financeiro: PiggyBankIcon,
  relatorios: ChartBarIcon,
  seguranca: LockKeyIcon,
};

export function AppSidebar({
  groups,
  collapsed,
  hoverExpanded,
  openGroups,
  mobileOpen,
  onHoverExpandedChange,
  onToggleGroup,
  onExpandAndOpenGroup,
  onCloseAllGroups,
  onCollapseSidebar,
  onCloseMobile,
}: {
  groups: NavGroup[];
  collapsed: boolean;
  hoverExpanded: boolean;
  openGroups: Record<string, boolean>;
  mobileOpen: boolean;
  onHoverExpandedChange: (expanded: boolean) => void;
  onToggleGroup: (id: NavGroupId) => void;
  onExpandAndOpenGroup: (id: NavGroupId) => void;
  onCloseAllGroups: () => void;
  onCollapseSidebar: () => void;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const suppressHoverRef = useRef(false);

  const isDesktopCollapsed = collapsed && !hoverExpanded;

  function handleNavigate(closeGroups = false) {
    suppressHoverRef.current = true;
    onHoverExpandedChange(false);
    if (closeGroups) {
      onCloseAllGroups();
    }
    onCollapseSidebar();
    onCloseMobile();
  }

  function renderContent(isCollapsed: boolean, isMobileDrawer: boolean) {
    return (
      <div className="flex h-full flex-col overflow-hidden bg-transparent text-sidebar-foreground">
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
          <Link
            href="/"
            onClick={() => handleNavigate(true)}
            title="TRANSCOM — Dashboard"
            className="inline-flex shrink-0 items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-ring"
          >
            <Image
              src="/transcom-logo.png"
              alt="TRANSCOM — Transportes & Comércio"
              width={975}
              height={754}
              priority
              className="h-9 w-auto"
            />
          </Link>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Fechar menu"
              className="grid size-9 cursor-pointer place-items-center rounded-full text-muted-foreground transition-[background-color,color,transform] duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:scale-95"
            >
              <XIcon size={18} weight="bold" aria-hidden="true" />
            </button>
          )}
        </div>

        <nav
          aria-label="Módulos do sistema"
          className="flex-1 overflow-x-hidden overflow-y-auto px-4 py-3.5"
        >
          <ul className="grid gap-1">
            {groups.map((group) => {
              const GroupIcon = groupIcons[group.id];
              const isOpen = Boolean(openGroups[group.id]) && !isCollapsed;
              const groupActive = group.items.some(
                (item) => item.href === pathname,
              );

              if (group.items.length === 1 && group.id === 'dashboard') {
                const onlyItem = group.items[0];
                const active = pathname === onlyItem.href;
                return (
                  <li key={group.id} className="grid gap-2">
                    <Link
                      href={onlyItem.href}
                      onClick={() => handleNavigate(true)}
                      title={isCollapsed ? onlyItem.label : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative flex h-9.5 items-center overflow-hidden rounded-xl text-sm transition-[width,background-color,color,transform] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-sidebar-ring active:scale-[0.98] motion-reduce:transition-none',
                        isCollapsed ? 'w-10' : 'w-full',
                        active
                          ? 'bg-primary/10 font-semibold text-primary'
                          : 'font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                      )}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1/2 left-0 h-4 w-0.75 -translate-y-1/2 rounded-full bg-primary"
                        />
                      )}
                      <span className="grid size-10 shrink-0 place-items-center">
                        <GroupIcon
                          size={18}
                          weight={active ? 'fill' : 'regular'}
                          aria-hidden="true"
                          className={cn(active && 'text-primary')}
                        />
                      </span>
                      <span
                        className={cn(
                          'truncate pr-3 whitespace-nowrap transition-opacity duration-150',
                          isCollapsed ? 'opacity-0' : 'opacity-100',
                        )}
                      >
                        {onlyItem.label}
                      </span>
                    </Link>
                    <div
                      aria-hidden="true"
                      className={cn(
                        'border-t border-sidebar-border transition-[width] duration-200',
                        isCollapsed ? 'w-10' : 'w-full',
                      )}
                    />
                  </li>
                );
              }

              return (
                <li key={group.id} className="grid gap-0.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    title={isCollapsed ? group.label : undefined}
                    aria-label={group.label}
                    onClick={() =>
                      isCollapsed
                        ? onExpandAndOpenGroup(group.id)
                        : onToggleGroup(group.id)
                    }
                    className={cn(
                      'group relative flex h-9.5 cursor-pointer items-center overflow-hidden rounded-xl text-sm transition-[width,background-color,color,transform] duration-200 ease-out focus-visible:outline-2 focus-visible:outline-sidebar-ring active:scale-[0.98] motion-reduce:transition-none',
                      isCollapsed ? 'w-10' : 'w-full',
                      groupActive
                        ? 'bg-primary/10 font-semibold text-primary'
                        : isOpen
                          ? 'font-medium text-foreground hover:bg-sidebar-accent'
                          : 'font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                    )}
                  >
                    {groupActive && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1/2 left-0 h-4 w-0.75 -translate-y-1/2 rounded-full bg-primary"
                      />
                    )}
                    <span className="grid size-10 shrink-0 place-items-center">
                      <GroupIcon
                        size={18}
                        weight={groupActive ? 'fill' : 'regular'}
                        aria-hidden="true"
                        className={cn(
                          'transition-colors',
                          groupActive
                            ? 'text-primary'
                            : 'text-muted-foreground group-hover:text-sidebar-foreground',
                        )}
                      />
                    </span>
                    <span
                      className={cn(
                        'truncate whitespace-nowrap transition-opacity duration-150',
                        isCollapsed ? 'opacity-0' : 'opacity-100',
                      )}
                    >
                      {group.label}
                    </span>
                    <CaretRightIcon
                      size={13}
                      weight="regular"
                      aria-hidden="true"
                      className={cn(
                        'mr-3 ml-auto shrink-0 text-muted-foreground/70 transition-[transform,opacity] duration-200',
                        isOpen && 'rotate-90 text-sidebar-foreground/80',
                        isCollapsed ? 'opacity-0' : 'opacity-100',
                      )}
                    />
                  </button>

                  <div
                    className={cn(
                      'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
                      isOpen
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'pointer-events-none grid-rows-[0fr] opacity-0',
                    )}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <ul className="grid gap-0.5 py-0.5">
                        {group.items.map((item) => {
                          const active = pathname === item.href;
                          return (
                            <li key={item.href}>
                              <Link
                                href={item.href}
                                tabIndex={isOpen ? undefined : -1}
                                onClick={() => handleNavigate(false)}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                  'relative flex min-h-8.5 items-center rounded-xl py-1.5 pr-3 pl-10 text-[13px] transition-[background-color,color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-sidebar-ring active:scale-[0.98]',
                                  active
                                    ? 'bg-primary/10 font-semibold text-primary'
                                    : item.available
                                      ? 'font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                                      : 'text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground',
                                )}
                              >
                                {active && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute top-1/2 left-0 h-3.5 w-0.75 -translate-y-1/2 rounded-full bg-primary"
                                  />
                                )}
                                <span className="truncate whitespace-nowrap">
                                  {item.label}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    );
  }

  return (
    <>
      <aside
        aria-label="Barra lateral de navegação"
        onMouseEnter={() => {
          if (collapsed && !suppressHoverRef.current) {
            onHoverExpandedChange(true);
          }
        }}
        onMouseLeave={() => {
          suppressHoverRef.current = false;
          onHoverExpandedChange(false);
        }}
        className={cn(
          'relative z-30 hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none lg:block',
          isDesktopCollapsed ? 'w-18' : 'w-68',
        )}
      >
        <div className="sticky top-0 h-dvh overflow-hidden bg-transparent">
          <div className="h-full w-68">
            {renderContent(isDesktopCollapsed, false)}
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Fechar navegação"
            onClick={onCloseMobile}
            className="luma-backdrop-enter fixed inset-0 bg-foreground/25 backdrop-blur-[1px]"
          />
          <aside className="luma-drawer-enter glass-surface relative z-10 h-dvh w-72 max-w-[85vw] rounded-r-2xl">
            {renderContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
