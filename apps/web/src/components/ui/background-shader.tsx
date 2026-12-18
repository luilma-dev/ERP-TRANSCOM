'use client';

import { useSyncExternalStore } from 'react';
import { MeshGradient } from '@paper-design/shaders-react';
import { cn } from '@/lib/utils';

const DEFAULT_COLORS = [
  'hsl(216, 35%, 95%)',
  'hsl(217, 75%, 88%)',
  'hsl(221, 80%, 84%)',
  'hsl(215, 30%, 96%)',
];

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function readReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Fundo animado com MeshGradient em WebGL, adaptado ao tamanho do contêiner pai
 * e com fallback estático e respeito a prefers-reduced-motion.
 */
export function BackgroundShader({
  className,
  speed = 0.5,
  distortion = 0.7,
  swirl = 0.1,
  colors = DEFAULT_COLORS,
  soft = false,
}: {
  className?: string;
  speed?: number;
  distortion?: number;
  swirl?: number;
  colors?: string[];
  soft?: boolean;
}) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    readReducedMotion,
    () => false,
  );

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden',
        className,
      )}
      style={{
        background:
          'linear-gradient(135deg, hsl(0 0% 100%) 0%, hsl(214 65% 96%) 55%, hsl(220 75% 94%) 100%)',
      }}
    >
      <div
        className={cn(
          soft ? 'h-1/2 w-1/2 origin-top-left scale-200' : 'h-full w-full',
        )}
      >
        <MeshGradient
          style={{ width: '100%', height: '100%' }}
          distortion={distortion}
          swirl={swirl}
          offsetX={0}
          offsetY={0}
          scale={1}
          rotation={0}
          speed={reducedMotion ? 0 : speed}
          colors={colors}
        />
      </div>
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 35% 50%, color-mix(in oklab, var(--background) 18%, transparent) 30%, color-mix(in oklab, var(--background) 85%, transparent) 100%)',
        }}
      />
    </div>
  );
}

export default BackgroundShader;
