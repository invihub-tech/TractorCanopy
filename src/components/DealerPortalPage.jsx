import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgePercent,
  Building2,
  CheckCircle2,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo, ProductVisual } from './BrandVisuals';
import { slugify } from '../data/fitmentDatabase';

const DEALER_TABS = [
  {
    id: 'overview',
    label: 'Overview',
    subtitle: 'Wholesale tier metrics, active PO cart, and recent dealer activity',
    Icon: LayoutDashboard,
  },
  {
    id: 'catalog',
    label: 'Wholesale Catalog',
    subtitle: 'Partner net pricing across all stocked canopies and accessories',
    Icon: Package,
  },
  {
    id: 'fitment',
    label: 'Fitment Lookup',
    subtitle: 'Look up customer tractor ROPS compatibility and add matched kits',
    Icon: Compass,
  },
  {
    id: 'orders',
    label: 'PO Orders & History',
    subtitle: 'Submitted purchase orders, invoices, and dispatch status',
    Icon: ShoppingBag,
  },
  {
    id: 'cart',
    label: 'Current PO Cart',
    subtitle: 'Review line items before submitting payment or NET-30 PO checkout',
    Icon: ShoppingCart,
  },
];

function DealerAuthView({
  backendConnected,
  onBackToStore,
  onOpenApplication,
  onLogin,
  onRegister,
}) {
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

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    const res = await onLogin(loginForm.email, loginForm.password);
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
    const res = await onRegister(regForm);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSuccessMsg(
      res.message || 'Dealer account registered and pending admin activation.'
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

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#0E1810] px-6 py-8 lg:px-12">
      {/* Top Bar */}
      <div className="flex w-full flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-white/15 bg-white/5 px-3.5 py-2 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Storefront
        </button>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
            backendConnected
              ? 'bg-[#005829]/40 text-[#6EE7B7] ring-1 ring-[#6EE7B7]/30'
              : 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/30'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              backendConnected ? 'bg-[#4ADE80]' : 'bg-amber-400'
            }`}
          />
          {backendConnected ? 'Partner API Online' : 'Backend Offline (Auth Required)'}
        </span>
      </div>

      {/* Centered Two-Column Auth Workspace Card */}
      <div className="mx-auto my-8 grid w-full max-w-[1160px] overflow-hidden rounded-xl border border-white/10 bg-white shadow-2xl md:grid-cols-5">
        {/* Left Brand Showcase */}
        <div className="flex flex-col justify-between bg-[#152818] p-8 text-white md:col-span-2 md:p-9">
          <div>
            <div className="inline-flex rounded-lg bg-white px-4 py-2.5 shadow-sm">
              <BrandLogo className="w-[155px]" />
            </div>
            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#86EFAC]">
              Authorized Partner Network
            </p>
            <h1 className="font-poppins-serif mt-2 text-[26px] font-semibold leading-snug">
              Wholesale Dealer Portal
            </h1>
            <p className="mt-3 text-[13px] leading-relaxed text-white/75">
              Dedicated B2B ordering portal for equipment dealerships and fleet buyers. No public storefront clutter—just net pricing, ROPS fitment lookup, and PO invoicing.
            </p>

            <ul className="mt-6 space-y-3 border-t border-white/10 pt-5 text-[13px] text-white/85">
              <li className="flex items-start gap-2.5">
                <BadgePercent className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
                <span>Automatic wholesale tier discount off MSRP across canopies &amp; mounts</span>
              </li>
              <li className="flex items-start gap-2.5">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
                <span>NET-30 Purchase Order (PO) checkout &amp; invoice history tracking</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" />
                <span>Fast LTL pallet dispatch &amp; verified ROPS kit matching</span>
              </li>
            </ul>
          </div>

          <div className="mt-8 border-t border-white/10 pt-5 text-[12px] text-white/70">
            <div className="flex items-center gap-2 text-white/80">
              <ShieldCheck className="h-4 w-4 text-[#4ADE80]" />
              <span>HttpOnly role-protected partner session</span>
            </div>
            <p className="mt-2">
              Need to submit a W9 dealership application?{' '}
              <button
                type="button"
                onClick={onOpenApplication}
                className="cursor-pointer font-semibold text-[#86EFAC] underline hover:text-white"
              >
                Open W9 Application →
              </button>
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 md:col-span-3 md:p-10">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E6F4EA] text-[#005829]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-poppins-serif text-[22px] font-semibold text-[#122014]">
                  {authMode === 'login' ? 'Partner Sign In' : 'Create Dealer Account'}
                </h2>
                <p className="text-[13px] text-[#69727D]">
                  {authMode === 'login'
                    ? 'Enter your approved dealership email and password'
                    : 'Register for wholesale pricing (admin activation required)'}
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-md border border-[#E2E6E3] bg-[#F7F9F7] p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMsg('');
                }}
                className={`cursor-pointer rounded px-4 py-1.5 text-[12px] font-semibold transition-colors ${
                  authMode === 'login'
                    ? 'bg-[#005829] text-white shadow-2xs'
                    : 'text-[#444444] hover:text-[#122014]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setErrorMsg('');
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded px-4 py-1.5 text-[12px] font-semibold transition-colors ${
                  authMode === 'register'
                    ? 'bg-[#005829] text-white shadow-2xs'
                    : 'text-[#444444] hover:text-[#122014]'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Register
              </button>
            </div>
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
                  Dealership Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="dealer@yourdealership.com"
                  value={loginForm.email}
                  onChange={(e) =>
                    setLoginForm({ ...loginForm, email: e.target.value })
                  }
                  className="min-h-[44px] w-full rounded-md border border-[#DADADA] px-3.5 py-2 text-[14px] text-[#122014] focus:border-[#29512F] focus:outline-none focus:ring-2 focus:ring-[#29512F]/15"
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
                    autoComplete="current-password"
                    placeholder="Enter dealer password"
                    value={loginForm.password}
                    onChange={(e) =>
                      setLoginForm({ ...loginForm, password: e.target.value })
                    }
                    className="min-h-[44px] w-full rounded-md border border-[#DADADA] px-3.5 py-2 pr-10 text-[14px] text-[#122014] focus:border-[#29512F] focus:outline-none focus:ring-2 focus:ring-[#29512F]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#69727D] hover:text-[#122014]"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 min-h-[46px] w-full cursor-pointer rounded-md bg-[#005829] py-2.5 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#29512F] disabled:opacity-60"
              >
                {submitting ? 'Authenticating...' : 'Enter Dealer Dashboard'}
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
                {submitting ? 'Submitting Registration...' : 'Create Partner Account'}
              </button>
            </form>
          )}
        </div>
      </div>

      <p className="text-center text-[12px] text-white/45">
        Tractorcanopz Wholesale Portal · Isolated B2B Partner Workspace
      </p>
    </div>
  );
}

function DealerWorkspace({
  dealerSession,
  onNavigate,
  onAddToCart,
  cartItems,
  cartCount,
  cartSubtotal,
  onUpdateQty,
  onRemoveItem,
}) {
  const {
    backendConnected,
    logoutDealer,
    fetchDealerOrders,
    getDealerPrice,
    products,
    brandOrder,
    fitmentRows,
    resolveKitForRow,
  } = useStore();

  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState('All');
  const [qtyMap, setQtyMap] = useState({});
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    setOrdersLoading(true);
    const data = await fetchDealerOrders();
    setOrders(Array.isArray(data) ? data : []);
    setOrdersLoading(false);
  }, [fetchDealerOrders]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const discountPct = Number(dealerSession.discountPercent || 20);

  const pricedProducts = useMemo(
    () => products.filter((p) => p.salePrice !== null && Number(p.salePrice) > 0),
    [products]
  );

  const filteredCatalog = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    return pricedProducts.filter((p) => {
      if (brandFilter !== 'All' && p.brand !== brandFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [pricedProducts, brandFilter, globalQuery]);

  const filteredFitment = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    return fitmentRows
      .filter((r) => {
        if (brandFilter !== 'All' && r.brand !== brandFilter) return false;
        if (!q) return true;
        return (
          r.model.toLowerCase().includes(q) ||
          r.brand.toLowerCase().includes(q) ||
          r.series.toLowerCase().includes(q) ||
          (r.kit_sku || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 80);
  }, [fitmentRows, brandFilter, globalQuery]);

  const filteredOrders = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (ord) =>
        (ord.order_id || '').toLowerCase().includes(q) ||
        (ord.status || '').toLowerCase().includes(q) ||
        (ord.items || []).some((i) => (i.name || '').toLowerCase().includes(q))
    );
  }, [orders, globalQuery]);

  const activeMeta =
    DEALER_TABS.find((t) => t.id === activeTab) || DEALER_TABS[0];

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setMobileNavOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#122014] text-white">
      <div>
        {/* Brand Block */}
        <div className="border-b border-white/10 px-4 py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="rounded-md bg-white px-2.5 py-1.5 shadow-xs">
              <BrandLogo className="w-[132px]" />
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="cursor-pointer rounded p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close portal menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-[0.14em] text-[#86EFAC]">
              Partner Portal
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                backendConnected
                  ? 'bg-[#005829] text-[#BBF7D0]'
                  : 'bg-amber-600/80 text-white'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendConnected ? 'bg-[#4ADE80]' : 'bg-amber-200'
                }`}
              />
              {backendConnected ? 'Live' : 'Offline'}
            </span>
          </div>
        </div>

        {/* Active Dealership Tier Card */}
        <div className="mx-3 mt-4 rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="truncate text-[13px] font-semibold text-white">
            {dealerSession.dealershipName}
          </div>
          <div className="truncate text-[11px] text-white/65">
            {dealerSession.contactName} · {dealerSession.email}
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="rounded bg-[#005829] px-2 py-0.5 text-[11px] font-bold text-[#BBF7D0]">
              {discountPct}% OFF MSRP
            </span>
            <span className="rounded border border-white/15 bg-black/30 px-2 py-0.5 text-[11px] font-semibold text-white/90">
              {dealerSession.paymentTerms || 'NET-30'}
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 px-3 py-5" aria-label="Dealer portal navigation">
          {DEALER_TABS.map((tab) => {
            const Icon = tab.Icon;
            const active = activeTab === tab.id;
            const countBadge =
              tab.id === 'catalog'
                ? pricedProducts.length
                : tab.id === 'fitment'
                ? fitmentRows.length
                : tab.id === 'orders'
                ? orders.length
                : tab.id === 'cart'
                ? cartCount
                : null;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-[#005829] text-white shadow-xs'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </span>
                {countBadge !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white/10 text-white/70'
                    }`}
                  >
                    {countBadge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Footer Actions */}
      <div className="space-y-1.5 border-t border-white/10 p-3 text-[12px]">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-white/80 hover:bg-white/10 hover:text-white"
        >
          <span>View Public Storefront</span>
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={logoutDealer}
          className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-red-300 hover:bg-red-500/15 hover:text-red-200"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[#F3F5F4] text-[#122014]">
      {/* Desktop Left Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[262px] shrink-0 overflow-y-auto lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/60"
          />
          <aside className="relative z-10 h-full w-[275px] overflow-y-auto shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Workspace Header */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E6E3] bg-white px-5 py-3.5 shadow-2xs lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="cursor-pointer rounded-md border border-[#E2E6E3] p-2 text-[#122014] hover:bg-[#F5F7F5] lg:hidden"
              aria-label="Open dealer menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-poppins-serif text-[20px] font-semibold leading-tight text-[#122014]">
                {activeMeta.label}
              </h1>
              <p className="hidden text-[12px] text-[#69727D] sm:block">
                {activeMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {activeTab !== 'overview' && activeTab !== 'cart' && (
              <div className="relative hidden sm:block">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#69727D]" />
                <input
                  type="text"
                  placeholder="Filter SKUs, models, or orders..."
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  className="w-56 rounded-md border border-[#DADADA] bg-[#FAFBF9] py-1.5 pl-8 pr-3 text-[13px] focus:border-[#29512F] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() =>
                cartCount > 0 ? onNavigate('checkout') : setActiveTab('catalog')
              }
              className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#005829] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#29512F]"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span>
                PO Cart ({cartCount}) · ${cartSubtotal.toFixed(2)}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-lg border border-[#E2E6E3] bg-white p-5 shadow-2xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                    Partner Discount Tier
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-[28px] font-bold text-[#005829]">
                      {discountPct}% OFF
                    </span>
                    <span className="text-[12px] text-[#69727D]">MSRP</span>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E2E6E3] bg-white p-5 shadow-2xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                    Billing Terms
                  </div>
                  <div className="mt-2 text-[28px] font-bold text-[#122014]">
                    {dealerSession.paymentTerms || 'NET-30'}
                  </div>
                </div>

                <div className="rounded-lg border border-[#E2E6E3] bg-white p-5 shadow-2xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                    Wholesale SKUs Active
                  </div>
                  <div className="mt-2 text-[28px] font-bold text-[#122014]">
                    {pricedProducts.length}
                  </div>
                </div>

                <div className="rounded-lg border border-[#E2E6E3] bg-white p-5 shadow-2xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                    Submitted PO Orders
                  </div>
                  <div className="mt-2 text-[28px] font-bold text-[#122014]">
                    {orders.length}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                      Quick Actions
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('catalog')}
                      className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-4 text-left transition-colors hover:border-[#29512F] hover:bg-[#F3F8F3]"
                    >
                      <div>
                        <div className="text-[14px] font-semibold text-[#122014]">
                          Quick-Order Wholesale SKUs
                        </div>
                        <div className="mt-0.5 text-[12px] text-[#69727D]">
                          Browse all {pricedProducts.length} net-priced units
                        </div>
                      </div>
                      <Package className="h-5 w-5 text-[#005829]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('fitment')}
                      className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-4 text-left transition-colors hover:border-[#29512F] hover:bg-[#F3F8F3]"
                    >
                      <div>
                        <div className="text-[14px] font-semibold text-[#122014]">
                          Match Tractor Model Kit
                        </div>
                        <div className="mt-0.5 text-[12px] text-[#69727D]">
                          Search {fitmentRows.length} ROPS fitment rows
                        </div>
                      </div>
                      <Compass className="h-5 w-5 text-[#005829]" />
                    </button>
                  </div>
                </div>

                <div className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs lg:col-span-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                      Recent PO Orders
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="cursor-pointer text-[12px] font-semibold text-[#005829] hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="rounded bg-[#FAFBF9] p-4 text-[13px] text-[#69727D]">
                      No wholesale orders submitted yet under {dealerSession.email}.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EEF1EE]">
                      {orders.slice(0, 4).map((ord) => (
                        <div key={ord.order_id} className="flex items-center justify-between py-2.5 text-[13px]">
                          <div>
                            <div className="font-mono font-bold text-[#29512F]">
                              #{ord.order_id}
                            </div>
                            <div className="text-[11px] text-[#69727D]">
                              {new Date(ord.created_at).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-[#122014]">
                              ${Number(ord.total).toFixed(2)}
                            </div>
                            <div className="text-[11px] uppercase text-[#005829]">
                              {ord.status}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* WHOLESALE CATALOG TAB */}
          {activeTab === 'catalog' && (
            <section className="rounded-lg border border-[#E2E6E3] bg-white shadow-2xs">
              <div className="flex flex-col gap-3 border-b border-[#EEF1EE] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                    Wholesale Quick-Order Matrix ({filteredCatalog.length})
                  </h2>
                  <p className="text-[12px] text-[#69727D]">
                    Partner pricing reflects your {discountPct}% discount automatically.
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
                  <div className="relative sm:hidden">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#69727D]" />
                    <input
                      type="text"
                      placeholder="Search SKU or model..."
                      value={globalQuery}
                      onChange={(e) => setGlobalQuery(e.target.value)}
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
                      <th className="px-5 py-3 text-right">Add to PO</th>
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
                                <div className="font-semibold text-[#122014]">
                                  {prod.name}
                                </div>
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
                              Add
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* FITMENT LOOKUP TAB */}
          {activeTab === 'fitment' && (
            <section className="rounded-lg border border-[#E2E6E3] bg-white shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF1EE] px-6 py-4">
                <div>
                  <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                    ROPS Fitment &amp; Kit Lookup ({filteredFitment.length})
                  </h2>
                  <p className="text-[12px] text-[#69727D]">
                    Search tractor models and add matched canopy + bracket kits at wholesale rate.
                  </p>
                </div>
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
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead className="bg-[#F7F9F7] text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                    <tr>
                      <th className="px-5 py-3">Brand / Model</th>
                      <th className="px-4 py-3">ROPS Profile</th>
                      <th className="px-4 py-3">Kit SKU</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Dealer Net</th>
                      <th className="px-5 py-3 text-right">Order Kit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1EE]">
                    {filteredFitment.map((row) => {
                      const kit = resolveKitForRow(row);
                      const netKitPrice = kit?.price ? getDealerPrice(kit.price) : 0;
                      const verified = row.fitment_verified === 'Yes';
                      return (
                        <tr key={row.id} className="hover:bg-[#FAFBF9]">
                          <td className="px-5 py-2.5">
                            <div className="font-semibold text-[#122014]">
                              {row.brand} {row.model}
                            </div>
                            <div className="text-[11px] text-[#69727D]">
                              {row.series} · {row.year_start}–{row.year_end}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-[12px] text-[#444444]">
                            {row.rops_profile}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[12px] text-[#29512F]">
                            {row.kit_sku}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                verified
                                  ? 'bg-[#E6F4EA] text-[#005829]'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {verified ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3" /> Verified
                                </>
                              ) : (
                                'Verify Req.'
                              )}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-bold text-[#005829]">
                            {netKitPrice > 0 ? `$${Number(netKitPrice).toFixed(2)}` : 'Quote'}
                          </td>
                          <td className="px-5 py-2.5 text-right">
                            {verified && kit?.price > 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onAddToCart(
                                    {
                                      id: `${kit.sku}--${slugify(row.model)}`,
                                      kitSku: kit.sku,
                                      fitmentRowId: row.id,
                                      name: kit.title,
                                      brand: row.brand,
                                      category: 'Canopies',
                                      salePrice: kit.price,
                                      regularPrice: kit.price,
                                      image: kit.image,
                                      fitmentContext: `${row.brand} ${row.model} (Dealer ${discountPct}% off)`,
                                    },
                                    1
                                  )
                                }
                                className="inline-flex cursor-pointer items-center gap-1 rounded bg-[#005829] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#29512F]"
                              >
                                <Plus className="h-3 w-3" /> Add Kit
                              </button>
                            ) : (
                              <span className="text-[11px] text-[#69727D]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                  Submitted Purchase Orders ({filteredOrders.length})
                </h2>
                <button
                  type="button"
                  onClick={loadOrders}
                  disabled={ordersLoading}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DADADA] px-3 py-1.5 text-[12px] font-semibold text-[#122014] hover:border-[#29512F]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              {filteredOrders.length === 0 ? (
                <p className="rounded-md bg-[#FAFBF9] p-5 text-[13px] text-[#69727D]">
                  No orders placed under {dealerSession.email} yet.
                </p>
              ) : (
                <div className="divide-y divide-[#EEF1EE]">
                  {filteredOrders.map((ord) => (
                    <div key={ord.order_id} className="py-4 text-[13px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-[#29512F]">
                            #{ord.order_id}
                          </span>
                          <span className="ml-2 text-[#69727D]">
                            {new Date(ord.created_at).toLocaleString()}
                          </span>
                        </div>
                        <span className="rounded-full bg-[#E6F4EA] px-3 py-0.5 text-[12px] font-bold uppercase text-[#005829]">
                          ${Number(ord.total).toFixed(2)} · {ord.status}
                        </span>
                      </div>
                      <div className="mt-1.5 text-[12px] text-[#444444]">
                        {(ord.items || [])
                          .map((i) => `${i.quantity}× ${i.name}`)
                          .join(', ')}
                      </div>
                      {ord.order_note && (
                        <div className="mt-1 text-[11px] text-[#69727D]">
                          Note: {ord.order_note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* PO CART TAB */}
          {activeTab === 'cart' && (
            <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF1EE] pb-4">
                <div>
                  <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                    Active Purchase Order Cart ({cartCount} items)
                  </h2>
                  <p className="text-[12px] text-[#69727D]">
                    {dealerSession.paymentTerms || 'NET-30'} partner invoicing enabled at checkout.
                  </p>
                </div>
                {cartCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate('checkout')}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#005829] px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-[#29512F]"
                  >
                    <span>Proceed to PO Checkout</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              {cartItems.length === 0 ? (
                <div className="rounded-md bg-[#FAFBF9] p-8 text-center">
                  <ShoppingCart className="mx-auto mb-2 h-8 w-8 text-[#69727D]" />
                  <p className="text-[14px] text-[#444444]">
                    Your wholesale PO cart is empty.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('catalog')}
                    className="mt-3 cursor-pointer rounded-md bg-[#005829] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#29512F]"
                  >
                    Browse Wholesale Catalog
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="divide-y divide-[#EEF1EE]">
                    {cartItems.map((item) => (
                      <div
                        key={item.product.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-3 text-[13px]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-[#122014]">
                            {item.product.name}
                          </div>
                          {item.product.fitmentContext && (
                            <div className="text-[11px] text-[#29512F]">
                              {item.product.fitmentContext}
                            </div>
                          )}
                          <div className="text-[12px] text-[#69727D]">
                            ${Number(item.product.salePrice).toFixed(2)} each
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="inline-flex items-center rounded border border-[#DADADA]">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQty?.(item.product.id, item.quantity - 1)
                              }
                              className="cursor-pointer p-1.5 hover:bg-[#F5F7F5]"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[30px] text-center font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQty?.(item.product.id, item.quantity + 1)
                              }
                              className="cursor-pointer p-1.5 hover:bg-[#F5F7F5]"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="w-24 text-right font-bold text-[#122014]">
                            ${(Number(item.product.salePrice) * item.quantity).toFixed(2)}
                          </div>

                          <button
                            type="button"
                            onClick={() => onRemoveItem?.(item.product.id)}
                            className="cursor-pointer p-1 text-[#69727D] hover:text-[#DC2626]"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E6E3] pt-4">
                    <div className="text-[14px]">
                      Wholesale Subtotal:{' '}
                      <strong className="text-[18px] text-[#005829]">
                        ${cartSubtotal.toFixed(2)}
                      </strong>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('checkout')}
                      className="cursor-pointer rounded-md bg-[#005829] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#29512F]"
                    >
                      Submit PO / Checkout →
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default function DealerPortalPage({
  onNavigate,
  onAddToCart,
  cartItems = [],
  cartCount = 0,
  cartSubtotal = 0,
  onUpdateQty,
  onRemoveItem,
}) {
  const {
    dealerSession,
    sessionVerified,
    backendConnected,
    loginDealer,
    registerDealer,
  } = useStore();

  if (dealerSession && !sessionVerified) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0E1810] text-sm font-medium text-white/80">
        Verifying dealer session...
      </div>
    );
  }

  if (!dealerSession) {
    return (
      <DealerAuthView
        backendConnected={backendConnected}
        onBackToStore={() => onNavigate('home')}
        onOpenApplication={() => onNavigate('become-a-dealer')}
        onLogin={loginDealer}
        onRegister={registerDealer}
      />
    );
  }

  return (
    <DealerWorkspace
      dealerSession={dealerSession}
      onNavigate={onNavigate}
      onAddToCart={onAddToCart}
      cartItems={cartItems}
      cartCount={cartCount}
      cartSubtotal={cartSubtotal}
      onUpdateQty={onUpdateQty}
      onRemoveItem={onRemoveItem}
    />
  );
}
