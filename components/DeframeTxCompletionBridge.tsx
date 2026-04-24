'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useDeframe } from 'deframe-sdk';

type PollableTxStatus = 'TX_SUBMITTED' | 'CONFIRMED';
type ActionStatus = 'SUCCESS' | 'FAILED' | 'REFUNDED' | 'PENDING' | string;

interface DeframeTxEntity {
  status?: string;
}

interface InvestmentFormState {
  actionId?: string;
  isCrossChain?: boolean;
}

interface SwapFormState extends InvestmentFormState {
  toChainId?: string;
  toToken?: {
    chainId?: number;
  };
}

interface DeframeUiState {
  currentDepositTxId?: string | null;
  currentWithdrawTxId?: string | null;
  currentSwapTxId?: string | null;
  depositForm: InvestmentFormState;
  withdrawForm: InvestmentFormState;
  swapForm: SwapFormState;
}

interface DeframeStoreState {
  tx: {
    entities: Record<string, DeframeTxEntity | undefined>;
  };
  ui: DeframeUiState;
}

interface TxCompletionTarget {
  actionId: string;
  clientTxId: string;
  destinationChainId?: number;
  flow: 'deposit' | 'withdraw' | 'swap';
  isCrossChain?: boolean;
  txStatus: PollableTxStatus;
}

interface DeframeActionResponse {
  status?: ActionStatus;
  steps?: Array<{
    failureReason?: string;
    txHash?: string;
  }>;
}

const POLLABLE_TX_STATUSES = new Set<PollableTxStatus>(['TX_SUBMITTED', 'CONFIRMED']);
const POLL_INTERVAL_MS = 3_000;

function isPollableTxStatus(status?: string): status is PollableTxStatus {
  return typeof status === 'string' && POLLABLE_TX_STATUSES.has(status as PollableTxStatus);
}

function getFailureReason(action: DeframeActionResponse) {
  return action.steps?.find((step) => (
    typeof step.failureReason === 'string' && step.failureReason.length > 0
  ))?.failureReason;
}

function getDestinationTxHash(action: DeframeActionResponse) {
  if (!action.steps?.length) return undefined;

  for (let index = action.steps.length - 1; index >= 0; index -= 1) {
    const txHash = action.steps[index]?.txHash;
    if (typeof txHash === 'string' && txHash.length > 0) {
      return txHash;
    }
  }

  return undefined;
}

