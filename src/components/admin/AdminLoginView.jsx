import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandLogo } from '../BrandVisuals';

/**
 * Standalone Back Office sign-in screen rendered without public storefront chrome.
 */
export default function AdminLoginView({ onBackToStore }) {
  const { loginAdmin, backendConnected } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await loginAdmin(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
    } else {
      setError('');
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#0E1810] px-6 py-8 lg:px-12">
      <div className="flex w-full items-center justify-between">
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
          {backendConnected ? 'SQLite API Online' : 'Backend Offline (Auth Required)'}
        </span>
      </div>

      <div className="mx-auto my-8 grid w-full max-w-[1160px] overflow-hidden rounded-xl border border-white/10 bg-white shadow-2xl md:grid-cols-5">
        {/* Left Brand Panel */}
        <div className="flex flex-col justify-between bg-[#152818] p-8 text-white md:col-span-2">
          <div>
            <div className="inline-flex rounded-lg bg-white px-4 py-2.5 shadow-sm">
              <BrandLogo className="w-[155px]" />
            </div>
            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#86EFAC]">
              Operations Portal
            </p>
            <h1 className="font-poppins-serif mt-2 text-[24px] font-semibold leading-snug">
              Tractorcanopz Back Office
            </h1>
            <p className="mt-3 text-[13px] leading-relaxed text-white/75">
              Central workspace for brands, product catalog, 297+ ROPS fitment rules,
              orders, and live storefront content.
            </p>
          </div>

          <div className="mt-8 space-y-2 border-t border-white/10 pt-5 text-[12px] text-white/70">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#4ADE80]" />
              <span>Role-protected JWT &amp; SQLite persistence</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 md:col-span-3 md:p-10">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E6F4EA] text-[#005829]">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-poppins-serif text-[22px] font-semibold text-[#122014]">
                Administrator Sign In
              </h2>
              <p className="text-[13px] text-[#69727D]">
                Enter credentials configured in your environment file
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-[#122014]">
                Admin Email
              </label>
              <input
                type="email"
                required
                autoComplete="username"
                placeholder="admin@tractorcanopz.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                  placeholder="Enter admin password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
              disabled={loading}
              className="mt-2 min-h-[46px] w-full cursor-pointer rounded-md bg-[#005829] py-2.5 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#29512F] disabled:opacity-60"
            >
              {loading ? 'Authenticating...' : 'Enter Back Office'}
            </button>
          </form>
        </div>
      </div>

      <p className="text-center text-[12px] text-white/45">
        Tractorcanopz Back Office · Isolated Admin Environment
      </p>
    </div>
  );
}
