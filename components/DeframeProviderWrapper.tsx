'use client';

import type { ComponentType, ReactNode } from 'react';
import { useMemo } from 'react';
import { DeframeProvider } from 'deframe-sdk';
import type { DeframeConfig } from 'deframe-sdk';
import type { SwapCrossChainProcessingViewProps } from '@deframe-sdk/components';
import {
  SwapFormViewSimple,
  SwapProcessingViewSimple,
  SwapSignatureWarningViewSimple,
  SwapTransactionFailedViewSimple,
  SwapSuccessViewSimple,
  SwapHistoryViewSimple,
  EarnDepositFormViewSimple,
  EarnWithdrawFormViewSimple,
  EarnDepositProcessingSimpleView,
  EarnDepositSuccessSimpleView,
  EarnDepositWarningSimpleView,
  EarnDepositFailedSimpleView,
  EarnWithdrawProcessingSimpleView,
  EarnWithdrawSuccessSimpleView,
  EarnWithdrawWarningSimpleView,
  EarnWithdrawFailedSimpleView,
  EarnFlowSkeletonSimple,
  ChooseNetworkAndAssetViewSimple,
} from '@deframe-sdk/components';
import useProcessBytecode from '../hooks/useProcessBytecode';
import { getDeframeWebSocketUrl } from '../lib/deframeConfig';
import { DeframeTxCompletionBridge } from './DeframeTxCompletionBridge';
import { EarnDesktopViewSimpleLight } from './EarnDesktopViewSimpleLight';

type GlobalCurrency = 'USD' | 'BRL';
type DeframeComponents = NonNullable<DeframeConfig['components']>;

export interface DeframeProviderWrapperProps {
  children: ReactNode;
  walletAddress?: string;
  userId?: string;
  globalCurrency?: GlobalCurrency;
  globalCurrencyExchangeRate?: number;
  debug?: boolean;
}

export function DeframeProviderWrapper({
  children,
  walletAddress,
  userId,
  globalCurrency,
  globalCurrencyExchangeRate,
  debug = true,
}: DeframeProviderWrapperProps) {
  const processBytecode = useProcessBytecode();
  const components = useMemo(() => ({
    SwapFormView: SwapFormViewSimple,
    SwapSuccessView: SwapSuccessViewSimple,
    SwapTransactionFailedView: SwapTransactionFailedViewSimple,
    SwapSignatureWarningView: SwapSignatureWarningViewSimple,
    SwapHistoryView: SwapHistoryViewSimple,
    SwapProcessingView: SwapProcessingViewSimple,
    SwapCrossChainProcessingView: SwapProcessingViewSimple as unknown as ComponentType<SwapCrossChainProcessingViewProps>,
    EarnDesktopViewSimple: EarnDesktopViewSimpleLight,
    ChooseNetworkAndAssetDepositEarnView: ChooseNetworkAndAssetViewSimple,
    ChooseNetworkAndAssetWithdrawEarnView: ChooseNetworkAndAssetViewSimple,
    EarnDepositFormView: EarnDepositFormViewSimple,
    EarnWithdrawFormView: EarnWithdrawFormViewSimple,
    EarnDepositProcessingView: EarnDepositProcessingSimpleView,
    EarnDepositSuccessView: EarnDepositSuccessSimpleView,
    EarnDepositWarningView: EarnDepositWarningSimpleView,
    EarnDepositFailedView: EarnDepositFailedSimpleView,
    EarnWithdrawProcessingView: EarnWithdrawProcessingSimpleView,
    EarnWithdrawSuccessView: EarnWithdrawSuccessSimpleView,
    EarnWithdrawWarningView: EarnWithdrawWarningSimpleView,
    EarnWithdrawFailedView: EarnWithdrawFailedSimpleView,
    DepositFlowSkeleton: EarnFlowSkeletonSimple,
    WithdrawFlowSkeleton: EarnFlowSkeletonSimple,
  }) as unknown as DeframeComponents, []);

  const config = useMemo<DeframeConfig>(() => ({
    DEFRAME_API_URL: process.env.NEXT_PUBLIC_DEFRAME_API_URL ?? 'https://api.deframe.io',
    DEFRAME_API_KEY: process.env.NEXT_PUBLIC_DEFRAME_API_KEY ?? '',
    DEFRAME_WEBSOCKET_URL: getDeframeWebSocketUrl(),
    walletAddress,
    userId,
    globalCurrency,
    globalCurrencyExchangeRate,
    debug,
    language: 'EN',
    theme: {
      mode: 'light' as const,
    },
    components,
  }), [
    components,
    debug,
    globalCurrency,
    globalCurrencyExchangeRate,
    userId,
    walletAddress,
  ]);

  return (
    <div className='[&_.deframe-widget]:[background:transparent!important]'>
      <DeframeProvider config={config} processBytecode={processBytecode}>
        <DeframeTxCompletionBridge />
        {children}
      </DeframeProvider>
    </div>
  );
}

export default DeframeProviderWrapper;
