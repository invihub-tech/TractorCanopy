import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Layers,
  Phone,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import useScrollReveal from '../hooks/useScrollReveal';
import { OemBrandLogo } from './BrandVisuals';
import { TOP_SELLER_MODELS } from '../data/fitmentDatabase';

const EQUIPMENT_FILTERS = [
  'All',
  'Sub-compact',
  'Compact',
  'Utility',
  'Specialty',
  'UTV',
  'Zero-turn',
  'Lawn',
];

function getBrandShowcaseImage(brandName, defaultColor) {
  if (brandName === 'STIHL') return '/assets/images/stihl-rz.jpg';
  if (brandName === 'John Deere' || defaultColor === 'Green') {
    return '/assets/images/about-cutout-full.png';
  }
  if (defaultColor === 'Red') return '/assets/images/canopy-alt-1.jpg';
  if (defaultColor === 'Black') return '/assets/images/top-mount-up.jpg';
  return '/assets/images/l-series.jpg';
}

export function BrandsPage({ onNavigate }) {
  const { brands, brandOrder, fitmentRows, getSeriesForBrand, resolveKitForRow } = useStore();
  const [equipmentFilter, setEquipmentFilter] = useState('All');
  const [mountFilter, setMountFilter] = useState('All');
  const [sortBy, setSortBy] = useState('default');
  const [searchQuery, setSearchQuery] = useState('');
  const brandsMainRef = useRef(null);

  const availableEquipmentFilters = useMemo(() => {
    const present = new Set(fitmentRows.map((r) => r.tractor_type).filter(Boolean));
    return EQUIPMENT_FILTERS.filter((t) => t === 'All' || present.has(t));
  }, [fitmentRows]);

  const brandCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = brandOrder
      .map((brandName) => {
        const cfg = brands[brandName];
        if (!cfg) return null;
        const seriesList = getSeriesForBrand(brandName);
        const rows = fitmentRows.filter((r) => r.brand === brandName);
        const equipmentTypes = Array.from(
          new Set(rows.map((r) => r.tractor_type).filter(Boolean))
        );
        const mountTypes = Array.from(
          new Set(
            rows
              .map((r) => r.mount_type)
              .filter((m) => m && !m.startsWith('N/A'))
          )
        );
        const prices = rows
          .map((r) => resolveKitForRow(r)?.price || 0)
          .filter((p) => p > 0);
        const startingPrice = prices.length > 0 ? Math.min(...prices) : null;

        return {
          ...cfg,
          seriesList,
          equipmentTypes,
          modelCount: rows.length,
          verifiedCount: rows.filter((r) => r.fitment_verified === 'Yes').length,
          mountTypes,
          startingPrice,
          previewImage: getBrandShowcaseImage(brandName, cfg.defaultColor),
        };
      })
      .filter(Boolean)
      .filter((card) => {
        if (
          equipmentFilter !== 'All' &&
          !card.equipmentTypes.includes(equipmentFilter)
        ) {
          return false;
        }
        if (mountFilter !== 'All' && !card.mountTypes.includes(mountFilter)) {
          return false;
        }
        if (!q) return true;
        return (
          card.name.toLowerCase().includes(q) ||
          card.tagline.toLowerCase().includes(q) ||
          card.seriesList.some((s) => s.series.toLowerCase().includes(q)) ||
          card.equipmentTypes.some((t) => t.toLowerCase().includes(q))
        );
      });

    if (sortBy === 'name') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'models') {
      return [...list].sort((a, b) => b.modelCount - a.modelCount);
    }
    if (sortBy === 'price') {
      return [...list].sort(
        (a, b) => (a.startingPrice ?? 99999) - (b.startingPrice ?? 99999)
      );
    }
    return list;
  }, [
    brandOrder,
    brands,
    fitmentRows,
    getSeriesForBrand,
    resolveKitForRow,
    equipmentFilter,
    mountFilter,
    sortBy,
    searchQuery,
  ]);

  useScrollReveal([brandCards.length, sortBy, equipmentFilter, mountFilter], brandsMainRef);

  return (
    <main ref={brandsMainRef} className="bg-white pb-16">
      {/* Brand Showcase Hero */}
      <section
        className="relative overflow-hidden bg-[#1D3B22] py-14 text-white"
        style={{
          backgroundImage: "url('/assets/images/about-banner-1.jpg')",
          backgroundPosition: 'center',
          backgroundSize: 'cover',
        }}
      >
        <div className="absolute inset-0 bg-[#122014]/78" />
        <div className="tc-container relative z-10">
          <nav className="mb-3 flex items-center gap-1.5 text-[13px] text-white/80">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer hover:text-white hover:underline"
            >
              Home
            </button>
            <span>&gt;</span>
            <span className="font-medium text-white">Brands</span>
          </nav>

          <div className="max-w-[920px]">
            <h1 className="font-poppins-serif text-[32px] font-semibold leading-tight sm:text-[40px]">
              Shop By Tractor &amp; Equipment Brand
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-white/90">
              Select your manufacturer below to explore series lineups, ROPS compatibility, and custom-matched canopy kits.
            </p>
          </div>
        </div>
      </section>

      {/* Proper Equipment Type, Mount & Search Filter Bar */}
      <section className="border-b border-[#EAEAEA] bg-[#F8FAF8] py-5">
        <div className="tc-container flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[12px] font-semibold uppercase tracking-wider text-[#69727D]">
              Equipment Type:
            </span>
            {availableEquipmentFilters.map((eqType) => {
              const active = equipmentFilter === eqType;
              return (
                <button
                  key={eqType}
                  type="button"
                  onClick={() => setEquipmentFilter(eqType)}
                  className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-all ${
                    active
                      ? 'border-[#29512F] bg-[#29512F] text-white shadow-xs'
                      : 'border-[#DADADA] bg-white text-[#122014] hover:border-[#29512F]'
                  }`}
                >
                  {eqType === 'All' ? 'All Equipment' : eqType}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by mount style"
              value={mountFilter}
              onChange={(e) => setMountFilter(e.target.value)}
              className="min-h-[42px] rounded-[4px] border border-[#DADADA] bg-white px-3 text-[13px] font-medium text-[#122014] focus:border-[#29512F] focus:outline-none"
            >
              <option value="All">All Mount Styles</option>
              <option value="Side Mount">Side Mount</option>
              <option value="Top Mount">Top Mount</option>
            </select>

            <select
              aria-label="Sort brands"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="min-h-[42px] rounded-[4px] border border-[#DADADA] bg-white px-3 text-[13px] font-medium text-[#122014] focus:border-[#29512F] focus:outline-none"
            >
              <option value="default">Sort: Featured</option>
              <option value="name">Sort: A – Z</option>
              <option value="models">Sort: Most Models</option>
              <option value="price">Sort: Starting Price</option>
            </select>

            <div className="relative w-full sm:w-[270px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#69727D]" />
              <input
                type="text"
                placeholder="Search brand or series..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Filter brands"
                className="min-h-[42px] w-full rounded-[4px] border border-[#DADADA] bg-white pl-9 pr-3 text-[13px] text-[#122014] focus:border-[#29512F] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Brand Cards Grid */}
      <section className="tc-container pt-10">
        {brandCards.length === 0 ? (
          <div className="rounded-[6px] border border-[#DADADA] bg-[#F8F9FA] p-12 text-center">
            <p className="text-[16px] font-medium text-[#122014]">
              No brands matched your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setEquipmentFilter('All');
                setMountFilter('All');
                setSortBy('default');
                setSearchQuery('');
              }}
              className="mt-4 cursor-pointer rounded-[3px] bg-[#005829] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#29512F]"
            >
              Show All Brands
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {brandCards.map((card, idx) => (
              <article
                key={card.name}
                className={`tc-reveal tc-reveal-d${(idx % 4) + 1} group flex flex-col overflow-hidden rounded-[8px] border border-[#E5E7EB] bg-white shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#29512F]/40 hover:shadow-lg`}
              >
                {/* Brand Accent Top Strip */}
                <div className="h-1.5 w-full" style={{ backgroundColor: card.accentHex }} />

                {/* Visual Preview Band */}
                <div
                  onClick={() => onNavigate('brand', { brand: card.name })}
                  className="relative flex h-[170px] cursor-pointer items-center justify-center overflow-hidden border-b border-[#F1F1F1] bg-[#FAFAFA] p-4"
                >
                  <div className="absolute left-3 top-3 z-10 rounded-md border border-[#EAEAEA] bg-white/95 px-2.5 py-1 shadow-xs">
                    <OemBrandLogo
                      brand={card.name}
                      logoUrl={card.logoUrl}
                      accentHex={card.accentHex}
                      compact
                    />
                  </div>
                  <img
                    src={card.previewImage}
                    alt={`${card.name} aluminum canopy`}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-poppins-serif text-[22px] font-semibold text-[#122014] group-hover:text-[#29512F]">
                        {card.name}
                      </h2>
                      {card.startingPrice !== null && (
                        <span className="text-[13px] font-semibold text-[#005829]">
                          From ${card.startingPrice.toFixed(2)}
                        </span>
                      )}
                    </div>

                    <p className="mt-1 text-[13px] leading-relaxed text-[#444444]">
                      {card.tagline}
                    </p>

                    {/* Specs Row */}
                    <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold text-[#444444]">
                      <span className="rounded bg-[#F4F4F4] px-2.5 py-1">
                        {card.seriesList.length} Series
                      </span>
                      <span className="rounded bg-[#F4F4F4] px-2.5 py-1">
                        {card.modelCount} Models
                      </span>
                      {card.mountTypes.length > 0 && (
                        <span className="rounded bg-[#E6F4EA] px-2.5 py-1 text-[#005829]">
                          {card.mountTypes.join(' · ')}
                        </span>
                      )}
                    </div>

                    {/* Popular Series Chips */}
                    {card.seriesList.length > 0 && (
                      <div className="mt-4">
                        <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#69727D]">
                          Popular Series
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {card.seriesList.slice(0, 3).map((s) => (
                            <button
                              key={s.series}
                              type="button"
                              onClick={() =>
                                onNavigate('series', { brand: card.name, series: s.series })
                              }
                              className="cursor-pointer rounded border border-[#DADADA] bg-white px-2.5 py-1 text-[12px] font-medium text-[#122014] transition-colors hover:border-[#29512F] hover:bg-[#F4F8F5] hover:text-[#29512F]"
                            >
                              {s.series}
                            </button>
                          ))}
                          {card.seriesList.length > 3 && (
                            <span className="px-1.5 py-1 text-[11px] text-[#69727D]">
                              +{card.seriesList.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigate('brand', { brand: card.name })}
                    className="mt-5 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#4D592E] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#29512F]"
                  >
                    <span>Explore {card.name} Lineup</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Engineering & Fitment Confidence Strip */}
      <section className="tc-container mt-14">
        <div className="grid grid-cols-1 gap-6 rounded-[8px] border border-[#DADADA] bg-[#F0F0F0] p-6 sm:p-8 lg:grid-cols-4">
          {[
            {
              title: '2.5mm Laser-Cut Aluminum',
              desc: 'Precision press-braked and TIG welded — lighter than steel and completely rust-proof.',
            },
            {
              title: 'OEM Color-Matched Finishes',
              desc: 'Formulated to match Kubota Orange, JD Green, OEM Red, and Universal Black finishes.',
            },
            {
              title: '9-Gauge Steel Brackets',
              desc: 'Bolt-on ROPS mounting for vertical, forward-leaning, and wide 4×2 frames.',
            },
            {
              title: 'Free Fitment Confirmation',
              desc: 'Unsure about your ROPS profile? Call (470) 839-5919 or request a pre-order check.',
            },
          ].map((item) => (
            <div key={item.title} className="rounded bg-white p-4 shadow-2xs">
              <h3 className="flex items-center gap-2 text-[14px] font-semibold text-[#29512F]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#005829]" />
                {item.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#444444]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export function BrandPage({ brand, onNavigate, onSelectProduct, onAddToCart }) {
  const { brands, fitmentRows, products, getSeriesForBrand, resolveKitForRow } = useStore();
  const brandName = brands[brand] ? brand : 'Kubota';
  const cfg = brands[brandName];

  const seriesList = useMemo(() => getSeriesForBrand(brandName), [brandName, getSeriesForBrand]);
  const brandRows = useMemo(
    () => fitmentRows.filter((r) => r.brand === brandName),
    [fitmentRows, brandName]
  );

  const equipmentTypes = useMemo(() => {
    const types = Array.from(new Set(brandRows.map((r) => r.tractor_type).filter(Boolean)));
    return ['All', ...types];
  }, [brandRows]);

  const [selectedType, setSelectedType] = useState('All');

  const filteredSeries = useMemo(() => {
    if (selectedType === 'All') return seriesList;
    return seriesList.filter((s) =>
      s.models.some((m) => m.tractor_type === selectedType)
    );
  }, [seriesList, selectedType]);

  const topSellerMatches = useMemo(
    () => TOP_SELLER_MODELS.filter((m) => m.brand === brandName),
    [brandName]
  );

  const matchingCatalogProducts = useMemo(
    () => products.filter((p) => p.brand === brandName),
    [brandName, products]
  );

  const previewImage = getBrandShowcaseImage(brandName, cfg.defaultColor);

  return (
    <main className="bg-white pb-16">
      {/* Redesigned Brand Hero Showcase */}
      <section className="relative overflow-hidden bg-[#1D3B22] text-white">
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: cfg.accentHex }}
        />
        <div className="tc-container py-10 sm:py-12">
          <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-[13px] text-white/80">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer hover:text-white hover:underline"
            >
              Home
            </button>
            <span>&gt;</span>
            <button
              type="button"
              onClick={() => onNavigate('brands')}
              className="cursor-pointer hover:text-white hover:underline"
            >
              Brands
            </button>
            <span>&gt;</span>
            <span className="font-medium text-white">{brandName}</span>
          </nav>

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h1 className="font-poppins-serif text-[32px] font-semibold leading-tight sm:text-[40px]">
                {brandName} Tractor &amp; Equipment Canopies
              </h1>
              <p className="mt-2.5 max-w-[820px] text-[15px] leading-relaxed text-white/90">
                {cfg.tagline}. Precision-engineered 2.5mm aluminum canopies paired with heavy-duty 9-gauge steel ROPS brackets for bolt-on installation.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('brands')}
                  className="min-h-[44px] cursor-pointer rounded-[4px] border border-white/35 px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
                >
                  ← All Brands
                </button>
                {matchingCatalogProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('shop', { brand: brandName, category: 'All' })
                    }
                    className="min-h-[44px] cursor-pointer rounded-[4px] bg-[#005829] px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#4D592E]"
                  >
                    Shop {brandName} Products
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[8px] border border-white/15 bg-white p-4 shadow-xl">
                <img
                  src={previewImage}
                  alt={`${brandName} canopy showcase`}
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="tc-container space-y-12 pt-10">
        {/* Series Lineup Section with Equipment Type Tabs */}
        <section>
          <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#EAEAEA] pb-4 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#4D592E]">
                <Layers className="h-3.5 w-3.5" /> Series Directory
              </span>
              <h2 className="font-poppins-serif mt-1 text-[26px] font-semibold text-[#29512F]">
                {brandName} Series Lineup
              </h2>
              <p className="mt-1 text-[14px] text-[#444444]">
                Choose your {brandName} series to view full year ranges, ROPS dimensions, bracket profiles, and FAQs.
              </p>
            </div>

            {equipmentTypes.length > 2 && (
              <div className="flex flex-wrap gap-2">
                {equipmentTypes.map((type) => {
                  const active = selectedType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSelectedType(type)}
                      className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                        active
                          ? 'border-[#29512F] bg-[#29512F] text-white'
                          : 'border-[#DADADA] bg-white text-[#444444] hover:border-[#29512F]'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {filteredSeries.length === 0 ? (
            <div className="rounded border border-[#DADADA] bg-[#F8F9FA] p-10 text-center">
              <p className="text-[15px] text-[#444444]">
                No series listed for {brandName} under &ldquo;{selectedType}&rdquo; yet.
              </p>
              <button
                type="button"
                onClick={() => setSelectedType('All')}
                className="mt-3 cursor-pointer text-[13px] font-semibold text-[#29512F] underline"
              >
                Show all {brandName} series
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredSeries.map((entry) => {
                const firstRow = entry.models[0];
                const kit = resolveKitForRow(firstRow);
                const ropsSet = Array.from(
                  new Set(
                    entry.models
                      .map((m) => m.rops_profile)
                      .filter((p) => p && p !== '[VERIFY]')
                  )
                );
                const sampleModels = entry.models
                  .slice(0, 4)
                  .map((m) => m.model)
                  .join(', ');

                return (
                  <article
                    key={entry.series}
                    className="group flex flex-col justify-between rounded-[8px] border border-[#E5E7EB] bg-white p-5 shadow-2xs transition-all duration-300 hover:border-[#29512F] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded bg-[#F4F4F4] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#444444]">
                          {firstRow.tractor_type}
                        </span>
                        <span className="text-[12px] font-medium text-[#69727D]">
                          {entry.models.length} model{entry.models.length === 1 ? '' : 's'}
                        </span>
                      </div>

                      <h3 className="font-poppins-serif mt-2.5 text-[20px] font-semibold text-[#122014] group-hover:text-[#29512F]">
                        {brandName} {entry.series}
                      </h3>

                      <p className="mt-1 text-[13px] font-medium text-[#29512F]">
                        {firstRow.canopy_product} · {firstRow.top_color_default}
                      </p>

                      <div className="mt-3 space-y-1.5 border-t border-[#F1F1F1] pt-3 text-[12px] text-[#444444]">
                        <div>
                          <span className="font-semibold text-[#122014]">Models:</span>{' '}
                          {sampleModels}
                          {entry.models.length > 4 ? ` (+${entry.models.length - 4})` : ''}
                        </div>
                        <div>
                          <span className="font-semibold text-[#122014]">ROPS:</span>{' '}
                          {ropsSet.length > 0 ? ropsSet.join(', ') : 'Multiple profiles'}
                        </div>
                        {firstRow.mount_type && !firstRow.mount_type.startsWith('N/A') && (
                          <div>
                            <span className="font-semibold text-[#122014]">Mount:</span>{' '}
                            {firstRow.mount_type} ({firstRow.bracket_profile})
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#F1F1F1] pt-3.5">
                      {kit?.price > 0 ? (
                        <span className="text-[16px] font-bold text-[#005829]">
                          ${kit.price.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-[12px] font-semibold text-[#69727D]">
                          Verify Fitment
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          onNavigate('series', { brand: brandName, series: entry.series })
                        }
                        className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-[4px] bg-[#4D592E] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#29512F]"
                      >
                        <span>View Compatibility</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Top-Seller Dedicated Model Guides */}
        {topSellerMatches.length > 0 && (
          <section className="rounded-[8px] border border-[#E5E7EB] bg-[#F8FAF8] p-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#DC9A0E]" />
              <h2 className="font-poppins-serif text-[22px] font-semibold text-[#29512F]">
                Popular {brandName} Model Guides
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {topSellerMatches.map((m) => (
                <button
                  key={m.model}
                  type="button"
                  onClick={() => onNavigate('model', { brand: m.brand, model: m.model })}
                  className="flex min-h-[56px] cursor-pointer items-center justify-between rounded-[6px] border border-[#DADADA] bg-white px-4 py-3 text-left transition-all hover:border-[#29512F] hover:shadow-sm"
                >
                  <div>
                    <div className="text-[15px] font-semibold text-[#122014]">
                      {m.brand} {m.model} Canopy
                    </div>
                    <div className="text-[12px] text-[#69727D]">
                      {m.hp} · {m.rops}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#29512F]" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Storefront Products for this Brand */}
        {matchingCatalogProducts.length > 0 && (
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-poppins-serif text-[24px] font-semibold text-[#29512F]">
                Shop {brandName} Canopies &amp; Accessories
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('shop', { brand: brandName, category: 'All' })}
                className="cursor-pointer text-[13px] font-semibold text-[#005829] underline hover:text-[#29512F]"
              >
                View all in Shop →
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {matchingCatalogProducts.map((prod) => (
                <article
                  key={prod.id}
                  className="group flex flex-col justify-between rounded-[6px] border border-[#F1F1F1] bg-white p-3.5 shadow-2xs transition-shadow hover:shadow-md"
                >
                  <div>
                    <div
                      onClick={() => onSelectProduct(prod)}
                      className="relative aspect-[700/528] w-full cursor-pointer overflow-hidden bg-white"
                    >
                      <div className="absolute left-2 top-2 z-10 flex flex-col gap-1">
                        {prod.isNew && (
                          <span className="bg-[#4D592E] px-2 py-0.5 text-[11px] font-medium text-white">
                            New!
                          </span>
                        )}
                        {prod.onSale && (
                          <span className="border border-[#DADADA] bg-white px-2 py-0.5 text-[11px] font-medium text-[#122014]">
                            Sale!
                          </span>
                        )}
                      </div>
                      <img
                        src={prod.image}
                        alt={prod.alt}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectProduct(prod)}
                      className="mt-3 w-full cursor-pointer rounded-[6px] bg-[#4D592E] px-3 py-2 text-center text-[14px] font-medium text-white transition-colors hover:bg-[#29512F]"
                    >
                      {prod.name}
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                    {prod.salePrice !== null ? (
                      <div className="flex items-baseline gap-1.5">
                        {prod.onSale && prod.regularPrice > prod.salePrice && (
                          <span className="text-[12px] text-[#69727D] line-through">
                            ${prod.regularPrice.toFixed(2)}
                          </span>
                        )}
                        <span className="text-[15px] font-bold text-[#122014]">
                          ${prod.salePrice.toFixed(2)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[12px] font-semibold text-[#29512F]">
                        Contact for Quote
                      </span>
                    )}

                    {prod.salePrice !== null && onAddToCart && (
                      <button
                        type="button"
                        onClick={() => onAddToCart(prod, 1)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#005829] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#29512F]"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Add
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Brand Support & Craftsmanship Callout */}
        <section className="rounded-[8px] border border-[#DADADA] bg-[#F0F0F0] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-[680px]">
              <h2 className="font-poppins-serif text-[22px] font-semibold text-[#29512F]">
                Not Sure Which {brandName} Bracket Fits Your ROPS?
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-[#444444]">
                Whether your {brandName} runs a straight vertical ROPS, forward-leaning ROPS, or 4×2 frame, our Duluth, GA fabrication team confirms fitment free before you order.
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-[13px] font-medium text-[#122014]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#005829]" /> No drilling or welding
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wrench className="h-4 w-4 text-[#005829]" /> 20–30 min bolt-on install
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="min-h-[44px] cursor-pointer rounded-[4px] bg-[#005829] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#29512F]"
              >
                Contact Support
              </button>
              <a
                href="tel:470%20839-5919"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-[#29512F] bg-white px-5 py-2.5 text-[14px] font-semibold text-[#29512F] hover:bg-[#F4F8F5]"
              >
                <Phone className="h-4 w-4" /> (470) 839-5919
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
