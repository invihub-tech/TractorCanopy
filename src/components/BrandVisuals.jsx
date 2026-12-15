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
