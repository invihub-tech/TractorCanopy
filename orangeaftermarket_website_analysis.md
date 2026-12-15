# Orange Aftermarket (`https://www.orangeaftermarket.com/`) — Complete Website Analysis

Comprehensive structural, visual, animation, and technical breakdown collected from live inspection across desktop (`1440×900`) and mobile (`390×844`) viewports.

---

## 1. Platform, Template / Theme & Tech Stack

### Platform & Backend Architecture
- **E-Commerce Platform:** **Shift4Shop (formerly 3dcart)**
  - Asset cache-busting query string: `?vcart=26.43.4`
  - Legacy ASP / Shift4Shop endpoints:
    - `/frontapi.asp?module=cartajax` & `/frontapi.asp?module=products`
    - `/view_cart.asp`, `/myaccount.asp`, `/crm.asp?action=contactus`, `/ordertracking.asp`, `/logout.asp`, `/register.asp`, `/category_index.asp`, `/search_quick.asp`, `/product.asp`, `/thumbnail.asp`, `/3dvisit.asp`, `/stats/count.asp`
  - Client global state:
    - `var _3d_cart = {"oid":0,"itemcount":0,"itemsum":0,"subtotal":0,"currency":"USD"};`
    - `var _cart_secure_url = "https://www.orangeaftermarket.com";`
- **Business Model (B2B / Dealer-Gated):**
  - Operated by **Wiedmann Bros Distributing Co.**
  - Accessories are sold exclusively through authorized Kubota dealers rather than direct-to-consumer checkout (no public Add-to-Cart button on product pages for logged-out visitors).

### Theme & Template Files
- **Active Theme:** Custom Shift4Shop theme **`wiedmann-core`** layered on **`common-core`**
  - `assets/templates/common-core/lib/bootstrap/css/bootstrap.css?vcart=26.43.4` (Bootstrap 3.x layout/navbar classes: `.navbar-inverse`, `.navbar-collapse`, `.container`, `.row`)
  - `assets/templates/common-core/css/core.css?vcart=26.43.4`
  - `assets/templates/wiedmann-core/css/default.css?vcart=26.43.4` (~99 KB main theme stylesheet)
  - `assets/templates/common-core/js/core.js?vcart=26.43.4`
  - `assets/templates/wiedmann-core/js/main.js?vcart=26.43.4`

### CSS, JS Libraries & Third-Party Integrations
| Category | Library / Service | Purpose / Notes |
|---|---|---|
| Core JS | **jQuery `3.6.0`** + **jQuery Migrate `3.0.1`** | DOM manipulation, carousels, drawers, AJAX |
| Grid / UI | **Bootstrap 3.x** (`bootstrap.css` / `bootstrap.js`) | Grid & navbar scaffolding |
| Carousels | **Owl Carousel 2** (`owl.carousel.min.css` / `.js`) | Powers `#tcdbrand` ("Shop by Equipment") & `#tcdfeat` ("Featured Items") |
| Hero Slider (Legacy) | **FlexSlider** (`flexslider.css` / `jquery.flexslider-min.js`) | Loaded in template; logs `TypeError: $(...).flexslider is not a function` where static `.oa-hero` replaced `.homeCarousel` |
| Animations | **Animate.css** (`animate-me/animate.css`) + custom `.oa-anim` | Keyframe animations (`fadeInDown`) & `IntersectionObserver` scroll reveals |
| Search | **QuickSearch / Searchlight** + custom **`oa-instant-search-v2`** (`#oas-ov`) | Pill header input opening full-screen search modal |
| Prefetch | **Instant.page** (`instantpage.min.js`) | Hover-based link prefetching |
| Icons | **Font Awesome 4.7.0**, **Font Awesome 5.13.0** (`all.js`), **Fontello** | UI, navigation, arrow, and social icons |
| Dealer Locator | **Storepoint** (`1699ca44bd0ac4`, tag `kubota`, `985` locations) + **Google Maps JS API v3** | Dealer search, geolocation, clustering, driving directions |
| Feedback / Popups | **3dFeedback** (`3dfeedback.js`), **GetSiteControl** (`193344`), **Elfsight** | Right-edge feedback tab (`Animated-Badge-Vertical.gif`); Elfsight currently logs `WIDGET_NOT_FOUND` for 2 widget IDs |
| Analytics | **Google Analytics 4 (GA4)** (`G-2KLV2XRN0S`) | Sitewide traffic tracking |
| Custom Module | `oa-kubota-connect.js` (`OA_KC_VERSION = '2026-09-29.3'`) | Kubota Connect 2026 horizontal card rail (currently hidden via `#oa-kc[hidden]`) |

