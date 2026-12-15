# Farm & Trail (`https://www.farmandtrail.com/`) — Complete Website Analysis

Comprehensive structural, visual, animation, and technical breakdown collected from live inspection across desktop and mobile (`390×844`) viewports.

---

## 1. Platform, Template / Theme & Tech Stack

### Platform & Backend Architecture
- **E-Commerce Platform:** **Shift4Shop (formerly 3dcart)**, version `vcart=26.43.8`
  - Client global state: `_3d_cart` (`{"oid":0,"itemcount":0,"itemsum":0,"subtotal":0,"currency":"USD"}`)
  - Native Shift4Shop endpoints & URL conventions:
    - `/3dvisit.asp`, `/stats/count.asp`, `/view_cart.asp`, `/view_wishlist.asp`, `/myaccount.asp`
    - Category, product, and content URL suffixes: `_c_<id>.html`, `_p_<id>.html`, `_ep_<id>.html`
    - Mega-menu module: `3dmegamenu.css` / `3dmegamenu.js`

### Theme, Core & Custom Assets
- **Base Framework:** `assets/templates/common-core/`
  - `bootstrap/css/bootstrap.css`, `css/core.css`, `css/3dmegamenu.css`
  - `lib/flexslider/flexslider.css`, `lib/animate-me/animate.css`
  - `lib/fontello/css/fontello.min.css`, `lib/fontello/css/animation.css`
  - `lib/instantpage/instantpage.min.js`
- **Custom Theme (`farmandtrail-core`):** `assets/templates/farmandtrail-core/`
  - `css/default_new.css?vcart=26.43.8&v=2026112801`
  - `css/ft-topo.css?vcart=26.43.8&v=20261118` (topographic map background layers & section styling)
  - `css/owl.carousel.min.css`, `js/main.js`, `js/owl.carousel.min.js`
- **Custom Site Modules (`/assets/images/JS/`):**
  - Layout, promos & UI: `ft-footer-refresh.css?v=2`, `ft-slider-overlay.js?v=1`, `ft-grid-promos.js?v=2`, `ft-newsletter-ride.js?v=3`
  - Commerce & account logic: `ft-customer-group.js?v=3`, `ft-option-stock.js?v=4`, `ft-account-orders-v3.js?v=3`
  - Guided assistant: `ft-ask.css?v=14`, `ft-ask-v38.js?v=14`
  - Search & merchandising suite: `meili-search-v88.js`, `farm-trail-search-intelligence.js?v=134`, `smart-search-redirects-v15.js?v=13`, `search-results-redirect-v2.js?v=14`, `search-history-suggestions.js?v=133`, `header-search-patch.js?v=13`
  - Ecommerce tracking: `fb-pixel-events.js?v=6`, `ga4-ecommerce-events.js?v=7`

### JS Libraries, Icon Sets & Third-Party Services
| Category | Library / Service | Purpose / Details |
|---|---|---|
| Core JS | **jQuery `3.6.0`** + `jquery-migrate-3.0.1.min.js`, **Bootstrap JS** | DOM interactions, accordion/modal/carousel hooks |
| Carousels & Sliders | **Swiper v11** (`swiper-bundle.min.css`/`.js`), **FlexSlider**, **Owl Carousel** | Swiper powers department & brand carousels; FlexSlider powers hero & PDP thumbs |
| Search & Fitment | **MeiliSearch** via Cloudflare Worker (`https://meili-gateway.plain-limit-ac59.workers.dev/indexes/products/search`) | Instant search overlay, faceted collection filtering, `Year/Make/Model/Position` fitment bar, homepage promo carousels |
| Assistant / Chat | **Ask Farm & Trail** (`ft-ask-v38.js` / `ft-ask.css`) | Custom left-edge floating guided assistant with quick chips & handoff |
| Financing | **Affirm** (`cdn1.affirm.com/js/v2/affirm.js`, key `WXSVYV172KET2APU`) | PDP "as low as" widgets & homepage financing section |
| Marketing / Popups | **Mailchimp** (`chimpstatic.com`, popup embed), **Getsitecontrol** (`181299`) | Newsletter popups, footer signup, lead capture |
| Privacy / Consent | **Termly** (`8b6b8398-8e1d-4283-8174-9be8489c7dd7?autoBlock=on`) | Cookie consent & resource blocking |
| Fonts & Icons | **Google Fonts** (`Barlow`, `Barlow Condensed`), **Font Awesome `6.4.0` & `5.15.4`**, **Fontello**, inline SVGs | Typography & UI iconography |
| Analytics & Pixels | **GTM (`GTM-PGSBKDTW`)**, **GA4 (`G-FZSVGE864X`)**, **Google Ads (`AW-743407839`)**, **Meta Pixel (`2592962920963321`)**, **Microsoft Clarity + Bing UET (`187131627`)**, **Pinterest Tag** | Full-funnel analytics & ad attribution |

