import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

/**
 * Skeleton de transição entre rotas autenticadas no padrão Fluent 2.
 */
export default function AppRouteLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Carregando conteúdo"
      className="grid gap-5"
    >
      <div className="grid gap-2">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-24" />
          </div>
          <Skeleton className="h-9 w-64 max-w-full" />
        </div>

        <CardContent className="divide-y divide-border/70 px-0">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 px-5 py-4"
            >
              <div className="flex items-center gap-3.5">
                <Skeleton shape="circle" className="size-8 shrink-0" />
                <div className="grid gap-1.5">
                  <Skeleton className="h-3.5 w-40" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Skeleton shape="circle" className="h-5 w-16" />
                <Skeleton className="h-3.5 w-14" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
