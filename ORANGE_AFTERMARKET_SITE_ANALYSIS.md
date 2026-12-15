# Orange Aftermarket — Complete Website Architecture, Template, Animation & Design Analysis

> **Target URL:** `https://www.orangeaftermarket.com/`  
> **Inspection Scope:** Live desktop (`1440×900`) and mobile (`390×844`) views, theme CSS/JS assets, DOM & accessibility snapshots, and inner subcategory, listing, and product detail templates.

---

## 1. Platform, Template / Theme & Tech Stack

| Layer | Technology / Details Observed |
|---|---|
| **E-Commerce Platform** | **Shift4Shop (formerly 3dcart)** — identified via `?vcart=26.43.4` asset versioning, `/frontapi.asp?module=cartajax` & `/frontapi.asp?module=products`, `/view_cart.asp`, `/myaccount.asp`, `/crm.asp?action=contactus`, `/category_index.asp`, `/search_quick.asp`, `/3dvisit.asp`, `/stats/count.asp`, `var _3d_cart = {"oid":0,"itemcount":0,"itemsum":0,"subtotal":0,"currency":"USD"}`, and Shift4Shop `common-core` library paths. |
| **Theme / Template** | Custom Shift4Shop theme **`wiedmann-core`** layered on top of **`common-core`** (`Bootstrap 3.x` grid & navbar conventions: `.navbar-inverse`, `.navbar-collapse`, `.row`, `.container`). |
| **Core Stylesheets** | `common-core/lib/bootstrap/css/bootstrap.css?vcart=26.43.4`<br>`common-core/css/core.css?vcart=26.43.4`<br>`wiedmann-core/css/default.css?vcart=26.43.4` (`99,040` bytes)<br>`wiedmann-core/css/owl.carousel.min.css`<br>`common-core/lib/flexslider/flexslider.css`<br>`common-core/quicksearch/quicksearch.css`<br>`common-core/lib/animate-me/animate.css` |
| **Core Scripts** | **jQuery `3.6.0`** + **jQuery Migrate `3.0.1`**, **Bootstrap JS**, **Owl Carousel 2** (`owl.carousel.min.js`), **FlexSlider** (`jquery.flexslider-min.js`), **QuickSearch / Searchlight** (`jquery.quicksearch.js`) + custom **`oa-instant-search-v2`** (`window.OAS_VERSION`, `#oas-ov`), **Instant.page** (`instantpage.min.js` link prefetch on hover), **3dFeedback** (`3dfeedback.js`), `wiedmann-core/js/main.js`. |
| **Icon Libraries** | **Font Awesome 4.7.0** (`font-awesome.min.css`), **Font Awesome 5.13.0 SVG/JS** (`use.fontawesome.com/releases/v5.13.0/js/all.js`, sets `fontawesome-i2svg-active` on `<html>`), and **Fontello** (`fontello.min.css` + `animation.css`). |
| **Third-Party Integrations** | **Storepoint Store Locator** (`widget.storepoint.co/embed.js` + `api26.storepoint.co/v2/1699ca44bd0ac4/css`) + **Google Maps JS API v3** (places, smartmaps custom gray/light map styling, marker clustering across 985 Kubota dealer locations tagged `kubota`), **GetSiteControl** (`193344/script.js`), **Elfsight** (`elfsightcdn.com/platform.js`), **Google Analytics 4** (`gtag.js?id=G-2KLV2XRN0S`). |
| **Dormant / Hidden Modules** | `assets/images/JS/oa-kubota-connect.js?vcart=26.43.4&v=4` (`window.OA_KC_VERSION = '2026-09-29.3'`), currently mounted to a hidden `#oa-kc[hidden]` section. |

*(Console notes observed during inspection: FlexSlider throws `Uncaught TypeError: $(...).flexslider is not a function` where `.homeCarousel` or plugin load order conflicts, and Elfsight logs `WIDGET_NOT_FOUND` for two widget IDs `070a01bb-7b0d-4d0d-8351-3a9dce99d9aa` and `01dfafa8-fc92-47b9-8751-bca0eef5ad30`.)*

---

## 2. Complete Page Structure (Top to Bottom)