---

## 2. Complete Site & Page Structure

### A. Global Fixed Header (`#new-header`, `154px` height at rest, `z-index: 9000`)

1. **Top Utility Bar (`.nh-utility`, `32px` height, `#121212`)**
   - **Left:** `877-203-4939`, `Contact Us`, `Pro Program`, `Rewards`, `Track Order`
   - **Right:** Rotating shipping ticker (`#ftShipRot`) cycling 6 messages with dot indicators (*KFI Plow Kits Ship Free*, *Hardtop Tractor Cabs Ship Free*, *Camoplast Track Systems Ship Free*, *Free Shipping on Orders $500+ · Excludes LTL / Oversize Items*, *$14.95 Flat-Rate Shipping*, *Earn Rewards on Every Order*)

2. **Main Header Bar (`.nh-main`, `77px` height, `#ffffff`)**
   - **Left:** Farm & Trail logo (`assets/images/ft-logo-r-.png`)
   - **Center:** Pill-shaped instant search bar with `#f8a81a` submit button
   - **Right:** `PARTS LIST`, `ACCOUNT` dropdown, `CART` with amber badge count (`0`)

3. **Primary Navigation Bar (`#nhNav`, `45px` height, `#1b1b1b`, `2px` amber inset bottom border)**
   - Prefix label: `SHOP GEAR FOR`
   - Top-level mega-menu items:
     - `UTV & ATV` (3-col mega menu + featured promo)
     - `MOWERS` (3-col mega menu + featured promo)
     - `TRACTORS` (3-col mega menu + featured promo)
     - `TIRES, WHEELS & TRACKS` (5-col mega menu, 69 links)
     - `BRANDS`
     - `ON-ROAD & POWERSPORTS` (3-col mega menu + featured promo)
   - Right-aligned CTA link: `DEALS` (`/site-search#on_sale=true`)

---

### B. Homepage Sections (`~8,185px` Desktop Document Height, Top to Bottom)

1. **Holiday / Announcement Bar (`#ft-holbar`, `37px` height, `#f8a81a`)**
   - Cutoff notice (*"Christmas delivery cutoff: Saturday, Dec 12..."*) + links to *Holiday shipping details* and *E-gift cards*.

2. **Hero Slider (`section.homepage-slider`, `490px` height)**
   - FlexSlider (`slide`, `7000ms` interval) with 7 unique slides (*Own Every Mile — Method Race Wheels*, *Built for the First Big Snow — KFI Plow Kits*, *Gift Cards*, *Grass Catchers*, *Camso Tracks*, *Kolpin Hunting*, *Highlands Storage*).
   - Bottom edge features a **jagged/torn trail-edge divider** transitioning cleanly into the white section below.

3. **Shop by Machine Fitment Hub (`#ft-sbm`, `342px` height)**
   - Header row: `"SHOP BY MACHINE"`, segmented pill tabs (`UTV / ATV`, `TRACTOR`, `MOWER`), trust badges (`4.1/5 Google store rating`, `100% positive eBay seller feedback`), and phone support callout (`877-203-4939`).
   - Split body: Left dark chamfered card (`GENERAL UTV & ATV ACCESSORIES` with 6 chamfered category pills) + Right `"OR SHOP BY MAKE"` grid of chamfered off-white make cards (`POLARIS`, `KUBOTA RTV`, `CAN-AM`, `ARCTIC CAT`, `JOHN DEERE GATOR`, `KAWASAKI`, `CF MOTO`, `HONDA`, `ALL MAKES`, etc.).

