import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Minus,
  Plus,
  ShieldCheck,
  Phone,
  AlertTriangle,
  FileDown,
} from 'lucide-react';
import {
  SERIES_COPY_BY_NAME,
  TOP_SELLER_MODELS,
  extractHpBadge,
  slugify,
} from '../data/fitmentDatabase';
import { useStore } from '../context/StoreContext';
import FitmentSelector, { FitmentVerificationForm } from './FitmentSelector';
import { openPrintableRopsWorksheet } from '../utils/printGuides';

function ArchitectureHero({ title, subtitle, breadcrumbs, accentHex = '#29512F', onNavigate }) {
  return (
    <section
      className="relative overflow-hidden py-10 text-white"
      style={{ backgroundColor: '#29512F' }}
    >
      <div
        className="absolute inset-x-0 bottom-0 h-1.5"
        style={{ backgroundColor: accentHex }}
      />
      <div className="tc-container">
        <nav className="mb-2 flex flex-wrap items-center gap-1.5 text-[13px] text-white/80">
          {breadcrumbs.map((bc, idx) => (
            <React.Fragment key={bc.label}>
              {idx > 0 && <span>&gt;</span>}
              {bc.onClick ? (
                <button
                  type="button"
                  onClick={bc.onClick}
                  className="cursor-pointer hover:text-white hover:underline"
                >
                  {bc.label}
                </button>
              ) : (
                <span className="font-medium text-white">{bc.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
        <h1 className="font-poppins-serif text-[28px] font-semibold leading-tight sm:text-[34px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 max-w-[760px] text-[15px] leading-relaxed text-white/90">
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
}

export function FitmentPage({ onAddToCart, onNavigate }) {
  const { brands, brandOrder, fitmentRows, getSeriesForBrand } = useStore();
  return (
    <main className="bg-white pb-16">
      <ArchitectureHero
        title="Find Your Tractor Canopy"
        subtitle="Select your tractor brand, model year, and model in 30 seconds to match the exact aluminum canopy top, ROPS mounting bracket, and finish."
        breadcrumbs={[
          { label: 'Home', onClick: () => onNavigate('home') },
          { label: 'Find My Canopy' },
        ]}
        onNavigate={onNavigate}
      />

      <div className="tc-container space-y-12 pt-8">
        <FitmentSelector onAddToCart={onAddToCart} onNavigate={onNavigate} />

        <div className="flex flex-col justify-between gap-4 rounded-lg border border-[#D8E5DA] bg-[#F4F8F4] p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-[16px] font-bold text-[#122014]">
              Prefer Measuring With a Tape First?
            </h2>
            <p className="text-[13px] text-[#444444]">
              Print our 1-page ROPS Fitment Measurement Worksheet to record Width × Depth × Profile in the barn.
            </p>
          </div>
          <button
            type="button"
            onClick={openPrintableRopsWorksheet}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-[4px] border border-[#29512F] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#29512F] hover:bg-[#29512F] hover:text-white"
          >
            <FileDown className="h-4 w-4" />
            <span>Print ROPS Measurement Worksheet</span>
          </button>
        </div>

        {/* Browse by Brand Hub */}
        <section>
          <h2 className="font-poppins-serif mb-2 text-[24px] font-semibold text-[#29512F]">
            Browse Fitment by Brand
          </h2>
          <p className="mb-5 text-[14px] text-[#444444]">
            Jump directly to a manufacturer hub to explore series compatibility tables and dedicated model guides.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {brandOrder.map((brandName) => {
              const cfg = brands[brandName];
              if (!cfg) return null;
              const seriesList = getSeriesForBrand(brandName);
              const modelCount = fitmentRows.filter((r) => r.brand === brandName).length;
              return (
                <button
                  key={brandName}
                  type="button"
                  onClick={() => onNavigate('brand', { brand: brandName })}
                  className="group flex cursor-pointer flex-col justify-between rounded-[6px] border border-[#DADADA] bg-white p-5 text-left transition-all hover:border-[#29512F] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="inline-block h-3 w-3 rounded-full"
                        style={{ backgroundColor: cfg.accentHex }}
                      />
                      <span className="text-[12px] font-medium text-[#69727D]">
                        {seriesList.length} series · {modelCount} models
                      </span>
                    </div>
                    <h3 className="font-poppins-serif mt-2 text-[20px] font-semibold text-[#122014] group-hover:text-[#29512F]">
                      {brandName} Canopies
                    </h3>
                    <p className="mt-1 text-[13px] text-[#444444]">{cfg.tagline}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-[#005829]">
                    Explore {brandName} Series <ChevronRight className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Direct Pre-Purchase Fitment Form */}
        <section id="fitment-check">
          <FitmentVerificationForm />
        </section>
      </div>
    </main>
  );
}

export function SeriesPage({ brand, series, onAddToCart, onNavigate }) {
  const {
    brands,
    fitmentRows,
    seriesPages,
    getSeriesForBrand,
    fetchSeriesDetail,
    fetchFitmentQuery,
  } = useStore();
  const brandName = brands[brand] ? brand : 'Kubota';
  const cfg = brands[brandName];
  const [liveSeriesData, setLiveSeriesData] = useState(null);
  const [liveFitmentRows, setLiveFitmentRows] = useState(null);

  useEffect(() => {
    let active = true;
    const slug = slugify(`${brandName}-${series}`);
    fetchSeriesDetail(slug).then((data) => {
      if (active && data) setLiveSeriesData(data);
    });
    fetchFitmentQuery({ brand: brandName, series }).then((data) => {
      if (active && data?.rows) setLiveFitmentRows(data.rows);
    });
    return () => {
      active = false;
    };
  }, [brandName, series, fetchSeriesDetail, fetchFitmentQuery]);

  const seriesRows = useMemo(
    () =>
      liveFitmentRows && liveFitmentRows.length > 0
        ? liveFitmentRows
        : fitmentRows.filter((r) => r.brand === brandName && r.series === series),
    [liveFitmentRows, fitmentRows, brandName, series]
  );
  const dbSeriesPage = useMemo(
    () =>
      liveSeriesData ||
      seriesPages.find((sp) => sp.brand === brandName && sp.series === series),
    [liveSeriesData, seriesPages, brandName, series]
  );
  const allBrandSeries = useMemo(() => getSeriesForBrand(brandName), [brandName, getSeriesForBrand]);
  const currentProduction = seriesRows.filter((r) => r.year_end === 'present');
  const olderModels = seriesRows.filter((r) => r.year_end !== 'present');
  const otherSeries = allBrandSeries.filter((s) => s.series !== series).slice(0, 6);

  const [openFaq, setOpenFaq] = useState(0);

  const seriesFaqs = useMemo(
    () => [
      {
        q: `Which canopy fits my ${brandName} ${series}?`,
        a: `Use the selector above to pick your exact model and year. ${
          seriesRows[0]?.canopy_product
            ? `Most ${series} models use our ${seriesRows[0].canopy_product} (${seriesRows[0].top_color_default}).`
            : 'Our selector automatically pairs the right top size and bracket profile.'
        }`,
      },
      {
        q: `Will it fit older ${series} models?`,
        a: 'Often yes, though OEMs occasionally updated ROPS tube profiles across generations. Select your production year above or send us a photo of your ROPS and serial number for free 1-business-day verification.',
      },
      {
        q: 'Do I need to drill or weld anything on my tractor?',
        a: 'No. Our canopies bolt onto your factory ROPS using heavy-duty steel mounting brackets and hardware. Installation is completely reversible with no permanent modifications.',
      },
      {
        q: 'How long does installation take?',
        a: 'Most owners complete installation in 20–30 minutes with basic hand tools. Printed instructions ship in the box, and video walkthroughs are available on our Installation page.',
      },
      {
        q: 'Can I return it if it doesn’t fit?',
        a: 'Because canopies are matched to specific tractor ROPS profiles, we offer free pre-purchase fitment confirmation before shipping. Contact us at (470) 839-5919 or use the form below to verify before paying.',
      },
    ],
    [brandName, series, seriesRows]
  );

  const whyCopy =
    dbSeriesPage?.whyCopy ||
    SERIES_COPY_BY_NAME[series] ||
    `The ${brandName} ${series} spends long hours in the sun and rain. While the factory ROPS provides rollover protection, it leaves the operator exposed to UV, heat, and falling debris. Our 2.5mm aluminum canopy bolts directly onto your factory ROPS with zero drilling in a color-matched ${cfg.defaultColor} finish.`;

  return (
    <main className="bg-white pb-16">
      {/* Section 1: Hero with embedded selector (pre-filtered to brand + series) */}
      <ArchitectureHero
        title={`Aluminum Canopies for the ${brandName} ${series}`}
        subtitle={`Find the exact canopy that fits your ${brandName} ${series} in 30 seconds — pick your year and model below.`}
        accentHex={cfg.accentHex}
        breadcrumbs={[
          { label: 'Home', onClick: () => onNavigate('home') },
          { label: brandName, onClick: () => onNavigate('brand', { brand: brandName }) },
          { label: series },
        ]}
        onNavigate={onNavigate}
      />

      <div className="tc-container space-y-12 pt-8">
        <FitmentSelector
          initialBrand={brandName}
          initialSeries={series}
          onAddToCart={onAddToCart}
          onNavigate={onNavigate}
        />

        {/* Section 2: Why this series needs a canopy */}
        <section>
          <h2 className="font-poppins-serif text-[24px] font-semibold text-[#29512F]">
            Why the {brandName} {series} Needs an Aluminum Canopy
          </h2>
          <p className="mt-3 text-[15px] leading-[1.7] text-[#122014]">{whyCopy}</p>
        </section>

        {/* Section 3: Compatibility quick-reference */}
        <section>
          <h2 className="font-poppins-serif mb-3 text-[24px] font-semibold text-[#29512F]">
            {brandName} {series} Compatibility Quick-Reference
          </h2>
          <p className="mb-4 text-[14px] text-[#444444]">
            Click any model below to open the dedicated model guide or verify your exact year above.
          </p>

          {currentProduction.length > 0 && (
            <div className="mb-6 overflow-x-auto rounded border border-[#DADADA]">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead className="bg-[#F4F4F4] text-[#122014]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Model</th>
                    <th className="px-4 py-3 font-semibold">Years</th>
                    <th className="px-4 py-3 font-semibold">ROPS Profile</th>
                    <th className="px-4 py-3 font-semibold">Bracket / Kit</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAEA]">
                  {currentProduction.map((r) => {
                    const isTopSeller = TOP_SELLER_MODELS.some(
                      (m) => m.brand === r.brand && m.model === r.model
                    );
                    const hp = extractHpBadge(r.notes);
                    return (
                      <tr key={r.id} className="hover:bg-[#FAFAFA]">
                        <td className="px-4 py-3 font-semibold text-[#122014]">
                          {isTopSeller ? (
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate('model', { brand: r.brand, model: r.model })
                              }
                              className="cursor-pointer text-[#29512F] underline hover:text-[#005829]"
                            >
                              {r.model}
                            </button>
                          ) : (
                            r.model
                          )}
                          {hp && <span className="ml-1.5 text-[12px] font-normal text-[#69727D]">({hp})</span>}
                        </td>
                        <td className="px-4 py-3 text-[#444444]">
                          {r.year_start}–{r.year_end}
                        </td>
                        <td className="px-4 py-3 text-[#444444]">{r.rops_profile}</td>
                        <td className="px-4 py-3 text-[#444444]">{r.bracket_profile}</td>
                        <td className="px-4 py-3">
                          {r.fitment_verified === 'Yes' ? (
                            <span className="inline-flex items-center gap-1 rounded bg-[#E6F4EA] px-2 py-0.5 text-[12px] font-semibold text-[#005829]">
                              <Check className="h-3 w-3" /> Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded bg-[#FEF3C7] px-2 py-0.5 text-[12px] font-semibold text-[#92400E]">
                              Verify via Serial
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {olderModels.length > 0 && (
            <div className="mb-6 rounded border border-[#DADADA] bg-[#F8F9FA] p-4">
              <h3 className="text-[15px] font-semibold text-[#122014]">
                Older {series} Models Still in the Field
              </h3>
              <p className="mt-1 text-[14px] text-[#444444]">
                {olderModels.map((r) => `${r.model} (${r.year_start}–${r.year_end})`).join(', ')}.{' '}
                <a href="#fitment-check" className="font-semibold text-[#29512F] underline">
                  Send us your year and ROPS photo
                </a>{' '}
                and we&apos;ll verify within 1 business day.
              </p>
            </div>
          )}

          {otherSeries.length > 0 && (
            <div className="rounded border border-amber-200 bg-amber-50/70 p-4 text-[14px] text-[#444444]">
              <strong className="text-[#122014]">Does NOT fit other chassis:</strong> Looking for a different {brandName} lineup? See{' '}
              {otherSeries.map((s, idx) => (
                <React.Fragment key={s.series}>
                  {idx > 0 && ', '}
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate('series', { brand: brandName, series: s.series })
                    }
                    className="cursor-pointer font-semibold text-[#29512F] underline hover:text-[#005829]"
                  >
                    {s.series}
                  </button>
                </React.Fragment>
              ))}
              .
            </div>
          )}
        </section>

        {/* Section 4: What you get with our canopy */}
        <section className="rounded-[6px] bg-[#F0F0F0] p-6 sm:p-8">
          <h2 className="font-poppins-serif mb-5 text-[24px] font-semibold text-[#29512F]">
            What You Get With Our Canopy
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {[
              {
                title: 'Premium-gauge aluminum, not stamped steel',
                desc: 'Laser-cut 2.5mm aluminum sheet, precision press-braked and TIG welded. Lighter than steel, won’t rust, built to outlast the tractor.',
              },
              {
                title: `Color-matched ${cfg.defaultColor} finish`,
                desc: 'Chemical wash, phosphate treatment, prime, top coat, and cure lock in OEM-matched color that resists chalking and UV fade.',
              },
              {
                title: 'Bolt-on install in 30 minutes',
                desc: '9-gauge steel brackets clamp to your factory ROPS with no drilling or welding — completely removable at resale.',
              },
              {
                title: 'Made in the USA (Duluth, GA)',
                desc: 'Backed by real humans on the phone at (470) 839-5919 and free pre-purchase fitment confirmation.',
              },
            ].map((item) => (
              <div key={item.title} className="rounded bg-white p-4 shadow-2xs">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#122014]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#005829]" />
                  {item.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#444444]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 5: Series FAQ */}
        <section>
          <h2 className="font-poppins-serif mb-4 text-[24px] font-semibold text-[#29512F]">
            {brandName} {series} Frequently Asked Questions
          </h2>
          <div className="space-y-2.5">
            {seriesFaqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="border border-[#D5D8DC] bg-[#DDDDDD]">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex min-h-[44px] w-full cursor-pointer items-center justify-between px-5 py-3.5 text-left text-[15px] font-semibold text-[#122014]"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <Minus className="h-4 w-4 shrink-0" /> : <Plus className="h-4 w-4 shrink-0" />}
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#D5D8DC] bg-white px-5 py-4 text-[14px] leading-relaxed text-[#444444]">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 6: Related series + accessories + Pre-purchase fitment check */}
        <section id="fitment-check" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#DADADA] pt-8">
            <div>
              <h2 className="font-poppins-serif text-[22px] font-semibold text-[#29512F]">
                Related Series &amp; Accessories
              </h2>
              <p className="mt-1 text-[14px] text-[#444444]">
                Explore other {brandName} series or browse Quick-Release Clamps &amp; Guards.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('brand', { brand: brandName })}
                className="min-h-[44px] cursor-pointer rounded border border-[#29512F] px-4 py-2 text-[13px] font-semibold text-[#29512F] hover:bg-[#29512F] hover:text-white"
              >
                All {brandName} Series
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate('shop', { brand: 'All', category: 'Quick Release Clamps' })
                }
                className="min-h-[44px] cursor-pointer rounded bg-[#4D592E] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#29512F]"
              >
                Quick Release Clamps
              </button>
            </div>
          </div>

          <FitmentVerificationForm initialBrand={brandName} initialModel={series} />
        </section>
      </div>
    </main>
  );
}

export function ModelPage({ brand, model, onAddToCart, onNavigate }) {
  const { brands, fitmentRows, modelPages, resolveKitForRow, fetchModelDetail } = useStore();
  const row = useMemo(
    () =>
      fitmentRows.find(
        (r) =>
          (!brand || r.brand === brand) &&
          r.model.toLowerCase() === String(model || '').toLowerCase()
      ) || fitmentRows.find((r) => r.model === 'L3901'),
    [fitmentRows, brand, model]
  );
  const [liveModelData, setLiveModelData] = useState(null);

  useEffect(() => {
    let active = true;
    if (row) {
      fetchModelDetail(slugify(`${row.brand}-${row.model}`)).then((data) => {
        if (active && data) setLiveModelData(data);
      });
    }
    return () => {
      active = false;
    };
  }, [row, fetchModelDetail]);

  const dbModelPage = useMemo(
    () =>
      liveModelData ||
      modelPages.find(
        (mp) => mp.brand === row.brand && mp.model.toLowerCase() === row.model.toLowerCase()
      ),
    [liveModelData, modelPages, row]
  );

  const cfg = brands[row.brand] || brands.Kubota;
  const kit = resolveKitForRow(row);
  const hp = dbModelPage?.hp || extractHpBadge(row.notes);
  const siblingModels = useMemo(
    () => fitmentRows.filter((r) => r.brand === row.brand && r.series === row.series),
    [fitmentRows, row]
  );

  const [openFaq, setOpenFaq] = useState(0);

  const modelFaqs =
    dbModelPage?.faqs && dbModelPage.faqs.length > 0
      ? dbModelPage.faqs
      : [
          {
            q: `Will this canopy fit my ${row.brand} ${row.model}?`,
            a: `This canopy is matched for the ${row.brand} ${row.model} (${row.rops_profile} ROPS profile, ${row.bracket_profile} bracket). Before ordering, confirm your ROPS profile matches — or send us a photo for free pre-purchase fitment confirmation.`,
          },
          {
            q: 'Do I need to drill or weld anything on my tractor?',
            a: 'No. The canopy mounts to your existing ROPS using bolt-on steel clamps and hardware — no drilling, no welding, no permanent modifications.',
          },
          {
            q: 'How long does installation take?',
            a: 'Most owners install it in 20–30 minutes using a single wrench. A printed guide ships in the box and installation videos are available on our Installation page.',
          },
          {
            q: 'Can I return it if it doesn’t fit my tractor?',
            a: 'Because canopies are model-fitted, we cannot accept fitment-based returns once shipped. We offer free pre-purchase fitment confirmation — send your model, year, and a photo of your ROPS and we will verify within 1 business day.',
          },
        ];

  return (
    <main className="bg-white pb-16">
      <ArchitectureHero
        title={`Premium Aluminum Canopy for ${row.brand} ${row.model}`}
        subtitle={
          dbModelPage?.heroCopy ||
          `Engineered for the ${row.brand} ${row.model}${hp ? ` (${hp})` : ''} and ${row.series} — built from 2.5mm aluminum in a ${row.top_color_default} finish and bolted on in under 30 minutes.`
        }
        accentHex={cfg.accentHex}
        breadcrumbs={[
          { label: 'Home', onClick: () => onNavigate('home') },
          { label: row.brand, onClick: () => onNavigate('brand', { brand: row.brand }) },
          {
            label: row.series,
            onClick: () =>
              onNavigate('series', { brand: row.brand, series: row.series }),
          },
          { label: row.model },
        ]}
        onNavigate={onNavigate}
      />

      <div className="tc-container space-y-12 pt-8">
        {/* Above-the-fold Trust Strip */}
        <div className="grid grid-cols-2 gap-3 rounded-[6px] border border-[#DADADA] bg-[#F8FAF8] p-4 text-[13px] font-medium text-[#122014] lg:grid-cols-5">
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[#005829]" />
            <span>Fits {row.model} ({row.rops_profile})</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[#005829]" />
            <span>{row.top_color_default} finish</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[#005829]" />
            <span>Bolt-on, no drilling</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[#005829]" />
            <span>Ships in {kit?.leadTimeDays || 3} business days</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[#005829]" />
            <span>Free fitment check</span>
          </div>
        </div>

        {/* Path C: Pre-filled Selector */}
        <FitmentSelector
          initialBrand={row.brand}
          initialSeries={row.series}
          initialModel={row.model}
          onAddToCart={onAddToCart}
          onNavigate={onNavigate}
        />

        {/* Fitment Compatibility Table */}
        <section>
          <h2 className="font-poppins-serif mb-3 text-[24px] font-semibold text-[#29512F]">
            Will This Canopy Fit My Tractor?
          </h2>
          <div className="overflow-x-auto rounded border border-[#DADADA]">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead className="bg-[#F4F4F4] text-[#122014]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Model</th>
                  <th className="px-4 py-3 font-semibold">Years</th>
                  <th className="px-4 py-3 font-semibold">ROPS Profile</th>
                  <th className="px-4 py-3 font-semibold">Fits?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA]">
                {siblingModels.slice(0, 8).map((s) => (
                  <tr
                    key={s.id}
                    className={s.model === row.model ? 'bg-[#F4F8F5]' : 'hover:bg-[#FAFAFA]'}
                  >
                    <td className="px-4 py-3 font-semibold text-[#122014]">
                      {s.brand} {s.model}
                    </td>
                    <td className="px-4 py-3 text-[#444444]">
                      {s.year_start}–{s.year_end}
                    </td>
                    <td className="px-4 py-3 text-[#444444]">{s.rops_profile}</td>
                    <td className="px-4 py-3 font-semibold text-[#005829]">
                      {s.fitment_verified === 'Yes' ? '✓ Confirmed Yes' : 'Verify via Serial'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded border border-amber-200 bg-amber-50 p-4 text-[13px] text-[#444444]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
            <div>
              <strong>Before you order:</strong> Confirm your ROPS matches{' '}
              <strong>{row.rops_profile}</strong> and keep folding ROPS locked upright. If unsure,{' '}
              <a href="#fitment-check" className="font-semibold text-[#29512F] underline">
                request a free fitment check
              </a>{' '}
              before ordering.
            </div>
          </div>
        </section>

        {/* Specs & What's in the Box */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded border border-[#DADADA] bg-[#FAFAFA] p-6">
            <h2 className="font-poppins-serif mb-4 text-[22px] font-semibold text-[#29512F]">
              Specifications
            </h2>
            <table className="w-full border-collapse text-left text-[14px]">
              <tbody className="divide-y divide-[#E5E7EB]">
                {(dbModelPage?.specs && dbModelPage.specs.length > 0
                  ? dbModelPage.specs
                  : [
                      { label: 'Material', value: '2.5mm thick laser-cut aluminum sheet' },
                      { label: 'Dimensions', value: kit?.dimensions || '60 × 45 × 3 in' },
                      { label: 'Weight', value: kit?.weight || '60 lbs' },
                      { label: 'Finish', value: `${row.top_color_default} finish` },
                      { label: 'Mounting', value: `${row.bracket_profile} (9-gauge steel)` },
                      { label: 'Install Time', value: '~20–30 minutes (bolt-on, no drilling)' },
                    ]
                ).map((spec) => (
                  <tr key={spec.label}>
                    <th className="py-2.5 font-semibold text-[#122014]">{spec.label}</th>
                    <td className="py-2.5 text-[#444444]">{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded border border-[#DADADA] bg-[#FAFAFA] p-6">
            <h2 className="font-poppins-serif mb-4 text-[22px] font-semibold text-[#29512F]">
              What&apos;s in the Box &amp; Guarantee
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-[14px] text-[#122014]">
              {(dbModelPage?.boxItems && dbModelPage.boxItems.length > 0
                ? dbModelPage.boxItems
                : [
                    `1 × ${kit?.topLabel}`,
                    `1 × ${kit?.bracketLabel}`,
                    '1 × Mounting hardware kit (bolts, washers, lock nuts)',
                    '1 × Printed installation guide',
                  ]
              ).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="mt-5 rounded border border-[#29512F]/25 bg-white p-4 text-[13px] text-[#444444]">
              <strong className="text-[#29512F]">Our No-Fitment-Mistake Guarantee:</strong> Send us your model, year, and ROPS photo before paying and our Georgia team will confirm compatibility within 1 business day. Call{' '}
              <a href="tel:470%20839-5919" className="inline-flex items-center gap-1 font-semibold text-[#29512F] underline">
                <Phone className="h-3 w-3" /> (470) 839-5919
              </a>
              .
            </div>
          </div>
        </section>

        {/* Model FAQs */}
        <section>
          <h2 className="font-poppins-serif mb-4 text-[24px] font-semibold text-[#29512F]">
            {row.brand} {row.model} Canopy FAQs
          </h2>
          <div className="space-y-2.5">
            {modelFaqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="border border-[#D5D8DC] bg-[#DDDDDD]">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex min-h-[44px] w-full cursor-pointer items-center justify-between px-5 py-3.5 text-left text-[15px] font-semibold text-[#122014]"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? <Minus className="h-4 w-4 shrink-0" /> : <Plus className="h-4 w-4 shrink-0" />}
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#D5D8DC] bg-white px-5 py-4 text-[14px] leading-relaxed text-[#444444]">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Pre-purchase fitment check form */}
        <section id="fitment-check">
          <FitmentVerificationForm initialBrand={row.brand} initialModel={row.model} />
        </section>
      </div>
    </main>
  );
}