### A. Global Fixed Header (`section.navbar.navbar-inverse`)
- `position: fixed; top: 0; height: 178px; z-index: 1000` (body/main offset by `.header-spacer { padding-top: 178px }`).

1. **Top Utility Bar (`.top-header`, `height: 40px`, `#dcdcdc` background)**
   - **Left (`.top-contact`):** `POWERED BY: WIEDMANN BROS DISTRIBUTING CO`
   - **Right (`.top-links`):** `WHAT IS ORANGE AFTERMARKET?` (`/what-is-orange-aftermarkket.html`), `FIND A DEALER` (`/dealer-locator.html`), `BECOME A DEALER` (`/register`), `CONTACT US` (`/crm.asp?action=contactus`), plus highlighted orange CTA block `DEALER` and black pill `LOG IN` (`/myaccount.asp`).
2. **Main Header Row (`.site-header` / `.header-inner`, `height: 100px`)**
   - **Left:** Stacked **ORANGE AFTERMARKET** logo (`max-width: 286px`) linking to `/`.
   - **Center:** Pill-shaped search input (`Search Orange Aftermarket...`, `#searchlight`) with orange magnifying-glass submit button. Clicking triggers the **`#oas-ov`** full-screen search modal (`oa-instant-search-v2`) containing:
     - Heading: *"Search parts, brands, or part numbers"*
     - Dealer-only notice bar
     - 4-column *"Shop by Department"* quick-tile grid
     - *"Featured"* product cards
   - **Right:** Shopping Cart icon (`assets/images/orangeafter/cart-icon3.webp`) + `View Cart` / `Items 0` hover/click dropdown (`.dropcart`).
3. **Primary Navigation Bar (`.tcdmenu`, `height: 37px`, centered)**
   - **`SHOP BY POWER EQUIPMENT`** (`/SHOP-BY-POWER-EQUIPMENT_c_7.html`) — **5-Column Mega Menu (`.oa-equip-mega`)**:
     - `138px` equipment photo cards for `Tractors`, `Full Size UTVs`, `Mid Size UTVs`, `Mowers`, and `Construction`.
     - Dark label bar with `2px solid #e44408` top border, model/series sublinks (e.g., `B Series`, `BX Series`, `L Series`, `M Series`; `RTV-X`, `SIDEKICK`, `RTV-X1130`, `RTV-X CREW`; `RTV520`, `RTV400Ci`; `Z200/Z400/Z700/ZD1200 Series`; `Skid Steer Loaders`, `Track Loaders`, `Tractor Loader Backhoe`, `Compact Excavators`), and `VIEW ALL →` links.
   - **`DEPARTMENTS`** (`/DEPARTMENTS_c_6571.html`) — **Mega Menu (`.oa-dept-mega`)**:
     - Top header bar: `SHOP BY DEPARTMENT` + `VIEW ALL DEPARTMENTS >` outline button.
     - 3-column alphabetical department directory (30+ categories from `3-POINT HITCH FOR UTV` to `WINDSHIELDS` & `VINYL WRAPS`) separated by vertical `#ededee` dividers.
     - Right-hand `340px` featured banner card (`HIGH-CAPACITY GRASS COLLECTION / Peco Powered Baggers / SHOP BAGGERS >`).
   - **`CATALOGS`** (`/CATALOGS_c_27185.html`) — Direct navigation link.

---

### B. Homepage Sections (`section#home.home-page-content`)

1. **Hero Banner (`.oa-hero`, `min-height: 420px`)**
   - Static full-width photo background (`assets/images/cab-banner2.webp` — Kubota tractors with cabs in snow) layered with a dark horizontal gradient scrim (`.oa-hero-scrim`).
   - **Eyebrow:** `AFTERMARKET ACCESSORIES`
   - **H1:** `Built for Your Kubota.` (`Kubota.` highlighted in `#e44408`)
   - **Subcopy:** *"Canopies, cabs, windshields, tires, and implements for RTVs, tractors, and mowers. Browse the full catalog, then pick it up at your dealer."*
   - **Dual CTAs:** Solid orange `BROWSE THE CATALOG` + white outline `FIND A DEALER`.
