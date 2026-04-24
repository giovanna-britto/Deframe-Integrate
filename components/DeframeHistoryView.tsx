'use client';

import { useMemo, useState } from 'react';
import type { SwapHistoryViewProps } from '@deframe-sdk/components';

type HistoryItem = SwapHistoryViewProps['items'][number];
type HistoryAsset = NonNullable<NonNullable<HistoryItem['amounts']>['assetIn']>;

function isTokenAsset(asset: HistoryAsset | null | undefined): asset is NonNullable<HistoryItem['amounts']>['assetIn'] & { symbol: string; chain?: { name: string } } {
  return Boolean(asset && 'symbol' in asset && ('chain' in asset || 'token' in asset));
}

function isFiatAsset(asset: HistoryAsset | null | undefined): asset is NonNullable<HistoryItem['amounts']>['assetIn'] & { currency: string } {
  return Boolean(asset && 'currency' in asset);
}

function getAssetLabel(asset: HistoryAsset | null | undefined) {
  if (!asset) return '-';
  if (isTokenAsset(asset)) return asset.symbol;
  if (isFiatAsset(asset)) return asset.currency;
  return '-';
}

function parseAmount(value: string | undefined) {
  if (!value) return 0;
  const normalized = value.replace(',', '.').trim();
  const numeric = Number(normalized);
  return Number.isFinite(numeric) ? numeric : 0;
}

function isMeaningfulAmount(asset: HistoryAsset | null | undefined) {
  return parseAmount(asset?.amountHumanized) > 0;
}

function pickDisplayAsset(item: HistoryItem) {
  const assetIn = item.amounts?.assetIn ?? null;
  const assetOut = item.amounts?.assetOut ?? null;

  const preferredAsset = (() => {
    switch (item.type) {
      case 'SAMECHAIN_INVESTMENT_DEPOSIT':
      case 'CROSSCHAIN_INVESTMENT_DEPOSIT':
      case 'TRANSFER_IN':
      case 'ON_RAMP_FIAT':
        return assetIn;
      case 'SAMECHAIN_INVESTMENT_WITHDRAW':
      case 'CROSSCHAIN_INVESTMENT_WITHDRAW':
      case 'TRANSFER_OUT':
      case 'OFF_RAMP_FIAT':
        return assetOut;
      default:
        return assetOut;
    }
  })();

  const fallbackAsset = preferredAsset === assetIn ? assetOut : assetIn;

  if (isMeaningfulAmount(preferredAsset)) {
    return preferredAsset;
  }

  if (isMeaningfulAmount(fallbackAsset)) {
    return fallbackAsset;
  }

  return preferredAsset ?? fallbackAsset;
}

function getItemTitle(item: HistoryItem) {
  const assetIn = item.amounts?.assetIn ?? null;
  const assetOut = item.amounts?.assetOut ?? null;
  const fromSymbol = getAssetLabel(assetIn);
  const toSymbol = getAssetLabel(assetOut);
  const fromChain = isTokenAsset(assetIn) ? assetIn.chain?.name : undefined;
  const toChain = isTokenAsset(assetOut) ? assetOut.chain?.name : undefined;
  const route = fromChain && toChain && fromChain !== toChain ? ` (${fromChain} -> ${toChain})` : '';

  switch (item.type) {
    case 'SAMECHAIN_INVESTMENT_DEPOSIT':
      return `Depósito ${fromSymbol}`;
    case 'CROSSCHAIN_INVESTMENT_DEPOSIT':
      return `Depósito ${fromSymbol}${route}`;
    case 'SAMECHAIN_INVESTMENT_WITHDRAW':
      return `Resgate ${toSymbol}`;
    case 'CROSSCHAIN_INVESTMENT_WITHDRAW':
      return `Resgate ${toSymbol}${route}`;
    case 'SAMECHAIN_SWAP':
      return `Troca ${fromSymbol} -> ${toSymbol}`;
    case 'CROSSCHAIN_SWAP':
      return `Troca ${fromSymbol} -> ${toSymbol}${route}`;
    case 'TRANSFER_IN':
      return `Entrada ${fromSymbol}`;
    case 'TRANSFER_OUT':
      return `Saída ${toSymbol}`;
    case 'ON_RAMP_FIAT':
      return `Depósito ${fromSymbol}`;
    case 'OFF_RAMP_FIAT':
      return `Saque ${toSymbol}`;
    default:
      return toSymbol !== '-' ? toSymbol : fromSymbol;
  }
}

