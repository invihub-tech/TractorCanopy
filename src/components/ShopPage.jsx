import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Compass,
  Filter,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import useScrollReveal from '../hooks/useScrollReveal';
import ProductCard, { getProductFinishLabel } from './ProductCard';

const PRICE_BUCKETS = [
  { id: 'all', label: 'All Prices' },
  { id: 'under-150', label: 'Under $150' },
  { id: '150-400', label: '$150 – $400' },
  { id: '400-600', label: '$400 – $600' },
  { id: '600-plus', label: '$600+' },
];

const FINISH_OPTIONS = [
  { label: 'OEM Orange', swatch: '#DF5A16' },
  { label: 'Powder-Coat Black', swatch: '#1F2120' },
  { label: 'OEM Red', swatch: '#B91C1C' },
  { label: 'John Deere Green', swatch: '#367C2B' },
];

export default function ShopPage({
  activeFilters,
  onClearFilters,
  onSelectProduct,
  onAddToCart,
  onQuickView,
  wishlistIds,
  onToggleWishlist,
  onNavigate,
}) {
  const {
    products,
    brands,
    brandOrder,
    fitmentRows,
    resolveKitForRow,
    dealerSession,
    getDealerPrice,
  } = useStore();

  const [perPage, setPerPage] = useState(12);
  const [sortBy, setSortBy] = useState('default');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const gridRef = useRef(null);

  // Sidebar Facet State (synced initially with incoming navigation activeFilters)
  const [selectedBrands, setSelectedBrands] = useState(() =>
    activeFilters?.brand && activeFilters.brand !== 'All' ? [activeFilters.brand] : []
  );
  const [selectedCategories, setSelectedCategories] = useState(() =>
    activeFilters?.category && activeFilters.category !== 'All'
      ? [activeFilters.category]
      : []
  );
  const [selectedFinishes, setSelectedFinishes] = useState([]);
  const [priceBucket, setPriceBucket] = useState('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(false);

  // Inline Top Fitment Filter Bar State (Brand -> Model -> Filter Compatible Kits)
  const [fitBrand, setFitBrand] = useState('Kubota');
  const [fitModel, setFitModel] = useState('');
  const [appliedFitment, setAppliedFitment] = useState(null); // { brand, model } | null

  useEffect(() => {
    setSelectedBrands(
      activeFilters?.brand && activeFilters.brand !== 'All' ? [activeFilters.brand] : []
    );
    setSelectedCategories(
      activeFilters?.category && activeFilters.category !== 'All'
        ? [activeFilters.category]
        : []
    );
  }, [activeFilters?.brand, activeFilters?.category]);

  const activeFitmentRows = useMemo(
    () => fitmentRows.filter((r) => r.status !== 'Inactive'),
    [fitmentRows]
  );

  const fitmentModelsForBrand = useMemo(() => {
    return activeFitmentRows
      .filter((r) => r.brand === fitBrand)
      .sort((a, b) => a.model.localeCompare(b.model));
  }, [activeFitmentRows, fitBrand]);

  const matchedFitmentRow = useMemo(() => {
    if (!appliedFitment?.brand || !appliedFitment?.model) return null;
    return (
      activeFitmentRows.find(
        (r) => r.brand === appliedFitment.brand && r.model === appliedFitment.model
      ) || null
    );
  }, [activeFitmentRows, appliedFitment]);

  const matchedFitmentKit = useMemo(
    () => (matchedFitmentRow ? resolveKitForRow(matchedFitmentRow) : null),
    [matchedFitmentRow, resolveKitForRow]
  );

  // Dynamic Facet Counts derived from live store products
  const brandFacets = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (!p.brand) return;
      map.set(p.brand, (map.get(p.brand) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [products]);

  const categoryFacets = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (!p.category) return;
      map.set(p.category, (map.get(p.category) || 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [products]);

  const finishCounts = useMemo(() => {
    const counts = {};
    products.forEach((p) => {
      const f = getProductFinishLabel(p);
      counts[f] = (counts[f] || 0) + 1;
    });
    return counts;
  }, [products]);

  const toggleInArray = (setter, value) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const handleResetAll = () => {
    setSelectedBrands([]);
    setSelectedCategories([]);
    setSelectedFinishes([]);
    setPriceBucket('all');
    setInStockOnly(false);
    setOnSaleOnly(false);
    setFitModel('');
    setAppliedFitment(null);
    onClearFilters?.();
  };

  const handleApplyFitmentFilter = (e) => {
    e.preventDefault();
    if (!fitBrand) return;
    const chosenModel = fitModel || fitmentModelsForBrand[0]?.model || '';
    if (!chosenModel) return;
    setFitModel(chosenModel);
    setAppliedFitment({ brand: fitBrand, model: chosenModel });
  };

  const handleClearFitmentFilter = () => {
    setFitModel('');
    setAppliedFitment(null);
  };

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedBrands.length > 0) {
      list = list.filter((p) => selectedBrands.includes(p.brand));
    }
    if (selectedCategories.length > 0) {
      list = list.filter(
        (p) =>
          selectedCategories.includes(p.category) ||
          selectedCategories.includes(p.subCategory)
      );
    }
    if (selectedFinishes.length > 0) {
      list = list.filter((p) => selectedFinishes.includes(getProductFinishLabel(p)));
    }
    if (priceBucket !== 'all') {
      list = list.filter((p) => {
        if (p.salePrice === null || p.salePrice === undefined) return false;
        const price = Number(p.salePrice);
        if (priceBucket === 'under-150') return price < 150;
        if (priceBucket === '150-400') return price >= 150 && price <= 400;
        if (priceBucket === '400-600') return price > 400 && price <= 600;
        if (priceBucket === '600-plus') return price > 600;
        return true;
      });
    }
    if (inStockOnly) {
      list = list.filter((p) => {
        const status = p.stockStatus || 'In Stock';
        return status !== 'Out of Stock' && status !== 'Made to Order';
      });
    }
    if (onSaleOnly) {
      list = list.filter((p) => Boolean(p.onSale));
    }

    if (matchedFitmentRow) {
      const seriesPrefix = String(matchedFitmentRow.series || '')
        .split(' ')[0]
        .toLowerCase();
      list = list.filter((p) => {
        if (matchedFitmentKit?.catalogProductId && p.id === matchedFitmentKit.catalogProductId) {
          return true;
        }
        if (p.brand === matchedFitmentRow.brand) {
          if (p.category !== 'Canopies') return true;
          const pNameLower = String(p.name || '').toLowerCase();
          if (seriesPrefix && pNameLower.includes(seriesPrefix)) return true;
          if (pNameLower.includes('top mount')) return true;
          return false;
        }
        return false;
      });
    }

    switch (sortBy) {
      case 'popularity':
        list.sort((a, b) => (b.featuredOnHome ? 1 : 0) - (a.featuredOnHome ? 1 : 0));
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      case 'latest':
        list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
        break;
      case 'price-asc':
        list.sort((a, b) => (a.salePrice ?? 99999) - (b.salePrice ?? 99999));
        break;
      case 'price-desc':
        list.sort((a, b) => (b.salePrice ?? -1) - (a.salePrice ?? -1));
        break;
      default:
        break;
    }
    return list;
  }, [
    products,
    selectedBrands,
    selectedCategories,
    selectedFinishes,
    priceBucket,
    inStockOnly,
    onSaleOnly,
    matchedFitmentRow,
    matchedFitmentKit,
    sortBy,
  ]);

  const visibleProducts = filteredProducts.slice(0, perPage);
  useScrollReveal([visibleProducts.length, sortBy, perPage, appliedFitment], gridRef);
  const activeFacetCount =
    selectedBrands.length +
    selectedCategories.length +
    selectedFinishes.length +
    (priceBucket !== 'all' ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (onSaleOnly ? 1 : 0) +
    (appliedFitment ? 1 : 0);

  return (
    <main className="bg-white pb-16">
      {/* Page Header Banner */}
      <div className="bg-[#29512F] py-10 text-white">
        <div className="tc-container">
          <h1 className="font-poppins-serif text-[32px] font-semibold uppercase tracking-wide">
            Shop
          </h1>
          <p className="mt-1 text-[14px] text-white/80">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer hover:underline"
            >
              Home
            </button>{' '}
            &gt; Shop
          </p>
        </div>
      </div>

      {/* Hybrid D2C + Partner Pro Banner */}
      <div className="border-b border-[#EAEAEA] bg-[#F8FAF8] py-2.5 text-[12px]">
        <div className="tc-container flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[#444444]">
            Direct owner checkout · 30-second ROPS fitment check · 4-payment financing on orders $100+
          </span>
          {dealerSession ? (
            <button
              type="button"
              onClick={() => onNavigate('dealer-portal')}
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#005829] hover:underline"
            >
              <Building2 className="h-3.5 w-3.5" />
              Partner Pricing Active: {dealerSession.dealershipName} ({dealerSession.discountPercent}% Off) →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('dealer-portal')}
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#29512F] hover:underline"
            >
              <Building2 className="h-3.5 w-3.5" />
              Dealer or Fleet Buyer? Login for Wholesale &amp; NET-30 →
            </button>
          )}
        </div>
      </div>

      <div className="tc-container pt-6">
        {/* Inline Compact Top Fitment Filter Bar (#meili-fitment-bar style) */}
        <form
          onSubmit={handleApplyFitmentFilter}
          className="mb-6 flex flex-col gap-3 rounded-lg border border-[#D8E5DA] bg-[#F4F8F4] p-3.5 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="flex items-center gap-2 text-[13px] font-bold text-[#122014]">
            <Compass className="h-4 w-4 shrink-0 text-[#005829]" />
            <span>Quick Fitment Filter:</span>
          </div>

          <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3 lg:max-w-[780px]">
            <select
              value={fitBrand}
              onChange={(e) => {
                setFitBrand(e.target.value);
                setFitModel('');
              }}
              aria-label="Filter by tractor or mower brand"
              className="rounded border border-[#C8D6CA] bg-white px-3 py-2 text-[13px] font-medium text-[#122014] focus:border-[#29512F] focus:outline-none"
            >
              {brandOrder
                .filter((b) => Boolean(brands[b]))
                .map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
            </select>

            <select
              value={fitModel}
              onChange={(e) => setFitModel(e.target.value)}
              aria-label="Filter by tractor or mower model"
              className="rounded border border-[#C8D6CA] bg-white px-3 py-2 text-[13px] font-medium text-[#122014] focus:border-[#29512F] focus:outline-none"
            >
              <option value="">
                Select {fitBrand} Model ({fitmentModelsForBrand.length})
              </option>
              {fitmentModelsForBrand.map((row) => (
                <option key={row.id || row.model} value={row.model}>
                  {row.model} ({row.series})
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 cursor-pointer rounded-[4px] bg-[#005829] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#29512F]"
              >
                Filter Compatible Kits
              </button>
              {appliedFitment && (
                <button
                  type="button"
                  onClick={handleClearFitmentFilter}
                  title="Clear model filter"
                  className="cursor-pointer rounded-[4px] border border-[#DADADA] bg-white px-3 py-2 text-[12px] font-semibold text-[#444444] hover:border-[#29512F]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Responsive 2-Column Faceted Layout (260px Sidebar + 1fr Grid) */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
          {/* Left Faceted Filter Sidebar */}
          <aside className="space-y-4">
            {/* Mobile Collapsible Sidebar Trigger */}
            <div className="flex items-center justify-between lg:hidden">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen((prev) => !prev)}
                aria-expanded={mobileSidebarOpen}
                className="flex w-full cursor-pointer items-center justify-between rounded border border-[#DADADA] bg-[#F8FAF8] px-4 py-2.5 text-[14px] font-semibold text-[#122014]"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#29512F]" />
                  <span>
                    Filter Catalog {activeFacetCount > 0 ? `(${activeFacetCount})` : ''}
                  </span>
                </span>
                <span className="text-[12px] text-[#29512F]">
                  {mobileSidebarOpen ? 'Hide' : 'Show'}
                </span>
              </button>
            </div>

            <div
              className={`${
                mobileSidebarOpen ? 'block' : 'hidden'
              } space-y-5 rounded-lg border border-[#EAEAEA] bg-[#FAFAFA] p-4 lg:block`}
            >
              <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-2.5">
                <h2 className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wider text-[#29512F]">
                  <Filter className="h-3.5 w-3.5" />
                  <span>Filter By</span>
                </h2>
                {activeFacetCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="cursor-pointer text-[12px] font-semibold text-[#005829] hover:underline"
                  >
                    Reset ({activeFacetCount})
                  </button>
                )}
              </div>

              {/* Facet: Brand */}
              <div>
                <h3 className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#122014]">
                  Brand
                </h3>
                <div className="space-y-1.5">
                  {brandFacets.map(({ name, count }) => {
                    const checked = selectedBrands.includes(name);
                    return (
                      <label
                        key={name}
                        className="flex cursor-pointer items-center justify-between text-[13px] text-[#444444] hover:text-[#122014]"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleInArray(setSelectedBrands, name)}
                            className="h-4 w-4 accent-[#005829]"
                          />
                          <span className={checked ? 'font-semibold text-[#122014]' : ''}>
                            {name}
                          </span>
                        </span>
                        <span className="text-[11px] text-[#69727D]">{count}</span>
                      </label>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('brands')}
                  className="mt-2 cursor-pointer text-[11px] font-semibold text-[#005829] hover:underline"
                >
                  Browse All 11 Fitment Brands →
                </button>
              </div>

              {/* Facet: Category */}
              <div className="border-t border-[#EAEAEA] pt-4">
                <h3 className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#122014]">
                  Category
                </h3>
                <div className="space-y-1.5">
                  {categoryFacets.map(({ name, count }) => {
                    const checked = selectedCategories.includes(name);
                    return (
                      <label
                        key={name}
                        className="flex cursor-pointer items-center justify-between text-[13px] text-[#444444] hover:text-[#122014]"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleInArray(setSelectedCategories, name)}
                            className="h-4 w-4 accent-[#005829]"
                          />
                          <span className={checked ? 'font-semibold text-[#122014]' : ''}>
                            {name}
                          </span>
                        </span>
                        <span className="text-[11px] text-[#69727D]">{count}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Facet: Color Finish */}
              <div className="border-t border-[#EAEAEA] pt-4">
                <h3 className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#122014]">
                  Color Finish
                </h3>
                <div className="space-y-1.5">
                  {FINISH_OPTIONS.map(({ label, swatch }) => {
                    const checked = selectedFinishes.includes(label);
                    const count = finishCounts[label] || 0;
                    return (
                      <label
                        key={label}
                        className="flex cursor-pointer items-center justify-between text-[13px] text-[#444444] hover:text-[#122014]"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleInArray(setSelectedFinishes, label)}
                            className="h-4 w-4 accent-[#005829]"
                          />
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                            style={{ backgroundColor: swatch }}
                          />
                          <span className={checked ? 'font-semibold text-[#122014]' : ''}>
                            {label}
                          </span>
                        </span>
                        <span className="text-[11px] text-[#69727D]">{count}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Facet: Price Range */}
              <div className="border-t border-[#EAEAEA] pt-4">
                <h3 className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#122014]">
                  Price Range
                </h3>
                <div className="space-y-1.5">
                  {PRICE_BUCKETS.map((bucket) => (
                    <label
                      key={bucket.id}
                      className="flex cursor-pointer items-center gap-2 text-[13px] text-[#444444] hover:text-[#122014]"
                    >
                      <input
                        type="radio"
                        name="shop-price-bucket"
                        checked={priceBucket === bucket.id}
                        onChange={() => setPriceBucket(bucket.id)}
                        className="h-4 w-4 accent-[#005829]"
                      />
                      <span
                        className={
                          priceBucket === bucket.id ? 'font-semibold text-[#122014]' : ''
                        }
                      >
                        {bucket.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Facet: Availability */}
              <div className="border-t border-[#EAEAEA] pt-4">
                <h3 className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#122014]">
                  Availability
                </h3>
                <div className="space-y-1.5">
                  <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#444444] hover:text-[#122014]">
                    <input
                      type="checkbox"
                      checked={inStockOnly}
                      onChange={(e) => setInStockOnly(e.target.checked)}
                      className="h-4 w-4 accent-[#005829]"
                    />
                    <span>In Stock / Quick Ship</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#444444] hover:text-[#122014]">
                    <input
                      type="checkbox"
                      checked={onSaleOnly}
                      onChange={(e) => setOnSaleOnly(e.target.checked)}
                      className="h-4 w-4 accent-[#005829]"
                    />
                    <span>On Sale Only</span>
                  </label>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Results Column */}
          <div>
            {/* Matched Model Fitment Kit Banner (when inline fitment bar is applied) */}
            {matchedFitmentRow && matchedFitmentKit && (
              <div className="mb-6 flex flex-col justify-between gap-4 rounded-lg border-2 border-[#005829]/30 bg-[#F7FAF7] p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <img
                    src={matchedFitmentKit.image}
                    alt={matchedFitmentKit.title}
                    className="h-16 w-20 shrink-0 rounded border border-[#DADADA] bg-white object-contain p-1"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-[#E6F4EA] px-2 py-0.5 text-[11px] font-bold text-[#005829]">
                        <CheckCircle2 className="h-3 w-3" />
                        Matched Fitment Kit
                      </span>
                      <span className="font-mono text-[11px] text-[#69727D]">
                        {matchedFitmentKit.sku}
                      </span>
                    </div>
                    <h2 className="mt-1 text-[16px] font-bold text-[#122014]">
                      {matchedFitmentRow.brand} {matchedFitmentRow.model} ({matchedFitmentRow.series}) —{' '}
                      {matchedFitmentKit.title}
                    </h2>
                    <p className="text-[12px] text-[#444444]">
                      {matchedFitmentKit.plainDescription}
                      {matchedFitmentKit.price > 0
                        ? ` · $${(dealerSession
                            ? getDealerPrice(matchedFitmentKit.price)
                            : matchedFitmentKit.price
                          ).toFixed(2)}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {matchedFitmentKit.price > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onAddToCart(
                          {
                            id: matchedFitmentKit.catalogProductId || matchedFitmentKit.sku,
                            kitSku: matchedFitmentKit.sku,
                            fitmentRowId: matchedFitmentRow.id,
                            name: `${matchedFitmentRow.brand} ${matchedFitmentRow.model} Canopy Kit (${matchedFitmentKit.sku})`,
                            brand: matchedFitmentRow.brand,
                            category: 'Canopies',
                            salePrice: matchedFitmentKit.price,
                            regularPrice: matchedFitmentKit.price,
                            image: matchedFitmentKit.image,
                            fitmentContext: `${matchedFitmentRow.brand} ${matchedFitmentRow.model} (${matchedFitmentRow.series})`,
                          },
                          1
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[#005829] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#29512F]"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      <span>Add Kit to Cart</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('model', {
                        brand: matchedFitmentRow.brand,
                        model: matchedFitmentRow.model,
                      })
                    }
                    className="cursor-pointer rounded-[4px] border border-[#29512F] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#29512F] hover:bg-[#EEF6EF]"
                  >
                    Open {matchedFitmentRow.model} Page →
                  </button>
                </div>
              </div>
            )}

            {/* Top Toolbar: Show 12 / 15 / 30 + Active Filter Chips + Sorting */}
            <div className="mb-6 flex flex-col items-start justify-between gap-4 border-b border-[#DADADA] pb-4 sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-2.5 text-[14px] text-[#444444]">
                <span className="font-medium">Show:</span>
                {[12, 15, 30].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setPerPage(num)}
                    className={`cursor-pointer px-2 py-0.5 transition-colors ${
                      perPage === num
                        ? 'font-semibold text-[#29512F] underline underline-offset-4'
                        : 'text-[#69727D] hover:text-black'
                    }`}
                  >
                    {num}
                  </button>
                ))}

                {activeFacetCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="ml-1 inline-flex cursor-pointer items-center gap-1.5 rounded bg-[#F4F4F4] px-2.5 py-1 text-[12px] font-semibold text-[#122014] hover:bg-[#EAEAEA]"
                  >
                    <span>Clear {activeFacetCount} filter(s)</span>
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[13px] text-[#69727D]">
                  Showing {visibleProducts.length} of {filteredProducts.length} results
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Shop product sorting"
                  className="border border-[#DADADA] bg-white px-3 py-2 text-[14px] text-[#122014] focus:border-[#29512F] focus:outline-none"
                >
                  <option value="default">Default sorting</option>
                  <option value="popularity">Sort by popularity</option>
                  <option value="rating">Sort by average rating</option>
                  <option value="latest">Sort by latest</option>
                  <option value="price-asc">Sort by price: low to high</option>
                  <option value="price-desc">Sort by price: high to low</option>
                </select>
              </div>
            </div>

            {/* Product Grid using Shared ProductCard */}
            {visibleProducts.length === 0 ? (
              <div className="rounded border border-[#DADADA] bg-[#F4F4F4] p-12 text-center">
                <p className="text-[16px] font-medium text-[#122014]">
                  No storefront catalog cards matched that exact combination.
                </p>
                {matchedFitmentRow && (
                  <p className="mt-2 text-[13px] text-[#444444]">
                    Use the matched kit banner above or open the{' '}
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('model', {
                          brand: matchedFitmentRow.brand,
                          model: matchedFitmentRow.model,
                        })
                      }
                      className="cursor-pointer font-semibold text-[#005829] underline"
                    >
                      {matchedFitmentRow.brand} {matchedFitmentRow.model} Fitment Page
                    </button>
                    .
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="mt-4 cursor-pointer rounded-[3px] bg-[#005829] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#29512F]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div ref={gridRef} className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="shop"
                    onSelect={onSelectProduct}
                    onAddToCart={onAddToCart}
                    onQuickView={onQuickView}
                    isWished={wishlistIds.includes(product.id)}
                    onToggleWishlist={onToggleWishlist}
                    className={`tc-reveal tc-reveal-d${(idx % 3) + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
