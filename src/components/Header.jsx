import React, { useEffect, useMemo, useState } from 'react';
import {
  Mail,
  Phone,
  ShoppingCart,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Lock,
  Building2,
  Compass,
  Search,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo, OemBrandLogo, ProductVisual } from './BrandVisuals';

const UTILITY_TICKER_ITEMS = [
  { label: 'Free ROPS Fitment Check', page: 'fitment' },
  { label: 'Ships Nationwide in 3-5 Business Days', page: 'shop' },
  { label: 'OEM Color-Matched Aluminum', page: 'brands' },
  { label: 'Dealer & Fleet Pricing Available', page: 'dealer-portal' },
];

const getTickerItems = (promoTicker) => {
  if (!Array.isArray(promoTicker) || promoTicker.length === 0) {
    return UTILITY_TICKER_ITEMS;
  }
  const normalized = promoTicker
    .map((entry, idx) => {
      if (typeof entry === 'string') {
        const label = entry.trim();
        if (!label) return null;
        const matched = UTILITY_TICKER_ITEMS.find(
          (item) => item.label.toLowerCase() === label.toLowerCase()
        );
        return {
          label,
          page: matched?.page || UTILITY_TICKER_ITEMS[idx % UTILITY_TICKER_ITEMS.length]?.page || 'shop',
        };
      }
      const label = String(entry?.label || '').trim();
      return label ? { label, page: entry?.page || 'shop' } : null;
    })
    .filter(Boolean);
  return normalized.length > 0 ? normalized : UTILITY_TICKER_ITEMS;
};

const activeTickerFallback = UTILITY_TICKER_ITEMS[0];

