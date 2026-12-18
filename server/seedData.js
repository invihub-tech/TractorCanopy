import {
  ABOUT_PARAGRAPHS,
  COMPANY_INFO,
  DEALER_LOCATIONS,
  FAQ_GROUPS,
  HERO_SLIDES,
  INSTALLATION_GUIDES,
  PRODUCTS,
  TERMS_SECTIONS,
  TESTIMONIALS,
} from '../src/data/catalog.js';
import {
  BRAND_CONFIG,
  BRAND_ORDER,
  COMPONENTS_CATALOG,
  FITMENT_ROWS,
  KIT_METADATA,
  SERIES_COPY_BY_NAME,
  TOP_SELLER_MODELS,
  slugify,
} from '../src/data/fitmentDatabase.js';

// Categories + tag taxonomy mapped directly from Terminology & Navigation Mapping (Section 2 & 4)
export const SEED_CATEGORIES = [
  { id: 'cat-canopies', name: 'Canopies', slug: 'canopies', group: 'Canopies', tagPattern: 'canopy-type:all', showInNav: true },
  { id: 'cat-grille-guards', name: 'Grille Guards', slug: 'grille-guards', group: 'Accessories', tagPattern: 'accessory-type:grille-guard', showInNav: true },
  { id: 'cat-windshields', name: 'Windshields', slug: 'windshields', group: 'Accessories', tagPattern: 'accessory-type:windshield', showInNav: true },
  { id: 'cat-fire-hydrant', name: 'Fire Hydrant Holders', slug: 'fire-hydrant-holders', group: 'Accessories', tagPattern: 'accessory-type:hydrant-bracket', showInNav: true },
  { id: 'cat-chainsaw', name: 'Chain Saw Holders', slug: 'chain-saw-holders', group: 'Accessories', tagPattern: 'accessory-type:chainsaw-holder', showInNav: true },
  { id: 'cat-fans', name: 'Fans', slug: 'fans', group: 'Accessories', tagPattern: 'accessory-type:fan', showInNav: true },
  { id: 'cat-hydraulic-guards', name: 'Hydraulic Filter Guards', slug: 'hydraulic-filter-guards', group: 'Accessories', tagPattern: 'accessory-type:hydraulic-guard', showInNav: true },
  { id: 'cat-oil-guards', name: 'Oil Filter Guards', slug: 'oil-filter-guards', group: 'Accessories', tagPattern: 'accessory-type:oil-guard', showInNav: true },
  { id: 'cat-hardware', name: 'Hardware', slug: 'hardware', group: 'Accessories', tagPattern: 'accessory-type:hardware', showInNav: true },
  { id: 'cat-clamps', name: 'Quick Release Clamps', slug: 'quick-release-clamps', group: 'Accessories', tagPattern: 'accessory-type:quick-release-clamps', showInNav: true },
  { id: 'cat-striping', name: 'Striping Kits', slug: 'striping-kits', group: 'Accessories', tagPattern: 'accessory-type:striping-kit', showInNav: true },
  { id: 'cat-wheel-spacers', name: 'Wheel Spacers', slug: 'wheel-spacers', group: 'Accessories', tagPattern: 'accessory-type:wheel-spacer', showInNav: true },
];

// Generate rich tag taxonomy for each catalog product per Terminology & Navigation Mapping Section 2
export function buildProductTags(product) {
  const tags = [];
  if (product.brand) tags.push(`brand:${slugify(product.brand)}`);
  if (product.category === 'Canopies') {
    if (product.id.includes('rtv')) tags.push('canopy-type:rtv');
    else if (product.id.includes('stihl') || product.subCategory === 'Zero Turn Mowers') {
      tags.push('canopy-type:ztr');
    } else if (product.id.includes('top-mount')) {
      tags.push('canopy-type:top-mount', 'mount:top-mount');
    } else {
      tags.push('canopy-type:side-mount', 'mount:side-mount');
    }
  } else if (product.category) {
    tags.push(`accessory-type:${slugify(product.category)}`);
  }
  return tags;
}

