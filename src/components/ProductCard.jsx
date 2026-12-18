import React from 'react';
import { Clock, Eye, Heart, ShoppingCart, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';

export function getProductFinishLabel(product) {
  const hex = String(product?.colorHex || '').toUpperCase();
  const text = [product?.name, product?.shortDesc, ...(product?.specs || [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (text.includes('john deere') || text.includes('green') || hex === '#367C2B') {
    return 'John Deere Green';
  }
  if (hex === '#B91C1C' || hex === '#C8102E' || text.includes('hydrant') || text.includes('red')) {
    return 'OEM Red';
  }
  if (
    hex === '#DF5A16' ||
    hex === '#E05915' ||
    hex === '#F37021' ||
    hex === '#F58220' ||
    text.includes('orange')
  ) {
    return 'OEM Orange';
  }
  return 'Powder-Coat Black';
}

export function getProductSecondaryImage(product) {
  const galleryList = Array.isArray(product?.gallery)
    ? product.gallery.filter(Boolean)
    : [];
  if (galleryList.length === 0) return null;
  if (galleryList[1] && galleryList[1] !== product.image) {
    return galleryList[1];
  }
  return galleryList.find((src) => src !== product.image) || null;
}

export default function ProductCard({
  product,
  variant = 'shop',
  onSelect,
  onAddToCart,
  onQuickView,
  isWished = false,
  onToggleWishlist,
  className = '',
}) {
  const { dealerSession, getDealerPrice } = useStore();
  if (!product) return null;

  const secondaryImage = getProductSecondaryImage(product);
  const partNumber = product.sku || String(product.id || '').toUpperCase();
  const stockStatus = product.stockStatus || 'In Stock';
  const leadTimeDays = Number(product.leadTimeDays || 3);
  const isOutOfStock = stockStatus === 'Out of Stock';
  const ratingValue = Number(product.rating || 5);

  const stockLabel =
    stockStatus === 'Made to Order'
      ? 'Made to Order'
      : stockStatus === 'Out of Stock'
      ? 'Out of Stock'
      : stockStatus === 'Low Stock'
      ? `Low Stock · ${leadTimeDays}d`
      : `Ships in ${leadTimeDays} Days`;

  const stockBadgeClass =
    stockStatus === 'Out of Stock'
      ? 'border-red-200 bg-red-50 text-red-700'
      : stockStatus === 'Made to Order'
      ? 'border-blue-200 bg-blue-50 text-blue-800'
      : stockStatus === 'Low Stock'
      ? 'border-amber-300 bg-amber-50 text-amber-800'
      : 'border-[#005829]/25 bg-[#E6F4EA] text-[#005829]';

  if (variant === 'marquee') {
    return (
      <article
        onClick={() => onSelect?.(product)}
        className={`group relative flex flex-col border border-[#F1F1F1] bg-white p-3 transition-shadow duration-300 hover:shadow-md ${className}`}
      >
        <div className="relative aspect-[700/528] w-full overflow-hidden bg-white">
          <span
            className={`absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${stockBadgeClass}`}
          >
            <Clock className="h-2.5 w-2.5" />
            <span>{stockLabel}</span>
          </span>

          {product.onSale && (
            <span className="font-roboto absolute right-2.5 top-2.5 z-10 rounded bg-white/90 px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#444444] shadow-xs">
              SALE!
            </span>
          )}

          <ProductVisual
            product={product}
            fit="contain"
            className={`h-full w-full transition-all duration-500 ${
              secondaryImage
                ? 'group-hover:scale-105 group-hover:opacity-0 group-hover:blur-[2px]'
                : 'group-hover:scale-105'
            }`}
          />

          {secondaryImage && (
            <img
              src={secondaryImage}
              alt={`${product.alt || product.name} alternate view`}
              loading="lazy"
              className="pointer-events-none absolute inset-0 block h-full w-full scale-105 object-contain opacity-0 transition-all duration-500 group-hover:scale-100 group-hover:opacity-100"
            />
          )}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#69727D]">
          <span className="truncate font-mono uppercase">{partNumber}</span>
          <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#122014]">
            <Star className="h-3 w-3 fill-[#DC9A0E] text-[#DC9A0E]" />
            {ratingValue.toFixed(1)}
          </span>
        </div>

        <h4 className="font-poppins-serif mt-2 min-h-[44px] text-center text-[16px] font-normal leading-[21.6px] text-[#444444] transition-colors duration-300 group-hover:text-[#DC9A0E] md:text-[18px]">
          {product.name}
        </h4>
      </article>
    );
  }

  return (
    <article
      className={`group relative flex flex-col border border-[#EAEAEA] bg-white p-3 transition-shadow duration-300 hover:shadow-lg ${className}`}
    >
      {/* Image Container with Dual-Image Swap, Stock/Sale Badges & Hover Actions */}
      <div className="relative aspect-[700/528] w-full overflow-hidden bg-[#F8FAFC]">
        {/* Top-left New! & Sale! Badges */}
        <div className="absolute left-2.5 top-2.5 z-10 flex flex-col gap-1">
          {product.isNew && (
            <span className="bg-[#4D592E] px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              New!
            </span>
          )}
          {product.onSale && (
            <span className="border border-[#DADADA] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#122014] shadow-sm">
              Sale!
            </span>
          )}
        </div>

        {/* Top-right Stock / Lead-Time Pill */}
        <span
          className={`absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold shadow-xs ${stockBadgeClass}`}
        >
          <Clock className="h-2.5 w-2.5" />
          <span>{stockLabel}</span>
        </span>

        <div
          onClick={() => onSelect?.(product)}
          className="relative h-full w-full cursor-pointer bg-white"
        >
          <ProductVisual
            product={product}
            fit="contain"
            className={`h-full w-full transition-all duration-500 ${
              secondaryImage
                ? 'group-hover:scale-105 group-hover:opacity-0 group-hover:blur-[2px]'
                : 'group-hover:scale-105'
            }`}
          />

          {secondaryImage && (
            <img
              src={secondaryImage}
              alt={`${product.alt || product.name} alternate angle`}
              loading="lazy"
              className="pointer-events-none absolute inset-0 block h-full w-full scale-105 object-contain opacity-0 transition-all duration-500 group-hover:scale-100 group-hover:opacity-100"
            />
          )}
        </div>

        {/* Hover Action Icons (Wishlist, Add to Cart, Quick View) */}
        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 translate-y-3 items-center gap-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          {onToggleWishlist && (
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              title={isWished ? 'Remove from Wishlist' : 'Add to Wishlist'}
              className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full shadow-md transition-colors ${
                isWished
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-white text-[#122014] hover:bg-[#4D592E] hover:text-white'
              }`}
            >
              <Heart className="h-4 w-4" fill={isWished ? 'currentColor' : 'none'} />
            </button>
          )}

          {product.salePrice !== null && !isOutOfStock && onAddToCart && (
            <button
              type="button"
              onClick={() => onAddToCart(product, 1)}
              title="Add to Cart"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#122014] shadow-md transition-colors hover:bg-[#005829] hover:text-white"
            >
              <ShoppingCart className="h-4 w-4" />
            </button>
          )}

          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              title="Quick View"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#122014] shadow-md transition-colors hover:bg-[#29512F] hover:text-white"
            >
              <Eye className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category / SKU & Rating Metadata Row */}
      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[#69727D]">
        <span className="truncate font-medium">
          {product.category} · <span className="font-mono">{partNumber}</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#122014]">
          <Star className="h-3 w-3 fill-[#DC9A0E] text-[#DC9A0E]" />
          <span>{ratingValue.toFixed(1)}</span>
        </span>
      </div>

      {/* #4D592E Olive Pill Title Bar (border-radius: 6px) */}
      <button
        type="button"
        onClick={() => onSelect?.(product)}
        className="mt-2 w-full cursor-pointer rounded-[6px] bg-[#4D592E] px-3 py-2 text-center text-[15px] font-medium leading-[21px] text-white transition-colors duration-300 hover:bg-[#29512F]"
      >
        {product.name}
      </button>

      {/* Price Row */}
      <div className="mt-3 flex flex-col items-center justify-center gap-1 pb-1 text-[16px]">
        <div className="flex items-center justify-center gap-2.5">
          {product.salePrice === null ? (
            <button
              type="button"
              onClick={() => onSelect?.(product)}
              className="cursor-pointer text-[14px] font-medium text-[#29512F] underline hover:text-[#005829]"
            >
              Read more
            </button>
          ) : (
            <>
              {product.onSale && product.regularPrice > product.salePrice && (
                <span className="text-[14px] text-[#69727D] line-through">
                  ${product.regularPrice.toFixed(2)}
                </span>
              )}
              <span className="font-semibold text-[#122014]">
                ${product.salePrice.toFixed(2)}
              </span>
            </>
          )}
        </div>
        {dealerSession && product.salePrice !== null && (
          <span className="rounded bg-[#E6F4EA] px-2 py-0.5 text-[11px] font-bold text-[#005829]">
            Dealer Net: ${getDealerPrice(product.salePrice).toFixed(2)}
          </span>
        )}
      </div>
    </article>
  );
}