2. **Dealer-Only Redirect Bar (`.oa-redirect-bar`, `height: 39px`, `#1a1b1e`)**
   - Info icon + *"Orange Aftermarket accessories are sold exclusively through authorized Kubota dealers — not direct to consumers."* + `#e44408` link `Find a dealer near you ›`.
3. **Aftermarket Legal Disclaimer Strip (`height: 55px`, solid `#e44408`)**
   - Centered 2-line white text stating products are strictly aftermarket (not tested/approved/recommended by Kubota) and warrantied directly with the manufacturer.
4. **Shop by Equipment Carousel (`.tcdbrand-wrap`, `h2.header-specials`)**
   - Heading: `SHOP BY EQUIPMENT`
   - `#tcdbrand.owl-carousel` displaying 4–5 white-bordered category cards (`Construction`, `Full Size Utility Vehicles`, `Mid Size Utility Vehicles`, `Mowers`, `Tractors`).
5. **Featured Departments Showcase (`section.oa-feat-dept`)**
   - Angled dark-gray + orange split title bar (`.foot-cat-title`): `FEATURED DEPARTMENTS`
   - 3-column full-bleed image card grid (`.oa-feat-dept-grid`, `475×320px` each at `1425px` width):
     - `RTV Hunting Accessories` (`GEAR FOR THE HUNT` / `SHOP HUNTING`)
     - `Hardtop Tractor Cabs` (`WARM & DRY ALL WINTER` / `SHOP CABS`)
     - `KFI Snow Plows` (`UTV PLOW KITS` / `SHOP PLOWS`)
   - Scroll-animated via `.oa-anim-up` with staggered delays (`.oa-anim-d1`, `.oa-anim-d2`, `.oa-anim-d3`).
6. **Featured Product Spotlight (`.foot-cat-title` + `.oa-spot`)**
   - Angled split title bar: `FEATURED PRODUCT`
   - 50/50 split banner (`713×351px` each on desktop):
     - **Left (`.oa-anim-left`):** Full-bleed product photography (`vplow.jpg`).
     - **Right (`.oa-anim-right`):** White copy panel with `3px solid #e44408` top border, eyebrow `PRODUCT SPOTLIGHT: KFI PRODUCTS`, display headline `MOVE MORE SNOW.`, model subhead `KFI PRO-V 80-INCH V-PLOW KITS`, description, solid orange `VIEW PRO-V KITS` CTA, and `Ask your dealer` text link.
7. **Featured Items Carousel (`section#modFeatured.oa-featured-section`)**
   - Header: eyebrow `HANDPICKED FOR YOU`, H2 `FEATURED ITEMS`, right link `BROWSE ALL DEPARTMENTS →`.
   - 5-column Owl Carousel (`#tcdfeat`) with Prev/Next circular controls.
   - Product card anatomy: thumbnail (with dual-image hover flip), uppercase title, stock badge (`In Stock` / `Usually In Stock` / `Call for Availability`), `Item No:` SKU, bold price, and full-width orange `View Details` button.
8. **Dual Audience Split (`.oa-audience`, 50/50 split with `4px solid #e44408` top border)**
   - **Left (`.oa-audience-consumer`, `#f5f4f1`):** `FOR KUBOTA OWNERS` / `BROWSE HERE. BUY AT YOUR DEALER.` + `FIND A DEALER NEAR YOU →`.
   - **Right (`.oa-audience-dealer`, `#201f1e`):** `KUBOTA DEALERS` / `ARE YOU A KUBOTA DEALER?` + solid orange `LEARN ABOUT THE PROGRAM` + ghost outline `DEALER LOGIN`.
9. **Interactive Dealer Locator (`.oa-locator-wrap`, `#oa-dealer-widget`)**
   - Centered header: `DEALER LOCATOR` / `FIND A KUBOTA DEALER NEAR YOU`
   - `1200px` max-width Storepoint + Google Maps widget (`500px` height): ZIP/location search, *"Use my current location"*, radius dropdown (`500 mi`), *"Search by Dealership Name"* filter, scrollable dealer list (phone + `Get Directions`), and interactive map with dark cluster pins.

