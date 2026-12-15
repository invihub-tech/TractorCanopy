import {
  Building2,
  FolderTree,
  Inbox,
  LayoutDashboard,
  Package,
  Settings,
  Tag,
  Wrench,
} from 'lucide-react';

export const PRESET_IMAGES = [
  { label: 'L Series Orange', src: '/assets/images/l-series.jpg' },
  { label: 'B Series Orange', src: '/assets/images/b-series.jpg' },
  { label: 'BX Series Orange', src: '/assets/images/bx-series.jpg' },
  { label: 'Top Mount O Orange', src: '/assets/images/top-mount-o.jpg' },
  { label: 'Top Mount Up', src: '/assets/images/top-mount-up.jpg' },
  { label: 'RTV 400/500/520', src: '/assets/images/rtv-400.png' },
  { label: 'RTV-X Black', src: '/assets/images/rtv-x.jpg' },
  { label: 'RTV-X1140', src: '/assets/images/rtv-x1140.jpg' },
  { label: 'STIHL RZ Zero Turn', src: '/assets/images/stihl-rz.jpg' },
  { label: 'Grille Guard', src: '/assets/images/grille-guard.jpg' },
  { label: 'Quick Release Clamps', src: '/assets/images/clamps.jpg' },
  { label: 'Chainsaw Holder', src: '/assets/images/chainsaw.jpg' },
  { label: 'Fire Hydrant Holder', src: '/assets/images/fire-hydrant.png' },
  { label: 'John Deere Green Cutout', src: '/assets/images/about-cutout-full.png' },
  { label: 'Red Canopy Showcase', src: '/assets/images/canopy-alt-1.jpg' },
];

export const ADMIN_NAV_GROUPS = [
  {
    group: 'Workspace',
    items: [
      {
        id: 'overview',
        label: 'Overview',
        subtitle: 'KPIs, coverage & store backup',
        Icon: LayoutDashboard,
      },
    ],
  },
  {
    group: 'Catalog Management',
    items: [
      {
        id: 'brands',
        label: 'Brands',
        subtitle: 'Manufacturers, colors & nav visibility',
        Icon: Tag,
      },
      {
        id: 'categories',
        label: 'Categories',
        subtitle: 'Canopy & accessory groups',
        Icon: FolderTree,
      },
      {
        id: 'products',
        label: 'Products',
        subtitle: 'Catalog SKUs, pricing & media',
        Icon: Package,
      },
    ],
  },
  {
    group: 'Fitment Engine',
    items: [
      {
        id: 'fitment',
        label: 'Fitment & Kits',
        subtitle: 'Tractor matrix & ROPS kit pricing',
        Icon: Wrench,
      },
    ],
  },
  {
    group: 'Operations & CMS',
    items: [
      {
        id: 'submissions',
        label: 'Orders & Inbox',
        subtitle: 'Orders, ROPS checks & analytics',
        Icon: Inbox,
      },
      {
        id: 'dealers',
        label: 'Dealers',
        subtitle: 'Partner logins, approvals & tiers',
        Icon: Building2,
      },
      {
        id: 'site',
        label: 'Site & Content',
        subtitle: 'Company info, hero & testimonials',
        Icon: Settings,
      },
    ],
  },
];
