import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  ExternalLink,
  LayoutGrid,
  Plus,
  Search,
  Star,
  Table,
  Trash2,
  Upload,
} from 'lucide-react';
import { PRESET_IMAGES } from './adminConstants';

/**
 * Brand directory CRUD + OEM accent swatch & nav visibility controls.
 */
export function BrandsManager({ store, onNotify, onNavigate, globalQuery = '' }) {
  const [brandForm, setBrandForm] = useState({
    name: '',
    accentHex: '#29512F',
    defaultColor: 'Black',
    tagline: '',
    logoUrl: '',
    showInNav: true,
  });
  const [editingBrandKey, setEditingBrandKey] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const brandRows = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    return store.brandOrder
      .map((brandName) => {
        const cfg = store.brands[brandName];
        if (!cfg) return null;
        const models = store.fitmentRows.filter((r) => r.brand === brandName);
        const seriesCount = new Set(models.map((r) => r.series)).size;
        return {
          ...cfg,
          modelCount: models.length,
          seriesCount,
        };
      })
      .filter(Boolean)
      .filter(
        (b) =>
          !q ||
          b.name.toLowerCase().includes(q) ||
          (b.tagline || '').toLowerCase().includes(q) ||
          (b.defaultColor || '').toLowerCase().includes(q)
      );
  }, [store.brandOrder, store.brands, store.fitmentRows, globalQuery]);

  const resetForm = () => {
    setEditingBrandKey(null);
    setBrandForm({
      name: '',
      accentHex: '#29512F',
      defaultColor: 'Black',
      tagline: '',
      logoUrl: '',
      showInNav: true,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!brandForm.name.trim()) return;
    if (editingBrandKey) {
      await store.updateBrand(editingBrandKey, {
        accentHex: brandForm.accentHex,
        defaultColor: brandForm.defaultColor,
        tagline: brandForm.tagline,
        logoUrl: brandForm.logoUrl.trim(),
        showInNav: brandForm.showInNav,
      });
      onNotify(`Updated brand "${editingBrandKey}".`);
    } else {
      await store.addBrand({
        ...brandForm,
        logoUrl: brandForm.logoUrl.trim(),
      });
      onNotify(`Added brand "${brandForm.name.trim()}" to storefront & fitment engine.`);
    }
    resetForm();
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSave}
        className="h-fit space-y-4 rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs lg:sticky lg:top-24 lg:col-span-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
            {editingBrandKey ? `Edit ${editingBrandKey}` : 'Add New Brand'}
          </h2>
          {editingBrandKey && (
            <button
              type="button"
              onClick={resetForm}
              className="cursor-pointer text-[12px] font-medium text-[#69727D] hover:text-[#122014]"
            >
              Reset
            </button>
          )}
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
            Brand Name *
          </label>
          <input
            type="text"
            required
            disabled={Boolean(editingBrandKey)}
            placeholder="e.g. Bobcat"
            value={brandForm.name}
            onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
            className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[14px] disabled:bg-[#F4F6F4]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
              OEM Accent
            </label>
            <div className="flex items-center gap-2 rounded-md border border-[#DADADA] px-2.5 py-1.5">
              <input
                type="color"
                value={brandForm.accentHex}
                onChange={(e) =>
                  setBrandForm({ ...brandForm, accentHex: e.target.value })
                }
                className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[12px] text-[#444444]">
                {brandForm.accentHex}
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
              Default Color
            </label>
            <input
              type="text"
              value={brandForm.defaultColor}
              onChange={(e) =>
                setBrandForm({ ...brandForm, defaultColor: e.target.value })
              }
              className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
            Series Tagline
          </label>
          <input
            type="text"
            placeholder="e.g. Compact & Utility Tractors"
            value={brandForm.tagline}
            onChange={(e) => setBrandForm({ ...brandForm, tagline: e.target.value })}
            className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[14px]"
          />
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
            Custom Logo Image URL (optional override)
          </label>
          <input
            type="text"
            placeholder="/assets/images/... or https://..."
            value={brandForm.logoUrl}
            onChange={(e) => setBrandForm({ ...brandForm, logoUrl: e.target.value })}
            className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-md bg-[#F7F9F7] px-3 py-2.5 text-[13px] font-medium text-[#122014]">
          <input
            type="checkbox"
            checked={brandForm.showInNav}
            onChange={(e) =>
              setBrandForm({ ...brandForm, showInNav: e.target.checked })
            }
            className="accent-[#005829]"
          />
          Display in Storefront Brands Menu
        </label>

        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#005829] py-2.5 text-[14px] font-semibold text-white hover:bg-[#29512F]"
          >
            <Plus className="h-4 w-4" />
            {editingBrandKey ? 'Save Changes' : 'Add Brand'}
          </button>
          {editingBrandKey && (
            <button
              type="button"
              onClick={resetForm}
              className="cursor-pointer rounded-md border border-[#DADADA] px-4 py-2 text-[13px] font-medium text-[#444444]"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="rounded-lg border border-[#E2E6E3] bg-white shadow-2xs lg:col-span-8">
        <div className="flex items-center justify-between border-b border-[#EEF1EE] px-6 py-4">
          <div>
            <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
              Brand Directory ({brandRows.length})
            </h2>
            <p className="text-[12px] text-[#69727D]">
              Controls storefront brand hubs, OEM accents, and header dropdown links.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-[#F7F9F7] text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
              <tr>
                <th className="px-5 py-3">Brand</th>
                <th className="px-4 py-3">Default Finish</th>
                <th className="px-4 py-3">Coverage</th>
                <th className="px-4 py-3">Menu</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1EE]">
              {brandRows.map((b) => (
                <tr key={b.name} className="hover:bg-[#FAFBF9]">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className="h-4 w-4 shrink-0 rounded-full ring-2 ring-black/10"
                        style={{ backgroundColor: b.accentHex }}
                      />
                      <div>
                        <div className="font-semibold text-[#122014]">{b.name}</div>
                        <div className="max-w-[260px] truncate text-[12px] text-[#69727D]">
                          {b.tagline || '—'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[#444444]">{b.defaultColor}</td>
                  <td className="px-4 py-3.5 text-[#444444]">
                    {b.seriesCount} series · {b.modelCount} models
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        store.updateBrand(b.name, { showInNav: b.showInNav === false })
                      }
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        b.showInNav !== false
                          ? 'bg-[#E6F4EA] text-[#005829]'
                          : 'bg-[#F0F2F0] text-[#69727D]'
                      }`}
                    >
                      {b.showInNav !== false ? 'Visible' : 'Hidden'}
                    </button>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {confirmDelete === b.name ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            store.deleteBrand(b.name);
                            setConfirmDelete(null);
                            onNotify(`Removed brand "${b.name}".`);
                          }}
                          className="cursor-pointer rounded bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(null)}
                          className="cursor-pointer rounded border border-[#DADADA] px-2 py-1 text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onNavigate('brand', { brand: b.name })}
                          title={`Open ${b.name} page`}
                          className="cursor-pointer rounded border border-[#E2E6E3] p-1.5 text-[#69727D] hover:border-[#29512F] hover:text-[#29512F]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBrandKey(b.name);
                            setBrandForm({
                              name: b.name,
                              accentHex: b.accentHex,
                              defaultColor: b.defaultColor,
                              tagline: b.tagline,
                              logoUrl: b.logoUrl || '',
                              showInNav: b.showInNav !== false,
                            });
                          }}
                          title="Edit brand"
                          className="cursor-pointer rounded border border-[#E2E6E3] p-1.5 text-[#444444] hover:border-[#29512F] hover:text-[#29512F]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(b.name)}
                          title="Delete brand"
                          className="cursor-pointer rounded border border-[#E2E6E3] p-1.5 text-[#69727D] hover:border-red-300 hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/**
 * Product category CRUD + menu group organization.
 */
export function CategoriesManager({ store, onNotify, globalQuery = '' }) {
  const [catForm, setCatForm] = useState({
    name: '',
    group: 'Accessories',
    showInNav: true,
  });
  const [editingCatId, setEditingCatId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const visibleCategories = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    return store.categories.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        (c.group || '').toLowerCase().includes(q)
    );
  }, [store.categories, globalQuery]);

  const handleSave = (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    if (editingCatId) {
      store.updateCategory(editingCatId, catForm);
      onNotify(`Updated category "${catForm.name.trim()}".`);
      setEditingCatId(null);
    } else {
      store.addCategory(catForm);
      onNotify(`Created category "${catForm.name.trim()}".`);
    }
    setCatForm({ name: '', group: 'Accessories', showInNav: true });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSave}
        className="h-fit space-y-4 rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs lg:col-span-4"
      >
        <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
          {editingCatId ? 'Edit Category' : 'Create Category'}
        </h2>
        <div>
          <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
            Category Name *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Step Plates"
            value={catForm.name}
            onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[14px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-semibold text-[#444444]">
            Department Group
          </label>
          <select
            value={catForm.group}
            onChange={(e) => setCatForm({ ...catForm, group: e.target.value })}
            className="w-full rounded-md border border-[#DADADA] bg-white px-3 py-2 text-[14px]"
          >
            <option value="Canopies">Canopies</option>
            <option value="Accessories">Accessories</option>
          </select>
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-md bg-[#F7F9F7] px-3 py-2.5 text-[13px] font-medium text-[#122014]">
          <input
            type="checkbox"
            checked={catForm.showInNav}
            onChange={(e) =>
              setCatForm({ ...catForm, showInNav: e.target.checked })
            }
            className="accent-[#005829]"
          />
          Show in Products Header Dropdown
        </label>
        <div className="flex gap-2">
          <button
            type="submit"
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#005829] py-2.5 text-[14px] font-semibold text-white hover:bg-[#29512F]"
          >
            {editingCatId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editingCatId ? 'Update Category' : 'Create Category'}
          </button>
          {editingCatId && (
            <button
              type="button"
              onClick={() => {
                setEditingCatId(null);
                setCatForm({ name: '', group: 'Accessories', showInNav: true });
              }}
              className="cursor-pointer rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="rounded-lg border border-[#E2E6E3] bg-white shadow-2xs lg:col-span-8">
        <div className="border-b border-[#EEF1EE] px-6 py-4">
          <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
            Product Categories ({visibleCategories.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead className="bg-[#F7F9F7] text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
              <tr>
                <th className="px-5 py-3">Category</th>
                <th className="px-4 py-3">Group</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Menu</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1EE]">
              {visibleCategories.map((cat) => {
                const count = store.products.filter((p) => p.category === cat.name).length;
                return (
                  <tr key={cat.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-5 py-3.5 font-semibold text-[#122014]">
                      {cat.name}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded bg-[#F0F2F0] px-2 py-0.5 text-[11px] font-semibold text-[#444444]">
                        {cat.group}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[#69727D]">
                      {count} item{count === 1 ? '' : 's'}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          store.updateCategory(cat.id, {
                            showInNav: cat.showInNav === false,
                          })
                        }
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          cat.showInNav !== false
                            ? 'bg-[#E6F4EA] text-[#005829]'
                            : 'bg-[#F0F2F0] text-[#69727D]'
                        }`}
                      >
                        {cat.showInNav !== false ? 'Visible' : 'Hidden'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {confirmDelete === cat.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              store.deleteCategory(cat.id);
                              setConfirmDelete(null);
                              onNotify(`Deleted category "${cat.name}".`);
                            }}
                            className="cursor-pointer rounded bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            className="cursor-pointer rounded border border-[#DADADA] px-2 py-1 text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setCatForm({
                                name: cat.name,
                                group: cat.group || 'Accessories',
                                showInNav: cat.showInNav !== false,
                              });
                            }}
                            className="cursor-pointer rounded border border-[#E2E6E3] p-1.5 text-[#444444] hover:border-[#29512F]"
                            title="Edit category"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(cat.id)}
                            className="cursor-pointer rounded border border-[#E2E6E3] p-1.5 text-[#69727D] hover:border-red-300 hover:text-[#DC2626]"
                            title="Delete category"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/**
 * Full Product Catalog CRUD with filterable inventory table & image preview editor.
 */
export function ProductsManager({ store, onNotify, globalQuery = '' }) {
  const emptyProductForm = {
    name: '',
    sku: '',
    brand: store.brandOrder[0] || 'Kubota',
    category: store.categories[0]?.name || 'Canopies',
    subCategory: 'COMPACT TRACTORS',
    regularPrice: '459.27',
    salePrice: '459.27',
    rating: '5.0',
    colorHex: '#DF5A16',
    stockStatus: 'In Stock',
    leadTimeDays: '3',
    isNew: true,
    onSale: false,
    featuredOnHome: false,
    image: '/assets/images/l-series.jpg',
    galleryText: '',
    videoUrl: '',
    videoTitle: '',
    shortDesc: '',
    descriptionTab: '',
    specsText: '',
    weight: '60 lbs',
    dimensions: '60 × 45 × 3 in',
    colorsText: '',
    fitmentNotes: '',
    includedText: '',
    installNotes: '',
    warrantyText: '',
    shippingText: '',
  };

  const [prodForm, setProdForm] = useState(emptyProductForm);
  const [formSection, setFormSection] = useState('basics');
  const [editingProdId, setEditingProdId] = useState(null);
  const [prodSearch, setProdSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [inventoryView, setInventoryView] = useState('grid');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const effectiveQuery = (prodSearch || globalQuery).trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    return store.products.filter((p) => {
      if (brandFilter !== 'All' && p.brand !== brandFilter) return false;
      if (statusFilter === 'featured' && !p.featuredOnHome) return false;
      if (statusFilter === 'sale' && !p.onSale) return false;
      if (statusFilter === 'quote' && p.salePrice !== null) return false;
      if (!effectiveQuery) return true;
      return (
        p.name.toLowerCase().includes(effectiveQuery) ||
        p.brand.toLowerCase().includes(effectiveQuery) ||
        p.category.toLowerCase().includes(effectiveQuery) ||
        (p.sku || '').toLowerCase().includes(effectiveQuery)
      );
    });
  }, [store.products, brandFilter, statusFilter, effectiveQuery]);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProdForm((prev) => ({ ...prev, image: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!prodForm.name.trim()) return;
    const specs = prodForm.specsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const includedItems = prodForm.includedText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const extraGallery = prodForm.galleryText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const mainImg = prodForm.image || '/assets/images/l-series.jpg';
    const gallery = [mainImg, ...extraGallery.filter((g) => g !== mainImg)];
    const colors = prodForm.colorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: prodForm.name.trim(),
      sku: prodForm.sku.trim(),
      brand: prodForm.brand,
      category: prodForm.category,
      subCategory: prodForm.subCategory,
      regularPrice: prodForm.regularPrice === '' ? null : Number(prodForm.regularPrice),
      salePrice: prodForm.salePrice === '' ? null : Number(prodForm.salePrice),
      rating: prodForm.rating === '' ? 5 : Number(prodForm.rating),
      colorHex: prodForm.colorHex || null,
      stockStatus: prodForm.stockStatus || 'In Stock',
      leadTimeDays: Number(prodForm.leadTimeDays || 3),
      isNew: prodForm.isNew,
      onSale: prodForm.onSale,
      featuredOnHome: prodForm.featuredOnHome,
      image: mainImg,
      gallery,
      videoUrl: prodForm.videoUrl.trim(),
      videoTitle: prodForm.videoTitle.trim(),
      shortDesc: prodForm.shortDesc,
      descriptionTab: prodForm.descriptionTab || prodForm.shortDesc,
      specs,
      weight: prodForm.weight || null,
      dimensions: prodForm.dimensions || null,
      colors: colors.length > 0 ? colors : undefined,
      fitmentNotes: prodForm.fitmentNotes,
      includedItems,
      installNotes: prodForm.installNotes,
      warrantyText: prodForm.warrantyText,
      shippingText: prodForm.shippingText,
    };

    if (editingProdId) {
      await store.updateProduct(editingProdId, payload);
      onNotify(`Updated product "${payload.name}".`);
      setEditingProdId(null);
    } else {
      await store.addProduct(payload);
      onNotify(`Added product "${payload.name}" to catalog.`);
    }
    setProdForm(emptyProductForm);
    setFormSection('basics');
  };

  const startEdit = (p) => {
    setEditingProdId(p.id);
    setFormSection('basics');
    const extraGallery = (p.gallery || []).filter((g) => g && g !== p.image);
    setProdForm({
      name: p.name,
      sku: p.sku || '',
      brand: p.brand,
      category: p.category,
      subCategory: p.subCategory || '',
      regularPrice: p.regularPrice ?? '',
      salePrice: p.salePrice ?? '',
      rating: p.rating ?? '5.0',
      colorHex: p.colorHex || store.brands[p.brand]?.accentHex || '#DF5A16',
      stockStatus: p.stockStatus || 'In Stock',
      leadTimeDays: String(p.leadTimeDays ?? 3),
      isNew: Boolean(p.isNew),
      onSale: Boolean(p.onSale),
      featuredOnHome: Boolean(p.featuredOnHome),
      image: p.image || '/assets/images/l-series.jpg',
      galleryText: extraGallery.join('\n'),
      videoUrl: p.videoUrl || '',
      videoTitle: p.videoTitle || '',
      shortDesc: p.shortDesc || '',
      descriptionTab: p.descriptionTab || '',
      specsText: (p.specs || []).join('\n'),
      weight: p.weight || '',
      dimensions: p.dimensions || '',
      colorsText: Array.isArray(p.colors) ? p.colors.join(', ') : '',
      fitmentNotes: p.fitmentNotes || '',
      includedText: Array.isArray(p.includedItems) ? p.includedItems.join('\n') : '',
      installNotes: p.installNotes || '',
      warrantyText: p.warrantyText || '',
      shippingText: p.shippingText || '',
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Structured 4-Section Product Form */}
      <form
        onSubmit={handleSaveProduct}
        className="h-fit space-y-4 rounded-lg border border-[#E2E6E3] bg-white p-6 shadow-2xs xl:sticky xl:top-24 xl:col-span-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
            {editingProdId ? 'Edit Product' : 'Add Catalog Product'}
          </h2>
          {editingProdId && (
            <button
              type="button"
              onClick={() => {
                setEditingProdId(null);
                setProdForm(emptyProductForm);
                setFormSection('basics');
              }}
              className="cursor-pointer text-[12px] font-medium text-[#69727D] hover:text-[#122014]"
            >
              + New Instead
            </button>
          )}
        </div>

        {/* Form Section Stepper */}
        <div className="grid grid-cols-4 gap-1 rounded-md border border-[#E2E6E3] bg-[#F7F9F7] p-1 text-[11px] font-semibold">
          {[
            { id: 'basics', label: '1. Basics' },
            { id: 'stock', label: '2. Stock/Specs' },
            { id: 'media', label: '3. Media' },
            { id: 'tabs', label: '4. PDP Tabs' },
          ].map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setFormSection(sec.id)}
              className={`cursor-pointer rounded py-1.5 text-center transition-colors ${
                formSection === sec.id
                  ? 'bg-[#29512F] text-white shadow-2xs'
                  : 'text-[#444444] hover:text-[#122014]'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>

        {formSection === 'basics' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. L Series Canopies"
                  value={prodForm.name}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  className="w-full rounded-md border border-[#DADADA] px-3 py-2 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Part # / SKU
                </label>
                <input
                  type="text"
                  placeholder="TC-L-001"
                  value={prodForm.sku}
                  onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 font-mono text-[12px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Brand
                </label>
                <select
                  value={prodForm.brand}
                  onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                  className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-2 text-[13px]"
                >
                  {store.brandOrder.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Category
                </label>
                <select
                  value={prodForm.category}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, category: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-2 text-[13px]"
                >
                  {store.categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Sub-Category
                </label>
                <input
                  type="text"
                  placeholder="COMPACT TRACTORS"
                  value={prodForm.subCategory}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, subCategory: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Regular ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={prodForm.regularPrice}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, regularPrice: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Sale ($ / blank=Quote)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={prodForm.salePrice}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, salePrice: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                Short Summary (Cards &amp; Buy Box)
              </label>
              <textarea
                rows={3}
                placeholder="Concise summary displayed on product cards and above Add To Cart..."
                value={prodForm.shortDesc}
                onChange={(e) =>
                  setProdForm({ ...prodForm, shortDesc: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] p-2.5 text-[13px]"
              />
            </div>

            <div className="flex flex-wrap gap-3 text-[12px] font-medium text-[#122014]">
              <label className="flex cursor-pointer items-center gap-1.5 rounded border border-[#E2E6E3] px-2.5 py-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.isNew}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, isNew: e.target.checked })
                  }
                  className="accent-[#005829]"
                />
                New!
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 rounded border border-[#E2E6E3] px-2.5 py-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.onSale}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, onSale: e.target.checked })
                  }
                  className="accent-[#005829]"
                />
                Sale!
              </label>
              <label className="flex cursor-pointer items-center gap-1.5 rounded border border-[#E2E6E3] px-2.5 py-1.5">
                <input
                  type="checkbox"
                  checked={prodForm.featuredOnHome}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, featuredOnHome: e.target.checked })
                  }
                  className="accent-[#005829]"
                />
                Featured on Home
              </label>
            </div>
          </div>
        )}

        {formSection === 'stock' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Stock Status Pill
                </label>
                <select
                  value={prodForm.stockStatus}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, stockStatus: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] bg-white px-2.5 py-2 text-[13px]"
                >
                  <option value="In Stock">In Stock</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Made to Order">Made to Order</option>
                  <option value="Out of Stock">Out of Stock</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Dispatch Lead Time (Days)
                </label>
                <input
                  type="number"
                  min={1}
                  value={prodForm.leadTimeDays}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, leadTimeDays: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Weight
                </label>
                <input
                  type="text"
                  placeholder="60 lbs"
                  value={prodForm.weight}
                  onChange={(e) => setProdForm({ ...prodForm, weight: e.target.value })}
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Dimensions
                </label>
                <input
                  type="text"
                  placeholder="60 × 45 × 3 in"
                  value={prodForm.dimensions}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, dimensions: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Star Rating (1.0 - 5.0)
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  step="0.1"
                  value={prodForm.rating}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, rating: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Swatch Accent Hex
                </label>
                <div className="flex items-center gap-2 rounded-md border border-[#DADADA] px-2.5 py-1.5">
                  <input
                    type="color"
                    value={prodForm.colorHex || '#DF5A16'}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, colorHex: e.target.value })
                    }
                    className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="font-mono text-[12px] text-[#444444]">
                    {prodForm.colorHex || '#DF5A16'}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                Finish Options (comma-separated, e.g. Orange, Black)
              </label>
              <input
                type="text"
                placeholder="Orange, Black"
                value={prodForm.colorsText}
                onChange={(e) =>
                  setProdForm({ ...prodForm, colorsText: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[13px]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                Technical Bullet Specs (one per line)
              </label>
              <textarea
                rows={4}
                placeholder="2.5mm aluminum top&#10;9-gauge steel brackets&#10;Bolt-on installation"
                value={prodForm.specsText}
                onChange={(e) =>
                  setProdForm({ ...prodForm, specsText: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] p-2.5 text-[13px]"
              />
            </div>
          </div>
        )}

        {formSection === 'media' && (
          <div className="space-y-3">
            <div className="rounded-md border border-[#EEF1EE] bg-[#FAFBF9] p-3">
              <label className="mb-2 block text-[11px] font-semibold text-[#69727D]">
                Primary Image (Preset, Upload, or Path)
              </label>
              <div className="flex items-center gap-3">
                <img
                  src={prodForm.image || '/assets/images/l-series.jpg'}
                  alt="Preview"
                  className="h-14 w-16 rounded border border-[#DADADA] bg-white object-contain p-0.5"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex gap-2">
                    <select
                      value={
                        PRESET_IMAGES.some((i) => i.src === prodForm.image)
                          ? prodForm.image
                          : ''
                      }
                      onChange={(e) =>
                        e.target.value &&
                        setProdForm({ ...prodForm, image: e.target.value })
                      }
                      className="min-w-0 flex-1 rounded border border-[#DADADA] bg-white px-2 py-1.5 text-[12px]"
                    >
                      <option value="">Choose preset image...</option>
                      {PRESET_IMAGES.map((img) => (
                        <option key={img.src} value={img.src}>
                          {img.label}
                        </option>
                      ))}
                    </select>
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px] font-semibold hover:border-[#29512F]">
                      <Upload className="h-3.5 w-3.5" />
                      Upload
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    placeholder="Or paste primary image URL / path"
                    value={prodForm.image}
                    onChange={(e) => setProdForm({ ...prodForm, image: e.target.value })}
                    className="w-full rounded border border-[#DADADA] bg-white px-2 py-1 text-[12px]"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                Additional Gallery Images (one URL/path per line — enables hover swap)
              </label>
              <textarea
                rows={3}
                placeholder="/assets/images/canopy-alt-1.jpg&#10;/assets/images/l-series-3.jpg"
                value={prodForm.galleryText}
                onChange={(e) =>
                  setProdForm({ ...prodForm, galleryText: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] p-2 text-[12px]"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Installation Video Embed URL
                </label>
                <input
                  type="text"
                  placeholder="https://www.youtube.com/embed/..."
                  value={prodForm.videoUrl}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, videoUrl: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Video Title
                </label>
                <input
                  type="text"
                  placeholder="Installation Walkthrough"
                  value={prodForm.videoTitle}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, videoTitle: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] px-2.5 py-2 text-[12px]"
                />
              </div>
            </div>
          </div>
        )}

        {formSection === 'tabs' && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                Description Tab (Long Overview)
              </label>
              <textarea
                rows={2}
                placeholder="Full description for the DESCRIPTION tab..."
                value={prodForm.descriptionTab}
                onChange={(e) =>
                  setProdForm({ ...prodForm, descriptionTab: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] p-2 text-[12px]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                Fitment Tab Notes
              </label>
              <textarea
                rows={2}
                placeholder="ROPS bar sizes, folding ROPS notes, or model series exclusions..."
                value={prodForm.fitmentNotes}
                onChange={(e) =>
                  setProdForm({ ...prodForm, fitmentNotes: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] p-2 text-[12px]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                What&apos;s Included Tab (one item per line)
              </label>
              <textarea
                rows={2}
                placeholder="Aluminum canopy top&#10;9-gauge steel bracket pair&#10;Stainless bolt kit"
                value={prodForm.includedText}
                onChange={(e) =>
                  setProdForm({ ...prodForm, includedText: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] p-2 text-[12px]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                Installation Tab Instructions
              </label>
              <textarea
                rows={2}
                placeholder="Tools needed, torque notes, or bolt-on steps..."
                value={prodForm.installNotes}
                onChange={(e) =>
                  setProdForm({ ...prodForm, installNotes: e.target.value })
                }
                className="w-full rounded-md border border-[#DADADA] p-2 text-[12px]"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Warranty Tab Copy
                </label>
                <textarea
                  rows={2}
                  placeholder="Structural & bracket warranty details..."
                  value={prodForm.warrantyText}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, warrantyText: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] p-2 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#69727D]">
                  Shipping Tab Copy
                </label>
                <textarea
                  rows={2}
                  placeholder="Packaging, carrier, and dispatch expectations..."
                  value={prodForm.shippingText}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, shippingText: e.target.value })
                  }
                  className="w-full rounded-md border border-[#DADADA] p-2 text-[12px]"
                />
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          className="w-full cursor-pointer rounded-md bg-[#005829] py-2.5 text-[14px] font-semibold text-white hover:bg-[#29512F]"
        >
          {editingProdId ? 'Update Product' : 'Add Product'}
        </button>
      </form>

      {/* Filterable Product Catalog Inventory (Card Grid / Table Toggle) */}
      <div className="rounded-lg border border-[#E2E6E3] bg-white shadow-2xs xl:col-span-7">
        <div className="flex flex-col gap-3 border-b border-[#EEF1EE] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-poppins-serif text-[18px] font-semibold text-[#122014]">
            Catalog Inventory ({filteredProducts.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
            >
              <option value="All">All Brands</option>
              {store.brandOrder.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-[#DADADA] bg-white px-2.5 py-1.5 text-[12px]"
            >
              <option value="all">All Status</option>
              <option value="featured">Featured on Home</option>
              <option value="sale">On Sale</option>
              <option value="quote">Quote Only</option>
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#69727D]" />
              <input
                type="text"
                placeholder="Filter products or SKU..."
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                className="w-[175px] rounded-md border border-[#DADADA] py-1.5 pl-8 pr-2.5 text-[12px]"
              />
            </div>

            {/* Grid / Table Switcher */}
            <div
              className="inline-flex rounded-md border border-[#DADADA] bg-[#F7F9F7] p-0.5"
              role="group"
              aria-label="Inventory layout view"
            >
              <button
                type="button"
                onClick={() => setInventoryView('grid')}
                title="Card Grid view"
                aria-label="Card Grid view"
                className={`inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  inventoryView === 'grid'
                    ? 'bg-[#29512F] text-white shadow-2xs'
                    : 'text-[#69727D] hover:text-[#122014]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setInventoryView('table')}
                title="Table view"
                aria-label="Table view"
                className={`inline-flex cursor-pointer items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  inventoryView === 'table'
                    ? 'bg-[#29512F] text-white shadow-2xs'
                    : 'text-[#69727D] hover:text-[#122014]'
                }`}
              >
                <Table className="h-3.5 w-3.5" />
                Table
              </button>
            </div>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-10 text-center text-[13px] text-[#69727D]">
            No catalog products match your current filter.
          </div>
        ) : inventoryView === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 2xl:grid-cols-3">
            {filteredProducts.map((p) => (
              <article
                key={p.id}
                className="flex flex-col justify-between overflow-hidden rounded-lg border border-[#E2E6E3] bg-white shadow-2xs transition-shadow hover:shadow-md"
              >
                <div>
                  {/* Image & Top Badges */}
                  <div className="relative aspect-[4/3] w-full border-b border-[#EEF1EE] bg-[#FAFBF9] p-3">
                    <div className="absolute left-2.5 top-2.5 z-10 flex flex-wrap gap-1">
                      {p.featuredOnHome && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
                          <Star className="h-2.5 w-2.5 fill-current" /> Home
                        </span>
                      )}
                      {p.onSale && (
                        <span className="rounded bg-[#E6F4EA] px-2 py-0.5 text-[10px] font-semibold text-[#005829] ring-1 ring-[#005829]/20">
                          Sale
                        </span>
                      )}
                      {p.isNew && (
                        <span className="rounded bg-[#29512F] px-2 py-0.5 text-[10px] font-semibold text-white">
                          New
                        </span>
                      )}
                    </div>

                    <span className="absolute right-2.5 top-2.5 z-10 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#29512F] ring-1 ring-[#E2E6E3]">
                      {p.stockStatus || 'In Stock'}
                    </span>

                    <img
                      src={p.image}
                      alt={p.name}
                      className="h-full w-full object-contain"
                    />
                  </div>

                  {/* Card Details */}
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#69727D]">
                      <span className="truncate text-[#29512F]">
                        {p.brand} · {p.category}
                      </span>
                      <span className="shrink-0 font-mono text-[10px]">
                        {p.sku || p.id.toUpperCase()}
                      </span>
                    </div>

                    <h3 className="mt-1 line-clamp-2 text-[14px] font-semibold leading-snug text-[#122014]">
                      {p.name}
                    </h3>

                    <div className="mt-2 flex items-baseline gap-2">
                      {p.salePrice !== null ? (
                        <>
                          <span className="text-[16px] font-bold text-[#122014]">
                            ${Number(p.salePrice).toFixed(2)}
                          </span>
                          {p.onSale && p.regularPrice > p.salePrice && (
                            <span className="text-[12px] text-[#69727D] line-through">
                              ${Number(p.regularPrice).toFixed(2)}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[13px] font-semibold text-[#29512F]">
                          Contact for Quote
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="flex items-center justify-between gap-2 border-t border-[#EEF1EE] bg-[#FAFBF9] px-4 py-2.5">
                  {confirmDelete === p.id ? (
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span className="text-[11px] font-semibold text-red-700">
                        Delete product?
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            store.deleteProduct(p.id);
                            setConfirmDelete(null);
                            onNotify(`Deleted product "${p.name}".`);
                          }}
                          className="cursor-pointer rounded bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(null)}
                          className="cursor-pointer rounded border border-[#DADADA] bg-white px-2 py-1 text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded border border-[#DADADA] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#122014] hover:border-[#29512F] hover:text-[#29512F]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(p.id)}
                        className="inline-flex cursor-pointer items-center justify-center rounded border border-[#DADADA] bg-white p-1.5 text-[#69727D] hover:border-red-300 hover:text-[#DC2626]"
                        title="Delete product"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead className="bg-[#F7F9F7] text-[11px] font-bold uppercase tracking-wider text-[#69727D]">
                <tr>
                  <th className="px-5 py-3">Product &amp; SKU</th>
                  <th className="px-3 py-3">Price</th>
                  <th className="px-3 py-3">Stock</th>
                  <th className="px-3 py-3">Flags</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EE]">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAFBF9]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="h-11 w-12 shrink-0 rounded border border-[#E2E6E3] bg-white object-contain p-0.5"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[#122014]">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-[#69727D]">
                            <span className="font-mono text-[#29512F]">
                              {p.sku || p.id.toUpperCase()}
                            </span>{' '}
                            · {p.brand} · {p.category}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-semibold text-[#122014]">
                      {p.salePrice !== null ? `$${Number(p.salePrice).toFixed(2)}` : 'Quote'}
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded bg-[#F1F6F2] px-2 py-0.5 text-[11px] font-semibold text-[#29512F]">
                        {p.stockStatus || 'In Stock'}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {p.featuredOnHome && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            <Star className="h-2.5 w-2.5 fill-current" /> Home
                          </span>
                        )}
                        {p.onSale && (
                          <span className="rounded bg-[#E6F4EA] px-2 py-0.5 text-[10px] font-semibold text-[#005829]">
                            Sale
                          </span>
                        )}
                        {p.isNew && (
                          <span className="rounded bg-[#EEF1EE] px-2 py-0.5 text-[10px] font-semibold text-[#29512F]">
                            New
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {confirmDelete === p.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              store.deleteProduct(p.id);
                              setConfirmDelete(null);
                              onNotify(`Deleted product "${p.name}".`);
                            }}
                            className="cursor-pointer rounded bg-[#DC2626] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            className="cursor-pointer rounded border border-[#DADADA] px-2 py-1 text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEdit(p)}
                            className="cursor-pointer rounded border border-[#E2E6E3] p-1.5 text-[#444444] hover:border-[#29512F]"
                            title="Edit product"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(p.id)}
                            className="cursor-pointer rounded border border-[#E2E6E3] p-1.5 text-[#69727D] hover:border-red-300 hover:text-[#DC2626]"
                            title="Delete product"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
