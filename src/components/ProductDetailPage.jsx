import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Heart,
  Minus,
  Package,
  PlayCircle,
  Plus,
  ShieldCheck,
  Star,
  Truck,
  Wrench,
  ZoomIn,
  FileDown,
  Camera,
  MessageSquare,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';
import { openPrintableRopsWorksheet, openPrintableSpecSheet } from '../utils/printGuides';
import { sanitizeEmbedUrl } from '../utils/urlSafety';

const RECENTLY_VIEWED_KEY = 'tc_recently_viewed_v1';

const STOCK_BADGE_STYLES = {
  'In Stock': 'bg-[#E6F4EA] text-[#005829] border-[#005829]/25',
  'Low Stock': 'bg-amber-50 text-amber-800 border-amber-300',
  'Made to Order': 'bg-blue-50 text-blue-800 border-blue-200',
  'Out of Stock': 'bg-red-50 text-red-700 border-red-200',
};

function getMatchedFitmentRows(product, fitmentRows) {
  if (!product || !Array.isArray(fitmentRows)) return [];
  const nameLower = product.name.toLowerCase();
  const brandRows = fitmentRows.filter((r) => r.brand === product.brand);
  const tokens = [
    'bx series',
    'lx series',
    'b series',
    'l series',
    'rtv-x1140',
    'rtv-x',
    'rtv-400',
    'rz',
  ];
  const hit = tokens.find((t) => nameLower.includes(t));
  if (!hit) return brandRows.slice(0, 6);
  const matched = brandRows.filter((r) => {
    const s = r.series.toLowerCase();
    const m = r.model.toLowerCase();
    if (hit === 'b series') return s.includes('b series') && !s.includes('bx');
    if (hit === 'l series') return s.includes('l series') && !s.includes('lx');
    return s.includes(hit) || m.includes(hit);
  });
  return (matched.length > 0 ? matched : brandRows).slice(0, 8);
}

