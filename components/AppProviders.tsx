'use client';

import type { ComponentType, ReactNode } from 'react';
import { useMemo } from 'react';
import { PrivyProvider, usePrivy } from '@privy-io/react-auth';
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
import useConnectedWalletAddress from '../hooks/useConnectedWalletAddress';
import { getDeframeWebSocketUrl } from '../lib/deframeConfig';
import { DeframeTxCompletionBridge } from './DeframeTxCompletionBridge';
import { EarnDesktopViewSimpleLight } from './EarnDesktopViewSimpleLight';

type DeframeComponents = NonNullable<DeframeConfig['components']>;

// Inner component: lives inside PrivyProvider so hooks resolve correctly.
// Mounts DeframeProvider once at app level — the WebSocket stays alive
// across page navigations and widget route changes.
function DeframeInner({ children }: { children: ReactNode }) {
  const { ready } = usePrivy();
  const walletAddress = useConnectedWalletAddress();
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

  // Memoize config so DeframeProvider (and its WebSocket) only remounts
  // when walletAddress actually changes — not on every render of DeframeInner.
  const config = useMemo<DeframeConfig>(() => ({
    DEFRAME_API_URL: process.env.NEXT_PUBLIC_DEFRAME_API_URL ?? 'https://api.deframe.io',
    DEFRAME_API_KEY: process.env.NEXT_PUBLIC_DEFRAME_API_KEY ?? '',
    DEFRAME_WEBSOCKET_URL: getDeframeWebSocketUrl(),
    walletAddress,
    debug: true,
    language: 'EN',
    theme: { mode: 'light' as const },
    components,
  }), [components, walletAddress]);

  // Don't mount the SDK until Privy is ready — avoids the SDK reading stale
  // Redux-persisted walletAddress before the current session is confirmed,
  // which causes a WebSocket to be created and immediately torn down.
  if (!ready) return null;

  return (
    <DeframeProvider config={config} processBytecode={processBytecode}>
      <DeframeTxCompletionBridge />
      {children}
    </DeframeProvider>
  );
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <PrivyProvider
      appId={process.env.NEXT_PUBLIC_PRIVY_APP_ID ?? ''}
      config={{
        embeddedWallets: {
          ethereum: { createOnLogin: 'users-without-wallets' },
        },
      }}
    >
      <DeframeInner>{children}</DeframeInner>
    </PrivyProvider>
  );
}

export default AppProviders;
