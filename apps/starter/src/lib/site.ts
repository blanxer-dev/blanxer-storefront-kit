import { cache } from 'react';
import { getStore, siteOrigin, toClientStore } from '@blanxer-dev/storefront/server';
import { currencyLabel, formatCurrency } from '@blanxer-dev/storefront/core';
import type { Store } from '@blanxer-dev/storefront/core';

/** The full store config (server only: it contains plugin data the browser must not see). */
export const store = cache((): Promise<Store> => getStore());

/**
 * The browser-safe store for `<BlanxerProvider>`. Every Blanxer store has Offers, but
 * `@blanxer-dev/storefront` 0.4.0 only asks for them when the store carries an `offers` plugin
 * entry, which newer stores don't. This adds the entry; the API's own answer
 * (`GET /public/promotions/<store_id>` → `enabled`) still decides.
 */
export const browserStore = (s: Store): Store => {
  const c = toClientStore(s);
  const own = (c.plugins || []).find((p) => p.name === 'offers');
  return {
    ...c,
    plugins: [...(c.plugins || []).filter((p) => p.name !== 'offers'), { name: 'offers', details: { ...own?.details, enabled: true } }],
  };
};

/**
 * The site's public origin for canonical links, or '' until it is known
 * (SITE_URL, or the website link saved in Blanxer). Never reads the request,
 * so pages stay static.
 */
export const origin = cache(async (): Promise<string | undefined> => (await siteOrigin({ fromRequest: false })) || undefined);

/** "Rs. 1,200" with the store's currency label. */
export const price = (s: Store, amount: number) => `${currencyLabel(s)} ${formatCurrency(amount)}`;

/** Paths this site serves. Links from Blanxer menus that point elsewhere (Blanxer page-builder pages, /p/…) are dropped. */
const OWN_PATH = /^\/(?:$|products|product\/|collections\/|brand\/|brands|search|sale|offers|cart|blogs|blog\/|forms\/|track\/)/;

export const usableHref = (href: unknown): string | null => {
  const h = String(href || '').trim();
  if (!h || h === '#') return null;
  if (/^https?:\/\//.test(h)) return h;
  return OWN_PATH.test(h) ? h : null;
};

/** Route param → API slug (tolerates params that arrive still percent-encoded). */
export const slugParam = (v: string): string => {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};
