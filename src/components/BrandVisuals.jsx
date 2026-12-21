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
    src: '/assets/images/brands/kubota.svg',
    title: 'Kubota USA Official Brand Mark',
    compactClass: 'h-4 max-w-[110px]',
    regularClass: 'h-5 max-w-[132px]',
  },
  'john deere': {
    src: '/assets/images/brands/john-deere.svg',
    title: 'John Deere USA Official Brand Mark',
    compactClass: 'h-6 max-w-[96px]',
    regularClass: 'h-8 max-w-[120px]',
  },
  mahindra: {
    src: '/assets/images/brands/mahindra.svg',
    title: 'Mahindra USA Official Brand Mark',
    compactClass: 'h-3.5 max-w-[115px]',
    regularClass: 'h-4.5 max-w-[140px]',
  },
  kioti: {
    src: '/assets/images/brands/kioti.svg',
    title: 'KIOTI Tractor USA Official Brand Mark',
    compactClass: 'h-6 max-w-[92px]',
    regularClass: 'h-7 max-w-[115px]',
  },
  'massey ferguson': {
    src: '/assets/images/brands/massey-ferguson.png',
    title: 'Massey Ferguson USA Official Brand Mark',
    compactClass: 'h-6 max-w-[110px]',
    regularClass: 'h-7 max-w-[135px]',
  },
  tym: {
    src: '/assets/images/brands/tym.svg',
    title: 'TYM Tractors USA Official Brand Mark',
    compactClass: 'h-6 max-w-[80px]',
    regularClass: 'h-8 max-w-[100px]',
  },
  yanmar: {
    src: '/assets/images/brands/yanmar.svg',
    title: 'Yanmar America Official Flying-Y Brand Mark',
    compactClass: 'h-6 max-w-[92px]',
    regularClass: 'h-7 max-w-[112px]',
  },
  'case ih': {
    src: '/assets/images/brands/case-ih.svg',
    title: 'Case IH Agriculture USA Official Brand Mark',
    compactClass: 'h-5.5 max-w-[110px]',
    regularClass: 'h-7 max-w-[135px]',
  },
  'new holland': {
    src: '/assets/images/brands/new-holland.png',
    title: 'New Holland Agriculture USA Official Brand Mark',
    compactClass: 'h-6 max-w-[112px]',
    regularClass: 'h-7 max-w-[138px]',
  },
  'ls tractor': {
    src: '/assets/images/brands/ls-tractor.svg',
    title: 'LS Tractor USA Official Brand Mark',
    compactClass: 'h-4.5 max-w-[54px]',
    regularClass: 'h-5.5 max-w-[66px]',
    suffixWordmark: 'TRACTOR',
  },
  stihl: {
    src: '/assets/images/brands/stihl.svg',
    title: 'STIHL USA Official Brand Mark',
    compactClass: 'h-5.5 max-w-[96px]',
    regularClass: 'h-7 max-w-[116px]',
  },
};

/**
 * Renders the verified official USA logo for supported OEM brands,
 * prioritizing any custom admin-uploaded `logoUrl` and falling back
 * gracefully to a color-coded initials badge if an asset fails to load.
 */
export function OemBrandLogo({
  brand,
  logoUrl = '',
  accentHex = '#29512F',
  compact = false,
  className = '',
}) {
  const [failedSrc, setFailedSrc] = useState('');

  if (logoUrl && failedSrc !== logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${brand} logo`}
        loading="lazy"
        onError={() => setFailedSrc(logoUrl)}
        className={`block object-contain ${compact ? 'h-6 max-w-[110px]' : 'h-7 max-w-[135px]'} ${className}`}
      />
    );
  }

  const key = String(brand || '').trim().toLowerCase();
  const spec = BRAND_LOGO_SPECS[key];

  if (spec && failedSrc !== spec.src) {
    return (
      <div className={`inline-flex items-center gap-1.5 ${className}`} title={spec.title}>
        <img
          src={spec.src}
          alt={`${brand} USA official logo`}
          loading="lazy"
          onError={() => setFailedSrc(spec.src)}
          className={`block w-auto shrink-0 object-contain ${compact ? spec.compactClass : spec.regularClass}`}
        />
        {spec.suffixWordmark && (
          <span
            className={`font-black tracking-tight text-[#003378] ${
              compact ? 'text-[11px]' : 'text-[12.5px]'
            }`}
          >
            {spec.suffixWordmark}
          </span>
        )}
      </div>
    );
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
