import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  Building2,
  CheckCircle2,
  Compass,
  Facebook,
  HelpCircle,
  Instagram,
  Menu,
  MessageSquare,
  Phone,
  Send,
  ShoppingBag,
  ShoppingCart,
  Twitter,
  Wrench,
  X,
  Youtube,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { EbayBadgeLogo, AmazonBadgeLogo } from './BrandVisuals';
import { sanitizeHref } from '../utils/urlSafety';

export default function FloatingWidgets({
  onNavigate,
  onOpenFitmentModal,
  onOpenMobileMenu,
  cartCount = 0,
}) {
  const { companyInfo, dealerSession, recordSubmission } = useStore();
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('help'); // 'help' | 'enquiry'
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [enquirySent, setEnquirySent] = useState(false);
  const [enquiryForm, setEnquiryForm] = useState({
    name: '',
    phone: '',
    email: '',
    model: '',
    message: '',
  });

  const socialLinks = [
    { name: 'Facebook', href: sanitizeHref(companyInfo.facebookUrl), Icon: Facebook },
    { name: 'Twitter', href: sanitizeHref(companyInfo.twitterUrl), Icon: Twitter },
    { name: 'YouTube', href: sanitizeHref(companyInfo.youtubeUrl), Icon: Youtube },
    { name: 'Instagram', href: sanitizeHref(companyInfo.instagramUrl), Icon: Instagram },
  ].filter((item) => Boolean(item.href));

  const safeEbayUrl = sanitizeHref(companyInfo.ebayUrl);
  const safeAmazonUrl = sanitizeHref(companyInfo.amazonUrl);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 360);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!assistantOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setAssistantOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [assistantOpen]);

  const handleAssistantAction = (fn) => {
    setAssistantOpen(false);
    if (typeof fn === 'function') fn();
  };

  const handleEnquirySubmit = (e) => {
    e.preventDefault();
    recordSubmission('enquiry', enquiryForm);
    setEnquirySent(true);
    setTimeout(() => {
      setEnquirySent(false);
      setEnquiryForm({ name: '', phone: '', email: '', model: '', message: '' });
      setAssistantOpen(false);
      setActiveTab('help');
    }, 1800);
  };

  return (
    <>
      {/* Left Edge Stacked eBay & Amazon Store Badges (Desktop/Tablet only) */}
      {(safeEbayUrl || safeAmazonUrl) && (
        <div className="fixed left-0 top-[38%] z-30 hidden -translate-y-1/2 flex-col shadow-lg md:flex">
          {safeEbayUrl && (
            <a
              href={safeEbayUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Visit Tractorcanopz on eBay"
              className="flex w-[72px] items-center justify-center bg-black px-1.5 py-1 transition-transform duration-300 hover:translate-x-1"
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
              className="flex w-[72px] items-center justify-center border border-[#DADADA] bg-white px-1.5 py-1 transition-transform duration-300 hover:translate-x-1"
            >
              <AmazonBadgeLogo />
            </a>
          )}
        </div>
      )}

      {/* Right Edge Vertical Social Icons (Desktop/Tablet only) */}
      {socialLinks.length > 0 && (
        <div className="fixed right-2.5 top-[22%] z-30 hidden flex-col gap-[12px] md:flex">
          {socialLinks.map(({ name, href, Icon }) => (
            <a
              key={name}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={name}
              title={name}
              className="flex h-[36px] w-[36px] items-center justify-center rounded-full border border-white bg-[#357A41] text-white shadow-md transition-all duration-300 hover:bg-white/95 hover:text-black"
            >
              <Icon className="h-[18px] w-[18px]" />
            </a>
          ))}
        </div>
      )}

      {/* Scroll-to-Top Floating Button (Right side, neatly above Ask TractorCanopz) */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
          title="Back to top"
          className="fixed bottom-[74px] right-3 z-30 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#122014]/90 text-white shadow-lg transition-colors hover:bg-[#29512F] md:bottom-[70px] md:right-5"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      {/* Right-Side Unified "Ask TractorCanopz" & Enquiry Launcher (Desktop/Tablet) */}
      <button
        type="button"
        onClick={() => setAssistantOpen((prev) => !prev)}
        aria-expanded={assistantOpen}
        aria-label="Open Ask TractorCanopz assistant and enquiry"
        className="fixed bottom-5 right-5 z-40 hidden cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-[#005829] px-4 py-2.5 text-[13px] font-semibold tracking-wide text-white shadow-xl transition-all duration-200 hover:bg-[#29512F] md:flex"
      >
        <MessageSquare className="h-4 w-4 text-[#86EFAC]" />
        <span>Ask TractorCanopz</span>
      </button>

      {/* Unified Ask TractorCanopz + Enquire Panel (Right-Aligned on Desktop, Bottom Sheet on Mobile) */}
      {assistantOpen && (
        <div
          className="tc-animate-fade-up fixed bottom-[72px] left-3 right-3 z-[45] overflow-hidden rounded-lg border border-[#DADADA] bg-white shadow-2xl md:bottom-[72px] md:left-auto md:right-5 md:w-[375px]"
          role="dialog"
          aria-label="Ask TractorCanopz Assistant & Enquiry"
        >
          {/* Header */}
          <div className="bg-[#122014] px-4 pt-3.5 pb-2.5 text-white">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#86EFAC]">
                  Fitment Support &amp; Direct Enquiry
                </p>
                <h3 className="text-[16px] font-semibold leading-tight">
                  Ask TractorCanopz
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAssistantOpen(false)}
                aria-label="Close assistant"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Combined Mode Switcher */}
            <div className="mt-3 grid grid-cols-2 gap-1.5 rounded bg-black/30 p-1 text-[12px] font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('help')}
                className={`cursor-pointer rounded py-1.5 transition-colors ${activeTab === 'help'
                  ? 'bg-[#005829] text-white shadow-xs'
                  : 'text-white/75 hover:text-white'
                  }`}
              >
                Quick Fitment Help
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('enquiry')}
                className={`cursor-pointer rounded py-1.5 transition-colors ${activeTab === 'enquiry'
                  ? 'bg-[#005829] text-white shadow-xs'
                  : 'text-white/75 hover:text-white'
                  }`}
              >
                Enquire Now
              </button>
            </div>
          </div>

          {/* Tab 1: Guided Quick Help */}
          {activeTab === 'help' && (
            <div className="space-y-2.5 p-4 text-[13px]">
              <p className="text-[#444444]">
                Confirm ROPS compatibility, explore installation guides, or message our Georgia canopy specialists directly.
              </p>

              <div className="space-y-1.5">
                {onOpenFitmentModal && (
                  <button
                    type="button"
                    onClick={() => handleAssistantAction(() => onOpenFitmentModal(null))}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded border border-[#29512F]/25 bg-[#F7FAF7] px-3 py-2 text-left font-semibold text-[#122014] transition-colors hover:border-[#29512F] hover:bg-[#EEF6EF]"
                  >
                    <Compass className="h-4 w-4 shrink-0 text-[#005829]" />
                    <span>Find Exact Canopy by Tractor Model</span>
                  </button>
                )}

                {onNavigate && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleAssistantAction(() => onNavigate('installation'))}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded border border-[#E6E6E6] bg-white px-3 py-2 text-left font-medium text-[#122014] transition-colors hover:border-[#29512F]"
                    >
                      <Wrench className="h-4 w-4 shrink-0 text-[#29512F]" />
                      <span>ROPS Bracket &amp; Installation Guide</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAssistantAction(() => onNavigate('dealer-portal'))}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded border border-[#E6E6E6] bg-white px-3 py-2 text-left font-medium text-[#122014] transition-colors hover:border-[#29512F]"
                    >
                      <Building2 className="h-4 w-4 shrink-0 text-[#29512F]" />
                      <span>
                        {dealerSession
                          ? `Dealer Portal (${dealerSession.discountPercent}% Off)`
                          : 'Dealer Login & NET-30 Pro Program'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAssistantAction(() => onNavigate('faq'))}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded border border-[#E6E6E6] bg-white px-3 py-2 text-left font-medium text-[#122014] transition-colors hover:border-[#29512F]"
                    >
                      <HelpCircle className="h-4 w-4 shrink-0 text-[#29512F]" />
                      <span>Shipping, Returns &amp; Warranty FAQs</span>
                    </button>
                  </>
                )}
              </div>

              <div className="flex gap-2 border-t border-[#EEEEEE] pt-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('enquiry')}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[3px] bg-[#005829] px-3 py-2 text-[13px] font-semibold text-white hover:bg-[#29512F]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Send Enquiry</span>
                </button>
                <a
                  href={companyInfo.phoneHref}
                  className="flex items-center justify-center gap-1.5 rounded-[3px] border border-[#DADADA] px-3 py-2 text-[13px] font-semibold text-[#122014] hover:border-[#29512F]"
                >
                  <Phone className="h-3.5 w-3.5 text-[#29512F]" />
                  <span>Call</span>
                </a>
              </div>
            </div>
          )}

          {/* Tab 2: Integrated Enquire Now Form */}
          {activeTab === 'enquiry' && (
            <div className="p-4 text-[13px]">
              {enquirySent ? (
                <div className="my-6 flex flex-col items-center text-center">
                  <CheckCircle2 className="mb-2 h-11 w-11 text-[#005829]" />
                  <p className="text-[15px] font-semibold text-[#122014]">
                    Enquiry Sent!
                  </p>
                  <p className="mt-1 text-[12px] text-[#69727D]">
                    Our Georgia team will reply shortly at{' '}
                    {enquiryForm.email || 'your email'}.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleEnquirySubmit} className="space-y-2.5">
                  <p className="text-[12px] leading-[1.45] text-[#69727D]">
                    Tell us your tractor make &amp; model and our team will match the right canopy and ROPS brackets.
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Your Name *"
                      value={enquiryForm.name}
                      onChange={(e) =>
                        setEnquiryForm({ ...enquiryForm, name: e.target.value })
                      }
                      className="w-full rounded border border-[#DADADA] px-3 py-2 text-[13px] focus:border-[#29512F] focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Phone Number *"
                      value={enquiryForm.phone}
                      onChange={(e) =>
                        setEnquiryForm({ ...enquiryForm, phone: e.target.value })
                      }
                      className="w-full rounded border border-[#DADADA] px-3 py-2 text-[13px] focus:border-[#29512F] focus:outline-none"
                    />
                  </div>
                  <input
                    type="email"
                    required
                    placeholder="Email Address *"
                    value={enquiryForm.email}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, email: e.target.value })
                    }
                    className="w-full rounded border border-[#DADADA] px-3 py-2 text-[13px] focus:border-[#29512F] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Tractor Make & Model (e.g. Kubota L3901)"
                    value={enquiryForm.model}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, model: e.target.value })
                    }
                    className="w-full rounded border border-[#DADADA] px-3 py-2 text-[13px] focus:border-[#29512F] focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    placeholder="Message or ROPS bar dimensions"
                    value={enquiryForm.message}
                    onChange={(e) =>
                      setEnquiryForm({ ...enquiryForm, message: e.target.value })
                    }
                    className="w-full rounded border border-[#DADADA] px-3 py-2 text-[13px] focus:border-[#29512F] focus:outline-none"
                  />
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="submit"
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[3px] bg-[#005829] py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#29512F]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Submit Enquiry</span>
                    </button>
                    <a
                      href={companyInfo.phoneHref}
                      className="flex items-center justify-center gap-1 rounded-[3px] border border-[#DADADA] px-3 py-2.5 text-[12px] font-semibold text-[#122014] hover:border-[#29512F]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#29512F]" />
                      <span>Call</span>
                    </a>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mobile Sticky Bottom Action Bar (< md viewports) */}
      <nav
        aria-label="Mobile quick actions"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/15 bg-[#122014] text-white shadow-[0_-4px_20px_rgba(0,0,0,0.22)] md:hidden"
      >
        <button
          type="button"
          onClick={() => {
            setAssistantOpen(false);
            onOpenMobileMenu?.();
          }}
          className="flex cursor-pointer flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-white/90 hover:text-[#86EFAC]"
        >
          <Menu className="h-4 w-4" />
          <span>Menu</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAssistantOpen(false);
            onOpenFitmentModal?.(null);
          }}
          className="flex cursor-pointer flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-white/90 hover:text-[#86EFAC]"
        >
          <Compass className="h-4 w-4 text-[#86EFAC]" />
          <span>Fitment</span>
        </button>

        <button
          type="button"
          onClick={() => setAssistantOpen((prev) => !prev)}
          aria-expanded={assistantOpen}
          className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition-colors ${assistantOpen ? 'bg-[#005829] text-white' : 'text-white hover:text-[#86EFAC]'
            }`}
        >
          <MessageSquare className="h-4 w-4" />
          <span>Ask Us</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAssistantOpen(false);
            onNavigate?.('shop');
          }}
          className="flex cursor-pointer flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-white/90 hover:text-[#86EFAC]"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>Shop</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAssistantOpen(false);
            onNavigate?.('cart');
          }}
          className="relative flex cursor-pointer flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-white/90 hover:text-[#86EFAC]"
        >
          <span className="relative inline-flex">
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </span>
          <span>Cart</span>
        </button>
      </nav>
    </>
  );
}
