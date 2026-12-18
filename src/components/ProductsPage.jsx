import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Grid,
  Layers,
  List,
  PlayCircle,
  Search,
  Tag,
  X,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';
import { slugify } from '../data/fitmentDatabase';
import { sanitizeEmbedUrl } from '../utils/urlSafety';

const FALLBACK_DESCRIPTIONS = {
  'chain-saw-holder':
    'Heavy-duty steel ROPS/canopy-mounted chainsaw carrier designed to keep saws secure and accessible in forestry and property maintenance.',
  clamps:
    'Quick-release vibration-damping ROPS mounting clamps engineered for fast, tool-free canopy installation and removal.',
  'fire-hydrant-holder':
    'High-visibility bracket mount built to keep fire suppression gear within immediate reach on compact tractors and utility vehicles.',
};

function getProductOverview(product) {
  if (!product) return '';
  if (product.shortDesc && product.shortDesc.trim()) return product.shortDesc.trim();
  if (product.descriptionTab && product.descriptionTab.trim()) {
    return product.descriptionTab.trim();
  }
  return (
    FALLBACK_DESCRIPTIONS[product.id] ||
    `Engineered ${product.category.toLowerCase()} built for durability and clean integration with ${product.brand} equipment.`
  );
}

function getMatchingModels(product, fitmentRows) {
  if (!product || !Array.isArray(fitmentRows)) return [];
  const nameLower = product.name.toLowerCase();
  const brandRows = fitmentRows.filter((r) => r.brand === product.brand);

  // Match explicit series identifiers in the product title
  const tokens = ['bx series', 'lx series', 'b series', 'l series', 'rtv-x1140', 'rtv-x', 'rtv-400', 'rz'];
  const hit = tokens.find((t) => nameLower.includes(t));
  if (!hit) return [];

  return brandRows
    .filter((r) => {
      const s = r.series.toLowerCase();
      const m = r.model.toLowerCase();
      if (hit === 'b series') return s.includes('b series') && !s.includes('bx');
      if (hit === 'l series') return s.includes('l series') && !s.includes('lx');
      return s.includes(hit) || m.includes(hit);
    })
    .slice(0, 6);
}

/**
 * Clean, distraction-free Product Info Modal presenting essential specs, gallery zoom,
 * installation video (if available), and model compatibility without Shop/cart clutter.
 */
