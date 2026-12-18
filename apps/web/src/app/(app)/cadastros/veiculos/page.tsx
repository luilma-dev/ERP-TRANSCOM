import { Suspense } from 'react';
import { FleetScreen } from '@/components/catalogs/fleet-screen';

export default function FleetPage() {
  return (
    <Suspense>
      <FleetScreen />
    </Suspense>
  );
}
