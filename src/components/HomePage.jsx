import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BadgePercent,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  CreditCard,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tractor,
  PlayCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import useScrollReveal from '../hooks/useScrollReveal';
import { OemBrandLogo } from './BrandVisuals';
import { sanitizeEmbedUrl } from '../utils/urlSafety';
import ProductCard from './ProductCard';

const EQUIPMENT_CATEGORIES = [
  {
    id: 'sub-compact',
    title: 'Sub-Compact Tractors',
    subtitle: 'BX Series, JD 1-Series, GC1700, CS',
    image: '/assets/images/bx-series.jpg',
    page: 'shop',
    filters: { brand: 'All', category: 'Canopies' },
  },
  {
    id: 'compact',
    title: 'Compact Tractors',
    subtitle: 'B / L / LX Series, 2R/3E, CK / DK',
    image: '/assets/images/l-series.jpg',
    page: 'shop',
    filters: { brand: 'All', category: 'COMPACT TRACTORS' },
  },
  {
    id: 'zero-turn',
    title: 'Zero-Turn Mowers',
    subtitle: 'STIHL RZ, Kubota Z, Commercial Turf',
    image: '/assets/images/stihl-rz.jpg',
    page: 'shop',
    filters: { brand: 'STIHL', category: 'All' },
  },
  {
    id: 'utility-rtv',
    title: 'Utility Vehicles / RTVs',
    subtitle: 'RTV-X, RTV-400/500/520, Clamps & Guards',
    image: '/assets/images/rtv-x.jpg',
    page: 'shop',
    filters: { brand: 'All', category: 'KUBOTA' },
  },
];

const PRODUCT_SHOWCASE_TABS = [
  { id: 'featured', label: 'All Featured' },
  { id: 'compact', label: 'Compact Tractors' },
  { id: 'mower-rtv', label: 'Zero-Turn & RTV' },
  { id: 'canopies', label: 'Canopy Tops' },
  { id: 'accessories', label: 'Guards & Accessories' },
];

