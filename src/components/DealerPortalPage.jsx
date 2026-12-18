import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgePercent,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  UserPlus,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './BrandVisuals';

export default function DealerPortalPage({
  onNavigate,
  onAddToCart,
  onSelectProduct,
}) {
  const {
    dealerSession,
    loginDealer,
    registerDealer,
    logoutDealer,
    fetchDealerOrders,
    getDealerPrice,
    products,
    brandOrder,
  } = useStore();

  const [authMode, setAuthMode] = useState('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({
    dealershipName: '',
    contactName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Wholesale dashboard state
  const [orders, setOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState('All');
  const [qtyMap, setQtyMap] = useState({});

  useEffect(() => {
    if (!dealerSession) return;
    fetchDealerOrders().then(setOrders);
  }, [dealerSession, fetchDealerOrders]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (p.salePrice === null) return false;
      if (brandFilter !== 'All' && p.brand !== brandFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, brandFilter, searchQuery]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    const res = await loginDealer(loginForm.email, loginForm.password);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    const res = await registerDealer(regForm);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSuccessMsg(
      res.message ||
        'Dealer account registered and pending activation.'
    );
    setRegForm({
      dealershipName: '',
      contactName: '',
      email: '',
      phone: '',
      password: '',
    });
    setAuthMode('login');
  };

  // --- AUTHENTICATED DEALER PORTAL ---
  if (dealerSession) {
    const discountPct = Number(dealerSession.discountPercent || 20);
    return (
      <main className="bg-[#F6F8F6] pb-16">
        {/* Partner Header Band */}
        <section className="bg-[#1D3B22] py-10 text-white">
          <div className="tc-container flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#86EFAC]">
                <Building2 className="h-3.5 w-3.5" />
                Authorized Partner Portal
              </div>
              <h1 className="font-poppins-serif mt-2.5 text-[28px] font-semibold sm:text-[34px]">
                Welcome, {dealerSession.dealershipName}
              </h1>
              <p className="mt-1 text-[14px] text-white/85">
                Signed in as {dealerSession.contactName} ({dealerSession.email})
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-md border border-white/20 bg-black/25 px-4 py-2.5 text-center">
                <div className="text-[18px] font-bold text-[#86EFAC]">
                  {discountPct}% OFF
                </div>
                <div className="text-[11px] uppercase tracking-wider text-white/75">
                  MSRP Tier
                </div>
              </div>
              <div className="rounded-md border border-white/20 bg-black/25 px-4 py-2.5 text-center">
                <div className="text-[18px] font-bold text-white">
                  {dealerSession.paymentTerms}
                </div>
                <div className="text-[11px] uppercase tracking-wider text-white/75">
                  Terms
                </div>
              </div>
              <button
                type="button"
                onClick={logoutDealer}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[4px] border border-white/30 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </section>

        <div className="tc-container space-y-10 pt-8">
          {/* Quick-Order Wholesale Catalog */}
          <section className="rounded-lg border border-[#E2E6E3] bg-white shadow-2xs">
            <div className="flex flex-col gap-3 border-b border-[#EEF1EE] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-poppins-serif flex items-center gap-2 text-[20px] font-semibold text-[#122014]">
                  <Package className="h-5 w-5 text-[#29512F]" />
                  Wholesale Quick-Order Catalog
                </h2>
                <p className="text-[12px] text-[#69727D]">
                  All prices below automatically reflect your {discountPct}% partner discount.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <select
                  value={brandFilter}
                  onChange={(e) => setBrandFilter(e.target.value)}
                  className="rounded-md border border-[#DADADA] bg-white px-3 py-1.5 text-[13px]"
                >
                  <option value="All">All Brands</option>
                  {brandOrder.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#69727D]" />
                  <input
                    type="text"
                    placeholder="Search SKU or model..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="rounded-md border border-[#DADADA] py-1.5 pl-8 pr-3 text-[13px]"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead className="bg-[#F7F9F7] text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                  <tr>
                    <th className="px-5 py-3">Product &amp; SKU</th>
                    <th className="px-4 py-3">Brand / Category</th>
                    <th className="px-4 py-3">MSRP</th>
                    <th className="px-4 py-3">Dealer Net ({discountPct}% off)</th>
                    <th className="px-4 py-3">Qty</th>
                    <th className="px-5 py-3 text-right">Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EE]">
                  {filteredCatalog.map((prod) => {
                    const netPrice = getDealerPrice(prod.salePrice);
                    const qty = Math.max(1, Number(qtyMap[prod.id] || 1));
                    return (
                      <tr key={prod.id} className="hover:bg-[#FAFBF9]">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-11 w-14 shrink-0 overflow-hidden rounded border border-[#E2E6E3] bg-white p-0.5">
                              <ProductVisual
                                product={prod}
                                fit="contain"
                                className="h-full w-full"
                              />
                            </div>
                            <div>
                              <button
                                type="button"
                                onClick={() => onSelectProduct(prod)}
                                className="cursor-pointer text-left font-semibold text-[#122014] hover:text-[#29512F] hover:underline"
                              >
                                {prod.name}
                              </button>
                              <div className="font-mono text-[11px] text-[#69727D]">
                                {prod.sku || prod.id.toUpperCase()}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#444444]">
                          {prod.brand} · {prod.category}
                        </td>
                        <td className="px-4 py-3 text-[#69727D] line-through">
                          ${Number(prod.salePrice).toFixed(2)}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#005829]">
                          ${Number(netPrice).toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min={1}
                            value={qty}
                            onChange={(e) =>
                              setQtyMap((prev) => ({
                                ...prev,
                                [prod.id]: Math.max(1, Number(e.target.value) || 1),
                              }))
                            }
                            aria-label={`Quantity for ${prod.name}`}
                            className="w-16 rounded border border-[#DADADA] px-2 py-1 text-center text-[13px]"
                          />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onAddToCart(
                                {
                                  ...prod,
                                  fitmentContext: `Dealer Rate (${discountPct}% off · ${dealerSession.paymentTerms})`,
                                },
                                qty
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] bg-[#005829] px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#29512F]"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            Add to Order
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Dealer Order History */}
          <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-poppins-serif flex items-center gap-2 text-[20px] font-semibold text-[#122014]">
                <ShoppingBag className="h-5 w-5 text-[#29512F]" />
                Dealer Order History ({orders.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('cart')}
                className="cursor-pointer rounded-[4px] border border-[#29512F] px-3.5 py-1.5 text-[12px] font-semibold text-[#29512F] hover:bg-[#F4F8F5]"
              >
                Open Cart &amp; Checkout →
              </button>
            </div>

            {orders.length === 0 ? (
              <p className="rounded-md bg-[#F7F9F7] p-4 text-[13px] text-[#69727D]">
                No orders placed under {dealerSession.email} yet. Add items above to submit a partner order.
              </p>
            ) : (
              <div className="divide-y divide-[#EEF1EE]">
                {orders.map((ord) => (
                  <div key={ord.order_id} className="py-3 text-[13px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-[#29512F]">
                          #{ord.order_id}
                        </span>
                        <span className="ml-2 text-[#69727D]">
                          {new Date(ord.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <span className="rounded-full bg-[#E6F4EA] px-3 py-0.5 text-[12px] font-bold text-[#005829]">
                        ${Number(ord.total).toFixed(2)} · {ord.status}
                      </span>
                    </div>
                    <div className="mt-1 text-[12px] text-[#444444]">
                      {(ord.items || [])
                        .map((i) => `${i.quantity}× ${i.name}`)
                        .join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    );
  }

  // --- DEALER LOGIN / REGISTRATION VIEW ---
  return (
    <main className="bg-[#F4F6F4] py-12">
      <div className="tc-container">
        <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-[#DADADA] bg-white shadow-lg lg:grid-cols-12">
          {/* Left Partner Benefits Panel */}
          <div className="flex flex-col justify-between bg-[#1D3B22] p-8 text-white lg:col-span-5 lg:p-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#86EFAC]">
                <Building2 className="h-3.5 w-3.5" />
                Dealership &amp; Fleet Portal
              </span>
              <h1 className="font-poppins-serif mt-4 text-[30px] font-semibold leading-tight">
                Dealer Account Access
              </h1>
              <p className="mt-3 text-[14px] leading-relaxed text-white/85">
                Sign in with your approved partner credentials to unlock wholesale tier pricing, quick-order tables, and NET-30 order tracking.
              </p>

              <ul className="mt-6 space-y-3 text-[13px] text-white/90">
                <li className="flex items-center gap-2.5">
                  <BadgePercent className="h-4 w-4 shrink-0 text-[#86EFAC]" />
                  <span>20% off MSRP automatic dealer discount on checkout</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#86EFAC]" />
                  <span>NET-30 billing terms for qualified agricultural dealers</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 shrink-0 text-[#86EFAC]" />
                  <span>Fast multi-unit quick ordering across all brands</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 border-t border-white/15 pt-5 text-[13px] text-white/80">
              Need to submit a W9 dealership application first?{' '}
              <button
                type="button"
                onClick={() => onNavigate('become-a-dealer')}
                className="cursor-pointer font-semibold text-[#86EFAC] underline hover:text-white"
              >
                Open W9 Dealer Application →
              </button>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-8 lg:col-span-7 lg:p-10">
            <div className="mb-6 inline-flex rounded-md border border-[#DADADA] bg-[#F7F9F7] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMsg('');
                }}
                className={`cursor-pointer rounded px-5 py-2 text-[13px] font-semibold transition-colors ${
                  authMode === 'login'
                    ? 'bg-[#29512F] text-white shadow-2xs'
                    : 'text-[#444444] hover:text-[#122014]'
                }`}
              >
                Dealer Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setErrorMsg('');
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-5 py-2 text-[13px] font-semibold transition-colors ${
                  authMode === 'register'
                    ? 'bg-[#29512F] text-white shadow-2xs'
                    : 'text-[#444444] hover:text-[#122014]'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Register Account
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="mb-4 rounded-md border border-[#005829]/30 bg-[#E6F4EA] px-4 py-3 text-[13px] font-medium text-[#005829]">
                {successMsg}
              </div>
            )}

            {authMode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-[#122014]">
                    Dealer Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="dealer@yourdealership.com"
                    value={loginForm.email}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, email: e.target.value })
                    }
                    className="min-h-[44px] w-full rounded-md border border-[#DADADA] px-3.5 py-2 text-[14px] focus:border-[#29512F] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-[#122014]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      placeholder="Enter dealer password"
                      value={loginForm.password}
                      onChange={(e) =>
                        setLoginForm({ ...loginForm, password: e.target.value })
                      }
                      className="min-h-[44px] w-full rounded-md border border-[#DADADA] px-3.5 py-2 pr-10 text-[14px] focus:border-[#29512F] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#69727D]"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[46px] w-full cursor-pointer rounded-md bg-[#005829] py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#29512F] disabled:opacity-60"
                >
                  {submitting ? 'Signing In...' : 'Sign In to Dealer Portal'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-[#122014]">
                      Dealership Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Valley Tractor Equipment"
                      value={regForm.dealershipName}
                      onChange={(e) =>
                        setRegForm({ ...regForm, dealershipName: e.target.value })
                      }
                      className="min-h-[42px] w-full rounded-md border border-[#DADADA] px-3 text-[14px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-[#122014]">
                      Contact Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Buyer / Parts Manager"
                      value={regForm.contactName}
                      onChange={(e) =>
                        setRegForm({ ...regForm, contactName: e.target.value })
                      }
                      className="min-h-[42px] w-full rounded-md border border-[#DADADA] px-3 text-[14px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-[#122014]">
                      Business Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="parts@dealership.com"
                      value={regForm.email}
                      onChange={(e) =>
                        setRegForm({ ...regForm, email: e.target.value })
                      }
                      className="min-h-[42px] w-full rounded-md border border-[#DADADA] px-3 text-[14px]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[12px] font-semibold text-[#122014]">
                      Phone
                    </label>
                    <input
                      type="tel"
                      placeholder="(470) 555-0199"
                      value={regForm.phone}
                      onChange={(e) =>
                        setRegForm({ ...regForm, phone: e.target.value })
                      }
                      className="min-h-[42px] w-full rounded-md border border-[#DADADA] px-3 text-[14px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-[#122014]">
                    Create Password (10+ characters) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    placeholder="Choose a strong password (10+ characters)"
                    value={regForm.password}
                    onChange={(e) =>
                      setRegForm({ ...regForm, password: e.target.value })
                    }
                    className="min-h-[42px] w-full rounded-md border border-[#DADADA] px-3 text-[14px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[46px] w-full cursor-pointer rounded-md bg-[#4D592E] py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#29512F] disabled:opacity-60"
                >
                  {submitting ? 'Creating Account...' : 'Create Dealer Account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