function formatItemDate(createdAt: string) {
  const date = new Date(createdAt);

  if (Number.isNaN(date.getTime())) {
    return createdAt;
  }

  return date.toLocaleString('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getStatusLabel(status: HistoryItem['status']) {
  switch (status) {
    case 'SUCCESS':
      return 'Aprovado';
    case 'PENDING':
      return 'Processando';
    case 'FAILED':
      return 'Falhou';
    case 'REFUNDED':
      return 'Reembolsado';
    default:
      return status;
  }
}

function getStatusClasses(status: HistoryItem['status']) {
  switch (status) {
    case 'SUCCESS':
      return 'border-[#405EFF] bg-[rgba(64,94,255,0.12)] text-[#8EA2FF]';
    case 'PENDING':
      return 'border-[#58B4FF] bg-[rgba(88,180,255,0.12)] text-[#58B4FF]';
    case 'FAILED':
      return 'border-[#ff4d4f] bg-[rgba(255,77,79,0.12)] text-[#ff8080]';
    case 'REFUNDED':
      return 'border-[#f6a700] bg-[rgba(246,167,0,0.12)] text-[#f6c65b]';
    default:
      return 'border-[#32405F] bg-[rgba(50,64,95,0.24)] text-[#B7C4E0]';
  }
}

export function DeframeHistoryView({
  isLoading,
  items,
  onItemClick,
  onClose,
  pageSize = 20,
  className,
  title = 'Histórico',
  subtitle = 'Todas as transações',
  labels,
}: SwapHistoryViewProps) {
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    if (!normalizedQuery) {
      return items;
    }

    return items.filter((item) => {
      const displayAsset = pickDisplayAsset(item);
      const searchText = [
        getItemTitle(item),
        getAssetLabel(displayAsset),
        displayAsset?.amountHumanized,
        getStatusLabel(item.status),
        formatItemDate(item.createdAt),
      ].join(' ').toLowerCase();

      return searchText.includes(normalizedQuery);
    });
  }, [items, query]);

  const visibleItems = filteredItems.slice(0, visibleCount);
  const canLoadMore = visibleCount < filteredItems.length;

  return (
    <div className={className}>
      <div className='w-full max-w-[620px] mx-auto rounded-[20px] border border-[#22304D] bg-[#121A30] p-4 md:p-5'>
        <div className='flex items-start justify-between gap-4'>
          <div>
            <h2 className='text-3xl font-bold text-white'>{title}</h2>
            <p className='mt-1 text-sm text-[#B7C4E0]'>{subtitle}</p>
          </div>
          {onClose ? (
            <button
              type='button'
              onClick={onClose}
              aria-label='Fechar histórico'
              className='text-[#B7C4E0] hover:text-white transition-colors text-2xl leading-none'
            >
              ×
            </button>
          ) : null}
        </div>

        <div className='mt-4 h-px bg-[#22304D]' />

        <div className='mt-4'>
          <input
            type='text'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='Buscar por moeda, rede ou status...'
            className='w-full rounded-xl border border-[#32405F] bg-[#1B2745] px-4 py-3 text-sm text-white outline-none placeholder:text-[#8EA0C2] focus:border-[#405EFF]'
          />
        </div>

        <div className='mt-4 space-y-3'>
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className='rounded-2xl border border-[#32405F] bg-[#16203A] p-4 animate-pulse'
              >
                <div className='h-4 w-40 rounded bg-[#24304F]' />
                <div className='mt-3 h-6 w-48 rounded bg-[#24304F]' />
                <div className='mt-3 h-4 w-24 rounded bg-[#24304F]' />
              </div>
            ))
          ) : visibleItems.length === 0 ? (
            <div className='rounded-2xl border border-[#32405F] bg-[#16203A] p-6 text-center text-sm text-[#B7C4E0]'>
              <div className='font-semibold text-white'>
                {labels?.emptyTitle ?? 'Nenhuma transação encontrada'}
              </div>
              <div className='mt-1'>
                {labels?.emptyDescription ?? 'Ajuste a busca ou realize uma nova transação.'}
              </div>
            </div>
          ) : (
            visibleItems.map((item) => {
              const displayAsset = pickDisplayAsset(item);
              const amountText = displayAsset
                ? `${displayAsset.amountHumanized ?? '0'} ${getAssetLabel(displayAsset)}`
                : '—';

              return (
                <button
                  key={item.id}
                  type='button'
                  onClick={onItemClick ? () => onItemClick(item.id) : undefined}
                  className='w-full rounded-2xl border border-[#32405F] bg-[#16203A] p-4 text-left transition-colors hover:border-[#405EFF]'
                >
                  <div className='flex items-start justify-between gap-4'>
                    <div className='text-sm text-[#8EA0C2]'>
                      {formatItemDate(item.createdAt)}
                    </div>
                    <div className={`rounded-full border px-3 py-1 text-xs font-medium ${getStatusClasses(item.status)}`}>
                      {getStatusLabel(item.status)}
                    </div>
                  </div>

                  <div className='mt-3 flex items-end justify-between gap-4'>
                    <div className='min-w-0'>
                      <div className='truncate text-2xl font-bold text-white'>
                        {getItemTitle(item)}
                      </div>
                    </div>
                    <div className='shrink-0 text-right text-xl font-bold text-white'>
                      {amountText}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {canLoadMore ? (
          <button
            type='button'
            onClick={() => setVisibleCount((count) => count + pageSize)}
            className='mt-4 w-full rounded-xl border border-[#32405F] px-4 py-3 text-sm font-medium text-[#B7C4E0] hover:border-[#405EFF] hover:text-white transition-colors'
          >
            {labels?.loadMoreLabel ?? 'Carregar mais'}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export default DeframeHistoryView;
