import { Suspense } from 'react';
import { LicensingScreen } from '@/components/finance/licensing-screen';

export default function LicensingPage() {
  return (
    <Suspense>
      <LicensingScreen />
    </Suspense>
  );
}
