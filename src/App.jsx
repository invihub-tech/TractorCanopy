import React, { useEffect, useState } from 'react';
import { useStore } from './context/StoreContext';
import Header from './components/Header';
import Footer from './components/Footer';
import FloatingWidgets from './components/FloatingWidgets';
import HomePage from './components/HomePage';
import ShopPage from './components/ShopPage';
import ProductsPage from './components/ProductsPage';
import ProductDetailPage from './components/ProductDetailPage';
import CartPage from './components/CartPage';
import CheckoutPage from './components/CheckoutPage';
import {
  AboutPage,
  ContactPage,
  DealerPage,
  FaqPage,
  InstallationPage,
  OrderTrackingPage,
  TermsPage,
  TestimonialsPage,
} from './components/InnerPages';
import { QuickViewModal, EnquireModal } from './components/Modals';
import { FitmentSelectorModal } from './components/FitmentSelector';
import {
  FitmentPage,
  SeriesPage,
  ModelPage,
} from './components/CatalogArchitecturePages';
import { BrandsPage, BrandPage } from './components/BrandPages';
import AdminBackOffice from './components/AdminBackOffice';
import DealerPortalPage from './components/DealerPortalPage';
import SearchOverlayModal from './components/SearchOverlayModal';

export default function App() {
  const { products, dealerSession, getDealerPrice, trackEvent } = useStore();
  const [currentPage, setCurrentPage] = useState(() => {
    if (typeof window === 'undefined') return 'home';
    if (window.location.hash === '#/admin') return 'admin';
    if (window.location.hash === '#/dealer') return 'dealer-portal';
    return 'home';
  });
  const [selectedProduct, setSelectedProduct] = useState(
    () => products[2] || products[0]
  ); // Default L Series
  const [shopFilters, setShopFilters] = useState({ brand: 'All', category: 'All' });
  const [productsCategoryFilter, setProductsCategoryFilter] = useState('All');
  const [fitmentRoute, setFitmentRoute] = useState({
    brand: 'Kubota',
    series: null,
    model: null,
  });
  const [fitmentModalOpen, setFitmentModalOpen] = useState(false);
  const [fitmentModalBrand, setFitmentModalBrand] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [wishlistIds, setWishlistIds] = useState(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem('tc_wishlist_ids_v1');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [enquireOpen, setEnquireOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage, selectedProduct, fitmentRoute]);

  useEffect(() => {
    try {
      window.localStorage.setItem('tc_wishlist_ids_v1', JSON.stringify(wishlistIds));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    if (currentPage === 'admin' || currentPage === 'dealer-portal') return undefined;
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2400);
  };

  const handleNavigate = (page, filters = null) => {
    if (page === 'brand' || page === 'series' || page === 'model') {
      setFitmentRoute({
        brand: filters?.brand || 'Kubota',
        series: filters?.series || null,
        model: filters?.model || null,
      });
    } else if (page === 'products') {
      setProductsCategoryFilter(filters?.category || 'All');
    } else if (filters) {
      setShopFilters({
        brand: filters.brand || 'All',
        category: filters.category || 'All',
      });
    } else if (page === 'shop') {
      setShopFilters({ brand: 'All', category: 'All' });
    }
    setCurrentPage(page);
    if (page === 'checkout') {
      trackEvent('checkout_started', {
        itemCount: cartItems.reduce((sum, i) => sum + i.quantity, 0),
        isDealer: Boolean(dealerSession),
      });
    }
    if (typeof window !== 'undefined') {
      if (page === 'admin') {
        window.history.replaceState(null, '', '#/admin');
      } else if (page === 'dealer-portal') {
        window.history.replaceState(null, '', '#/dealer');
      } else if (
        window.location.hash === '#/admin' ||
        window.location.hash === '#/dealer'
      ) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
  };

  const handleOpenFitmentModal = (brand = null) => {
    setFitmentModalBrand(typeof brand === 'string' ? brand : null);
    setFitmentModalOpen(true);
  };

  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
    setCurrentPage('product');
    if (product?.id) {
      trackEvent('product_view', {
        productId: product.id,
        brand: product.brand,
        category: product.category,
      });
    }
  };

  const handleAddToCart = (product, quantity = 1) => {
    if (product.salePrice === null) return;
    trackEvent('add_to_cart', {
      productId: product.id,
      name: product.name,
      quantity,
      isDealer: Boolean(dealerSession),
    });
    const finalUnitPrice = dealerSession
      ? getDealerPrice(product.salePrice)
      : product.salePrice;
    const cartProduct = dealerSession
      ? {
          ...product,
          salePrice: finalUnitPrice,
          fitmentContext:
            product.fitmentContext ||
            `Dealer Tier (${dealerSession.discountPercent}% off MSRP)`,
        }
      : product;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === cartProduct.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === cartProduct.id
            ? { ...item, product: cartProduct, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product: cartProduct, quantity }];
    });
    showToast(`Added "${product.name}" to cart`);
  };

  const handleUpdateQty = (productId, nextQty) => {
    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: nextQty } : item
      )
    );
  };

  const handleRemoveItem = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleToggleWishlist = (productId) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cartItems.reduce(
    (sum, item) => sum + item.product.salePrice * item.quantity,
    0
  );

  if (currentPage === 'admin') {
    return (
      <div className="min-h-screen bg-[#F3F5F4] text-[#122014]">
        <AdminBackOffice onNavigate={handleNavigate} />
        {toastMsg && (
          <div className="tc-animate-fade-up fixed bottom-5 right-5 z-50 rounded-md bg-[#122014] px-5 py-2.5 text-[14px] font-medium text-white shadow-xl">
            {toastMsg}
          </div>
        )}
      </div>
    );
  }

  if (currentPage === 'dealer-portal') {
    return (
      <div className="min-h-screen bg-[#F3F5F4] text-[#122014]">
        <DealerPortalPage
          onNavigate={handleNavigate}
          onAddToCart={handleAddToCart}
          onSelectProduct={handleSelectProduct}
          cartItems={cartItems}
          cartCount={cartCount}
          cartSubtotal={cartSubtotal}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
        />
        {toastMsg && (
          <div className="tc-animate-fade-up fixed bottom-5 right-5 z-50 rounded-md bg-[#122014] px-5 py-2.5 text-[14px] font-medium text-white shadow-xl">
            {toastMsg}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#122014]">
      <Header
        currentPage={currentPage}
        onNavigate={handleNavigate}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        onOpenCart={() => handleNavigate('cart')}
        onOpenFitmentModal={() => handleOpenFitmentModal(null)}
        onOpenSearch={() => setSearchOpen(true)}
        mobileOpen={mobileMenuOpen}
        onSetMobileOpen={setMobileMenuOpen}
      />

      <FloatingWidgets
        onNavigate={handleNavigate}
        onOpenFitmentModal={handleOpenFitmentModal}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        cartCount={cartCount}
      />

      <div className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            onSelectProduct={handleSelectProduct}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'fitment' && (
          <FitmentPage
            onAddToCart={handleAddToCart}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'brands' && (
          <BrandsPage onNavigate={handleNavigate} />
        )}
        {currentPage === 'brand' && (
          <BrandPage
            brand={fitmentRoute.brand}
            onAddToCart={handleAddToCart}
            onNavigate={handleNavigate}
            onSelectProduct={handleSelectProduct}
          />
        )}
        {currentPage === 'series' && (
          <SeriesPage
            brand={fitmentRoute.brand}
            series={fitmentRoute.series}
            onAddToCart={handleAddToCart}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'model' && (
          <ModelPage
            brand={fitmentRoute.brand}
            model={fitmentRoute.model}
            onAddToCart={handleAddToCart}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'products' && (
          <ProductsPage
            initialCategory={productsCategoryFilter}
            onClearCategory={() => setProductsCategoryFilter('All')}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'shop' && (
          <ShopPage
            activeFilters={shopFilters}
            onClearFilters={() => setShopFilters({ brand: 'All', category: 'All' })}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onQuickView={(prod) => setQuickViewProduct(prod)}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'product' && (
          <ProductDetailPage
            product={selectedProduct}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onNavigate={handleNavigate}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onOpenEnquire={() => setEnquireOpen(true)}
            onOpenFitmentModal={handleOpenFitmentModal}
          />
        )}
        {currentPage === 'cart' && (
          <CartPage
            cartItems={cartItems}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'checkout' && (
          <CheckoutPage
            cartItems={cartItems}
            onClearCart={() => setCartItems([])}
            onNavigate={handleNavigate}
          />
        )}
        {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
        {currentPage === 'contact' && <ContactPage onNavigate={handleNavigate} />}
        {currentPage === 'become-a-dealer' && <DealerPage onNavigate={handleNavigate} />}
        {currentPage === 'faq' && <FaqPage onNavigate={handleNavigate} />}
        {currentPage === 'installation' && (
          <InstallationPage onNavigate={handleNavigate} />
        )}
        {currentPage === 'terms' && <TermsPage onNavigate={handleNavigate} />}
        {currentPage === 'track-order' && (
          <OrderTrackingPage onNavigate={handleNavigate} />
        )}
        {currentPage === 'testimonials' && (
          <TestimonialsPage onNavigate={handleNavigate} />
        )}
        {currentPage === 'admin' && (
          <AdminBackOffice onNavigate={handleNavigate} />
        )}
      </div>

      <Footer onNavigate={handleNavigate} />

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        onViewFull={handleSelectProduct}
      />

      <EnquireModal
        isOpen={enquireOpen}
        onClose={() => setEnquireOpen(false)}
      />

      <FitmentSelectorModal
        isOpen={fitmentModalOpen}
        onClose={() => setFitmentModalOpen(false)}
        onAddToCart={handleAddToCart}
        onNavigate={handleNavigate}
        initialBrand={fitmentModalBrand}
      />

      <SearchOverlayModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={handleSelectProduct}
        onNavigate={handleNavigate}
        onOpenFitmentModal={handleOpenFitmentModal}
      />

      {toastMsg && (
        <div className="tc-animate-fade-up fixed bottom-[72px] left-1/2 z-[125] -translate-x-1/2 rounded bg-[#122014] px-5 py-2.5 text-[14px] font-medium text-white shadow-xl md:bottom-5">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
