export type MarketZoneId = 'new-buka' | 'new-market' | 'outposts' | 'flea';

export type LandmarkCategory = 'markets' | 'faculties' | 'admin' | 'hostels' | 'community';

export interface CampusLandmark {
  id: string;
  name: string;
  category: LandmarkCategory;
  zone: MarketZoneId;
  /** Schematic map position (0..100%) */
  x: number;
  y: number;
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
  x: number;
  y: number;
}

export interface MarketShop {
  id: string;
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
}

export interface MarketItem {
  id: string;
  shopId: string;
  title: string;
  description: string;
  price: number;
  category: string;
  zone: MarketZoneId;
  landmark: string;
  condition?: 'New' | 'Pre-loved' | 'Service' | 'Fresh';
  inStock: boolean;
  emoji: string;
  tags: string[];
}

export interface CartLine {
  itemId: string;
  quantity: number;
}

export type OrderStatus = 'escrow_held' | 'ready_for_pickup' | 'runner_assigned' | 'completed';

export interface EscrowOrder {
  id: string;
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
  pin: string;
  status: OrderStatus;
}

export interface RunnerJob {
  id: string;
  orderId: string;
  pickupFrom: string;
  dropoffTo: string;
  fee: number;
  itemSummary: string;
  status: 'open' | 'claimed' | 'delivered';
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
  { id: 'new-buka', name: 'New Buka', category: 'markets', zone: 'new-buka', x: 32, y: 66 },
  { id: 'new-market', name: 'New Market', category: 'markets', zone: 'new-market', x: 46, y: 62 },
  { id: 'sub', name: 'SUB (Students Union Building)', category: 'markets', zone: 'outposts', x: 50, y: 48 },
  { id: 'fajuyi', name: 'Fajuyi Hall', category: 'hostels', zone: 'outposts', x: 24, y: 58 },
  { id: 'moremi', name: 'Moremi Hall', category: 'hostels', zone: 'outposts', x: 64, y: 55 },
  { id: 'mozambique', name: 'Mozambique Hall', category: 'hostels', zone: 'outposts', x: 70, y: 62 },
  { id: 'angola', name: 'Angola Hall', category: 'hostels', zone: 'outposts', x: 67, y: 70 },
  { id: 'etf', name: 'ETF Hall', category: 'hostels', zone: 'outposts', x: 38, y: 78 },
  { id: 'awo', name: 'Awo Hall (Awolowo Hall)', category: 'hostels', zone: 'outposts', x: 20, y: 70 },
  { id: 'alumni', name: 'Alumni Hall', category: 'hostels', zone: 'outposts', x: 76, y: 52 },
  { id: 'booc', name: 'BOOC', category: 'faculties', zone: 'outposts', x: 48, y: 34 },
  { id: 'white-house', name: 'White House (Faculty of Science)', category: 'faculties', zone: 'outposts', x: 54, y: 28 },
  { id: 'health-sciences', name: 'College of Health Sciences', category: 'faculties', zone: 'outposts', x: 66, y: 24 },
  { id: 'tech', name: 'Faculty of Technology', category: 'faculties', zone: 'outposts', x: 42, y: 24 },
  { id: 'admin', name: 'Admin Building (Secretariat)', category: 'admin', zone: 'outposts', x: 34, y: 36 },
  { id: 'law', name: 'Faculty of Law', category: 'faculties', zone: 'outposts', x: 28, y: 44 },
  { id: 'edm', name: 'Environmental Design & Management', category: 'faculties', zone: 'outposts', x: 38, y: 18 },
  { id: 'sports', name: 'Sports Complex', category: 'community', zone: 'outposts', x: 18, y: 38 },
  { id: 'senate', name: 'Senate Building', category: 'admin', zone: 'outposts', x: 36, y: 30 },
  { id: 'oduduwa', name: 'Oduduwa Hall', category: 'community', zone: 'outposts', x: 46, y: 40 },
  { id: 'intecu', name: 'ICT Centre (INTECU)', category: 'admin', zone: 'outposts', x: 58, y: 38 },
  { id: 'aud-1', name: 'Auditorium 1 (AUD 1)', category: 'faculties', zone: 'outposts', x: 50, y: 22 },
  { id: 'hezekiah', name: 'Hezekiah Oluwasanmi Library', category: 'faculties', zone: 'flea', x: 40, y: 39 },
  { id: 'spider', name: 'Spider Building (Social Sciences)', category: 'faculties', zone: 'outposts', x: 32, y: 26 },
  { id: 'amphitheatre', name: 'Amphitheatre', category: 'community', zone: 'outposts', x: 45, y: 44 },
  { id: 'ajose', name: 'Ajose Lecture Theatre', category: 'faculties', zone: 'outposts', x: 58, y: 31 },
  { id: 'oau-gate', name: 'OAU Main Gate', category: 'community', zone: 'outposts', x: 14, y: 84 },
  { id: 'religious-ground', name: 'Religious Ground', category: 'community', zone: 'outposts', x: 78, y: 78 },
  { id: 'pg-hall', name: 'Postgraduate Hall (PG Hall)', category: 'hostels', zone: 'outposts', x: 82, y: 42 },
  { id: 'akintola', name: 'Akintola Hall', category: 'hostels', zone: 'outposts', x: 61, y: 63 },
];

export const SAFE_ZONES: SafeZone[] = [
  {
    id: 'sub-steps',
    name: 'SUB Front Steps',
    description: 'Busy 8AM–9PM, security post nearby. Best for electronics.',
    hours: '8:00 AM – 9:00 PM',
    bestFor: 'Electronics & gadgets',
    x: 50,
    y: 48,
  },
  {
    id: 'library-stairs',
    name: 'Hezekiah Oluwasanmi Library Stairs',
    description: 'Well lit, CCTV. Great for textbooks & small items.',
    hours: '7:00 AM – 10:00 PM',
    bestFor: 'Textbooks & small items',
    x: 40,
    y: 39,
  },
  {
    id: 'buka-block-a',
    name: 'New Buka Block A Entrance',
    description: 'Busy all day with vendors around. Good for food pickups.',
    hours: '7:30 AM – 9:30 PM',
    bestFor: 'Food & canteen pickups',
    x: 32,
    y: 66,
  },
  {
    id: 'new-market-line-1',
    name: 'New Market Line 1 Entrance',
    description: 'Market security on duty during opening hours.',
    hours: '8:00 AM – 7:00 PM',
    bestFor: 'Provisions, fashion & tech',
    x: 46,
    y: 62,
  },
  {
    id: 'faculty-quads',
    name: 'Faculty Quadrangles',
    description: 'Meet between lectures; avoid after 6PM.',
    hours: '8:00 AM – 6:00 PM',
    bestFor: 'Daytime peer handovers',
    x: 54,
    y: 28,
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
