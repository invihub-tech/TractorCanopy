import React, { useState } from 'react';
import { ChevronDown, Facebook, Instagram, Twitter, Youtube } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { AmazonBadgeLogo, BrandLogo, EbayBadgeLogo } from './BrandVisuals';

export default function Footer({ onNavigate }) {
  const { companyInfo, adminSession, dealerSession } = useStore();
  const [openSections, setOpenSections] = useState({
    policies: false,
    care: false,
    dealers: false,
  });

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const socialLinks = [
    { name: 'Facebook', href: companyInfo.facebookUrl, Icon: Facebook },
    { name: 'Twitter', href: companyInfo.twitterUrl, Icon: Twitter },
    { name: 'YouTube', href: companyInfo.youtubeUrl, Icon: Youtube },
    { name: 'Instagram', href: companyInfo.instagramUrl, Icon: Instagram },
  ].filter((item) => Boolean(item.href && item.href.trim()));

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
            {(companyInfo.ebayUrl || companyInfo.amazonUrl || socialLinks.length > 0) && (
              <div className="mt-5 flex flex-wrap items-center gap-3 md:hidden">
                {companyInfo.ebayUrl && (
                  <a
                    href={companyInfo.ebayUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Tractorcanopz on eBay"
                    className="flex w-[64px] items-center justify-center rounded border border-white/25 bg-black px-1.5 py-1"
                  >
                    <EbayBadgeLogo />
                  </a>
                )}
                {companyInfo.amazonUrl && (
                  <a
                    href={companyInfo.amazonUrl}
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
                className={`h-5 w-5 text-white transition-transform duration-200 ${
                  openSections.policies ? 'rotate-180' : ''
                }`}
              />
            </button>

            <h2 className="font-poppins-serif mb-5 hidden text-[19px] font-semibold uppercase leading-[19px] text-white underline underline-offset-4 md:block">
              OUR POLICIES
            </h2>

            <ul
              className={`${
                openSections.policies ? 'mt-4 block' : 'hidden'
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
                className={`h-5 w-5 text-white transition-transform duration-200 ${
                  openSections.care ? 'rotate-180' : ''
                }`}
              />
            </button>

            <h2 className="font-poppins-serif mb-5 hidden text-[19px] font-semibold uppercase leading-[19px] text-white underline underline-offset-4 md:block">
              CUSTOMER CARE
            </h2>

            <ul
              className={`${
                openSections.care ? 'mt-4 block' : 'hidden'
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
                className={`h-5 w-5 text-white transition-transform duration-200 ${
                  openSections.dealers ? 'rotate-180' : ''
                }`}
              />
            </button>

            <h2 className="font-poppins-serif mb-5 hidden text-[19px] font-semibold uppercase leading-[19px] text-white underline underline-offset-4 md:block">
              DEALERS
            </h2>

            <div
              className={`${
                openSections.dealers ? 'mt-4 block' : 'hidden'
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

        {/* Bottom Copyright Bar */}
        <div className="mt-8 border-t border-white/15 pt-5 text-center md:mt-10 md:text-right">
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
