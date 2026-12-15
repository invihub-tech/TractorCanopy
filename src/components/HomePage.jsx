import React, { useEffect, useRef, useState } from 'react';
import {
  BadgePercent,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ShieldCheck,
  Tractor,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';

export default function HomePage({ onSelectProduct, onNavigate }) {
  const { companyInfo, heroSlides, products, dealerSession } = useStore();
  const [heroIndex, setHeroIndex] = useState(0);
  const trackRef = useRef(null);
  const isPausedRef = useRef(false);

  const featuredList = products.filter((p) => p.featuredOnHome);
  const featuredProducts = featuredList.length > 0 ? featuredList : products.slice(0, 4);
  const marqueeProducts =
    featuredProducts.length > 1
      ? [...featuredProducts, ...featuredProducts]
      : featuredProducts;

  useEffect(() => {
    const el = trackRef.current;
    if (!el || featuredProducts.length <= 1) return undefined;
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
  }, [featuredProducts.length]);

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
    <main>
      {/* 1. Full-Width Hero Carousel (Slider Revolution SR7_3_1 — pure photography, 600px desktop) */}
      <section
        className="relative h-[210px] w-full overflow-hidden bg-[#1E3521] sm:h-[360px] md:h-[460px] lg:h-[600px]"
        aria-label="Featured canopies showcase"
      >
        {heroSlides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-700 ${
              idx === heroIndex ? 'z-10 opacity-100' : 'z-0 opacity-0'
            }`}
          >
            <img
              src={slide.src}
              alt={slide.alt}
              className={`h-full w-full object-cover ${
                idx === 0 ? 'object-top' : 'object-center'
              }`}
            />
          </div>
        ))}

        {/* Hero Prev / Next Circular Arrows */}
        <button
          type="button"
          onClick={handleHeroPrev}
          aria-label="Previous slide"
          className="absolute left-5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#333333]/82 text-white transition-colors duration-300 hover:bg-black"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={handleHeroNext}
          aria-label="Next slide"
          className="absolute right-5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[#333333]/82 text-white transition-colors duration-300 hover:bg-black"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </section>

      {/* 2. Intro Value Proposition Strip */}
      <section className="bg-white pb-[20px] pt-[25px]">
        <div className="tc-container text-center">
          <p className="text-[16px] font-semibold leading-[22.4px] text-[#29512F]">
            {companyInfo.aboutCopy}
          </p>
        </div>
      </section>

      {/* 3. About Us Section (#F0F0F0 surface) */}
      <section className="bg-[#F0F0F0] py-[30px]">
        <div className="tc-container">
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12">
            <div className="flex justify-center">
              <img
                src={companyInfo.aboutCutoutHomeSrc}
                alt="Frame 36 (6)"
                width={400}
                height={400}
                className="block h-auto w-full max-w-[400px] object-contain"
              />
            </div>
            <div>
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

      {/* 4. Products Auto-Scrolling Carousel Section (Right-to-Left continuous loop) */}
      <section className="bg-white pb-[50px] pt-[20px]">
        <div className="tc-container">
          <h2 className="font-poppins-serif mb-8 text-center text-[33.6px] font-semibold leading-[1] text-[#29512F]">
            Products
          </h2>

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
                <article
                  key={`${product.id}-${idx}`}
                  onClick={() => onSelectProduct(product)}
                  className="group relative w-[calc(50%-8px)] shrink-0 cursor-pointer border border-[#F1F1F1] bg-white p-3 transition-shadow duration-300 hover:shadow-md md:w-[calc(25%-18px)]"
                >
                  {product.onSale && (
                    <span className="font-roboto absolute right-3 top-3 z-10 text-[12px] font-normal tracking-wide text-[#444444]">
                      SALE!
                    </span>
                  )}

                  <div className="aspect-[700/528] w-full overflow-hidden bg-white">
                    <ProductVisual
                      product={product}
                      fit="contain"
                      className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  <h4 className="font-poppins-serif mt-4 min-h-[44px] text-center text-[16px] font-normal leading-[21.6px] text-[#444444] transition-colors duration-300 group-hover:text-[#DC9A0E] md:text-[18px]">
                    {product.name}
                  </h4>
                </article>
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

      {/* 5. Dual Audience Split: Direct Tractor Owners (D2C) vs. Dealers & Pro Program (B2B) */}
      <section className="border-t border-[#EAEAEA] bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          {/* Left: Direct Tractor Owners (D2C + Fitment + Financing) */}
          <div className="border-t-4 border-[#29512F] bg-[#F5F7F5] px-6 py-12 sm:px-12 lg:px-16">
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
          <div className="border-t-4 border-[#DC9A0E] bg-[#122014] px-6 py-12 text-white sm:px-12 lg:px-16">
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