function ProductInfoModal({
  product,
  brandConfig,
  fitmentRows,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}) {
  const [activeThumb, setActiveThumb] = useState(0);
  const [mediaMode, setMediaMode] = useState('photo');
  const [zoomPos, setZoomPos] = useState(null);

  useEffect(() => {
    setActiveThumb(0);
    setMediaMode('photo');
    setZoomPos(null);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasPrev) onPrev();
      if (e.key === 'ArrowRight' && hasNext) onNext();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose, onPrev, onNext, hasPrev, hasNext]);

  if (!product) return null;

  const gallery =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [product.image];
  const currentImg = gallery[activeThumb] || product.image;
  const overview = getProductOverview(product);
  const matchingModels = getMatchingModels(product, fitmentRows);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div
        className="tc-animate-fade-up relative flex max-h-[92vh] w-full max-w-[880px] flex-col overflow-hidden rounded-[10px] border border-[#DADADA] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product info"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#DADADA] bg-white text-[#122014] shadow-xs transition-colors hover:bg-[#29512F] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12">
          {/* Left Visual Stage */}
          <div className="flex flex-col justify-between border-b border-[#EEF1EE] bg-[#F7F9F7] p-6 md:col-span-5 md:border-b-0 md:border-r">
            <div>
              {product.videoUrl && (
                <div className="mb-3 inline-flex rounded-md border border-[#DADADA] bg-white p-0.5 text-[12px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMediaMode('photo')}
                    className={`cursor-pointer rounded px-3 py-1 transition-colors ${
                      mediaMode === 'photo'
                        ? 'bg-[#29512F] text-white'
                        : 'text-[#444444] hover:text-[#122014]'
                    }`}
                  >
                    Photos
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaMode('video')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded px-3 py-1 transition-colors ${
                      mediaMode === 'video'
                        ? 'bg-[#29512F] text-white'
                        : 'text-[#444444] hover:text-[#122014]'
                    }`}
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    Video
                  </button>
                </div>
              )}

              {mediaMode === 'video' && sanitizeEmbedUrl(product.videoUrl) ? (
                <div className="aspect-[4/3] w-full overflow-hidden rounded-[6px] border border-[#DADADA] bg-black">
                  <iframe
                    src={sanitizeEmbedUrl(product.videoUrl)}
                    title={product.videoTitle || product.name}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div
                  className="group relative aspect-[4/3] w-full cursor-crosshair overflow-hidden rounded-[6px] border border-[#E2E6E3] bg-white p-2"
                  onMouseMove={handleMouseMove}
                  onMouseLeave={() => setZoomPos(null)}
                >
                  <ProductVisual
                    product={product}
                    src={currentImg}
                    fit="contain"
                    className="h-full w-full transition-transform duration-150"
                  />
                  {zoomPos && (
                    <div
                      className="pointer-events-none absolute inset-0 hidden bg-white bg-no-repeat md:block"
                      style={{
                        backgroundImage: `url('${currentImg}')`,
                        backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
                        backgroundSize: '185%',
                      }}
                    />
                  )}
                  <span className="pointer-events-none absolute bottom-2 right-2 hidden items-center gap-1 rounded bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white md:inline-flex">
                    <ZoomIn className="h-3 w-3" /> Hover to zoom
                  </span>
                </div>
              )}

              {mediaMode === 'photo' && gallery.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {gallery.map((imgSrc, idx) => (
                    <button
                      key={`${imgSrc}-${idx}`}
                      type="button"
                      onClick={() => setActiveThumb(idx)}
                      className={`aspect-[4/3] cursor-pointer overflow-hidden rounded border-2 bg-white p-1 transition-all ${
                        activeThumb === idx
                          ? 'border-[#29512F]'
                          : 'border-[#DADADA] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <ProductVisual
                        product={product}
                        src={imgSrc}
                        fit="contain"
                        className="h-full w-full"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Physical Specs Summary Card */}
            {(product.weight || product.dimensions || product.colors) && (
              <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-[6px] border border-[#E2E6E3] bg-white p-3 text-[12px]">
                {product.dimensions && (
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#69727D]">
                      Dimensions
                    </span>
                    <span className="font-semibold text-[#122014]">
                      {product.dimensions}
                    </span>
                  </div>
                )}
                {product.weight && (
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#69727D]">
                      Weight
                    </span>
                    <span className="font-semibold text-[#122014]">
                      {product.weight}
                    </span>
                  </div>
                )}
                {product.colors && product.colors.length > 0 && (
                  <div className="col-span-2">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#69727D]">
                      Available Finishes
                    </span>
                    <span className="font-semibold text-[#122014]">
                      {product.colors.join(', ')}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Essential Information Column */}
          <div className="flex flex-col justify-between p-6 md:col-span-7 md:p-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 pr-10">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F6F2] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#29512F]">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: brandConfig?.accentHex || '#29512F',
                    }}
                  />
                  {product.brand}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#DADADA] bg-white px-3 py-1 text-[11px] font-semibold text-[#444444]">
                  <Tag className="h-3 w-3" />
                  {product.category}
                </span>
                {product.subCategory && (
                  <span className="rounded-full bg-[#F4F4F4] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#69727D]">
                    {product.subCategory}
                  </span>
                )}
              </div>

              <h2 className="font-poppins-serif mt-3 text-[24px] font-semibold leading-snug text-[#122014] sm:text-[26px]">
                {product.name}
              </h2>

              <p className="mt-3 text-[14px] leading-[1.68] text-[#444444]">
                {overview}
              </p>

              {product.specs && product.specs.length > 0 && (
                <div className="mt-5 border-t border-[#EEF1EE] pt-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#29512F]">
                    Key Specifications &amp; Features
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {product.specs.map((spec) => (
                      <li
                        key={spec}
                        className="flex items-start gap-2 text-[13px] text-[#122014]"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#005829]" />
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {matchingModels.length > 0 && (
                <div className="mt-5 border-t border-[#EEF1EE] pt-4">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                    Representative Equipment Models
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {matchingModels.map((m) => (
                      <span
                        key={m.id}
                        className="rounded border border-[#E2E6E3] bg-[#F8FAF8] px-2.5 py-1 text-[11px] font-semibold text-[#122014]"
                      >
                        {m.brand} {m.model}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Prev / Next / Close Bar */}
        <div className="flex items-center justify-between border-t border-[#EAEAEA] bg-[#FAFAFA] px-6 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={onPrev}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DADADA] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#122014] transition-colors hover:border-[#29512F] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={onNext}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DADADA] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#122014] transition-colors hover:border-[#29512F] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-[4px] bg-[#29512F] px-5 py-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#005829]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Researched Product Showcase Page:
 * - Segregates catalog products cleanly by Brand section as the user scrolls
 * - Includes sticky Scroll-Spy brand bar, category filter, quick search, and Grid/List toggle
 * - Uses dual-image hover swap and exposes critical spec attributes without Shop cart/pricing clutter
 * - Clicking any product opens ProductInfoModal with concise key information
 */
export default function ProductsPage({
  initialCategory = 'All',
  onClearCategory,
  onNavigate,
}) {
  const { products, brands, brandOrder, fitmentRows } = useStore();
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [activeBrandAnchor, setActiveBrandAnchor] = useState(null);
  const [activeProductId, setActiveProductId] = useState(null);
  const sectionRefs = useRef(new Map());

  useEffect(() => {
    setSelectedCategory(initialCategory || 'All');
  }, [initialCategory]);

  const availableCategories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (
        selectedCategory !== 'All' &&
        p.category !== selectedCategory &&
        p.subCategory !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.shortDesc || '').toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const brandSections = useMemo(() => {
    const grouped = new Map();
    brandOrder.forEach((b) => grouped.set(b, []));
    filteredProducts.forEach((p) => {
      const key = p.brand || 'Other';
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(p);
    });

    return Array.from(grouped.entries())
      .filter(([, items]) => items.length > 0)
      .map(([brandName, items]) => ({
        brandName,
        config: brands[brandName] || {
          name: brandName,
          accentHex: '#29512F',
          tagline: `${brandName} Canopies & Equipment Accessories`,
        },
        items,
        anchorId: `brand-products-${slugify(brandName)}`,
      }));
  }, [filteredProducts, brands, brandOrder]);

  // Flat list in display order for Prev/Next stepping inside the info modal
  const orderedProducts = useMemo(
    () => brandSections.flatMap((sec) => sec.items),
    [brandSections]
  );

  const activeIdx = useMemo(
    () => orderedProducts.findIndex((p) => p.id === activeProductId),
    [orderedProducts, activeProductId]
  );
  const activeProduct = activeIdx >= 0 ? orderedProducts[activeIdx] : null;

  // Scroll-Spy highlighting for the active visible Brand section
  useEffect(() => {
    if (brandSections.length === 0) return undefined;
    setActiveBrandAnchor((prev) =>
      brandSections.some((s) => s.anchorId === prev)
        ? prev
        : brandSections[0].anchorId
    );

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveBrandAnchor(visible[0].target.id);
        }
      },
      { rootMargin: '-120px 0px -55% 0px', threshold: 0.05 }
    );

    sectionRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [brandSections]);

  const jumpToBrand = (anchorId) => {
    setActiveBrandAnchor(anchorId);
    const el = document.getElementById(anchorId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <main className="bg-white pb-16">
      {/* Editorial Product Hero */}
      <section className="relative overflow-hidden bg-[#1D3B22] py-12 text-white">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: "url('/assets/images/hero-slide-2.jpeg')",
            backgroundPosition: 'center',
            backgroundSize: 'cover',
          }}
        />
        <div className="tc-container relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-[820px]">
            <nav className="mb-2 flex items-center gap-1.5 text-[13px] text-white/80">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="cursor-pointer hover:text-white hover:underline"
              >
                Home
              </button>
              <span>&gt;</span>
              <span className="font-medium text-white">Products</span>
              {selectedCategory !== 'All' && (
                <>
                  <span>&gt;</span>
                  <span className="font-medium text-white">{selectedCategory}</span>
                </>
              )}
            </nav>

            <h1 className="font-poppins-serif text-[32px] font-semibold uppercase tracking-wide sm:text-[38px]">
              Products By Brand
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-white/90">
              Explore aluminum tractor canopies, ROPS mounting brackets, and equipment accessories grouped by brand as you scroll. Select any product for specifications and compatibility highlights.
            </p>
          </div>

          <div className="relative w-full lg:w-[320px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#69727D]" />
            <input
              type="text"
              placeholder="Search products, brands, specs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
              className="min-h-[44px] w-full rounded-[4px] border border-white/25 bg-white pl-10 pr-9 text-[13px] text-[#122014] shadow-md placeholder:text-[#69727D] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#69727D] hover:text-[#122014]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Sticky Brand Scroll-Spy & Filter Bar */}
      <section className="sticky top-0 z-20 border-b border-[#E5E8E5] bg-[#F8FAF8]/95 py-3.5 backdrop-blur-xs">
        <div className="tc-container flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Scroll-Spy Brand Jump Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
              <Layers className="h-3.5 w-3.5" /> Brands:
            </span>
            {brandSections.map((sec) => {
              const isActive = activeBrandAnchor === sec.anchorId;
              return (
                <button
                  key={sec.brandName}
                  type="button"
                  onClick={() => jumpToBrand(sec.anchorId)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1 text-[12px] font-semibold transition-all ${
                    isActive
                      ? 'border-[#29512F] bg-[#29512F] text-white shadow-2xs'
                      : 'border-[#DADADA] bg-white text-[#122014] hover:border-[#29512F] hover:text-[#29512F]'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full border border-white/40"
                    style={{ backgroundColor: sec.config.accentHex }}
                  />
                  {sec.brandName}
                </button>
              );
            })}
          </div>

          {/* Category Filter + Grid/List Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => {
                const next = e.target.value;
                setSelectedCategory(next);
                if (next === 'All' && onClearCategory) onClearCategory();
              }}
              className="rounded-[4px] border border-[#DADADA] bg-white px-3 py-1.5 text-[13px] font-medium text-[#122014] focus:border-[#29512F] focus:outline-none"
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-[4px] border border-[#DADADA] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="Grid view"
                aria-label="Grid view"
                className={`cursor-pointer rounded p-1.5 transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#29512F] text-white'
                    : 'text-[#69727D] hover:text-[#122014]'
                }`}
              >
                <Grid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title="List view"
                aria-label="List view"
                className={`cursor-pointer rounded p-1.5 transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[#29512F] text-white'
                    : 'text-[#69727D] hover:text-[#122014]'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Brand-Segregated Scroll Showcase */}
      <div className="tc-container space-y-16 pt-10">
        {brandSections.length === 0 ? (
          <div className="rounded-[8px] border border-[#DADADA] bg-[#F8FAF8] p-12 text-center">
            <p className="text-[15px] font-medium text-[#122014]">
              No products matched your current filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
                if (onClearCategory) onClearCategory();
              }}
              className="mt-4 cursor-pointer rounded-[4px] bg-[#005829] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#29512F]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          brandSections.map((sec) => (
            <section
              key={sec.brandName}
              id={sec.anchorId}
              ref={(el) => {
                if (el) sectionRefs.current.set(sec.anchorId, el);
                else sectionRefs.current.delete(sec.anchorId);
              }}
              className="scroll-mt-24"
            >
              {/* Brand Divider Banner */}
              <div className="mb-7 flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#EAEAEA] pb-3.5">
                <div className="flex items-center gap-3.5">
                  <span
                    className="h-8 w-2 rounded-full"
                    style={{ backgroundColor: sec.config.accentHex }}
                  />
                  <div>
                    <h2 className="font-poppins-serif text-[26px] font-semibold leading-tight text-[#122014]">
                      {sec.brandName}
                    </h2>
                    {sec.config.tagline && (
                      <p className="mt-0.5 text-[13px] text-[#69727D]">
                        {sec.config.tagline}
                      </p>
                    )}
                  </div>
                </div>
                <span className="rounded-full bg-[#F4F6F4] px-3 py-1 text-[12px] font-semibold text-[#29512F]">
                  {sec.items.length} Product{sec.items.length === 1 ? '' : 's'}
                </span>
              </div>

              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {sec.items.map((product) => {
                    const altImg =
                      product.gallery && product.gallery.length > 1
                        ? product.gallery.find((g) => g !== product.image)
                        : null;
                    const overview = getProductOverview(product);

                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => setActiveProductId(product.id)}
                        className="group flex cursor-pointer flex-col overflow-hidden rounded-[8px] border border-[#E5E8E5] bg-white text-left transition-all duration-300 hover:-translate-y-1 hover:border-[#29512F]/50 hover:shadow-xl"
                      >
                        {/* Dual-Image Hover Swap Container */}
                        <div className="relative aspect-[700/528] w-full overflow-hidden bg-white p-3">
                          {product.videoUrl && (
                            <span className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                              <PlayCircle className="h-3 w-3" /> Video
                            </span>
                          )}

                          <ProductVisual
                            product={product}
                            fit="contain"
                            className={`h-full w-full transition-all duration-500 ${
                              altImg
                                ? 'group-hover:scale-105 group-hover:opacity-0'
                                : 'group-hover:scale-105'
                            }`}
                          />

                          {altImg && (
                            <div className="pointer-events-none absolute inset-0 p-3 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
                              <ProductVisual
                                product={product}
                                src={altImg}
                                fit="contain"
                                className="h-full w-full scale-105"
                              />
                            </div>
                          )}
                        </div>

                        {/* Card Info Body */}
                        <div className="flex flex-1 flex-col justify-between border-t border-[#F0F2F0] bg-[#FAFBF9] p-5">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#29512F]">
                                {product.category}
                              </span>
                              {product.subCategory && (
                                <span className="rounded bg-[#EAEFEA] px-2 py-0.5 text-[10px] font-semibold text-[#444444]">
                                  {product.subCategory}
                                </span>
                              )}
                            </div>

                            <h3 className="mt-1.5 text-[18px] font-semibold leading-snug text-[#122014] transition-colors group-hover:text-[#005829]">
                              {product.name}
                            </h3>

                            <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#555555]">
                              {overview}
                            </p>
                          </div>

                          <div className="mt-4">
                            {(product.dimensions || product.weight || (product.specs && product.specs.length > 0)) && (
                              <div className="mb-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-[#444444]">
                                {product.dimensions && (
                                  <span className="rounded border border-[#E2E6E3] bg-white px-2 py-0.5">
                                    {product.dimensions}
                                  </span>
                                )}
                                {product.weight && (
                                  <span className="rounded border border-[#E2E6E3] bg-white px-2 py-0.5">
                                    {product.weight}
                                  </span>
                                )}
                                {product.specs && product.specs.length > 0 && (
                                  <span className="rounded border border-[#E2E6E3] bg-white px-2 py-0.5">
                                    {product.specs.length} key specs
                                  </span>
                                )}
                              </div>
                            )}

                            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#005829] group-hover:underline">
                              View Product Details <ChevronRight className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  {sec.items.map((product) => {
                    const overview = getProductOverview(product);
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => setActiveProductId(product.id)}
                        className="group flex w-full cursor-pointer flex-col gap-4 rounded-[8px] border border-[#E5E8E5] bg-white p-4 text-left transition-all hover:border-[#29512F]/50 hover:shadow-md sm:flex-row sm:items-center"
                      >
                        <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded bg-[#F8FAF8] p-2 sm:w-[190px]">
                          <ProductVisual
                            product={product}
                            fit="contain"
                            className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#29512F]">
                              {product.category}
                            </span>
                            {product.subCategory && (
                              <span className="rounded bg-[#F0F2F0] px-2 py-0.5 text-[10px] font-semibold text-[#444444]">
                                {product.subCategory}
                              </span>
                            )}
                            {product.dimensions && (
                              <span className="rounded bg-[#F0F2F0] px-2 py-0.5 text-[10px] font-semibold text-[#444444]">
                                {product.dimensions}
                              </span>
                            )}
                            {product.weight && (
                              <span className="rounded bg-[#F0F2F0] px-2 py-0.5 text-[10px] font-semibold text-[#444444]">
                                {product.weight}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-1 text-[18px] font-semibold text-[#122014] group-hover:text-[#005829]">
                            {product.name}
                          </h3>
                          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#555555]">
                            {overview}
                          </p>
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[#29512F] px-3.5 py-2 text-[12px] font-semibold text-[#29512F] transition-colors group-hover:bg-[#29512F] group-hover:text-white">
                          View Info <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ))
        )}
      </div>

      {/* Focused Product Information Modal */}
      <ProductInfoModal
        product={activeProduct}
        brandConfig={activeProduct ? brands[activeProduct.brand] : null}
        fitmentRows={fitmentRows}
        onClose={() => setActiveProductId(null)}
        onPrev={() =>
          activeIdx > 0 && setActiveProductId(orderedProducts[activeIdx - 1].id)
        }
        onNext={() =>
          activeIdx >= 0 &&
          activeIdx < orderedProducts.length - 1 &&
          setActiveProductId(orderedProducts[activeIdx + 1].id)
        }
        hasPrev={activeIdx > 0}
        hasNext={activeIdx >= 0 && activeIdx < orderedProducts.length - 1}
      />
    </main>
  );
}
