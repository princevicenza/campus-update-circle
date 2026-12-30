export type MarketZoneId = 'new-buka' | 'new-market' | 'outposts' | 'flea';

export type LandmarkCategory = 'markets' | 'faculties' | 'admin' | 'hostels' | 'community';

export interface CampusLandmark {
  id: string;
  name: string;
  category: LandmarkCategory;
  zone: MarketZoneId;
  /** Real GPS latitude & longitude on OAU campus */
  lat: number;
  lng: number;
}

export interface BukaSpot {
  id: string;
  section: 'Block A' | 'Big Bar' | 'Block B' | 'Block C' | 'Car Wash';
  label: string;
  blockParam: string;
  roomParam?: number;
  shopId?: string;
}

export interface SafeZone {
  id: string;
  name: string;
  description: string;
  hours: string;
  bestFor: string;
  lat: number;
  lng: number;
}

export interface MarketShop {
  id: string;
  ownerId?: string;
  name: string;
  zone: MarketZoneId;
  landmark: string;
  locationNote: string;
  bukaSpotId?: string;
  category: string;
  rating: number;
  verified: boolean;
  isOpen: boolean;
  ownerName: string;
  imageUrl?: string;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  promoCode?: string;
  promoDiscountPct?: number;
  isFeatured?: boolean;
  isPro?: boolean;
}

export interface MarketItem {
  id: string;
  shopId: string;
  sellerId?: string;
  title: string;
  description: string;
  price: number;
  category: string;
  zone: MarketZoneId;
  landmark: string;
  condition?: 'New' | 'Pre-loved' | 'Service' | 'Fresh';
  inStock: boolean;
  emoji: string;
  imageUrl?: string;
  tags: string[];
}

export interface CartLine {
  itemId: string;
  quantity: number;
}

export type OrderStatus =
  | 'escrow_held'
  | 'ready_for_pickup'
  | 'runner_assigned'
  | 'completed'
  | 'disputed';

export interface EscrowOrder {
  id: string;
  buyerId?: string;
  shopId?: string;
  createdAt: string;
  items: Array<{
    itemId: string;
    title: string;
    shopName: string;
    price: number;
    quantity: number;
  }>;
  total: number;
  meetupZone: string;
  deliveryMode: 'pickup' | 'runner';
  runnerFee: number;
  gatewayFee?: number;
  sellerPayout?: number;
  pin: string;
  status: OrderStatus;
  disputeReason?: string;
  payoutStatus?: 'pending_7pm' | 'paid_instant' | 'paid_batch';
  rating?: number;
  reviewText?: string;
}

export interface RunnerJob {
  id: string;
  orderId: string;
  pickupFrom: string;
  dropoffTo: string;
  fee: number;
  itemSummary: string;
  status: 'open' | 'claimed' | 'delivered';
  runnerLat?: number;
  runnerLng?: number;
  runnerCheckpoint?: string;
  runnerUpdatedAt?: string;
}

export const MARKET_ZONES: Array<{
  id: MarketZoneId;
  emoji: string;
  name: string;
  subtitle: string;
}> = [
  {
    id: 'new-buka',
    emoji: '🍲',
    name: 'New Buka',
    subtitle: 'Central food & canteen village',
  },
  {
    id: 'new-market',
    emoji: '🛍️',
    name: 'New Market',
    subtitle: 'Provisions, gadgets, fashion & services',
  },
  {
    id: 'outposts',
    emoji: '📍',
    name: 'Outposts',
    subtitle: 'Hostel, SUB & faculty kiosks',
  },
  {
    id: 'flea',
    emoji: '🎒',
    name: 'Flea Market',
    subtitle: 'Pre-loved items & student services',
  },
];

