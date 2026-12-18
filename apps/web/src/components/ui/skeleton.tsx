import type * as React from 'react';
import { cn } from '@/lib/utils';

type SkeletonShape = 'square' | 'rounded' | 'circle';
type SkeletonAnimation = 'wave' | 'pulse' | 'none';

const shapeClasses: Record<SkeletonShape, string> = {
  square: 'rounded-none',
  rounded: 'rounded-md',
  circle: 'rounded-full',
};

/**
 * Placeholder de carregamento no padrão Fluent 2 (`wave` suave claro/escuro),
 * com suporte a formas retangulares, arredondadas e circulares.
 */
export function Skeleton({
  className,
  shape = 'rounded',
  animation = 'wave',
  ...props
}: React.ComponentProps<'div'> & {
  shape?: SkeletonShape;
  animation?: SkeletonAnimation;
}) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={cn(
        shapeClasses[shape],
        animation === 'wave'
          ? 'fluent-skeleton'
          : animation === 'pulse'
            ? 'fluent-skeleton-static animate-pulse'
            : 'fluent-skeleton-static',
        className,
      )}
      {...props}
    />
  );
}
