const DEFAULT_PUBLIC_RPCS: Record<number, string> = {
  1: 'https://ethereum-rpc.publicnode.com',
  10: 'https://optimism-rpc.publicnode.com',
  56: 'https://bsc-rpc.publicnode.com',
  100: 'https://gnosis-rpc.publicnode.com',
  137: 'https://polygon-bor-rpc.publicnode.com',
  8453: 'https://base-rpc.publicnode.com',
  42161: 'https://arbitrum-one-rpc.publicnode.com',
  43114: 'https://avalanche-c-chain-rpc.publicnode.com',
  59144: 'https://linea-rpc.publicnode.com',
  534352: 'https://scroll-rpc.publicnode.com',
};

function parseOverrides(): Record<number, string> {
  const raw = process.env.NEXT_PUBLIC_PUBLIC_RPC_URLS?.trim();
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw) as Record<string, string>;
    const entries: Record<number, string> = {};
    for (const [key, url] of Object.entries(parsed)) {
      const chainId = Number(key);
      if (Number.isFinite(chainId) && typeof url === 'string' && url.length > 0) {
        entries[chainId] = url;
      }
    }
    return entries;
  } catch {
    return {};
  }
}

const overrides = parseOverrides();

export function getPublicRpcUrl(chainId: number): string | undefined {
  return overrides[chainId] ?? DEFAULT_PUBLIC_RPCS[chainId];
}

export async function publicRpcCall<T>(
  chainId: number,
  method: string,
  params: unknown[],
): Promise<T> {
  const url = getPublicRpcUrl(chainId);
  if (!url) {
    throw new Error(`No public RPC configured for chainId ${chainId}`);
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method,
      params,
    }),
  });

  if (!response.ok) {
    throw new Error(`Public RPC ${url} returned HTTP ${response.status}`);
  }

  const json = await response.json() as { result?: T; error?: { message?: string } };

  if (json.error) {
    throw new Error(json.error.message ?? 'Public RPC error');
  }

  return json.result as T;
}