export const CAMPUS_LANDMARKS: CampusLandmark[] = [
  { id: 'new-buka', name: 'New Buka', category: 'markets', zone: 'new-buka', lat: 7.5138, lng: 4.5192 },
  { id: 'new-market', name: 'New Market', category: 'markets', zone: 'new-market', lat: 7.5146, lng: 4.5224 },
  { id: 'sub', name: 'SUB (Students Union Building)', category: 'markets', zone: 'outposts', lat: 7.5162, lng: 4.5208 },
  { id: 'fajuyi', name: 'Fajuyi Hall', category: 'hostels', zone: 'outposts', lat: 7.5125, lng: 4.5155 },
  { id: 'moremi', name: 'Moremi Hall', category: 'hostels', zone: 'outposts', lat: 7.5158, lng: 4.5262 },
  { id: 'mozambique', name: 'Mozambique Hall', category: 'hostels', zone: 'outposts', lat: 7.5142, lng: 4.5278 },
  { id: 'angola', name: 'Angola Hall', category: 'hostels', zone: 'outposts', lat: 7.5126, lng: 4.5282 },
  { id: 'etf', name: 'ETF Hall', category: 'hostels', zone: 'outposts', lat: 7.5105, lng: 4.5215 },
  { id: 'awo', name: 'Awo Hall (Awolowo Hall)', category: 'hostels', zone: 'outposts', lat: 7.5112, lng: 4.5175 },
  { id: 'alumni', name: 'Alumni Hall', category: 'hostels', zone: 'outposts', lat: 7.5172, lng: 4.5276 },
  { id: 'booc', name: 'BOOC', category: 'faculties', zone: 'outposts', lat: 7.5208, lng: 4.5225 },
  { id: 'white-house', name: 'White House (Faculty of Science)', category: 'faculties', zone: 'outposts', lat: 7.5218, lng: 4.5238 },
  { id: 'health-sciences', name: 'College of Health Sciences', category: 'faculties', zone: 'outposts', lat: 7.5225, lng: 4.5268 },
  { id: 'tech', name: 'Faculty of Technology', category: 'faculties', zone: 'outposts', lat: 7.5215, lng: 4.5210 },
  { id: 'admin', name: 'Admin Building (Secretariat)', category: 'admin', zone: 'outposts', lat: 7.5192, lng: 4.5200 },
  { id: 'law', name: 'Faculty of Law', category: 'faculties', zone: 'outposts', lat: 7.5185, lng: 4.5185 },
  { id: 'edm', name: 'Environmental Design & Management', category: 'faculties', zone: 'outposts', lat: 7.5228, lng: 4.5195 },
  { id: 'sports', name: 'Sports Complex', category: 'community', zone: 'outposts', lat: 7.5142, lng: 4.5132 },
  { id: 'senate', name: 'Senate Building', category: 'admin', zone: 'outposts', lat: 7.5194, lng: 4.5208 },
  { id: 'oduduwa', name: 'Oduduwa Hall', category: 'community', zone: 'outposts', lat: 7.5182, lng: 4.5218 },
  { id: 'intecu', name: 'ICT Centre (INTECU)', category: 'admin', zone: 'outposts', lat: 7.5198, lng: 4.5248 },
  { id: 'aud-1', name: 'Auditorium 1 (AUD 1)', category: 'faculties', zone: 'outposts', lat: 7.5222, lng: 4.5225 },
  { id: 'hezekiah', name: 'Hezekiah Oluwasanmi Library', category: 'faculties', zone: 'flea', lat: 7.5194, lng: 4.5227 },
  { id: 'spider', name: 'Faculty of Social Sciences (Spider Building)', category: 'faculties', zone: 'outposts', lat: 7.5205, lng: 4.5192 },
  { id: 'arts', name: 'Faculty of Arts', category: 'faculties', zone: 'outposts', lat: 7.5205, lng: 4.5205 },
  { id: 'education', name: 'Faculty of Education', category: 'faculties', zone: 'outposts', lat: 7.5202, lng: 4.5236 },
  { id: 'agriculture', name: 'Faculty of Agriculture', category: 'faculties', zone: 'outposts', lat: 7.5235, lng: 4.5220 },
  { id: 'pharmacy', name: 'Faculty of Pharmacy', category: 'faculties', zone: 'outposts', lat: 7.5220, lng: 4.5256 },
  { id: 'old-buka', name: 'Old Buka', category: 'markets', zone: 'outposts', lat: 7.5168, lng: 4.5188 },
  { id: 'health-centre', name: 'OAU Health Centre', category: 'community', zone: 'outposts', lat: 7.5175, lng: 4.5118 },
  { id: 'motion-ground', name: 'Motion Ground', category: 'community', zone: 'outposts', lat: 7.5174, lng: 4.5206 },
  { id: 'museum', name: 'Natural History Museum', category: 'community', zone: 'outposts', lat: 7.5226, lng: 4.5245 },
  { id: 'amphitheatre', name: 'Amphitheatre', category: 'community', zone: 'outposts', lat: 7.5179, lng: 4.5214 },
  { id: 'ajose', name: 'Ajose Lecture Theatre', category: 'faculties', zone: 'outposts', lat: 7.5208, lng: 4.5252 },
  { id: 'oau-gate', name: 'OAU Main Gate', category: 'community', zone: 'outposts', lat: 7.5070, lng: 4.5150 },
  { id: 'religious-ground', name: 'Religious Ground', category: 'community', zone: 'outposts', lat: 7.5115, lng: 4.5310 },
  { id: 'pg-hall', name: 'Postgraduate Hall (PG Hall)', category: 'hostels', zone: 'outposts', lat: 7.5190, lng: 4.5295 },
  { id: 'akintola', name: 'Akintola Hall', category: 'hostels', zone: 'outposts', lat: 7.5150, lng: 4.5250 },
];