---

## 2. Complete Site & Page Structure

### A. Global Fixed Header (`section.navbar.navbar-inverse` — `178px` total height; `.header-spacer { padding-top: 178px }`)

1. **Top Utility Bar (`.top-header`, height `40px`, background `#dcdcdc`)**
   - **Left (`.top-contact`):** `POWERED BY: WIEDMANN BROS DISTRIBUTING CO`
   - **Right (`.top-links`):**
     - `WHAT IS ORANGE AFTERMARKET?` (`/what-is-orange-aftermarkket.html`)
     - `FIND A DEALER` (`/dealer-locator.html`)
     - `BECOME A DEALER` (`/register`)
     - `CONTACT US` (`/crm.asp?action=contactus`)
     - Highlighted `#e44408` block `DEALER` + black pill `LOG IN` (`/myaccount.asp`)

2. **Main Header Bar (`.site-header` / `.header-inner`, height `100px`)**
   - **Left:** Stacked `ORANGE AFTERMARKET` brand logo (`max-width: 286px`) linking to `/`
   - **Center:** Pill-shaped search input (`#searchlight`, placeholder `"Search Orange Aftermarket..."`) with orange magnifying-glass button; clicking launches **`#oas-ov` Instant Search Overlay** (`920px` panel) containing:
     - Dark B2B dealer notice strip
     - `SHOP BY DEPARTMENT` 12-tile quick grid (4 columns desktop / 2 columns mobile) + `VIEW ALL`
     - `FEATURED` 4-card product strip
   - **Right:** Shopping cart icon (`assets/images/orangeafter/cart-icon3.webp`) + `View Cart` / `Items 0` click-to-toggle dropdown (`.dropcart`)

3. **Primary Navigation Bar (`.tcdmenu`, height `37px`, centered)**
   - **`SHOP BY POWER EQUIPMENT`** (`/SHOP-BY-POWER-EQUIPMENT_c_7.html`) — **5-Column Custom Mega Menu (`.oa-equip-mega`)**:
     - `Tractors` (`B Series`, `BX Series`, `L Series`, `M Series`)
     - `Full Size UTVs` (`RTV-X`, `SIDEKICK`, `RTV-X1130`, `RTV-X CREW`)
     - `Mid Size UTVs` (`RTV520`, `RTV400Ci`)
     - `Mowers` (`Z200/Z400/Z700/ZD1200 Series`)
     - `Construction` (`Skid Steer Loaders`, `Track Loaders`, `Tractor Loader Backhoe`, `Compact Excavators`)
     - Each column displays a `138px`-tall photo card with a `#1a1b1e` label bar + `2px solid #e44408` top border and a `VIEW ALL ->` footer link.
   - **`DEPARTMENTS`** (`/DEPARTMENTS_c_6571.html`) — **Custom Mega Menu (`.oa-dept-mega`)**:
     - Header bar: `SHOP BY DEPARTMENT` + `VIEW ALL DEPARTMENTS >` outline button
     - 3-column alphabetical department directory (30+ categories from `3-POINT HITCH FOR UTV` through `WINDSHIELDS` & `VINYL WRAPS`) separated by `#ededee` vertical dividers
     - Right `340px` promotional feature card: `HIGH-CAPACITY GRASS COLLECTION / Peco Powered Baggers / SHOP BAGGERS >`
   - **`CATALOGS`** (`/CATALOGS_c_27185.html`)

---

### B. Homepage Sections (`section#home.home-page-content`, Top to Bottom)

1. **Static Hero Banner (`.oa-hero`, `min-height: 420px`)**
   - Full-bleed background photo (`assets/images/cab-banner2.webp`) with left-to-right dark gradient scrim (`.oa-hero-scrim`).
   - **Eyebrow:** `AFTERMARKET ACCESSORIES`
   - **H1:** `Built for Your Kubota.` (`Kubota.` highlighted in `#e44408`)
   - **Subcopy:** *"Canopies, cabs, windshields, tires, and implements for RTVs, tractors, and mowers. Browse the full catalog, then pick it up at your dealer."*
   - **Dual CTAs:** Solid `#e44408` `BROWSE THE CATALOG` + outline white `FIND A DEALER`

