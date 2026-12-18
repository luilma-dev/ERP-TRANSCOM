'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  ArrowLeftIcon,
  LockKeyIcon,
  UserCircleIcon,
} from '@phosphor-icons/react';
import { useAppShell } from '@/components/shell/app-shell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { apiRequest, errorMessage } from '@/lib/identity';
import { canSeeGroup, findRouteMeta } from '@/lib/navigation';

export function ModulePlaceholder() {
  const pathname = usePathname();
  const { account } = useAppShell();

  const meta = findRouteMeta(pathname);
  const groupId = meta?.group.id ?? 'dashboard';
  const isAccountPage = pathname === '/configuracoes-conta';
  const clientAllowed = meta
    ? isAccountPage || canSeeGroup(meta.group, account)
    : false;

  const [verified, setVerified] = useState<{
    group: string;
    error: string;
  } | null>(null);

  useEffect(() => {
    if (isAccountPage || !meta) return;
    let disposed = false;

    void apiRequest<{ allowed: boolean }>(
      '/api/v1/workspace/modules/' + groupId,
    )
      .then(() => {
        if (!disposed) setVerified({ group: groupId, error: '' });
      })
      .catch((err) => {
        if (!disposed) {
          setVerified({ group: groupId, error: errorMessage(err) });
        }
      });

    return () => {
      disposed = true;
    };
  }, [groupId, isAccountPage, meta]);

  const serverError = verified?.group === groupId ? verified.error : '';

  if (!meta) {
    return (
      <Card className="luma-panel-enter">
        <CardHeader>
          <CardTitle>Página não encontrada</CardTitle>
          <CardDescription>
            O endereço solicitado não faz parte da estrutura do sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/">
            <Button variant="outline">
              <ArrowLeftIcon weight="regular" size={15} aria-hidden="true" />
              Voltar à Visão geral
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!clientAllowed || serverError) {
    return (
      <Card className="luma-panel-enter">
        <CardHeader className="flex flex-row items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-destructive/10 text-destructive">
            <LockKeyIcon size={20} weight="duotone" aria-hidden="true" />
          </span>
          <div className="grid gap-1">
            <CardTitle>Acesso não autorizado</CardTitle>
            <CardDescription>
              {serverError ||
                'Seu perfil atual não possui permissão para acessar este módulo.'}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Link href="/">
            <Button variant="outline">
              <ArrowLeftIcon weight="regular" size={15} aria-hidden="true" />
              Voltar à Visão geral
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (isAccountPage) {
    return (
      <div className="grid gap-6">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Configurações da conta
          </h1>
          <p className="text-sm text-muted-foreground">
            Informações da sessão autenticada e permissões vinculadas ao perfil.
          </p>
        </div>

        <Card className="luma-panel-enter">
          <CardHeader className="flex flex-row items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
              <UserCircleIcon size={24} weight="duotone" aria-hidden="true" />
            </span>
            <div className="grid gap-0.5">
              <CardTitle>{account.name}</CardTitle>
              <CardDescription>{account.login}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                Perfil atribuído
              </span>
              <div className="flex flex-wrap gap-2">
                {(account.roles?.length
                  ? account.roles
                  : ['Acesso autenticado']
                ).map((role) => (
                  <Badge key={role} variant="secondary">
                    {role}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="grid gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <span>Permissões ativas</span>
                <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-muted px-1 text-[10px] leading-none font-semibold text-foreground tabular-nums">
                  {account.permissions.length}
                </span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {account.permissions.map((perm) => (
                  <Badge key={perm} variant="outline" className="font-mono">
                    {perm}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {meta.item.label}
        </h1>
      </div>
    </div>
  );
}
