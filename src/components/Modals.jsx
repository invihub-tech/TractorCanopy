import React, { useState } from 'react';
import { X, CheckCircle2, ShoppingCart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';

export function QuickViewModal({ product, onClose, onAddToCart, onViewFull }) {
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4">
      <div className="tc-animate-fade-up relative w-full max-w-[780px] bg-white p-6 shadow-2xl md:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F4F4F4] text-[#122014] hover:bg-[#DADADA]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="aspect-[700/528] overflow-hidden border border-[#F1F1F1] bg-white p-2">
            <ProductVisual
              product={product}
              fit="contain"
              className="h-full w-full"
            />
          </div>

          <div className="flex flex-col justify-between">
            <div>
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#4D592E]">
                {product.brand} · {product.subCategory}
              </span>
              <h2 className="font-poppins-serif mt-1 text-[24px] font-semibold text-[#122014]">
                {product.name}
              </h2>

              <div className="mt-3 flex items-baseline gap-2.5">
                {product.salePrice !== null ? (
                  <>
                    {product.onSale && product.regularPrice > product.salePrice && (
                      <span className="text-[15px] text-[#69727D] line-through">
                        ${product.regularPrice.toFixed(2)}
                      </span>
                    )}
                    <span className="text-[22px] font-bold text-[#005829]">
                      ${product.salePrice.toFixed(2)}
                    </span>
                  </>
                ) : (
                  <span className="text-[16px] font-semibold text-[#29512F]">
                    Contact for Quote
                  </span>
                )}
              </div>

              <p className="mt-4 text-[14px] leading-[1.6] text-[#444444]">
                {product.shortDesc}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {product.salePrice !== null && (
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, 1);
                    onClose();
                  }}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-[3px] bg-[#005829] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#29512F]"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Add To Cart
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewFull(product);
                }}
                className="flex-1 cursor-pointer rounded-[3px] border border-[#122014] px-5 py-3 text-[14px] font-semibold text-[#122014] hover:bg-[#122014] hover:text-white"
              >
                Full Details
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EnquireModal({ isOpen, onClose }) {
  const { recordSubmission } = useStore();
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', model: '', message: '' });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    recordSubmission('enquiry', form);
    setSent(true);
    setTimeout(() => {
      setSent(false);
      setForm({ name: '', phone: '', email: '', model: '', message: '' });
      onClose();
    }, 1800);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4">
      <div className="tc-animate-fade-up relative w-full max-w-[500px] bg-white p-7 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close enquiry modal"
          className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F4F4F4] text-[#122014] hover:bg-[#DADADA]"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-poppins-serif text-[24px] font-semibold text-[#29512F]">
          Enquire Now
        </h2>
        <p className="mt-1 text-[13px] text-[#69727D]">
          Tell us your tractor make &amp; model and our Georgia team will match the right
          canopy and ROPS brackets.
        </p>

        {sent ? (
          <div className="my-8 flex flex-col items-center text-center">
            <CheckCircle2 className="mb-2 h-12 w-12 text-[#005829]" />
            <p className="text-[16px] font-semibold text-[#122014]">
              Enquiry Sent!
            </p>
            <p className="mt-1 text-[13px] text-[#69727D]">
              We will reply shortly at {form.email || 'your email'}.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            <input
              type="text"
              required
              placeholder="Your Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border border-[#DADADA] px-3.5 py-2.5 text-[14px] focus:border-[#29512F] focus:outline-none"
            />
            <input
              type="tel"
              required
              placeholder="Phone Number *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full border border-[#DADADA] px-3.5 py-2.5 text-[14px] focus:border-[#29512F] focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="Email Address *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full border border-[#DADADA] px-3.5 py-2.5 text-[14px] focus:border-[#29512F] focus:outline-none"
            />
            <input
              type="text"
              placeholder="Tractor / Mower Make & Model (e.g. Kubota L3901)"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="w-full border border-[#DADADA] px-3.5 py-2.5 text-[14px] focus:border-[#29512F] focus:outline-none"
            />
            <textarea
              rows={3}
              placeholder="Message or ROPS measurements"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full border border-[#DADADA] px-3.5 py-2.5 text-[14px] focus:border-[#29512F] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full cursor-pointer rounded-[3px] bg-[#005829] py-3 text-[15px] font-medium text-white transition-colors hover:bg-[#29512F]"
            >
              Send Enquiry
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
