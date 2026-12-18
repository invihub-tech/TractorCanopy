import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, Facebook, Instagram, Mail, Twitter, Youtube } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AmazonBadgeLogo, BrandLogo, EbayBadgeLogo } from './BrandVisuals';
import { sanitizeHref } from '../utils/urlSafety';

export default function Footer({ onNavigate }) {
  const { companyInfo, adminSession, dealerSession, recordSubmission } = useStore();
  const [openSections, setOpenSections] = useState({
    policies: false,
    care: false,
    dealers: false,
  });
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaved, setNewsletterSaved] = useState(false);

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!trimmed) return;
    await recordSubmission('newsletter', {
      name: 'Newsletter Subscriber',
      email: trimmed,
      message: 'Footer newsletter signup',
    });
    setNewsletterEmail('');
    setNewsletterSaved(true);
    setTimeout(() => setNewsletterSaved(false), 3500);
  };

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const socialLinks = [
    { name: 'Facebook', href: sanitizeHref(companyInfo.facebookUrl), Icon: Facebook },
    { name: 'Twitter', href: sanitizeHref(companyInfo.twitterUrl), Icon: Twitter },
    { name: 'YouTube', href: sanitizeHref(companyInfo.youtubeUrl), Icon: Youtube },
    { name: 'Instagram', href: sanitizeHref(companyInfo.instagramUrl), Icon: Instagram },
  ].filter((item) => Boolean(item.href));

  const safeEbayUrl = sanitizeHref(companyInfo.ebayUrl);
  const safeAmazonUrl = sanitizeHref(companyInfo.amazonUrl);

  return (
    <footer className="relative bg-black text-white">
      <div className="tc-container pt-12 pb-24 md:py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-10 lg:grid-cols-4">
          {/* Column 1: White rounded logo card (277x114) + mission text + mobile marketplace/socials */}
          <div>
            <div className="mb-5 flex w-[277px] max-w-full items-center justify-center rounded-[16px] bg-white px-5 py-3 shadow-md">
              <BrandLogo className="w-[235px]" />
            </div>
            <p className="text-[14px] font-semibold leading-[1.6] text-white/95">
              We take immense pride in our design and craftsmanship, and we are
              dedicated to providing the best customer service.
            </p>

            {/* Mobile-only compact marketplace & social row (edge widgets hidden on mobile) */}
            {(safeEbayUrl || safeAmazonUrl || socialLinks.length > 0) && (
              <div className="mt-5 flex flex-wrap items-center gap-3 md:hidden">
                {safeEbayUrl && (
                  <a
                    href={safeEbayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Tractorcanopz on eBay"
                    className="flex w-[64px] items-center justify-center rounded border border-white/25 bg-black px-1.5 py-1"
                  >
                    <EbayBadgeLogo />
                  </a>
                )}
                {safeAmazonUrl && (
                  <a
                    href={safeAmazonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Tractorcanopz on Amazon"
                    className="flex w-[64px] items-center justify-center rounded bg-white px-1.5 py-1"
                  >
                    <AmazonBadgeLogo />
                  </a>
                )}
                {socialLinks.length > 0 && (
                  <div className="flex items-center gap-2">
                    {socialLinks.map(({ name, href, Icon }) => (
                      <a
                        key={name}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={name}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-white/40 bg-[#357A41] text-white"
                      >
                        <Icon className="h-4 w-4" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Column 2: OUR POLICIES (Collapsible on mobile, expanded on md+) */}
          <div className="border-t border-white/15 pt-4 md:border-t-0 md:pt-0">
            <button
              type="button"
              onClick={() => toggleSection('policies')}
              aria-expanded={openSections.policies}
              className="flex w-full cursor-pointer items-center justify-between text-left md:hidden"
            >
              <span className="font-poppins-serif text-[17px] font-semibold uppercase text-white underline underline-offset-4">
                OUR POLICIES
              </span>
              <ChevronDown
                className={`h-5 w-5 text-white transition-transform duration-200 ${openSections.policies ? 'rotate-180' : ''
                  }`}
              />
            </button>

            <h2 className="font-poppins-serif mb-5 hidden text-[19px] font-semibold uppercase leading-[19px] text-white underline underline-offset-4 md:block">
              OUR POLICIES
            </h2>

            <ul
              className={`${openSections.policies ? 'mt-4 block' : 'hidden'
                } space-y-3 text-[14px] font-semibold md:mt-0 md:block`}
            >
              {[
                { label: 'Delivery Information', page: 'terms' },
                { label: 'Privacy Policy', page: 'terms' },
                { label: 'Terms & Conditions', page: 'terms' },
                { label: 'Returns', page: 'terms' },
                { label: adminSession ? 'Admin Back Office' : 'Admin Login', page: 'admin' },
              ].map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.page)}
                    className="cursor-pointer text-left text-white transition-colors duration-300 hover:text-[#597445]"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: CUSTOMER CARE (Collapsible on mobile, expanded on md+) */}
          <div className="border-t border-white/15 pt-4 md:border-t-0 md:pt-0">
            <button
              type="button"
              onClick={() => toggleSection('care')}
              aria-expanded={openSections.care}
              className="flex w-full cursor-pointer items-center justify-between text-left md:hidden"
            >
              <span className="font-poppins-serif text-[17px] font-semibold uppercase text-white underline underline-offset-4">
                CUSTOMER CARE
              </span>
              <ChevronDown
                className={`h-5 w-5 text-white transition-transform duration-200 ${openSections.care ? 'rotate-180' : ''
                  }`}
              />
            </button>

            <h2 className="font-poppins-serif mb-5 hidden text-[19px] font-semibold uppercase leading-[19px] text-white underline underline-offset-4 md:block">
              CUSTOMER CARE
            </h2>

            <ul
              className={`${openSections.care ? 'mt-4 block' : 'hidden'
                } space-y-3 text-[14px] font-semibold md:mt-0 md:block`}
            >
              <li>
                <a
                  href={`mailto:${companyInfo.email}`}
                  className="text-white transition-colors duration-300 hover:text-[#597445]"
                >
                  {companyInfo.email}
                </a>
              </li>
              <li>
                <a
                  href={companyInfo.phoneHref}
                  className="text-white transition-colors duration-300 hover:text-[#597445]"
                >
                  {companyInfo.phoneDisplay}
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track-order')}
                  className="cursor-pointer text-left text-white transition-colors duration-300 hover:text-[#597445]"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="cursor-pointer text-left text-white transition-colors duration-300 hover:text-[#597445]"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: DEALERS (Collapsible on mobile, expanded on md+) */}
          <div className="border-t border-white/15 pt-4 md:border-t-0 md:pt-0">
            <button
              type="button"
              onClick={() => toggleSection('dealers')}
              aria-expanded={openSections.dealers}
              className="flex w-full cursor-pointer items-center justify-between text-left md:hidden"
            >
              <span className="font-poppins-serif text-[17px] font-semibold uppercase text-white underline underline-offset-4">
                DEALERS
              </span>
              <ChevronDown
                className={`h-5 w-5 text-white transition-transform duration-200 ${openSections.dealers ? 'rotate-180' : ''
                  }`}
              />
            </button>

            <h2 className="font-poppins-serif mb-5 hidden text-[19px] font-semibold uppercase leading-[19px] text-white underline underline-offset-4 md:block">
              DEALERS
            </h2>

            <div
              className={`${openSections.dealers ? 'mt-4 block' : 'hidden'
                } md:mt-0 md:block`}
            >
              <p className="text-[14px] font-semibold leading-[1.6] text-white">
                Interested in becoming a dealer?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('become-a-dealer')}
                  className="cursor-pointer underline transition-colors duration-300 hover:text-[#597445]"
                >
                  CLICK HERE
                </button>
              </p>
              <p className="mt-3 text-[14px] font-semibold">
                <button
                  type="button"
                  onClick={() => onNavigate('dealer-portal')}
                  className="cursor-pointer text-[#86EFAC] underline transition-colors duration-300 hover:text-white"
                >
                  {dealerSession ? 'Open Dealer Portal' : 'Dealer Account Login'}
                </button>
              </p>
            </div>
          </div>
        </div>

        {/* Compact Newsletter Capture Strip */}
        <div className="mt-8 flex flex-col justify-between gap-4 rounded-lg border border-white/15 bg-white/5 p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-[14px] font-bold uppercase tracking-wider text-[#86EFAC]">
              New Fitments &amp; Seasonal Offers
            </h3>
            <p className="mt-0.5 text-[13px] text-white/80">
              Get ROPS fitment alerts, installation tips, and seasonal kit promotions.
            </p>
          </div>
          {newsletterSaved ? (
            <div className="inline-flex items-center gap-2 rounded bg-[#005829] px-4 py-2 text-[13px] font-semibold text-white">
              <CheckCircle2 className="h-4 w-4 text-[#86EFAC]" />
              <span>Subscribed! Watch your inbox.</span>
            </div>
          ) : (
            <form onSubmit={handleNewsletterSubmit} className="flex w-full max-w-[380px] gap-2">
              <div className="relative flex-1">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#69727D]" />
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email..."
                  aria-label="Newsletter email address"
                  className="w-full rounded border border-white/20 bg-white py-2 pl-9 pr-3 text-[13px] text-[#122014] focus:border-[#86EFAC] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 cursor-pointer rounded bg-[#005829] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#357A41]"
              >
                Join
              </button>
            </form>
          )}
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-8 border-t border-white/15 pt-5 text-center md:mt-8 md:text-right">
          <p
            className="text-[15px] font-semibold text-white md:text-[16px]"
            style={{ textShadow: '0px 0px 10px rgba(0, 0, 0, 0.3)' }}
          >
            {companyInfo.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
