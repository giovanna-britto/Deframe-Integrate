export interface PrivyWalletLike {
  address?: string;
  walletClientType?: string;
}

export function getPreferredPrivyWallet<T extends PrivyWalletLike>(
  wallets: readonly T[],
): T | undefined {
  return wallets.find((wallet) => wallet.walletClientType === 'privy') ?? wallets[0];
}