2. **Consumer Redirect Bar (`.oa-redirect-bar`, height `39px`, `#1a1b1e`)**
   - Info icon + *"Orange Aftermarket accessories are sold exclusively through authorized Kubota dealers — not direct to consumers."* + `#e44408` link `Find a dealer near you ›`

3. **Aftermarket Disclaimer Strip (height `55px`, `#e44408`)**
   - Full-width orange legal strip with 2-line white text clarifying that items are strictly aftermarket (not tested, approved, or recommended by Kubota) and warrantied directly with each manufacturer.

4. **Shop by Equipment Carousel (`.tcdbrand-wrap`)**
   - Section title: `SHOP BY EQUIPMENT` (`h2.header-specials`)
   - `#tcdbrand.owl-carousel` showing white-bordered equipment category cards (`Construction`, `Full Size Utility Vehicles`, `Mid Size Utility Vehicles`, `Mowers`, `Tractors`).

5. **Featured Departments Showcase (`.oa-feat-dept`)**
   - Angled dark-gray + orange split section header (`.foot-cat-title`): `FEATURED DEPARTMENTS`
   - 3-column full-bleed photo grid (`.oa-feat-dept-grid`, `475×320px` cards at `1425px` width) with scroll-reveal `.oa-anim-up` + staggered delays:
     - `GEAR FOR THE HUNT` — `RTV Hunting Accessories` (`SHOP HUNTING`)
     - `WARM & DRY ALL WINTER` — `Hardtop Tractor Cabs` (`SHOP CABS`)
     - `UTV PLOW KITS` — `KFI Snow Plows` (`SHOP PLOWS`)

6. **Featured Product Spotlight (`.oa-spot`)**
   - Angled title bar: `FEATURED PRODUCT`
   - 50/50 split (`713×351px` panels):
     - **Left (`.oa-anim-left`):** Full-bleed product photo (`vplow.jpg`)
     - **Right (`.oa-anim-right`):** White copy panel with `border-top: 3px solid #e44408`:
       - Eyebrow: `PRODUCT SPOTLIGHT: KFI PRODUCTS`
       - Headline: `MOVE MORE SNOW.` / `KFI PRO-V 80-INCH V-PLOW KITS`
       - Description + primary `#e44408` button `VIEW PRO-V KITS` + underlined text link `Ask your dealer`

7. **Featured Items Carousel (`section#modFeatured.oa-featured-section`)**
   - Header: eyebrow `HANDPICKED FOR YOU`, H2 `FEATURED ITEMS`, right link `BROWSE ALL DEPARTMENTS ->`
   - 5-column Owl Carousel (`#tcdfeat`) with Prev/Next circular arrows.
   - Product card layout: thumbnail with secondary image hover flip (`.hover-img-flip`), uppercase product title, availability status (`In Stock` / `Usually In Stock` / `Call for Availability`), `Item No:` SKU, bold price, and orange `View Details` CTA.

8. **Dual Audience Split Banner (`.oa-audience`)**
   - Full-width 50/50 split with `border-top: 4px solid #e44408`:
     - **Left (`.oa-audience-consumer`, `#f5f4f1`):** `FOR KUBOTA OWNERS` / `BROWSE HERE. BUY AT YOUR DEALER.` + `FIND A DEALER NEAR YOU →`
     - **Right (`.oa-audience-dealer`, `#201f1e`):** `KUBOTA DEALERS` / `ARE YOU A KUBOTA DEALER?` + solid orange `LEARN ABOUT THE PROGRAM` + ghost outline `DEALER LOGIN`

9. **Interactive Dealer Locator (`.oa-locator-wrap`, `#oa-dealer-widget`)**
   - Centered header: `DEALER LOCATOR` / `FIND A KUBOTA DEALER NEAR YOU`
   - `1200px` max-width, `500px`-tall Storepoint + Google Maps widget:
     - Address/ZIP autocomplete, `"Use my current location"`, radius dropdown (`500 mi`), `"Search by Dealership Name"` input
     - Scrollable left dealer list (`tel:` call links + `Get Directions`)
     - Interactive Google Map on the right with `#262626` dark cluster pins

*(Note: A dormant `#oa-kc[hidden]` "Featured at Kubota Connect 2026" dark `#1a1b1e` horizontal snap-scroll section with diagonal orange stripes also exists in theme CSS/JS.)*

---

