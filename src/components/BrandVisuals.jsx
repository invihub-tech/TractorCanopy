import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';

export function BrandLogo({ className = 'w-[280px] h-auto' }) {
  const { companyInfo } = useStore();
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="font-poppins-serif text-[22px] font-bold text-[#29512F]">
        TRACTOR CANOPZ
      </span>
    );
  }

  return (
    <img
      src={companyInfo.logoSrc}
      alt="Tractor Canopz - Sun Or Rain, We've Got You Covered"
      width={1024}
      height={421}
      className={`block h-auto object-contain ${className}`}
      onError={() => setFailed(true)}
    />
  );
}

export function EbayBadgeLogo() {
  const { companyInfo } = useStore();
  return (
    <img
      src={companyInfo.ebayBadgeSrc}
      alt="eBay Store"
      width={1024}
      height={447}
      className="block h-auto w-full object-contain"
    />
  );
}

export function AmazonBadgeLogo() {
  const { companyInfo } = useStore();
  return (
    <img
      src={companyInfo.amazonBadgeSrc}
      alt="Amazon Store"
      width={1024}
      height={452}
      className="block h-auto w-full object-contain"
    />
  );
}

export function ProductVisual({ product, src, fit = 'contain', className = 'h-full w-full' }) {
  const imageSrc = src || product?.image;
  const altText = product?.alt || product?.name || 'Tractorcanopz product';
  const fitClass = fit === 'cover' ? 'object-cover' : 'object-contain';

  return (
    <img
      src={imageSrc}
      alt={altText}
      loading="lazy"
      className={`block ${fitClass} ${className}`}
    />
  );
}