export default function HomePage({ onSelectProduct, onNavigate }) {
  const {
    companyInfo,
    heroSlides,
    products,
    brands,
    brandOrder,
    testimonials,
    dealerSession,
  } = useStore();
  const [heroIndex, setHeroIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('featured');
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });
  const tabListRef = useRef(null);
  const tabButtonRefs = useRef({});
  const trackRef = useRef(null);
  const isPausedRef = useRef(false);
  const mainRef = useRef(null);

  const visibleBrands = useMemo(
    () => brandOrder.filter((name) => Boolean(brands[name])),
    [brandOrder, brands]
  );

  const spotlightProduct = useMemo(
    () =>
      products.find((p) => p.featuredOnHome && p.videoUrl) ||
      products.find((p) => p.id === 'l-series-canopies') ||
      products[0],
    [products]
  );

  useScrollReveal([visibleBrands.length, testimonials.length], mainRef);

  const activeProducts = useMemo(() => {
    let filtered = products;
    if (activeTab === 'featured') {
      const feat = products.filter((p) => p.featuredOnHome);
      filtered = feat.length > 0 ? feat : products.slice(0, 5);
    } else if (activeTab === 'compact') {
      filtered = products.filter(
        (p) => String(p.subCategory || '').toUpperCase() === 'COMPACT TRACTORS'
      );
    } else if (activeTab === 'mower-rtv') {
      filtered = products.filter((p) => {
        const sub = String(p.subCategory || '').toUpperCase();
        const name = String(p.name || '').toUpperCase();
        return (
          sub === 'ZERO TURN MOWERS' ||
          sub === 'UTILITY VEHICLES' ||
          name.includes('RTV') ||
          name.includes('STIHL')
        );
      });
    } else if (activeTab === 'canopies') {
      filtered = products.filter(
        (p) => String(p.category || '').toLowerCase() === 'canopies'
      );
    } else if (activeTab === 'accessories') {
      filtered = products.filter(
        (p) => String(p.category || '').toLowerCase() !== 'canopies'
      );
    }
    return filtered.length > 0 ? filtered : products;
  }, [products, activeTab]);

  const marqueeProducts =
    activeProducts.length > 1
      ? [...activeProducts, ...activeProducts]
      : activeProducts;

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const btn = tabButtonRefs.current[activeTab];
      const container = tabListRef.current;
      if (!btn || !container) return;
      setIndicatorStyle({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
      });
    };
    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeTab]);

  useEffect(() => {
    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
  }, [activeTab]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || activeProducts.length <= 1) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    let rafId = 0;
    let lastTime = performance.now();
    const pixelsPerSecond = 52; // Smooth steady right-to-left scroll

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!isPausedRef.current && trackRef.current) {
        const container = trackRef.current;
        const halfWidth = container.scrollWidth / 2;
        if (halfWidth > 0) {
          container.scrollLeft += pixelsPerSecond * dt;
          if (container.scrollLeft >= halfWidth) {
            container.scrollLeft -= halfWidth;
          }
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeProducts.length, activeTab]);

  useEffect(() => {
    if (heroSlides.length === 0) return undefined;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const handleHeroPrev = () => {
    if (heroSlides.length === 0) return;
    setHeroIndex((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const handleHeroNext = () => {
    if (heroSlides.length === 0) return;
    setHeroIndex((prev) => (prev + 1) % heroSlides.length);
  };

  const scrollProductsByStep = (direction) => {
    const container = trackRef.current;
    if (!container) return;
    const halfWidth = container.scrollWidth / 2;
    const step = Math.max(container.clientWidth * 0.5, 260);
    if (direction < 0 && container.scrollLeft < step && halfWidth > 0) {
      container.scrollLeft += halfWidth;
    } else if (direction > 0 && halfWidth > 0 && container.scrollLeft >= halfWidth) {
      container.scrollLeft -= halfWidth;
    }
    container.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  return (
    <main ref={mainRef}>
      {/* 1. Full-Width Hero Carousel with Editorial Scrim Overlay & Ken Burns Motion */}
      <section
        className="relative min-h-[300px] w-full overflow-hidden bg-[#1E3521] sm:h-[400px] md:h-[490px] lg:h-[600px]"
        aria-label="Featured canopies showcase"
      >
        {heroSlides.map((slide, idx) => {
          const isActive = idx === heroIndex;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ${
                isActive ? 'z-10 opacity-100' : 'z-0 opacity-0'
              }`}
            >
              <img
                src={slide.src}
                alt={slide.alt}
                className={`h-full w-full object-cover ${
                  idx === 0 ? 'object-top' : 'object-center'
                } ${isActive ? 'tc-ken-burns' : ''}`}
              />
            </div>
          );
        })}

        {/* Dark Left-to-Right Gradient Scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-[#0B170D]/85 via-[#0B170D]/55 to-transparent"
        />

        {/* Staggered Editorial Text & Dual CTA Overlay */}
        <div className="relative z-10 mx-auto flex h-full min-h-[300px] max-w-[1905px] items-center px-12 py-8 sm:min-h-0 sm:px-16 md:px-20 lg:px-[92px]">
          <div key={heroIndex} className="max-w-full text-white">
            <span
              style={{ animationDelay: '0ms' }}
              className="tc-hero-up inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/35 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#86EFAC] backdrop-blur-[2px]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {companyInfo?.heroBadge || 'OEM Color-Matched Aluminum · Bolt-On ROPS'}
            </span>
            <h1
              style={{ animationDelay: '90ms' }}
              className="tc-hero-up font-poppins-serif mt-3 whitespace-nowrap text-[clamp(14px,3.3vw,46px)] font-bold leading-[1.12] tracking-tight text-white drop-shadow-sm"
            >
              {companyInfo?.heroTitle || "Sun Or Rain, We've Got You Covered."}
            </h1>
            <p
              style={{ animationDelay: '170ms' }}
              className="tc-hero-up mt-3 max-w-[600px] text-[13px] leading-[1.55] text-white/90 sm:text-[15px] lg:text-[16px]"
            >
              {companyInfo?.heroSubtitle ||
                'Heavy-duty aluminum tractor & zero-turn canopies paired with laser-cut steel mounting kits across 11 OEM brands.'}
            </p>
            <div
              style={{ animationDelay: '250ms' }}
              className="tc-hero-up mt-5 flex flex-wrap gap-3"
            >
              <button
                type="button"
                onClick={() => onNavigate?.('fitment')}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[3px] bg-[#005829] px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg transition-colors hover:bg-[#29512F] sm:text-[14px]"
              >
                <Compass className="h-4 w-4" />
                <span>{companyInfo?.heroPrimaryCta || 'Find Your Canopy'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate?.('shop')}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[3px] border border-white/60 bg-black/25 px-5 py-2.5 text-[13px] font-semibold text-white backdrop-blur-[2px] transition-colors hover:bg-white hover:text-[#122014] sm:text-[14px]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{companyInfo?.heroSecondaryCta || 'Shop All Canopies'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Hero Prev / Next Circular Arrows */}
        <button
          type="button"
          onClick={handleHeroPrev}
          aria-label="Previous slide"
          className="absolute left-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#333333]/82 text-white transition-colors duration-300 hover:bg-black sm:left-5 sm:h-10 sm:w-10"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={handleHeroNext}
          aria-label="Next slide"
          className="absolute right-2 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#333333]/82 text-white transition-colors duration-300 hover:bg-black sm:right-5 sm:h-10 sm:w-10"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </section>

      {/* 2. Trust Guarantees & Clickable OEM Brand Marquee Strip (Replaces duplicate aboutCopy) */}
      <section className="border-b border-[#EAEAEA] bg-white py-5">
        <div className="tc-container">
          <div className="mb-4 grid grid-cols-2 gap-2.5 text-[12px] font-semibold text-[#122014] sm:text-[13px] lg:grid-cols-4">
            <div className="flex items-center justify-center gap-2 rounded border border-[#E6ECE6] bg-[#F7FAF7] px-3 py-2 text-center">
              <Award className="h-4 w-4 shrink-0 text-[#005829]" />
              <span>Engineered &amp; Powder Coated in USA</span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded border border-[#E6ECE6] bg-[#F7FAF7] px-3 py-2 text-center">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#005829]" />
              <span>Heavy-Duty Aluminum + Steel Mounts</span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded border border-[#E6ECE6] bg-[#F7FAF7] px-3 py-2 text-center">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#005829]" />
              <span>Verified eBay &amp; Amazon Top Seller</span>
            </div>
            <div className="flex items-center justify-center gap-2 rounded border border-[#E6ECE6] bg-[#F7FAF7] px-3 py-2 text-center">
              <Tractor className="h-4 w-4 shrink-0 text-[#005829]" />
              <span>{visibleBrands.length} OEM Brands · 290+ Models</span>
            </div>
          </div>

          {visibleBrands.length > 0 && (
            <div
              className="tc-marquee-wrap relative overflow-hidden py-1"
              style={{
                maskImage:
                  'linear-gradient(to right, transparent, black 4%, black 96%, transparent)',
                WebkitMaskImage:
                  'linear-gradient(to right, transparent, black 4%, black 96%, transparent)',
              }}
              aria-label="Supported tractor and mower brands"
            >
              <div className="tc-marquee-track gap-3.5 py-1">
                {[...visibleBrands, ...visibleBrands].map((brandName, idx) => {
                  const cfg = brands[brandName];
                  return (
                    <button
                      key={`${brandName}-${idx}`}
                      type="button"
                      onClick={() => onNavigate?.('brand', { brand: brandName })}
                      title={`Shop ${brandName} canopies`}
                      className="flex h-[52px] min-w-[155px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E6E6E6] bg-white px-4 py-2 shadow-[0_1px_4px_rgba(0,0,0,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#29512F] hover:shadow-md"
                    >
                      <OemBrandLogo
                        brand={brandName}
                        logoUrl={cfg?.logoUrl}
                        accentHex={cfg?.accentHex}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. About Us Section (#F0F0F0 surface) */}
      <section className="bg-[#F0F0F0] py-[30px]">
        <div className="tc-container">
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12">
            <div className="tc-reveal tc-reveal-d1 flex justify-center">
              <img
                src={companyInfo.aboutCutoutHomeSrc}
                alt="Frame 36 (6)"
                width={400}
                height={400}
                className="block h-auto w-full max-w-[400px] object-contain"
              />
            </div>
            <div className="tc-reveal tc-reveal-d2">
              <h2 className="font-poppins-serif mb-5 text-[33.6px] font-semibold leading-[1] text-[#29512F]">
                About Us
              </h2>
              <p className="text-justify text-[16px] font-semibold leading-[1.6] text-[#122014]">
                {companyInfo.aboutCopy}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3.5 Shop by Equipment Category Hub + Featured Video Spotlight */}
      <section className="border-t border-[#EAEAEA] bg-white py-12">
        <div className="tc-container space-y-12">
          {/* Visual 4-Card Equipment Category Grid */}
          <div>
            <div className="tc-reveal mb-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#29512F]">
                  Browse By Equipment
                </span>
                <h2 className="font-poppins-serif text-[26px] font-semibold text-[#122014] sm:text-[30px]">
                  Shop by Machine Category
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate?.('fitment')}
                className="cursor-pointer text-[13px] font-semibold text-[#005829] hover:underline"
              >
                Use 30-Sec Model Fitment Finder →
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
              {EQUIPMENT_CATEGORIES.map((cat, idx) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigate?.(cat.page, cat.filters)}
                  className={`tc-reveal tc-reveal-d${(idx % 4) + 1} group flex cursor-pointer flex-col overflow-hidden rounded-lg border border-[#E6EAE6] bg-[#FAFAFA] text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#29512F] hover:shadow-md`}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#EAEAEA] bg-white p-2">
                    <img
                      src={cat.image}
                      alt={cat.title}
                      loading="lazy"
                      className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="text-[15px] font-bold text-[#122014] group-hover:text-[#005829]">
                      {cat.title}
                    </h3>
                    <p className="mt-1 text-[12px] text-[#69727D]">{cat.subtitle}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 50/50 Featured Product Video Spotlight Band */}
          {spotlightProduct && (
            <div className="tc-reveal grid grid-cols-1 overflow-hidden rounded-xl border border-[#1E3521]/20 bg-[#122014] text-white shadow-lg lg:grid-cols-2">
              <div className="aspect-video w-full bg-black lg:aspect-auto lg:min-h-[340px]">
                {sanitizeEmbedUrl(spotlightProduct.videoUrl) ? (
                  <iframe
                    src={sanitizeEmbedUrl(spotlightProduct.videoUrl)}
                    title={spotlightProduct.videoTitle || spotlightProduct.name}
                    className="h-full min-h-[260px] w-full border-0"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <img
                    src={spotlightProduct.image}
                    alt={spotlightProduct.name}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="flex flex-col justify-between p-6 sm:p-10">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#86EFAC]">
                    <PlayCircle className="h-3.5 w-3.5" />
                    {companyInfo?.spotlightBadge || 'Product Spotlight · Why Aluminum Beats Plastic'}
                  </span>
                  <h2 className="font-poppins-serif mt-3 text-[26px] font-semibold leading-tight text-white sm:text-[32px]">
                    {spotlightProduct.name}
                  </h2>
                  <p className="mt-3 text-[14px] leading-relaxed text-white/85">
                    {companyInfo?.spotlightCopy ||
                      'Laser-cut heavy-gauge aluminum with a 7-stage OEM color-matched powder coat eliminates cold-weather cracking, sagging, and branch punctures common on brittle ABS plastic tops.'}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectProduct?.(spotlightProduct)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] bg-[#005829] px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#357A41]"
                  >
                    Inspect Spotlight Kit →
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate?.('installation')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[4px] border border-white/35 px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    Watch All Install Guides
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. Interactive Tabbed Showcase + Right-to-Left Auto-Scrolling Carousel */}
      <section className="bg-white pb-[50px] pt-[30px]">
        <div className="tc-container">
          <div className="tc-reveal mb-6 flex flex-col items-center justify-between gap-4">
            <h2 className="font-poppins-serif text-center text-[33.6px] font-semibold leading-[1] text-[#29512F]">
              Products
            </h2>

            {/* Category / Equipment Tabbed Switcher with Sliding Underline */}
            <div className="w-full max-w-full overflow-x-auto pb-1">
              <div
                ref={tabListRef}
                role="tablist"
                aria-label="Filter showcased products by equipment or type"
                className="relative mx-auto flex w-max items-center border-b border-[#E5E5E5]"
              >
                {PRODUCT_SHOWCASE_TABS.map((tab) => {
                  const isSelected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => {
                        tabButtonRefs.current[tab.id] = el;
                      }}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`cursor-pointer px-4 py-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors sm:px-5 sm:text-[14px] ${
                        isSelected
                          ? 'text-[#005829]'
                          : 'text-[#69727D] hover:text-[#122014]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 h-[3px] rounded-t bg-[#005829] transition-all duration-300 ease-out"
                  style={{
                    transform: `translateX(${indicatorStyle.left}px)`,
                    width: `${indicatorStyle.width}px`,
                  }}
                />
              </div>
            </div>
          </div>

          <div
            className="relative px-2 md:px-6"
            onMouseEnter={() => {
              isPausedRef.current = true;
            }}
            onMouseLeave={() => {
              isPausedRef.current = false;
            }}
            onFocusCapture={() => {
              isPausedRef.current = true;
            }}
            onBlurCapture={() => {
              isPausedRef.current = false;
            }}
          >
            <div
              ref={trackRef}
              className="flex gap-4 overflow-x-hidden py-1 md:gap-6"
            >
              {marqueeProducts.map((product, idx) => (
                <ProductCard
                  key={`${activeTab}-${product.id}-${idx}`}
                  product={product}
                  variant="marquee"
                  onSelect={onSelectProduct}
                  className="w-[calc(50%-8px)] shrink-0 cursor-pointer md:w-[calc(25%-18px)]"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => scrollProductsByStep(-1)}
              aria-label="Previous products"
              className="absolute -left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#333333]/82 text-white shadow transition-colors duration-300 hover:bg-black"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollProductsByStep(1)}
              aria-label="Next products"
              className="absolute -right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#333333]/82 text-white shadow transition-colors duration-300 hover:bg-black"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4.5 Customer Installs / Polaroid Testimonials Wall */}
      {testimonials.length > 0 && (
        <section className="border-t border-[#EAEAEA] bg-[#162318] py-12 text-white">
          <div className="tc-container">
            <div className="tc-reveal mb-9 flex flex-col items-center justify-between gap-4 text-center md:flex-row md:text-left">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#86EFAC]">
                  <Star className="h-3.5 w-3.5 fill-[#DC9A0E] text-[#DC9A0E]" />
                  Verified Tractor &amp; Mower Installs
                </span>
                <h2 className="font-poppins-serif mt-2.5 text-[28px] font-semibold leading-tight text-white sm:text-[32px]">
                  Trusted on Farms &amp; Commercial Fleets
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate?.('testimonials')}
                className="cursor-pointer rounded-[3px] border border-white/30 bg-white/10 px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-white hover:text-[#122014]"
              >
                Read All Owner Stories →
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
              {testimonials.slice(0, 3).map((item, idx) => {
                const tiltClass =
                  idx % 3 === 0
                    ? 'md:-rotate-1'
                    : idx % 3 === 1
                    ? 'md:rotate-1'
                    : 'md:-rotate-2';
                const delayClass = `tc-reveal-d${(idx % 3) + 1}`;
                return (
                  <article
                    key={`${item.name}-${idx}`}
                    className={`tc-reveal ${delayClass} relative rounded-[2px] border-[7px] border-[#F5F5F2] bg-white p-5 text-[#122014] shadow-[0_12px_28px_rgba(0,0,0,0.35)] transition-transform duration-300 hover:rotate-0 hover:-translate-y-1 ${tiltClass}`}
                  >
                    {/* Top Masking-Tape Accent */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-3.5 left-1/2 h-4 w-20 -translate-x-1/2 rotate-[-1deg] bg-[#EAE6D8]/85 shadow-xs"
                    />

                    <div className="flex items-center justify-between gap-2 border-b border-[#EEEEEE] pb-3">
                      <span className="rounded bg-[#F1F6F2] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#29512F]">
                        {item.equipment}
                      </span>
                      <div className="flex items-center gap-0.5 text-[#DC9A0E]" aria-label="5 out of 5 stars">
                        {Array.from({ length: 5 }).map((_, starIdx) => (
                          <Star
                            key={starIdx}
                            className="h-3.5 w-3.5 fill-[#DC9A0E] text-[#DC9A0E]"
                          />
                        ))}
                      </div>
                    </div>

                    {item.photoUrl && (
                      <img
                        src={item.photoUrl}
                        alt={`${item.equipment} owner install`}
                        loading="lazy"
                        className="mt-3 h-36 w-full rounded object-cover"
                      />
                    )}

                    <blockquote className="mt-4 min-h-[84px] text-[14px] leading-[1.6] text-[#333333]">
                      &ldquo;{item.quote}&rdquo;
                    </blockquote>

                    <footer className="mt-4 flex items-center justify-between border-t border-[#F0F0F0] pt-3 text-[12px]">
                      <span className="font-bold text-[#122014]">{item.name}</span>
                      <span className="font-medium text-[#69727D]">{item.location}</span>
                    </footer>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 5. Dual Audience Split: Direct Tractor Owners (D2C) vs. Dealers & Pro Program (B2B) */}
      <section className="border-t border-[#EAEAEA] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          {/* Left: Direct Tractor Owners (D2C + Fitment + Financing) */}
          <div className="tc-reveal tc-reveal-d1 border-t-4 border-[#29512F] bg-[#F5F7F5] px-6 py-12 sm:px-12 lg:px-16">
            <div className="max-w-[580px]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#005829]">
                <Tractor className="h-3.5 w-3.5" />
                For Tractor &amp; Mower Owners
              </span>
              <h2 className="font-poppins-serif mt-3 text-[28px] font-semibold leading-tight text-[#122014] sm:text-[32px]">
                Direct-to-Owner Canopies &amp; Instant Fitment
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#444444]">
                Match your exact ROPS frame in 30 seconds, order direct with flat-rate shipping, or split your build into 4 interest-free payments at checkout.
              </p>

              <ul className="mt-5 space-y-2 text-[13px] font-medium text-[#122014]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#005829]" />
                  <span>Instant 3-Step ROPS Fitment Verification</span>
                </li>
                <li className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 shrink-0 text-[#005829]" />
                  <span>Flexible 4-Installment Checkout on Orders $100+</span>
                </li>
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#005829]" />
                  <span>Bolt-On No-Drill Install Hardware Included</span>
                </li>
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate?.('fitment')}
                  className="min-h-[44px] cursor-pointer rounded-[4px] bg-[#005829] px-6 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#29512F]"
                >
                  Find My Canopy
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.('shop')}
                  className="min-h-[44px] cursor-pointer rounded-[4px] border border-[#29512F] bg-white px-6 py-2.5 text-[14px] font-semibold text-[#29512F] transition-colors hover:bg-[#F1F6F2]"
                >
                  Shop Direct
                </button>
              </div>
            </div>
          </div>

          {/* Right: Authorized Dealers & Pro Program (B2B Wholesale) */}
          <div className="tc-reveal tc-reveal-d2 border-t-4 border-[#DC9A0E] bg-[#122014] px-6 py-12 text-white sm:px-12 lg:px-16">
            <div className="max-w-[580px]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#86EFAC]">
                <Building2 className="h-3.5 w-3.5" />
                Dealers &amp; Fleet Pro Program
              </span>
              <h2 className="font-poppins-serif mt-3 text-[28px] font-semibold leading-tight text-white sm:text-[32px]">
                Partner Wholesale Pricing &amp; NET-30 Terms
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-white/85">
                Stock OEM-matched aluminum canopies on your showroom floor or outfit commercial fleets with dedicated dealer discounts, PO billing, and quick-order tools.
              </p>

              <ul className="mt-5 space-y-2 text-[13px] font-medium text-white/90">
                <li className="flex items-center gap-2">
                  <BadgePercent className="h-4 w-4 shrink-0 text-[#86EFAC]" />
                  <span>Automatic 20% Off MSRP Wholesale Tier Pricing</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86EFAC]" />
                  <span>NET-30 Terms &amp; Purchase Order (PO #) Checkout</span>
                </li>
                <li className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 shrink-0 text-[#86EFAC]" />
                  <span>Dedicated Wholesale Quick-Order Portal &amp; Order History</span>
                </li>
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate?.('dealer-portal')}
                  className="min-h-[44px] cursor-pointer rounded-[4px] bg-[#DC9A0E] px-6 py-2.5 text-[14px] font-semibold text-[#122014] transition-colors hover:bg-[#e8aa24]"
                >
                  {dealerSession
                    ? `Open Dealer Portal (${dealerSession.discountPercent}% Off)`
                    : 'Dealer Account Login'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate?.('become-a-dealer')}
                  className="min-h-[44px] cursor-pointer rounded-[4px] border border-white/35 bg-transparent px-6 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Apply to Become a Dealer
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Bottom Full-Width Showcase Banner (500px desktop height, background-position: top center) */}
      <section
        className="mt-[3px] h-[240px] w-full bg-cover bg-top bg-no-repeat sm:h-[360px] lg:h-[500px]"
        style={{ backgroundImage: `url('${companyInfo.bottomBannerSrc}')` }}
        aria-label="Tractor canopies showcase banner"
      />
    </main>
  );
}