export const SAFE_ZONES: SafeZone[] = [
  {
    id: 'sub-steps',
    name: 'SUB Front Steps',
    description: 'Busy 8AM–9PM, security post nearby. Best for electronics.',
    hours: '8:00 AM – 9:00 PM',
    bestFor: 'Electronics & gadgets',
    lat: 7.5162,
    lng: 4.5208,
  },
  {
    id: 'library-stairs',
    name: 'Hezekiah Oluwasanmi Library Stairs',
    description: 'Well lit, CCTV. Great for textbooks & small items.',
    hours: '7:00 AM – 10:00 PM',
    bestFor: 'Textbooks & small items',
    lat: 7.5194,
    lng: 4.5227,
  },
  {
    id: 'buka-block-a',
    name: 'New Buka Block A Entrance',
    description: 'Busy all day with vendors around. Good for food pickups.',
    hours: '7:30 AM – 9:30 PM',
    bestFor: 'Food & canteen pickups',
    lat: 7.5138,
    lng: 4.5192,
  },
  {
    id: 'new-market-line-1',
    name: 'New Market Line 1 Entrance',
    description: 'Market security on duty during opening hours.',
    hours: '8:00 AM – 7:00 PM',
    bestFor: 'Provisions, fashion & tech',
    lat: 7.5146,
    lng: 4.5224,
  },
  {
    id: 'faculty-quads',
    name: 'Faculty Quadrangles',
    description: 'Meet between lectures; avoid after 6PM.',
    hours: '8:00 AM – 6:00 PM',
    bestFor: 'Daytime peer handovers',
    lat: 7.5218,
    lng: 4.5238,
  },
];

export interface NewMarketZoneSection {
  id: string;
  zoneLabel: string;
  knownFor: string;
  blocks: number[];
  stallCount: number;
}

export const NEW_MARKET_ZONES: NewMarketZoneSection[] = [
  {
    id: 'zone-a',
    zoneLabel: 'Zone A',
    knownFor: 'Foodstuffs, staples & groceries',
    blocks: [1, 2, 3, 4, 5, 6],
    stallCount: 64,
  },
  {
    id: 'zone-b',
    zoneLabel: 'Zone B',
    knownFor: 'Provisions, drinks & wholesale',
    blocks: [1, 2, 3, 4, 5, 6],
    stallCount: 64,
  },
  {
    id: 'zone-c',
    zoneLabel: 'Zone C',
    knownFor: 'Tailoring, fashion & clothing',
    blocks: [1, 2, 3, 4, 5, 6],
    stallCount: 62,
  },
  {
    id: 'zone-d',
    zoneLabel: 'Zone D',
    knownFor: 'Hair salons, barbing & beauty',
    blocks: [1, 2, 3, 4, 5, 6],
    stallCount: 60,
  },
  {
    id: 'zone-e',
    zoneLabel: 'Zone E',
    knownFor: 'Phone, laptop & tech repairs',
    blocks: [1, 2, 3, 4, 5, 6],
    stallCount: 62,
  },
  {
    id: 'zone-f',
    zoneLabel: 'Zone F',
    knownFor: 'Canteens, stationery & general services',
    blocks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    stallCount: 62,
  },
];