*(Hidden/Dormant Section: `.oa-kc` "Featured at Kubota Connect 2026" dark showcase with diagonal orange stripes and horizontal snap-scroll track, currently hidden with `[hidden]`.)*

---

### C. Global Footer (`footer.tcd-footer`) & Floating Elements

- **4-Column Footer (`height: 269px`):**
  1. **Brand Column:** `ORANGE AFTERMARKET` logo.
  2. **`INFORMATION`:** `CATALOGS`, `MANUFACTURER WARRANTY`, `Orange Aftermarket Program`, `DEALER LOCATOR`, `OUR COMPANY`, `SITE MAP`.
  3. **`LOCATION`:** `SOUTH EAST HQ / 810 Curie Drive / Alpharetta, GA`, `877-934-2444`, `Send a Message`.
  4. **`CONNECT WITH US`:** Dark square social buttons (Facebook, X/Twitter, Instagram).
- **Bottom Copyright Bar (`.copyright`, `height: 70px`, dark `#1a1b1e`/`#000`):** Copyright text + Kubota trademark disclaimer.
- **Floating Elements:** Fixed right-edge vertical **"Give Us Your Feedback"** tab (`assets/images/default/Animated-Badge-Vertical.gif`, `40×104px`) + GetSiteControl container. *(No newsletter signup form on homepage.)*

---

### D. Inner Page Templates Observed

| Template | Sample URL Observed | Structure & Key Elements |
|---|---|---|
| **Subcategory Landing** | `TRACTORS_c_26968.html`, `CANOPIES-SUNSHADES-ROOFS_c_26737.html`, `BX-SERIES_c_26702.html` | Dark gray breadcrumb bar (`Home \| SHOP BY POWER EQUIPMENT \| ...`), full-width black title bar with white uppercase H1, optional promotional angled orange banner (e.g., `ACCESSORIES FOR THE BX SERIES`), and 4–5 column subcategory image grid with centered uppercase labels. |
| **Product Listing Grid** | `CoolTops-Canopy_c_27321.html` | Breadcrumbs + black title bar, `Products [N]` count + `Sort by:` dropdown (`Use Default Sorting`, `Price: Low to High`, `Price: High to Low`, `Name`, `Newest`, `Avg Review`, `Review Count`, `Free Shipping`, `On Sale`), and bordered product cards (`Usually In Stock`, `Item No:`, bold price, full-width orange `View Details` button). |
| **Product Detail Page** | `43in-x-51in--universal-canopy-with-integrated-down-draft-fan--orange.html` | Full-width dark dealer-only bar (`Sold through authorized Kubota dealers.` + `FIND A DEALER →` + `How it works`) and top-right `NEXT` switcher pill. 2-column main area: Left image with `⊕ Hover to zoom` + 4-thumbnail horizontal `<` `>` carousel; Right title, dark bar (`Item No:` & `Availability:`), price (`$1,129.99`), **Dealer-Only Pricing / Login to Order** box, `FINANCING: Finance It With the Machine` (Kubota Credit Corporation), `SELECT OPTIONS` (LTL notice, checkbox, required `SELECT APPLICATION` dropdown), and 7 content tabs (`PRODUCT OVERVIEW`, `FEATURES`, `MANUFACTURER`, `INSTALLATION`, `FITMENT GUIDE`, `WARRANTY`, `SHIPPING`). Below fold: `CUSTOMERS WHO VIEWED THIS ITEM ALSO VIEWED`, `BROWSE SIMILAR ITEMS`, and `Recently Viewed Items` with `Turn History Off` / `Clear`. *(No public Add-to-Cart button is shown to logged-out visitors.)* |

---

## 3. Design System & Visual Tokens

### Color Palette

