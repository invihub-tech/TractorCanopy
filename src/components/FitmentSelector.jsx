import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Upload,
  X,
  AlertTriangle,
  Phone,
} from 'lucide-react';
import {
  extractHpBadge,
  slugify,
  trackFitmentEvent,
} from '../data/fitmentDatabase';
import { useStore } from '../context/StoreContext';

export function FitmentVerificationForm({
  initialBrand = '',
  initialModel = '',
  initialYear = '',
  initialSerialMode = false,
  reason = '',
  onClose,
  compact = false,
}) {
  const { submitFitmentVerification } = useStore();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    brand: initialBrand || '',
    model: initialModel || '',
    year: initialYear ? String(initialYear) : '',
    serialNumber: '',
    notes: reason || '',
  });
  const [photos, setPhotos] = useState([]);
  const [photoError, setPhotoError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      brand: initialBrand || prev.brand,
      model: initialModel || prev.model,
      year: initialYear ? String(initialYear) : prev.year,
    }));
  }, [initialBrand, initialModel, initialYear]);

  const handlePhotoChange = (e) => {
    const selected = Array.from(e.target.files || []);
    setPhotoError('');
    if (selected.length + photos.length > 3) {
      setPhotoError('You can attach up to 3 ROPS photos.');
      return;
    }
    const oversized = selected.find((f) => f.size > 10 * 1024 * 1024);
    if (oversized) {
      setPhotoError(`"${oversized.name}" exceeds the 10MB file size limit.`);
      return;
    }
    setPhotos((prev) => [...prev, ...selected].slice(0, 3));
  };

  const removePhoto = (idx) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const encodedPhotos = await Promise.all(
      photos.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({ name: file.name, dataUrl: String(reader.result || '') });
            reader.onerror = () => resolve({ name: file.name });
            reader.readAsDataURL(file);
          })
      )
    );
    await submitFitmentVerification({
      ...form,
      photos: encodedPhotos,
    });
    trackFitmentEvent('fitment_form_submit', {
      brand: form.brand,
      model: form.model,
      year: form.year,
      has_serial: Boolean(form.serialNumber),
      photo_count: photos.length,
    });
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="rounded border border-[#29512F]/30 bg-[#F4F8F5] p-6 text-center">
        <CheckCircle2 className="mx-auto mb-3 h-11 w-11 text-[#005829]" />
        <h4 className="font-poppins-serif text-[20px] font-semibold text-[#122014]">
          Fitment Check Request Received
        </h4>
        <p className="mt-2 text-[14px] leading-relaxed text-[#444444]">
          Thanks — we&apos;ll confirm fitment for your{' '}
          <strong>
            {[form.year, form.brand, form.model].filter(Boolean).join(' ') || 'tractor'}
          </strong>{' '}
          within <strong>1 business day</strong> via email (info@tractorcanopz.com).
        </p>
        <p className="mt-2 text-[13px] text-[#69727D]">
          If urgent, call{' '}
          <a href="tel:470%20839-5919" className="font-semibold text-[#29512F] underline">
            (470) 839-5919
          </a>
          .
        </p>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-4 min-h-[44px] cursor-pointer rounded-[3px] bg-[#005829] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#29512F]"
          >
            Done
          </button>
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded border border-[#DADADA] bg-[#F8F9FA] ${compact ? 'p-4' : 'p-6'}`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h4 className="font-poppins-serif text-[18px] font-semibold text-[#29512F]">
            {initialSerialMode
              ? 'Find Your Tractor Year & Fitment via Serial Number'
              : 'Free Pre-Purchase Fitment Confirmation'}
          </h4>
          <p className="mt-1 text-[13px] text-[#444444]">
            {initialSerialMode
              ? "Send us your serial number or a photo of your tractor's data plate and we'll confirm the year and exact canopy kit for you."
              : 'Send your tractor details and a ROPS photo — we verify fitment within 1 business day before you pay.'}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fitment verification form"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#122014] shadow-xs hover:bg-[#EAEAEA]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          required
          placeholder="Your Name *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="min-h-[44px] border border-[#DADADA] bg-white px-3.5 py-2 text-[14px] focus:border-[#29512F] focus:outline-none"
        />
        <input
          type="email"
          required
          placeholder="Email Address *"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className="min-h-[44px] border border-[#DADADA] bg-white px-3.5 py-2 text-[14px] focus:border-[#29512F] focus:outline-none"
        />
        <input
          type="tel"
          placeholder="Phone (optional — we'll call within 1 business day)"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className="min-h-[44px] border border-[#DADADA] bg-white px-3.5 py-2 text-[14px] focus:border-[#29512F] focus:outline-none"
        />
        <input
          type="text"
          placeholder="Tractor Serial Number (helps verify ROPS)"
          value={form.serialNumber}
          onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
          className="min-h-[44px] border border-[#DADADA] bg-white px-3.5 py-2 text-[14px] focus:border-[#29512F] focus:outline-none"
        />
        <input
          type="text"
          placeholder="Tractor Brand (e.g. Kubota)"
          value={form.brand}
          onChange={(e) => setForm({ ...form, brand: e.target.value })}
          className="min-h-[44px] border border-[#DADADA] bg-white px-3.5 py-2 text-[14px] focus:border-[#29512F] focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Model (e.g. L3901)"
            value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })}
            className="min-h-[44px] border border-[#DADADA] bg-white px-3.5 py-2 text-[14px] focus:border-[#29512F] focus:outline-none"
          />
          <input
            type="text"
            placeholder="Year"
            value={form.year}
            onChange={(e) => setForm({ ...form, year: e.target.value })}
            className="min-h-[44px] border border-[#DADADA] bg-white px-3.5 py-2 text-[14px] focus:border-[#29512F] focus:outline-none"
          />
        </div>
      </div>

      {/* Mobile-friendly ROPS Photo Upload (up to 3 photos, JPG/PNG/HEIC, max 10MB each) */}
      <div className="mt-3">
        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 border border-dashed border-[#69727D] bg-white px-4 py-2.5 text-[13px] text-[#444444] hover:border-[#29512F]">
          <span className="flex items-center gap-2">
            <Upload className="h-4 w-4 shrink-0 text-[#29512F]" />
            <span>
              Upload 1–3 ROPS / data plate photos (JPG, PNG, HEIC · max 10MB)
            </span>
          </span>
          <input
            type="file"
            accept="image/*,.heic,.heif,.jpg,.jpeg,.png"
            multiple
            onChange={handlePhotoChange}
            className="hidden"
          />
          <span className="shrink-0 rounded bg-[#F4F4F4] px-2.5 py-1 text-[12px] font-medium text-[#122014]">
            Add Photo
          </span>
        </label>
        {photoError && <p className="mt-1 text-[12px] text-[#DC2626]">{photoError}</p>}
        {photos.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {photos.map((file, idx) => (
              <span
                key={`${file.name}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded bg-white px-2.5 py-1 text-[12px] text-[#122014] border border-[#DADADA]"
              >
                <span className="max-w-[160px] truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => removePhoto(idx)}
                  aria-label={`Remove ${file.name}`}
                  className="cursor-pointer text-[#69727D] hover:text-[#DC2626]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <textarea
        rows={2}
        placeholder="Optional notes (ROPS dimensions, folding ROPS, loader/backhoe clearance)..."
        value={form.notes}
        onChange={(e) => setForm({ ...form, notes: e.target.value })}
        className="mt-3 w-full border border-[#DADADA] bg-white p-3 text-[14px] focus:border-[#29512F] focus:outline-none"
      />

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          className="min-h-[44px] cursor-pointer rounded-[3px] bg-[#005829] px-6 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#29512F]"
        >
          Send for Free Fitment Confirmation
        </button>
        <a
          href="tel:470%20839-5919"
          className="inline-flex items-center justify-center gap-1.5 text-[13px] font-medium text-[#29512F] hover:underline"
        >
          <Phone className="h-3.5 w-3.5" />
          Or call (470) 839-5919
        </a>
      </div>
    </form>
  );
}

export default function FitmentSelector({
  initialBrand = null,
  initialSeries = null,
  initialModel = null,
  initialYear = null,
  onAddToCart,
  onNavigate,
  onClose,
  compact = false,
}) {
  const {
    brands,
    brandOrder,
    fitmentRows,
    kitMetadata,
    getYearsForBrand,
    getModelsForSelection,
    resolveKitForRow,
  } = useStore();

  const prefilledRow = useMemo(() => {
    if (!initialModel) return null;
    return (
      fitmentRows.find(
        (r) =>
          (!initialBrand || r.brand === initialBrand) &&
          r.model.toLowerCase() === initialModel.toLowerCase()
      ) || null
    );
  }, [fitmentRows, initialBrand, initialModel]);

  const [selectedBrand, setSelectedBrand] = useState(
    prefilledRow?.brand || initialBrand || ''
  );
  const [selectedYear, setSelectedYear] = useState(
    initialYear || (prefilledRow ? (prefilledRow.year_end === 'present' ? 2024 : Number(prefilledRow.year_start)) : '')
  );
  const [pickedRow, setPickedRow] = useState(prefilledRow);
  const setSelectedRow = setPickedRow;
  const selectedRow = useMemo(() => {
    if (!pickedRow) return null;
    return fitmentRows.find((r) => r.id === pickedRow.id) || pickedRow;
  }, [fitmentRows, pickedRow]);
  const [modelSearch, setModelSearch] = useState('');
  const [mobileOpenStep, setMobileOpenStep] = useState(() => {
    if (prefilledRow) return 0;
    if (initialBrand) return 2;
    return 1;
  });
  const [verifyFormMode, setVerifyFormMode] = useState(null); // null | 'verify' | 'serial' | 'missing'
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Sync when pre-filter props change without wiping active user selection on live refreshes
  useEffect(() => {
    const nextRow = initialModel
      ? fitmentRows.find(
          (r) =>
            (!initialBrand || r.brand === initialBrand) &&
            r.model.toLowerCase() === initialModel.toLowerCase()
        ) || null
      : null;

    setSelectedBrand(nextRow?.brand || initialBrand || '');
    setSelectedYear(
      initialYear ||
        (nextRow ? (nextRow.year_end === 'present' ? 2024 : Number(nextRow.year_start)) : '')
    );
    setSelectedRow(nextRow);
    setModelSearch('');
    setVerifyFormMode(null);
    setAddedFeedback(false);
    setMobileOpenStep(nextRow ? 0 : initialBrand ? 2 : 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialBrand, initialSeries, initialModel, initialYear]);

  useEffect(() => {
    trackFitmentEvent('selector_view', {
      pre_brand: initialBrand || 'none',
      pre_series: initialSeries || 'none',
      pre_model: initialModel || 'none',
    });
  }, [initialBrand, initialSeries, initialModel]);

  const brandMeta = brands[selectedBrand] || { accentHex: '#29512F' };
  const availableYears = useMemo(
    () => (selectedBrand ? getYearsForBrand(selectedBrand, initialSeries) : []),
    [selectedBrand, initialSeries, fitmentRows, getYearsForBrand]
  );
  const availableModels = useMemo(() => {
    if (!selectedBrand || !selectedYear) return [];
    return getModelsForSelection(selectedBrand, selectedYear, initialSeries);
  }, [selectedBrand, selectedYear, initialSeries, fitmentRows, getModelsForSelection]);

  const filteredModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    if (!q) return availableModels;
    return availableModels.filter(
      (r) =>
        r.model.toLowerCase().includes(q) ||
        r.series.toLowerCase().includes(q)
    );
  }, [availableModels, modelSearch]);

  const handleSelectBrand = (brand) => {
    setSelectedBrand(brand);
    setSelectedYear('');
    setSelectedRow(null);
    setModelSearch('');
    setVerifyFormMode(null);
    setMobileOpenStep(2);
    trackFitmentEvent('selector_brand_selected', { brand });
  };

  const handleSelectYear = (year) => {
    setSelectedYear(year);
    setSelectedRow(null);
    setModelSearch('');
    setVerifyFormMode(null);
    setMobileOpenStep(3);
    trackFitmentEvent('selector_year_selected', { brand: selectedBrand, year });
  };

  const handleSelectModel = (row) => {
    setSelectedRow(row);
    setVerifyFormMode(null);
    setAddedFeedback(false);
    setMobileOpenStep(0);
    trackFitmentEvent('selector_model_selected', {
      brand: row.brand,
      series: row.series,
      model: row.model,
      year: selectedYear,
    });
    trackFitmentEvent('selector_result_shown', {
      brand: row.brand,
      model: row.model,
      kit_sku: row.kit_sku,
      fitment_verified: row.fitment_verified,
      status: row.status,
    });
  };

  const handleStartOver = () => {
    if (initialBrand && !initialModel) {
      setSelectedBrand(initialBrand);
      setSelectedYear('');
      setSelectedRow(null);
      setMobileOpenStep(2);
    } else {
      setSelectedBrand('');
      setSelectedYear('');
      setSelectedRow(null);
      setMobileOpenStep(1);
    }
    setModelSearch('');
    setVerifyFormMode(null);
    setAddedFeedback(false);
  };

  const resolvedKit = useMemo(
    () => (selectedRow ? resolveKitForRow(selectedRow) : null),
    [selectedRow, kitMetadata, resolveKitForRow]
  );

  const handleKitAddToCart = () => {
    if (!selectedRow || !resolvedKit || !onAddToCart) return;
    const yearLabel = selectedYear || `${selectedRow.year_start}-${selectedRow.year_end}`;
    const fitmentContext = `For your ${yearLabel} ${selectedRow.brand} ${selectedRow.model}`;
    const cartProduct = {
      id: `${resolvedKit.sku}--${slugify(selectedRow.model)}`,
      kitSku: resolvedKit.sku,
      fitmentRowId: selectedRow.id,
      name: `${resolvedKit.title}`,
      brand: selectedRow.brand,
      category: 'Canopies',
      subCategory: selectedRow.series,
      regularPrice: resolvedKit.price,
      salePrice: resolvedKit.price,
      isNew: false,
      onSale: false,
      image: resolvedKit.image,
      alt: `${selectedRow.brand} ${selectedRow.model} Canopy Kit`,
      weight: resolvedKit.weight,
      fitmentContext,
    };
    onAddToCart(cartProduct, 1);
    trackFitmentEvent('selector_add_to_cart', {
      brand: selectedRow.brand,
      model: selectedRow.model,
      year: selectedYear,
      kit_sku: resolvedKit.sku,
      price: resolvedKit.price,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 2000);
  };

  const isBrandLocked = Boolean(initialBrand && !initialModel);

  return (
    <div
      className={`rounded-[6px] border border-[#DADADA] bg-white shadow-sm ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-7'
      }`}
      aria-label="Tractor canopy fitment selector"
    >
      {/* Selector Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F1F1] pb-4">
        <div>
          <span className="inline-block rounded bg-[#E6F4EA] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#005829]">
            3-Step Canopy Finder
          </span>
          <h2 className="font-poppins-serif mt-1 text-[22px] font-semibold text-[#122014] sm:text-[26px]">
            {initialSeries
              ? `Find Your ${initialBrand} ${initialSeries} Canopy`
              : initialBrand
                ? `Find Your ${initialBrand} Canopy`
                : 'Find the Exact Canopy for Your Tractor'}
          </h2>
        </div>

        {(selectedBrand || selectedRow) && (
          <button
            type="button"
            onClick={handleStartOver}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded border border-[#DADADA] px-3.5 py-2 text-[13px] font-medium text-[#444444] transition-colors hover:border-[#29512F] hover:text-[#29512F]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Start over
          </button>
        )}
      </div>

      {/* DESKTOP 3-COLUMN HORIZONTAL STEP BAR */}
      <div className="hidden gap-5 lg:grid lg:grid-cols-3">
        {/* Step 1: Brand */}
        <div className="flex flex-col rounded border border-[#E5E7EB] bg-[#FAFAFA] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-semibold uppercase tracking-wider text-[#29512F]">
              1. What brand is your tractor?
            </span>
            {selectedBrand && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#005829]">
                <Check className="h-3.5 w-3.5" /> {selectedBrand}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {brandOrder.map((brand) => {
              const cfg = brands[brand] || { accentHex: '#29512F' };
              const isSelected = selectedBrand === brand;
              return (
                <button
                  key={brand}
                  type="button"
                  disabled={isBrandLocked && !isSelected}
                  onClick={() => handleSelectBrand(brand)}
                  style={
                    isSelected
                      ? { backgroundColor: cfg.accentHex, borderColor: cfg.accentHex, color: '#FFFFFF' }
                      : undefined
                  }
                  className={`min-h-[44px] cursor-pointer rounded-[4px] border px-2.5 py-2 text-left text-[13px] font-semibold transition-all ${
                    isSelected
                      ? 'shadow-sm'
                      : isBrandLocked
                        ? 'cursor-not-allowed border-[#EAEAEA] bg-white/50 text-[#9CA3AF]'
                        : 'border-[#DADADA] bg-white text-[#122014] hover:border-[#29512F]'
                  }`}
                >
                  <span className="flex items-center justify-between gap-1">
                    <span className="truncate">{brand}</span>
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10"
                      style={{ backgroundColor: isSelected ? '#FFFFFF' : cfg.accentHex }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Year */}
        <div
          className={`flex flex-col rounded border p-4 transition-opacity ${
            selectedBrand
              ? 'border-[#E5E7EB] bg-[#FAFAFA] opacity-100'
              : 'border-[#F1F1F1] bg-[#F4F4F4]/60 opacity-55'
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-semibold uppercase tracking-wider text-[#29512F]">
              2. What year is your tractor?
            </span>
            {selectedYear && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#005829]">
                <Check className="h-3.5 w-3.5" /> {selectedYear}
              </span>
            )}
          </div>

          {!selectedBrand ? (
            <p className="my-auto text-center text-[13px] text-[#69727D]">
              Select a brand in Step 1 to see production years.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {availableYears.map((yr) => {
                  const isSelected = String(selectedYear) === String(yr);
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => handleSelectYear(yr)}
                      style={
                        isSelected
                          ? {
                              backgroundColor: brandMeta.accentHex,
                              borderColor: brandMeta.accentHex,
                              color: '#FFFFFF',
                            }
                          : undefined
                      }
                      className={`min-h-[44px] cursor-pointer rounded-[4px] border px-2 py-1.5 text-center text-[13px] font-semibold transition-all ${
                        isSelected
                          ? 'shadow-sm'
                          : 'border-[#DADADA] bg-white text-[#122014] hover:border-[#29512F]'
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setVerifyFormMode('serial');
                  trackFitmentEvent('selector_verify_first', {
                    brand: selectedBrand,
                    trigger: 'not_sure_of_year',
                  });
                }}
                className="mt-3 cursor-pointer text-left text-[12px] font-medium text-[#29512F] underline hover:text-[#005829]"
              >
                Not sure of year? Use serial number →
              </button>
            </>
          )}
        </div>

        {/* Step 3: Model */}
        <div
          className={`flex flex-col rounded border p-4 transition-opacity ${
            selectedBrand && selectedYear
              ? 'border-[#E5E7EB] bg-[#FAFAFA] opacity-100'
              : 'border-[#F1F1F1] bg-[#F4F4F4]/60 opacity-55'
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] font-semibold uppercase tracking-wider text-[#29512F]">
              3. Which model?
            </span>
            {selectedRow && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#005829]">
                <Check className="h-3.5 w-3.5" /> {selectedRow.model}
              </span>
            )}
          </div>

          {!selectedBrand || !selectedYear ? (
            <p className="my-auto text-center text-[13px] text-[#69727D]">
              Select brand and model year to choose your model.
            </p>
          ) : (
            <>
              {availableModels.length > 15 && (
                <div className="relative mb-2.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#69727D]" />
                  <input
                    type="text"
                    placeholder="Type your model number (e.g. L3901)..."
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    aria-label="Search tractor model"
                    className="min-h-[44px] w-full rounded-[4px] border border-[#DADADA] bg-white pl-9 pr-3 text-[13px] text-[#122014] focus:border-[#29512F] focus:outline-none"
                  />
                </div>
              )}

              {filteredModels.length === 0 ? (
                <div className="rounded border border-[#DADADA] bg-white p-3 text-center">
                  <p className="text-[13px] text-[#444444]">
                    We don&apos;t have &ldquo;{modelSearch}&rdquo; listed for {selectedBrand} ({selectedYear}).
                  </p>
                  <button
                    type="button"
                    onClick={() => setVerifyFormMode('missing')}
                    className="mt-2 min-h-[44px] cursor-pointer text-[13px] font-semibold text-[#005829] underline"
                  >
                    Let&apos;s verify fitment together →
                  </button>
                </div>
              ) : (
                <div className="grid max-h-[240px] grid-cols-2 gap-2 overflow-y-auto pr-1">
                  {filteredModels.map((row) => {
                    const isSelected = selectedRow?.id === row.id;
                    const hp = extractHpBadge(row.notes);
                    return (
                      <button
                        key={row.id}
                        type="button"
                        onClick={() => handleSelectModel(row)}
                        style={
                          isSelected
                            ? {
                                backgroundColor: brandMeta.accentHex,
                                borderColor: brandMeta.accentHex,
                                color: '#FFFFFF',
                              }
                            : undefined
                        }
                        className={`min-h-[44px] cursor-pointer rounded-[4px] border px-2.5 py-1.5 text-left text-[13px] transition-all ${
                          isSelected
                            ? 'shadow-sm'
                            : 'border-[#DADADA] bg-white text-[#122014] hover:border-[#29512F]'
                        }`}
                      >
                        <div className="font-semibold leading-tight">{row.model}</div>
                        {hp && (
                          <div
                            className={`text-[11px] ${
                              isSelected ? 'text-white/90' : 'text-[#69727D]'
                            }`}
                          >
                            {hp}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => setVerifyFormMode('missing')}
                className="mt-2.5 cursor-pointer text-left text-[12px] font-medium text-[#29512F] underline hover:text-[#005829]"
              >
                Can&apos;t find your model? Verify fitment →
              </button>
            </>
          )}
        </div>
      </div>

      {/* MOBILE VERTICAL COLLAPSIBLE STACK (< lg) */}
      <div className="space-y-3 lg:hidden">
        {/* Step 1 Mobile */}
        <div className="rounded border border-[#DADADA] bg-[#FAFAFA]">
          <button
            type="button"
            onClick={() => setMobileOpenStep(mobileOpenStep === 1 ? 0 : 1)}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-between px-4 py-3 text-left"
          >
            <div className="flex items-center gap-2">
              {selectedBrand ? (
                <CheckCircle2 className="h-4 w-4 text-[#005829]" />
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#29512F] text-[11px] font-bold text-white">
                  1
                </span>
              )}
              <span className="text-[14px] font-semibold text-[#122014]">
                Brand {selectedBrand ? `· ${selectedBrand}` : ''}
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#444444] transition-transform ${
                mobileOpenStep === 1 ? 'rotate-180' : ''
              }`}
            />
          </button>

          {mobileOpenStep === 1 && (
            <div className="grid grid-cols-2 gap-2 border-t border-[#EAEAEA] p-3">
              {brandOrder.map((brand) => {
                const cfg = brands[brand] || { accentHex: '#29512F' };
                const isSelected = selectedBrand === brand;
                return (
                  <button
                    key={brand}
                    type="button"
                    disabled={isBrandLocked && !isSelected}
                    onClick={() => handleSelectBrand(brand)}
                    style={
                      isSelected
                        ? { backgroundColor: cfg.accentHex, borderColor: cfg.accentHex, color: '#FFFFFF' }
                        : undefined
                    }
                    className={`min-h-[44px] cursor-pointer rounded-[4px] border px-3 py-2 text-left text-[13px] font-semibold ${
                      isSelected
                        ? 'shadow-sm'
                        : 'border-[#DADADA] bg-white text-[#122014]'
                    }`}
                  >
                    {brand}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Step 2 Mobile */}
        <div
          className={`rounded border border-[#DADADA] bg-[#FAFAFA] ${
            !selectedBrand ? 'opacity-55' : ''
          }`}
        >
          <button
            type="button"
            disabled={!selectedBrand}
            onClick={() => setMobileOpenStep(mobileOpenStep === 2 ? 0 : 2)}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-between px-4 py-3 text-left"
          >
            <div className="flex items-center gap-2">
              {selectedYear ? (
                <CheckCircle2 className="h-4 w-4 text-[#005829]" />
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#29512F] text-[11px] font-bold text-white">
                  2
                </span>
              )}
              <span className="text-[14px] font-semibold text-[#122014]">
                Model Year {selectedYear ? `· ${selectedYear}` : ''}
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#444444] transition-transform ${
                mobileOpenStep === 2 ? 'rotate-180' : ''
              }`}
            />
          </button>

          {mobileOpenStep === 2 && selectedBrand && (
            <div className="border-t border-[#EAEAEA] p-3">
              <div className="grid grid-cols-3 gap-2">
                {availableYears.map((yr) => {
                  const isSelected = String(selectedYear) === String(yr);
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => handleSelectYear(yr)}
                      style={
                        isSelected
                          ? {
                              backgroundColor: brandMeta.accentHex,
                              borderColor: brandMeta.accentHex,
                              color: '#FFFFFF',
                            }
                          : undefined
                      }
                      className={`min-h-[44px] cursor-pointer rounded-[4px] border px-2 py-2 text-center text-[13px] font-semibold ${
                        isSelected
                          ? 'shadow-sm'
                          : 'border-[#DADADA] bg-white text-[#122014]'
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setVerifyFormMode('serial')}
                className="mt-3 min-h-[44px] cursor-pointer text-[13px] font-medium text-[#29512F] underline"
              >
                Not sure of year? Use serial number →
              </button>
            </div>
          )}
        </div>

        {/* Step 3 Mobile */}
        <div
          className={`rounded border border-[#DADADA] bg-[#FAFAFA] ${
            !selectedBrand || !selectedYear ? 'opacity-55' : ''
          }`}
        >
          <button
            type="button"
            disabled={!selectedBrand || !selectedYear}
            onClick={() => setMobileOpenStep(mobileOpenStep === 3 ? 0 : 3)}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-between px-4 py-3 text-left"
          >
            <div className="flex items-center gap-2">
              {selectedRow ? (
                <CheckCircle2 className="h-4 w-4 text-[#005829]" />
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#29512F] text-[11px] font-bold text-white">
                  3
                </span>
              )}
              <span className="text-[14px] font-semibold text-[#122014]">
                Model {selectedRow ? `· ${selectedRow.model}` : ''}
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-[#444444] transition-transform ${
                mobileOpenStep === 3 ? 'rotate-180' : ''
              }`}
            />
          </button>

          {mobileOpenStep === 3 && selectedBrand && selectedYear && (
            <div className="border-t border-[#EAEAEA] p-3">
              {availableModels.length > 15 && (
                <div className="relative mb-2.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#69727D]" />
                  <input
                    type="text"
                    placeholder="Type your model number..."
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
                    className="min-h-[44px] w-full rounded-[4px] border border-[#DADADA] bg-white pl-9 pr-3 text-[14px]"
                  />
                </div>
              )}
              <div className="grid max-h-[260px] grid-cols-2 gap-2 overflow-y-auto">
                {filteredModels.map((row) => {
                  const isSelected = selectedRow?.id === row.id;
                  const hp = extractHpBadge(row.notes);
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => handleSelectModel(row)}
                      style={
                        isSelected
                          ? {
                              backgroundColor: brandMeta.accentHex,
                              borderColor: brandMeta.accentHex,
                              color: '#FFFFFF',
                            }
                          : undefined
                      }
                      className={`min-h-[44px] cursor-pointer rounded-[4px] border px-3 py-2 text-left text-[13px] ${
                        isSelected
                          ? 'shadow-sm'
                          : 'border-[#DADADA] bg-white text-[#122014]'
                      }`}
                    >
                      <div className="font-semibold">{row.model}</div>
                      {hp && (
                        <div className={`text-[11px] ${isSelected ? 'text-white/90' : 'text-[#69727D]'}`}>
                          {hp}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setVerifyFormMode('missing')}
                className="mt-2.5 min-h-[44px] cursor-pointer text-[13px] font-medium text-[#29512F] underline"
              >
                Can&apos;t find your model? Verify fitment →
              </button>
            </div>
          )}
        </div>
      </div>

      {/* PATH D / MISSING MODEL VERIFICATION FORM */}
      {verifyFormMode && (
        <div className="mt-5">
          <FitmentVerificationForm
            initialBrand={selectedBrand}
            initialModel={selectedRow?.model || modelSearch}
            initialYear={selectedYear}
            initialSerialMode={verifyFormMode === 'serial'}
            onClose={() => setVerifyFormMode(null)}
          />
        </div>
      )}

      {/* RESULT PANEL */}
      {selectedRow && resolvedKit && !verifyFormMode && (
        <div className="tc-animate-fade-up mt-6 rounded-[6px] border-2 border-[#29512F]/25 bg-[#F8FAF8] p-5 sm:p-6">
          {/* Case A: Not yet stocked */}
          {selectedRow.status === 'Not yet stocked' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#B45309]">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  <span className="text-[16px] font-semibold">
                    We don&apos;t have a stocked kit for the {selectedRow.brand} {selectedRow.model} yet.
                  </span>
                </div>
              </div>
              <p className="text-[14px] text-[#444444]">
                Send us your tractor details and ROPS photo — our fabrication team can confirm custom compatibility or notify you as soon as this model is stocked.
              </p>
              <FitmentVerificationForm
                initialBrand={selectedRow.brand}
                initialModel={selectedRow.model}
                initialYear={selectedYear}
                reason={`Requesting fitment check for ${selectedRow.brand} ${selectedRow.model} (${selectedRow.status})`}
                compact
              />
            </div>
          ) : selectedRow.canopy_product === 'Accessory only - no canopy' ? (
            /* Case B: Factory Cab Model */
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#29512F]">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <span className="text-[16px] font-semibold">
                  Factory Cab Model — No Overhead Canopy Needed ({selectedRow.brand} {selectedRow.model})
                </span>
              </div>
              <p className="text-[14px] text-[#444444]">
                The <strong>{selectedRow.model}</strong> comes with a factory cab, so a ROPS canopy does not apply. Browse our step plates, grille guards, and tractor accessories or verify accessory fitment below.
              </p>
              <div className="flex flex-wrap gap-3">
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onClose) onClose();
                      onNavigate('shop', { brand: 'All', category: 'All' });
                    }}
                    className="min-h-[44px] cursor-pointer rounded-[3px] bg-[#005829] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#29512F]"
                  >
                    Browse Accessories in Shop
                  </button>
                )}
              </div>
            </div>
          ) : selectedRow.fitment_verified !== 'Yes' ? (
            /* Case C: Model in DB, fitment_verified = No -> Route to Verification Form (NO Add to Cart) */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DADADA] pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded bg-[#FEF3C7] px-2.5 py-1 text-[12px] font-semibold text-[#92400E]">
                    <AlertTriangle className="h-3.5 w-3.5" /> Fitment Verification Required Before Shipping
                  </span>
                  <h3 className="font-poppins-serif mt-2 text-[22px] font-semibold text-[#122014]">
                    {selectedYear ? `${selectedYear} ` : ''}
                    {selectedRow.brand} {selectedRow.model}
                  </h3>
                  <p className="mt-1 text-[14px] text-[#444444]">
                    Planned Kit: <strong>{resolvedKit.plainDescription}</strong>
                    {resolvedKit.price > 0 && (
                      <span className="ml-2 font-semibold text-[#29512F]">
                        (${resolvedKit.price.toFixed(2)})
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <img
                    src={resolvedKit.image}
                    alt={resolvedKit.title}
                    className="h-16 w-20 rounded border border-[#DADADA] bg-white object-contain p-1"
                  />
                  <img
                    src={resolvedKit.bracketImage}
                    alt={resolvedKit.bracketLabel}
                    className="h-16 w-16 rounded border border-[#DADADA] bg-white object-contain p-1"
                  />
                </div>
              </div>

              <p className="text-[14px] font-medium text-[#122014]">
                We need to confirm fitment for your <strong>{selectedRow.model}</strong> before we can ship. Send us your serial number and a quick ROPS photo — we&apos;ll verify within <strong>1 business day</strong>.
              </p>

              <FitmentVerificationForm
                initialBrand={selectedRow.brand}
                initialModel={selectedRow.model}
                initialYear={selectedYear}
                reason={`Pre-purchase verification for ${selectedRow.brand} ${selectedRow.model} (${resolvedKit.sku})`}
                compact
              />
            </div>
          ) : (
            /* Case D: fitment_verified = Yes -> Full "We've got you covered" Result Panel */
            <div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
                {/* Visuals: Side-by-side Top + Bracket */}
                <div className="flex items-center justify-center gap-3 md:col-span-4">
                  <div className="aspect-[4/3] w-2/3 overflow-hidden rounded border border-[#DADADA] bg-white p-2">
                    <img
                      src={resolvedKit.image}
                      alt={resolvedKit.topLabel}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="aspect-square w-1/3 overflow-hidden rounded border border-[#DADADA] bg-white p-1.5">
                    <img
                      src={resolvedKit.bracketImage}
                      alt={resolvedKit.bracketLabel}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>

                {/* Details + CTA */}
                <div className="md:col-span-8">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] px-3 py-1 text-[12px] font-semibold text-[#005829]">
                    <CheckCircle2 className="h-4 w-4" />
                    We&apos;ve got you covered — Confirmed Fitment
                  </div>

                  <h3 className="font-poppins-serif mt-2 text-[22px] font-semibold text-[#122014] sm:text-[24px]">
                    Your {selectedYear ? `${selectedYear} ` : ''}
                    {selectedRow.brand} {selectedRow.model}
                  </h3>

                  <p className="mt-1.5 text-[15px] font-medium text-[#29512F]">
                    Your canopy: {resolvedKit.plainDescription}
                  </p>

                  <div className="mt-3 flex flex-wrap items-baseline gap-3">
                    <span className="text-[28px] font-bold text-[#122014]">
                      ${resolvedKit.price.toFixed(2)}
                    </span>
                    <span className="text-[13px] font-medium text-[#4D592E]">
                      Ships in {resolvedKit.leadTimeDays} business days · SKU: {resolvedKit.sku}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={handleKitAddToCart}
                      className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[3px] bg-[#005829] px-7 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#29512F] sm:w-auto"
                    >
                      {addedFeedback ? (
                        <>
                          <Check className="h-4 w-4" />
                          Added Kit to Cart
                        </>
                      ) : (
                        <>
                          <ShoppingCart className="h-4 w-4" />
                          Add to Cart
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setVerifyFormMode('verify');
                        trackFitmentEvent('selector_verify_first', {
                          brand: selectedRow.brand,
                          model: selectedRow.model,
                        });
                      }}
                      className="min-h-[44px] cursor-pointer text-left text-[13px] font-semibold text-[#29512F] underline hover:text-[#005829]"
                    >
                      Need to verify fitment first? →
                    </button>

                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => {
                          if (onClose) onClose();
                          onNavigate('series', {
                            brand: selectedRow.brand,
                            series: selectedRow.series,
                          });
                        }}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 text-[13px] font-medium text-[#444444] hover:text-[#29512F]"
                      >
                        View {selectedRow.series} Guide <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#E5E7EB] pt-3 text-[12px] font-medium text-[#444444]">
                    <span className="inline-flex items-center gap-1 text-[#005829]">
                      <ShieldCheck className="h-3.5 w-3.5" /> Free fitment confirmation before you pay
                    </span>
                    <span>· Made in USA</span>
                    <span>· Bolt-on install</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FitmentSelectorModal({
  isOpen,
  onClose,
  onAddToCart,
  onNavigate,
  initialBrand = null,
  initialSeries = null,
  initialModel = null,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Find your tractor canopy"
    >
      <div className="relative h-full w-full overflow-y-auto bg-white p-4 sm:h-auto sm:max-h-[92vh] sm:max-w-[1040px] sm:rounded-[8px] sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[12px] font-semibold uppercase tracking-wider text-[#29512F]">
            Tractorcanopz Fitment Finder
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close canopy finder"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#F4F4F4] text-[#122014] hover:bg-[#DADADA]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <FitmentSelector
          initialBrand={initialBrand}
          initialSeries={initialSeries}
          initialModel={initialModel}
          onAddToCart={onAddToCart}
          onNavigate={onNavigate}
          onClose={onClose}
          compact
        />
      </div>
    </div>
  );
}
