'use client';

import { SquaresFourIcon } from '@phosphor-icons/react';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function OverviewWorkspace() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Visão geral do sistema em preparação.
        </p>
      </div>

      <Card className="border-dashed bg-muted/20 shadow-none">
        <CardHeader className="flex flex-row items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-muted text-muted-foreground">
            <SquaresFourIcon size={20} weight="duotone" aria-hidden="true" />
          </span>
          <div className="grid gap-1">
            <CardTitle>Nenhum conteúdo exibido nesta etapa</CardTitle>
            <CardDescription>
              Os indicadores e resumos do dashboard serão adicionados conforme
              os módulos forem implementados.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </div>
  );
}