export const BUKA_SECTIONS: Array<{
  section: BukaSpot['section'];
  title: string;
  knownFor: string;
  spots: BukaSpot[];
}> = [
  {
    section: 'Block A',
    title: 'Block A',
    knownFor: 'Food, photography studios & more',
    spots: Array.from({ length: 16 }, (_, idx) => ({
      id: `block-a-${idx + 1}`,
      section: 'Block A' as const,
      label: `Room ${idx + 1}`,
      blockParam: 'A',
      roomParam: idx + 1,
    })),
  },
  {
    section: 'Big Bar',
    title: 'Big Bar (between Block A & B, extreme end)',
    knownFor: 'Drinks & hangout',
    spots: [
      {
        id: 'big-bar-spot',
        section: 'Big Bar',
        label: 'Big Bar Spot',
        blockParam: 'BigBar',
      },
    ],
  },
  {
    section: 'Block B',
    title: 'Block B',
    knownFor: 'Bars & more',
    spots: Array.from({ length: 8 }, (_, idx) => ({
      id: `block-b-${idx + 1}`,
      section: 'Block B' as const,
      label: `Room ${idx + 1}`,
      blockParam: 'B',
      roomParam: idx + 1,
    })),
  },
  {
    section: 'Block C',
    title: 'Block C',
    knownFor: 'Mini halls, offices & training rooms',
    spots: Array.from({ length: 8 }, (_, idx) => ({
      id: `block-c-${idx + 1}`,
      section: 'Block C' as const,
      label: `Room ${idx + 1}`,
      blockParam: 'C',
      roomParam: idx + 1,
    })),
  },
  {
    section: 'Car Wash',
    title: 'Car Wash (Block C, extreme end)',
    knownFor: 'Car wash & detailing',
    spots: [
      {
        id: 'car-wash-spot',
        section: 'Car Wash',
        label: 'Car Wash Spot',
        blockParam: 'CarWash',
      },
    ],
  },
];

export const INITIAL_SHOPS: MarketShop[] = [
  {
    id: 'shop-iya-bose',
    name: 'Iya Bose Amala & Abula Spot',
    zone: 'new-buka',
    landmark: 'New Buka',
    locationNote: 'New Buka · Block A, Room 3',
    bukaSpotId: 'block-a-3',
    category: 'Food & Canteen',
    rating: 4.9,
    verified: true,
    isOpen: true,
    ownerName: 'Iya Bose',
    imageUrl: makePresetSvg('#1e3a5f', '#15803d', '🍲', 'New Buka · Hot Meals'),
  },
  {
    id: 'shop-buka-lens',
    name: 'OAU Snap & Studio Print',
    zone: 'new-buka',
    landmark: 'New Buka',
    locationNote: 'New Buka · Block A, Room 11',
    bukaSpotId: 'block-a-11',
    category: 'Photography & Print',
    rating: 4.8,
    verified: true,
    isOpen: true,
    ownerName: 'Tunde Visuals',
    imageUrl: makePresetSvg('#1e293b', '#0284c7', '📸', 'Studio & Express Print'),
  },
  {
    id: 'shop-carwash-c',
    name: 'Great Ife Auto Spa & Car Wash',
    zone: 'new-buka',
    landmark: 'New Buka',
    locationNote: 'New Buka · Car Wash (Block C, extreme end)',
    bukaSpotId: 'car-wash-spot',
    category: 'Car Wash & Detailing',
    rating: 4.7,
    verified: true,
    isOpen: true,
    ownerName: 'Dele Detailing',
    imageUrl: makePresetSvg('#0f172a', '#0d9488', '🚗', 'Car Wash & Detailing'),
  },
  {
    id: 'shop-volt-hub',
    name: 'VoltHub Gadgets & Power',
    zone: 'new-market',
    landmark: 'New Market',
    locationNote: 'New Market · Line 1, Shop 14',
    category: 'Gadgets & Accessories',
    rating: 4.8,
    verified: true,
    isOpen: true,
    ownerName: 'Seyi Tech',
    imageUrl: makePresetSvg('#1e1b4b', '#059669', '🔋', 'Tech & Power Banks'),
  },
  {
    id: 'shop-fajuyi-kiosk',
    name: 'Fajuyi Late-Night Provisions',
    zone: 'outposts',
    landmark: 'Fajuyi Hall',
    locationNote: 'Fajuyi Hall · Quadrangle Kiosk 2',
    category: 'Provisions & Snacks',
    rating: 4.6,
    verified: true,
    isOpen: true,
    ownerName: 'Chidi Kiosk',
    imageUrl: makePresetSvg('#064e3b', '#ca8a04', '🛒', 'Provisions & Snacks'),
  },
  {
    id: 'shop-campus-flea',
    name: 'Great Ife Student Exchange',
    zone: 'flea',
    landmark: 'Hezekiah Oluwasanmi Library',
    locationNote: 'Safe Meetup · Library Stairs / SUB Steps',
    category: 'Pre-loved & Textbooks',
    rating: 4.9,
    verified: true,
    isOpen: true,
    ownerName: 'Verified Students',
    imageUrl: makePresetSvg('#172554', '#2563eb', '📘', 'Textbooks & Study Gear'),
  },
];