export default function ProductDetailPage({
  product,
  onSelectProduct,
  onAddToCart,
  onNavigate,
  wishlistIds,
  onToggleWishlist,
  onOpenEnquire,
  onOpenFitmentModal,
}) {
  const { products, fitmentRows, testimonials, dealerSession, getDealerPrice, recordSubmission } = useStore();
  const [qty, setQty] = useState(1);
  const [activeThumb, setActiveThumb] = useState(0);
  const [activeTab, setActiveTab] = useState('description');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [copiedSku, setCopiedSku] = useState(false);
  const [selectedColor, setSelectedColor] = useState('');
  const [zoomPos, setZoomPos] = useState(null);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState([]);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    mode: 'review',
    name: '',
    location: '',
    equipment: '',
    rating: 5,
    quote: '',
    photo: null,
  });

  useEffect(() => {
    if (!product) return;
    setActiveThumb(0);
    setQty(1);
    setActiveTab('description');
    setZoomPos(null);
    setSelectedColor(
      Array.isArray(product.colors) && product.colors.length > 0
        ? product.colors[0]
        : ''
    );

    try {
      const raw = window.localStorage.getItem(RECENTLY_VIEWED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(parsed) ? parsed : [];
      const next = [product.id, ...list.filter((id) => id !== product.id)].slice(0, 6);
      window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      setRecentlyViewedIds(next.filter((id) => id !== product.id));
    } catch {
      // ignore storage errors
    }
  }, [product?.id]);

  const matchedFitment = useMemo(
    () => getMatchedFitmentRows(product, fitmentRows),
    [product, fitmentRows]
  );

  const recentlyViewedProducts = useMemo(() => {
    return recentlyViewedIds
      .map((id) => products.find((p) => p.id === id))
      .filter(Boolean)
      .slice(0, 4);
  }, [recentlyViewedIds, products]);

  if (!product) return null;

  const isWished = wishlistIds.includes(product.id);
  const galleryList =
    product.gallery && product.gallery.length > 0 ? product.gallery : [product.image];
  const currentImg = galleryList[activeThumb] || galleryList[0];
  const partNumber = product.sku || product.id.toUpperCase();
  const stockStatus = product.stockStatus || 'In Stock';
  const leadTimeDays = Number(product.leadTimeDays || 3);
  const isOutOfStock = stockStatus === 'Out of Stock';

  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 4);

  const includedList =
    Array.isArray(product.includedItems) && product.includedItems.length > 0
      ? product.includedItems
      : [
          `${product.name} main assembly`,
          'Heavy-duty mounting brackets & reinforcement plates',
          'Complete stainless / grade-8 bolt-on hardware pack',
          'Printed & online fitment installation reference',
        ];

  const clearRecentlyViewed = () => {
    setRecentlyViewedIds([]);
    try {
      window.localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify([product.id]));
    } catch {
      // ignore storage errors
    }
  };

  const handleCopySku = async () => {
    try {
      await navigator.clipboard.writeText(partNumber);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = partNumber;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        // fallback if clipboard unavailable
      }
    }
    setCopiedSku(true);
    setTimeout(() => setCopiedSku(false), 1800);
  };

  const handleAdd = () => {
    if (isOutOfStock) return;
    const itemToAdd = selectedColor
      ? { ...product, fitmentContext: `Finish: ${selectedColor}` }
      : product;
    onAddToCart(itemToAdd, qty);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  const tabs = [
    { id: 'description', label: 'DESCRIPTION' },
    { id: 'fitment', label: 'FITMENT' },
    { id: 'specs', label: 'SPECIFICATIONS' },
    { id: 'included', label: "WHAT'S INCLUDED" },
    { id: 'installation', label: 'INSTALLATION' },
    { id: 'warranty', label: 'WARRANTY' },
    { id: 'shipping', label: 'SHIPPING' },
    { id: 'reviews', label: 'REVIEWS & Q&A' },
  ];

  const handleReviewPhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setReviewForm((prev) => ({
        ...prev,
        photo: { name: file.name, dataUrl: String(reader.result || '') },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitReviewOrQuestion = async (e) => {
    e.preventDefault();
    const isQuestion = reviewForm.mode === 'question';
    await recordSubmission(isQuestion ? 'product_question' : 'review', {
      name: reviewForm.name,
      location: reviewForm.location,
      brand: product.brand,
      model: reviewForm.equipment || product.name,
      equipment: reviewForm.equipment || product.name,
      quote: reviewForm.quote,
      message: isQuestion
        ? `[Q&A on ${product.name}] ${reviewForm.quote}`
        : `${reviewForm.rating}★ — ${reviewForm.quote} (${reviewForm.location || 'Customer Install'})`,
      rating: reviewForm.rating,
      photos: reviewForm.photo ? [reviewForm.photo] : [],
    });
    setReviewSubmitted(true);
    setReviewForm({
      mode: 'review',
      name: '',
      location: '',
      equipment: '',
      rating: 5,
      quote: '',
      photo: null,
    });
  };

  return (
    <main className="bg-white py-10">
      <div className="tc-container">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Left Column: Hover-to-Zoom Main Gallery + Thumbnails */}
          <div className="lg:col-span-6">
            <div
              className="relative aspect-[4/3] w-full overflow-hidden rounded-[6px] border border-[#E5E8E5] bg-white p-3"
            >
              <div className="absolute left-4 top-4 z-10 flex flex-col gap-1.5">
                {product.isNew && (
                  <span className="rounded bg-[#4D592E] px-3 py-1 text-[12px] font-medium text-white shadow-2xs">
                    New!
                  </span>
                )}
                {product.onSale && (
                  <span className="rounded border border-[#DADADA] bg-white px-3 py-1 text-[12px] font-medium text-[#122014] shadow-2xs">
                    Sale!
                  </span>
                )}
              </div>

              <div
                className="relative h-full w-full cursor-crosshair overflow-hidden"
                onMouseMove={handleMouseMove}
                onMouseLeave={() => setZoomPos(null)}
              >
                <ProductVisual
                  product={product}
                  src={currentImg}
                  fit="contain"
                  className="h-full w-full"
                />

                {zoomPos && (
                  <div
                    className="pointer-events-none absolute inset-0 hidden bg-white bg-no-repeat md:block"
                    style={{
                      backgroundImage: `url('${currentImg}')`,
                      backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
                      backgroundSize: '200%',
                    }}
                  />
                )}
              </div>

              <span className="pointer-events-none absolute bottom-3 right-3 z-10 hidden items-center gap-1 rounded bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white md:inline-flex">
                <ZoomIn className="h-3.5 w-3.5" /> Hover to zoom
              </span>
            </div>

            {galleryList.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {galleryList.map((imgSrc, idx) => (
                  <button
                    key={`${imgSrc}-${idx}`}
                    type="button"
                    onClick={() => setActiveThumb(idx)}
                    className={`aspect-[4/3] cursor-pointer overflow-hidden rounded-[4px] border-2 bg-white p-1 transition-all ${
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

          {/* Right Column: Buy Box, Copyable SKU, Stock Pills, Financing, Dealer & Fitment CTAs */}
          <div className="lg:col-span-6">
            <nav className="mb-3 flex flex-wrap items-center gap-2 text-[12px] font-medium uppercase tracking-wider text-[#69727D]">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="cursor-pointer hover:text-[#29512F]"
              >
                HOME
              </button>
              <span>&gt;</span>
              <button
                type="button"
                onClick={() =>
                  onNavigate('shop', { brand: product.brand, category: 'All' })
                }
                className="cursor-pointer hover:text-[#29512F]"
              >
                {product.brand}
              </button>
              {product.subCategory && (
                <>
                  <span>&gt;</span>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('shop', { category: product.subCategory, brand: 'All' })
                    }
                    className="cursor-pointer hover:text-[#29512F]"
                  >
                    {product.subCategory}
                  </button>
                </>
              )}
            </nav>

            {/* Copyable PART NUMBER Pill + Rating */}
            <div className="mb-3 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopySku}
                title="Copy part number"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#DADADA] bg-[#F8FAF8] px-2.5 py-1 font-mono text-[12px] font-semibold text-[#122014] transition-colors hover:border-[#29512F]"
              >
                <span>PART #: {partNumber}</span>
                {copiedSku ? (
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-sans text-[#005829]">
                    <Check className="h-3 w-3" /> Copied!
                  </span>
                ) : (
                  <Copy className="h-3 w-3 text-[#69727D]" />
                )}
              </button>

              {product.rating && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2.5 py-1 text-[12px] font-semibold text-[#92400E]">
                  <Star className="h-3.5 w-3.5 fill-[#DC9A0E] text-[#DC9A0E]" />
                  {Number(product.rating).toFixed(1)}
                </span>
              )}
            </div>

            <h1 className="font-poppins-serif text-[28px] font-semibold leading-tight text-[#122014] sm:text-[32px]">
              {product.name}
            </h1>

            {/* Pricing + Financing Callout */}
            <div className="mt-4">
              <div className="flex items-baseline gap-3">
                {product.salePrice === null ? (
                  <span className="text-[19px] font-semibold text-[#29512F]">
                    Contact for Quote / Availability
                  </span>
                ) : (
                  <>
                    {product.onSale && product.regularPrice > product.salePrice && (
                      <span className="text-[18px] text-[#69727D] line-through">
                        ${product.regularPrice.toFixed(2)}
                      </span>
                    )}
                    <span className="text-[28px] font-bold text-[#122014]">
                      ${product.salePrice.toFixed(2)}
                    </span>
                    {dealerSession && (
                      <span className="rounded bg-[#E6F4EA] px-2.5 py-1 text-[13px] font-bold text-[#005829]">
                        Dealer Net: ${getDealerPrice(product.salePrice).toFixed(2)} (
                        {dealerSession.discountPercent}% Off)
                      </span>
                    )}
                  </>
                )}
              </div>

              {product.salePrice !== null && product.salePrice >= 100 && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#444444]">
                  <CreditCard className="h-3.5 w-3.5 text-[#29512F]" />
                  Pay in 4 interest-free installments of{' '}
                  <strong className="text-[#122014]">
                    ${(product.salePrice / 4).toFixed(2)}
                  </strong>{' '}
                  at checkout
                </p>
              )}
            </div>

            {/* Live Stock & Shipping Status Pills */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold ${
                  STOCK_BADGE_STYLES[stockStatus] || STOCK_BADGE_STYLES['In Stock']
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-current" />
                {stockStatus}
              </span>
              {!isOutOfStock && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E6E3] bg-[#FAFBF9] px-3 py-1 text-[12px] font-medium text-[#444444]">
                  <Truck className="h-3.5 w-3.5 text-[#29512F]" />
                  Dispatches in {leadTimeDays}–{leadTimeDays + 2} business days
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E6E3] bg-[#FAFBF9] px-3 py-1 text-[12px] font-medium text-[#444444]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#29512F]" />
                Made in USA
              </span>
            </div>

            {product.shortDesc && (
              <p className="mt-5 text-[15px] leading-[1.65] text-[#444444]">
                {product.shortDesc}
              </p>
            )}

            {/* Color / Option Selector */}
            {Array.isArray(product.colors) && product.colors.length > 0 && (
              <div className="mt-5">
                <div className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#122014]">
                  Select Finish Option:{' '}
                  <span className="text-[#29512F]">{selectedColor}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={`cursor-pointer rounded-[4px] border px-3.5 py-1.5 text-[13px] font-semibold transition-all ${
                        selectedColor === c
                          ? 'border-[#29512F] bg-[#29512F] text-white'
                          : 'border-[#DADADA] bg-white text-[#122014] hover:border-[#29512F]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Stepper + Add to Cart + Wishlist */}
            <div className="mt-6 flex flex-wrap items-center gap-3.5">
              {product.salePrice !== null && !isOutOfStock ? (
                <>
                  <div className="flex h-[46px] items-center rounded-[3px] border border-[#DADADA]">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-full w-10 cursor-pointer items-center justify-center text-[#122014] hover:bg-[#F4F4F4]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center text-[15px] font-medium">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="flex h-full w-10 cursor-pointer items-center justify-center text-[#122014] hover:bg-[#F4F4F4]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdd}
                    className="flex h-[46px] cursor-pointer items-center gap-2 rounded-[3px] bg-black px-8 text-[15px] font-medium text-white transition-colors duration-300 hover:bg-[#005829]"
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <span>Add To Cart</span>
                    )}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenEnquire}
                  className="h-[46px] cursor-pointer rounded-[3px] bg-[#005829] px-8 text-[15px] font-medium text-white transition-colors hover:bg-[#29512F]"
                >
                  {isOutOfStock ? 'Notify When Available / Enquire' : 'Enquire About Availability'}
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`flex h-[46px] w-[46px] cursor-pointer items-center justify-center rounded-[3px] border transition-colors ${
                  isWished
                    ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                    : 'border-[#DADADA] text-[#444444] hover:border-[#29512F] hover:text-[#29512F]'
                }`}
              >
                <Heart className="h-5 w-5" fill={isWished ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* Inline Trust Guarantee Strip Below Add to Cart */}
            <div className="mt-5 grid grid-cols-2 gap-2 text-[12px] font-medium text-[#122014]">
              <div className="flex items-center gap-2 rounded border border-[#E5EAE5] bg-[#F7FAF7] px-3 py-2">
                <Wrench className="h-3.5 w-3.5 shrink-0 text-[#005829]" />
                <span>Bolt-On No-Drill Install</span>
              </div>
              <div className="flex items-center gap-2 rounded border border-[#E5EAE5] bg-[#F7FAF7] px-3 py-2">
                <Package className="h-3.5 w-3.5 shrink-0 text-[#005829]" />
                <span>Heavy-Gauge Aluminum</span>
              </div>
              <div className="flex items-center gap-2 rounded border border-[#E5EAE5] bg-[#F7FAF7] px-3 py-2">
                <Truck className="h-3.5 w-3.5 shrink-0 text-[#005829]" />
                <span>{leadTimeDays}–{leadTimeDays + 2} Day Dispatch</span>
              </div>
              <div className="flex items-center gap-2 rounded border border-[#E5EAE5] bg-[#F7FAF7] px-3 py-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#005829]" />
                <span>2-Year Structural Warranty</span>
              </div>
            </div>

            {/* Meta Links + Fitment Check + Dealer Wholesale CTA */}
            <div className="mt-6 space-y-3 border-t border-[#F1F1F1] pt-4 text-[14px] text-[#69727D]">
              <div>
                <span>Brand: </span>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('shop', { brand: product.brand, category: 'All' })
                  }
                  className="cursor-pointer font-semibold text-[#29512F] hover:underline"
                >
                  {product.brand}
                </button>
                <span className="mx-3">|</span>
                <span>Category: </span>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate('shop', { category: product.category, brand: 'All' })
                  }
                  className="cursor-pointer font-semibold text-[#29512F] hover:underline"
                >
                  {product.category}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {onOpenFitmentModal && (
                  <button
                    type="button"
                    onClick={() => onOpenFitmentModal(product.brand)}
                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#29512F] bg-[#F4F8F5] px-3.5 py-1.5 text-[13px] font-semibold text-[#29512F] transition-colors hover:bg-[#29512F] hover:text-white"
                  >
                    Does this fit my tractor? Check {product.brand} Fitment →
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onNavigate('become-a-dealer')}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#DADADA] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#122014] transition-colors hover:border-[#29512F] hover:text-[#29512F]"
                >
                  <Building2 className="h-3.5 w-3.5 text-[#29512F]" />
                  Dealer / Fleet Pricing?
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* UNIFIED 7-TAB PRODUCT INFORMATION STRUCTURE */}
        <section className="mt-14 border-t border-[#DADADA] pt-8">
          <div className="flex flex-wrap gap-2 border-b border-[#DADADA] sm:gap-6">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`cursor-pointer border-b-2 px-1 pb-3 text-[13px] font-semibold tracking-wider transition-colors sm:text-[14px] ${
                    isActive
                      ? 'border-[#29512F] text-[#29512F]'
                      : 'border-transparent text-[#69727D] hover:text-[#122014]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="py-7 text-[15px] leading-[1.7] text-[#444444]">
            {activeTab === 'description' && (
              <div className="space-y-4">
                {product.descriptionTab || product.shortDesc ? (
                  <p>{product.descriptionTab || product.shortDesc}</p>
                ) : (
                  <p>
                    Built for heavy agricultural and forestry conditions with rugged metal fabrication and precision ROPS-compatible mounting hardware.
                  </p>
                )}
                {product.specs && product.specs.length > 0 && (
                  <ul className="space-y-2 pt-2 text-[#122014]">
                    {product.specs.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#005829]" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'fitment' && (
              <div className="space-y-5">
                <p className="text-[#122014]">
                  {product.fitmentNotes ||
                    `Engineered for compatible ${product.brand} equipment frames. Verify your exact model and ROPS measurements using the table below or our 3-Step Canopy Finder.`}
                </p>

                {matchedFitment.length > 0 && (
                  <div className="overflow-x-auto rounded border border-[#E2E6E3]">
                    <table className="w-full border-collapse text-left text-[13px]">
                      <thead className="bg-[#F7F9F7] text-[#122014]">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Brand</th>
                          <th className="px-4 py-2.5 font-semibold">Series</th>
                          <th className="px-4 py-2.5 font-semibold">Model</th>
                          <th className="px-4 py-2.5 font-semibold">Years</th>
                          <th className="px-4 py-2.5 font-semibold">ROPS Profile</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEF1EE]">
                        {matchedFitment.map((row) => (
                          <tr key={row.id} className="hover:bg-[#FAFBF9]">
                            <td className="px-4 py-2 font-medium text-[#122014]">{row.brand}</td>
                            <td className="px-4 py-2">{row.series}</td>
                            <td className="px-4 py-2">
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate('model', {
                                    brand: row.brand,
                                    model: row.model,
                                  })
                                }
                                className="cursor-pointer font-semibold text-[#005829] hover:underline"
                              >
                                {row.model} →
                              </button>
                            </td>
                            <td className="px-4 py-2">
                              {row.year_start}–{row.year_end}
                            </td>
                            <td className="px-4 py-2">{row.rops_profile}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  {onOpenFitmentModal && (
                    <button
                      type="button"
                      onClick={() => onOpenFitmentModal(product.brand)}
                      className="cursor-pointer rounded-[4px] bg-[#005829] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#29512F]"
                    >
                      Launch Interactive {product.brand} Fitment Finder
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openPrintableRopsWorksheet}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#29512F] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#29512F] hover:bg-[#F4F8F5]"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>Print ROPS Measurement Worksheet</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'specs' && (
              <div className="space-y-6">
                <div className="flex flex-wrap justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => openPrintableSpecSheet(product, matchedFitment)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#29512F] bg-[#F4F8F5] px-4 py-2 text-[13px] font-semibold text-[#29512F] hover:bg-[#29512F] hover:text-white"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>Download / Print Spec Sheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={openPrintableRopsWorksheet}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#DADADA] bg-white px-4 py-2 text-[13px] font-semibold text-[#122014] hover:border-[#29512F]"
                  >
                    <FileDown className="h-4 w-4 text-[#005829]" />
                    <span>ROPS Measurement Sheet</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <table className="w-full border-collapse text-left text-[14px]">
                  <tbody className="divide-y divide-[#EAEAEA]">
                    <tr>
                      <th className="py-3 font-semibold text-[#122014]">Part Number / SKU</th>
                      <td className="py-3 font-mono text-[#29512F]">{partNumber}</td>
                    </tr>
                    <tr>
                      <th className="py-3 font-semibold text-[#122014]">Brand</th>
                      <td className="py-3">{product.brand}</td>
                    </tr>
                    <tr>
                      <th className="py-3 font-semibold text-[#122014]">Category</th>
                      <td className="py-3">{product.category}</td>
                    </tr>
                    {product.weight && (
                      <tr>
                        <th className="py-3 font-semibold text-[#122014]">Weight</th>
                        <td className="py-3">{product.weight}</td>
                      </tr>
                    )}
                    {product.dimensions && (
                      <tr>
                        <th className="py-3 font-semibold text-[#122014]">Dimensions</th>
                        <td className="py-3">{product.dimensions}</td>
                      </tr>
                    )}
                    {Array.isArray(product.colors) && product.colors.length > 0 && (
                      <tr>
                        <th className="py-3 font-semibold text-[#122014]">Available Colors</th>
                        <td className="py-3">{product.colors.join(', ')}</td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {product.specs && product.specs.length > 0 && (
                  <div className="rounded-[6px] border border-[#EAEAEA] bg-[#FAFBF9] p-5">
                    <h3 className="mb-3 text-[13px] font-bold uppercase tracking-wider text-[#29512F]">
                      Technical Highlights
                    </h3>
                    <ul className="list-disc space-y-1.5 pl-5 text-[14px] text-[#122014]">
                      {product.specs.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                </div>
              </div>
            )}

            {activeTab === 'included' && (
              <div className="rounded-[6px] border border-[#E2E6E3] bg-[#F8FAF8] p-6">
                <h3 className="mb-4 flex items-center gap-2 text-[16px] font-semibold text-[#122014]">
                  <Package className="h-4 w-4 text-[#005829]" />
                  In the Box With {product.name}
                </h3>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {includedList.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-[14px] text-[#122014]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#005829]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeTab === 'installation' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-6">
                  <div className="flex items-center gap-2 text-[16px] font-semibold text-[#122014]">
                    <Wrench className="h-4 w-4 text-[#005829]" />
                    Bolt-On Installation Overview
                  </div>
                  <p className="whitespace-pre-line text-[14px] leading-relaxed text-[#444444]">
                    {product.installNotes ||
                      '1. Inspect ROPS bar and confirm bracket orientation.\n2. Loosely attach mounting brackets to the ROPS frame (no drilling or welding required).\n3. Align the canopy assembly onto the support arms, adjust angle/slide position, and torque all fasteners evenly.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('installation')}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-semibold text-[#005829] underline hover:text-[#29512F]"
                  >
                    <PlayCircle className="h-4 w-4" /> View All Installation Video Guides
                  </button>
                </div>

                {sanitizeEmbedUrl(product.videoUrl) && (
                  <div className="lg:col-span-6">
                    <div className="aspect-video w-full overflow-hidden rounded border border-[#DADADA] bg-black">
                      <iframe
                        src={sanitizeEmbedUrl(product.videoUrl)}
                        title={product.videoTitle || product.name}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'warranty' && (
              <div className="rounded-[6px] border border-[#E2E6E3] bg-[#FAFBF9] p-6">
                <h3 className="mb-2 flex items-center gap-2 text-[16px] font-semibold text-[#122014]">
                  <ShieldCheck className="h-4 w-4 text-[#005829]" />
                  Structural &amp; Workmanship Coverage
                </h3>
                <p className="text-[14px] leading-relaxed text-[#444444]">
                  {product.warrantyText ||
                    'Backed by Tractorcanopz quality standards covering manufacturing defects in aluminum fabrication, welds, and steel mounting brackets under normal agricultural and turf operation. Contact our Duluth, GA support team for assistance with replacement hardware or fitment questions.'}
                </p>
              </div>
            )}

            {activeTab === 'shipping' && (
              <div className="rounded-[6px] border border-[#E2E6E3] bg-[#FAFBF9] p-6">
                <h3 className="mb-2 flex items-center gap-2 text-[16px] font-semibold text-[#122014]">
                  <Truck className="h-4 w-4 text-[#005829]" />
                  Fulfillment &amp; Transit Details
                </h3>
                <p className="text-[14px] leading-relaxed text-[#444444]">
                  {product.shippingText ||
                    `Current status: ${stockStatus}. Orders typically process and dispatch from our Duluth, GA facility within ${leadTimeDays}–${leadTimeDays + 2} business days, packaged with protective corner guarding and tracking included.`}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="mt-3 inline-block cursor-pointer text-[13px] font-semibold text-[#29512F] underline"
                >
                  Read Delivery &amp; Return Policy
                </button>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-6">
                  <h3 className="text-[16px] font-semibold text-[#122014]">
                    Owner Stories &amp; Verified Install Feedback
                  </h3>
                  <div className="space-y-3">
                    {testimonials.map((t, idx) => (
                      <div
                        key={`${t.name}-${idx}`}
                        className="rounded border border-[#EAEAEA] bg-[#FAFBF9] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold text-[#122014]">{t.name}</span>
                          <div className="flex gap-0.5 text-[#DC9A0E]">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </div>
                        </div>
                        <div className="text-[11px] font-semibold text-[#29512F]">
                          {t.equipment} · {t.location}
                        </div>
                        {t.photoUrl && (
                          <img
                            src={t.photoUrl}
                            alt={t.equipment}
                            className="mt-2 h-32 w-full rounded object-cover"
                          />
                        )}
                        <p className="mt-2 text-[13px] text-[#444444]">&ldquo;{t.quote}&rdquo;</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[6px] border border-[#D8E5DA] bg-[#F7FAF7] p-5 lg:col-span-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[16px] font-semibold text-[#122014]">
                      Write a Review or Ask a Question
                    </h3>
                    <div className="inline-flex rounded border border-[#DADADA] bg-white p-0.5 text-[12px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setReviewForm((prev) => ({ ...prev, mode: 'review' }))}
                        className={`cursor-pointer rounded px-2.5 py-1 ${
                          reviewForm.mode === 'review' ? 'bg-[#29512F] text-white' : 'text-[#444444]'
                        }`}
                      >
                        Write Review
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewForm((prev) => ({ ...prev, mode: 'question' }))}
                        className={`cursor-pointer rounded px-2.5 py-1 ${
                          reviewForm.mode === 'question' ? 'bg-[#29512F] text-white' : 'text-[#444444]'
                        }`}
                      >
                        Ask Question
                      </button>
                    </div>
                  </div>

                  {reviewSubmitted ? (
                    <div className="rounded border border-[#005829]/25 bg-white p-6 text-center">
                      <CheckCircle2 className="mx-auto mb-2 h-9 w-9 text-[#005829]" />
                      <p className="text-[14px] font-semibold text-[#122014]">
                        {reviewForm.mode === 'question'
                          ? 'Question sent to our Georgia fitment specialists!'
                          : 'Review & photo submitted! Pending quick moderation.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setReviewSubmitted(false)}
                        className="mt-2 cursor-pointer text-[12px] font-semibold text-[#005829] underline"
                      >
                        Submit another entry
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitReviewOrQuestion} className="space-y-3 text-[13px]">
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          required
                          placeholder="Your Name *"
                          value={reviewForm.name}
                          onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                          className="rounded border border-[#DADADA] bg-white px-3 py-2"
                        />
                        <input
                          type="text"
                          placeholder={
                            reviewForm.mode === 'question'
                              ? 'Email or Phone (for reply)'
                              : 'City & State'
                          }
                          value={reviewForm.location}
                          onChange={(e) => setReviewForm({ ...reviewForm, location: e.target.value })}
                          className="rounded border border-[#DADADA] bg-white px-3 py-2"
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Tractor Model (e.g. Kubota L3901)"
                          value={reviewForm.equipment}
                          onChange={(e) =>
                            setReviewForm({ ...reviewForm, equipment: e.target.value })
                          }
                          className="rounded border border-[#DADADA] bg-white px-3 py-2"
                        />
                        {reviewForm.mode === 'review' && (
                          <select
                            value={reviewForm.rating}
                            onChange={(e) =>
                              setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
                            }
                            aria-label="Product star rating"
                            className="rounded border border-[#DADADA] bg-white px-3 py-2"
                          >
                            {[5, 4, 3].map((r) => (
                              <option key={r} value={r}>
                                {r} Stars
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                      <textarea
                        rows={3}
                        required
                        placeholder={
                          reviewForm.mode === 'question'
                            ? `Ask about ${product.name} ROPS dimensions or bracket fitment *`
                            : 'Share your experience or installation feedback *'
                        }
                        value={reviewForm.quote}
                        onChange={(e) => setReviewForm({ ...reviewForm, quote: e.target.value })}
                        className="w-full rounded border border-[#DADADA] bg-white px-3 py-2"
                      />
                      {reviewForm.mode === 'review' && (
                        <label className="flex cursor-pointer items-center justify-between rounded border border-dashed border-[#69727D] bg-white px-3 py-2 text-[12px] text-[#444444]">
                          <span className="flex items-center gap-1.5">
                            <Camera className="h-3.5 w-3.5 text-[#29512F]" />
                            {reviewForm.photo
                              ? `Photo: ${reviewForm.photo.name}`
                              : 'Upload Install Photo (optional)'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleReviewPhotoSelect}
                            className="hidden"
                          />
                          <span className="rounded bg-[#F4F4F4] px-2 py-0.5 text-[11px] font-semibold">
                            Browse
                          </span>
                        </label>
                      )}
                      <button
                        type="submit"
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-[#005829] py-2.5 text-[13px] font-semibold text-white hover:bg-[#29512F]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>
                          {reviewForm.mode === 'question' ? 'Send Question' : 'Submit Review'}
                        </span>
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RELATED PRODUCTS */}
        <section className="mt-12">
          <h2 className="font-poppins-serif mb-6 text-[24px] font-semibold uppercase text-[#29512F]">
            RELATED PRODUCTS
          </h2>
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <article
                key={rel.id}
                onClick={() => onSelectProduct(rel)}
                className="group cursor-pointer border border-[#F1F1F1] bg-white p-3 transition-shadow hover:shadow-md"
              >
                <div className="aspect-[700/528] w-full overflow-hidden bg-white">
                  <ProductVisual
                    product={rel}
                    fit="contain"
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="mt-3 rounded-[6px] bg-[#4D592E] px-2.5 py-2 text-center text-[14px] font-medium text-white">
                  {rel.name}
                </div>
                {rel.salePrice !== null && (
                  <p className="mt-2 text-center text-[14px] font-semibold text-[#122014]">
                    ${rel.salePrice.toFixed(2)}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* RECENTLY VIEWED ITEMS */}
        {recentlyViewedProducts.length > 0 && (
          <section className="mt-12 border-t border-[#EAEAEA] pt-10">
            <div className="mb-6 flex items-center justify-between gap-4">
              <h2 className="font-poppins-serif text-[22px] font-semibold uppercase text-[#122014]">
                RECENTLY VIEWED
              </h2>
              <button
                type="button"
                onClick={clearRecentlyViewed}
                className="cursor-pointer text-[12px] font-semibold text-[#69727D] underline hover:text-[#122014]"
              >
                Clear History
              </button>
            </div>
            <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
              {recentlyViewedProducts.map((rv) => (
                <article
                  key={rv.id}
                  onClick={() => onSelectProduct(rv)}
                  className="group cursor-pointer rounded border border-[#EAEAEA] bg-white p-3 transition-shadow hover:shadow-md"
                >
                  <div className="aspect-[700/528] w-full overflow-hidden bg-white">
                    <ProductVisual
                      product={rv}
                      fit="contain"
                      className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <h3 className="mt-2.5 truncate text-[14px] font-semibold text-[#122014] group-hover:text-[#29512F]">
                    {rv.name}
                  </h3>
                  <p className="text-[12px] text-[#69727D]">
                    {rv.salePrice !== null ? `$${rv.salePrice.toFixed(2)}` : 'Contact for Quote'}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