### C. Footer & Floating Elements
- **Footer (`footer.tcd-footer`, `height: 269px`):** 4 columns:
  1. `ORANGE AFTERMARKET` logo
  2. `INFORMATION` (`CATALOGS`, `MANUFACTURER WARRANTY`, `Orange Aftermarket Program`, `DEALER LOCATOR`, `OUR COMPANY`, `SITE MAP`)
  3. `LOCATION` (`SOUTH EAST HQ / 810 Curie Drive / Alpharetta, GA`, `877-934-2444`, `Send a Message`)
  4. `CONNECT WITH US` (dark square buttons for Facebook, X/Twitter, Instagram)
- **Bottom Copyright Bar (`.copyright`, `height: 70px`):** Copyright + Kubota trademark disclaimer.
- **Floating Widgets:** Fixed right-edge vertical **"Give Us Your Feedback"** tab (`assets/images/default/Animated-Badge-Vertical.gif`, `40×104px`), GetSiteControl container, and `.scrollToTop` button. No newsletter form appears on the homepage.

---

### D. Inner Page Templates Observed

| Template | Observed Example | Key Layout & Components |
|---|---|---|
| **Subcategory Landing** | `TRACTORS_c_26968.html`, `BX-SERIES_c_26702.html`, `CANOPIES-SUNSHADES-ROOFS_c_26737.html` | `#555555` breadcrumb bar → full-width black uppercase H1 bar → optional angled orange+photo category banner → 4–5 column subcategory image grid with centered uppercase labels |
| **Product Listing (PLP)** | `CoolTops-Canopy_c_27321.html` | Breadcrumbs → black title bar → `Products [N]` count + `Sort by:` dropdown (`Default`, `Price Low/High`, `Name`, `Newest`, `Avg Review`, `Review Count`, `Free Shipping`, `On Sale`) → bordered product cards with availability, `Item No:`, bold price, full-width `#e44408` `View Details` CTA |
| **Product Detail (PDP)** | `43in-x-51in--universal-canopy-with-integrated-down-draft-fan--orange.html` | Dark `#1a1b1e` dealer-only notice bar (`FIND A DEALER ->` + `How it works`) + `NEXT` switcher pill; 2-col layout: Left main image (`⊕ Hover to zoom`) + thumbnail carousel; Right title, black `Item No:`/`Availability:` bar, `Price: $1,129.99`, boxed B2B login/register notice (no retail Add-to-Cart), `FINANCING` (Kubota Credit Corp), `SELECT OPTIONS` (LTL warning, checkbox, required `SELECT APPLICATION` dropdown), and 7 underline tabs (`PRODUCT OVERVIEW`, `FEATURES`, `MANUFACTURER`, `INSTALLATION`, `FITMENT GUIDE`, `WARRANTY`, `SHIPPING`); below fold: `CUSTOMERS WHO VIEWED THIS ITEM ALSO VIEWED`, `BROWSE SIMILAR ITEMS`, `Recently Viewed Items` (`Turn History Off` / `Clear`) |

---

## 3. Design System & Visual Tokens

### Color Palette
- **Primary Brand Orange:** `#e44408` (hover states: `#c93a06` / `#c33a07`)
- **Dark Surfaces & Ink:**
  - `#1a1b1e` — Hero background, redirect bar, mega-menu card headers, copyright bar, dormant KC section
  - `#201f1e` — Section titles, dealer audience split background, popular badges
  - `#262626` — Storepoint widget accent (`--storepoint-accent-color`)
  - `#0a0b0d` — Mega-menu header title
  - `#000000` — Category title bars, black `LOG IN` pill, hover fill states
- **Light Surfaces:**
  - `#ffffff` — Header, navbar, page body, product cards, spotlight copy panel, dealer locator wrap
  - `#dcdcdc` — Top utility bar (`.top-header`)
  - `#f5f4f1` — Consumer audience split background
  - `#f6f6f6` — `.secondary-bg`
  - `#f7f7f5` — Search modal thumbnails
  - `#f1f0ed` / `#f8f7f5` — Loading shimmer gradient
- **Borders & Dividers:** `#e8e5df`, `#e0ddd6`, `#ededee`, `#e9e9ea`, `#e4e4e6`, `#ececec`, `#2a2b2e`, `#555555`
- **Text Hierarchy:** `#464646` (body default), `#201f1e` / `#222222` / `#26282b` (headings & nav), `#666666` / `#888888` / `#8b9096` / `#9aa0a6` (muted labels, placeholders, SKUs), `#ffffff` / `rgba(255,255,255,0.6)` (dark surfaces)