export const INITIAL_ITEMS: MarketItem[] = [
  {
    id: 'item-amala-combo',
    shopId: 'shop-iya-bose',
    title: 'Hot Amala, Ewedu & Gbegiri + 2 Beef',
    description: 'Freshly turned amala with abula, ponmo option, and hot pepper stew.',
    price: 2200,
    category: 'Food',
    zone: 'new-buka',
    landmark: 'New Buka',
    condition: 'Fresh',
    inStock: true,
    emoji: '🍲',
    imageUrl: makePresetSvg('#1e3a5f', '#15803d', '🍲', 'Amala & Abula'),
    tags: ['amala', 'abula', 'food', 'block a', 'buka', 'lunch'],
  },
  {
    id: 'item-jollof-pack',
    shopId: 'shop-iya-bose',
    title: 'Smoky Party Jollof + Fried Chicken',
    description: 'Generous student pack with plantain and coleslaw.',
    price: 2800,
    category: 'Food',
    zone: 'new-buka',
    landmark: 'New Buka',
    condition: 'Fresh',
    inStock: true,
    emoji: '🍛',
    imageUrl: makePresetSvg('#7c2d12', '#d97706', '🍛', 'Party Jollof Pack'),
    tags: ['jollof', 'rice', 'chicken', 'food', 'block a'],
  },
  {
    id: 'item-passport-print',
    shopId: 'shop-buka-lens',
    title: '8 Express Passport Photos + Soft Copy',
    description: 'Ready in 10 minutes at Block A Room 11 for departmental & bursary clearance.',
    price: 1500,
    category: 'Services',
    zone: 'new-buka',
    landmark: 'New Buka',
    condition: 'Service',
    inStock: true,
    emoji: '📸',
    imageUrl: makePresetSvg('#1e293b', '#0284c7', '📸', 'Express Passport'),
    tags: ['passport', 'photo', 'print', 'studio', 'block a'],
  },
  {
    id: 'item-car-wash',
    shopId: 'shop-carwash-c',
    title: 'Full Exterior + Interior Vacuum Car Wash',
    description: 'Foam wash, tire shine, and dashboard wipe-down at Block C extreme end.',
    price: 4500,
    category: 'Services',
    zone: 'new-buka',
    landmark: 'New Buka',
    condition: 'Service',
    inStock: true,
    emoji: '🚗',
    imageUrl: makePresetSvg('#0f172a', '#0d9488', '🚗', 'Auto Detailing'),
    tags: ['car wash', 'detailing', 'block c', 'car'],
  },
  {
    id: 'item-oraimo-powerbank',
    shopId: 'shop-volt-hub',
    title: 'Oraimo 20,000mAh Fast-Charge Power Bank',
    description: '22.5W USB-C + dual USB-A output. Ideal for long campus power outages.',
    price: 19500,
    category: 'Gadgets',
    zone: 'new-market',
    landmark: 'New Market',
    condition: 'New',
    inStock: true,
    emoji: '🔋',
    imageUrl: makePresetSvg('#1e1b4b', '#059669', '🔋', '20,000mAh Power'),
    tags: ['power bank', 'oraimo', 'charger', 'battery', 'gadgets'],
  },
  {
    id: 'item-typec-cable',
    shopId: 'shop-volt-hub',
    title: 'Braided 65W USB-C to USB-C Cable (1.5m)',
    description: 'Supports laptop and fast phone charging with 3-month shop warranty.',
    price: 3500,
    category: 'Gadgets',
    zone: 'new-market',
    landmark: 'New Market',
    condition: 'New',
    inStock: true,
    emoji: '🔌',
    imageUrl: makePresetSvg('#0f172a', '#2563eb', '🔌', '65W USB-C Cable'),
    tags: ['cable', 'usb-c', 'charger', 'tech'],
  },
  {
    id: 'item-indomie-crate',
    shopId: 'shop-fajuyi-kiosk',
    title: 'Indomie Onion Chicken (Half Carton · 20 Packs)',
    description: 'Available for quick pickup at Fajuyi Quadrangle or hostel runner delivery.',
    price: 6800,
    category: 'Provisions',
    zone: 'outposts',
    landmark: 'Fajuyi Hall',
    condition: 'New',
    inStock: true,
    emoji: '🍜',
    imageUrl: makePresetSvg('#064e3b', '#ca8a04', '🍜', 'Half Carton Pack'),
    tags: ['indomie', 'noodles', 'provisions', 'fajuyi', 'hostel'],
  },
  {
    id: 'item-stroud-maths',
    shopId: 'shop-campus-flea',
    title: 'K.A. Stroud Engineering Mathematics (7th Ed.)',
    description: 'Clean copy, zero torn pages. Handover at Hezekiah Library Stairs.',
    price: 7500,
    category: 'Textbooks',
    zone: 'flea',
    landmark: 'Hezekiah Oluwasanmi Library',
    condition: 'Pre-loved',
    inStock: true,
    emoji: '📘',
    imageUrl: makePresetSvg('#172554', '#2563eb', '📘', 'Engineering Maths'),
    tags: ['textbook', 'stroud', 'mth', 'engineering', 'library', 'flea'],
  },
  {
    id: 'item-casio-fx991',
    shopId: 'shop-campus-flea',
    title: 'Casio fx-991EX ClassWiz Scientific Calculator',
    description: 'Tested and working perfectly. Meet at SUB Front Steps to inspect before PIN.',
    price: 12000,
    category: 'Gadgets',
    zone: 'flea',
    landmark: 'SUB (Students Union Building)',
    condition: 'Pre-loved',
    inStock: true,
    emoji: '🧮',
    imageUrl: makePresetSvg('#1e293b', '#059669', '🧮', 'Casio ClassWiz'),
    tags: ['calculator', 'casio', 'sub', 'flea', 'exam'],
  },
  {
    id: 'item-standing-fan',
    shopId: 'shop-campus-flea',
    title: '16-Inch Rechargeable Standing Fan (Used 1 Semester)',
    description: 'Battery holds 6 hours on medium speed. Pickup at Moremi Hall / SUB.',
    price: 38000,
    category: 'Hostel Essentials',
    zone: 'flea',
    landmark: 'Moremi Hall',
    condition: 'Pre-loved',
    inStock: true,
    emoji: '🌀',
    imageUrl: makePresetSvg('#0d1b3d', '#0284c7', '🌀', 'Rechargeable Fan'),
    tags: ['fan', 'rechargeable', 'hostel', 'moremi', 'flea'],
  },
];