// Generate Series Page records per Series_Page_Template_v2.md from FITMENT_ROWS
export function buildSeedSeriesPages() {
  const tier1Keys = new Set([
    'Kubota|Standard L Series',
    'Kubota|BX Series',
    'Kubota|B01 Series',
    'John Deere|1 Series',
    'John Deere|2 Series',
    'John Deere|3E Series',
    'Mahindra|1600 Series',
    'Mahindra|2600 Series',
    'Mahindra|eMax Series',
  ]);

  const seriesMap = new Map();
  FITMENT_ROWS.forEach((row) => {
    const key = `${row.brand}|${row.series}`;
    if (!seriesMap.has(key)) {
      seriesMap.set(key, {
        brand: row.brand,
        series: row.series,
        rows: [],
      });
    }
    seriesMap.get(key).rows.push(row);
  });

  const pages = [];
  for (const [key, entry] of seriesMap.entries()) {
    const { brand, series, rows } = entry;
    const cfg = BRAND_CONFIG[brand] || { defaultColor: 'Black' };
    const slug = slugify(`${brand}-${series}`);
    const modelNames = rows.slice(0, 6).map((r) => r.model).join(', ');
    const whyCopy =
      SERIES_COPY_BY_NAME[series] ||
      `The ${brand} ${series} spends long hours in the sun and rain. While factory ROPS protects against rollover, it leaves you exposed to UV, heat, and falling debris. Our 2.5mm aluminum canopy bolts onto your factory ROPS without drilling or welding and finishes in a 7-stage ${cfg.defaultColor} powder coat.`;

    const faqs = [
      {
        q: `Which canopy fits my ${brand} ${series}?`,
        a: `Use the selector above to pick your exact model and year. ${rows[0].canopy_product} (${rows[0].top_color_default}) pairs the right top size and ${rows[0].bracket_profile} bracket.`,
      },
      {
        q: `Will it fit older ${series} models?`,
        a: 'Often yes, though OEMs updated ROPS profiles across model generations. Select your year above or submit a ROPS photo and serial number for free 1-business-day verification.',
      },
      {
        q: 'Do I need to drill or weld anything on my tractor?',
        a: 'No. Our canopies clamp directly to your factory ROPS using 9-gauge steel mounting brackets and stainless hardware.',
      },
      {
        q: 'How long does installation take?',
        a: 'Most owners install it in 20–30 minutes using basic hand tools.',
      },
      {
        q: 'Can I return it if it doesn’t fit?',
        a: 'Because canopies are matched to specific ROPS profiles, we offer free pre-purchase fitment confirmation before shipping. Call (470) 839-5919 or use our verification form.',
      },
    ];

    pages.push({
      slug,
      brand,
      series,
      seoTitle: `${brand} ${series} Canopy — ${modelNames} | Tractorcanopz`,
      metaDescription: `Aluminum canopies for the ${brand} ${series} (${modelNames}). 7-stage ${cfg.defaultColor} OEM color match, bolt-on install, free fitment check.`,
      whyCopy,
      doesNotFit: `Other ${brand} chassis/series (verify ROPS profile before ordering).`,
      faqs,
      priorityTier: tier1Keys.has(key) ? 1 : 2,
    });
  }

  return pages;
}

// Generate Top-Seller Model Page records per Kubota_L3901_Canopy_Product_Page_Draft.md & Series_Page_Template_v2.md
export function buildSeedModelPages() {
  return TOP_SELLER_MODELS.map((m) => {
    const row =
      FITMENT_ROWS.find((r) => r.brand === m.brand && r.model === m.model) ||
      FITMENT_ROWS[0];
    const kit = KIT_METADATA[row.kit_sku] || {};
    const isL3901 = m.brand === 'Kubota' && m.model === 'L3901';

    return {
      slug: m.slug,
      brand: m.brand,
      model: m.model,
      hp: m.hp,
      ropsLabel: m.rops,
      seoTitle: `${m.brand} ${m.model} Canopy — Premium Aluminum Sunshade | Tractorcanopz`,
      metaDescription: `Aluminum canopy for the ${m.brand} ${m.model} (${m.hp}) with OEM ${row.top_color_default} powder coat. Bolt-on install in under 30 min. Free fitment check.`,
      heroCopy: isL3901
        ? 'Engineered for the Kubota L3901 and the rest of the Standard L Series — built from premium-gauge aluminum, finished in a 7-stage powder coat for the closest match to Kubota Orange, and shipped with the hardware you need to bolt it on yourself in under 30 minutes.'
        : `Engineered for the ${m.brand} ${m.model} (${m.hp}) — built from 2.5mm aluminum, finished in 7-stage ${row.top_color_default} powder coat, and bolted onto your ${m.rops} ROPS in under 30 minutes.`,
      specs: [
        { label: 'Material', value: '2.5mm thick laser-cut aluminum sheet' },
        { label: 'Dimensions', value: kit.dimensions || '60 × 45 × 3 in' },
        { label: 'Weight', value: kit.weight || '60 lbs' },
        { label: 'Color', value: `${row.top_color_default} (OEM color match)` },
        { label: 'Finish', value: '7-stage powder coat' },
        { label: 'Mounting', value: `${row.bracket_profile} (9-gauge steel)` },
        { label: 'Install Time', value: '~20–30 minutes (no drilling or welding)' },
      ],
      boxItems: [
        `1 × ${kit.topLabel || `${row.top_size} Aluminum Canopy Top (${row.top_color_default})`}`,
        `1 × ${kit.bracketLabel || `${row.bracket_profile} Bracket Kit`}`,
        '1 × Mounting hardware kit (bolts, washers, lock nuts)',
        '1 × Printed installation guide',
        '1 × Quick-reference fitment card',
      ],
      faqs: [
        {
          q: `Will this canopy fit my ${m.brand} ${m.model}?`,
          a: `Yes. This canopy is matched for the ${m.brand} ${m.model} (${m.rops}). Confirm your ROPS profile before ordering — if unsure, send us a photo for free fitment confirmation.`,
        },
        {
          q: 'Do I need to drill or weld anything on my tractor?',
          a: 'No. The canopy mounts to your existing ROPS using bolt-on clamps and steel hardware with zero permanent modifications.',
        },
        {
          q: 'How long does installation take?',
          a: 'Most owners install it in 20–30 minutes with a single wrench.',
        },
        {
          q: 'Can I return it if it doesn’t fit my tractor?',
          a: 'Because canopies are model-fitted, we offer free pre-purchase fitment confirmation before charging/shipping — send your model, year, and ROPS photo for 1-business-day verification.',
        },
      ],
    };
  });
}

export const STATIC_DEFAULTS = {
  COMPANY_INFO,
  HERO_SLIDES,
  ABOUT_PARAGRAPHS,
  DEALER_LOCATIONS,
  FAQ_GROUPS,
  INSTALLATION_GUIDES,
  TERMS_SECTIONS,
  TESTIMONIALS,
  BRAND_CONFIG,
  BRAND_ORDER,
  COMPONENTS_CATALOG,
  KIT_METADATA,
  FITMENT_ROWS,
  PRODUCTS,
};