| Role | Hex / Value | Usage |
|---|---|---|
| **Primary Brand Orange** | `#e44408` | Primary CTAs, eyebrow labels, section borders, highlights, top bars |
| **Orange Hover** | `#c93a06` / `#c33a07` | Button & CTA hover fill |
| **Dark Charcoal / Slate** | `#1a1b1e` / `#201f1e` / `#0a0b0d` | Hero background, redirect bar, dealer split panel, headings, mega-menu headers |
| **Pure Black** | `#000000` | Subcategory title bars, dark buttons, log-in pill |
| **Light Backgrounds** | `#ffffff`, `#f5f4f1`, `#f6f6f6`, `#f7f7f5` | Page/card backgrounds, consumer audience panel, search thumbnails |
| **Utility Header Surface** | `#dcdcdc` | `.top-header` bar background |
| **Borders & Dividers** | `#e8e5df`, `#e0ddd6`, `#e4e4e6`, `#ededee`, `#ececec` | Card outlines, section dividers, mega-menu column rules |
| **Body & Muted Text** | `#464646` (body), `#222222` / `#26282b` (nav/headings), `#666666` / `#888888` / `#9aa0a6` (SKUs/muted) | Copy hierarchy |
| **Storepoint Map Tokens** | `--storepoint-accent-color: #262626`, `--storepoint-accent-text-color: #ffffff`, `--storepoint-widget-height: 500px` | Store locator controls & pins |

### Typography
- **Font Family:** `'Poppins', sans-serif` (weights `400, 500, 600, 700, 800`; Google Maps widget also loads `Roboto` / `Google Sans Text`).
- **Type Scale:**
  - **Hero H1 (`.oa-hero-h1`):** `52px`, `800` weight, `1.05` line-height, `-0.01em` tracking (`40px` at `≤991px`, `30px` at `≤767px`).
  - **Spotlight H2 (`.oa-spot-h2`):** `clamp(36px, 4vw, 56px)`, `800` weight, `0.95` line-height, uppercase.
  - **Section Headings (`.oa-featured-title`, `.oa-audience-h3`, `.oa-locator-title`):** `clamp(20px–22px, 2–2.5vw, 28px–32px)`, `800` weight, uppercase.
  - **Eyebrows:** `10px–12px`, `700` weight, `0.16em–0.18em` letter-spacing, uppercase, `#e44408`.
  - **Primary Nav (`.tcdmenu ul li a`):** `17px`, `600` weight, uppercase; Mega-menu links: `13px`, `500` weight.
  - **Body Copy:** `13px–16px`, `400` weight, `1.5–1.75` line-height.
  - **Buttons:** `11px–13px`, `700` weight, uppercase, `0.08em–0.1em` letter-spacing.

### Layout Containers, Radii & Shadows
- **Container Widths:** `1400px` (`.container`, `.oa-hero-inner`, `.oa-dept-mega-inner`, `.oa-equip-mega-inner`), `1280px` (`.oa-redirect-bar-inner`), `1200px` (`.oa-locator-head`, `#oa-dealer-widget`), `920px` (search modal `#oas-ov .oas-panel`).
- **Border Radii:** `0px` (`.btn-default`), `2px` (`.oa-hero-btn`, badges), `3px` (`.oa-spot-btn-primary`, `.oa-audience-btn`, `.oas-tile`), `4px` (`#oas-ov .oas-panel`), `6px–8px` (mega-menu featured cards), `999px` (search pill & chips), `50%` (carousel arrows).
- **Shadows:** Fixed header `0 0px 10px 0 rgb(0 0 0 / 30%)`; Mega menus `0 12px 40px rgba(0,0,0,0.18)`; Search modal `0 24px 60px rgba(0,0,0,.4)`; Dropdowns `0 8px 24px rgba(0,0,0,0.15)`.

---

## 4. Animations, Transitions & Interactive Effects

