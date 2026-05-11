'use client';

import { useMemo } from 'react';
import {
  EarnDesktopViewSimple as DeframeEarnDesktopViewSimple,
  type EarnCategoryDefinition,
  type EarnDesktopViewSimpleProps,
} from '@deframe-sdk/components';

const LIGHT_BANNER_BY_CATEGORY_ID: Record<string, string> = {
  dolar: '/gradient-usd-light.jpg',
  real: '/gradient-brl-light.jpg',
};

function getLightBannerUrl(category: EarnCategoryDefinition) {
  const categoryId = category.id.toLowerCase();
  const categoryAssetFilter = new Set(
    category.assetFilter.map((asset) => asset.toUpperCase())
  );

  if (LIGHT_BANNER_BY_CATEGORY_ID[categoryId]) {
    return LIGHT_BANNER_BY_CATEGORY_ID[categoryId];
  }

  if (categoryAssetFilter.has('BRLA') || categoryAssetFilter.has('BRL')) {
    return LIGHT_BANNER_BY_CATEGORY_ID.real;
  }

  if (
    categoryAssetFilter.has('USDC') ||
    categoryAssetFilter.has('USDT') ||
    categoryAssetFilter.has('DAI')
  ) {
    return LIGHT_BANNER_BY_CATEGORY_ID.dolar;
  }

  return category.imageUrl;
}

export function EarnDesktopViewSimpleLight(props: EarnDesktopViewSimpleProps) {
  const categories = useMemo(
    () =>
      props.categories.map((category) => ({
        ...category,
        imageUrl: getLightBannerUrl(category),
      })),
    [props.categories]
  );

  return <DeframeEarnDesktopViewSimple {...props} categories={categories} />;
}