4. **New from KFI Spotlight Band (`.ftp-band.ftp-dark`, `571px` height)**
   - Dark gradient band (`#111111` → `#1c1b1b`) with split layout: spotlight copy (*"Load it. Lift it. Haul it."*, *KFI Dead Lift Kit — $790.00 Free shipping*), interactive product gallery (`.ftp-gal` with `.ftp-gnav` arrows & `.ftp-gthumbs`), and `Add to Cart` CTA.

5. **Shop by Department (`#ft7-dept.ft7-topo-light`, `722px` height)**
   - `#f5f5f2` background with subtle inline SVG topographic contour lines.
   - 4 primary department tabs (`UTV / ATV`, `Tractors`, `Mowers`, `Tires & Wheels`) + horizontal sub-category tab bar (`Hunting`, `Snow Plows`, `Track Systems`, `Cabs & Doors`, `Heating & Air`, `Winches`, `Windshields`, `Bumpers`, `Batteries`, `AcrEase Mowers`).
   - **Swiper v11** carousel (`slidesPerView: 5` desktop, 12 product cards + 1 `"View All"` tile).

6. **Winter Traction Video Banner (`.ft7-ct-vid`, `401px` height)**
   - Dark (`#111111`) band with muted autoplay looping YouTube nocookie embed (`EOdXALDhdO4`) for Camoplast (Camso) UTV 4S1 Track Systems + `"Shop Camoplast Tracks"` amber CTA.

7. **UTV Snow Plow Kits Band (`.ftp-band.ftp-light.ft7-topo-light.ftp-b-plows`, `602px` height)**
   - Flipped poster + 6-card MeiliSearch horizontal product track (`Shop all` + Prev/Next buttons).

8. **Featured Brand: Highlands (`.ft7-hl`, `610px` height)**
   - White (`#ffffff`) split band (*"Lock It Down. Keep It Dry."*) with `"Shop Highlands Cargo"` CTA and 20-card Swiper carousel.

9. **Michelin X Tweel Airless Section (`.ft7-tweel`, `492px` height)**
   - Full-bleed dark video background (`assets/images/tweel-video.mp4`, autoplay muted loop) with headline *"Keep working. Skip the flats."*, `"Shop Tweels"` + `"Find My Fit"` CTAs, and 18 brand fitment chips (`John Deere`, `Toro`, `Kubota`, `Cub Cadet`, `Exmark`, `Scag`, etc.) + `All brands →`.

10. **Superwinch Recovery Gear Band (`.ftp-band.ftp-light.ft7-topo-light.ftp-b-superwinch`, `572px` height)**
    - Poster + 9-card MeiliSearch product carousel (`.ftp-track`).

11. **Kolpin Hunt-Ready Gear Band (`.ftp-band.ftp-light.ftp-b-kolpin`, `572px` height)**
    - White background poster + 9-card MeiliSearch product carousel.

12. **Customer Installs / UGC Reviews (`#ft-ugc.ftp-band.ftp-dark.ftug.ft7-topo-light`, `665px` height)**
    - Dark topo-patterned band with skewed headline *"From farm to trail"*, `"4.8 out of 5 from 130+ owner reviews"`, and 47 Polaroid-style tilted photo cards (`border: 7px solid #f5f5f2`) featuring CSS masking-tape `::before` strips and customer quotes.

13. **News & Highlights Blog Strip (`.homepage-blog-posts`, `501px` height)**
    - White section showing 3 recent blog post cards.

14. **Financing by Affirm Section (`.ft7-affirm.ftaf`, `514px` height)**
    - Dark section (*"Don't Wait on the Build."*) with 4 feature pills (`No late fees`, `No hidden fees`, `Real-time decision`, `3–36 month terms`), 3-step visual flow, and `"See Financing Options"` amber CTA.

15. **Featured Brands Marquee (`.tcdbrands-wrap` / `#tcdbrands`, `273px` height)**
    - `#f5f5f2` band with continuous infinite CSS marquee of 28 brand logo cards.

16. **Rewards Strip (`.ftrwh`, `106px` height)**
    - Full-width amber (`#f8a81a`) CTA strip: *"EARN 1 POINT PER $1. REDEEM FOR REWARD GIFT CARDS FROM $5."* + `JOIN FREE` / `HOW IT WORKS` buttons.

---

