import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './BrandVisuals';
import { ADMIN_NAV_GROUPS } from './admin/adminConstants';
import AdminLoginView from './admin/AdminLoginView';
import AdminOverviewSection from './admin/AdminOverviewSection';
import {
  BrandsManager,
  CategoriesManager,
  ProductsManager,
} from './admin/CatalogManagers';
import FitmentManager from './admin/FitmentManager';
import {
  DealersManager,
  OperationsInbox,
  SiteContentCMS,
} from './admin/OperationsAndContent';

function AdminWorkspace({ onNavigate, store }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [fitBrandFilter, setFitBrandFilter] = useState('All');
  const [bannerMsg, setBannerMsg] = useState('');
  const [inboxData, setInboxData] = useState({
    submissions: [],
    orders: [],
    analytics: [],
  });
  const [inboxLoading, setInboxLoading] = useState(false);

  const notify = useCallback((msg) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(''), 3200);
  }, []);

  const loadInbox = useCallback(async () => {
    setInboxLoading(true);
    const data = await store.fetchAdminInbox();
    setInboxData(data);
    setInboxLoading(false);
  }, [store.fetchAdminInbox]);

  useEffect(() => {
    if (store.sessionVerified && store.adminSession) {
      loadInbox();
    }
  }, [loadInbox, store.sessionVerified, store.adminSession]);

  const activeMeta = useMemo(() => {
    for (const group of ADMIN_NAV_GROUPS) {
      const found = group.items.find((i) => i.id === activeTab);
      if (found) return { ...found, groupName: group.group };
    }
    return { label: 'Overview', subtitle: '', groupName: 'Workspace' };
  }, [activeTab]);

  const badgeCounts = useMemo(
    () => ({
      brands: store.brandOrder.length,
      categories: store.categories.length,
      products: store.products.length,
      fitment: store.fitmentRows.length,
      submissions:
        (inboxData.submissions?.length || 0) + (inboxData.orders?.length || 0),
    }),
    [
      store.brandOrder.length,
      store.categories.length,
      store.products.length,
      store.fitmentRows.length,
      inboxData.submissions?.length,
      inboxData.orders?.length,
    ]
  );

  const handleExportBackup = async () => {
    const jsonPayload = await store.exportBackendJson();
    const blob = new Blob([jsonPayload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tractorcanopz-store-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Downloaded live SQLite store backup.');
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        store.importStoreJson(String(reader.result));
        notify('Imported store backup successfully.');
      } catch {
        notify('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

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
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-[0.14em] text-[#86EFAC]">
              Back Office
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                store.backendConnected
                  ? 'bg-[#005829] text-[#BBF7D0]'
                  : 'bg-amber-600/80 text-white'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  store.backendConnected ? 'bg-[#4ADE80]' : 'bg-amber-200'
                }`}
              />
              {store.backendConnected ? 'SQLite Live' : 'Local Mode'}
            </span>
          </div>
        </div>

        {/* Grouped Navigation */}
        <nav className="space-y-5 px-3 py-5" aria-label="Back office navigation">
          {ADMIN_NAV_GROUPS.map((section) => (
            <div key={section.group}>
              <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-white/45">
                {section.group}
              </div>
              <div className="space-y-1">
                {section.items.map(({ id, label, Icon }) => {
                  const active = activeTab === id;
                  const count = badgeCounts[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectTab(id)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2.5 text-left text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-[#005829] font-semibold text-white shadow-xs ring-1 ring-white/15'
                          : 'text-white/75 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{label}</span>
                      </span>
                      {typeof count === 'number' && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-white/10 text-white/75'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Account & Storefront Exit */}
      <div className="space-y-2 border-t border-white/10 p-4">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-white/20 bg-white/5 px-3 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-white/15"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View Live Storefront
        </button>

        <div className="flex items-center justify-between rounded-md bg-black/25 px-3 py-2">
          <div className="min-w-0 pr-2">
            <div className="truncate text-[12px] font-semibold text-white">
              {store.adminSession.name}
            </div>
            <div className="truncate text-[10px] text-white/60">
              {store.adminSession.email}
            </div>
          </div>
          <button
            type="button"
            onClick={store.logoutAdmin}
            title="Sign Out"
            aria-label="Sign Out"
            className="cursor-pointer rounded p-1.5 text-red-300 transition-colors hover:bg-red-500/20 hover:text-red-200"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F3F5F4] text-[#122014]">
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden w-[256px] shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen lg:overflow-y-auto">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 h-full w-[270px] overflow-y-auto shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 border-b border-[#E2E6E3] bg-white/95 backdrop-blur-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-7">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="cursor-pointer rounded-md border border-[#DADADA] p-2 text-[#122014] lg:hidden"
                aria-label="Open back office menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#69727D]">
                  <span>Back Office</span>
                  <span>/</span>
                  <span className="text-[#29512F]">{activeMeta.groupName}</span>
                </div>
                <h1 className="font-poppins-serif text-[20px] font-semibold leading-tight text-[#122014]">
                  {activeMeta.label}
                </h1>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-end gap-3">
              <div className="relative hidden w-full max-w-[300px] sm:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#69727D]" />
                <input
                  type="text"
                  placeholder={`Filter ${activeMeta.label.toLowerCase()}...`}
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  className="w-full rounded-md border border-[#DADADA] bg-[#F8FAF8] py-1.5 pl-9 pr-8 text-[13px] focus:border-[#29512F] focus:bg-white focus:outline-none"
                />
                {globalQuery && (
                  <button
                    type="button"
                    onClick={() => setGlobalQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-[#69727D] hover:text-[#122014]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <span className="hidden items-center gap-1.5 rounded-full bg-[#F1F6F2] px-3 py-1 text-[12px] font-semibold text-[#29512F] md:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5 text-[#005829]" />
                {store.adminSession.name}
              </span>
            </div>
          </div>
        </header>

        {/* Active Workspace Body */}
        <main className="w-full flex-1 p-4 sm:p-6 xl:p-8">
          {bannerMsg && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-[#005829]/30 bg-[#E6F4EA] px-4 py-3 text-[13px] font-medium text-[#005829] shadow-2xs">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {bannerMsg}
              </span>
              <button
                type="button"
                onClick={() => setBannerMsg('')}
                className="cursor-pointer text-[#005829]/70 hover:text-[#005829]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <AdminOverviewSection
              store={store}
              inboxData={inboxData}
              onSelectTab={handleSelectTab}
              onFilterFitmentBrand={(brand) => {
                setFitBrandFilter(brand);
                setActiveTab('fitment');
              }}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetDefaults={() => {
                store.resetStoreToDefaults();
                notify('Reset all storefront catalog & content data to defaults.');
              }}
            />
          )}

          {activeTab === 'brands' && (
            <BrandsManager
              store={store}
              onNotify={notify}
              onNavigate={onNavigate}
              globalQuery={globalQuery}
            />
          )}

          {activeTab === 'categories' && (
            <CategoriesManager
              store={store}
              onNotify={notify}
              globalQuery={globalQuery}
            />
          )}

          {activeTab === 'products' && (
            <ProductsManager
              store={store}
              onNotify={notify}
              globalQuery={globalQuery}
            />
          )}

          {activeTab === 'fitment' && (
            <FitmentManager
              store={store}
              onNotify={notify}
              initialBrandFilter={fitBrandFilter}
              globalQuery={globalQuery}
            />
          )}

          {activeTab === 'submissions' && (
            <OperationsInbox
              store={store}
              inboxData={inboxData}
              inboxLoading={inboxLoading}
              onRefresh={loadInbox}
              onNotify={notify}
              globalQuery={globalQuery}
            />
          )}

          {activeTab === 'site' && (
            <SiteContentCMS store={store} onNotify={notify} />
          )}

          {activeTab === 'dealers' && (
            <DealersManager
              store={store}
              onNotify={notify}
              globalQuery={globalQuery}
            />
          )}
        </main>
      </div>
    </div>
  );
}

/**
 * Auth gate rendering either the isolated AdminLoginView or AdminWorkspace.
 */
export default function AdminBackOffice({ onNavigate }) {
  const store = useStore();

  if (store.adminSession && !store.sessionVerified) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0E1810] text-sm font-medium text-white/80">
        Verifying session...
      </div>
    );
  }

  if (!store.adminSession) {
    return <AdminLoginView onBackToStore={() => onNavigate('home')} />;
  }

  return <AdminWorkspace onNavigate={onNavigate} store={store} />;
}
