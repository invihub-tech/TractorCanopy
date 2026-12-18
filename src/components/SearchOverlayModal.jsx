import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Package,
  Search,
  Tractor,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';

const QUICK_SEARCH_CHIPS = [
  'Kubota L3901',
  'John Deere 1025R',
  'BX2380',
  'Kioti CK',
  'Grille Guard',
  'Windshield',
  'Quick Release',
];

export default function SearchOverlayModal({
  isOpen,
  onClose,
  onSelectProduct,
  onNavigate,
  onOpenFitmentModal,
}) {
  const { products, fitmentRows, brands, dealerSession, getDealerPrice, trackEvent } =
    useStore();
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState('all'); // 'all' | 'fitment' | 'products'
  const inputRef = useRef(null);

  useEffect(() => {
    const clean = query.trim();
    if (!isOpen || clean.length < 2) return undefined;
    const timer = setTimeout(() => {
      trackEvent('search_query', { query: clean, scope });
    }, 600);
    return () => clearTimeout(timer);
  }, [isOpen, query, scope, trackEvent]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const tokens = useMemo(
    () =>
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [query]
  );

  const matchedProducts = useMemo(() => {
    if (tokens.length === 0) {
      return products.slice(0, 6);
    }
    return products.filter((p) => {
      const tagText = Array.isArray(p.tags)
        ? p.tags.join(' ')
        : typeof p.tags === 'string'
        ? p.tags
        : '';
      const haystack = [
        p.name,
        p.brand,
        p.category,
        p.subCategory,
        p.shortDesc,
        p.id,
        p.slug,
        tagText,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return tokens.every((tok) => haystack.includes(tok));
    });
  }, [products, tokens]);

  const matchedFitment = useMemo(() => {
    const activeRows = fitmentRows.filter((r) => r.status !== 'Inactive');
    if (tokens.length === 0) {
      const preferred = ['L3901', 'BX2380', '1025R', '2025R', 'CK2610', 'GC1723E'];
      return activeRows
        .filter((r) => preferred.includes(r.model))
        .slice(0, 6);
    }
    return activeRows
      .filter((r) => {
        const haystack = [
          r.brand,
          r.series,
          r.series_family,
          r.model,
          r.tractor_type,
          r.rops_profile,
          r.canopy_product,
          r.bracket_profile,
          r.top_color_default,
          r.kit_sku,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return tokens.every((tok) => haystack.includes(tok));
      })
      .slice(0, 18);
  }, [fitmentRows, tokens]);

  if (!isOpen) return null;

  const showProducts = scope === 'all' || scope === 'products';
  const showFitment = scope === 'all' || scope === 'fitment';

  return (
    <div
      className="fixed inset-0 z-[130] flex items-start justify-center bg-black/65 p-3 pt-6 backdrop-blur-[2px] sm:p-6 sm:pt-12"
      role="dialog"
      aria-modal="true"
      aria-label="Global catalog and tractor fitment search"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="tc-animate-fade-up flex max-h-[86vh] w-full max-w-[980px] flex-col overflow-hidden rounded-lg border border-[#DADADA] bg-white shadow-2xl">
        {/* Search Input Header */}
        <div className="border-b border-[#EAEAEA] bg-[#F8FAF8] p-4 sm:p-5">
          <div className="flex items-center gap-3 rounded border border-[#29512F]/40 bg-white px-3.5 py-2.5 shadow-xs focus-within:border-[#29512F] focus-within:ring-2 focus-within:ring-[#29512F]/15">
            <Search className="h-5 w-5 shrink-0 text-[#29512F]" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tractor model (L3901, 1025R, BX2380), canopy kit, or accessory..."
              className="w-full bg-transparent text-[15px] text-[#122014] placeholder-[#69727D] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                className="cursor-pointer rounded bg-[#F1F1F1] px-2 py-0.5 text-[11px] font-semibold text-[#444444] hover:bg-[#E2E2E2]"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close search overlay"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded border border-[#DADADA] bg-white text-[#122014] hover:bg-[#F4F4F4]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Filter Tabs & Quick Chips */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {[
                {
                  id: 'all',
                  label: `All Matches (${matchedProducts.length + matchedFitment.length})`,
                },
                { id: 'fitment', label: `Tractor Models (${matchedFitment.length})` },
                { id: 'products', label: `Products (${matchedProducts.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScope(tab.id)}
                  className={`cursor-pointer rounded px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                    scope === tab.id
                      ? 'bg-[#29512F] text-white'
                      : 'bg-white text-[#444444] ring-1 ring-[#DADADA] hover:border-[#29512F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_SEARCH_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuery(chip)}
                  className="cursor-pointer rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#29512F] ring-1 ring-[#29512F]/25 transition-colors hover:bg-[#29512F] hover:text-white"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Two-Column Results Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-4 sm:p-5 lg:grid-cols-2">
          {/* Matched Tractor & Mower Models (Fitment Rows) */}
          {showFitment && (
            <section aria-label="Matched tractor models">
              <div className="mb-2.5 flex items-center justify-between border-b border-[#EEEEEE] pb-2">
                <h3 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-[#29512F]">
                  <Tractor className="h-4 w-4" />
                  <span>
                    {tokens.length === 0
                      ? 'Popular Fitment Models'
                      : 'Matching Tractor & Mower Models'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFitmentModal?.(null);
                  }}
                  className="cursor-pointer text-[12px] font-semibold text-[#005829] hover:underline"
                >
                  3-Step Fitment Finder →
                </button>
              </div>

              {matchedFitment.length === 0 ? (
                <div className="rounded border border-dashed border-[#DADADA] bg-[#FAFAFA] p-5 text-center text-[13px] text-[#69727D]">
                  No tractor models matched &ldquo;{query}&rdquo;. Try a brand name like{' '}
                  <button
                    type="button"
                    onClick={() => setQuery('Kubota')}
                    className="cursor-pointer font-semibold text-[#29512F] underline"
                  >
                    Kubota
                  </button>{' '}
                  or model code like{' '}
                  <button
                    type="button"
                    onClick={() => setQuery('L3901')}
                    className="cursor-pointer font-semibold text-[#29512F] underline"
                  >
                    L3901
                  </button>
                  .
                </div>
              ) : (
                <ul className="space-y-2">
                  {matchedFitment.map((row) => {
                    const brandCfg = brands[row.brand];
                    const isVerified = row.fitment_verified === 'Yes';
                    return (
                      <li key={row.id || `${row.brand}-${row.model}-${row.series}`}>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigate?.('model', {
                              brand: row.brand,
                              model: row.model,
                            });
                          }}
                          className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded border border-[#EAEAEA] bg-white px-3 py-2.5 text-left transition-all hover:border-[#29512F] hover:bg-[#F7FAF7]"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{
                                  backgroundColor: brandCfg?.accentHex || '#29512F',
                                }}
                              />
                              <span className="text-[14px] font-bold text-[#122014] group-hover:text-[#29512F]">
                                {row.brand} {row.model}
                              </span>
                              <span className="rounded bg-[#F4F4F4] px-1.5 py-0.5 text-[11px] font-medium text-[#444444]">
                                {row.series}
                              </span>
                              {isVerified && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#E8F5E9] px-1.5 py-0.5 text-[10px] font-semibold text-[#005829]">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Verified Fit
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-[12px] text-[#69727D]">
                              {row.year_start}–{row.year_end} · {row.canopy_product} ·{' '}
                              {row.rops_profile} ({row.kit_sku})
                            </p>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#69727D] transition-transform group-hover:translate-x-0.5 group-hover:text-[#29512F]" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* Matched Storefront Products */}
          {showProducts && (
            <section aria-label="Matched storefront products">
              <div className="mb-2.5 flex items-center justify-between border-b border-[#EEEEEE] pb-2">
                <h3 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider text-[#29512F]">
                  <Package className="h-4 w-4" />
                  <span>
                    {tokens.length === 0
                      ? 'Featured Canopies & Gear'
                      : 'Matching Catalog Products'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigate?.('shop');
                  }}
                  className="cursor-pointer text-[12px] font-semibold text-[#005829] hover:underline"
                >
                  Open Full Shop →
                </button>
              </div>

              {matchedProducts.length === 0 ? (
                <div className="rounded border border-dashed border-[#DADADA] bg-[#FAFAFA] p-5 text-center text-[13px] text-[#69727D]">
                  No catalog products matched &ldquo;{query}&rdquo;.
                </div>
              ) : (
                <ul className="space-y-2">
                  {matchedProducts.slice(0, 12).map((product) => {
                    const priceValue = product.salePrice ?? product.regularPrice;
                    const dealerUnit =
                      dealerSession && priceValue !== null
                        ? getDealerPrice(priceValue)
                        : null;
                    return (
                      <li key={product.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct?.(product);
                          }}
                          className="group flex w-full cursor-pointer items-center gap-3 rounded border border-[#EAEAEA] bg-white p-2.5 text-left transition-all hover:border-[#29512F] hover:bg-[#F7FAF7]"
                        >
                          <div className="flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded border border-[#EEEEEE] bg-white p-1">
                            <ProductVisual
                              product={product}
                              fit="contain"
                              className="h-full w-full"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#4D592E]">
                              {product.brand} · {product.category}
                            </div>
                            <div className="truncate text-[14px] font-bold text-[#122014] group-hover:text-[#29512F]">
                              {product.name}
                            </div>
                            <p className="truncate text-[12px] text-[#69727D]">
                              {product.shortDesc}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            {priceValue !== null ? (
                              <>
                                <div className="text-[14px] font-bold text-[#005829]">
                                  ${priceValue.toFixed(2)}
                                </div>
                                {dealerUnit !== null && (
                                  <div className="text-[11px] font-semibold text-[#29512F]">
                                    Net ${dealerUnit.toFixed(2)}
                                  </div>
                                )}
                              </>
                            ) : (
                              <span className="text-[12px] font-semibold text-[#29512F]">
                                Quote
                              </span>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>

        {/* Footer Shortcut Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAEAEA] bg-[#F8FAF8] px-4 py-2.5 text-[12px] text-[#69727D]">
          <span>
            Press <kbd className="rounded border border-[#DADADA] bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#122014]">ESC</kbd> to close · Instant search across {products.length} products &amp; {fitmentRows.length} fitment models
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFitmentModal?.(null);
            }}
            className="inline-flex cursor-pointer items-center gap-1 font-semibold text-[#005829] hover:underline"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Need exact ROPS matching?</span>
          </button>
        </div>
      </div>
    </div>
  );
}