| Effect / System | Implementation Details |
|---|---|
| **Scroll-Reveal Animations (`.oa-anim`)** | Guarded by `@media (prefers-reduced-motion: no-preference)`. Starts at `opacity: 0; transition: opacity 0.6s ease, transform 0.6s ease`. Variants: `.oa-anim-up` (`translateY(32px)`), `.oa-anim-left` (`translateX(-40px)`), `.oa-anim-right` (`translateX(40px)`), `.oa-anim-fade` (`transform: none`). Staggered via `.oa-anim-d1` (`0.1s`) through `.oa-anim-d5` (`0.5s`). Triggered by `IntersectionObserver` adding `.is-visible` (`opacity: 1; transform: none !important`). |
| **Product Dual-Image Hover Flip (`.has-hover-image`)** | Inline JS fetches each product's secondary image and injects `.hover-img-flip` (`position: absolute; opacity: 0; transition: opacity 0.3s ease; z-index: 2`). On `.img a:hover`, main image fades to `opacity: 0` while `.hover-img-flip` fades to `opacity: 1` over `0.3s ease`. |
| **Sticky Header Entrance (`.tcdfixed`)** | Uses Animate.css `fadeInDown` (`animation-duration: .5s; animation-fill-mode: both`). |
| **Shop by Equipment Carousel (`#tcdbrand`)** | Owl Carousel 2: `loop: true, nav: false, margin: 20, autoplay: true, autoplayTimeout: 3500, autoplaySpeed: 2000, autoplayHoverPause: true`. |
| **Featured Items Carousel (`#tcdfeat`)** | Owl Carousel 2: `loop: true, items: 5, margin: -1, nav: true, autoplay: true, autoplayTimeout: 4000, autoplaySpeed: 600, autoplayHoverPause: true`. |
| **Button Hover Transitions** | `.oa-hero-btn`, `.oa-spot-btn-primary`, `.oa-audience-btn` use `transition: background .15s, color .15s`; `.btn-default` uses `0.3s ease`; `button#Add` uses an inset `box-shadow` fill swap from `#e44408` to `#000`. |
| **Mega-Menu & Dropdown Micro-Interactions** | Links (`.oa-dept-link`, `.oa-equip-sublink`, `ul.subMenu > li > a`) transition `color`, `border-color`, and `padding-left` in `0.12s`, nudging text `4px` right on hover with `#e44408` highlight. Feature cards (`.oa-dept-feature`, `.oa-equip-hero`) lift `translateY(-2px)` over `0.15s–0.2s`. |
| **Mobile Drawer & Scroll-to-Top** | `#mobile-menu` toggles `body.menu-open` (`250ms` timer) with jQuery `.slideDown()` / `.slideUp()` accordion submenus. `.scrollToTop` fades in past `100px` scroll and animates `scrollTop: 0` over `800ms`. |
| **Skeleton Shimmer (Dormant `.oa-kc`)** | `@keyframes oaKcShimmer { to { background-position: -200% 0; } }` (`1.2s linear infinite`). |

---

## 5. Responsive & Mobile Behavior (Verified at `390×844`)

- **Header & Navigation:**
  - `.top-links` hides at `≤991px`, leaving `"POWERED BY: WIEDMANN BROS DISTRIBUTING CO"` on the left and the orange `DEALER LOG IN` block on the right.
  - Desktop nav (`.tcdmenu`) and mega-menus hide at `≤768px`; a left hamburger trigger (`#mobile-menu-trigger`) pairs with the centered logo and top-right Cart counter, while the search bar drops to a full-width second row.
  - Clicking `menu` opens `#mobile-menu` slide-over drawer with `MY ACCOUNT` (`My Orders`, `Logout`, `Login`, `Register`), `CATEGORIES` (`SHOP BY POWER EQUIPMENT >`, `DEPARTMENTS >`, `CATALOGS`), and `MENU LINKS`.
- **Hero (`≤767px`):**
  - Hero photography detaches into a `240px`-tall top block with a `96px` gradient fade (`::before`) into a solid `#1a1b1e` copy container underneath.
  - H1 scales to `30px`; CTAs stack full-width (`flex: 1 1 100%`), and `.oa-redirect-bar-cta` hides on mobile to avoid duplicate CTAs.
- **Carousels & Split Grids:**
  - `#tcdbrand` adapts `4` (`≥940px`) → `3` (`≥640px`) → `2` (`≥359px`) → `1` (`0px`).
  - `#tcdfeat` adapts `5` (`≥1200px`) → `4` (`≥991px`) → `3` (`≥640px`) → `2` (`≥359px`) → `1` (`0px`).
  - `.oa-spot` and `.oa-audience` switch to vertical `flex-direction: column` layouts with centered typography and full-width buttons at `≤768px`.
  - `#oas-ov` search modal expands to full viewport (`100vh`, `border-radius: 0`, 2-column grids) at `≤640px`.
  - Storepoint dealer locator stacks full-width search/radius controls above the results list and Google Map.