### C. Footer & Floating Widgets
- **Footer (`footer.ft-footer.ftfr`, `654px` height, `#0b0b0b`):**
  - Left contact block (`TALK TO OUR TEAM`, `877-203-4939`, `mail@farmandtrail.com`, `Contact Form`, `Support Hours: Mon - Fri 9am - 4pm MST`)
  - 4 navigation columns (`SHOP`, `CUSTOMER SERVICE`, `PROGRAMS`, `MORE`)
  - Right column: Newsletter signup (`GET $15 OFF YOUR FIRST ORDER`), `FOLLOW THE BUILD` social icons (FB, IG, Pinterest, X), payment badges (`VISA`, `MC`, `AMEX`, `DISC`, `PAYPAL`), and legal bar (`© 2026 Farm & Trail Outdoors, LLC` + Privacy, Terms, Coupon Policy, Accessibility, Data & Compliance, Do Not Sell/Share).
- **Floating Elements:**
  - Left-edge vertical floating button (`button.ftask-launch`, `ASK FARM & TRAIL` on desktop / `ASK US` on mobile; `#111111` bg, `#f8a81a` text, `top: 56%`, `writing-mode: vertical-rl; transform: translateY(-50%) rotate(180deg)`).
  - Bottom-right `.scrollToTop` `#f8a81a` button.

---

### D. Inner Page Templates Observed
- **Editorial Category Hub (`UTV-ATV-Gear_c_4571.html`):** Full-width `.category-page.noleftbar.norightbar` editorial layout with hero cards and category jump links.
- **MeiliSearch Collection Listing (`KFI-UTV-Plow-Systems_c_3750.html`):**
  - Top video/feature hero (`MADE IN USA`, YouTube embed, 3 spec badges).
  - `#meili-search-container` replaces native Shift4Shop grid (`#meili-native-css`):
    - **Fitment Bar (`#meili-fitment-bar`):** `Find Your Fit:` with `Year`, `Make`, `Model`, `Position` dropdowns.
    - **Faceted Sidebar (`#meili-sidebar`):** Category tree, Brand (searchable), Product Type, Price Range (min/max + buckets), Availability (`On Sale`, `In Stock`).
    - **Results Header & Grid (`#meili-products-grid`):** Count (`796 Products`), Sort (`Relevance`, `Newest Arrivals`, `Price Low/High`, `Price High/Low`, `Name A-Z`), Per-page (`12, 24, 48, 96`), injected promo cards (`ft-grid-promos.js`), and `#meili-pagination`.
- **Product Detail Page (`KFI-Snow-Plow-Kit-for-Polaris-UTVs_p_19654.html`):**
  - Breadcrumb + 2-column `.product-cols.ftx-cols` layout:
    - **Left:** Main photo with `"Hover to zoom"` badge + FlexSlider thumbnail strip (video play tile + image thumbs with amber active border).
    - **Right:** Copyable `PART NUMBER` pill, `Barlow Condensed` `30px` `800` uppercase H1 + amber rule, 5-star rating + `Ask A Question` / `Apply for PRO Program` / `Write a Review`, buy box (`3px solid #f8a81a` top border), `$767.85` price, Price Match link, Affirm widget, `IN STOCK.` & `FREE SHIPPING.` green pills, option dropdowns/visual swatches (`ft-option-stock.js`), `Add to Cart` button (`#f8a81a` bg, `#111111` text, `4px` radius), Rewards callout, and 4-item trust strip.
  - **Below Fold:** 6-tab details (`Description`, `Features`, `Reviews`, `Installation`, `Fitment Guide`, `Warranty`), `ftrv-legacy` reviews block, and 6-item related products grid.

---

## 3. Design System & Visual Tokens

### Color Palette
- **Primary Brand Accent (Amber):** `--ft7-amber: #f8a81a` (`rgb(248, 168, 26)`), hover/dark amber: `--ft7-amber-dk: #e09510` / `--ft-primary-dark: #d89015`, tint: `--ft-primary-light: #fff8e6`
- **Dark Surfaces:** `#0b0b0b` (footer), `--ft7-black: #111111` (dark bands, headings, buttons), `#121212` (utility bar), `#1b1b1b` / `--ft7-dark: #1c1c1c` (nav bar, dark gradient end), `--ft7-charcoal: #2a2828` (widget hover)
- **Light Surfaces:** `#fdfdfd` (body bg), `--ft7-white: #ffffff` (cards, main header), `--ft7-gray-05: #f5f5f2` (off-white section & topo backgrounds), `#f1f0eb` (make tiles)
- **Borders & Dividers:** `--ft7-rule: #e2e1da`, `--ft7-gray-10: #e8e8e8`, `--ft7-gray-20: #cccccc`
- **Text Hierarchy:** `#111111` (headings, prices, on-amber buttons), `#464646` / `--ft7-gray-70: #444444` (body), `--ft7-gray-50: #666666` (muted copy), `#a0a0a0` (footer), `#ebe9e3` (hero subtitle on dark)
- **Semantic Status:** `--ft-success: #10b981`, `--ft-danger: #ef4444`, `--ft-warning: #f59e0b`

