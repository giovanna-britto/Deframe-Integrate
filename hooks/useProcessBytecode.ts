'use client';

import { useCallback, useRef } from 'react';
import type { UpdateTxStatus } from 'deframe-sdk';
import { useWallets } from '@privy-io/react-auth';
import { getPreferredPrivyWallet } from '../lib/privyWallet';
import { getPublicRpcUrl, publicRpcCall } from '../lib/publicRpc';

interface BytecodeTransaction {
  chainId?: number | string;
  to: string;
  value: string;
  data: string;
  gasLimit?: string;
}

interface ProcessBytecodePayload {
  clientTxId: string;
  bytecodes: BytecodeTransaction[];
  simulateError?: boolean;
}

interface ProcessBytecodeContext {
  updateTxStatus: UpdateTxStatus;
}

interface Eip1193Provider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}

interface TransactionReceipt {
  blockHash?: string | null;
  blockNumber?: string | null;
  status?: string | number | bigint | null;
  transactionHash?: string;
}

interface TransactionByHash {
  blockHash?: string | null;
  blockNumber?: string | null;
  hash?: string;
}

interface OnchainConfirmation {
  source: 'receipt' | 'transaction';
  txHash: string;
  reverted: boolean;
}

function normalizeChainId(chainId?: number | string): number | undefined {
  if (typeof chainId === 'number' && Number.isFinite(chainId)) return chainId;
  if (typeof chainId === 'string' && chainId.length > 0) return Number(chainId);
  return undefined;
}

function toHexValue(value: string): `0x${string}` {
  return `0x${BigInt(value).toString(16)}`;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hasIncludedBlock(blockHash?: string | null, blockNumber?: string | null) {
  return Boolean(
    (typeof blockHash === 'string' && blockHash.length > 0)
    || (typeof blockNumber === 'string' && blockNumber.length > 0 && blockNumber !== '0x0'),
  );
}

function isFailedReceiptStatus(status: TransactionReceipt['status']) {
  return status === 0
    || (typeof status === 'bigint' && status === BigInt(0))
    || status === '0'
    || status === '0x0'
    || status === '0x00';
}

async function fetchReceipt(
  chainId: number | undefined,
  provider: Eip1193Provider,
  txHash: string,
): Promise<{ receipt: TransactionReceipt | null; client: 'public-rpc' | 'provider' }> {
  if (chainId && getPublicRpcUrl(chainId)) {
    try {
      const receipt = await publicRpcCall<TransactionReceipt | null>(
        chainId,
        'eth_getTransactionReceipt',
        [txHash],
      );
      return { receipt, client: 'public-rpc' };
    } catch (error) {
      console.warn('[useProcessBytecode] Public RPC receipt call failed, falling back to wallet provider', {
        chainId,
        error: getErrorMessage(error),
        txHash,
      });
    }
  }

  const receipt = await provider.request({
    method: 'eth_getTransactionReceipt',
    params: [txHash],
  }) as TransactionReceipt | null;

  return { receipt, client: 'provider' };
}

async function fetchTransaction(
  chainId: number | undefined,
  provider: Eip1193Provider,
  txHash: string,
): Promise<{ transaction: TransactionByHash | null; client: 'public-rpc' | 'provider' }> {
  if (chainId && getPublicRpcUrl(chainId)) {
    try {
      const transaction = await publicRpcCall<TransactionByHash | null>(
        chainId,
        'eth_getTransactionByHash',
        [txHash],
      );
      return { transaction, client: 'public-rpc' };
    } catch (error) {
      console.warn('[useProcessBytecode] Public RPC transaction call failed, falling back to wallet provider', {
        chainId,
        error: getErrorMessage(error),
        txHash,
      });
    }
  }

  const transaction = await provider.request({
    method: 'eth_getTransactionByHash',
    params: [txHash],
  }) as TransactionByHash | null;

  return { transaction, client: 'provider' };
}

async function waitForOnchainConfirmation(
  provider: Eip1193Provider,
  txHash: string,
  chainId?: number,
  timeoutMs = 300_000,
): Promise<OnchainConfirmation> {
  const startedAt = Date.now();
  let pollCount = 0;
  let lastPollingError: unknown;

  for (;;) {
    pollCount += 1;

    try {
      const { receipt, client } = await fetchReceipt(chainId, provider, txHash);

      if (receipt) {
        console.info('[useProcessBytecode] Receipt found', {
          client,
          pollCount,
          status: receipt.status,
          txHash: receipt.transactionHash ?? txHash,
        });

        return {
          source: 'receipt',
          txHash: receipt.transactionHash ?? txHash,
          reverted: isFailedReceiptStatus(receipt.status),
        };
      }
    } catch (error) {
      lastPollingError = error;
      console.warn('[useProcessBytecode] Receipt polling failed, retrying', {
        error: getErrorMessage(error),
        pollCount,
        txHash,
      });
    }

    try {
      const { transaction, client } = await fetchTransaction(chainId, provider, txHash);

      if (transaction && hasIncludedBlock(transaction.blockHash, transaction.blockNumber)) {
        console.info('[useProcessBytecode] Transaction mined before receipt became available', {
          blockHash: transaction.blockHash,
          blockNumber: transaction.blockNumber,
          client,
          pollCount,
          txHash: transaction.hash ?? txHash,
        });

        return {
          source: 'transaction',
          txHash: transaction.hash ?? txHash,
          reverted: false,
        };
      }
    } catch (error) {
      lastPollingError = error;
      console.warn('[useProcessBytecode] Transaction polling failed, retrying', {
        error: getErrorMessage(error),
        pollCount,
        txHash,
      });
    }

    if (Date.now() - startedAt >= timeoutMs) {
      if (lastPollingError) {
        throw new Error(
          `Timed out waiting for onchain confirmation for ${txHash}: ${getErrorMessage(lastPollingError)}`,
        );
      }

      throw new Error(`Timed out waiting for onchain confirmation for ${txHash}`);
    }

    await sleep(1_500);
  }
}

function getErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const candidate = (error as { code?: string | number }).code;
  return candidate == null ? undefined : String(candidate);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const candidate = (error as { message?: unknown }).message;
    if (typeof candidate === 'string' && candidate.length > 0) return candidate;
  }
  return 'Transaction failed';
}