### Typography (`'Poppins', sans-serif`)
- **Weights Loaded:** `400`, `500`, `600`, `800` (with `700` used in `.oa-*` utility/CTA classes; Google Maps widget also loads `Roboto` / `Google Sans Text`)
- **Scale:**
  - **Hero H1 (`.oa-hero-h1`):** `52px` desktop (`40px` at `<=991px`, `30px` at `<=767px`), weight `800`, `line-height: 1.05`, `letter-spacing: -0.01em`
  - **Spotlight H2 (`.oa-spot-h2`):** `clamp(36px, 4vw, 56px)`, weight `800`, `line-height: 0.95`, uppercase
  - **Section Headings (`.oa-featured-title`, `.oa-audience-h3`, `.oa-locator-title`):** `clamp(20px–22px, 2–2.5vw, 28px–32px)`, weight `800`, uppercase
  - **Eyebrows:** `10px–12px`, weight `700`, `letter-spacing: 0.16em–0.18em`, uppercase, `#e44408`
  - **Nav Links (`.tcdmenu ul li a`):** `17px`, weight `600`, uppercase (`13px`, weight `500` in mega-menu lists)
  - **Buttons:** `11px–13px`, weight `700`, uppercase, `letter-spacing: 0.08em–0.1em`
  - **Body Copy:** `13px–16px`, weight `400`, `line-height: 1.5–1.75`

### Containers, Border Radii & Shadows
- **Container Max-Widths:** `1400px` (`.container`, `.oa-hero-inner`, `.oa-dept-mega-inner`, `.oa-equip-mega-inner`), `1280px` (`.oa-redirect-bar-inner`), `1200px` (`.oa-locator-head`, `#oa-dealer-widget`), `920px` (search overlay `.oas-panel`)
- **Border Radii:** `0px` (`.btn-default`), `2px` (`.oa-hero-btn`, badges), `3px` (`.oa-spot-btn-primary`, `.oa-audience-btn`, `.oas-tile`), `4px` (`.oa-kc-link`, `#oas-ov .oas-panel`), `6px–8px` (mega-menu cards), `999px` (header search pill, search chips), `50%` (carousel Prev/Next buttons)
- **Shadows:**
  - Fixed header: `0 0px 10px 0 rgb(0 0 0 / 30%)`
  - Mega menus: `0 12px 40px rgba(0,0,0,0.18)`
  - Search overlay modal: `0 24px 60px rgba(0,0,0,.4)`
  - Standard dropdowns: `0 8px 24px rgba(0,0,0,0.15)`

---

## 4. Animations, Transitions & Interactive Effects

1. **Scroll-Reveal System (`.oa-anim` + `IntersectionObserver`)**
   - Scoped under `@media (prefers-reduced-motion: no-preference)`.
   - Initial hidden state: `opacity: 0; transition: opacity 0.6s ease, transform 0.6s ease;`
   - Directional variants:
     - `.oa-anim-up` → `transform: translateY(32px)`
     - `.oa-anim-left` → `transform: translateX(-40px)`
     - `.oa-anim-right` → `transform: translateX(40px)`
     - `.oa-anim-fade` → `transform: none`
   - Staggered delays: `.oa-anim-d1` (`0.1s`) through `.oa-anim-d5` (`0.5s`).
   - Intersection triggers `.is-visible { opacity: 1; transform: none !important; }`.

2. **Product Card Dual-Image Hover Flip (`.has-hover-image`)**
   - Inline script fetches secondary product images and injects `.hover-img-flip` (`position: absolute; opacity: 0; transition: opacity 0.3s ease; z-index: 2`).
   - Hovering `.img a:hover` cross-fades the primary image (`opacity: 0`) to the secondary angle (`opacity: 1`) over `0.3s ease`.

3. **Owl Carousel Autoplay & Transitions**
   - `#tcdbrand` (*Shop by Equipment*): `loop: true`, `nav: false`, `margin: 20`, `autoplay: true`, `autoplayTimeout: 3500`, `autoplaySpeed: 2000`, `autoplayHoverPause: true`.
   - `#tcdfeat` (*Featured Items*): `loop: true`, `items: 5`, `margin: -1`, `nav: true`, `autoplay: true`, `autoplayTimeout: 4000`, `autoplaySpeed: 600`, `autoplayHoverPause: true`.