export const INITIAL_RUNNER_JOBS: RunnerJob[] = [
  {
    id: 'job-1',
    orderId: 'ORD-4821',
    pickupFrom: 'New Buka · Block A, Room 3',
    dropoffTo: 'Mozambique Hall Gate',
    fee: 600,
    itemSummary: '2× Hot Amala & Abula Combo',
    status: 'open',
  },
  {
    id: 'job-2',
    orderId: 'ORD-4825',
    pickupFrom: 'New Market · Line 1, Shop 14',
    dropoffTo: 'Faculty of Technology Foyer',
    fee: 500,
    itemSummary: '1× Oraimo 20,000mAh Power Bank',
    status: 'open',
  },
];

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function generatePin(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export function googleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
}

export const RUNNER_COMMISSION_PCT = 15;

export function calculateRunnerDeliveryFee(subtotalNaira: number): number {
  if (subtotalNaira <= 0) return 0;
  return Math.min(1500, Math.max(300, Math.round(subtotalNaira * 0.1)));
}

export function calculateRunnerNetPayout(runnerFee: number): number {
  if (runnerFee <= 0) return 0;
  return Math.round(runnerFee * (1 - RUNNER_COMMISSION_PCT / 100));
}

export function calculateEscrowServiceFee(amountNaira: number): number {
  if (amountNaira <= 0) return 0;
  return Math.min(500, Math.max(50, Math.ceil(amountNaira * 0.02)));
}