function isUserRejected(error: unknown): boolean {
  const code = getErrorCode(error);
  const message = getErrorMessage(error).toLowerCase();
  return code === '4001' || code === 'ACTION_REJECTED' || message.includes('user rejected');
}

export function useProcessBytecode() {
  const { wallets } = useWallets();

  // Keep wallets in a ref so the callback reads the latest value without
  // needing to be recreated. This gives DeframeProvider a stable
  // processBytecode reference, preventing WebSocket teardown on every render.
  const walletsRef = useRef(wallets);
  walletsRef.current = wallets;

  const processBytecode = useCallback(async function (
    payload: ProcessBytecodePayload,
    ctx: ProcessBytecodeContext,
  ) {
    const { clientTxId, bytecodes, simulateError } = payload;
    const { updateTxStatus } = ctx;

    // 1. Acknowledge immediately
    updateTxStatus({ type: 'HOST_ACK', clientTxId });

    if (simulateError) {
      updateTxStatus({
        type: 'SIGNATURE_ERROR',
        clientTxId,
        code: 'SIMULATED_ERROR',
        message: 'Simulated error requested by the host scaffold.',
      });
      return;
    }

    const currentWallets = walletsRef.current;
    const wallet = getPreferredPrivyWallet(currentWallets);
    let lastSubmittedTxHash: string | undefined;

    if (!wallet) {
      updateTxStatus({
        type: 'SIGNATURE_ERROR',
        clientTxId,
        code: 'WALLET_DISCONNECTED',
        message: 'No Privy wallet is connected.',
      });
      return;
    }

    try {
      const firstChainId = normalizeChainId(bytecodes[0]?.chainId);

      for (const tx of bytecodes) {
        const txChainId = normalizeChainId(tx.chainId) ?? firstChainId;

        if (txChainId) {
          await wallet.switchChain(txChainId);
        }

        const provider = await wallet.getEthereumProvider();

        // 2. Notify before the wallet prompt opens
        updateTxStatus({ type: 'SIGNATURE_PROMPTED', clientTxId });

        const txHash = await provider.request({
          method: 'eth_sendTransaction',
          params: [{
            from: wallet.address,
            to: tx.to,
            data: tx.data,
            value: toHexValue(tx.value),
            ...(tx.gasLimit ? { gas: toHexValue(tx.gasLimit) } : {}),
          }],
        }) as string;

        // 3. Submitted — emit the lifecycle immediately, then
        // confirm locally so the flow completes even if realtime updates fail.
        lastSubmittedTxHash = txHash;
        console.info('[useProcessBytecode] Transaction submitted', { clientTxId, txChainId, txHash });
        updateTxStatus({ type: 'TX_SUBMITTED', clientTxId, chainId: txChainId, txHash });

        const confirmation = await waitForOnchainConfirmation(
          provider as Eip1193Provider,
          txHash,
          txChainId,
        );

        if (confirmation.reverted) {
          updateTxStatus({
            type: 'TX_REVERTED',
            clientTxId,
            reason: `Transaction ${confirmation.txHash} reverted onchain.`,
          });
          return;
        }

        console.info('[useProcessBytecode] Transaction confirmed', {
          clientTxId,
          source: confirmation.source,
          txHash: confirmation.txHash,
        });
        updateTxStatus({
          type: 'TX_CONFIRMED',
          clientTxId,
          txHash: confirmation.txHash,
        });
      }

      console.info('[useProcessBytecode] Transaction finalized', {
        clientTxId,
        txHash: lastSubmittedTxHash,
      });
      updateTxStatus({ type: 'TX_FINALIZED', clientTxId, txHash: lastSubmittedTxHash });
    } catch (error) {
      if (isUserRejected(error)) {
        updateTxStatus({ type: 'SIGNATURE_DECLINED', clientTxId });
        return;
      }

      const errorCode = getErrorCode(error);
      const errorMessage = getErrorMessage(error);
      console.error('[useProcessBytecode] Transaction flow failed', {
        clientTxId,
        errorCode,
        errorMessage,
        lastSubmittedTxHash,
      });

      if (lastSubmittedTxHash) {
        updateTxStatus({
          type: 'TX_FAILED',
          clientTxId,
          code: errorCode,
          message: errorMessage,
        });
        return;
      }

      updateTxStatus({
        type: 'SIGNATURE_ERROR',
        clientTxId,
        code: errorCode,
        message: errorMessage,
      });
    }
  }, []); // empty deps — stable for the lifetime of the component

  return processBytecode;
}

export default useProcessBytecode;
