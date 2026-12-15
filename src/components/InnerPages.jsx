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
} from 'lucide-react';
import {
  INNER_BANNERS,
  TERMS_SECTIONS,
} from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { AmazonBadgeLogo, EbayBadgeLogo } from './BrandVisuals';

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
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
              idx === slideIdx ? 'opacity-100' : 'opacity-0'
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
    { name: 'Instagram', href: companyInfo.instagramUrl, Icon: Instagram },
    { name: 'Facebook', href: companyInfo.facebookUrl, Icon: Facebook },
    { name: 'Twitter', href: companyInfo.twitterUrl, Icon: Twitter },
    { name: 'YouTube', href: companyInfo.youtubeUrl, Icon: Youtube },
  ].filter((item) => Boolean(item.href && item.href.trim()));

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

        {(socialLinks.length > 0 || companyInfo.ebayUrl || companyInfo.amazonUrl) && (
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

              {companyInfo.ebayUrl && (
                <a
                  href={companyInfo.ebayUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Visit Tractorcanopz on eBay"
                  className="flex h-10 w-[72px] items-center justify-center rounded border border-[#122014] bg-black px-2 py-1 transition-opacity hover:opacity-85"
                >
                  <EbayBadgeLogo />
                </a>
              )}

              {companyInfo.amazonUrl && (
                <a
                  href={companyInfo.amazonUrl}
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

export function DealerPage() {
  const { recordSubmission } = useStore();
  const [form, setForm] = useState({
    dealership: '',
    contactName: '',
    phone: '',
    email: '',
    address: '',
    w9Name: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    recordSubmission('dealer_application', form);
    setSubmitted(true);
  };

  return (
    <main className="bg-white py-14">
      <div className="tc-container">
        <h1 className="font-poppins-serif mb-2 text-center text-[32px] font-semibold uppercase text-[#29512F]">
          BECOME A DEALER
        </h1>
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
                        className={`flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left text-[15px] font-semibold transition-colors ${
                          isOpen ? 'text-[#1F2124]' : 'text-[#020101]'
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
        {/* 3-col x 2-row grid with box-shadow: 0px 0px 10px 0px rgba(0, 0, 0, 0.24) */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {installationGuides.map((guide) => (
            <article
              key={guide.id}
              className="flex flex-col bg-white p-4"
              style={{ boxShadow: '0px 0px 10px 0px rgba(0, 0, 0, 0.24)' }}
            >
              <div className="aspect-video w-full overflow-hidden bg-black">
                <iframe
                  src={guide.embedUrl}
                  title={guide.videoTitle}
                  className="h-full w-full"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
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
          {TERMS_SECTIONS.map((sec) => (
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
  const { testimonials } = useStore();
  return (
    <main className="bg-white pb-16">
      <BannerHero
        title="TESTIMONIALS"
        breadcrumbLabel="Testimonials"
        overlayColor="#29512F"
        overlayOpacity={1}
        onNavigate={onNavigate}
      />
      <div className="tc-container pt-12">
        <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
          {testimonials.map((t) => (
            <article
              key={t.name}
              className="flex flex-col justify-between border border-[#F1F1F1] bg-[#F8F9FA] p-6 shadow-sm"
            >
              <div>
                <div className="mb-3 flex gap-1 text-[#DC9A0E]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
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
      </div>
    </main>
  );
}