export function calculateInstantWithdrawFee(amountNaira: number, isPro?: boolean): number {
  if (amountNaira <= 0 || isPro) return 0;
  return Math.max(50, Math.round(amountNaira * 0.01));
}

export function calculateTransferFee(amountNaira: number): number {
  if (amountNaira <= 0) return 0;
  return amountNaira <= 5000 ? 10 : amountNaira <= 50000 ? 25 : 50;
}

export function calculatePaystackBuyerFee(amountNaira: number): number {
  if (amountNaira <= 0) return 0;
  const checkoutFee = Math.min(
    2000,
    Math.ceil(amountNaira * 0.015) + (amountNaira >= 2500 ? 100 : 0),
  );
  return checkoutFee + calculateTransferFee(amountNaira);
}

function makePresetSvg(bg1: string, bg2: string, emoji: string, label: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="320" height="220" rx="18" fill="url(#g)"/><text x="160" y="108" font-size="68" text-anchor="middle" dominant-baseline="middle">${emoji}</text><text x="160" y="178" font-family="system-ui,sans-serif" font-size="16" font-weight="700" fill="#ffffff" fill-opacity="0.92" text-anchor="middle">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PRESET_MARKET_IMAGES: Array<{ id: string; label: string; url: string }> = [
  {
    id: 'preset-buka',
    label: 'New Buka Canteen',
    url: makePresetSvg('#1e3a5f', '#15803d', '🍲', 'New Buka · Hot Meals'),
  },
  {
    id: 'preset-jollof',
    label: 'Jollof & Grill',
    url: makePresetSvg('#7c2d12', '#d97706', '🍛', 'Campus Rice & Grill'),
  },
  {
    id: 'preset-studio',
    label: 'Photo & Print Studio',
    url: makePresetSvg('#1e293b', '#0284c7', '📸', 'Studio & Express Print'),
  },
  {
    id: 'preset-carwash',
    label: 'Car Wash & Auto',
    url: makePresetSvg('#0f172a', '#0d9488', '🚗', 'Car Wash & Detailing'),
  },
  {
    id: 'preset-gadgets',
    label: 'Gadgets & Power',
    url: makePresetSvg('#1e1b4b', '#059669', '🔋', 'Tech & Power Banks'),
  },
  {
    id: 'preset-provisions',
    label: 'Hostel Provisions',
    url: makePresetSvg('#064e3b', '#ca8a04', '🛒', 'Provisions & Snacks'),
  },
  {
    id: 'preset-books',
    label: 'Textbooks & Study',
    url: makePresetSvg('#172554', '#2563eb', '📘', 'Textbooks & Study Gear'),
  },
  {
    id: 'preset-shop',
    label: 'Campus Shop Front',
    url: makePresetSvg('#0d1b3d', '#16a34a', '🏪', 'Verified Campus Shop'),
  },
];
