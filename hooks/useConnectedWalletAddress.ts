'use client';

import { useEffect, useState } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { getPreferredPrivyWallet } from '../lib/privyWallet';

export function useConnectedWalletAddress() {
  const { ready, authenticated } = usePrivy();
  const { wallets } = useWallets();
  const [stableAddress, setStableAddress] = useState<string | undefined>(undefined);

  const rawAddress = (!ready || !authenticated)
    ? undefined
    : getPreferredPrivyWallet(wallets)?.address;

  // Debounce address updates so rapid wallet changes during Privy initialization
  // (e.g. MetaMask detected → embedded wallet created) don't tear down the WebSocket
  // connection before it can establish.
  useEffect(() => {
    const timer = setTimeout(() => setStableAddress(rawAddress), 300);
    return () => clearTimeout(timer);
  }, [rawAddress]);

  return stableAddress;
}

export default useConnectedWalletAddress;