export function DeframeTxCompletionBridge() {
  const dispatch = useDispatch();
  const { config } = useDeframe();
  const inFlightRef = useRef<Set<string>>(new Set());
  const resolvedRef = useRef<Map<string, ActionStatus>>(new Map());
  const txEntities = useSelector((state: DeframeStoreState) => state.tx.entities);
  const currentDepositTxId = useSelector((state: DeframeStoreState) => state.ui.currentDepositTxId);
  const currentWithdrawTxId = useSelector((state: DeframeStoreState) => state.ui.currentWithdrawTxId);
  const currentSwapTxId = useSelector((state: DeframeStoreState) => state.ui.currentSwapTxId);
  const depositForm = useSelector((state: DeframeStoreState) => state.ui.depositForm);
  const withdrawForm = useSelector((state: DeframeStoreState) => state.ui.withdrawForm);
  const swapForm = useSelector((state: DeframeStoreState) => state.ui.swapForm);

  const targets = useMemo(() => {
    const nextTargets: TxCompletionTarget[] = [];

    if (
      currentDepositTxId
      && depositForm.actionId
      && isPollableTxStatus(txEntities[currentDepositTxId]?.status)
    ) {
      nextTargets.push({
        actionId: depositForm.actionId,
        clientTxId: currentDepositTxId,
        flow: 'deposit',
        isCrossChain: depositForm.isCrossChain,
        txStatus: txEntities[currentDepositTxId]?.status as PollableTxStatus,
      });
    }

    if (
      currentWithdrawTxId
      && withdrawForm.actionId
      && isPollableTxStatus(txEntities[currentWithdrawTxId]?.status)
    ) {
      nextTargets.push({
        actionId: withdrawForm.actionId,
        clientTxId: currentWithdrawTxId,
        flow: 'withdraw',
        isCrossChain: withdrawForm.isCrossChain,
        txStatus: txEntities[currentWithdrawTxId]?.status as PollableTxStatus,
      });
    }

    if (
      currentSwapTxId
      && swapForm.actionId
      && isPollableTxStatus(txEntities[currentSwapTxId]?.status)
    ) {
      nextTargets.push({
        actionId: swapForm.actionId,
        clientTxId: currentSwapTxId,
        destinationChainId: swapForm.toToken?.chainId
          ?? (swapForm.toChainId ? Number(swapForm.toChainId) : undefined),
        flow: 'swap',
        isCrossChain: swapForm.isCrossChain,
        txStatus: txEntities[currentSwapTxId]?.status as PollableTxStatus,
      });
    }

    return nextTargets;
  }, [
    currentDepositTxId,
    currentSwapTxId,
    currentWithdrawTxId,
    depositForm.actionId,
    depositForm.isCrossChain,
    swapForm.actionId,
    swapForm.isCrossChain,
    swapForm.toChainId,
    swapForm.toToken?.chainId,
    txEntities,
    withdrawForm.actionId,
    withdrawForm.isCrossChain,
  ]);

  const apiUrl = config.DEFRAME_API_URL?.replace(/\/$/, '') ?? '';
  const apiKey = config.DEFRAME_API_KEY ?? '';

  const activeTargetKeys = useMemo(
    () => new Set(targets.map((target) => `${target.flow}:${target.clientTxId}:${target.actionId}`)),
    [targets],
  );

  useEffect(() => {
    for (const key of resolvedRef.current.keys()) {
      if (!activeTargetKeys.has(key)) {
        resolvedRef.current.delete(key);
      }
    }
  }, [activeTargetKeys]);

  useEffect(() => {
    if (!apiUrl || !apiKey || targets.length === 0) {
      return;
    }

    console.info('[DeframeTxCompletionBridge] Watching tx targets via Action API', {
      targets: targets.map((target) => ({
        actionId: target.actionId,
        clientTxId: target.clientTxId,
        flow: target.flow,
        isCrossChain: target.isCrossChain,
        txStatus: target.txStatus,
      })),
    });

    let cancelled = false;

    const pollTarget = async (target: TxCompletionTarget) => {
      const targetKey = `${target.flow}:${target.clientTxId}:${target.actionId}`;

      if (inFlightRef.current.has(targetKey)) {
        return;
      }

      const resolvedStatus = resolvedRef.current.get(targetKey);
      if (resolvedStatus === 'SUCCESS' || resolvedStatus === 'FAILED' || resolvedStatus === 'REFUNDED') {
        return;
      }

      inFlightRef.current.add(targetKey);

      try {
        const response = await fetch(`${apiUrl}/actions/${target.actionId}`, {
          headers: {
            'x-api-key': apiKey,
          },
        });

        if (!response.ok) {
          console.warn('[DeframeTxCompletionBridge] Action polling failed', {
            actionId: target.actionId,
            flow: target.flow,
            httpStatus: response.status,
          });
          return;
        }

        const action = await response.json() as DeframeActionResponse;
        const actionStatus = action.status;

        if (!actionStatus || cancelled) {
          return;
        }

        console.info('[DeframeTxCompletionBridge] Polled action status', {
          actionId: target.actionId,
          clientTxId: target.clientTxId,
          flow: target.flow,
          status: actionStatus,
          txStatus: target.txStatus,
        });

        if (actionStatus === 'SUCCESS') {
          resolvedRef.current.set(targetKey, actionStatus);
          console.info('[DeframeTxCompletionBridge] Finalizing transaction from action status', {
            actionId: target.actionId,
            clientTxId: target.clientTxId,
            flow: target.flow,
            isCrossChain: target.isCrossChain,
            txStatus: target.txStatus,
          });

          dispatch({ type: 'tx/txConfirmed', payload: { clientTxId: target.clientTxId } });
          dispatch({ type: 'tx/txFinalized', payload: { clientTxId: target.clientTxId } });

          if (target.flow === 'swap' && target.isCrossChain) {
            dispatch({
              type: 'ui/setSwapForm',
              payload: {
                crossChainDestinationConfirmed: true,
                crossChainDestinationChainId: target.destinationChainId,
                crossChainDestinationTxHash: getDestinationTxHash(action),
              },
            });
          }

          return;
        }

        if (actionStatus === 'FAILED' || actionStatus === 'REFUNDED') {
          resolvedRef.current.set(targetKey, actionStatus);
          const reason = getFailureReason(action) ?? `Action ${target.actionId} returned status ${actionStatus}.`;

          console.warn('[DeframeTxCompletionBridge] Marking transaction as failed from action status', {
            actionId: target.actionId,
            clientTxId: target.clientTxId,
            flow: target.flow,
            reason,
            status: actionStatus,
          });

          dispatch({
            type: 'tx/txDropped',
            payload: {
              clientTxId: target.clientTxId,
              reason,
              code: actionStatus,
            },
          });
        }
      } catch (error) {
        console.warn('[DeframeTxCompletionBridge] Action polling threw, retrying', {
          actionId: target.actionId,
          error: error instanceof Error ? error.message : String(error),
          flow: target.flow,
        });
      } finally {
        inFlightRef.current.delete(targetKey);
      }
    };

    const runPoll = () => {
      void Promise.all(targets.map((target) => pollTarget(target)));
    };

    runPoll();
    const intervalId = window.setInterval(runPoll, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [apiKey, apiUrl, dispatch, targets]);

  return null;
}

export default DeframeTxCompletionBridge;
