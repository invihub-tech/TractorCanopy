import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ABOUT_PARAGRAPHS,
  COMPANY_INFO,
  DEALER_LOCATIONS,
  FAQ_GROUPS,
  HERO_SLIDES,
  INSTALLATION_GUIDES,
  NAV_ITEMS,
  PRODUCTS,
  TERMS_SECTIONS,
  TESTIMONIALS,
} from '../data/catalog';
import {
  BRAND_CONFIG,
  BRAND_ORDER,
  COMPONENTS_CATALOG,
  FITMENT_ROWS,
  KIT_METADATA,
  YEAR_BUTTONS_RECENT,
  rowMatchesYear,
  slugify,
} from '../data/fitmentDatabase';

const STORAGE_KEY = 'tc_admin_store_v1';
const AUTH_STORAGE_KEY = 'tc_admin_session_v1';
const DEALER_STORAGE_KEY = 'tc_dealer_session_v1';

const DEFAULT_CATEGORIES = [
  { id: 'cat-canopies', name: 'Canopies', slug: 'canopies', group: 'Canopies', showInNav: true },
  { id: 'cat-grille-guards', name: 'Grille Guards', slug: 'grille-guards', group: 'Accessories', showInNav: true },
  { id: 'cat-windshields', name: 'Windshields', slug: 'windshields', group: 'Accessories', showInNav: true },
  { id: 'cat-fire-hydrant', name: 'Fire Hydrant Holders', slug: 'fire-hydrant-holders', group: 'Accessories', showInNav: true },
  { id: 'cat-chainsaw', name: 'Chain Saw Holders', slug: 'chain-saw-holders', group: 'Accessories', showInNav: true },
  { id: 'cat-fans', name: 'Fans', slug: 'fans', group: 'Accessories', showInNav: true },
  { id: 'cat-hydraulic-guards', name: 'Hydraulic Filter Guards', slug: 'hydraulic-filter-guards', group: 'Accessories', showInNav: true },
  { id: 'cat-oil-guards', name: 'Oil Filter Guards', slug: 'oil-filter-guards', group: 'Accessories', showInNav: true },
  { id: 'cat-hardware', name: 'Hardware', slug: 'hardware', group: 'Accessories', showInNav: true },
  { id: 'cat-clamps', name: 'Quick Release Clamps', slug: 'quick-release-clamps', group: 'Accessories', showInNav: true },
  { id: 'cat-striping', name: 'Striping Kits', slug: 'striping-kits', group: 'Accessories', showInNav: true },
  { id: 'cat-wheel-spacers', name: 'Wheel Spacers', slug: 'wheel-spacers', group: 'Accessories', showInNav: true },
];

function buildDefaultState() {
  return {
    companyInfo: { ...COMPANY_INFO },
    heroSlides: [...HERO_SLIDES],
    aboutParagraphs: [...ABOUT_PARAGRAPHS],
    brands: { ...BRAND_CONFIG },
    brandOrder: [...BRAND_ORDER],
    categories: [...DEFAULT_CATEGORIES],
    products: [...PRODUCTS],
    fitmentRows: [...FITMENT_ROWS],
    kitMetadata: { ...KIT_METADATA },
    components: [...COMPONENTS_CATALOG],
    seriesPages: [],
    modelPages: [],
    testimonials: [...TESTIMONIALS],
    faqGroups: [...FAQ_GROUPS],
    installationGuides: [...INSTALLATION_GUIDES],
    termsSections: [...TERMS_SECTIONS],
    dealerLocations: [...DEALER_LOCATIONS],
    submissions: [],
  };
}

function loadPersistedState() {
  const defaults = buildDefaultState();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const mergedCompany = { ...defaults.companyInfo, ...(parsed.companyInfo || {}) };
    if (mergedCompany.logoSrc === '/assets/images/logo.jpg') {
      mergedCompany.logoSrc = defaults.companyInfo.logoSrc;
    }
    return {
      ...defaults,
      ...parsed,
      companyInfo: mergedCompany,
      brands: { ...defaults.brands, ...(parsed.brands || {}) },
      kitMetadata: { ...defaults.kitMetadata, ...(parsed.kitMetadata || {}) },
    };
  } catch {
    return defaults;
  }
}

