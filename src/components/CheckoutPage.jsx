import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';

const US_STATES = [
  'Alabama', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Florida',
  'Georgia', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky',
  'Louisiana', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana',
  'Nebraska', 'New York', 'North Carolina', 'Ohio', 'Oklahoma', 'Oregon',
  'Pennsylvania', 'South Carolina', 'Tennessee', 'Texas', 'Virginia',
  'Washington', 'Wisconsin',
];

export default function CheckoutPage({
  cartItems,
  onClearCart,
  onNavigate,
}) {
  const { placeOrder, dealerSession } = useStore();
  const [paymentMethod, setPaymentMethod] = useState(() =>
    dealerSession ? 'dealer-terms' : 'card'
  );
  const [poNumber, setPoNumber] = useState('');
  const [form, setForm] = useState(() => {
    const parts = (dealerSession?.contactName || '').trim().split(/\s+/);
    return {
      email: dealerSession?.email || '',
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' ') || '',
      address: '',
      city: '',
      state: 'Georgia',
      zip: '',
      phone: dealerSession?.phone || '',
      sameBilling: true,
      addNote: false,
      orderNote: '',
      cardNumber: '',
      cardExpiry: '',
      cardCvc: '',
      cardZip: '',
    };
  });
  const [placedOrderId, setPlacedOrderId] = useState(null);
  const [placedMethodLabel, setPlacedMethodLabel] = useState('Square Checkout');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!dealerSession) return;
    setForm((prev) => {
      if (prev.email) return prev;
      const parts = (dealerSession.contactName || '').trim().split(/\s+/);
      return {
        ...prev,
        email: dealerSession.email || prev.email,
        firstName: prev.firstName || parts[0] || '',
        lastName: prev.lastName || parts.slice(1).join(' ') || '',
        phone: prev.phone || dealerSession.phone || '',
      };
    });
  }, [dealerSession]);

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.product.salePrice * item.quantity,
    0
  );
  const shipping = cartItems.length > 0 ? 100.0 : 0;
  const taxes = subtotal * 0.06;
  const total = subtotal + shipping + taxes;
  const financingEligible = total >= 100;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.firstName || !form.address) {
      setErrorMsg('Please fill out your contact and shipping address fields.');
      return;
    }
    if (paymentMethod === 'card' && !form.cardNumber.trim()) {
      setErrorMsg('Please enter your card number for Square payment.');
      return;
    }
    if (paymentMethod === 'dealer-terms' && !poNumber.trim()) {
      setErrorMsg('Please enter a Purchase Order (PO #) for partner billing.');
      return;
    }

    setErrorMsg('');
    const methodLabel =
      paymentMethod === 'dealer-terms' && dealerSession
        ? `${dealerSession.paymentTerms} Partner Invoice (PO: ${poNumber.trim()})`
        : paymentMethod === 'financing'
        ? `4 Interest-Free Installments ($${(total / 4).toFixed(2)}/ea)`
        : 'Square Credit Card';

    const noteSegments = [
      form.orderNote.trim(),
      dealerSession
        ? `Dealer: ${dealerSession.dealershipName} (${dealerSession.discountPercent}% off MSRP)`
        : '',
      `Payment: ${methodLabel}`,
    ].filter(Boolean);

    const result = await placeOrder({
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone,
      address: form.address,
      city: form.city,
      state: form.state,
      zip: form.zip,
      orderNote: noteSegments.join(' | '),
      items: cartItems.map((c) => ({
        productId: c.product.id,
        kitSku: c.product.kitSku || null,
        fitmentRowId: c.product.fitmentRowId || null,
        name: c.product.name,
        quantity: c.quantity,
        fitmentContext: c.product.fitmentContext || null,
      })),
    });
    if (!result?.ok || !result?.orderId) {
      setErrorMsg(result?.error || 'Could not place order. Please review your cart items.');
      return;
    }
    setPlacedMethodLabel(methodLabel);
    setPlacedOrderId(result.orderId);
    onClearCart();
  };

  if (placedOrderId) {
    return (
      <main className="bg-white py-16">
        <div className="tc-container">
          <div className="mx-auto max-w-[680px] rounded border border-[#DADADA] bg-[#F8F9FA] p-10 text-center">
            <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-[#005829]" />
            <h1 className="font-poppins-serif text-[28px] font-semibold text-[#29512F]">
              Thank You! Order Confirmed
            </h1>
            <p className="mt-2 text-[15px] text-[#444444]">
              Order <strong>#{placedOrderId}</strong> has been received via{' '}
              <strong>{placedMethodLabel}</strong>. A confirmation email has been queued for{' '}
              <strong>{form.email}</strong>.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(dealerSession ? 'dealer-portal' : 'shop')}
                className="cursor-pointer rounded-[3px] bg-[#005829] px-7 py-3 text-[15px] font-medium text-white hover:bg-[#29512F]"
              >
                {dealerSession ? 'Return to Dealer Portal' : 'Continue Shopping'}
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-white py-12">
      <div className="tc-container">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-poppins-serif text-[32px] font-semibold text-[#29512F]">
            Checkout
          </h1>
          {dealerSession ? (
            <div className="inline-flex items-center gap-2 rounded-md border border-[#005829]/30 bg-[#E6F4EA] px-4 py-2 text-[13px] font-semibold text-[#005829]">
              <Building2 className="h-4 w-4" />
              <span>
                Partner Rate: {dealerSession.dealershipName} ({dealerSession.discountPercent}% Off ·{' '}
                {dealerSession.paymentTerms})
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('dealer-portal')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DADADA] bg-[#F8FAF8] px-3.5 py-2 text-[12px] font-semibold text-[#29512F] hover:border-[#29512F]"
            >
              <Building2 className="h-3.5 w-3.5" />
              Dealer Account? Sign in for Wholesale &amp; NET-30 →
            </button>
          )}
        </div>

        {cartItems.length === 0 ? (
          <div className="border border-[#DADADA] bg-[#F4F4F4] p-10 text-center">
            <p className="text-[16px] text-[#122014]">
              Your cart is empty. Add a canopy before proceeding to checkout.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="mt-4 cursor-pointer rounded-[3px] bg-[#005829] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#29512F]"
            >
              Browse Shop
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-10 lg:grid-cols-3">
            {/* Left 2 Columns: WooCommerce Blocks Checkout Steps */}
            <div className="space-y-8 lg:col-span-2">
              {errorMsg && (
                <div className="border border-red-300 bg-red-50 px-4 py-3 text-[14px] text-red-700">
                  {errorMsg}
                </div>
              )}

              {/* 1. Contact information */}
              <section>
                <h2 className="mb-3 text-[18px] font-semibold text-[#122014]">
                  1. Contact information
                </h2>
                <input
                  type="email"
                  required
                  placeholder="Email address *"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full border border-[#DADADA] px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                />
              </section>

              {/* 2. Shipping address */}
              <section>
                <h2 className="mb-3 text-[18px] font-semibold text-[#122014]">
                  2. Shipping address
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder="First name *"
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                    className="border border-[#DADADA] px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Last name *"
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                    className="border border-[#DADADA] px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Street address *"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="border border-[#DADADA] px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none sm:col-span-2"
                  />
                  <input
                    type="text"
                    required
                    placeholder="City *"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="border border-[#DADADA] px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                  />
                  <select
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="border border-[#DADADA] bg-white px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                  >
                    {US_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="ZIP Code *"
                    value={form.zip}
                    onChange={(e) => setForm({ ...form, zip: e.target.value })}
                    className="border border-[#DADADA] px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                  />
                  <input
                    type="tel"
                    placeholder="Phone (optional)"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="border border-[#DADADA] px-4 py-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                  />
                </div>
                <label className="mt-3 flex items-center gap-2 text-[14px] text-[#444444]">
                  <input
                    type="checkbox"
                    checked={form.sameBilling}
                    onChange={(e) => setForm({ ...form, sameBilling: e.target.checked })}
                    className="accent-[#005829]"
                  />
                  Use same address for billing
                </label>
              </section>

              {/* 3. Shipping options */}
              <section>
                <h2 className="mb-3 text-[18px] font-semibold text-[#122014]">
                  3. Shipping options
                </h2>
                <div className="flex items-center justify-between border border-[#29512F] bg-[#F4F8F5] px-4 py-3.5 text-[14px]">
                  <span className="font-medium text-[#122014]">
                    Flat rate freight / parcel (FOB Jacksonville, FL)
                  </span>
                  <span className="font-semibold text-[#122014]">$100.00</span>
                </div>
              </section>

              {/* 4. Payment options (Credit Card, 4-Payment Financing, or Dealer NET-30) */}
              <section>
                <h2 className="mb-3 text-[18px] font-semibold text-[#122014]">
                  4. Payment options
                </h2>

                <div className="space-y-3">
                  {/* Option 1: Credit Card (Square) */}
                  <div
                    className={`border p-5 transition-colors ${
                      paymentMethod === 'card'
                        ? 'border-[#29512F] bg-[#F8FAF8]'
                        : 'border-[#DADADA] bg-white'
                    }`}
                  >
                    <label className="flex cursor-pointer items-center justify-between">
                      <span className="flex items-center gap-2.5 text-[15px] font-semibold text-[#122014]">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={paymentMethod === 'card'}
                          onChange={() => setPaymentMethod('card')}
                          className="accent-[#005829]"
                        />
                        <CreditCard className="h-5 w-5 text-[#29512F]" />
                        <span>Credit Card (Square)</span>
                      </span>
                      <span className="flex items-center gap-1 text-[12px] text-[#69727D]">
                        <Lock className="h-3.5 w-3.5" /> Encrypted
                      </span>
                    </label>

                    {paymentMethod === 'card' && (
                      <div className="mt-4 grid grid-cols-1 gap-3 rounded border border-[#DADADA] bg-white p-3 sm:grid-cols-4">
                        <input
                          type="text"
                          required={paymentMethod === 'card'}
                          placeholder="Card number (4242 •••• •••• 4242)"
                          value={form.cardNumber}
                          onChange={(e) =>
                            setForm({ ...form, cardNumber: e.target.value })
                          }
                          className="text-[14px] focus:outline-none sm:col-span-2"
                        />
                        <input
                          type="text"
                          required={paymentMethod === 'card'}
                          placeholder="MM / YY"
                          value={form.cardExpiry}
                          onChange={(e) =>
                            setForm({ ...form, cardExpiry: e.target.value })
                          }
                          className="border-t border-[#F1F1F1] pt-2 text-[14px] focus:outline-none sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0"
                        />
                        <input
                          type="text"
                          required={paymentMethod === 'card'}
                          placeholder="CVV"
                          value={form.cardCvc}
                          onChange={(e) => setForm({ ...form, cardCvc: e.target.value })}
                          className="border-t border-[#F1F1F1] pt-2 text-[14px] focus:outline-none sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0"
                        />
                      </div>
                    )}
                  </div>

                  {/* Option 2: D2C 4-Installment Financing (orders $100+) */}
                  {financingEligible && (
                    <div
                      className={`border p-5 transition-colors ${
                        paymentMethod === 'financing'
                          ? 'border-[#29512F] bg-[#F8FAF8]'
                          : 'border-[#DADADA] bg-white'
                      }`}
                    >
                      <label className="flex cursor-pointer items-center justify-between">
                        <span className="flex items-center gap-2.5 text-[15px] font-semibold text-[#122014]">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === 'financing'}
                            onChange={() => setPaymentMethod('financing')}
                            className="accent-[#005829]"
                          />
                          <CreditCard className="h-5 w-5 text-[#4D592E]" />
                          <span>Pay in 4 Interest-Free Installments</span>
                        </span>
                        <span className="rounded bg-[#E6F4EA] px-2.5 py-0.5 text-[12px] font-bold text-[#005829]">
                          ${(total / 4).toFixed(2)} × 4
                        </span>
                      </label>

                      {paymentMethod === 'financing' && (
                        <p className="mt-3 rounded border border-[#E2E6E3] bg-white p-3 text-[13px] text-[#444444]">
                          4 scheduled payments of{' '}
                          <strong className="text-[#122014]">
                            ${(total / 4).toFixed(2)}
                          </strong>{' '}
                          every 2 weeks — no late fees or hidden interest. Order ships on normal dispatch schedule.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Option 3: Authorized Dealer NET-30 / PO Invoice */}
                  {dealerSession && (
                    <div
                      className={`border p-5 transition-colors ${
                        paymentMethod === 'dealer-terms'
                          ? 'border-[#29512F] bg-[#F8FAF8]'
                          : 'border-[#DADADA] bg-white'
                      }`}
                    >
                      <label className="flex cursor-pointer items-center justify-between">
                        <span className="flex items-center gap-2.5 text-[15px] font-semibold text-[#122014]">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === 'dealer-terms'}
                            onChange={() => setPaymentMethod('dealer-terms')}
                            className="accent-[#005829]"
                          />
                          <FileText className="h-5 w-5 text-[#005829]" />
                          <span>
                            Dealer Partner Invoice ({dealerSession.paymentTerms})
                          </span>
                        </span>
                        <span className="rounded bg-[#122014] px-2.5 py-0.5 text-[11px] font-semibold text-[#86EFAC]">
                          {dealerSession.dealershipName}
                        </span>
                      </label>

                      {paymentMethod === 'dealer-terms' && (
                        <div className="mt-3 space-y-2">
                          <input
                            type="text"
                            required={paymentMethod === 'dealer-terms'}
                            placeholder="Enter Dealership Purchase Order (PO #) *"
                            value={poNumber}
                            onChange={(e) => setPoNumber(e.target.value)}
                            className="w-full rounded border border-[#DADADA] bg-white px-3.5 py-2.5 text-[14px] focus:border-[#29512F] focus:outline-none"
                          />
                          <p className="text-[12px] text-[#69727D]">
                            Billed on {dealerSession.paymentTerms} wholesale terms with no upfront card charge.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>

              {/* Order Note Checkbox */}
              <div>
                <label className="flex items-center gap-2 text-[14px] text-[#444444]">
                  <input
                    type="checkbox"
                    checked={form.addNote}
                    onChange={(e) => setForm({ ...form, addNote: e.target.checked })}
                    className="accent-[#005829]"
                  />
                  Add a note to your order (ROPS model / delivery instructions)
                </label>
                {form.addNote && (
                  <textarea
                    rows={3}
                    placeholder="Notes about your tractor model, ROPS tilt angle, or delivery..."
                    value={form.orderNote}
                    onChange={(e) => setForm({ ...form, orderNote: e.target.value })}
                    className="mt-3 w-full border border-[#DADADA] p-3 text-[14px] focus:border-[#29512F] focus:outline-none"
                  />
                )}
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer rounded-[3px] bg-[#005829] py-4 text-[16px] font-semibold text-white transition-colors hover:bg-[#29512F]"
              >
                Place Order — ${total.toFixed(2)}
              </button>
            </div>

            {/* Right Column: Sticky Order Summary */}
            <aside className="h-fit border border-[#DADADA] bg-[#F8F9FA] p-6 lg:sticky lg:top-32">
              <h2 className="border-b border-[#DADADA] pb-3 text-[16px] font-semibold uppercase text-[#122014]">
                Order summary
              </h2>

              <div className="mt-4 space-y-4">
                {cartItems.map(({ product, quantity }) => (
                  <div key={product.id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-16 shrink-0 border border-[#DADADA] bg-white p-0.5">
                        <ProductVisual
                          product={product}
                          fit="contain"
                          className="h-full w-full"
                        />
                        <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#29512F] text-[11px] font-semibold text-white">
                          {quantity}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[13px] font-medium text-[#122014]">
                          {product.name}
                        </span>
                        {product.fitmentContext && (
                          <span className="text-[11px] font-semibold text-[#005829]">
                            {product.fitmentContext}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[14px] font-semibold text-[#122014]">
                      ${(product.salePrice * quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 space-y-2.5 border-t border-[#DADADA] pt-4 text-[14px]">
                <div className="flex justify-between">
                  <span className="text-[#444444]">Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#444444]">Flat rate shipping</span>
                  <span>${shipping.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#444444]">Taxes (6%)</span>
                  <span>${taxes.toFixed(2)}</span>
                </div>
                <div className="flex justify-between border-t border-[#DADADA] pt-3 text-[17px] font-bold text-[#122014]">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}
