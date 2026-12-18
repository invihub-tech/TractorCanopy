import React, { useEffect, useMemo, useState } from 'react';
import { Check, Edit3, Plus, Search, Sliders, Trash2, Wrench, X } from 'lucide-react';

function KitSkuCard({ kit, onSave, onDelete }) {
  const [price, setPrice] = useState(String(kit.price ?? 0));
  const [leadDays, setLeadDays] = useState(String(kit.leadTimeDays ?? 3));
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  useEffect(() => {
    setPrice(String(kit.price ?? 0));
    setLeadDays(String(kit.leadTimeDays ?? 3));
  }, [kit.price, kit.leadTimeDays]);

  const isDirty =
    Number(price) !== Number(kit.price) || Number(leadDays) !== Number(kit.leadTimeDays);

  const commitSave = async () => {
    if (!isDirty || saving) return;
    const nextPrice = Number(price);
    const nextLead = Number(leadDays);
    if (!Number.isFinite(nextPrice) || !Number.isFinite(nextLead)) return;
    setSaving(true);
    try {
      await onSave(kit.sku, { price: nextPrice, leadTimeDays: nextLead });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-lg border border-[#E2E6E3] bg-[#FAFBF9] p-4 text-[13px]">
      <div className="flex items-center justify-between gap-2">
        <div className="font-mono text-[13px] font-bold text-[#29512F]">{kit.sku}</div>
        <div className="flex items-center gap-1.5">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EA] px-2 py-0.5 text-[10px] font-bold text-[#005829]">
              <Check className="h-3 w-3" /> Saved
            </span>
          )}
          {onDelete && (
            confirmDel ? (
              <span className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onDelete(kit.sku)}
                  className="cursor-pointer rounded bg-[#DC2626] px-2 py-0.5 text-[10px] font-semibold text-white"
                >
                  Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDel(false)}
                  className="cursor-pointer rounded border border-[#DADADA] px-1.5 py-0.5 text-[10px]"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDel(true)}
                className="cursor-pointer rounded p-1 text-[#69727D] hover:text-[#DC2626]"
                title={`Delete ${kit.sku}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )
          )}
        </div>
      </div>
      <div className="mt-0.5 truncate font-medium text-[#122014]">{kit.title}</div>
      <div className="mt-1 text-[11px] text-[#69727D]">
        {kit.topLabel} · {kit.bracketLabel}
      </div>
      <div className="mt-3 flex items-end gap-2.5 border-t border-[#EAEAEA] pt-3">
        <div className="flex-1">
          <label className="mb-0.5 block text-[11px] font-semibold text-[#69727D]">
            Price ($)
          </label>
          <input
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            onBlur={commitSave}
            className="w-full rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[13px]"
          />
        </div>
        <div className="w-20">
          <label className="mb-0.5 block text-[11px] font-semibold text-[#69727D]">
            Lead Days
          </label>
          <input
            type="number"
            min={1}
            value={leadDays}
            onChange={(e) => setLeadDays(e.target.value)}
            onBlur={commitSave}
            className="w-full rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[13px]"
          />
        </div>
        {isDirty && (
          <button
            type="button"
            disabled={saving}
            onClick={commitSave}
            className="cursor-pointer rounded bg-[#005829] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#29512F] disabled:opacity-60"
          >
            {saving ? '...' : 'Save'}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Dual-subtab Fitment Matrix & Kit SKU Pricing workspace.
 */
export default function FitmentManager({
  store,
  onNotify,
  initialBrandFilter = 'All',
  globalQuery = '',
}) {
  const [subTab, setSubTab] = useState('matrix');
  const [fitBrandFilter, setFitBrandFilter] = useState(initialBrandFilter);
  const [verifiedFilter, setVerifiedFilter] = useState('all');
  const [fitSearch, setFitSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [editingRowId, setEditingRowId] = useState(null);
  const [editRowDraft, setEditRowDraft] = useState(null);
  const [newKitForm, setNewKitForm] = useState({
    sku: '',
    title: '',
    topLabel: 'Large Aluminum Top',
    bracketLabel: 'Top Mount Standard Bracket',
    price: '459.27',
    leadTimeDays: '3',
  });

  useEffect(() => {
    setFitBrandFilter(initialBrandFilter);
  }, [initialBrandFilter]);

  const [newFitForm, setNewFitForm] = useState({
    brand: store.brandOrder[0] || 'Kubota',
    series: 'Standard L Series',
    model: '',
    year_start: '2024',
    year_end: 'present',
    tractor_type: 'Compact',
    rops_profile: '3x2 Rectangular',
    rops_angle: 'Standard',
    canopy_product: 'Top Mount',
    top_size: 'Large',
    top_color_default: 'Orange',
    bracket_profile: 'Top Mount Standard',
    kit_sku: Object.keys(store.kitMetadata)[0] || 'KIT-TM-LRG-ORG-STD',
    kit_price: '459.27',
    fitment_verified: 'Yes',
    status: 'Active',
    notes: '',
  });

  const effectiveQuery = (fitSearch || globalQuery).trim().toLowerCase();

  const filteredRows = useMemo(() => {
    return store.fitmentRows.filter((r) => {
      if (fitBrandFilter !== 'All' && r.brand !== fitBrandFilter) return false;
      if (verifiedFilter === 'yes' && r.fitment_verified !== 'Yes') return false;
      if (verifiedFilter === 'no' && r.fitment_verified === 'Yes') return false;
      if (!effectiveQuery) return true;
      return (
        r.model.toLowerCase().includes(effectiveQuery) ||
        r.series.toLowerCase().includes(effectiveQuery) ||
        r.kit_sku.toLowerCase().includes(effectiveQuery) ||
        r.brand.toLowerCase().includes(effectiveQuery)
      );
    });
  }, [store.fitmentRows, fitBrandFilter, verifiedFilter, effectiveQuery]);

  const handleAddFitmentModel = async (e) => {
    e.preventDefault();
    if (!newFitForm.model.trim()) return;
    await store.addFitmentRow(newFitForm);
    onNotify(`Added ${newFitForm.brand} ${newFitForm.model.trim()} to fitment matrix.`);
    setNewFitForm((prev) => ({ ...prev, model: '', notes: '' }));
  };

  return (
    <div className="space-y-6">
      {/* Subtab Bar */}
      <div className="inline-flex rounded-lg border border-[#E2E6E3] bg-white p-1 shadow-2xs">
        <button
          type="button"
          onClick={() => setSubTab('matrix')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-[13px] font-semibold transition-colors ${
            subTab === 'matrix'
              ? 'bg-[#29512F] text-white'
              : 'text-[#444444] hover:bg-[#F5F7F5]'
          }`}
        >
          <Wrench className="h-4 w-4" />
          Tractor Fitment Matrix ({store.fitmentRows.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('kits')}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-[13px] font-semibold transition-colors ${
            subTab === 'kits'
              ? 'bg-[#29512F] text-white'
              : 'text-[#444444] hover:bg-[#F5F7F5]'
          }`}
        >
          <Sliders className="h-4 w-4" />
          Kit SKUs &amp; Lead Times ({Object.keys(store.kitMetadata).length})
        </button>
      </div>

      {subTab === 'matrix' ? (
        <div className="space-y-6">
          {/* Add Model Quick Form */}
          <form
            onSubmit={handleAddFitmentModel}
            className="rounded-lg border border-[#E2E6E3] bg-white p-5 shadow-2xs"
          >
            <h2 className="font-poppins-serif mb-3 text-[17px] font-semibold text-[#122014]">
              Add Tractor / Mower Model to Fitment Database
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <select
                value={newFitForm.brand}
                onChange={(e) => setNewFitForm({ ...newFitForm, brand: e.target.value })}
                className="rounded-md border border-[#DADADA] bg-white px-2.5 py-2 text-[13px]"
              >
                {store.brandOrder.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Series (e.g. L Series)"
                value={newFitForm.series}
                onChange={(e) => setNewFitForm({ ...newFitForm, series: e.target.value })}
                className="rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
              />
              <input
                type="text"
                required
                placeholder="Model (e.g. L3902) *"
                value={newFitForm.model}
                onChange={(e) => setNewFitForm({ ...newFitForm, model: e.target.value })}
                className="rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
              />
              <input
                type="number"
                placeholder="Year Start"
                value={newFitForm.year_start}
                onChange={(e) =>
                  setNewFitForm({ ...newFitForm, year_start: e.target.value })
                }
                className="rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
              />
              <select
                value={newFitForm.kit_sku}
                onChange={(e) => {
                  const sku = e.target.value;
                  const meta = store.kitMetadata[sku];
                  setNewFitForm({
                    ...newFitForm,
                    kit_sku: sku,
                    kit_price: meta?.price ? String(meta.price) : newFitForm.kit_price,
                  });
                }}
                className="rounded-md border border-[#DADADA] bg-white px-2.5 py-2 text-[13px]"
              >
                {Object.keys(store.kitMetadata).map((sku) => (
                  <option key={sku} value={sku}>
                    {sku}
                  </option>
                ))}
              </select>
              <select
                value={newFitForm.fitment_verified}
                onChange={(e) =>
                  setNewFitForm({ ...newFitForm, fitment_verified: e.target.value })
                }
                aria-label="Initial verification status"
                className="rounded-md border border-[#DADADA] bg-white px-2.5 py-2 text-[13px]"
              >
                <option value="Yes">Verified (Ship Ready)</option>
                <option value="No">Needs Verification</option>
              </select>
              <button
                type="submit"
                className="col-span-2 inline-flex cursor-pointer items-center justify-center gap-1 rounded-md bg-[#005829] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#29512F] sm:col-span-1 lg:col-span-6"
              >
                <Plus className="h-4 w-4" /> Add Model to Fitment Matrix
              </button>
            </div>
          </form>

          {/* Matrix Table */}
          <div className="rounded-lg border border-[#E2E6E3] bg-white shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF1EE] px-6 py-4">
              <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                Fitment Rows ({filteredRows.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <select
                  value={fitBrandFilter}
                  onChange={(e) => setFitBrandFilter(e.target.value)}
                  className="rounded-md border border-[#DADADA] bg-white px-3 py-1.5 text-[13px]"
                >
                  <option value="All">All Brands</option>
                  {store.brandOrder.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <select
                  value={verifiedFilter}
                  onChange={(e) => setVerifiedFilter(e.target.value)}
                  className="rounded-md border border-[#DADADA] bg-white px-3 py-1.5 text-[13px]"
                >
                  <option value="all">All Status</option>
                  <option value="yes">Verified Only</option>
                  <option value="no">Needs Verification</option>
                </select>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#69727D]" />
                  <input
                    type="text"
                    placeholder="Search model or SKU..."
                    value={fitSearch}
                    onChange={(e) => setFitSearch(e.target.value)}
                    className="rounded-md border border-[#DADADA] py-1.5 pl-8 pr-3 text-[13px]"
                  />
                </div>
              </div>
            </div>

            <div className="max-h-[520px] overflow-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead className="sticky top-0 bg-[#F7F9F7] text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                  <tr>
                    <th className="px-5 py-3">Brand</th>
                    <th className="px-4 py-3">Series</th>
                    <th className="px-4 py-3">Model</th>
                    <th className="px-4 py-3">Years</th>
                    <th className="px-4 py-3">ROPS Profile</th>
                    <th className="px-4 py-3">Kit SKU</th>
                    <th className="px-4 py-3">Verified</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EE]">
                  {filteredRows.slice(0, 150).map((r) => {
                    const isEditing = editingRowId === r.id && editRowDraft;
                    return (
                      <tr key={r.id} className="hover:bg-[#FAFBF9]">
                        <td className="px-5 py-2.5 font-medium text-[#122014]">{r.brand}</td>
                        <td className="px-4 py-2.5 text-[#444444]">{r.series}</td>
                        <td className="px-4 py-2.5 font-semibold text-[#122014]">{r.model}</td>
                        <td className="px-4 py-2.5 text-[#444444]">
                          {r.year_start}–{r.year_end}
                        </td>
                        <td className="px-4 py-2.5 text-[12px] text-[#69727D]">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editRowDraft.rops_profile}
                              onChange={(e) =>
                                setEditRowDraft({
                                  ...editRowDraft,
                                  rops_profile: e.target.value,
                                })
                              }
                              className="w-36 rounded border border-[#DADADA] bg-white px-2 py-1 text-[12px]"
                            />
                          ) : (
                            r.rops_profile
                          )}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[12px] text-[#29512F]">
                          {isEditing ? (
                            <div className="flex flex-col gap-1">
                              <select
                                value={editRowDraft.kit_sku}
                                onChange={(e) => {
                                  const sku = e.target.value;
                                  const meta = store.kitMetadata[sku];
                                  setEditRowDraft({
                                    ...editRowDraft,
                                    kit_sku: sku,
                                    kit_price: meta?.price ?? editRowDraft.kit_price,
                                  });
                                }}
                                className="rounded border border-[#DADADA] bg-white px-2 py-1 text-[11px]"
                              >
                                {Object.keys(store.kitMetadata).map((sku) => (
                                  <option key={sku} value={sku}>
                                    {sku}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                step="0.01"
                                value={editRowDraft.kit_price}
                                onChange={(e) =>
                                  setEditRowDraft({
                                    ...editRowDraft,
                                    kit_price: e.target.value,
                                  })
                                }
                                placeholder="Override $"
                                className="w-28 rounded border border-[#DADADA] bg-white px-2 py-0.5 text-[11px]"
                              />
                            </div>
                          ) : (
                            <div>
                              <div>{r.kit_sku}</div>
                              {Number(r.kit_price) > 0 && (
                                <div className="text-[11px] font-sans text-[#69727D]">
                                  ${Number(r.kit_price).toFixed(2)}
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={async () => {
                              const nextVerified = r.fitment_verified === 'Yes' ? 'No' : 'Yes';
                              await store.updateFitmentRow(r.id, {
                                fitment_verified: nextVerified,
                              });
                              onNotify(
                                `${r.brand} ${r.model} marked ${
                                  nextVerified === 'Yes' ? 'Verified' : 'Needs Verification'
                                }.`
                              );
                            }}
                            className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              r.fitment_verified === 'Yes'
                                ? 'bg-[#E6F4EA] text-[#005829]'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {r.fitment_verified === 'Yes' ? 'Verified' : 'Verify?'}
                          </button>
                          {r.verified_date && (
                            <div className="mt-0.5 text-[10px] text-[#69727D]">
                              {r.verified_date}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-2.5 text-right">
                          {isEditing ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  await store.updateFitmentRow(r.id, {
                                    rops_profile: editRowDraft.rops_profile,
                                    kit_sku: editRowDraft.kit_sku,
                                    kit_price: Number(editRowDraft.kit_price || 0),
                                  });
                                  setEditingRowId(null);
                                  setEditRowDraft(null);
                                  onNotify(`Updated ${r.brand} ${r.model} fitment & kit.`);
                                }}
                                className="cursor-pointer rounded bg-[#005829] px-2 py-1 text-[11px] font-semibold text-white"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRowId(null);
                                  setEditRowDraft(null);
                                }}
                                className="cursor-pointer rounded border border-[#DADADA] p-1 text-[#69727D]"
                                title="Cancel edit"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </span>
                          ) : confirmDeleteId === r.id ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  await store.deleteFitmentRow(r.id);
                                  setConfirmDeleteId(null);
                                  onNotify(`Deleted ${r.brand} ${r.model}.`);
                                }}
                                className="cursor-pointer rounded bg-[#DC2626] px-2 py-0.5 text-[11px] font-semibold text-white"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="cursor-pointer rounded border border-[#DADADA] px-2 py-0.5 text-[11px]"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRowId(r.id);
                                  setEditRowDraft({
                                    rops_profile: r.rops_profile || '',
                                    kit_sku: r.kit_sku || '',
                                    kit_price: r.kit_price ?? '',
                                  });
                                }}
                                className="cursor-pointer rounded border border-[#E2E6E3] p-1 text-[#444444] hover:border-[#29512F] hover:text-[#29512F]"
                                title="Edit ROPS & Kit"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(r.id)}
                                className="cursor-pointer rounded border border-[#E2E6E3] p-1 text-[#69727D] hover:border-red-300 hover:text-[#DC2626]"
                                title="Delete fitment row"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredRows.length > 150 && (
              <p className="border-t border-[#EEF1EE] px-6 py-3 text-[12px] text-[#69727D]">
                Showing first 150 of {filteredRows.length} matching rows. Narrow filters above to view specific models.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newKitForm.sku.trim() || !newKitForm.title.trim()) return;
              try {
                await store.addKitMetadata(newKitForm);
                onNotify(`Created Kit SKU "${newKitForm.sku.trim().toUpperCase()}".`);
                setNewKitForm({
                  sku: '',
                  title: '',
                  topLabel: 'Large Aluminum Top',
                  bracketLabel: 'Top Mount Standard Bracket',
                  price: '459.27',
                  leadTimeDays: '3',
                });
              } catch (err) {
                onNotify(err.message || 'Could not create Kit SKU.');
              }
            }}
            className="rounded-lg border border-[#E2E6E3] bg-white p-5 shadow-2xs"
          >
            <h2 className="font-poppins-serif mb-3 text-[16px] font-semibold text-[#122014]">
              Add New Kit SKU
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
              <input
                type="text"
                required
                placeholder="SKU (e.g. KIT-TM-XL-GRN) *"
                value={newKitForm.sku}
                onChange={(e) => setNewKitForm({ ...newKitForm, sku: e.target.value })}
                className="rounded-md border border-[#DADADA] px-2.5 py-2 font-mono text-[12px] uppercase"
              />
              <input
                type="text"
                required
                placeholder="Kit Title *"
                value={newKitForm.title}
                onChange={(e) => setNewKitForm({ ...newKitForm, title: e.target.value })}
                className="rounded-md border border-[#DADADA] px-2.5 py-2 text-[12px] lg:col-span-2"
              />
              <input
                type="number"
                step="0.01"
                placeholder="Price ($)"
                value={newKitForm.price}
                onChange={(e) => setNewKitForm({ ...newKitForm, price: e.target.value })}
                className="rounded-md border border-[#DADADA] px-2.5 py-2 text-[12px]"
              />
              <input
                type="number"
                min={1}
                placeholder="Lead Days"
                value={newKitForm.leadTimeDays}
                onChange={(e) =>
                  setNewKitForm({ ...newKitForm, leadTimeDays: e.target.value })
                }
                className="rounded-md border border-[#DADADA] px-2.5 py-2 text-[12px]"
              />
              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-md bg-[#005829] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#29512F]"
              >
                <Plus className="h-4 w-4" /> Add Kit
              </button>
            </div>
          </form>

          <div className="rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs">
            <div className="mb-4">
              <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
                Kit SKU Pricing &amp; Dispatch Lead Times
              </h2>
              <p className="text-[12px] text-[#69727D]">
                Edits save cleanly and update the 3-Step Fitment Selector &amp; Model Pages.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Object.values(store.kitMetadata).map((kit) => (
                <KitSkuCard
                  key={kit.sku}
                  kit={kit}
                  onSave={async (sku, patch) => {
                    await store.updateKitMetadata(sku, patch);
                    onNotify(`Saved ${sku} pricing & lead time.`);
                  }}
                  onDelete={async (sku) => {
                    try {
                      await store.deleteKitMetadata(sku);
                      onNotify(`Deleted Kit SKU "${sku}".`);
                    } catch (err) {
                      onNotify(err.message || `Cannot delete ${sku}.`);
                    }
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
