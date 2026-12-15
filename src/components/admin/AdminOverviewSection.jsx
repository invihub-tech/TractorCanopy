import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Download,
  FolderTree,
  Inbox,
  Package,
  Plus,
  RotateCcw,
  ShoppingBag,
  Tag,
  Upload,
  Wrench,
} from 'lucide-react';

/**
 * Back Office Overview dashboard: KPI summary, brand fitment coverage,
 * recent orders/submissions preview, and JSON backup/reset controls.
 */
export default function AdminOverviewSection({
  store,
  inboxData,
  onSelectTab,
  onFilterFitmentBrand,
  onExportBackup,
  onImportBackup,
  onResetDefaults,
}) {
  const [confirmReset, setConfirmReset] = useState(false);

  const verifiedCount = useMemo(
    () => store.fitmentRows.filter((r) => r.fitment_verified === 'Yes').length,
    [store.fitmentRows]
  );

  const verifiedPct =
    store.fitmentRows.length > 0
      ? Math.round((verifiedCount / store.fitmentRows.length) * 100)
      : 0;

  const brandCoverage = useMemo(() => {
    return store.brandOrder
      .map((brandName) => {
        const rows = store.fitmentRows.filter((r) => r.brand === brandName);
        const verified = rows.filter((r) => r.fitment_verified === 'Yes').length;
        const cfg = store.brands[brandName];
        return {
          name: brandName,
          accentHex: cfg?.accentHex || '#29512F',
          total: rows.length,
          verified,
          pct: rows.length > 0 ? Math.round((verified / rows.length) * 100) : 0,
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [store.brandOrder, store.brands, store.fitmentRows]);

  const totalRevenue = useMemo(
    () =>
      (inboxData.orders || []).reduce(
        (sum, ord) => sum + Number(ord.total || 0),
        0
      ),
    [inboxData.orders]
  );

  const newSubCount = useMemo(
    () =>
      (inboxData.submissions || []).filter((s) => s.status === 'new').length,
    [inboxData.submissions]
  );

  const kpis = [
    {
      label: 'Active Brands',
      value: store.brandOrder.length,
      sub: `${store.brandOrder.filter((b) => store.brands[b]?.showInNav !== false).length} visible in nav`,
      Icon: Tag,
      accent: 'border-l-[#29512F]',
      tab: 'brands',
    },
    {
      label: 'Categories',
      value: store.categories.length,
      sub: `${store.categories.filter((c) => c.group === 'Canopies').length} canopy · ${store.categories.filter((c) => c.group !== 'Canopies').length} accessory`,
      Icon: FolderTree,
      accent: 'border-l-[#4D592E]',
      tab: 'categories',
    },
    {
      label: 'Catalog Products',
      value: store.products.length,
      sub: `${store.products.filter((p) => p.featuredOnHome).length} featured on home`,
      Icon: Package,
      accent: 'border-l-[#005829]',
      tab: 'products',
    },
    {
      label: 'Fitment Models',
      value: store.fitmentRows.length,
      sub: `${verifiedCount} verified (${verifiedPct}%)`,
      Icon: Wrench,
      accent: 'border-l-[#DC9A0E]',
      tab: 'fitment',
    },
    {
      label: 'Orders & Inbox',
      value: (inboxData.orders?.length || 0) + (inboxData.submissions?.length || 0),
      sub: `${inboxData.orders?.length || 0} orders ($${totalRevenue.toFixed(0)}) · ${newSubCount} new`,
      Icon: ShoppingBag,
      accent: 'border-l-[#1D4ED8]',
      tab: 'submissions',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Stat Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map(({ label, value, sub, Icon, accent, tab }) => (
          <button
            key={label}
            type="button"
            onClick={() => onSelectTab(tab)}
            className={`group flex cursor-pointer flex-col justify-between rounded-lg border border-[#E2E6E3] border-l-4 ${accent} bg-white p-5 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                {label}
              </span>
              <Icon className="h-4 w-4 text-[#69727D] transition-colors group-hover:text-[#29512F]" />
            </div>
            <div className="mt-2 text-[28px] font-bold leading-none text-[#122014]">
              {value}
            </div>
            <div className="mt-2 flex items-center justify-between text-[12px] text-[#69727D]">
              <span className="truncate">{sub}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
          </button>
        ))}
      </div>

      {/* Main Two-Column Analytical & Operations Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Brand Fitment Coverage */}
        <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-poppins-serif text-[17px] font-semibold text-[#122014]">
                Fitment Coverage by Brand
              </h2>
              <p className="text-[12px] text-[#69727D]">
                Click any brand row to filter its models in the Fitment Matrix.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3 py-1 text-[12px] font-semibold text-[#005829]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {verifiedPct}% Verified Overall
            </span>
          </div>

          <div className="space-y-3">
            {brandCoverage.slice(0, 8).map((b) => (
              <button
                key={b.name}
                type="button"
                onClick={() => onFilterFitmentBrand(b.name)}
                className="group block w-full cursor-pointer rounded-md p-2 text-left transition-colors hover:bg-[#F6F8F6]"
              >
                <div className="mb-1 flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-2 font-semibold text-[#122014]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: b.accentHex }}
                    />
                    {b.name}
                  </span>
                  <span className="text-[12px] text-[#69727D]">
                    <strong className="text-[#122014]">{b.verified}</strong> / {b.total} models ({b.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECEFEF]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(4, b.pct)}%`,
                      backgroundColor: b.accentHex,
                    }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Right Column: Quick Workflows + Recent Inbox + Backup */}
        <div className="space-y-6 lg:col-span-5">
          {/* Quick Workflows */}
          <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
            <h2 className="font-poppins-serif text-[17px] font-semibold text-[#122014]">
              Quick Actions
            </h2>
            <p className="mt-0.5 text-[12px] text-[#69727D]">
              Changes sync live to SQLite and storefront views.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {[
                { label: 'Add Brand', tab: 'brands', Icon: Plus },
                { label: 'New Category', tab: 'categories', Icon: FolderTree },
                { label: 'Add Product', tab: 'products', Icon: Package },
                { label: 'Add Tractor Fit', tab: 'fitment', Icon: Wrench },
              ].map(({ label, tab, Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => onSelectTab(tab)}
                  className="flex cursor-pointer items-center gap-2 rounded-md border border-[#DADADA] bg-[#FAFBF9] px-3.5 py-2.5 text-[13px] font-semibold text-[#122014] transition-colors hover:border-[#29512F] hover:bg-[#F1F6F2] hover:text-[#29512F]"
                >
                  <Icon className="h-4 w-4 text-[#005829]" />
                  {label}
                </button>
              ))}
            </div>
          </section>

          {/* Recent Operations Feed */}
          <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-poppins-serif flex items-center gap-2 text-[17px] font-semibold text-[#122014]">
                <Inbox className="h-4 w-4 text-[#29512F]" />
                Recent Activity
              </h2>
              <button
                type="button"
                onClick={() => onSelectTab('submissions')}
                className="cursor-pointer text-[12px] font-semibold text-[#005829] hover:underline"
              >
                View All →
              </button>
            </div>
            {(inboxData.orders?.length || 0) === 0 &&
            (inboxData.submissions?.length || 0) === 0 ? (
              <p className="rounded-md bg-[#F7F9F7] p-4 text-[13px] text-[#69727D]">
                No orders or customer fitment enquiries captured yet.
              </p>
            ) : (
              <div className="divide-y divide-[#EEF1EE] text-[13px]">
                {(inboxData.orders || []).slice(0, 2).map((ord) => (
                  <div key={ord.order_id} className="flex items-center justify-between py-2">
                    <div className="truncate pr-2">
                      <span className="font-semibold text-[#29512F]">#{ord.order_id}</span>{' '}
                      <span className="text-[#122014]">{ord.customer_name}</span>
                    </div>
                    <span className="shrink-0 font-semibold text-[#005829]">
                      ${Number(ord.total).toFixed(2)}
                    </span>
                  </div>
                ))}
                {(inboxData.submissions || []).slice(0, 3).map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between py-2">
                    <div className="truncate pr-2">
                      <span className="mr-1.5 rounded bg-[#E6F4EA] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#005829]">
                        {sub.type}
                      </span>
                      <span className="text-[#122014]">{sub.name}</span>
                    </div>
                    <span className="shrink-0 text-[11px] uppercase text-[#69727D]">
                      {sub.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Database Backup & Restore */}
          <section className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
            <h2 className="font-poppins-serif flex items-center gap-2 text-[17px] font-semibold text-[#122014]">
              <Database className="h-4 w-4 text-[#29512F]" />
              Configuration &amp; Backups
            </h2>
            <p className="mt-1 text-[12px] text-[#69727D]">
              Export or restore your full catalog, fitment matrix, and CMS copy as JSON.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#29512F] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#005829]"
              >
                <Download className="h-3.5 w-3.5" /> Export Backup
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DADADA] bg-white px-3.5 py-2 text-[12px] font-semibold text-[#122014] hover:border-[#29512F]">
                <Upload className="h-3.5 w-3.5" /> Import JSON
                <input
                  type="file"
                  accept="application/json"
                  onChange={onImportBackup}
                  className="hidden"
                />
              </label>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
                </button>
              ) : (
                <div className="mt-2 flex w-full items-center justify-between gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12px]">
                  <span className="flex items-center gap-1.5 font-medium text-red-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Reset all catalog &amp; CMS changes?
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onResetDefaults();
                        setConfirmReset(false);
                      }}
                      className="cursor-pointer rounded bg-[#DC2626] px-2.5 py-1 font-semibold text-white hover:bg-red-700"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="cursor-pointer rounded border border-[#DADADA] bg-white px-2.5 py-1 font-medium text-[#444444]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