### Typography (`Barlow` + `Barlow Condensed`)
- **Body Font:** `'Barlow', sans-serif` — base `14px`, weight `400`, `line-height: 1.5` (`21px`)
- **Display / Headings / Buttons:** `'Barlow Condensed', sans-serif` — uppercase, weights `700`, `800`, `900`:
  - Hero H1 (`.ft-slov-h`): `66.24px` desktop (`28.86px` at `390px`), weight `800`, `line-height: 0.96` (`63.59px`), `letter-spacing: 0.33px`
  - Section H2/H3: `56px` (`#ft7-dept`, `.ft7-hl`, `.homepage-blog-posts`), `72px` (`.ft7-tweel`), `76px` (`#ft-ugc`, `skewX(-9deg)`), `48px` (KFI band), `40px` (Plows band), `22px` (`#ft-sbm`)
  - PDP H1: `30px`, weight `800`
  - Product Card Title: `Barlow` `13px`, weight `600`, `line-height: 1.35` (`17.55px`)
  - Product Card Price: `Barlow Condensed` `18px`, weight `800`
  - CTAs: `Barlow Condensed`, weight `700`, uppercase, `letter-spacing: 0.8px`–`1.43px`

### Containers, Shapes & Shadows
- **Max Content Width:** `--ft7-max: 1640px` (inner containers observed up to `1666px`, horizontal padding `clamp(16px, 3vw, 48px)`)
- **Border Radii & Clip Paths:**
  - `0px` on homepage buttons (`.ft7-btn`, `.ft-slov-cta`, `.ft7-prod-cta`)
  - `4px` on PDP Add to Cart; `6px` on `.ft7-prod-card` (`1px solid #e8e8e8`, `min-height: 270px`); `8px` on marquee logo cards; `10px` on SBM trust badges; `2px` + `7px solid #f5f5f2` frame on UGC Polaroids
  - Chamfered polygon corners (`clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)`) on `#ft-sbm` make cards and dark category pills
- **Shadows:**
  - Product card hover: `0 4px 20px rgba(0,0,0,0.08)`
  - Marquee card resting → hover: `0 1px 2px rgba(17,17,17,0.05), 0 4px 12px rgba(17,17,17,0.06)` → `0 10px 22px rgba(17,17,17,0.12)`
  - UGC Polaroids: `0 8px 20px rgba(0,0,0,0.35)`

---

## 4. Animations, Transitions & Interactive Effects

1. **Hero Slider Ken Burns & Staggered Text Entrance**
   - FlexSlider (`slide`, `7000ms`) paired with `@keyframes ftxKB` scaling the active slide image `scale(1.001)` → `scale(1.07)` over `9s ease-out`.
   - `@keyframes ftxUp` slides `.ft-slov-box > *` from `translate3d(0, 22px, 0)` to `none` over `0.9s cubic-bezier(0.2, 0.65, 0.25, 1)` with staggered delays (`0s`, `0.1s`, `0.2s`).
   - Hero CTA arrow translates `translateX(3px)` on hover.

2. **Sticky Compact Header & Rotating Shipping Ticker**
   - `#new-header` (`position: fixed; top: 0; z-index: 9000`) adds `.scrolled` on scroll, collapsing `.nh-utility` (`height: 0`) and compacting `.nh-main` (`77px` → `73px`).
   - `#ftShipRot .ft-shiprot-msg` cross-fades and slides vertically (`opacity 0.45s, transform 0.45s`, `translateY(-30%)` → `translateY(-50%)`).

