'use client';

import { Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { SwapWidget } from 'deframe-sdk';

function SwapContent() {
  const searchParams = useSearchParams();

  const toTokenAddress = searchParams.get('toTokenAddress') ?? undefined;
  const toChainId = searchParams.get('toChainId') ? Number(searchParams.get('toChainId')) : undefined;
  const fromTokenAddress = searchParams.get('fromTokenAddress') ?? undefined;
  const fromChainId = searchParams.get('fromChainId') ? Number(searchParams.get('fromChainId')) : undefined;

  const widgetProps = useMemo(() => {
    const props: {
      autoHeight: boolean;
      toTokenAddress?: string;
      toChainId?: number;
      fromTokenAddress?: string;
      fromChainId?: number;
    } = { autoHeight: true };

    if (toTokenAddress) props.toTokenAddress = toTokenAddress;
    if (toChainId) props.toChainId = toChainId;
    if (fromTokenAddress) props.fromTokenAddress = fromTokenAddress;
    if (fromChainId) props.fromChainId = fromChainId;

    return props;
  }, [toTokenAddress, toChainId, fromTokenAddress, fromChainId]);

  const widgetKey = `${toTokenAddress}-${toChainId}-${fromTokenAddress}-${fromChainId}`;

  return (
    <div
      data-testid='swap-page'
      className='w-full min-h-screen flex items-start sm:items-center justify-center px-4 sm:px-6 pt-8 pb-12 sm:py-12'
    >
      <SwapWidget key={widgetKey} {...widgetProps} />
    </div>
  );
}

function SwapLoading() {
  return (
    <div className='w-full min-h-screen flex items-center justify-center'>
      <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-[#405eff]' />
    </div>
  );
}

export function SwapPage() {
  return (
    <Suspense fallback={<SwapLoading />}>
      <SwapContent />
    </Suspense>
  );
}

export default SwapPage;