function loadAdminSession() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadDealerSession() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(DEALER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [store, setStore] = useState(loadPersistedState);
  const [adminSession, setAdminSession] = useState(loadAdminSession);
  const adminToken = Boolean(adminSession);
  const [dealerSession, setDealerSession] = useState(loadDealerSession);
  const dealerToken = Boolean(dealerSession);
  const [sessionVerified, setSessionVerified] = useState(false);
  const [backendConnected, setBackendConnected] = useState(false);

  const applySnapshot = useCallback((snapshot) => {
    if (!snapshot) return;
    setStore((prev) => ({
      ...prev,
      ...snapshot,
    }));
  }, []);

  const broadcastSync = useCallback(() => {
    if (typeof window === 'undefined' || typeof window.BroadcastChannel !== 'function') return;
    try {
      const ch = new window.BroadcastChannel('tc_storefront_sync');
      ch.postMessage({ ts: Date.now() });
      ch.close();
    } catch {
      // ignore
    }
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront', { cache: 'no-store' });
      if (!res.ok) return null;
      const snapshot = await res.json();
      if (snapshot) {
        applySnapshot(snapshot);
        setBackendConnected(true);
      }
      return snapshot;
    } catch {
      return null;
    }
  }, [applySnapshot]);

  // Hydrate live state from SQLite backend on startup & keep tabs in sync
  useEffect(() => {
    let active = true;
    fetch('/api/storefront', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((snapshot) => {
        if (active && snapshot) {
          applySnapshot(snapshot);
          setBackendConnected(true);
        }
      })
      .catch(() => {
        if (active) setBackendConnected(false);
      });

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      refreshStorefront();
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    let bc = null;
    if (typeof window.BroadcastChannel === 'function') {
      try {
        bc = new window.BroadcastChannel('tc_storefront_sync');
        bc.onmessage = () => {
          if (active) refreshStorefront();
        };
      } catch {
        bc = null;
      }
    }

    const pollTimer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      refreshStorefront();
    }, 15000);

    return () => {
      active = false;
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (bc) bc.close();
      window.clearInterval(pollTimer);
    };
  }, [applySnapshot, refreshStorefront]);

  // Verify Admin & Dealer HttpOnly cookie sessions on mount cleanly (zero 401 console spam)
  useEffect(() => {
    let active = true;
    try {
      window.sessionStorage.removeItem('tc_admin_token_v1');
      window.sessionStorage.removeItem('tc_dealer_token_v1');
    } catch {
      // ignore
    }

    fetch('/api/session', { credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (!data || !data.ok) {
          setSessionVerified(true);
          return;
        }
        if (data.admin) {
          setAdminSession((prev) => ({ ...(prev || {}), ...data.admin }));
        } else {
          setAdminSession(null);
          try {
            window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
          } catch {
            // ignore
          }
        }
        if (data.dealer) {
          setDealerSession((prev) => ({ ...(prev || {}), ...data.dealer }));
        } else {
          setDealerSession(null);
          try {
            window.sessionStorage.removeItem(DEALER_STORAGE_KEY);
          } catch {
            // ignore
          }
        }
        setSessionVerified(true);
      })
      .catch(() => {
        if (active) setSessionVerified(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors
    }
  }, [store]);

  const adminFetch = useCallback(
    async (url, options = {}) => {
      const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      };
      const res = await fetch(url, {
        ...options,
        headers,
        credentials: 'same-origin',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setAdminSession(null);
          try {
            window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
          } catch {
            // ignore
          }
        }
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      if (data.snapshot) {
        applySnapshot(data.snapshot);
        broadcastSync();
      }
      setBackendConnected(true);
      return data;
    },
    [applySnapshot, broadcastSync]
  );

  // Build dynamic navigation items keeping existing structure while reflecting new Brands & Categories
  const navItems = useMemo(() => {
    const kubotaBase = NAV_ITEMS.find((n) => n.label === 'Brands')?.children?.find(
      (c) => c.label === 'Kubota'
    );

    const dynamicBrandChildren = store.brandOrder
      .filter((b) => store.brands[b] && store.brands[b].showInNav !== false)
      .map((brandName) => {
        if (brandName === 'Kubota' && kubotaBase) {
          return kubotaBase;
        }
        return {
          label: brandName,
          page: 'brand',
          filterBrand: brandName,
        };
      });

    const dynamicProductChildren = store.categories
      .filter((c) => c.showInNav !== false)
      .map((c) => ({
        label: c.name,
        page: 'products',
        filterCategory: c.name,
      }));

    return NAV_ITEMS.map((item) => {
      if (item.label === 'Brands') {
        return { ...item, page: 'brands', children: dynamicBrandChildren };
      }
      if (item.label === 'Products') {
        return { ...item, page: 'products', children: dynamicProductChildren };
      }
      return item;
    });
  }, [store.brandOrder, store.brands, store.categories]);

  // --- Admin Auth via Backend API (fail closed when backend is unreachable) ---
  const loginAdmin = async (emailInput, passwordInput) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      if (res.status >= 500) {
        throw new Error('Backend server unreachable');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || 'Invalid admin email or password.' };
      }
      const session = {
        ...data.user,
        loggedInAt: new Date().toISOString(),
      };
      setAdminSession(session);
      setSessionVerified(true);
      setBackendConnected(true);
      try {
        window.sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
      } catch {
        // ignore
      }
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Authentication service is unavailable. Ensure the backend server is running.',
      };
    }
  };

  const logoutAdmin = () => {
    setAdminSession(null);
    try {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
  };

  // --- Dealer Account Auth & Portal API ---
  const loginDealer = async (emailInput, passwordInput) => {
    try {
      const res = await fetch('/api/dealer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });
      if (res.status >= 500) {
        throw new Error('Backend server unreachable');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || 'Invalid dealer email or password.' };
      }
      const session = {
        ...data.dealer,
        loggedInAt: new Date().toISOString(),
      };
      setDealerSession(session);
      setSessionVerified(true);
      try {
        window.sessionStorage.setItem(DEALER_STORAGE_KEY, JSON.stringify(session));
      } catch {
        // ignore
      }
      return { ok: true, dealer: session };
    } catch {
      return { ok: false, error: 'Unable to reach dealer authentication service.' };
    }
  };

  const registerDealer = async (payload) => {
    try {
      const res = await fetch('/api/dealer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || 'Dealer registration failed.' };
      }
      return { ok: true, message: data.message, status: data.status };
    } catch {
      return { ok: false, error: 'Unable to reach dealer registration service.' };
    }
  };

  const logoutDealer = () => {
    setDealerSession(null);
    try {
      window.sessionStorage.removeItem(DEALER_STORAGE_KEY);
    } catch {
      // ignore
    }
    fetch('/api/dealer/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
  };

  const fetchDealerOrders = useCallback(async () => {
    if (!dealerToken || !sessionVerified) return [];
    try {
      const res = await fetch('/api/dealer/orders', {
        credentials: 'same-origin',
      });
      if (!res.ok) return [];
      const data = await res.json();
      return data.orders || [];
    } catch {
      return [];
    }
  }, [dealerToken, sessionVerified]);

  const getDealerPrice = useCallback(
    (price) => {
      if (price === null || price === undefined) return null;
      const numeric = Number(price);
      if (!dealerSession || Number.isNaN(numeric)) return numeric;
      const pct = Number(dealerSession.discountPercent || 20);
      return Number((numeric * (1 - pct / 100)).toFixed(2));
    },
    [dealerSession]
  );

  // --- Admin Dealer Account Management ---
  const fetchAdminDealers = useCallback(async () => {
    if (!adminToken) return [];
    try {
      const data = await adminFetch('/api/admin/dealers');
      return data.dealers || [];
    } catch {
      return [];
    }
  }, [adminToken, adminFetch]);

  const createAdminDealer = async (payload) => {
    return adminFetch('/api/admin/dealers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  };

  const updateAdminDealer = async (id, patch) => {
    return adminFetch(`/api/admin/dealers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  };

  const deleteAdminDealer = async (id) => {
    return adminFetch(`/api/admin/dealers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  };

  // --- Admin Dealer Locator Directory Management ---
  const fetchAdminDealerLocations = useCallback(async () => {
    if (adminToken) {
      try {
        const data = await adminFetch('/api/admin/dealer-locations');
        return data.locations || [];
      } catch {
        // fall through to store state
      }
    }
    return store.dealerLocations || [];
  }, [adminToken, adminFetch, store.dealerLocations]);

  const createDealerLocation = async (payload) => {
    if (adminToken) {
      try {
        return await adminFetch('/api/admin/dealer-locations', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      } catch (err) {
        if (backendConnected) throw err;
      }
    }
    const item = {
      id: `loc-${Date.now().toString(36)}`,
      name: String(payload.name || '').trim(),
      state: String(payload.state || '').trim().toUpperCase(),
      city: String(payload.city || '').trim(),
      zip: String(payload.zip || '').trim(),
      address: String(payload.address || '').trim(),
      phone: String(payload.phone || '').trim(),
      brandsCarried: String(payload.brandsCarried || '').trim(),
      active: payload.active !== false,
    };
    setStore((prev) => ({
      ...prev,
      dealerLocations: [...(prev.dealerLocations || []), item],
    }));
    return { ok: true, id: item.id };
  };

  const updateDealerLocation = async (id, patch) => {
    if (adminToken) {
      try {
        return await adminFetch(`/api/admin/dealer-locations/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
      } catch (err) {
        if (backendConnected) throw err;
      }
    }
    setStore((prev) => ({
      ...prev,
      dealerLocations: (prev.dealerLocations || []).map((loc) =>
        loc.id === id ? { ...loc, ...patch } : loc
      ),
    }));
    return { ok: true };
  };

  const deleteDealerLocation = async (id) => {
    if (adminToken) {
      try {
        return await adminFetch(`/api/admin/dealer-locations/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
      } catch (err) {
        if (backendConnected) throw err;
      }
    }
    setStore((prev) => ({
      ...prev,
      dealerLocations: (prev.dealerLocations || []).filter((loc) => loc.id !== id),
    }));
    return { ok: true };
  };

  // --- Brand CRUD ---
  const addBrand = async (brandData) => {
    const name = brandData.name.trim();
    if (!name) return;
    if (adminToken) {
      try {
        await adminFetch('/api/admin/brands', {
          method: 'POST',
          body: JSON.stringify(brandData),
        });
        return;
      } catch {
        // fallback below if server unavailable
      }
    }
    const slug = slugify(name);
    setStore((prev) => ({
      ...prev,
      brands: {
        ...prev.brands,
        [name]: {
          name,
          slug,
          accentHex: brandData.accentHex || '#29512F',
          defaultColor: brandData.defaultColor || 'Black',
          tagline: brandData.tagline || `${name} Tractor & Equipment Canopies`,
          logoUrl: String(brandData.logoUrl || '').trim(),
          showInNav: brandData.showInNav !== false,
        },
      },
      brandOrder: prev.brandOrder.includes(name) ? prev.brandOrder : [...prev.brandOrder, name],
    }));
  };

  const updateBrand = async (brandKey, patch) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/brands/${encodeURIComponent(brandKey)}`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        });
        return;
      } catch {
        // fallback below
      }
    }
    setStore((prev) => ({
      ...prev,
      brands: {
        ...prev.brands,
        [brandKey]: {
          ...prev.brands[brandKey],
          ...patch,
          name: brandKey,
        },
      },
    }));
  };

  const deleteBrand = async (brandKey) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/brands/${encodeURIComponent(brandKey)}`, {
          method: 'DELETE',
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => {
      const nextBrands = { ...prev.brands };
      delete nextBrands[brandKey];
      return {
        ...prev,
        brands: nextBrands,
        brandOrder: prev.brandOrder.filter((b) => b !== brandKey),
      };
    });
  };

  // --- Category CRUD ---
  const addCategory = async (catData) => {
    const name = catData.name.trim();
    if (!name) return;
    if (adminToken) {
      try {
        await adminFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify(catData),
        });
        return;
      } catch {
        // fallback
      }
    }
    const id = `cat-${slugify(name)}-${Date.now().toString(36)}`;
    setStore((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          id,
          name,
          slug: slugify(name),
          group: catData.group || 'Accessories',
          showInNav: catData.showInNav !== false,
        },
      ],
    }));
  };

  const updateCategory = async (id, patch) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => {
      const existing = prev.categories.find((c) => c.id === id);
      const oldName = existing?.name;
      const newName = patch.name ? patch.name.trim() : oldName;
      return {
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id ? { ...c, ...patch, name: newName, slug: slugify(newName) } : c
        ),
        products:
          oldName && newName && oldName !== newName
            ? prev.products.map((p) => (p.category === oldName ? { ...p, category: newName } : p))
            : prev.products,
      };
    });
  };

  const deleteCategory = async (id) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
  };

  // --- Product CRUD ---
  const addProduct = async (productData) => {
    if (adminToken) {
      try {
        const res = await adminFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(productData),
        });
        return res;
      } catch {
        // fallback
      }
    }
    const id = productData.id || `${slugify(productData.name)}-${Date.now().toString(36)}`;
    const slug = slugify(productData.name);
    const gallery =
      productData.gallery && productData.gallery.length > 0
        ? productData.gallery
        : [productData.image || '/assets/images/l-series.jpg'];

    const newProduct = {
      id,
      slug,
      name: productData.name.trim(),
      brand: productData.brand || 'Kubota',
      category: productData.category || 'Canopies',
      subCategory: productData.subCategory || 'COMPACT TRACTORS',
      regularPrice:
        productData.regularPrice === '' || productData.regularPrice === null
          ? null
          : Number(productData.regularPrice),
      salePrice:
        productData.salePrice === '' || productData.salePrice === null
          ? null
          : Number(productData.salePrice),
      isNew: Boolean(productData.isNew),
      onSale: Boolean(productData.onSale),
      featuredOnHome: Boolean(productData.featuredOnHome),
      rating: Number(productData.rating || 5.0),
      image: productData.image || '/assets/images/l-series.jpg',
      gallery,
      alt: productData.alt || productData.name.trim(),
      videoUrl: productData.videoUrl || '',
      videoTitle: productData.videoTitle || '',
      shortDesc: productData.shortDesc || '',
      descriptionTab: productData.descriptionTab || productData.shortDesc || '',
      specs: Array.isArray(productData.specs) ? productData.specs : [],
      weight: productData.weight || null,
      dimensions: productData.dimensions || null,
      colors: productData.colors || undefined,
      colorHex: productData.colorHex || '#DF5A16',
      accentHex: productData.accentHex || '#292929',
      sku: productData.sku || id.toUpperCase(),
      stockStatus: productData.stockStatus || 'In Stock',
      leadTimeDays: Number(productData.leadTimeDays || 3),
      fitmentNotes: productData.fitmentNotes || '',
      includedItems: Array.isArray(productData.includedItems)
        ? productData.includedItems
        : [],
      installNotes: productData.installNotes || '',
      warrantyText: productData.warrantyText || '',
      shippingText: productData.shippingText || '',
      visualType: 'canopy-tractor',
    };

    setStore((prev) => ({
      ...prev,
      products: [newProduct, ...prev.products],
    }));
    return newProduct;
  };

  const updateProduct = async (id, patch) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id
          ? {
              ...p,
              ...patch,
              gallery:
                patch.image && (!p.gallery || p.gallery[0] === p.image)
                  ? [patch.image, ...(p.gallery || []).slice(1)]
                  : patch.gallery || p.gallery,
            }
          : p
      ),
    }));
  };

  const deleteProduct = async (id) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  };

  // --- Fitment & Kit CRUD ---
  const addFitmentRow = async (rowData) => {
    if (adminToken) {
      try {
        await adminFetch('/api/admin/fitment', {
          method: 'POST',
          body: JSON.stringify(rowData),
        });
        return;
      } catch {
        // fallback
      }
    }
    const newRow = {
      id: `fit-${Date.now().toString(36)}`,
      brand: rowData.brand || 'Kubota',
      series: rowData.series || 'Standard Series',
      series_family: rowData.series_family || '',
      model: rowData.model.trim(),
      year_start: Number(rowData.year_start || 2020),
      year_end: rowData.year_end === 'present' ? 'present' : Number(rowData.year_end || 2026),
      tractor_type: rowData.tractor_type || 'Compact',
      rops_profile: rowData.rops_profile || '3x2 Rectangular',
      rops_width: rowData.rops_width || '[VERIFY]',
      rops_angle: rowData.rops_angle || 'Standard',
      canopy_product: rowData.canopy_product || 'Side Mount - Large',
      mount_type: rowData.mount_type || 'Side Mount',
      top_size: rowData.top_size || 'Large',
      top_color_default: rowData.top_color_default || 'Orange',
      bracket_profile: rowData.bracket_profile || 'Standard ROPS',
      kit_sku: rowData.kit_sku || 'KIT-TM-LRG-ORG-STD',
      kit_price: Number(rowData.kit_price || 0),
      fitment_verified: rowData.fitment_verified || 'No',
      status: rowData.status || 'Active',
      verified_date: rowData.fitment_verified === 'Yes' ? new Date().toISOString().slice(0, 10) : '',
      notes: rowData.notes || '',
    };
    setStore((prev) => ({
      ...prev,
      fitmentRows: [newRow, ...prev.fitmentRows],
    }));
  };

  const updateFitmentRow = async (id, patch) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/fitment/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => ({
      ...prev,
      fitmentRows: prev.fitmentRows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const deleteFitmentRow = async (id) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/fitment/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => ({
      ...prev,
      fitmentRows: prev.fitmentRows.filter((r) => r.id !== id),
    }));
  };

  const addKitMetadata = async (kitPayload) => {
    const sku = String(kitPayload.sku || '').trim().toUpperCase();
    const title = String(kitPayload.title || '').trim();
    if (!sku || !title) throw new Error('Kit SKU and title are required.');
    if (adminToken) {
      return adminFetch('/api/admin/kits', {
        method: 'POST',
        body: JSON.stringify({ ...kitPayload, sku, title }),
      });
    }
    setStore((prev) => ({
      ...prev,
      kitMetadata: {
        ...prev.kitMetadata,
        [sku]: {
          sku,
          title,
          plainDescription: kitPayload.plainDescription || title,
          topLabel: kitPayload.topLabel || 'Aluminum Top',
          bracketLabel: kitPayload.bracketLabel || 'Standard ROPS Bracket',
          image: kitPayload.image || '/assets/images/l-series.jpg',
          bracketImage: kitPayload.bracketImage || '/assets/images/clamps.jpg',
          weight: kitPayload.weight || '60 lbs',
          dimensions: kitPayload.dimensions || '60 × 45 × 3 in',
          price: Number(kitPayload.price || 0),
          leadTimeDays: Number(kitPayload.leadTimeDays || 3),
        },
      },
    }));
    return { ok: true, sku };
  };

  const updateKitMetadata = async (sku, patch) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/kits/${encodeURIComponent(sku)}`, {
          method: 'PUT',
          body: JSON.stringify(patch),
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => ({
      ...prev,
      kitMetadata: {
        ...prev.kitMetadata,
        [sku]: {
          ...prev.kitMetadata[sku],
          ...patch,
        },
      },
    }));
  };

  const deleteKitMetadata = async (sku, force = false) => {
    if (adminToken) {
      return adminFetch(
        `/api/admin/kits/${encodeURIComponent(sku)}${force ? '?force=1' : ''}`,
        { method: 'DELETE' }
      );
    }
    setStore((prev) => {
      const next = { ...prev.kitMetadata };
      delete next[sku];
      return { ...prev, kitMetadata: next };
    });
    return { ok: true };
  };

  // --- Site Settings & Content CRUD ---
  const saveSettings = async (settingsPatch) => {
    if (adminToken) {
      try {
        await adminFetch('/api/admin/settings', {
          method: 'PUT',
          body: JSON.stringify(settingsPatch),
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => ({
      ...prev,
      ...settingsPatch,
      companyInfo: settingsPatch.companyInfo
        ? { ...prev.companyInfo, ...settingsPatch.companyInfo }
        : prev.companyInfo,
    }));
  };

  const updateCompanyInfo = (patch) =>
    saveSettings({ companyInfo: { ...store.companyInfo, ...patch } });

  const updateHeroSlides = (slides) => saveSettings({ heroSlides: slides });

  const updateAboutParagraphs = (paragraphs) => saveSettings({ aboutParagraphs: paragraphs });

  const updateFaqGroups = (groups) => saveSettings({ faqGroups: groups });

  const updateInstallationGuides = (guides) =>
    saveSettings({ installationGuides: guides });

  const updateTermsSections = (sections) =>
    saveSettings({ termsSections: sections });

  const addTestimonial = async (item) => {
    if (adminToken) {
      try {
        await adminFetch('/api/admin/testimonials', {
          method: 'POST',
          body: JSON.stringify(item),
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => ({
      ...prev,
      testimonials: [item, ...prev.testimonials],
    }));
  };

  const deleteTestimonial = async (idx) => {
    if (adminToken) {
      try {
        await adminFetch(`/api/admin/testimonials/${idx}`, {
          method: 'DELETE',
        });
        return;
      } catch {
        // fallback
      }
    }
    setStore((prev) => ({
      ...prev,
      testimonials: prev.testimonials.filter((_, i) => i !== idx),
    }));
  };

  // --- Public Submissions, Fitment Verification, & Orders ---
  const submitFitmentVerification = async (payload) => {
    try {
      const res = await fetch('/api/fitment/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        setBackendConnected(true);
        return data;
      }
    } catch {
      // fallback to local memory
    }
    const entry = {
      id: `sub-${Date.now().toString(36)}`,
      type: 'fitment_verification',
      createdAt: new Date().toISOString(),
      ...payload,
    };
    setStore((prev) => ({
      ...prev,
      submissions: [entry, ...prev.submissions].slice(0, 100),
    }));
    return { ok: true, id: entry.id };
  };

  const recordSubmission = async (type, payload) => {
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, ...payload }),
      });
      if (res.ok) {
        setBackendConnected(true);
        return await res.json();
      }
    } catch {
      // fallback
    }
    const entry = {
      id: `sub-${Date.now().toString(36)}`,
      type,
      createdAt: new Date().toISOString(),
      ...payload,
    };
    setStore((prev) => ({
      ...prev,
      submissions: [entry, ...prev.submissions].slice(0, 100),
    }));
    return { ok: true, id: entry.id };
  };

  const trackEvent = useCallback((eventName, payload = {}) => {
    if (!eventName || typeof fetch !== 'function') return;
    try {
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventName, payload }),
        keepalive: true,
      }).catch(() => {
        // telemetry is non-blocking
      });
    } catch {
      // ignore
    }
  }, []);

  const placeOrder = async (orderPayload) => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(orderPayload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || `Order failed (${res.status})` };
      }
      setBackendConnected(true);
      return data;
    } catch {
      return {
        ok: false,
        error: 'Unable to reach order checkout service. Please try again.',
      };
    }
  };

  const fetchAdminInbox = useCallback(async () => {
    if (!adminToken || !sessionVerified) {
      return {
        submissions: store.submissions,
        orders: [],
        analytics: [],
      };
    }
    try {
      const [subRes, ordRes, anaRes] = await Promise.all([
        adminFetch('/api/admin/submissions'),
        adminFetch('/api/admin/orders'),
        adminFetch('/api/admin/analytics/summary'),
      ]);
      return {
        submissions: subRes.submissions || [],
        orders: ordRes.orders || [],
        analytics: anaRes.summary || [],
      };
    } catch {
      return {
        submissions: store.submissions,
        orders: [],
        analytics: [],
      };
    }
  }, [adminToken, sessionVerified, adminFetch, store.submissions]);

  const updateSubmissionStatus = async (id, status) => {
    if (!adminToken) return;
    await adminFetch(`/api/admin/submissions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  };

  const verifyFitmentFromSubmission = async (id, options = {}) => {
    if (!adminToken) return null;
    return adminFetch(`/api/admin/submissions/${encodeURIComponent(id)}/verify-fitment`, {
      method: 'POST',
      body: JSON.stringify(options),
    });
  };

  const resetStoreToDefaults = async () => {
    if (adminToken) {
      try {
        await adminFetch('/api/admin/reset', { method: 'POST' });
        return;
      } catch {
        // fallback
      }
    }
    const defaults = buildDefaultState();
    setStore(defaults);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const exportStoreJson = () => JSON.stringify(store, null, 2);

  const exportBackendJson = async () => {
    if (adminToken) {
      try {
        const snapshot = await adminFetch('/api/admin/export');
        return JSON.stringify(snapshot, null, 2);
      } catch {
        // fallback to local store snapshot
      }
    }
    return JSON.stringify(store, null, 2);
  };

  const fetchFitmentQuery = useCallback(async (params = {}) => {
    try {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== '' && v !== 'All') {
          qs.set(k, String(v).trim());
        }
      });
      const res = await fetch(`/api/fitment${qs.toString() ? `?${qs.toString()}` : ''}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }, []);

  const fetchSeriesDetail = useCallback(async (slug) => {
    if (!slug) return null;
    try {
      const res = await fetch(`/api/series/${encodeURIComponent(slug)}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }, []);

  const fetchModelDetail = useCallback(async (slug) => {
    if (!slug) return null;
    try {
      const res = await fetch(`/api/models/${encodeURIComponent(slug)}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }, []);

  const fetchDealerLocationsQuery = useCallback(async (params = {}) => {
    try {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== '' && v !== 'ALL') {
          qs.set(k, String(v).trim());
        }
      });
      const res = await fetch(
        `/api/dealer-locations${qs.toString() ? `?${qs.toString()}` : ''}`
      );
      if (!res.ok) return null;
      const data = await res.json();
      return data.locations || [];
    } catch {
      return null;
    }
  }, []);

  const importStoreJson = (jsonText) => {
    const parsed = JSON.parse(jsonText);
    const defaults = buildDefaultState();
    setStore({
      ...defaults,
      ...parsed,
      companyInfo: { ...defaults.companyInfo, ...(parsed.companyInfo || {}) },
    });
  };

  // --- Reactive Fitment Query Helpers (bound to live store) ---
  const getYearsForBrand = (brand, series = null) => {
    const rows = store.fitmentRows.filter(
      (r) => r.brand === brand && (!series || r.series === series)
    );
    if (rows.length === 0) return [];
    const hasPre2014 = rows.some((r) => Number(r.year_start) < 2014);
    const recent = YEAR_BUTTONS_RECENT.filter((y) => rows.some((r) => rowMatchesYear(r, y)));
    return hasPre2014 ? [...recent, 'Pre-2014'] : recent;
  };

  const getSeriesForBrand = (brand) => {
    const map = new Map();
    store.fitmentRows
      .filter((r) => r.brand === brand)
      .forEach((r) => {
        if (!map.has(r.series)) {
          map.set(r.series, {
            brand: r.brand,
            series: r.series,
            slug: slugify(`${r.brand}-${r.series}`),
            models: [],
            verifiedCount: 0,
          });
        }
        const entry = map.get(r.series);
        entry.models.push(r);
        if (r.fitment_verified === 'Yes') entry.verifiedCount += 1;
      });
    return Array.from(map.values());
  };

  const getModelsForSelection = (brand, year, series = null) =>
    store.fitmentRows.filter(
      (r) => r.brand === brand && (!series || r.series === series) && rowMatchesYear(r, year)
    );

  const resolveKitForRow = (row) => {
    if (!row) return null;
    const meta = store.kitMetadata[row.kit_sku];
    const price =
      row.kit_price && Number(row.kit_price) > 0
        ? Number(row.kit_price)
        : Number(meta?.price || 0);
    return {
      sku: row.kit_sku,
      title: meta?.title || row.canopy_product,
      plainDescription:
        meta?.plainDescription ||
        `${row.top_size} Aluminum Top in ${row.top_color_default} + ${row.bracket_profile} Bracket Kit`,
      topLabel: meta?.topLabel || `${row.top_size} Aluminum Top (${row.top_color_default})`,
      bracketLabel: meta?.bracketLabel || row.bracket_profile,
      image: meta?.image || '/assets/images/l-series.jpg',
      bracketImage: meta?.bracketImage || '/assets/images/clamps.jpg',
      weight: meta?.weight || '60 lbs',
      dimensions: meta?.dimensions || '60 × 45 × 3 in',
      price,
      leadTimeDays: meta?.leadTimeDays || 3,
      catalogProductId: meta?.catalogProductId || null,
    };
  };

  const value = {
    ...store,
    backendConnected,
    refreshStorefront,
    navItems,
    adminSession,
    sessionVerified,
    loginAdmin,
    logoutAdmin,
    dealerSession,
    loginDealer,
    registerDealer,
    logoutDealer,
    fetchDealerOrders,
    getDealerPrice,
    fetchAdminDealers,
    createAdminDealer,
    updateAdminDealer,
    deleteAdminDealer,
    fetchAdminDealerLocations,
    createDealerLocation,
    updateDealerLocation,
    deleteDealerLocation,
    addBrand,
    updateBrand,
    deleteBrand,
    addCategory,
    updateCategory,
    deleteCategory,
    addProduct,
    updateProduct,
    deleteProduct,
    addFitmentRow,
    updateFitmentRow,
    deleteFitmentRow,
    addKitMetadata,
    updateKitMetadata,
    deleteKitMetadata,
    updateCompanyInfo,
    updateHeroSlides,
    updateAboutParagraphs,
    addTestimonial,
    deleteTestimonial,
    updateFaqGroups,
    updateInstallationGuides,
    updateTermsSections,
    submitFitmentVerification,
    recordSubmission,
    trackEvent,
    placeOrder,
    fetchAdminInbox,
    updateSubmissionStatus,
    verifyFitmentFromSubmission,
    resetStoreToDefaults,
    exportStoreJson,
    exportBackendJson,
    importStoreJson,
    fetchFitmentQuery,
    fetchSeriesDetail,
    fetchModelDetail,
    fetchDealerLocationsQuery,
    getYearsForBrand,
    getSeriesForBrand,
    getModelsForSelection,
    resolveKitForRow,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