const BRAND_LOGO_SPECS = {
  kubota: {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 36 28" className={compact ? 'h-5 w-6 shrink-0' : 'h-6 w-8 shrink-0'} aria-hidden="true">
          <rect x="1" y="2" width="34" height="24" rx="4" fill="#F58220" />
          <path d="M9 7v14M9 14l8-7M9 14l8 7" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M21 7h6a4 4 0 0 1 0 8h-6V7Z" fill="#FFFFFF" opacity="0.92" />
        </svg>
        <span className={`font-black tracking-tight text-[#1A1A1A] ${compact ? 'text-[13px]' : 'text-[15px]'}`}>
          KUBOTA
        </span>
      </div>
    ),
  },
  'john deere': {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 36 28" className={compact ? 'h-5 w-6 shrink-0' : 'h-6 w-8 shrink-0'} aria-hidden="true">
          <rect x="1" y="2" width="34" height="24" rx="5" fill="#367C2B" stroke="#FFDE00" strokeWidth="2.2" />
          <path d="M9 19c3-1 5-4 7-7 2-2 5-3 7-2l2-3M16 14l4 5M12 17l-2 4" stroke="#FFDE00" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="24" cy="9" r="1.5" fill="#FFDE00" />
        </svg>
        <span className={`font-extrabold tracking-tight text-[#367C2B] ${compact ? 'text-[12.5px]' : 'text-[14px]'}`}>
          JOHN DEERE
        </span>
      </div>
    ),
  },
  mahindra: {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 36 28" className={compact ? 'h-5 w-6 shrink-0' : 'h-6 w-8 shrink-0'} aria-hidden="true">
          <path d="M3 22V6l15 9 15-9v16l-6-4v-4l-9 5.5L9 14v4l-6 4Z" fill="#C8102E" />
        </svg>
        <span className={`font-extrabold uppercase tracking-wide text-[#1A1A1A] ${compact ? 'text-[12px]' : 'text-[13.5px]'}`}>
          Mahindra
        </span>
      </div>
    ),
  },
  kioti: {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 34 28" className={compact ? 'h-5 w-6 shrink-0' : 'h-6 w-7 shrink-0'} aria-hidden="true">
          <polygon points="17,2 32,9 28,25 6,25 2,9" fill="#1A1A1A" />
          <polygon points="17,5 28,10 25,22 9,22 6,10" fill="#F58220" />
          <path d="M12 9v10M12 14l9-5M15 14l6 5" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </svg>
        <span className={`font-black tracking-wider text-[#1A1A1A] ${compact ? 'text-[13px]' : 'text-[15px]'}`}>
          KIOTI
        </span>
      </div>
    ),
  },
  'massey ferguson': {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 38 28" className={compact ? 'h-5 w-7 shrink-0' : 'h-6 w-8 shrink-0'} aria-hidden="true">
          <polygon points="11,5 18,17 4,17" fill="#C8102E" />
          <polygon points="27,5 34,17 20,17" fill="#C8102E" />
          <polygon points="19,11 26,24 12,24" fill="#A00C24" />
        </svg>
        <span className={`font-bold leading-tight tracking-tight text-[#1A1A1A] ${compact ? 'text-[11px]' : 'text-[12px]'}`}>
          MASSEY
          <span className="block text-[9.5px] font-semibold text-[#C8102E]">FERGUSON</span>
        </span>
      </div>
    ),
  },
  tym: {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 34 28" className={compact ? 'h-5 w-6 shrink-0' : 'h-6 w-7 shrink-0'} aria-hidden="true">
          <rect x="2" y="3" width="30" height="22" rx="3" fill="#C8102E" />
          <path d="M7 9h10M12 9v10M21 9l4 6 4-6M25 15v4" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
        <span className={`font-black italic tracking-wider text-[#C8102E] ${compact ? 'text-[14px]' : 'text-[16px]'}`}>
          TYM
        </span>
      </div>
    ),
  },
  yanmar: {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 34 28" className={compact ? 'h-5 w-6 shrink-0' : 'h-6 w-7 shrink-0'} aria-hidden="true">
          <circle cx="17" cy="14" r="12" fill="#C8102E" />
          <path d="M9 9l8 6 8-6M17 15v7M10 14h14" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" fill="none" />
        </svg>
        <span className={`font-black tracking-wide text-[#C8102E] ${compact ? 'text-[12.5px]' : 'text-[14.5px]'}`}>
          YANMAR
        </span>
      </div>
    ),
  },
  'case ih': {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 36 28" className={compact ? 'h-5 w-6 shrink-0' : 'h-6 w-8 shrink-0'} aria-hidden="true">
          <polygon points="3,4 28,4 33,24 8,24" fill="#C8102E" />
          <path d="M12 9v10M18 9v10M18 14h7M25 9v10" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </svg>
        <span className={`font-black tracking-tight ${compact ? 'text-[13px]' : 'text-[15px]'}`}>
          <span className="text-[#1A1A1A]">CASE</span>{' '}
          <span className="text-[#C8102E]">IH</span>
        </span>
      </div>
    ),
  },
  'new holland': {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 34 28" className={compact ? 'h-5 w-6 shrink-0' : 'h-6 w-7 shrink-0'} aria-hidden="true">
          <path d="M17 2L31 8v8c0 5.5-5.8 9.5-14 11-8.2-1.5-14-5.5-14-11V8l14-6Z" fill="#003A8F" />
          <path d="M17 6l5 6-5 10-5-10 5-6Z" fill="#F5B700" />
        </svg>
        <span className={`font-extrabold leading-tight tracking-tight text-[#003A8F] ${compact ? 'text-[11px]' : 'text-[12.5px]'}`}>
          NEW
          <span className="block text-[10px] font-bold text-[#1A1A1A]">HOLLAND</span>
        </span>
      </div>
    ),
  },
  'ls tractor': {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <svg viewBox="0 0 36 28" className={compact ? 'h-5 w-6 shrink-0' : 'h-6 w-8 shrink-0'} aria-hidden="true">
          <path d="M4 18c4-9 17-13 28-8-8 1-16 5-20 12 8-4 16-4 21-1-8 3-20 4-29-3Z" fill="#004B87" />
        </svg>
        <span className={`font-extrabold leading-tight tracking-tight text-[#004B87] ${compact ? 'text-[12px]' : 'text-[13.5px]'}`}>
          LS <span className="font-semibold text-[#1A1A1A]">TRACTOR</span>
        </span>
      </div>
    ),
  },
  stihl: {
    render: ({ compact }) => (
      <div className="flex items-center gap-2">
        <div
          className={`flex items-center justify-center rounded-[4px] border-2 border-[#1A1A1A] bg-[#F37021] font-black tracking-wider text-white shadow-2xs ${
            compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-[13px]'
          }`}
        >
          STIHL
        </div>
      </div>
    ),
  },
};

export function OemBrandLogo({
  brand,
  logoUrl = '',
  accentHex = '#29512F',
  compact = false,
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (logoUrl && !imgFailed) {
    return (
      <img
        src={logoUrl}
        alt={`${brand} logo`}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`block object-contain ${compact ? 'h-6 max-w-[110px]' : 'h-7 max-w-[135px]'} ${className}`}
      />
    );
  }

  const key = String(brand || '').trim().toLowerCase();
  const spec = BRAND_LOGO_SPECS[key];

  if (spec) {
    return <div className={`inline-flex items-center ${className}`}>{spec.render({ compact })}</div>;
  }

  const initials = String(brand || 'TC')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <span
        className={`flex items-center justify-center rounded font-black text-white ${
          compact ? 'h-5 w-6 text-[10px]' : 'h-6 w-7 text-[11px]'
        }`}
        style={{ backgroundColor: accentHex || '#29512F' }}
      >
        {initials}
      </span>
      <span className={`font-bold text-[#122014] ${compact ? 'text-[12.5px]' : 'text-[14px]'}`}>
        {brand}
      </span>
    </div>
  );
}
