import { Suspense } from 'react';
import { ModulePlaceholder } from '@/components/shell/module-placeholder';

export default function ModuleRoutePage() {
  return (
    <Suspense>
      <ModulePlaceholder />
    </Suspense>
  );
}
