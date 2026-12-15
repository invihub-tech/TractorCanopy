import React, { useMemo, useState } from 'react';
import { Building2, Eye, Heart, ShoppingCart, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';

export default function ShopPage({
  activeFilters,
  onClearFilters,
  onSelectProduct,
  onAddToCart,
  onQuickView,
  wishlistIds,
  onToggleWishlist,
  onNavigate,
}) {
  const { products, dealerSession, getDealerPrice } = useStore();
  const [perPage, setPerPage] = useState(12);
  const [sortBy, setSortBy] = useState('default');

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (activeFilters?.brand && activeFilters.brand !== 'All') {
      list = list.filter((p) => p.brand === activeFilters.brand);
    }
    if (activeFilters?.category && activeFilters.category !== 'All') {
      list = list.filter(
        (p) =>
          p.category === activeFilters.category ||
          p.subCategory === activeFilters.category
      );
    }

    switch (sortBy) {
      case 'popularity':
        list.sort((a, b) => (b.featuredOnHome ? 1 : 0) - (a.featuredOnHome ? 1 : 0));
        break;
      case 'rating':
        list.sort((a, b) => b.rating - a.rating);
        break;
      case 'latest':
        list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
        break;
      case 'price-asc':
        list.sort((a, b) => (a.salePrice ?? 99999) - (b.salePrice ?? 99999));
        break;
      case 'price-desc':
        list.sort((a, b) => (b.salePrice ?? -1) - (a.salePrice ?? -1));
        break;
      default:
        break;
    }
    return list;
  }, [activeFilters, sortBy, products]);

  const visibleProducts = filteredProducts.slice(0, perPage);
  const hasActiveFilter =
    (activeFilters?.brand && activeFilters.brand !== 'All') ||
    (activeFilters?.category && activeFilters.category !== 'All');

  return (
    <main className="bg-white pb-16">
      {/* Page Header Banner */}
      <div className="bg-[#29512F] py-10 text-white">
        <div className="tc-container">
          <h1 className="font-poppins-serif text-[32px] font-semibold uppercase tracking-wide">
            Shop
          </h1>
          <p className="mt-1 text-[14px] text-white/80">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="cursor-pointer hover:underline"
            >
              Home
            </button>{' '}
            &gt; Shop
          </p>
        </div>
      </div>

      {/* Hybrid D2C + Partner Pro Banner */}
      <div className="border-b border-[#EAEAEA] bg-[#F8FAF8] py-2.5 text-[12px]">
        <div className="tc-container flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[#444444]">
            Direct owner checkout · 30-second ROPS fitment check · 4-payment financing on orders $100+
          </span>
          {dealerSession ? (
            <button
              type="button"
              onClick={() => onNavigate('dealer-portal')}
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#005829] hover:underline"
            >
              <Building2 className="h-3.5 w-3.5" />
              Partner Pricing Active: {dealerSession.dealershipName} ({dealerSession.discountPercent}% Off) →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('dealer-portal')}
              className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#29512F] hover:underline"
            >
              <Building2 className="h-3.5 w-3.5" />
              Dealer or Fleet Buyer? Login for Wholesale &amp; NET-30 →
            </button>
          )}
        </div>
      </div>

      <div className="tc-container pt-10">
        {/* Top Toolbar: Show 12 / 15 / 30 + Sorting */}
        <div className="mb-8 flex flex-col items-start justify-between gap-4 border-b border-[#DADADA] pb-4 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3 text-[14px] text-[#444444]">
            <span className="font-medium">Show:</span>
            {[12, 15, 30].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPerPage(num)}
                className={`cursor-pointer px-2 py-0.5 transition-colors ${
                  perPage === num
                    ? 'font-semibold text-[#29512F] underline underline-offset-4'
                    : 'text-[#69727D] hover:text-black'
                }`}
              >
                {num}
              </button>
            ))}

            {hasActiveFilter && (
              <div className="ml-2 flex items-center gap-2 rounded bg-[#F4F4F4] px-3 py-1 text-[13px]">
                <span>
                  Filter:{' '}
                  <strong>
                    {[
                      activeFilters.brand !== 'All' ? activeFilters.brand : null,
                      activeFilters.category !== 'All' ? activeFilters.category : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={onClearFilters}
                  aria-label="Clear filters"
                  className="cursor-pointer text-[#69727D] hover:text-black"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[13px] text-[#69727D]">
              Showing {visibleProducts.length} of {filteredProducts.length} results
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Shop product sorting"
              className="border border-[#DADADA] bg-white px-3 py-2 text-[14px] text-[#122014] focus:border-[#29512F] focus:outline-none"
            >
              <option value="default">Default sorting</option>
              <option value="popularity">Sort by popularity</option>
              <option value="rating">Sort by average rating</option>
              <option value="latest">Sort by latest</option>
              <option value="price-asc">Sort by price: low to high</option>
              <option value="price-desc">Sort by price: high to low</option>
            </select>
          </div>
        </div>

        {/* 3-Column Product Grid */}
        {visibleProducts.length === 0 ? (
          <div className="rounded border border-[#DADADA] bg-[#F4F4F4] p-12 text-center">
            <p className="text-[16px] font-medium text-[#122014]">
              No products matched the selected filter.
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-4 cursor-pointer rounded-[3px] bg-[#005829] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#29512F]"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleProducts.map((product) => {
              const isWished = wishlistIds.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="group relative flex flex-col border border-[#F1F1F1] bg-white p-3 transition-shadow duration-300 hover:shadow-lg"
                >
                  {/* Image Container with Badges & Hover Action Bar */}
                  <div className="relative aspect-[700/528] w-full overflow-hidden bg-[#F8FAFC]">
                    {/* Top-left New! & Sale! Badges */}
                    <div className="absolute left-3 top-3 z-10 flex flex-col gap-1.5">
                      {product.isNew && (
                        <span className="bg-[#4D592E] px-2.5 py-0.5 text-[12px] font-medium text-white shadow-sm">
                          New!
                        </span>
                      )}
                      {product.onSale && (
                        <span className="border border-[#DADADA] bg-white px-2.5 py-0.5 text-[12px] font-medium text-[#122014] shadow-sm">
                          Sale!
                        </span>
                      )}
                    </div>

                    <div
                      onClick={() => onSelectProduct(product)}
                      className="h-full w-full cursor-pointer bg-white"
                    >
                      <ProductVisual
                        product={product}
                        fit="contain"
                        className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>

                    {/* Hover Action Icons (Wishlist, Add to Cart, Quick View) */}
                    <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 translate-y-3 items-center gap-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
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

                      {product.salePrice !== null && (
                        <button
                          type="button"
                          onClick={() => onAddToCart(product, 1)}
                          title="Add to Cart"
                          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#122014] shadow-md transition-colors hover:bg-[#005829] hover:text-white"
                        >
                          <ShoppingCart className="h-4 w-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onQuickView(product)}
                        title="Quick View"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#122014] shadow-md transition-colors hover:bg-[#29512F] hover:text-white"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* #4D592E Olive Pill Title Bar (border-radius: 6px) */}
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="mt-3 w-full cursor-pointer rounded-[6px] bg-[#4D592E] px-3 py-2 text-center text-[16px] font-medium leading-[22.4px] text-white transition-colors duration-300 hover:bg-[#29512F]"
                  >
                    {product.name}
                  </button>

                  {/* Price Row */}
                  <div className="mt-3 flex flex-col items-center justify-center gap-1 pb-1 text-[16px]">
                    <div className="flex items-center justify-center gap-2.5">
                      {product.salePrice === null ? (
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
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
            })}
          </div>
        )}

        {/* Load More CTA */}
        {visibleProducts.length < filteredProducts.length && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => setPerPage((prev) => prev + 12)}
              className="cursor-pointer rounded-[3px] bg-[#4D592E] px-8 py-3 text-[15px] font-medium text-white transition-colors hover:bg-[#29512F]"
            >
              Load More
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
