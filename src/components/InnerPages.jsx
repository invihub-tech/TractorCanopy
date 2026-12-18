import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Phone,
  Building2,
  Plus,
  Minus,
  CheckCircle2,
  Upload,
  Star,
  Facebook,
  Instagram,
  Twitter,
  Youtube,
  Search,
  Navigation,
  ExternalLink,
  FileDown,
  Camera,
  Package,
} from 'lucide-react';
import {
  INNER_BANNERS,
  TERMS_SECTIONS,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { AmazonBadgeLogo, EbayBadgeLogo } from './BrandVisuals';
import { openPrintableRopsWorksheet } from '../utils/printGuides';
import { sanitizeEmbedUrl, sanitizeHref } from '../utils/urlSafety';

function BannerHero({ title, breadcrumbLabel, bgImage, overlayColor, overlayOpacity, onNavigate }) {
  return (
    <section
      className="relative overflow-hidden py-[60px] text-white"
      style={{
        backgroundImage: bgImage ? `url('${bgImage}')` : undefined,
        backgroundColor: overlayColor,
        backgroundPosition: 'center',
        backgroundSize: 'cover',
      }}
    >
      <div
        className="absolute inset-0"
        style={{ backgroundColor: overlayColor, opacity: overlayOpacity }}
      />
      <div className="tc-container relative z-10 text-center md:text-left">
        <h1 className="font-poppins-serif text-[32px] font-semibold uppercase tracking-wide">
          {title}
        </h1>
        <p className="mt-1.5 text-[14px] text-white/90">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="cursor-pointer hover:underline"
          >
            Home
          </button>{' '}
          &gt; {breadcrumbLabel || title}
        </p>
      </div>
    </section>
  );
}

export function AboutPage({ onNavigate }) {
  const { aboutParagraphs, companyInfo } = useStore();
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % INNER_BANNERS.aboutSlides.length);
    }, 4500);
    return () => clearInterval(id);
  }, []);

  return (
    <main className="bg-white">
      {/* Elementor background slideshow banner (padding: 150px 0, overlay opacity: 0.57) */}
      <section className="relative overflow-hidden py-[120px] md:py-[150px]">
        {INNER_BANNERS.aboutSlides.map((src, idx) => (
          <img
            key={src}
            src={src}
            alt="Tractorcanopz field showcase"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${idx === slideIdx ? 'opacity-100' : 'opacity-0'
              }`}
          />
        ))}
        <div className="absolute inset-0 bg-black/57" />
        <div className="tc-container relative z-10 text-white">
          <h1 className="font-poppins-serif text-[34px] font-semibold uppercase">
            About Us
          </h1>
          <p className="mt-1 text-[14px] text-white/85">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer hover:underline"
            >
              Home
            </button>{' '}
            &gt; About Us
          </p>
        </div>
      </section>

      {/* Section 1: Cutout tractor image left + Paragraphs 1-2 right */}
      <section className="py-12">
        <div className="tc-container grid grid-cols-1 items-center gap-10 md:grid-cols-2">
          <div className="flex justify-center">
            <img
              src={companyInfo.aboutCutoutFullSrc}
              alt="John Deere tractor fitted with green aluminum canopy"
              width={550}
              height={412}
              className="block h-auto w-full max-w-[550px] object-contain"
            />
          </div>
          <div className="space-y-4 text-[15px] leading-[1.7] text-[#122014]">
            <p>{aboutParagraphs[0]}</p>
            <p>{aboutParagraphs[1]}</p>
          </div>
        </div>
      </section>

      {/* Section 2: #F1F1F1 lower band with Paragraphs 3-5 left + canopy photo right */}
      <section className="bg-[#F1F1F1] py-12">
        <div className="tc-container grid grid-cols-1 items-center gap-10 md:grid-cols-2">
          <div className="space-y-4 text-[15px] leading-[1.7] text-[#122014]">
            <p>{aboutParagraphs[2]}</p>
            {aboutParagraphs[3] && (
              <p className="italic text-[#444444]">{aboutParagraphs[3]}</p>
            )}
            {aboutParagraphs.slice(4).map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
          <div className="mx-auto w-full max-w-[440px] overflow-hidden rounded border border-[#DADADA] bg-white p-3 shadow-sm">
            <img
              src={INNER_BANNERS.aboutBodyRight}
              alt="Tractorcanopz 7-stage powder coated aluminum canopy"
              width={1600}
              height={1600}
              className="block aspect-square h-auto w-full object-contain"
            />
          </div>
        </div>
      </section>
    </main>
  );
}

export function ContactPage({ onNavigate }) {
  const { companyInfo, recordSubmission } = useStore();
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    recordSubmission('contact', form);
    setSent(true);
    setTimeout(() => {
      setSent(false);
      setForm({ name: '', phone: '', email: '', message: '' });
    }, 3000);
  };

  const socialLinks = [
    { name: 'Instagram', href: sanitizeHref(companyInfo.instagramUrl), Icon: Instagram },
    { name: 'Facebook', href: sanitizeHref(companyInfo.facebookUrl), Icon: Facebook },
    { name: 'Twitter', href: sanitizeHref(companyInfo.twitterUrl), Icon: Twitter },
    { name: 'YouTube', href: sanitizeHref(companyInfo.youtubeUrl), Icon: Youtube },
  ].filter((item) => Boolean(item.href));

  const safeEbayUrl = sanitizeHref(companyInfo.ebayUrl);
  const safeAmazonUrl = sanitizeHref(companyInfo.amazonUrl);

  return (
    <main className="bg-white">
      <div className="tc-container py-12 text-center">
        <h1 className="font-poppins-serif text-[34px] font-semibold text-[#29512F]">
          Contact Us
        </h1>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="border border-[#F1F1F1] bg-white p-6 shadow-xs">
            <MapPin className="mx-auto mb-3 h-7 w-7 text-[#29512F]" />
            <h2 className="text-[16px] font-semibold text-[#122014]">Address</h2>
            <p className="mt-2 text-[14px] text-[#444444]">
              {companyInfo.legalName}
              <br />
              {companyInfo.address}
            </p>
          </div>

          <div className="border border-[#F1F1F1] bg-white p-6 shadow-xs">
            <Phone className="mx-auto mb-3 h-7 w-7 text-[#29512F]" />
            <h2 className="text-[16px] font-semibold text-[#122014]">Get in Touch</h2>
            <p className="mt-2 text-[14px] text-[#444444]">
              Call:{' '}
              <a
                href={companyInfo.phoneHref}
                className="font-medium text-[#29512F] hover:underline"
              >
                {companyInfo.phoneDisplay}
              </a>
              <br />
              Mail:{' '}
              <a
                href={`mailto:${companyInfo.email}`}
                className="font-medium text-[#29512F] hover:underline"
              >
                {companyInfo.email}
              </a>
            </p>
          </div>

          <div className="border border-[#F1F1F1] bg-white p-6 shadow-xs">
            <Building2 className="mx-auto mb-3 h-7 w-7 text-[#29512F]" />
            <h2 className="text-[16px] font-semibold text-[#122014]">Dealerships</h2>
            <p className="mt-2 text-[14px] text-[#444444]">
              Want to becoming a dealer?{' '}
              <button
                type="button"
                onClick={() => onNavigate('become-a-dealer')}
                className="cursor-pointer font-semibold text-[#005829] underline"
              >
                Click Here
              </button>
            </p>
          </div>
        </div>

        {(socialLinks.length > 0 || safeEbayUrl || safeAmazonUrl) && (
          <div className="mt-8 flex flex-col items-center justify-between gap-4 border border-[#F1F1F1] bg-[#F8FAF8] px-6 py-5 sm:flex-row">
            <div className="text-center sm:text-left">
              <h2 className="text-[15px] font-semibold text-[#122014]">
                Follow &amp; Connect With Us
              </h2>
              <p className="text-[13px] text-[#69727D]">
                Reach Tractorcanopz on social media or visit our official marketplace stores.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {socialLinks.map(({ name, href, Icon }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  title={name}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#29512F]/25 bg-white px-4 text-[13px] font-semibold text-[#122014] shadow-xs transition-all hover:border-[#29512F] hover:bg-[#357A41] hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                  <span>{name}</span>
                </a>
              ))}

              {safeEbayUrl && (
                <a
                  href={safeEbayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Visit Tractorcanopz on eBay"
                  className="flex h-10 w-[72px] items-center justify-center rounded border border-[#122014] bg-black px-2 py-1 transition-opacity hover:opacity-85"
                >
                  <EbayBadgeLogo />
                </a>
              )}

              {safeAmazonUrl && (
                <a
                  href={safeAmazonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Visit Tractorcanopz on Amazon"
                  className="flex h-10 w-[72px] items-center justify-center rounded border border-[#DADADA] bg-white px-2 py-1 transition-opacity hover:opacity-85"
                >
                  <AmazonBadgeLogo />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      <section className="bg-[#F0F0F0] py-12">
        <div className="tc-container">
          <h2 className="font-poppins-serif mb-6 text-center text-[28px] font-semibold text-[#29512F]">
            Send a message
          </h2>

          {sent ? (
            <div className="rounded bg-white p-8 text-center shadow-sm">
              <CheckCircle2 className="mx-auto mb-2 h-12 w-12 text-[#005829]" />
              <p className="text-[16px] font-semibold text-[#122014]">
                Thank you for contacting Tractorcanopz!
              </p>
              <p className="mt-1 text-[14px] text-[#69727D]">
                Our team will respond to {form.email || 'your inquiry'} within 1 business
                day.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
              />
              <input
                type="tel"
                required
                placeholder="Phone Number *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
              />
              <input
                type="email"
                required
                placeholder="Email *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
              />
              <textarea
                rows={4}
                placeholder="Message"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full cursor-pointer bg-[#005829] py-3.5 text-[15px] font-medium text-white transition-colors hover:bg-[#29512F]"
              >
                Send
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}

export function DealerPage({ onNavigate }) {
  const {
    dealerLocations = [],
    brandOrder = [],
    recordSubmission,
    fetchDealerLocationsQuery,
  } = useStore();
  const [form, setForm] = useState({
    dealership: '',
    contactName: '',
    phone: '',
    email: '',
    address: '',
    w9Name: '',
  });
  const [submitted, setSubmitted] = useState(false);

  // Authorized Dealer Directory / Locator Filters
  const [searchText, setSearchText] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [zipFilter, setZipFilter] = useState('');
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [selectedMapLocId, setSelectedMapLocId] = useState(null);
  const [remoteLocations, setRemoteLocations] = useState(null);

  useEffect(() => {
    let active = true;
    fetchDealerLocationsQuery({
      state: stateFilter,
      zip: zipFilter,
      brand: brandFilter,
      q: searchText,
    }).then((rows) => {
      if (active && Array.isArray(rows)) {
        setRemoteLocations(rows);
      }
    });
    return () => {
      active = false;
    };
  }, [stateFilter, zipFilter, brandFilter, searchText, fetchDealerLocationsQuery]);

  const activeLocations = (dealerLocations || []).filter((loc) => loc.active !== false);

  const availableStates = Array.from(
    new Set(activeLocations.map((loc) => loc.state).filter(Boolean))
  ).sort();

  const filteredLocations =
    remoteLocations !== null
      ? remoteLocations
      : activeLocations.filter((loc) => {
          if (stateFilter !== 'ALL' && loc.state !== stateFilter) return false;
          if (zipFilter.trim() && !String(loc.zip || '').startsWith(zipFilter.trim())) {
            return false;
          }
          if (
            brandFilter !== 'ALL' &&
            !String(loc.brandsCarried || '').toLowerCase().includes(brandFilter.toLowerCase())
          ) {
            return false;
          }
          const q = searchText.trim().toLowerCase();
          if (q) {
            const hay = `${loc.name} ${loc.city} ${loc.state} ${loc.zip} ${loc.address} ${loc.brandsCarried}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });

  const handleSubmit = (e) => {
    e.preventDefault();
    recordSubmission('dealer_application', form);
    setSubmitted(true);
  };

  return (
    <main className="bg-white py-12">
      <div className="tc-container space-y-12">
        {/* 1. Authorized Dealer Directory / ZIP & State Locator */}
        <section aria-label="Authorized dealer locator">
          <div className="mb-6 flex flex-col items-start justify-between gap-4 border-b border-[#EAEAEA] pb-5 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#005829]">
                <MapPin className="h-3.5 w-3.5" />
                Authorized Dealer Directory
              </span>
              <h1 className="font-poppins-serif mt-2 text-[30px] font-semibold uppercase text-[#29512F] sm:text-[34px]">
                Find an Authorized Dealer Near You
              </h1>
              <p className="mt-1 text-[14px] text-[#444444]">
                Filter stocked Tractorcanopz dealerships by ZIP code, state, city, or tractor brand carried.
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('dealer-portal')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-[#29512F] bg-[#F7FAF7] px-4 py-2 text-[13px] font-semibold text-[#29512F] hover:bg-[#29512F] hover:text-white"
              >
                <Building2 className="h-4 w-4" />
                Partner Dealer Login
              </button>
            )}
          </div>

          {/* Filter Toolbar */}
          <div className="mb-6 grid grid-cols-1 gap-3 rounded-lg border border-[#D8E5DA] bg-[#F4F8F4] p-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#69727D]" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search dealership name or city..."
                className="w-full rounded border border-[#C8D6CA] bg-white py-2 pl-9 pr-3 text-[13px] text-[#122014] focus:border-[#29512F] focus:outline-none"
              />
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              value={zipFilter}
              onChange={(e) => setZipFilter(e.target.value)}
              placeholder="ZIP prefix (e.g. 300)"
              className="rounded border border-[#C8D6CA] bg-white px-3 py-2 text-[13px] text-[#122014] focus:border-[#29512F] focus:outline-none"
            />

            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              aria-label="Filter dealers by state"
              className="rounded border border-[#C8D6CA] bg-white px-3 py-2 text-[13px] text-[#122014] focus:border-[#29512F] focus:outline-none"
            >
              <option value="ALL">All States ({availableStates.length})</option>
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              aria-label="Filter dealers by brand carried"
              className="rounded border border-[#C8D6CA] bg-white px-3 py-2 text-[13px] text-[#122014] focus:border-[#29512F] focus:outline-none"
            >
              <option value="ALL">All Tractor Brands</option>
              {brandOrder.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Directory Results Grid */}
          {filteredLocations.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#DADADA] bg-[#FAFAFA] p-10 text-center">
              <p className="text-[15px] font-semibold text-[#122014]">
                No authorized dealers matched that ZIP, state, or brand filter.
              </p>
              <p className="mt-1 text-[13px] text-[#69727D]">
                Order direct online with 3–5 day nationwide shipping or reset filters to see all partner locations.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSearchText('');
                    setStateFilter('ALL');
                    setZipFilter('');
                    setBrandFilter('ALL');
                  }}
                  className="cursor-pointer rounded-[4px] bg-[#005829] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#29512F]"
                >
                  Show All Dealers ({activeLocations.length})
                </button>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('shop')}
                    className="cursor-pointer rounded-[4px] border border-[#29512F] bg-white px-5 py-2 text-[13px] font-semibold text-[#29512F]"
                  >
                    Shop Direct Online
                  </button>
                )}
              </div>
            </div>
          ) : (
            (() => {
              const activeMapLoc =
                filteredLocations.find((l) => l.id === selectedMapLocId) ||
                filteredLocations[0];
              const mapQuery = encodeURIComponent(
                [
                  activeMapLoc?.name,
                  activeMapLoc?.address,
                  activeMapLoc?.city,
                  activeMapLoc?.state,
                  activeMapLoc?.zip,
                ]
                  .filter(Boolean)
                  .join(', ')
              );

              return (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-7">
                    {filteredLocations.map((loc) => {
                      const carriedList = String(loc.brandsCarried || '')
                        .split(',')
                        .map((b) => b.trim())
                        .filter(Boolean);
                      const telClean = String(loc.phone || '').replace(/[^\d+]/g, '');
                      const directionsQuery = encodeURIComponent(
                        [loc.address, loc.city, loc.state, loc.zip].filter(Boolean).join(', ')
                      );
                      const isSelectedOnMap = activeMapLoc?.id === loc.id;
                      return (
                        <article
                          key={loc.id}
                          className={`flex flex-col justify-between rounded-lg border bg-white p-5 shadow-2xs transition-all hover:shadow-md ${
                            isSelectedOnMap
                              ? 'border-[#29512F] ring-1 ring-[#29512F]/25'
                              : 'border-[#E2E6E3]'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h2 className="text-[16px] font-bold text-[#122014]">{loc.name}</h2>
                              <span className="shrink-0 rounded bg-[#E6F4EA] px-2 py-0.5 text-[11px] font-bold uppercase text-[#005829]">
                                {loc.state} {loc.zip}
                              </span>
                            </div>

                            <p className="mt-2 flex items-start gap-1.5 text-[13px] text-[#444444]">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#29512F]" />
                              <span>
                                {loc.address ? `${loc.address}, ` : ''}
                                {loc.city}, {loc.state} {loc.zip}
                              </span>
                            </p>

                            {loc.phone && (
                              <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#29512F]">
                                <Phone className="h-3.5 w-3.5 shrink-0" />
                                <a href={`tel:${telClean}`} className="hover:underline">
                                  {loc.phone}
                                </a>
                              </p>
                            )}

                            {carriedList.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {carriedList.map((brand) => (
                                  <button
                                    key={brand}
                                    type="button"
                                    onClick={() => onNavigate?.('brand', { brand })}
                                    className="cursor-pointer rounded border border-[#E5E8E5] bg-[#F8FAF8] px-2 py-0.5 text-[11px] font-semibold text-[#122014] hover:border-[#29512F] hover:text-[#005829]"
                                  >
                                    {brand}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F1F1F1] pt-3">
                            <button
                              type="button"
                              onClick={() => setSelectedMapLocId(loc.id)}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                isSelectedOnMap
                                  ? 'bg-[#29512F] text-white'
                                  : 'bg-[#F4F8F4] text-[#29512F] hover:bg-[#E6F4EA]'
                              }`}
                            >
                              <MapPin className="h-3 w-3" />
                              <span>{isSelectedOnMap ? 'Pinned on Map' : 'Pin on Map'}</span>
                            </button>

                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${directionsQuery}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-[#DADADA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#122014] hover:border-[#29512F] hover:text-[#005829]"
                            >
                              <Navigation className="h-3 w-3 text-[#005829]" />
                              <span>Get Directions</span>
                              <ExternalLink className="h-2.5 w-2.5 text-[#69727D]" />
                            </a>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {/* Interactive Map Pin Preview Panel (Zero Storepoint cost) */}
                  <div className="flex flex-col overflow-hidden rounded-lg border border-[#D8E5DA] bg-[#F8FAF8] lg:col-span-5">
                    <div className="flex items-center justify-between border-b border-[#E2E6E3] bg-white px-4 py-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#29512F]">
                          Selected Location Pin
                        </p>
                        <h3 className="text-[14px] font-bold text-[#122014]">
                          {activeMapLoc?.name} ({activeMapLoc?.city}, {activeMapLoc?.state})
                        </h3>
                      </div>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-[#005829] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#29512F]"
                      >
                        <Navigation className="h-3 w-3" />
                        Directions
                      </a>
                    </div>
                    <div className="min-h-[320px] flex-1 bg-[#EAEFEA]">
                      <iframe
                        title={`Map for ${activeMapLoc?.name || 'Authorized Dealer'}`}
                        src={`https://maps.google.com/maps?q=${mapQuery}&t=&z=12&ie=UTF8&iwloc=&output=embed`}
                        className="h-full min-h-[320px] w-full border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </section>

        {/* 2. Existing Become a Dealer Application Form */}
        <section className="border-t border-[#EAEAEA] pt-10">
          <h2 className="font-poppins-serif mb-2 text-center text-[28px] font-semibold uppercase text-[#29512F]">
            BECOME A DEALER
          </h2>
          <p className="mb-8 text-center text-[14px] text-[#69727D]">
            Partner with Tractorcanopz for 20% MSRP dealer discount, NET-30 terms, and
            OEM-matched aluminum canopy inventory.
          </p>

          {submitted ? (
            <div className="border border-[#DADADA] bg-[#F4F8F5] p-10 text-center">
              <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-[#005829]" />
              <h2 className="text-[18px] font-semibold text-[#122014]">
                Dealer Application Received
              </h2>
              <p className="mt-2 text-[14px] text-[#444444]">
                Thank you, <strong>{form.dealership}</strong>. Our dealer desk will review
                your W9 submission and reach out to {form.phone}.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 border border-[#DADADA] bg-[#F9F9F9] p-8"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Dealership name"
                  value={form.dealership}
                  onChange={(e) => setForm({ ...form, dealership: e.target.value })}
                  className="border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Contact name"
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  className="border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                />
              </div>

              <input
                type="tel"
                required
                placeholder="Contact Number *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
              />
              <input
                type="email"
                placeholder="E-mail"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
              />
              <textarea
                rows={3}
                placeholder="Address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
              />

              <label className="flex cursor-pointer items-center justify-between border border-dashed border-[#69727D] bg-white px-4 py-3 text-[14px] text-[#444444] hover:border-[#29512F]">
                <span className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-[#29512F]" />
                  {form.w9Name
                    ? `Uploaded: ${form.w9Name}`
                    : 'Upload your W9 Form (PDF / JPG)'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) =>
                    setForm({
                      ...form,
                      w9Name: e.target.files?.[0]?.name || '',
                    })
                  }
                />
                <span className="rounded bg-[#F4F4F4] px-3 py-1 text-[12px] font-medium">
                  Browse
                </span>
              </label>

              <button
                type="submit"
                className="w-full cursor-pointer bg-[#4D592E] py-3.5 text-[15px] font-medium text-white transition-colors hover:bg-[#29512F]"
              >
                Send
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

export function FaqPage({ onNavigate }) {
  const { faqGroups } = useStore();
  const [openMap, setOpenMap] = useState(() => {
    const initial = {};
    faqGroups.forEach((g) => {
      initial[`${g.title}-0`] = true;
    });
    return initial;
  });

  const toggleItem = (key) => {
    setOpenMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <main className="bg-white pb-16">
      <BannerHero
        title="FREQUENTLY ASKED QUESTIONS"
        breadcrumbLabel="Frequently Asked Questions"
        bgImage={INNER_BANNERS.faq}
        overlayColor="#38441A"
        overlayOpacity={0.72}
        onNavigate={onNavigate}
      />

      <div className="tc-container pt-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          {faqGroups.map((group) => (
            <section key={group.title}>
              <h2 className="font-poppins-serif mb-4 text-[24px] font-semibold text-[#29512F]">
                {group.title}
              </h2>
              <div className="space-y-2.5">
                {group.items.map((item, idx) => {
                  const key = `${group.title}-${idx}`;
                  const isOpen = !!openMap[key];
                  return (
                    <div
                      key={key}
                      className="border border-[#D5D8DC] bg-[#DDDDDD]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleItem(key)}
                        aria-expanded={isOpen}
                        className={`flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left text-[15px] font-semibold transition-colors ${isOpen ? 'text-[#1F2124]' : 'text-[#020101]'
                          }`}
                      >
                        <span>{item.q}</span>
                        {isOpen ? (
                          <Minus className="h-4 w-4 shrink-0" />
                        ) : (
                          <Plus className="h-4 w-4 shrink-0" />
                        )}
                      </button>
                      {isOpen && (
                        <div className="border-t border-[#D5D8DC] bg-white px-5 py-4 text-[14px] leading-[1.65] text-[#444444]">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

export function InstallationPage({ onNavigate }) {
  const { installationGuides } = useStore();
  return (
    <main className="bg-white pb-16">
      <BannerHero
        title="INSTALLATION"
        breadcrumbLabel="Installation"
        bgImage={INNER_BANNERS.installation}
        overlayColor="#4D592E"
        overlayOpacity={0.68}
        onNavigate={onNavigate}
      />

      <div className="tc-container pt-12">
        <div className="mb-8 flex flex-col justify-between gap-4 rounded-lg border border-[#D8E5DA] bg-[#F4F8F4] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-[17px] font-bold text-[#122014]">
              Printable ROPS Measurement Worksheet &amp; Pre-Install Checklist
            </h2>
            <p className="text-[13px] text-[#444444]">
              Download or print our 1-page measurement guide to verify your ROPS bar dimensions and bracket angle before mounting.
            </p>
          </div>
          <button
            type="button"
            onClick={openPrintableRopsWorksheet}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-[4px] bg-[#005829] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#29512F]"
          >
            <FileDown className="h-4 w-4" />
            <span>Download / Print ROPS Worksheet</span>
          </button>
        </div>

        {/* 3-col x 2-row grid with box-shadow: 0px 0px 10px 0px rgba(0, 0, 0, 0.24) */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {installationGuides.map((guide) => (
            <article
              key={guide.id}
              className="flex flex-col bg-white p-4"
              style={{ boxShadow: '0px 0px 10px 0px rgba(0, 0, 0, 0.24)' }}
            >
              <div className="aspect-video w-full overflow-hidden bg-black">
                {sanitizeEmbedUrl(guide.embedUrl) && (
                  <iframe
                    src={sanitizeEmbedUrl(guide.embedUrl)}
                    title={guide.videoTitle}
                    className="h-full w-full"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
              </div>
              <h2 className="mt-4 pb-2 text-center text-[16px] font-semibold text-[#122014]">
                {guide.title}
              </h2>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}

export function TermsPage({ onNavigate }) {
  const { termsSections } = useStore();
  const sections = termsSections?.length ? termsSections : TERMS_SECTIONS;

  return (
    <main className="bg-white pb-16">
      <BannerHero
        title="TERMS & CONDITIONS"
        breadcrumbLabel="Terms & Conditions"
        bgImage={INNER_BANNERS.terms}
        overlayColor="#4D592E"
        overlayOpacity={0.68}
        onNavigate={onNavigate}
      />
      <div className="tc-container space-y-6 pt-12 text-[15px] leading-[1.7] text-[#444444]">
        <div className="space-y-3">
          <h2 className="font-poppins-serif text-[26px] font-semibold text-[#29512F]">
            Prices, Terms and Delivery Expectations
          </h2>
          <p>
            <strong>Prices:</strong> All prices are in US Dollars and represent MSRP. Prices
            are subject to change without notice.
          </p>
          <p>
            Product availability is typically two weeks from the date of order, except in
            cases of unpredicted demand or unavailable patterns (marked with *).
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 pt-2 md:grid-cols-2">
          {sections.map((sec) => (
            <section key={sec.heading} className="rounded border border-[#EAEAEA] bg-[#FAFBF9] p-5">
              <h3 className="text-[17px] font-semibold text-[#122014]">{sec.heading}</h3>
              <p className="mt-1.5">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}

export function TestimonialsPage({ onNavigate }) {
  const { testimonials, recordSubmission } = useStore();
  const [reviewForm, setReviewForm] = useState({
    name: '',
    location: '',
    equipment: '',
    quote: '',
    rating: 5,
    photo: null,
  });
  const [reviewSent, setReviewSent] = useState(false);

  const handlePhotoUpload = (e) => {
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

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    await recordSubmission('review', {
      name: reviewForm.name,
      location: reviewForm.location,
      equipment: reviewForm.equipment,
      model: reviewForm.equipment,
      quote: reviewForm.quote,
      message: `${reviewForm.rating}★ — ${reviewForm.quote} (${reviewForm.location})`,
      rating: reviewForm.rating,
      photos: reviewForm.photo ? [reviewForm.photo] : [],
    });
    setReviewSent(true);
    setReviewForm({
      name: '',
      location: '',
      equipment: '',
      quote: '',
      rating: 5,
      photo: null,
    });
  };

  return (
    <main className="bg-white pb-16">
      <BannerHero
        title="TESTIMONIALS"
        breadcrumbLabel="Testimonials"
        overlayColor="#29512F"
        overlayOpacity={1}
        onNavigate={onNavigate}
      />
      <div className="tc-container space-y-12 pt-12">
        <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
          {testimonials.map((t, idx) => (
            <article
              key={`${t.name}-${idx}`}
              className="flex flex-col justify-between border border-[#F1F1F1] bg-[#F8F9FA] p-6 shadow-sm"
            >
              <div>
                <div className="mb-3 flex gap-1 text-[#DC9A0E]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                {t.photoUrl && (
                  <img
                    src={t.photoUrl}
                    alt={`${t.equipment} install by ${t.name}`}
                    className="mb-3 h-40 w-full rounded object-cover"
                  />
                )}
                <p className="text-[14px] italic leading-[1.65] text-[#122014]">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <div className="mt-5 border-t border-[#DADADA] pt-3">
                <p className="text-[15px] font-semibold text-[#29512F]">{t.name}</p>
                <p className="text-[12px] text-[#69727D]">
                  {t.equipment} · {t.location}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* Submit Owner Review + Install Photo */}
        <section className="rounded-lg border border-[#D8E5DA] bg-[#F7FAF7] p-6 sm:p-8">
          <h2 className="font-poppins-serif text-[24px] font-semibold text-[#29512F]">
            Share Your Tractor Canopy Install
          </h2>
          <p className="mt-1 text-[13px] text-[#444444]">
            Upload a photo of your Tractorcanopz build and share how it performs on your tractor or mower. Submitted reviews are published after quick team verification.
          </p>

          {reviewSent ? (
            <div className="mt-5 rounded border border-[#005829]/25 bg-white p-6 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-10 w-10 text-[#005829]" />
              <p className="text-[15px] font-semibold text-[#122014]">
                Thank you! Your review &amp; install photo have been received.
              </p>
              <button
                type="button"
                onClick={() => setReviewSent(false)}
                className="mt-3 cursor-pointer text-[13px] font-semibold text-[#005829] underline"
              >
                Submit another review
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Your Name *"
                value={reviewForm.name}
                onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                className="rounded border border-[#DADADA] bg-white px-3.5 py-2.5 text-[14px]"
              />
              <input
                type="text"
                required
                placeholder="City & State (e.g. Gainesville, GA) *"
                value={reviewForm.location}
                onChange={(e) => setReviewForm({ ...reviewForm, location: e.target.value })}
                className="rounded border border-[#DADADA] bg-white px-3.5 py-2.5 text-[14px]"
              />
              <input
                type="text"
                required
                placeholder="Tractor / Mower Model (e.g. Kubota L3901) *"
                value={reviewForm.equipment}
                onChange={(e) => setReviewForm({ ...reviewForm, equipment: e.target.value })}
                className="rounded border border-[#DADADA] bg-white px-3.5 py-2.5 text-[14px]"
              />
              <select
                value={reviewForm.rating}
                onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                aria-label="Star rating"
                className="rounded border border-[#DADADA] bg-white px-3.5 py-2.5 text-[14px]"
              >
                {[5, 4, 3].map((r) => (
                  <option key={r} value={r}>
                    {r} Stars
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                required
                placeholder="Your review or installation feedback *"
                value={reviewForm.quote}
                onChange={(e) => setReviewForm({ ...reviewForm, quote: e.target.value })}
                className="rounded border border-[#DADADA] bg-white px-3.5 py-2.5 text-[14px] md:col-span-2"
              />
              <label className="flex cursor-pointer items-center justify-between rounded border border-dashed border-[#69727D] bg-white px-4 py-2.5 text-[13px] text-[#444444] md:col-span-2">
                <span className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-[#29512F]" />
                  {reviewForm.photo
                    ? `Selected photo: ${reviewForm.photo.name}`
                    : 'Upload Install Photo (optional JPG/PNG)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <span className="rounded bg-[#F4F4F4] px-3 py-1 text-[12px] font-semibold">
                  Choose File
                </span>
              </label>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  className="cursor-pointer rounded-[4px] bg-[#005829] px-7 py-3 text-[14px] font-semibold text-white hover:bg-[#29512F]"
                >
                  Submit Owner Review
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

export function OrderTrackingPage({ onNavigate }) {
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [orderResult, setOrderResult] = useState(null);

  const handleLookup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setOrderResult(null);
    try {
      const qs = new URLSearchParams({
        orderId: orderId.trim(),
        email: email.trim(),
      });
      const res = await fetch(`/api/orders/lookup?${qs.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || 'Could not find a matching order.');
      } else {
        setOrderResult(data.order);
      }
    } catch {
      setErrorMsg('Unable to reach order lookup service.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="bg-white pb-16">
      <BannerHero
        title="TRACK YOUR ORDER"
        breadcrumbLabel="Track Order"
        overlayColor="#29512F"
        overlayOpacity={1}
        onNavigate={onNavigate}
      />
      <div className="tc-container max-w-[780px] pt-12">
        <div className="rounded-lg border border-[#E2E6E3] bg-[#F8FAF8] p-6 sm:p-8">
          <h2 className="font-poppins-serif text-[24px] font-semibold text-[#122014]">
            Check Order Status &amp; Dispatch Details
          </h2>
          <p className="mt-1 text-[13px] text-[#444444]">
            Enter the Order ID from your confirmation screen (for example <span className="font-mono font-semibold">TC-482190</span>) and the email used at checkout.
          </p>

          <form onSubmit={handleLookup} className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Order ID (e.g. TC-123456)"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              className="rounded border border-[#DADADA] bg-white px-3.5 py-2.5 text-[14px]"
            />
            <input
              type="email"
              required
              placeholder="Checkout Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded border border-[#DADADA] bg-white px-3.5 py-2.5 text-[14px]"
            />
            <button
              type="submit"
              disabled={loading}
              className="cursor-pointer rounded bg-[#005829] px-5 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#29512F] disabled:opacity-60"
            >
              {loading ? 'Searching...' : 'Find Order'}
            </button>
          </form>

          {errorMsg && (
            <p className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] font-medium text-red-700">
              {errorMsg}
            </p>
          )}
        </div>

        {orderResult && (
          <div className="mt-8 rounded-lg border border-[#D8E5DA] bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEEEEE] pb-4">
              <div>
                <span className="font-mono text-[13px] font-bold text-[#29512F]">
                  #{orderResult.orderId}
                </span>
                <h3 className="text-[18px] font-bold text-[#122014]">
                  {orderResult.customerName}
                </h3>
                <p className="text-[12px] text-[#69727D]">
                  Placed on {new Date(orderResult.createdAt).toLocaleString()}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3.5 py-1 text-[12px] font-bold uppercase text-[#005829]">
                <Package className="h-3.5 w-3.5" />
                {orderResult.status}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 text-[13px] sm:grid-cols-2">
              <div className="rounded bg-[#FAFBF9] p-4">
                <div className="font-bold uppercase tracking-wider text-[#69727D] text-[11px]">
                  Shipping Destination
                </div>
                <p className="mt-1 text-[#122014]">
                  {orderResult.shippingAddress?.address && (
                    <>
                      {orderResult.shippingAddress.address}
                      <br />
                    </>
                  )}
                  {orderResult.shippingAddress?.city}, {orderResult.shippingAddress?.state}{' '}
                  {orderResult.shippingAddress?.zip}
                </p>
              </div>
              <div className="rounded bg-[#FAFBF9] p-4">
                <div className="font-bold uppercase tracking-wider text-[#69727D] text-[11px]">
                  Billing &amp; Notes
                </div>
                <p className="mt-1 text-[#122014]">
                  Total: <strong>${Number(orderResult.total).toFixed(2)}</strong>
                  {orderResult.orderNote ? (
                    <span className="mt-1 block text-[12px] text-[#444444]">
                      {orderResult.orderNote}
                    </span>
                  ) : null}
                </p>
              </div>
            </div>

            <div className="mt-4 border-t border-[#EEEEEE] pt-4">
              <div className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#122014]">
                Items Ordered
              </div>
              <ul className="space-y-1.5 text-[13px] text-[#444444]">
                {(orderResult.items || []).map((item, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span>
                      {item.quantity} × {item.name}
                      {item.fitmentContext ? ` (${item.fitmentContext})` : ''}
                    </span>
                    <span className="font-semibold text-[#122014]">
                      ${(Number(item.unitPrice || 0) * Number(item.quantity || 1)).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
