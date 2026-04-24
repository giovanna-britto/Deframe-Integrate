'use client';

import { useState } from 'react';
import { EarnWidget } from 'deframe-sdk';

export function EarnPage() {
  const [routeName, setRouteName] = useState('overview');
  const isOverview = routeName === 'overview';

  return (
    <div className='w-full mx-auto px-4 sm:px-6 lg:px-12 py-6 sm:py-8 lg:py-12'>
      <div
        className={`w-full mx-auto transition-all duration-300 ${
          isOverview
            ? 'max-w-350'
            : 'max-w-180 flex items-start sm:items-center justify-center min-h-[calc(100dvh-140px)] sm:min-h-[calc(100vh-200px)]'
        }`}
      >
        <EarnWidget autoHeight onRouteChange={setRouteName} />
      </div>
    </div>
  );
}

export default EarnPage;