4. **Header, Navigation & Button Micro-Interactions**
   - **Fixed Navbar:** `.navbar.navbar-inverse` (`position: fixed; top: 0; z-index: 1000`); `.tcdfixed` applies `animation-name: fadeInDown; animation-duration: .5s; animation-fill-mode: both;`.
   - **Buttons:** `transition: background .15s, color .15s` on `.oa-*` CTAs (`0.3s ease` on `.btn-default`; `button#Add` uses an inset `box-shadow` fill swap from `#e44408` to `#000`).
   - **Mega-Menu & Submenu Links:** `transition: color 0.12s, border-color 0.12s, padding-left 0.12s` — shifts text `4px` right (`padding-left: 4px`) with `#e44408` text and bottom border.
   - **Card Lift:** `.oa-dept-feature`, `.oa-equip-hero`, and `.oa-kc-link` lift `translateY(-2px)` over `0.15s–0.2s` with subtle shadow increase.
   - **Loading Shimmer (`.oa-kc-card.is-loading`):** `@keyframes oaKcShimmer { to { background-position: -200% 0; } }` (`1.2s linear infinite`).
   - **Mobile Drawer & Scroll-to-Top:** `#mobile-menu` toggles `body.menu-open` with `250ms` timing and jQuery `.slideDown()` / `.slideUp()` category accordions; `.scrollToTop` fades in past `scrollTop > 100` and scrolls smoothly over `800ms`.

---

## 5. Responsive & Mobile Behavior (Verified at `390×844`)

- **Header (`<=991px` & `<=768px`):**
  - `.top-links` hides (`display: none`); utility bar simplifies to 2-line `"POWERED BY: WIEDMANN BROS DISTRIBUTING CO"` on the left + orange `DEALER LOG IN` block on the right.
  - Desktop `.tcdmenu` and both mega-menus (`.oa-dept-mega`, `.oa-equip-mega`) hide (`display: none !important`).
  - Header switches to `[Hamburger Trigger #mobile-menu-trigger] [Centered Logo] [Cart Icon + Items 0]`, with the `#searchlight` search bar dropping to a full-width second row.
  - Opening `#mobile-menu` slides out a left white drawer with `×` close button and `#e44408` section headers (`MY ACCOUNT`, `CATEGORIES` with `>` expandable submenus, `MENU LINKS`).
- **Hero (`<=767px`):**
  - Switches from full-bleed background overlay to stacked flex column: `240px`-tall photo fading via a `96px` bottom-to-top gradient (`.oa-hero-inner::before`) into a solid `#1a1b1e` copy block.
  - H1 shrinks to `30px`; CTAs stack full-width (`flex: 1 1 100%`); `.oa-redirect-bar-cta` hides.
- **Grids, Carousels & Modals:**
  - `#tcdbrand`: `4` items (`>=940px`) → `3` (`>=640px`) → `2` (`>=359px`) → `1` (`0px`).
  - `#tcdfeat`: `5` items (`>=1200px`) → `4` (`>=991px`) → `3` (`>=640px`) → `2` (`>=359px`) → `1` (`0px`).
  - `.oa-spot` and `.oa-audience` stack vertically (`flex-direction: column`) with centered text and buttons at `<=768px`.
  - `#oas-ov` search modal expands to full viewport (`100vh`, `border-radius: 0`, 2-column department/product grids) at `<=640px`.
  - Storepoint dealer locator stacks search controls above the dealer list and Google Map.

---

## 6. Observed Technical Notes & Console Findings

1. **Legacy FlexSlider Call:** Inline script initializes `$(...).flexslider` while the homepage hero was modernized to a static `.oa-hero` block, resulting in `Uncaught TypeError: $(...).flexslider is not a function`.
2. **Elfsight Widget Errors:** `elfsightcdn.com/platform.js` reports `WIDGET_NOT_FOUND` for widget IDs `070a01bb-7b0d-4d0d-8351-3a9dce99d9aa` and `01dfafa8-fc92-47b9-8751-bca0eef5ad30`.
3. **Dormant Kubota Connect Module:** `#oa-kc` is present in the DOM with `[hidden]` and `oa-kubota-connect.js` loaded, ready to reveal a horizontal card rail when unhidden.
4. **B2B Checkout Gating:** Public visitors see SKU, price, financing info, and option selectors, while purchasing is gated behind `DEALER LOG IN` / Storepoint dealer lookup.
