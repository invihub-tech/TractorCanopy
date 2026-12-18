import React from 'react';
import { Building2, CheckCircle2, CreditCard, Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';

const FLAT_RATE_SHIPPING = 100.0;
const BUNDLE_BONUS_THRESHOLD = 500.0;
const TAX_RATE = 0.06;

export default function CartPage({
  cartItems,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}) {
  const { dealerSession } = useStore();
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.product.salePrice * item.quantity,
    0
  );
  const taxes = subtotal * TAX_RATE;
  const estimatedTotal = cartItems.length > 0 ? subtotal + FLAT_RATE_SHIPPING + taxes : 0;

  return (
    <main className="bg-white py-12">
      <div className="tc-container">
        <h1 className="font-poppins-serif mb-8 text-[32px] font-semibold text-[#29512F]">
          Cart
        </h1>

        {cartItems.length === 0 ? (
          <div className="border border-[#DADADA] bg-[#F4F4F4] p-12 text-center">
            <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-[#69727D]" />
            <p className="text-[16px] font-medium text-[#122014]">
              Your cart is currently empty.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="mt-5 cursor-pointer rounded-[3px] bg-[#005829] px-7 py-3 text-[15px] font-medium text-white transition-colors hover:bg-[#29512F]"
            >
              Return to Shop
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
            {/* Left 2 Cols: WooCommerce Blocks Cart Table */}
            <div className="lg:col-span-2">
              <div className="border-t border-[#DADADA]">
                {cartItems.map(({ product, quantity }) => {
                  const unitPrice = product.salePrice;
                  const savings =
                    product.regularPrice && product.regularPrice > unitPrice
                      ? (product.regularPrice - unitPrice) * quantity
                      : 0;

                  return (
                    <div
                      key={product.id}
                      className="flex flex-col gap-4 border-b border-[#DADADA] py-6 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-4">
                        <div className="h-[88px] w-[116px] shrink-0 overflow-hidden border border-[#F1F1F1] bg-white p-1">
                          <ProductVisual
                            product={product}
                            fit="contain"
                            className="h-full w-full"
                          />
                        </div>
                        <div>
                          <h2 className="text-[16px] font-semibold text-[#122014]">
                            {product.name}
                          </h2>
                          {product.fitmentContext && (
                            <p className="mt-1 inline-block rounded bg-[#E6F4EA] px-2 py-0.5 text-[12px] font-semibold text-[#005829]">
                              {product.fitmentContext}
                            </p>
                          )}
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[14px]">
                            {product.onSale && product.regularPrice > unitPrice && (
                              <span className="text-[#69727D] line-through">
                                ${product.regularPrice.toFixed(2)}
                              </span>
                            )}
                            <span className="font-semibold text-[#122014]">
                              ${unitPrice.toFixed(2)}
                            </span>
                            {savings > 0 && (
                              <span className="rounded bg-[#E6F4EA] px-2 py-0.5 text-[12px] font-semibold text-[#005829]">
                                Save ${savings.toFixed(2)}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[12px] text-[#69727D]">
                            Brand: {product.brand}
                            {product.weight ? ` · Weight: ${product.weight}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-6 sm:justify-end">
                        <div className="flex h-9 items-center border border-[#DADADA]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity - 1)}
                            aria-label="Decrease quantity"
                            className="flex h-full w-8 cursor-pointer items-center justify-center hover:bg-[#F4F4F4]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-9 text-center text-[14px] font-medium">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(product.id, quantity + 1)}
                            aria-label="Increase quantity"
                            className="flex h-full w-8 cursor-pointer items-center justify-center hover:bg-[#F4F4F4]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="min-w-[80px] text-right text-[15px] font-semibold text-[#122014]">
                          ${(unitPrice * quantity).toFixed(2)}
                        </span>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          aria-label={`Remove ${product.name}`}
                          className="cursor-pointer text-[#69727D] transition-colors hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Col: CART TOTALS */}
            <aside className="h-fit border border-[#DADADA] bg-[#F8F9FA] p-6">
              <h2 className="border-b border-[#DADADA] pb-3 text-[16px] font-semibold uppercase tracking-wide text-[#122014]">
                CART TOTALS
              </h2>

              {/* Freight Priority / Accessory Shipping Progress Bar */}
              <div className="mt-4 rounded border border-[#D8E5DA] bg-white p-3 text-[12px]">
                {subtotal >= BUNDLE_BONUS_THRESHOLD ? (
                  <p className="flex items-center gap-1.5 font-semibold text-[#005829]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      Qualified for Priority Protective Crating &amp; Bundle Dispatch!
                    </span>
                  </p>
                ) : (
                  <p className="flex items-center gap-1.5 text-[#122014]">
                    <Truck className="h-3.5 w-3.5 shrink-0 text-[#29512F]" />
                    <span>
                      Add{' '}
                      <strong className="text-[#005829]">
                        ${(BUNDLE_BONUS_THRESHOLD - subtotal).toFixed(2)}
                      </strong>{' '}
                      more for Priority Crating &amp; Bundle Dispatch (${FLAT_RATE_SHIPPING.toFixed(0)} flat-rate shipping applies).
                    </span>
                  </p>
                )}
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E5EAE5]">
                  <div
                    className="h-full rounded-full bg-[#005829] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((subtotal / BUNDLE_BONUS_THRESHOLD) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="mt-4 space-y-3 text-[14px]">
                <div className="flex justify-between">
                  <span className="text-[#444444]">Subtotal</span>
                  <span className="font-semibold text-[#122014]">
                    ${subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#444444]">Shipping (Flat rate)</span>
                  <span className="font-semibold text-[#122014]">
                    ${FLAT_RATE_SHIPPING.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#444444]">Estimated Taxes (GA 6%)</span>
                  <span className="font-semibold text-[#122014]">
                    ${taxes.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#DADADA] pt-3 text-[17px] font-bold text-[#122014]">
                  <span>Estimated total</span>
                  <span>${estimatedTotal.toFixed(2)}</span>
                </div>
              </div>

              {dealerSession ? (
                <div className="mt-4 rounded border border-[#005829]/25 bg-[#E6F4EA] p-3 text-[12px] font-medium text-[#005829]">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Building2 className="h-3.5 w-3.5 shrink-0" />
                    {dealerSession.dealershipName} ({dealerSession.discountPercent}% Off)
                  </div>
                  <p className="mt-0.5 text-[#122014]">
                    Eligible for {dealerSession.paymentTerms} PO invoice at checkout.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-2 border-t border-[#EAEAEA] pt-3 text-[12px] text-[#444444]">
                  {estimatedTotal >= 100 && (
                    <p className="flex items-center gap-1.5">
                      <CreditCard className="h-3.5 w-3.5 shrink-0 text-[#29512F]" />
                      <span>
                        Or 4 interest-free payments of{' '}
                        <strong className="text-[#122014]">
                          ${(estimatedTotal / 4).toFixed(2)}
                        </strong>
                      </span>
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('dealer-portal')}
                    className="block cursor-pointer font-semibold text-[#29512F] underline hover:text-[#005829]"
                  >
                    Dealer? Sign in for wholesale &amp; NET-30 →
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => onNavigate('checkout')}
                className="mt-6 w-full cursor-pointer rounded-[3px] bg-[#005829] py-3.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#29512F]"
              >
                Proceed to Checkout
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
