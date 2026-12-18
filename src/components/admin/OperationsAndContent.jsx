import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Inbox,
  MapPin,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';

/**
 * Operations Inbox: Orders, Fitment Verification Submissions (with status updates),
 * and SQLite Selector Funnel Analytics.
 */
export function OperationsInbox({
  store,
  inboxData,
  inboxLoading,
  onRefresh,
  onNotify,
  globalQuery = '',
}) {
  const [view, setView] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState(null);

  const q = globalQuery.trim().toLowerCase();

  const filteredOrders = useMemo(() => {
    return (inboxData.orders || []).filter((ord) => {
      if (!q) return true;
      return (
        String(ord.order_id).toLowerCase().includes(q) ||
        String(ord.customer_name || '').toLowerCase().includes(q) ||
        String(ord.email || '').toLowerCase().includes(q)
      );
    });
  }, [inboxData.orders, q]);

  const filteredSubmissions = useMemo(() => {
    return (inboxData.submissions || []).filter((sub) => {
      if (statusFilter !== 'all' && sub.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(sub.name || '').toLowerCase().includes(q) ||
        String(sub.email || '').toLowerCase().includes(q) ||
        String(sub.brand || '').toLowerCase().includes(q) ||
        String(sub.model || '').toLowerCase().includes(q) ||
        String(sub.type || '').toLowerCase().includes(q)
      );
    });
  }, [inboxData.submissions, statusFilter, q]);

  const handleStatusChange = async (id, nextStatus) => {
    setUpdatingId(id);
    try {
      await store.updateSubmissionStatus(id, nextStatus);
      await onRefresh();
      onNotify(`Marked submission as "${nextStatus}".`);
    } catch {
      onNotify('Unable to update submission status in local fallback mode.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation & Refresh Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-lg border border-[#E2E6E3] bg-white p-1 shadow-2xs">
          {[
            { id: 'all', label: 'All Activity' },
            { id: 'orders', label: `Orders (${filteredOrders.length})` },
            { id: 'submissions', label: `Submissions (${filteredSubmissions.length})` },
            { id: 'analytics', label: `Funnel Analytics (${inboxData.analytics?.length || 0})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setView(tab.id)}
              className={`cursor-pointer rounded-md px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${view === tab.id
                ? 'bg-[#29512F] text-white'
                : 'text-[#444444] hover:bg-[#F5F7F5]'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DADADA] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#122014] hover:border-[#29512F]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${inboxLoading ? 'animate-spin' : ''}`} />
          {inboxLoading ? 'Refreshing...' : 'Refresh Live SQLite Data'}
        </button>
      </div>

      {/* Funnel Analytics */}
      {(view === 'all' || view === 'analytics') && (
        <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
          <h2 className="font-poppins-serif mb-3 flex items-center gap-2 text-[17px] font-semibold text-[#122014]">
            <BarChart3 className="h-4 w-4 text-[#29512F]" />
            Fitment Selector Funnel Analytics
          </h2>
          {(inboxData.analytics || []).length === 0 ? (
            <p className="text-[13px] text-[#69727D]">
              No selector analytics events recorded yet. Events stream here as shoppers use Find My Canopy.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {inboxData.analytics.map((a) => (
                <div
                  key={a.eventName}
                  className="rounded-md border border-[#EEF1EE] bg-[#FAFBF9] p-3.5"
                >
                  <div className="truncate font-mono text-[11px] font-semibold text-[#29512F]">
                    {a.eventName}
                  </div>
                  <div className="mt-1 text-[22px] font-bold text-[#122014]">{a.count}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Orders */}
      {(view === 'all' || view === 'orders') && (
        <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
          <h2 className="font-poppins-serif mb-4 flex items-center gap-2 text-[17px] font-semibold text-[#122014]">
            <ShoppingBag className="h-4 w-4 text-[#005829]" />
            Customer Orders ({filteredOrders.length})
          </h2>
          {filteredOrders.length === 0 ? (
            <p className="rounded-md bg-[#F7F9F7] p-4 text-[13px] text-[#69727D]">
              No orders recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#EEF1EE]">
              {filteredOrders.map((ord) => {
                const addr = ord.shippingAddress || {};
                return (
                  <div key={ord.order_id} className="py-4 text-[13px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-[#29512F]">
                          #{ord.order_id}
                        </span>
                        <span className="ml-2 font-semibold text-[#122014]">
                          {ord.customer_name}
                        </span>
                        <span className="ml-2 text-[#69727D]">({ord.email})</span>
                      </div>
                      <span className="rounded-full bg-[#E6F4EA] px-3 py-0.5 text-[12px] font-bold text-[#005829]">
                        ${Number(ord.total).toFixed(2)} · {ord.status}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[12px] text-[#444444]">
                      {(ord.items || [])
                        .map(
                          (i) =>
                            `${i.quantity}× ${i.name}${i.fitmentContext ? ` [${i.fitmentContext}]` : ''}`
                        )
                        .join(', ')}
                    </div>
                    {addr.address && (
                      <div className="mt-1 text-[11px] text-[#69727D]">
                        Ship to: {addr.address}, {addr.city}, {addr.state} {addr.zip}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Submissions */}
      {(view === 'all' || view === 'submissions') && (
        <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-poppins-serif flex items-center gap-2 text-[17px] font-semibold text-[#122014]">
              <Inbox className="h-4 w-4 text-[#29512F]" />
              Fitment Verifications &amp; Enquiries ({filteredSubmissions.length})
            </h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-[#DADADA] bg-white px-3 py-1.5 text-[12px]"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="reviewed">Reviewed</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {filteredSubmissions.length === 0 ? (
            <p className="rounded-md bg-[#F7F9F7] p-4 text-[13px] text-[#69727D]">
              No submissions matched your filter. Fitment checks, enquiries, contact messages, and dealer applications appear here.
            </p>
          ) : (
            <div className="divide-y divide-[#EEF1EE]">
              {filteredSubmissions.map((sub) => (
                <div key={sub.id} className="py-4 text-[13px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#E6F4EA] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#005829]">
                        {sub.type}
                      </span>
                      <span className="font-semibold text-[#122014]">
                        {sub.name} {sub.email ? `(${sub.email})` : ''}
                      </span>
                      {(sub.brand || sub.model) && (
                        <span className="text-[12px] font-medium text-[#29512F]">
                          · {[sub.year, sub.brand, sub.model].filter(Boolean).join(' ')}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {sub.type === 'fitment_verification' &&
                        sub.status !== 'resolved' &&
                        sub.brand &&
                        sub.model && (
                          <button
                            type="button"
                            disabled={updatingId === sub.id}
                            onClick={async () => {
                              setUpdatingId(sub.id);
                              try {
                                const res = await store.verifyFitmentFromSubmission(sub.id);
                                await onRefresh?.();
                                onNotify(
                                  res?.createdId
                                    ? `Added & verified ${sub.brand} ${sub.model} in Fitment Matrix!`
                                    : `Marked ${sub.brand} ${sub.model} verified & resolved request.`
                                );
                              } finally {
                                setUpdatingId(null);
                              }
                            }}
                            className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#005829] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#29512F] disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Verify Model &amp; Resolve
                          </button>
                        )}
                      {sub.type === 'review' && sub.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const payload = sub.payload || {};
                            const photoUrl = sub.photos?.[0]?.url || '';
                            await store.addTestimonial({
                              name: sub.name || 'Tractor Owner',
                              location: payload.location || 'USA',
                              equipment: payload.equipment || sub.model || 'Tractor Canopy',
                              quote: payload.quote || sub.notes || '',
                              photoUrl,
                            });
                            await handleStatusChange(sub.id, 'resolved');
                            onNotify(`Published ${sub.name}'s review to Testimonials!`);
                          }}
                          className="cursor-pointer rounded bg-[#005829] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#29512F]"
                        >
                          Publish Review
                        </button>
                      )}
                      <select
                        value={sub.status || 'new'}
                        disabled={updatingId === sub.id}
                        onChange={(e) => handleStatusChange(sub.id, e.target.value)}
                        aria-label={`Status for ${sub.name}`}
                        className="rounded border border-[#DADADA] bg-white px-2.5 py-1 text-[11px] font-semibold uppercase text-[#122014]"
                      >
                        <option value="new">new</option>
                        <option value="reviewed">reviewed</option>
                        <option value="resolved">resolved</option>
                      </select>
                      <span className="text-[11px] text-[#69727D]">
                        {new Date(sub.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {sub.notes && (
                    <p className="mt-1.5 text-[12px] text-[#444444]">{sub.notes}</p>
                  )}

                  {sub.photos && sub.photos.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {sub.photos.map((ph, idx) =>
                        ph.url ? (
                          <a
                            key={idx}
                            href={ph.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded border border-[#DADADA] bg-[#F8F9FA] px-2.5 py-1 text-[11px] font-medium text-[#29512F] hover:border-[#29512F]"
                          >
                            <img
                              src={ph.url}
                              alt={ph.name}
                              className="h-5 w-5 rounded object-cover"
                            />
                            <span>{ph.name}</span>
                          </a>
                        ) : (
                          <span key={idx} className="text-[12px] text-[#69727D]">
                            {ph.name}
                          </span>
                        )
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/**
 * Storefront CMS: Company contact info, Utility Ticker, Hero Copy/Slides,
 * Spotlight/Banners, About copy, Customer Testimonials, FAQs, Terms & Install Videos.
 */
export function SiteContentCMS({ store, onNotify }) {
  const [cmsTab, setCmsTab] = useState('general'); // 'general' | 'testimonials' | 'faqs' | 'videos'
  const [siteForm, setSiteForm] = useState(store.companyInfo || {});
  const [tickerText, setTickerText] = useState(
    (store.companyInfo?.promoTicker || []).join('\n')
  );
  const [aboutText, setAboutText] = useState((store.aboutParagraphs || []).join('\n\n'));
  const [slidesText, setSlidesText] = useState(store.heroSlides || []);
  const [newTestimonial, setNewTestimonial] = useState({
    name: '',
    location: '',
    equipment: '',
    photoUrl: '',
    quote: '',
  });
  const [faqDraft, setFaqDraft] = useState(store.faqGroups || []);
  const [termsDraft, setTermsDraft] = useState(store.termsSections || []);
  const [videosDraft, setVideosDraft] = useState(store.installationGuides || []);

  useEffect(() => {
    setSiteForm(store.companyInfo || {});
    setTickerText((store.companyInfo?.promoTicker || []).join('\n'));
    setAboutText((store.aboutParagraphs || []).join('\n\n'));
    setSlidesText(store.heroSlides || []);
    setFaqDraft(store.faqGroups || []);
    setTermsDraft(store.termsSections || []);
    setVideosDraft(store.installationGuides || []);
  }, [
    store.companyInfo,
    store.aboutParagraphs,
    store.heroSlides,
    store.faqGroups,
    store.termsSections,
    store.installationGuides,
  ]);

  const handleSaveSiteSettings = async (e) => {
    e.preventDefault();
    const promoTicker = tickerText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    await store.updateCompanyInfo({ ...siteForm, promoTicker });
    await store.updateAboutParagraphs(
      aboutText
        .split('\n\n')
        .map((p) => p.trim())
        .filter(Boolean)
    );
    await store.updateHeroSlides(slidesText);
    onNotify('Saved company info, ticker, hero copy/slides, banners, and About Us copy.');
  };

  const handleSaveFaqsAndTerms = async (e) => {
    e.preventDefault();
    const cleanedFaqs = faqDraft
      .map((g) => ({
        title: String(g.title || '').trim(),
        items: (g.items || [])
          .map((item) => ({
            q: String(item.q || '').trim(),
            a: String(item.a || '').trim(),
          }))
          .filter((item) => item.q && item.a),
      }))
      .filter((g) => g.title);
    const cleanedTerms = termsDraft
      .map((sec) => ({
        heading: String(sec.heading || '').trim(),
        body: String(sec.body || '').trim(),
      }))
      .filter((sec) => sec.heading && sec.body);
    await store.updateFaqGroups(cleanedFaqs);
    await store.updateTermsSections(cleanedTerms);
    onNotify('Saved FAQ groups and Terms & Conditions sections.');
  };

  const handleSaveVideos = async (e) => {
    e.preventDefault();
    const cleanedVideos = videosDraft
      .map((v, idx) => ({
        id: v.id || `guide-${Date.now()}-${idx}`,
        title: String(v.title || '').trim(),
        videoTitle: String(v.videoTitle || '').trim(),
        embedUrl: String(v.embedUrl || '').trim(),
      }))
      .filter((v) => v.title && v.embedUrl);
    await store.updateInstallationGuides(cleanedVideos);
    onNotify('Saved installation video guides.');
  };

  return (
    <div className="space-y-5">
      {/* CMS Section Tabs */}
      <div className="flex flex-wrap gap-2 rounded-lg border border-[#E2E6E3] bg-white p-2 shadow-2xs">
        {[
          { id: 'general', label: 'Company, Hero & Ticker' },
          { id: 'testimonials', label: `Testimonials (${store.testimonials.length})` },
          { id: 'faqs', label: `FAQs (${faqDraft.length}) & Terms (${termsDraft.length})` },
          { id: 'videos', label: `Install Videos (${videosDraft.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCmsTab(tab.id)}
            className={`cursor-pointer rounded-md px-3.5 py-2 text-[12px] font-semibold transition-colors ${
              cmsTab === tab.id
                ? 'bg-[#005829] text-white'
                : 'text-[#444444] hover:bg-[#F3F5F4]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {cmsTab === 'general' && (
        <form
          onSubmit={handleSaveSiteSettings}
          className="space-y-5 rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs"
        >
          <div className="border-b border-[#EEF1EE] pb-3">
            <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
              Company Info, Utility Ticker, Hero &amp; Storefront Copy
            </h2>
            <p className="text-[12px] text-[#69727D]">
              Controls Header utility bar &amp; ticker, Hero overlay, Spotlight band, Footer details, Logo/Banners, and About page.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
                Brand Name
              </label>
              <input
                type="text"
                value={siteForm.brandName || ''}
                onChange={(e) => setSiteForm({ ...siteForm, brandName: e.target.value })}
                className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
                Phone Display
              </label>
              <input
                type="text"
                value={siteForm.phoneDisplay || ''}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, phoneDisplay: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
                Support Email
              </label>
              <input
                type="email"
                value={siteForm.email || ''}
                onChange={(e) => setSiteForm({ ...siteForm, email: e.target.value })}
                className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
                Copyright Text
              </label>
              <input
                type="text"
                value={siteForm.copyright || ''}
                onChange={(e) => setSiteForm({ ...siteForm, copyright: e.target.value })}
                className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
                Business Address
              </label>
              <input
                type="text"
                value={siteForm.address || ''}
                onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })}
                className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
              />
            </div>
          </div>

          {/* Utility Bar Ticker & Hero Overlay Copy */}
          <div className="grid grid-cols-1 gap-4 rounded-md border border-[#EEF1EE] bg-[#FAFBF9] p-4 lg:grid-cols-2">
            <div className="space-y-3">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#29512F]">
                Header Rotating Promo Ticker
              </h3>
              <label className="block text-[11px] font-semibold text-[#69727D]">
                Ticker Messages (one message per line)
              </label>
              <textarea
                rows={4}
                value={tickerText}
                onChange={(e) => setTickerText(e.target.value)}
                placeholder="Free ROPS Fitment Check&#10;Ships Nationwide in 3-5 Business Days"
                className="w-full rounded-md border border-[#DADADA] bg-white p-2.5 text-[12px]"
              />
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Header Logo Image Path / URL
                </label>
                <input
                  type="text"
                  value={siteForm.logoSrc || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, logoSrc: e.target.value })}
                  className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                    About Cutout Image Path
                  </label>
                  <input
                    type="text"
                    value={siteForm.aboutCutoutHomeSrc || ''}
                    onChange={(e) =>
                      setSiteForm({ ...siteForm, aboutCutoutHomeSrc: e.target.value })
                    }
                    className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                    Bottom Banner Image Path
                  </label>
                  <input
                    type="text"
                    value={siteForm.bottomBannerSrc || ''}
                    onChange={(e) =>
                      setSiteForm({ ...siteForm, bottomBannerSrc: e.target.value })
                    }
                    className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#29512F]">
                Hero Overlay &amp; Spotlight Text
              </h3>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Hero Eyebrow Pill
                </label>
                <input
                  type="text"
                  value={siteForm.heroBadge || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, heroBadge: e.target.value })}
                  className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Hero Main Headline
                </label>
                <input
                  type="text"
                  value={siteForm.heroTitle || ''}
                  onChange={(e) => setSiteForm({ ...siteForm, heroTitle: e.target.value })}
                  className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Hero Subheadline
                </label>
                <textarea
                  rows={2}
                  value={siteForm.heroSubtitle || ''}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, heroSubtitle: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] bg-white p-2 text-[12px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                    Primary CTA Label
                  </label>
                  <input
                    type="text"
                    value={siteForm.heroPrimaryCta || ''}
                    onChange={(e) =>
                      setSiteForm({ ...siteForm, heroPrimaryCta: e.target.value })
                    }
                    className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                    Secondary CTA Label
                  </label>
                  <input
                    type="text"
                    value={siteForm.heroSecondaryCta || ''}
                    onChange={(e) =>
                      setSiteForm({ ...siteForm, heroSecondaryCta: e.target.value })
                    }
                    className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Spotlight Badge Text
                </label>
                <input
                  type="text"
                  value={siteForm.spotlightBadge || ''}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, spotlightBadge: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Spotlight Description Copy
                </label>
                <textarea
                  rows={2}
                  value={siteForm.spotlightCopy || ''}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, spotlightCopy: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] bg-white p-2 text-[12px]"
                />
              </div>
            </div>
          </div>

          {/* Social Media & Marketplace Store Links */}
          <div className="rounded-md border border-[#EEF1EE] bg-[#FAFBF9] p-4">
            <div className="mb-3">
              <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#29512F]">
                Social &amp; Marketplace Store Links
              </h3>
              <p className="text-[11px] text-[#69727D]">
                Controls the floating storefront sidebar badges and social icon links (leave blank to hide).
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { key: 'youtubeUrl', label: 'YouTube URL', placeholder: 'https://www.youtube.com/...' },
                { key: 'facebookUrl', label: 'Facebook URL', placeholder: 'https://www.facebook.com/...' },
                { key: 'instagramUrl', label: 'Instagram URL', placeholder: 'https://www.instagram.com/...' },
                { key: 'twitterUrl', label: 'Twitter / X URL', placeholder: 'https://twitter.com/...' },
                { key: 'ebayUrl', label: 'eBay Store URL', placeholder: 'https://www.ebay.com/str/...' },
                { key: 'amazonUrl', label: 'Amazon Store URL', placeholder: 'https://www.amazon.com/...' },
              ].map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="mb-1 block text-[11px] font-semibold text-[#444444]">
                    {label}
                  </label>
                  <input
                    type="url"
                    placeholder={placeholder}
                    value={siteForm[key] || ''}
                    onChange={(e) => setSiteForm({ ...siteForm, [key]: e.target.value })}
                    className="w-full rounded-md border border-[#DADADA] bg-white px-3 py-1.5 text-[12px]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
                Homepage Intro &amp; About Strip Copy
              </label>
              <textarea
                rows={4}
                value={siteForm.aboutCopy || ''}
                onChange={(e) => setSiteForm({ ...siteForm, aboutCopy: e.target.value })}
                className="w-full rounded-md border border-[#DADADA] p-2.5 text-[13px]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
                About Us Page Paragraphs (blank line separates paragraphs)
              </label>
              <textarea
                rows={4}
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value)}
                className="w-full rounded-md border border-[#DADADA] p-2.5 text-[13px]"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-[12px] font-semibold text-[#444444]">
                Hero Banner Slides ({slidesText.length})
              </label>
              <button
                type="button"
                onClick={() =>
                  setSlidesText((prev) => [
                    ...prev,
                    {
                      id: `slide-${Date.now()}`,
                      src: '/assets/images/l-series.jpg',
                      alt: 'Tractorcanopz Hero Banner',
                    },
                  ])
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DADADA] px-2.5 py-1 text-[11px] font-semibold text-[#29512F] hover:border-[#29512F]"
              >
                <Plus className="h-3 w-3" /> Add Slide
              </button>
            </div>

            <div className="space-y-2.5">
              {slidesText.map((s, idx) => (
                <div
                  key={s.id || idx}
                  className="flex items-center gap-2.5 rounded-md border border-[#EEF1EE] bg-[#FAFBF9] p-2"
                >
                  <img
                    src={s.src}
                    alt={s.alt || `Slide ${idx + 1}`}
                    className="h-10 w-16 shrink-0 rounded border border-[#DADADA] object-cover"
                  />
                  <input
                    type="text"
                    value={s.src}
                    onChange={(e) =>
                      setSlidesText((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, src: e.target.value } : item
                        )
                      )
                    }
                    className="min-w-0 flex-1 rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
                  />
                  {slidesText.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSlidesText((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="cursor-pointer rounded p-1.5 text-[#69727D] hover:text-[#DC2626]"
                      title="Remove slide"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#005829] py-3 text-[14px] font-semibold text-white hover:bg-[#29512F]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Save Company, Hero, Ticker &amp; Copy Changes
          </button>
        </form>
      )}

      {cmsTab === 'testimonials' && (
        <div className="space-y-4 rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
          <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
            Customer Testimonials ({store.testimonials.length})
          </h2>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newTestimonial.name || !newTestimonial.quote) return;
              await store.addTestimonial(newTestimonial);
              setNewTestimonial({
                name: '',
                location: '',
                equipment: '',
                photoUrl: '',
                quote: '',
              });
              onNotify('Added new customer testimonial.');
            }}
            className="space-y-2.5 rounded-md border border-[#EEF1EE] bg-[#FAFBF9] p-4"
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Customer Name *"
                value={newTestimonial.name}
                onChange={(e) =>
                  setNewTestimonial({ ...newTestimonial, name: e.target.value })
                }
                className="rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[13px]"
              />
              <input
                type="text"
                placeholder="Install Photo URL (optional)"
                value={newTestimonial.photoUrl}
                onChange={(e) =>
                  setNewTestimonial({ ...newTestimonial, photoUrl: e.target.value })
                }
                className="rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Location (e.g. Macon, GA)"
                value={newTestimonial.location}
                onChange={(e) =>
                  setNewTestimonial({ ...newTestimonial, location: e.target.value })
                }
                className="rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[13px]"
              />
              <input
                type="text"
                placeholder="Tractor (e.g. Kubota L3901)"
                value={newTestimonial.equipment}
                onChange={(e) =>
                  setNewTestimonial({ ...newTestimonial, equipment: e.target.value })
                }
                className="rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[13px]"
              />
            </div>
            <textarea
              rows={2}
              required
              placeholder="Customer quote *"
              value={newTestimonial.quote}
              onChange={(e) =>
                setNewTestimonial({ ...newTestimonial, quote: e.target.value })
              }
              className="w-full rounded border border-[#DADADA] bg-white p-2 text-[13px]"
            />
            <button
              type="submit"
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#4D592E] py-2 text-[13px] font-semibold text-white hover:bg-[#29512F]"
            >
              <Plus className="h-4 w-4" /> Add Testimonial
            </button>
          </form>

          <div className="divide-y divide-[#EEF1EE]">
            {store.testimonials.map((t, idx) => (
              <div
                key={`${t.name}-${idx}`}
                className="flex items-start justify-between gap-3 py-3"
              >
                <div className="flex items-start gap-3">
                  {t.photoUrl && (
                    <img
                      src={t.photoUrl}
                      alt={t.equipment || t.name}
                      className="h-12 w-14 shrink-0 rounded border border-[#E2E6E3] object-cover"
                    />
                  )}
                  <div>
                    <p className="text-[13px] italic text-[#122014]">&ldquo;{t.quote}&rdquo;</p>
                    <p className="mt-1 text-[12px] font-semibold text-[#29512F]">
                      {t.name} · {t.equipment} · {t.location}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    store.deleteTestimonial(idx);
                    onNotify(`Removed testimonial from ${t.name}.`);
                  }}
                  className="cursor-pointer rounded p-1 text-[#69727D] hover:text-[#DC2626]"
                  title="Delete testimonial"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {cmsTab === 'faqs' && (
        <form
          onSubmit={handleSaveFaqsAndTerms}
          className="space-y-6 rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs"
        >
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1EE] pb-3">
              <div>
                <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                  FAQ Groups ({faqDraft.length})
                </h2>
                <p className="text-[12px] text-[#69727D]">
                  Live source for the public FAQ page.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFaqDraft((prev) => [
                    ...prev,
                    { title: 'New FAQ Section', items: [{ q: '', a: '' }] },
                  ])
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DADADA] px-3 py-1.5 text-[12px] font-semibold text-[#29512F] hover:border-[#29512F]"
              >
                <Plus className="h-3.5 w-3.5" /> Add FAQ Group
              </button>
            </div>

            <div className="space-y-4">
              {faqDraft.map((group, gIdx) => (
                <div
                  key={gIdx}
                  className="space-y-3 rounded-md border border-[#E2E6E3] bg-[#FAFBF9] p-4"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Group Title (e.g. ROPS Fitment)"
                      value={group.title || ''}
                      onChange={(e) =>
                        setFaqDraft((prev) =>
                          prev.map((g, idx) =>
                            idx === gIdx ? { ...g, title: e.target.value } : g
                          )
                        )
                      }
                      className="min-w-0 flex-1 rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[13px] font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFaqDraft((prev) =>
                          prev.map((g, idx) =>
                            idx === gIdx
                              ? { ...g, items: [...(g.items || []), { q: '', a: '' }] }
                              : g
                          )
                        )
                      }
                      className="cursor-pointer rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#29512F]"
                    >
                      + Question
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFaqDraft((prev) => prev.filter((_, idx) => idx !== gIdx))
                      }
                      className="cursor-pointer rounded p-1.5 text-[#69727D] hover:text-[#DC2626]"
                      title="Delete group"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(group.items || []).map((item, qIdx) => (
                      <div
                        key={qIdx}
                        className="space-y-1.5 rounded border border-[#EEF1EE] bg-white p-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Question"
                            value={item.q || ''}
                            onChange={(e) =>
                              setFaqDraft((prev) =>
                                prev.map((g, gi) =>
                                  gi === gIdx
                                    ? {
                                        ...g,
                                        items: g.items.map((it, qi) =>
                                          qi === qIdx ? { ...it, q: e.target.value } : it
                                        ),
                                      }
                                    : g
                                )
                              )
                            }
                            className="min-w-0 flex-1 rounded border border-[#DADADA] px-2 py-1 text-[12px]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setFaqDraft((prev) =>
                                prev.map((g, gi) =>
                                  gi === gIdx
                                    ? {
                                        ...g,
                                        items: g.items.filter((_, qi) => qi !== qIdx),
                                      }
                                    : g
                                )
                              )
                            }
                            className="cursor-pointer p-1 text-[#69727D] hover:text-[#DC2626]"
                            title="Delete question"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          placeholder="Answer"
                          value={item.a || ''}
                          onChange={(e) =>
                            setFaqDraft((prev) =>
                              prev.map((g, gi) =>
                                gi === gIdx
                                  ? {
                                      ...g,
                                      items: g.items.map((it, qi) =>
                                        qi === qIdx ? { ...it, a: e.target.value } : it
                                      ),
                                    }
                                  : g
                              )
                            )
                          }
                          className="w-full rounded border border-[#DADADA] p-2 text-[12px]"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[#EEF1EE] pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                  Terms &amp; Conditions Sections ({termsDraft.length})
                </h2>
                <p className="text-[12px] text-[#69727D]">
                  Live source for the Terms &amp; Conditions page.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setTermsDraft((prev) => [...prev, { heading: '', body: '' }])
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DADADA] px-3 py-1.5 text-[12px] font-semibold text-[#29512F] hover:border-[#29512F]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Terms Section
              </button>
            </div>

            <div className="space-y-3">
              {termsDraft.map((sec, sIdx) => (
                <div
                  key={sIdx}
                  className="space-y-2 rounded-md border border-[#E2E6E3] bg-[#FAFBF9] p-3"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Section Heading"
                      value={sec.heading || ''}
                      onChange={(e) =>
                        setTermsDraft((prev) =>
                          prev.map((s, idx) =>
                            idx === sIdx ? { ...s, heading: e.target.value } : s
                          )
                        )
                      }
                      className="min-w-0 flex-1 rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[13px] font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setTermsDraft((prev) => prev.filter((_, idx) => idx !== sIdx))
                      }
                      className="cursor-pointer p-1 text-[#69727D] hover:text-[#DC2626]"
                      title="Delete section"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Section text..."
                    value={sec.body || ''}
                    onChange={(e) =>
                      setTermsDraft((prev) =>
                        prev.map((s, idx) =>
                          idx === sIdx ? { ...s, body: e.target.value } : s
                        )
                      )
                    }
                    className="w-full rounded border border-[#DADADA] bg-white p-2 text-[12px]"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#005829] py-3 text-[14px] font-semibold text-white hover:bg-[#29512F]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Save FAQs &amp; Terms Sections
          </button>
        </form>
      )}

      {cmsTab === 'videos' && (
        <form
          onSubmit={handleSaveVideos}
          className="space-y-4 rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF1EE] pb-3">
            <div>
              <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                Installation Video Guides ({videosDraft.length})
              </h2>
              <p className="text-[12px] text-[#69727D]">
                Controls embedded walkthrough videos shown on the Installation page.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setVideosDraft((prev) => [
                  ...prev,
                  {
                    id: `guide-${Date.now()}`,
                    title: '',
                    videoTitle: '',
                    embedUrl: '',
                  },
                ])
              }
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DADADA] px-3 py-1.5 text-[12px] font-semibold text-[#29512F] hover:border-[#29512F]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Video Guide
            </button>
          </div>

          <div className="space-y-3">
            {videosDraft.map((guide, idx) => (
              <div
                key={guide.id || idx}
                className="grid grid-cols-1 gap-2 rounded-md border border-[#E2E6E3] bg-[#FAFBF9] p-3 sm:grid-cols-12"
              >
                <input
                  type="text"
                  placeholder="Card Title (e.g. Kubota L-Series)"
                  value={guide.title || ''}
                  onChange={(e) =>
                    setVideosDraft((prev) =>
                      prev.map((v, i) =>
                        i === idx ? { ...v, title: e.target.value } : v
                      )
                    )
                  }
                  className="rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px] sm:col-span-4"
                />
                <input
                  type="text"
                  placeholder="Video Subtitle"
                  value={guide.videoTitle || ''}
                  onChange={(e) =>
                    setVideosDraft((prev) =>
                      prev.map((v, i) =>
                        i === idx ? { ...v, videoTitle: e.target.value } : v
                      )
                    )
                  }
                  className="rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px] sm:col-span-3"
                />
                <input
                  type="url"
                  placeholder="Embed URL (https://www.youtube.com/embed/...)"
                  value={guide.embedUrl || ''}
                  onChange={(e) =>
                    setVideosDraft((prev) =>
                      prev.map((v, i) =>
                        i === idx ? { ...v, embedUrl: e.target.value } : v
                      )
                    )
                  }
                  className="rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px] sm:col-span-4"
                />
                <div className="flex items-center justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() =>
                      setVideosDraft((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="cursor-pointer rounded p-1.5 text-[#69727D] hover:text-[#DC2626]"
                    title="Delete video guide"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#005829] py-3 text-[14px] font-semibold text-white hover:bg-[#29512F]"
          >
            <CheckCircle2 className="h-4 w-4" />
            Save Installation Video Guides
          </button>
        </form>
      )}
    </div>
  );
}

/**
 * Admin Dealer Account Management: approve self-registrations, create partner accounts,
 * adjust wholesale discount tiers & NET-30 terms, or suspend/delete access.
 */
export function DealersManager({ store, onNotify, globalQuery = '' }) {
  const [subTab, setSubTab] = useState('accounts'); // 'accounts' | 'locator'
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [form, setForm] = useState({
    dealershipName: '',
    contactName: '',
    email: '',
    phone: '',
    password: '',
    discountPercent: '20',
    paymentTerms: 'NET-30',
    status: 'active',
  });

  // Dealer Locator Directory State
  const [locations, setLocations] = useState([]);
  const [locLoading, setLocLoading] = useState(false);
  const [editingLocId, setEditingLocId] = useState(null);
  const [confirmDeleteLocId, setConfirmDeleteLocId] = useState(null);
  const [locForm, setLocForm] = useState({
    name: '',
    city: '',
    state: '',
    zip: '',
    address: '',
    phone: '',
    brandsCarried: 'Kubota, John Deere, STIHL',
    active: true,
  });

  const loadDealers = async () => {
    setLoading(true);
    const list = await store.fetchAdminDealers();
    setDealers(list);
    setLoading(false);
  };

  const loadLocations = async () => {
    setLocLoading(true);
    const list = await store.fetchAdminDealerLocations();
    setLocations(list);
    setLocLoading(false);
  };

  useEffect(() => {
    loadDealers();
    loadLocations();
  }, [store.fetchAdminDealers, store.fetchAdminDealerLocations]);

  const q = globalQuery.trim().toLowerCase();
  const visibleDealers = useMemo(() => {
    return dealers.filter(
      (d) =>
        !q ||
        d.dealershipName.toLowerCase().includes(q) ||
        d.contactName.toLowerCase().includes(q) ||
        d.email.toLowerCase().includes(q)
    );
  }, [dealers, q]);

  const visibleLocations = useMemo(() => {
    const source = locations.length > 0 ? locations : store.dealerLocations || [];
    return source.filter(
      (loc) =>
        !q ||
        loc.name.toLowerCase().includes(q) ||
        loc.city.toLowerCase().includes(q) ||
        loc.state.toLowerCase().includes(q) ||
        loc.zip.toLowerCase().includes(q) ||
        (loc.brandsCarried || '').toLowerCase().includes(q)
    );
  }, [locations, store.dealerLocations, q]);

  const resetLocForm = () => {
    setEditingLocId(null);
    setLocForm({
      name: '',
      city: '',
      state: '',
      zip: '',
      address: '',
      phone: '',
      brandsCarried: 'Kubota, John Deere, STIHL',
      active: true,
    });
  };

  const handleSaveLocation = async (e) => {
    e.preventDefault();
    try {
      if (editingLocId) {
        await store.updateDealerLocation(editingLocId, locForm);
        onNotify(`Updated dealer location "${locForm.name}".`);
      } else {
        await store.createDealerLocation(locForm);
        onNotify(`Added dealer location "${locForm.name}".`);
      }
      resetLocForm();
      loadLocations();
    } catch (err) {
      onNotify(err.message || 'Could not save dealer location.');
    }
  };

  const handleToggleLocationActive = async (loc) => {
    try {
      await store.updateDealerLocation(loc.id, { active: !loc.active });
      onNotify(`${loc.name} is now ${!loc.active ? 'active in locator' : 'hidden'}.`);
      loadLocations();
    } catch (err) {
      onNotify(err.message || 'Could not update location status.');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await store.createAdminDealer({
        ...form,
        discountPercent: Number(form.discountPercent || 20),
      });
      onNotify(`Created dealer account for "${form.dealershipName}".`);
      setForm({
        dealershipName: '',
        contactName: '',
        email: '',
        phone: '',
        password: '',
        discountPercent: '20',
        paymentTerms: 'NET-30',
        status: 'active',
      });
      loadDealers();
    } catch (err) {
      onNotify(err.message || 'Could not create dealer account.');
    }
  };

  const handleStatusUpdate = async (dealer, nextStatus) => {
    try {
      await store.updateAdminDealer(dealer.id, { status: nextStatus });
      onNotify(`Set "${dealer.dealershipName}" status to ${nextStatus}.`);
      loadDealers();
    } catch (err) {
      onNotify(err.message || 'Failed to update dealer status.');
    }
  };

  const handleDiscountChange = async (dealer, discountPercent) => {
    try {
      await store.updateAdminDealer(dealer.id, { discountPercent: Number(discountPercent) });
      onNotify(`Updated ${dealer.dealershipName} discount to ${discountPercent}%.`);
      loadDealers();
    } catch (err) {
      onNotify(err.message || 'Failed to update discount.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E6E3] pb-3">
        <button
          type="button"
          onClick={() => setSubTab('accounts')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-[13px] font-semibold transition-colors ${
            subTab === 'accounts'
              ? 'bg-[#29512F] text-white shadow-xs'
              : 'bg-white text-[#122014] ring-1 ring-[#DADADA] hover:border-[#29512F]'
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>Partner Login Accounts ({visibleDealers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('locator')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-[13px] font-semibold transition-colors ${
            subTab === 'locator'
              ? 'bg-[#29512F] text-white shadow-xs'
              : 'bg-white text-[#122014] ring-1 ring-[#DADADA] hover:border-[#29512F]'
          }`}
        >
          <MapPin className="h-4 w-4" />
          <span>Public Dealer Locator Directory ({visibleLocations.length})</span>
        </button>
      </div>

      {subTab === 'locator' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveLocation}
            className="h-fit space-y-3 rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs lg:col-span-4"
          >
            <h2 className="font-poppins-serif flex items-center gap-2 text-[18px] font-semibold text-[#122014]">
              <MapPin className="h-4 w-4 text-[#29512F]" />
              {editingLocId ? 'Edit Dealer Location' : 'Add Dealer Locator Listing'}
            </h2>

            <input
              type="text"
              required
              placeholder="Dealership Name *"
              value={locForm.name}
              onChange={(e) => setLocForm({ ...locForm, name: e.target.value })}
              className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
            />

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="City *"
                value={locForm.city}
                onChange={(e) => setLocForm({ ...locForm, city: e.target.value })}
                className="col-span-2 rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
              />
              <input
                type="text"
                required
                maxLength={4}
                placeholder="State *"
                value={locForm.state}
                onChange={(e) =>
                  setLocForm({ ...locForm, state: e.target.value.toUpperCase() })
                }
                className="rounded-md border border-[#DADADA] px-3 py-2 text-[13px] uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="ZIP Code (e.g. 30097)"
                value={locForm.zip}
                onChange={(e) => setLocForm({ ...locForm, zip: e.target.value })}
                className="rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
              />
              <input
                type="tel"
                placeholder="Phone"
                value={locForm.phone}
                onChange={(e) => setLocForm({ ...locForm, phone: e.target.value })}
                className="rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
              />
            </div>

            <input
              type="text"
              placeholder="Street Address"
              value={locForm.address}
              onChange={(e) => setLocForm({ ...locForm, address: e.target.value })}
              className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
            />

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                Brands Carried (comma-separated)
              </label>
              <input
                type="text"
                placeholder="Kubota, John Deere, STIHL"
                value={locForm.brandsCarried}
                onChange={(e) =>
                  setLocForm({ ...locForm, brandsCarried: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-[12px] font-semibold text-[#122014]">
              <input
                type="checkbox"
                checked={locForm.active}
                onChange={(e) => setLocForm({ ...locForm, active: e.target.checked })}
                className="h-4 w-4 accent-[#005829]"
              />
              <span>Visible in Storefront Dealer Locator</span>
            </label>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#005829] py-2.5 text-[13px] font-semibold text-white hover:bg-[#29512F]"
              >
                <Plus className="h-4 w-4" />
                <span>{editingLocId ? 'Save Location' : 'Add Location'}</span>
              </button>
              {editingLocId && (
                <button
                  type="button"
                  onClick={resetLocForm}
                  className="cursor-pointer rounded-md border border-[#DADADA] px-3 py-2 text-[12px] font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="rounded-lg border border-[#E2E6E3] bg-white shadow-2xs lg:col-span-8">
            <div className="flex items-center justify-between border-b border-[#EEF1EE] px-6 py-4">
              <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                Dealer Locator Directory ({visibleLocations.length})
              </h2>
              <button
                type="button"
                onClick={loadLocations}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DADADA] px-3 py-1.5 text-[12px] font-semibold hover:border-[#29512F]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${locLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {visibleLocations.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#69727D]">
                No dealer locator entries found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="bg-[#F7F9F7] text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                    <tr>
                      <th className="px-5 py-3">Dealership &amp; Location</th>
                      <th className="px-4 py-3">Brands Carried</th>
                      <th className="px-4 py-3">Visibility</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1EE]">
                    {visibleLocations.map((loc) => (
                      <tr key={loc.id} className="hover:bg-[#FAFBF9]">
                        <td className="px-5 py-3">
                          <div className="font-semibold text-[#122014]">{loc.name}</div>
                          <div className="text-[12px] text-[#69727D]">
                            {loc.city}, {loc.state} {loc.zip}
                            {loc.phone ? ` · ${loc.phone}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[12px] text-[#444444]">
                          {loc.brandsCarried || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleToggleLocationActive(loc)}
                            className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                              loc.active
                                ? 'bg-[#E6F4EA] text-[#005829]'
                                : 'bg-[#F1F1F1] text-[#69727D]'
                            }`}
                          >
                            {loc.active ? 'active' : 'hidden'}
                          </button>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLocId(loc.id);
                                setLocForm({
                                  name: loc.name || '',
                                  city: loc.city || '',
                                  state: loc.state || '',
                                  zip: loc.zip || '',
                                  address: loc.address || '',
                                  phone: loc.phone || '',
                                  brandsCarried: loc.brandsCarried || '',
                                  active: Boolean(loc.active),
                                });
                              }}
                              className="cursor-pointer rounded border border-[#E2E6E3] px-2.5 py-1 text-[11px] font-semibold text-[#122014] hover:border-[#29512F]"
                            >
                              Edit
                            </button>

                            {confirmDeleteLocId === loc.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await store.deleteDealerLocation(loc.id);
                                    setConfirmDeleteLocId(null);
                                    onNotify(`Deleted "${loc.name}" from locator.`);
                                    loadLocations();
                                  }}
                                  className="cursor-pointer rounded bg-[#DC2626] px-2 py-1 text-[11px] font-semibold text-white"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteLocId(null)}
                                  className="cursor-pointer rounded border border-[#DADADA] px-2 py-1 text-[11px]"
                                >
                                  Cancel
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteLocId(loc.id)}
                                className="cursor-pointer rounded border border-[#E2E6E3] p-1.5 text-[#69727D] hover:border-red-300 hover:text-[#DC2626]"
                                title="Delete dealer location"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleCreate}
        className="h-fit space-y-3.5 rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs lg:col-span-4"
      >
        <h2 className="font-poppins-serif flex items-center gap-2 text-[18px] font-semibold text-[#122014]">
          <Building2 className="h-4 w-4 text-[#29512F]" />
          Create Dealer Account
        </h2>

        <input
          type="text"
          required
          placeholder="Dealership Name *"
          value={form.dealershipName}
          onChange={(e) => setForm({ ...form, dealershipName: e.target.value })}
          className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
        />
        <input
          type="text"
          required
          placeholder="Contact Name *"
          value={form.contactName}
          onChange={(e) => setForm({ ...form, contactName: e.target.value })}
          className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
        />
        <input
          type="email"
          required
          placeholder="Dealer Login Email *"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
        />
        <input
          type="tel"
          placeholder="Phone"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
        />
        <input
          type="password"
          required
          minLength={10}
          placeholder="Password (10+ chars) *"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
              Discount (% Off)
            </label>
            <input
              type="number"
              min={0}
              max={60}
              value={form.discountPercent}
              onChange={(e) =>
                setForm({ ...form, discountPercent: e.target.value })
              }
              className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
              Payment Terms
            </label>
            <select
              value={form.paymentTerms}
              onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}
              className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-2 text-[13px]"
            >
              <option value="NET-30">NET-30</option>
              <option value="NET-15">NET-15</option>
              <option value="Prepaid">Prepaid</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#005829] py-2.5 text-[14px] font-semibold text-white hover:bg-[#29512F]"
        >
          <Plus className="h-4 w-4" />
          Add Dealer Account
        </button>
      </form>

      <div className="rounded-lg border border-[#E2E6E3] bg-white shadow-2xs lg:col-span-8">
        <div className="flex items-center justify-between border-b border-[#EEF1EE] px-6 py-4">
          <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
            Partner Dealer Accounts ({visibleDealers.length})
          </h2>
          <button
            type="button"
            onClick={loadDealers}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DADADA] px-3 py-1.5 text-[12px] font-semibold hover:border-[#29512F]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {visibleDealers.length === 0 ? (
          <div className="p-8 text-center text-[13px] text-[#69727D]">
            {store.backendConnected
              ? 'No dealer accounts found.'
              : 'Connect SQLite backend to manage persistent dealer logins.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead className="bg-[#F7F9F7] text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                <tr>
                  <th className="px-5 py-3">Dealership &amp; Contact</th>
                  <th className="px-4 py-3">Tier / Terms</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EE]">
                {visibleDealers.map((d) => (
                  <tr key={d.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-[#122014]">
                        {d.dealershipName}
                      </div>
                      <div className="text-[12px] text-[#69727D]">
                        {d.contactName} · {d.email}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <select
                          value={String(d.discountPercent)}
                          onChange={(e) => handleDiscountChange(d, e.target.value)}
                          className="rounded border border-[#DADADA] bg-white px-2 py-1 text-[12px] font-semibold text-[#005829]"
                        >
                          {[10, 15, 20, 25, 30].map((pct) => (
                            <option key={pct} value={String(pct)}>
                              {pct}% off
                            </option>
                          ))}
                        </select>
                        <span className="text-[12px] text-[#444444]">
                          {d.paymentTerms}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={d.status}
                        onChange={(e) => handleStatusUpdate(d, e.target.value)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${d.status === 'active'
                          ? 'bg-[#E6F4EA] text-[#005829]'
                          : d.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-700'
                          }`}
                      >
                        <option value="active">active</option>
                        <option value="pending">pending</option>
                        <option value="suspended">suspended</option>
                      </select>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {confirmDeleteId === d.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={async () => {
                              await store.deleteAdminDealer(d.id);
                              setConfirmDeleteId(null);
                              onNotify(`Deleted dealer "${d.dealershipName}".`);
                              loadDealers();
                            }}
                            className="cursor-pointer rounded bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer rounded border border-[#DADADA] px-2 py-1 text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(d.id)}
                          className="cursor-pointer rounded border border-[#E2E6E3] p-1.5 text-[#69727D] hover:border-red-300 hover:text-[#DC2626]"
                          title="Delete dealer account"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
        </div>
      )}
    </div>
  );
}