3. **Product Card Hover & Dual-Image Blur Swap (`.ft7-prod-card`)**
   - Card lifts `translateY(-2px)` with border changing to `#f8a81a` (`0.45s cubic-bezier(0.2, 0.8, 0.2, 1)`).
   - Primary image (`.ft7-img1`, `z-index: 2`) fades out with `filter: blur(8px)` (`opacity 0.35s, filter 0.3s`), revealing secondary image (`.ft7-img2`, `opacity: 0 → 1` over `0.4s`) with `0.6s cubic-bezier(0.2, 0.8, 0.2, 1)` scaling.
   - Card CTA shifts `#f8a81a` → `#e09510` on hover.

4. **Scroll-Reveal & Parallax (`html.ftx` + `IntersectionObserver`)**
   - `.ftx-r` → `.ftx-in`: `opacity: 0; translate3d(0, 28px, 0)` → `1; none` (`0.6s–0.7s cubic-bezier(0.2, 0.65, 0.25, 1)`).
   - `.ftp-rv` → `.ftp-in`: `opacity: 0; translate3d(0, 32px, 0)` → `1; none` (`0.6s cubic-bezier(0.22, 0.61, 0.36, 1)`).
   - **UGC Section (`#ft-ugc`):** Dark topographic `::before` layer translates with scroll parallax (`translate3d(0, var(--ft7-par, 0px), 0)`); Polaroid cards sit rotated (`--r: -0.9deg`), settle with `@keyframes ftSway`, and zoom inner photos `scale(1.04)` over `0.5s` on hover.
   - Respects `prefers-reduced-motion: reduce` by disabling JS scroll-reveal/parallax effects.

5. **Sliding Tab Indicators & Overflow Scroll Hints (`#ft7-dept`)**
   - `.ftx-tind` (`42px` amber pill) and `.ftx-sind` (`2px` amber underline) glide via `transform 0.4s–0.45s cubic-bezier(0.3, 0.75, 0.2, 1)` behind/under active tabs.
   - `.ft7-collection.active` enters with `@keyframes ftxFade` (`translate3d(0, 10px, 0)` → `none`, `0.45s ease`).
   - Overflowing sub-tabs show `.ftx-more-l` / `.ftx-more-r` gradient edge masks and a nudging arrow hint (`@keyframes ftxNudge`, `1.6s infinite`).

6. **Infinite Brand Marquee & Micro-Animations**
   - `#tcdbrands`: `@keyframes ft-mq` (`translateX(0)` → `translateX(-50%)`, `40s linear infinite`) with edge-fade `mask-image`; pauses on `:hover` / `:focus-within`; individual cards lift `translateY(-3px)` with `#f8a81a` border (`0.2s`).
   - Additional utilities: `ft7FadeUp` (`4px` panel fade), `ft-opt-error-shake` (`3px` horizontal shake on missing PDP option), `ft7Spin` / `ftsc-spin` / `button-loading-spinner` (`360deg` spinners).

---

## 5. Responsive & Mobile Behavior (`390×844` Touch Viewport)

- **Header & Slide-Out Drawer:**
  - `.nh-utility` stays visible (`34px` height) condensed to phone number (`877-203-4939`) and mail icon.
  - `.nh-main` expands to `114px` two-row layout: Row 1 displays Hamburger button, centered logo, Account icon, and Cart badge; Row 2 holds the full-width search bar.
  - `#nhNav` converts into an off-canvas slide-out drawer (`position: fixed; left: -390px; width: 320px; height: 844px`) with `×` close button and `Login` / `Search` quick actions.
- **Announcement Bar & Hero:**
  - `#ft-holbar` condenses copy; `.homepage-slider` shrinks to `280px` height; overlay spans `358px` width (`16px` inset); headline scales `66.24px` → `28.86px` while keeping arrows and the bottom torn-paper edge.
- **Sections, Carousels & Footer:**
  - `#ft-sbm` centers its heading, turns `UTV / ATV | TRACTOR | MOWER` into a full-width 3-column pill bar, and stacks accessories above a 2-column make grid.
  - `#ft7-dept` and `.ft7-hl` Swiper carousels drop from `5` / `4` visible slides down to `2` (`slidesPerView: 2`).
  - `.ftp-row` spotlight sections stack vertically in a single column.
  - Footer columns collapse into mobile **accordions** (`.ft-acc-header { display: flex }`).
  - Left-edge floating tab (`button.ftask-launch`) shortens to `"ASK US"` (`32px × 84.8px`, `top: 523px`, `writing-mode: vertical-rl`).