export default function Header({
  currentPage,
  onNavigate,
  cartCount,
  cartSubtotal,
  onOpenCart,
  onOpenFitmentModal,
  onOpenSearch,
  mobileOpen: controlledMobileOpen,
  onSetMobileOpen,
}) {
  const {
    companyInfo,
    navItems,
    brands,
    products,
    fitmentRows,
    adminSession,
    dealerSession,
  } = useStore();
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const [expandedMobileMenu, setExpandedMobileMenu] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [tickerIndex, setTickerIndex] = useState(0);

  const brandModelCounts = useMemo(() => {
    const counts = {};
    fitmentRows.forEach((row) => {
      counts[row.brand] = (counts[row.brand] || 0) + 1;
    });
    return counts;
  }, [fitmentRows]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const tickerItems = getTickerItems(companyInfo?.promoTicker);

  useEffect(() => {
    const timer = setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % tickerItems.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [tickerItems.length]);

  const mobileOpen =
    typeof controlledMobileOpen === 'boolean'
      ? controlledMobileOpen
      : internalMobileOpen;
  const setMobileOpen = (next) => {
    if (typeof onSetMobileOpen === 'function') {
      onSetMobileOpen(next);
    } else {
      setInternalMobileOpen(next);
    }
  };

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleLinkClick = (item) => {
    setMobileOpen(false);
    setExpandedMobileMenu(null);
    if (item.page === 'brand' || item.page === 'series' || item.page === 'model') {
      onNavigate(item.page, {
        brand: item.filterBrand,
        series: item.filterSeries,
        model: item.filterModel,
      });
    } else if (item.page === 'products') {
      onNavigate('products', {
        brand: item.filterBrand || 'All',
        category: item.filterCategory || 'All',
      });
    } else if (item.page === 'shop' || item.filterBrand || item.filterCategory) {
      onNavigate('shop', {
        brand: item.filterBrand || 'All',
        category: item.filterCategory || 'All',
      });
    } else if (item.page) {
      onNavigate(item.page);
    }
  };

  const safeTickerIdx = tickerIndex % tickerItems.length;
  const activeTicker = tickerItems[safeTickerIdx] || activeTickerFallback;

  return (
    <header
      id="masthead"
      className={`sticky top-0 z-[99] w-full bg-white transition-shadow duration-300 ${scrolled ? 'shadow-md' : ''
        }`}
    >
      {/* Top Utility Bar (#29512F) with Rotating Promo Ticker */}
      <div className="w-full bg-[#29512F] text-white transition-all duration-300">
        <div
          className={`mx-auto flex max-w-[1905px] flex-col items-center justify-between gap-1.5 px-4 text-[13px] transition-all duration-300 md:flex-row md:px-[50px] md:text-[15px] ${scrolled ? 'py-[4px]' : 'py-[7px]'
            }`}
        >
          <div className="flex flex-wrap items-center justify-center gap-4 md:gap-[26px]">
            <a
              href={`mailto:${companyInfo.email}`}
              className="flex items-center gap-2 font-normal leading-[24px] text-white transition-opacity hover:opacity-85"
              style={{ textShadow: '0px 0px 10px rgba(0,0,0,0.3)' }}
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>{companyInfo.email}</span>
            </a>
            <a
              href={companyInfo.phoneHref}
              className="flex items-center gap-2 font-normal leading-[24px] text-white transition-opacity hover:opacity-85"
              style={{ textShadow: '0px 0px 10px rgba(0,0,0,0.3)' }}
            >
              <Phone className="h-3.5 w-3.5 shrink-0" />
              <span>{companyInfo.phoneDisplay}</span>
            </a>
          </div>

          {/* Cycling Promo / Shipping Ticker */}
          <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-0.5 text-[12px] font-medium text-[#E8F5E9] xl:text-[13px]">
            <button
              key={activeTicker.label}
              type="button"
              onClick={() => handleLinkClick({ page: activeTicker.page })}
              className="tc-animate-ticker cursor-pointer whitespace-nowrap hover:underline"
            >
              {activeTicker.label}
            </button>
            <div className="hidden items-center gap-1 sm:flex" aria-label="Ticker progress">
              {tickerItems.map((item, idx) => (
                <button
                  key={`${item.label}-${idx}`}
                  type="button"
                  onClick={() => setTickerIndex(idx)}
                  aria-label={item.label}
                  className={`h-1.5 w-1.5 cursor-pointer rounded-full transition-all ${idx === safeTickerIdx ? 'w-3 bg-white' : 'bg-white/40 hover:bg-white/70'
                    }`}
                />
              ))}
            </div>
          </div>

          <nav
            className="hidden flex-wrap items-center justify-center gap-x-4 gap-y-1 py-[2px] sm:flex md:gap-5"
            aria-label="Secondary links"
          >
            <button
              type="button"
              onClick={() => handleLinkClick({ page: 'become-a-dealer' })}
              className="cursor-pointer font-normal leading-[26px] text-white transition-colors hover:text-[#D1E7D5]"
              style={{ textShadow: '0px 0px 10px rgba(0,0,0,0.3)' }}
            >
              Become a Dealer
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick({ page: 'dealer-portal' })}
              className="inline-flex cursor-pointer items-center gap-1 font-normal leading-[26px] text-white/95 transition-colors hover:text-[#D1E7D5]"
              style={{ textShadow: '0px 0px 10px rgba(0,0,0,0.3)' }}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>
                {dealerSession
                  ? `Dealer (${dealerSession.discountPercent}% Off)`
                  : 'Dealer Login'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick({ page: 'contact' })}
              className="cursor-pointer font-normal leading-[26px] text-white transition-colors hover:text-[#D1E7D5]"
              style={{ textShadow: '0px 0px 10px rgba(0,0,0,0.3)' }}
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick({ page: 'admin' })}
              className="inline-flex cursor-pointer items-center gap-1 font-normal leading-[26px] text-white/90 transition-colors hover:text-[#D1E7D5]"
              style={{ textShadow: '0px 0px 10px rgba(0,0,0,0.3)' }}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>{adminSession ? 'Back Office' : 'Admin'}</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Main Header Bar (collapses slightly on scroll > 40px) */}
      <div
        className={`mx-auto flex max-w-[1905px] items-center justify-between px-4 transition-all duration-300 md:px-[44px] xl:px-[60px] ${scrolled ? 'py-[5px]' : 'py-[10px]'
          }`}
      >
        <button
          type="button"
          onClick={() => handleLinkClick({ page: 'home' })}
          className="shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#29512F]"
          aria-label="Tractorcanopz Home"
        >
          <BrandLogo
            className={`transition-all duration-300 ${scrolled
              ? 'w-[145px] sm:w-[190px] lg:w-[215px] xl:w-[255px]'
              : 'w-[155px] sm:w-[215px] lg:w-[245px] xl:w-[300px]'
              }`}
          />
        </button>

        {/* Desktop Menubar */}
        <nav className="hidden items-center lg:flex" aria-label="Primary navigation">
          <ul className="flex items-center">
            {navItems.map((item) => {
              const isActive = currentPage === item.page;
              const isBrandsMega = item.label === 'Brands' && item.children?.length;
              const isProductsMega = item.label === 'Products' && item.children?.length;
              const navHeightClass = scrolled ? 'h-[62px]' : 'h-[80px]';

              return (
                <li key={item.label} className="tc-nav-item relative">
                  <button
                    type="button"
                    onClick={() => handleLinkClick(item)}
                    className={`flex ${navHeightClass} cursor-pointer items-center gap-1.5 px-[10px] xl:px-[14px] text-[14px] xl:text-[15px] font-medium leading-[24px] whitespace-nowrap transition-all duration-300 ${isActive ? 'text-[#707070]' : 'text-black hover:text-[#707070]'
                      }`}
                  >
                    <span>{item.label}</span>
                    {item.children && (
                      <ChevronDown className="h-3.5 w-3.5 text-[#101010] transition-transform duration-300" />
                    )}
                  </button>

                  {/* Visual Mega-Menu: Brands */}
                  {isBrandsMega && (
                    <div className="tc-dropdown-panel absolute left-[-110px] top-full z-50 w-[680px] max-w-[calc(100vw-32px)] border border-[#DADADA] bg-white p-5 xl:w-[780px]">
                      <div className="mb-3 flex items-center justify-between border-b border-[#EAEAEA] pb-2.5">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#29512F]">
                            Master Fitment Directory
                          </span>
                          <h3 className="text-[15px] font-semibold text-[#122014]">
                            Shop Canopies by Tractor &amp; Mower Brand
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLinkClick({ page: 'brands' })}
                          className="cursor-pointer text-[13px] font-semibold text-[#005829] hover:underline"
                        >
                          View All Brands →
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-2 grid grid-cols-2 gap-2">
                          {item.children.map((sub) => {
                            const brandName = sub.filterBrand || sub.label;
                            const cfg = brands[brandName];
                            const modelCount = brandModelCounts[brandName] || 0;
                            return (
                              <div
                                key={sub.label}
                                className="rounded border border-[#ECECEC] bg-[#FAFAFA] p-2.5 transition-colors hover:border-[#29512F]/40 hover:bg-[#F3F8F3]"
                              >
                                <button
                                  type="button"
                                  onClick={() => handleLinkClick(sub)}
                                  className="flex w-full cursor-pointer items-center justify-between text-left"
                                >
                                  <OemBrandLogo
                                    brand={brandName}
                                    logoUrl={cfg?.logoUrl}
                                    accentHex={cfg?.accentHex}
                                    compact
                                  />
                                  {modelCount > 0 && (
                                    <span className="text-[11px] font-medium text-[#69727D]">
                                      {modelCount}
                                    </span>
                                  )}
                                </button>
                                {sub.children && sub.children.length > 0 && (
                                  <div className="mt-1.5 flex flex-wrap gap-1 border-t border-[#EAEAEA] pt-1.5">
                                    {sub.children.slice(1, 4).map((seriesLink) => (
                                      <button
                                        key={seriesLink.label}
                                        type="button"
                                        onClick={() => handleLinkClick(seriesLink)}
                                        className="cursor-pointer rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#444444] ring-1 ring-[#E0E0E0] hover:text-[#29512F] hover:ring-[#29512F]"
                                      >
                                        {seriesLink.label}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {/* Right Callout Panel */}
                        <div className="flex flex-col justify-between rounded border border-[#D8E5DA] bg-[#F4F8F4] p-4">
                          <div>
                            <div className="mb-2 inline-flex items-center gap-1.5 rounded bg-[#29512F] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                              <Sparkles className="h-3 w-3" />
                              <span>ROPS Match Tool</span>
                            </div>
                            <h4 className="text-[15px] font-bold text-[#122014]">
                              Need Help Matching?
                            </h4>
                            <p className="mt-1.5 text-[12px] leading-[1.55] text-[#444444]">
                              Select your tractor make, year, and model to confirm ROPS profile, clamp size, and OEM finish in seconds.
                            </p>
                          </div>
                          <div className="mt-4 space-y-2">
                            <button
                              type="button"
                              onClick={() => onOpenFitmentModal?.()}
                              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[3px] bg-[#005829] px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#29512F]"
                            >
                              <Compass className="h-3.5 w-3.5" />
                              <span>Find My Canopy</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLinkClick({ page: 'fitment' })}
                              className="block w-full cursor-pointer text-center text-[12px] font-semibold text-[#29512F] hover:underline"
                            >
                              Open Full Fitment Guide
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Visual Mega-Menu: Products & Categories */}
                  {isProductsMega && (
                    <div className="tc-dropdown-panel absolute right-[-140px] top-full z-50 w-[680px] max-w-[calc(100vw-32px)] border border-[#DADADA] bg-white p-5 xl:w-[760px]">
                      <div className="mb-3 flex items-center justify-between border-b border-[#EAEAEA] pb-2.5">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#29512F]">
                            Catalog Categories
                          </span>
                          <h3 className="text-[15px] font-semibold text-[#122014]">
                            Aluminum Canopies, Brackets &amp; Tractor Accessories
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLinkClick({ page: 'shop' })}
                          className="cursor-pointer text-[13px] font-semibold text-[#005829] hover:underline"
                        >
                          Shop All Products →
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-2 grid grid-cols-2 gap-2">
                          {item.children.map((sub) => {
                            const catName = sub.filterCategory || sub.label;
                            const sampleProduct = products.find(
                              (p) =>
                                String(p.category || '').toLowerCase() ===
                                String(catName).toLowerCase()
                            );
                            return (
                              <button
                                key={sub.label}
                                type="button"
                                onClick={() => handleLinkClick(sub)}
                                className="flex cursor-pointer items-center gap-2.5 rounded border border-[#ECECEC] bg-[#FAFAFA] p-2 text-left transition-colors hover:border-[#29512F]/40 hover:bg-[#F3F8F3]"
                              >
                                <div className="flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-[#EAEAEA] bg-white p-0.5">
                                  {sampleProduct ? (
                                    <ProductVisual
                                      product={sampleProduct}
                                      fit="contain"
                                      className="h-full w-full"
                                    />
                                  ) : (
                                    <span className="h-2.5 w-2.5 rounded-full bg-[#29512F]" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate text-[13px] font-semibold text-[#122014]">
                                    {sub.label}
                                  </div>
                                  <div className="text-[11px] text-[#69727D]">
                                    {sampleProduct
                                      ? `From $${(sampleProduct.salePrice ?? sampleProduct.regularPrice ?? 0).toFixed(0)}`
                                      : 'Browse Category'}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Right Callout Panel */}
                        <div className="flex flex-col justify-between rounded border border-[#D8E5DA] bg-[#F4F8F4] p-4">
                          <div>
                            <div className="mb-2 inline-flex items-center gap-1.5 rounded bg-[#29512F] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                              <Sparkles className="h-3 w-3" />
                              <span>Instant Search &amp; Fit</span>
                            </div>
                            <h4 className="text-[15px] font-bold text-[#122014]">
                              Need Help Matching?
                            </h4>
                            <p className="mt-1.5 text-[12px] leading-[1.55] text-[#444444]">
                              Not sure which mount kit or canopy top fits your ROPS? Match by tractor model or search part numbers live.
                            </p>
                          </div>
                          <div className="mt-4 space-y-2">
                            <button
                              type="button"
                              onClick={() => onOpenFitmentModal?.()}
                              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[3px] bg-[#005829] px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#29512F]"
                            >
                              <Compass className="h-3.5 w-3.5" />
                              <span>Find My Canopy</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenSearch?.()}
                              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[3px] border border-[#29512F] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#29512F] hover:bg-[#EEF6EF]"
                            >
                              <Search className="h-3.5 w-3.5" />
                              <span>Search Catalog &amp; Models</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Standard Dropdown Menu (e.g. Owner Support) */}
                  {item.children && !isBrandsMega && !isProductsMega && (
                    <ul className="tc-dropdown-panel absolute left-0 top-full z-50 w-[230px] border border-[#DADADA] bg-[#F4F4F4] py-1">
                      {item.children.map((sub) => (
                        <li key={sub.label} className="tc-flyout-parent relative">
                          <button
                            type="button"
                            onClick={() => handleLinkClick(sub)}
                            className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left text-[14px] font-medium text-black transition-colors duration-200 hover:bg-[#EAEAEA] hover:text-[#29512F]"
                          >
                            <span>{sub.label}</span>
                            {sub.children && (
                              <ChevronRight className="h-3.5 w-3.5 text-[#101010]" />
                            )}
                          </button>

                          {sub.children && (
                            <ul className="tc-flyout-panel absolute left-full top-0 z-50 w-[230px] border border-[#DADADA] bg-[#F4F4F4] py-1">
                              {sub.children.map((nested) => (
                                <li key={nested.label}>
                                  <button
                                    type="button"
                                    onClick={() => handleLinkClick(nested)}
                                    className="block w-full cursor-pointer px-4 py-2.5 text-left text-[14px] font-medium text-black transition-colors duration-200 hover:bg-[#EAEAEA] hover:text-[#29512F]"
                                  >
                                    {nested.label}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Right Controls: Search Trigger, Cart Button (Desktop) & Mobile Controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => onOpenSearch?.()}
            className="hidden h-[41px] cursor-pointer items-center gap-2 border border-[#DADADA] bg-[#FAFAFA] px-3 text-[13px] font-medium text-[#444444] transition-all duration-200 hover:border-[#29512F] hover:bg-white hover:text-[#29512F] lg:flex"
            aria-label="Search products and tractor models"
            title="Search catalog & fitment models (Ctrl+K)"
          >
            <Search className="h-4 w-4 text-[#29512F]" />
            <span className="hidden xl:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="hidden h-[41px] cursor-pointer items-center gap-2.5 border border-[#69727D] bg-white px-[18px] xl:px-[22px] py-[12px] text-[15px] font-normal leading-none text-[#69727D] transition-all duration-300 hover:border-[#29512F] hover:text-[#29512F] lg:flex"
            aria-label="Open shopping cart"
          >
            <span>${cartSubtotal.toFixed(2)}</span>
            <span className="relative inline-flex items-center">
              <ShoppingCart className="h-4 w-4" />
              <span className="absolute -right-2.5 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-semibold text-white">
                {cartCount}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSearch?.()}
            className="flex h-10 w-10 cursor-pointer items-center justify-center border border-[#DADADA] text-[#122014] transition-colors hover:bg-[#F4F4F4] lg:hidden"
            aria-label="Open search"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex h-10 w-10 items-center justify-center border border-[#69727D] text-[#69727D] lg:hidden"
            aria-label="Open cart"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-semibold text-white">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-[#DADADA] text-[#122014] transition-colors hover:bg-[#F4F4F4] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Slide-In Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[110] flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation drawer"
        >
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="tc-animate-slide-left relative z-10 flex h-full w-[310px] max-w-[86vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#DADADA] px-5 py-4">
              <BrandLogo className="w-[140px]" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-[#DADADA] text-[#122014] hover:bg-[#F4F4F4]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {onOpenFitmentModal && (
              <div className="border-b border-[#EAEAEA] bg-[#F7FAF7] px-4 py-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenFitmentModal();
                  }}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[3px] bg-[#005829] px-4 py-2.5 text-[13px] font-semibold text-white shadow-xs transition-colors hover:bg-[#29512F]"
                >
                  <Compass className="h-4 w-4" />
                  <span>Find Canopy For Your Tractor</span>
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-4 py-3">
              <ul className="space-y-1">
                {navItems.map((item) => {
                  const isExpanded = expandedMobileMenu === item.label;
                  return (
                    <li key={item.label} className="border-b border-[#F1F1F1] pb-1">
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => handleLinkClick(item)}
                          className="flex-1 cursor-pointer py-2.5 text-left text-[15px] font-medium text-[#122014] hover:text-[#29512F]"
                        >
                          {item.label}
                        </button>
                        {item.children && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMobileMenu(isExpanded ? null : item.label)
                            }
                            aria-expanded={isExpanded}
                            className="cursor-pointer p-2.5 text-[#122014] hover:text-[#29512F]"
                            aria-label={`Toggle ${item.label} submenu`}
                          >
                            <ChevronDown
                              className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''
                                }`}
                            />
                          </button>
                        )}
                      </div>
                      {item.children && isExpanded && (
                        <ul className="mb-2 ml-3 space-y-1 border-l-2 border-[#29512F]/25 pl-3">
                          {item.children.map((sub) => (
                            <li key={sub.label}>
                              <button
                                type="button"
                                onClick={() => handleLinkClick(sub)}
                                className="block w-full cursor-pointer py-1.5 text-left text-[14px] text-[#444444] hover:text-[#29512F]"
                              >
                                {sub.label}
                              </button>
                              {sub.children && (
                                <ul className="ml-3 space-y-1 border-l border-[#DADADA] pl-2.5">
                                  {sub.children.map((nested) => (
                                    <li key={nested.label}>
                                      <button
                                        type="button"
                                        onClick={() => handleLinkClick(nested)}
                                        className="block w-full cursor-pointer py-1 text-left text-[13px] text-[#555555] hover:text-[#29512F]"
                                      >
                                        {nested.label}
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="border-t border-[#DADADA] bg-[#F8FAF8] px-4 py-3.5 text-[13px]">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleLinkClick({ page: 'dealer-portal' })}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-[#29512F]/30 bg-white px-2.5 py-2 font-semibold text-[#29512F] hover:bg-[#29512F] hover:text-white"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{dealerSession ? 'Dealer Portal' : 'Dealer Login'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick({ page: 'become-a-dealer' })}
                  className="cursor-pointer rounded border border-[#DADADA] bg-white px-2.5 py-2 font-medium text-[#122014] hover:border-[#29512F]"
                >
                  Become a Dealer
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick({ page: 'contact' })}
                  className="cursor-pointer rounded border border-[#DADADA] bg-white px-2.5 py-2 font-medium text-[#122014] hover:border-[#29512F]"
                >
                  Contact Us
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick({ page: 'admin' })}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-[#DADADA] bg-white px-2.5 py-2 font-medium text-[#122014] hover:border-[#29512F]"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{adminSession ? 'Back Office' : 'Admin'}</span>
                </button>
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[12px] text-[#444444]">
                <a href={companyInfo.phoneHref} className="font-semibold text-[#29512F]">
                  {companyInfo.phoneDisplay}
                </a>
                <a href={`mailto:${companyInfo.email}`} className="truncate pl-2 underline">
                  {companyInfo.email}
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
