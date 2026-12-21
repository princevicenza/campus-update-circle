export type CampusChoice = 'OAU · Ile-Ife' | 'UI · Ibadan' | 'UNILAG · Akoka';

export type SpotCategory = 'All' | 'Buka' | 'SUB' | 'Town' | 'Night Chow';

export interface CampusSpot {
  id: string;
  name: string;
  category: Exclude<SpotCategory, 'All'>;
  hours: string;
  priceRange: string;
  description: string;
  location: string;
  mapsQuery: string;
}

export interface TdbHub {
  id: string;
  name: string;
  zone: string;
  lighting: number; // out of 5
  crowd: number; // out of 5 (5 = quiet/spacious)
  sockets: number; // out of 5
  baseRatings: number;
  baseStars: number;
  note: string;
}

export type EventCategory = 'All' | 'Hall Week' | 'Governance' | 'Arts' | 'Sports';

export interface CampusLifeEvent {
  id: string;
  title: string;
  category: Exclude<EventCategory, 'All'>;
  week: number;
  dayOfMonth: number;
  dateLabel: string;
  time: string;
  venue: string;
  description: string;
  mapsQuery: string;
}

export interface SemesterWeekInfo {
  week: number;
  phase: string;
  summary: string;
}

export interface CampusLandmark {
  id: string;
  name: string;
  shortName: string;
  x: number; // 0-100 grid %
  y: number; // 0-100 grid %
  kind: 'gate' | 'academic' | 'food' | 'hall' | 'hub' | 'sports';
  description: string;
  actionLabel?: string;
  itemReward?: string;
  coinCost?: number;
  energyDelta?: number;
  cloutDelta?: number;
}

export interface SimulatorAction {
  id: string;
  title: string;
  subtitle: string;
  cgpaDelta: number;
  energyDelta: number;
  coinsDelta: number;
  cloutDelta: number;
  logText: string;
  tone: 'emerald' | 'gold' | 'sky' | 'rose';
}

export interface FlashQuizQuestion {
  id: string;
  course: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export type GovernanceGroup =
  | 'All'
  | 'Council & Principal Officers'
  | 'University Admin'
  | 'Staff Unions'
  | 'Security & Works'
  | 'SUG & SRC'
  | 'Press & Judiciary'
  | 'Halls'
  | 'Faculties'
  | 'Associations';

export type CareerTrack =
  | 'All'
  | 'Student Unionist'
  | 'Hall Leader'
  | 'Academic & Administration'
  | 'Staff Unionist'
  | 'Security & Services';

export interface GovernanceDesk {
  id: string;
  title: string;
  group: Exclude<GovernanceGroup, 'All'>;
  track: Exclude<CareerTrack, 'All'>;
  cloutRequired: number;
  stipendCoins: number;
  mandate: string;
}

export interface SugCandidate {
  id: string;
  name: string;
  hall: string;
  faculty: string;
  slogan: string;
  manifesto: string;
}

export const GREAT_IFE_ANTHEM =
  'Great Ife! Great Ife! Africa’s most beautiful campus... For learning and culture, sports and struggle! Aluta continua, Victoria ascerta!';

export const SEMESTER_WEEKS: SemesterWeekInfo[] = [
  { week: 1, phase: 'REGISTRATION & ELECTIONS', summary: 'Course registration opens & hall clearances begin' },
  { week: 2, phase: 'LECTURES IN FULL SWING', summary: 'First continuous assessment hints drop in Oduduwa Hall' },
  { week: 3, phase: 'HALL WEEKS & RALLIES', summary: 'Awo Hall Week: Jollof Wars & SUG welfare motions' },
  { week: 4, phase: 'QUIZ & LAB SEASON', summary: 'ETF & White House packed for early TDB sessions' },
  { week: 5, phase: 'DEAN’S CUP KICKOFF', summary: 'Inter-hall football & table tennis qualifiers begin' },
  { week: 6, phase: 'MID-SEMESTER TESTS', summary: 'Hezekiah Oluwasanmi Library seats fill up by 7 AM' },
  { week: 7, phase: 'CULTURE & ARTS WEEK', summary: 'Amphitheatre Night of Poetry & Dramatics Society' },
  { week: 8, phase: 'SUG CAMPAIGN SEASON', summary: 'Manifesto night at SUB & campus press debates' },
  { week: 9, phase: 'SUG ELECTIONS & CONGRESS', summary: 'Ballots cast across halls & faculties' },
  { week: 10, phase: 'PROJECT & LAB DEADLINES', summary: 'Final practicals & group seminar presentations' },
  { week: 11, phase: 'REVISION & TDB MARATHON', summary: '24-hour TDB across ETF, Library & Annex' },
  { week: 12, phase: 'EXAMS & DEAN’S HONOUR ROLL', summary: 'Final papers wrapped & semester results tallied' },
];

export const CAMPUS_SPOTS: CampusSpot[] = [
  {
    id: 'old-buka-mama-put',
    name: 'Mama Put, Old Buka',
    category: 'Buka',
    hours: '7:30 AM – 8:00 PM',
    priceRange: '₦800 – ₦2,200',
    description: 'Classic smoky jollof, amala with gbegiri & ewedu, and fast queue turnaround between lectures.',
    location: 'Old Buka, beside Moremi Hall',
    mapsQuery: 'Old Buka Obafemi Awolowo University Ile-Ife',
  },
  {
    id: 'new-buka-swallow',
    name: 'New Buka Swallow Row',
    category: 'Buka',
    hours: '8:00 AM – 9:30 PM',
    priceRange: '₦1,000 – ₦3,000',
    description: 'Hot pounded yam, eba, fried plantain, and fresh peppersoup bowls for long post-lab recovery.',
    location: 'New Buka Complex, OAU',
    mapsQuery: 'New Buka Obafemi Awolowo University Ile-Ife',
  },
  {
    id: 'sub-shawarma',
    name: 'SUB Shawarma & Grill',
    category: 'SUB',
    hours: '10:00 AM – 10:30 PM',
    priceRange: '₦1,500 – ₦4,000',
    description: 'Double-sausage shawarma, meat pies, chilled zobo, and quick recharge right at the Student Union Building.',
    location: 'SUB Car Park, OAU',
    mapsQuery: 'Student Union Building OAU Ile-Ife',
  },
  {
    id: 'mayfair-lounge',
    name: 'Mayfair Lounge',
    category: 'Town',
    hours: '11:00 AM – 11:00 PM',
    priceRange: '₦2,000 – ₦4,500',
    description: 'Off-campus favourite at Mayfair for grilled fish, rice platters, and weekend hangout tables.',
    location: 'Mayfair Junction, Ile-Ife',
    mapsQuery: 'Mayfair Ile-Ife',
  },
  {
    id: 'moremi-suya',
    name: 'Moremi Junction Suya',
    category: 'Night Chow',
    hours: '6:30 PM – 12:30 AM',
    priceRange: '₦700 – ₦2,500',
    description: 'Peppered beef suya, masa, and chilled soft drinks for late-evening walks back to the halls.',
    location: 'Moremi Hall Junction, OAU',
    mapsQuery: 'Moremi Hall OAU Ile-Ife',
  },
  {
    id: 'awo-indomie',
    name: 'Awo Night Indomie Spot',
    category: 'Night Chow',
    hours: '8:00 PM – 2:00 AM',
    priceRange: '₦600 – ₦1,800',
    description: 'Lifesaver for TDB warriors: spicy fried noodles with egg, sardine, and hot tea.',
    location: 'Awolowo Hall Quadrangle, OAU',
    mapsQuery: 'Awolowo Hall OAU Ile-Ife',
  },
];

export const TDB_HUBS: TdbHub[] = [
  {
    id: 'hezekiah-library',
    name: 'Hezekiah Oluwasanmi Library',
    zone: 'Central Academic Core',
    lighting: 5,
    crowd: 3,
    sockets: 4,
    baseRatings: 142,
    baseStars: 4.6,
    note: 'Quiet reading wings with reliable inverter backup and strong daytime AC.',
  },
  {
    id: 'etf-lt1',
    name: 'Lecture Theatre 1 (ETF)',
    zone: 'Spider / Academic Walkway',
    lighting: 4,
    crowd: 2,
    sockets: 5,
    baseRatings: 98,
    baseStars: 4.3,
    note: 'Classic OAU TDB ground with wall sockets along both aisles—arrive before 9 PM.',
  },
  {
    id: 'amphitheatre-room',
    name: 'Amphitheatre Reading Room',
    zone: 'Oduduwa Hall Complex',
    lighting: 4,
    crowd: 4,
    sockets: 3,
    baseRatings: 64,
    baseStars: 4.4,
    note: 'Breezy open-air spillover nearby when you need fresh air between past questions.',
  },
  {
    id: 'fajuyi-common',
    name: 'Fajuyi Hall Common Room',
    zone: 'Fajuyi Hall',
    lighting: 4,
    crowd: 3,
    sockets: 4,
    baseRatings: 51,
    baseStars: 4.1,
    note: 'Close to hall snacks and midnight tea sellers; lively during exam weeks.',
  },
  {
    id: 'tech-annex',
    name: 'Technology Faculty Annex',
    zone: 'Engineering & White House',
    lighting: 5,
    crowd: 4,
    sockets: 5,
    baseRatings: 87,
    baseStars: 4.7,
    note: 'Top pick for engineering & coding TDBs with abundant power strips.',
  },
];

export const CAMPUS_LIFE_EVENTS: CampusLifeEvent[] = [
  {
    id: 'awo-jollof-wars',
    title: 'Awo Hall Week: Jollof Wars',
    category: 'Hall Week',
    week: 1,
    dayOfMonth: 7,
    dateLabel: 'Nov 7, 2026',
    time: '3:00 PM',
    venue: 'Awolowo Hall Quadrangle',
    description: 'Inter-block cook-off, live DJ set, and blind tasting judged by Great Ife foodies.',
    mapsQuery: 'Awolowo Hall OAU Ile-Ife',
  },
  {
    id: 'sug-welfare-motion',
    title: 'SUG Congress: Welfare Motion',
    category: 'Governance',
    week: 1,
    dayOfMonth: 11,
    dateLabel: 'Nov 11, 2026',
    time: '12:00 PM',
    venue: 'SUB Freedom Square',
    description: 'Open student congress on campus shuttle fares, hostel water supply, and reading-room power.',
    mapsQuery: 'Student Union Building OAU Ile-Ife',
  },
  {
    id: 'amphitheatre-poetry',
    title: 'Amphitheatre Night of Poetry',
    category: 'Arts',
    week: 2,
    dayOfMonth: 14,
    dateLabel: 'Nov 14, 2026',
    time: '7:00 PM',
    venue: 'Oduduwa Hall Amphitheatre',
    description: 'Spoken word, acoustic guitar, and campus dramatists under the night sky.',
    mapsQuery: 'Oduduwa Hall OAU Ile-Ife',
  },
  {
    id: 'deans-cup-opener',
    title: 'Dean’s Cup: Fajuyi vs Awo Derby',
    category: 'Sports',
    week: 5,
    dayOfMonth: 21,
    dateLabel: 'Nov 21, 2026',
    time: '4:00 PM',
    venue: 'OAU Sports Complex Main Bowl',
    description: 'High-stakes inter-hall football clash with full hall drums and brass.',
    mapsQuery: 'OAU Sports Complex Ile-Ife',
  },
  {
    id: 'moremi-cultural-night',
    title: 'Moremi Hall Cultural Gala',
    category: 'Hall Week',
    week: 7,
    dayOfMonth: 27,
    dateLabel: 'Nov 27, 2026',
    time: '6:00 PM',
    venue: 'Moremi Hall Forecourt',
    description: 'Traditional attire showcase, cultural dance, and awards night.',
    mapsQuery: 'Moremi Hall OAU Ile-Ife',
  },
];

export const CAMPUS_LANDMARKS: CampusLandmark[] = [
  {
    id: 'main-gate',
    name: 'OAU Main Gate',
    shortName: 'Main Gate',
    x: 12,
    y: 84,
    kind: 'gate',
    description: 'Iconic entrance into Great Ife. Korope shuttles and town buses depart here.',
    actionLabel: 'Check shuttle fare',
    cloutDelta: 2,
  },
  {
    id: 'senate-building',
    name: 'Senate Building',
    shortName: 'Senate',
    x: 42,
    y: 38,
    kind: 'academic',
    description: 'University administrative hub overlooking the central academic lawns.',
    actionLabel: 'Pick up transcript form',
    cloutDelta: 3,
  },
  {
    id: 'oduduwa-hall',
    name: 'Oduduwa Hall',
    shortName: 'Oduduwa',
    x: 54,
    y: 44,
    kind: 'hub',
    description: 'Historic auditorium and open-air amphitheatre for convocations, concerts, and rallies.',
    actionLabel: 'Attend open mic',
    cloutDelta: 5,
    energyDelta: -5,
  },
  {
    id: 'library',
    name: 'Hezekiah Oluwasanmi Library',
    shortName: 'Library',
    x: 48,
    y: 28,
    kind: 'academic',
    description: 'Four-floor academic powerhouse for deep focus and past-question prep.',
    actionLabel: 'Revise 1 chapter',
    cloutDelta: 2,
    energyDelta: -8,
  },
  {
    id: 'sub',
    name: 'Student Union Building (SUB)',
    shortName: 'SUB',
    x: 34,
    y: 52,
    kind: 'hub',
    description: 'Heart of student unionism, Freedom Square, snacks, and printing kiosks.',
    actionLabel: 'Buy SUB Meat Pie (₦400)',
    itemReward: 'SUB Meat Pie',
    coinCost: 400,
    energyDelta: 15,
  },
  {
    id: 'new-buka',
    name: 'New Buka Complex',
    shortName: 'New Buka',
    x: 24,
    y: 46,
    kind: 'food',
    description: 'Bustling campus food hub for hot swallow, rice, and chilled drinks.',
    actionLabel: 'Buy Jollof & Plantain (₦900)',
    itemReward: 'Buka Jollof Pack',
    coinCost: 900,
    energyDelta: 25,
  },
  {
    id: 'awo-hall',
    name: 'Awolowo Hall',
    shortName: 'Awo Hall',
    x: 18,
    y: 28,
    kind: 'hall',
    description: 'Famed male hall of residence known for solidarity songs and late-night indomie.',
    actionLabel: 'Join hall gyration',
    cloutDelta: 6,
    energyDelta: -6,
  },
  {
    id: 'fajuyi-hall',
    name: 'Fajuyi Hall',
    shortName: 'Fajuyi',
    x: 28,
    y: 22,
    kind: 'hall',
    description: 'Historic hall with vibrant sports teams and active common room debates.',
    actionLabel: 'Challenge table tennis',
    cloutDelta: 5,
    energyDelta: -5,
  },
  {
    id: 'moremi-hall',
    name: 'Moremi Hall',
    shortName: 'Moremi',
    x: 38,
    y: 66,
    kind: 'hall',
    description: 'Lively female hall close to Old Buka and campus shuttles.',
    actionLabel: 'Buy Moremi Suya (₦700)',
    itemReward: 'Moremi Suya Wrap',
    coinCost: 700,
    energyDelta: 18,
  },
  {
    id: 'mozambique-hall',
    name: 'Mozambique Hall',
    shortName: 'Mozambique',
    x: 64,
    y: 68,
    kind: 'hall',
    description: 'Leafy female hall known for calm courtyards and tight-knit blocks.',
    actionLabel: 'Catch up with friends',
    energyDelta: 8,
    cloutDelta: 3,
  },
  {
    id: 'sports-complex',
    name: 'OAU Sports Complex',
    shortName: 'Sports Complex',
    x: 78,
    y: 34,
    kind: 'sports',
    description: 'Main bowl, indoor hall, and courts for Dean’s Cup and NUGA training.',
    actionLabel: 'Run 400m track',
    cloutDelta: 4,
    energyDelta: -10,
  },
  {
    id: 'lecture-theatres',
    name: 'Lecture Theatres (ETF / White House)',
    shortName: 'ETF / LT',
    x: 66,
    y: 48,
    kind: 'academic',
    description: 'Where morning 8 AM lectures and midnight TDBs collide.',
    actionLabel: 'Grab front-row seat',
    cloutDelta: 3,
    energyDelta: -7,
  },
];

export const SIMULATOR_ACTIONS: SimulatorAction[] = [
  {
    id: 'study-session',
    title: 'Study session',
    subtitle: '2 hours in Library quiet wing',
    cgpaDelta: 0.08,
    energyDelta: -12,
    coinsDelta: 0,
    cloutDelta: 2,
    logText: 'Completed a focused 2-hour study session at Hezekiah Library.',
    tone: 'emerald',
  },
  {
    id: 'attend-lecture',
    title: 'Attend 8 AM lecture',
    subtitle: 'Sign attendance & take notes',
    cgpaDelta: 0.05,
    energyDelta: -8,
    coinsDelta: 0,
    cloutDelta: 3,
    logText: 'Made the 8 AM lecture at ETF on time and signed the attendance sheet.',
    tone: 'sky',
  },
  {
    id: 'skip-class',
    title: 'Skip class & rest',
    subtitle: 'Extra sleep in the hostel',
    cgpaDelta: -0.06,
    energyDelta: 22,
    coinsDelta: 0,
    cloutDelta: -2,
    logText: 'Slept through the morning lecture to recover Energy.',
    tone: 'rose',
  },
  {
    id: 'tdb-night',
    title: 'TDB night',
    subtitle: 'Past questions till 5:30 AM',
    cgpaDelta: 0.14,
    energyDelta: -25,
    coinsDelta: -300,
    cloutDelta: 4,
    logText: 'Survived a full TDB marathon at ETF with past questions.',
    tone: 'emerald',
  },
  {
    id: 'eat-buka',
    title: 'Eat at Buka',
    subtitle: 'Hot swallow + meat + water',
    cgpaDelta: 0,
    energyDelta: 28,
    coinsDelta: -800,
    cloutDelta: 2,
    logText: 'Recharged with a proper plate at New Buka.',
    tone: 'gold',
  },
  {
    id: 'join-rally',
    title: 'Join SUB rally',
    subtitle: 'Solidarity at Freedom Square',
    cgpaDelta: -0.02,
    energyDelta: -10,
    coinsDelta: 0,
    cloutDelta: 18,
    logText: 'Spoke up at SUB Freedom Square and gained serious campus Clout.',
    tone: 'gold',
  },
  {
    id: 'campaign-posters',
    title: 'Campaign & side hustle',
    subtitle: 'Design flyers & run errands',
    cgpaDelta: 0,
    energyDelta: -14,
    coinsDelta: 1200,
    cloutDelta: 10,
    logText: 'Delivered campus design flyers and earned ₦PC 1,200.',
    tone: 'sky',
  },
  {
    id: 'daily-reset',
    title: 'Hostel recharge',
    subtitle: 'Quick shower, gist & reset',
    cgpaDelta: 0,
    energyDelta: 18,
    coinsDelta: -200,
    cloutDelta: 3,
    logText: 'Took a breather in the hall quadrangle and caught up on campus gist.',
    tone: 'emerald',
  },
];

export const FLASH_QUIZZES: FlashQuizQuestion[] = [
  {
    id: 'q1',
    course: 'OAU 101 · Campus Lore',
    question: 'Which iconic OAU building features both a main auditorium and an open-air amphitheatre?',
    options: ['Senate Building', 'Oduduwa Hall', 'Hezekiah Library', 'SUB Freedom Square'],
    answerIndex: 1,
    explanation: 'Oduduwa Hall houses the main auditorium and the famous Amphitheatre.',
  },
  {
    id: 'q2',
    course: 'CSC 201 · Algorithms',
    question: 'What is the worst-case time complexity of binary search on a sorted array of n items?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answerIndex: 1,
    explanation: 'Binary search halves the search interval on each comparison: O(log n).',
  },
  {
    id: 'q3',
    course: 'GNS 101 · Great Ife Motto',
    question: 'What is the official motto of Obafemi Awolowo University?',
    options: [
      'For Learning and Culture',
      'Knowledge and Character',
      'Truth and Service',
      'Light and Liberty',
    ],
    answerIndex: 0,
    explanation: 'OAU’s motto is "For Learning and Culture".',
  },
  {
    id: 'q4',
    course: 'MTH 101 · Calculus',
    question: 'What is the derivative of f(x) = 3x² + 5x with respect to x?',
    options: ['3x + 5', '6x + 5', '6x² + 5', 'x³ + 5'],
    answerIndex: 1,
    explanation: 'Applying the power rule gives d/dx(3x² + 5x) = 6x + 5.',
  },
];

export const GOVERNANCE_DESKS: GovernanceDesk[] = [
  {
    id: 'undergraduate',
    title: 'Undergraduate',
    group: 'Faculties',
    track: 'Student Unionist',
    cloutRequired: 0,
    stipendCoins: 100,
    mandate: 'Attend lectures, survive TDBs, and build your footing on campus.',
  },
  {
    id: 'course-rep',
    title: 'Course Representative',
    group: 'Faculties',
    track: 'Academic & Administration',
    cloutRequired: 100,
    stipendCoins: 300,
    mandate: 'Coordinate lecture venues, collate attendance, and relay announcements.',
  },
  {
    id: 'hall-sports-sec',
    title: 'Hall Sports Secretary',
    group: 'Halls',
    track: 'Hall Leader',
    cloutRequired: 180,
    stipendCoins: 400,
    mandate: 'Lead hall training sessions and field teams for Dean’s Cup.',
  },
  {
    id: 'hall-chair',
    title: 'Hall Executive Chairperson',
    group: 'Halls',
    track: 'Hall Leader',
    cloutRequired: 300,
    stipendCoins: 600,
    mandate: 'Oversee hall welfare, water/light logistics, and Hall Week events.',
  },
  {
    id: 'acj-editor',
    title: 'Campus Press Editor (ACJ)',
    group: 'Press & Judiciary',
    track: 'Student Unionist',
    cloutRequired: 400,
    stipendCoins: 700,
    mandate: 'Investigate campus issues, host manifesto debates, and publish gazettes.',
  },
  {
    id: 'src-speaker',
    title: 'Speaker, Students’ Representative Council',
    group: 'SUG & SRC',
    track: 'Student Unionist',
    cloutRequired: 550,
    stipendCoins: 900,
    mandate: 'Preside over SRC sittings, budgets, and union oversight.',
  },
  {
    id: 'sug-president',
    title: 'SUG President',
    group: 'SUG & SRC',
    track: 'Student Unionist',
    cloutRequired: 750,
    stipendCoins: 1500,
    mandate: 'Represent Great Ife students at Congress and university welfare meetings.',
  },
  {
    id: 'asuu-chair',
    title: 'ASUU OAU Chairperson',
    group: 'Staff Unions',
    track: 'Staff Unionist',
    cloutRequired: 800,
    stipendCoins: 1800,
    mandate: 'Champion academic staff welfare and university research funding.',
  },
  {
    id: 'cso',
    title: 'Chief Security Officer',
    group: 'Security & Works',
    track: 'Security & Services',
    cloutRequired: 850,
    stipendCoins: 1600,
    mandate: 'Coordinate campus patrols, gate access, and emergency response.',
  },
  {
    id: 'vice-chancellor',
    title: 'Vice-Chancellor',
    group: 'University Admin',
    track: 'Academic & Administration',
    cloutRequired: 950,
    stipendCoins: 2500,
    mandate: 'Steer Senate policy, academic calendars, and campus infrastructure.',
  },
  {
    id: 'pro-chancellor',
    title: 'Pro-Chancellor',
    group: 'Council & Principal Officers',
    track: 'Academic & Administration',
    cloutRequired: 1000,
    stipendCoins: 3000,
    mandate: 'Chair the Governing Council and strategic university oversight.',
  },
  {
    id: 'chancellor',
    title: 'Chancellor',
    group: 'Council & Principal Officers',
    track: 'Academic & Administration',
    cloutRequired: 1100,
    stipendCoins: 4000,
    mandate: 'Ceremonial head of Great Ife presiding over convocation at Oduduwa Hall.',
  },
];

export const SUG_CANDIDATES: SugCandidate[] = [
  {
    id: 'adeola-awo',
    name: 'Adeola "Spark" Ogunleye',
    hall: 'Awolowo Hall',
    faculty: 'Technology',
    slogan: '24/7 TDB Power & Fair Shuttle Fares',
    manifesto: 'Solar backup for ETF & White House + regulated campus shuttle pricing.',
  },
  {
    id: 'chidinma-moremi',
    name: 'Chidinma Nwosu',
    hall: 'Moremi Hall',
    faculty: 'Law',
    slogan: 'Welfare First, Transparent Union',
    manifesto: 'Monthly published SUG ledger, hostel water pumps, and legal aid clinic.',
  },
  {
    id: 'tunde-fajuyi',
    name: 'Tunde "Aluta" Balogun',
    hall: 'Fajuyi Hall',
    faculty: 'Social Sciences',
    slogan: 'Stronger Voice at Senate',
    manifesto: 'Student representation on exam timetable committees and sports grants.',
  },
];

export const HONOR_HALLS = [
  { hall: 'Awolowo Hall', avgCgpa: 3.74, points: 1420 },
  { hall: 'Moremi Hall', avgCgpa: 3.81, points: 1490 },
  { hall: 'Fajuyi Hall', avgCgpa: 3.69, points: 1365 },
  { hall: 'Mozambique Hall', avgCgpa: 3.78, points: 1445 },
  { hall: 'Angola Hall', avgCgpa: 3.62, points: 1290 },
];

export interface DilemmaChoice {
  label: string;
  cgpaDelta: number;
  energyDelta: number;
  coinsDelta: number;
  cloutDelta: number;
  outcomeText: string;
}

export interface CampusDilemma {
  id: string;
  title: string;
  location: string;
  prompt: string;
  choices: [DilemmaChoice, DilemmaChoice];
}

export const CAMPUS_DILEMMAS: CampusDilemma[] = [
  {
    id: 'surprise-test',
    title: 'Surprise 8 AM Test at ETF',
    location: 'Lecture Theatre 1 (ETF)',
    prompt: 'Your lecturer just announced an unscheduled 15-mark pop quiz, and you barely slept.',
    choices: [
      {
        label: 'Power through with coffee & focus',
        cgpaDelta: 0.1,
        energyDelta: -18,
        coinsDelta: -250,
        cloutDelta: 3,
        outcomeText: 'Pushed through the surprise test at ETF and scored solid marks!',
      },
      {
        label: 'Protect your sleep & borrow notes later',
        cgpaDelta: -0.05,
        energyDelta: 15,
        coinsDelta: 0,
        cloutDelta: 0,
        outcomeText: 'Skipped the pop quiz to recover Energy and copied notes afterwards.',
      },
    ],
  },
  {
    id: 'korope-hike',
    title: 'Korope Fare Hike at Main Gate',
    location: 'OAU Main Gate',
    prompt: 'Rain is drizzling and Main Gate shuttle drivers just doubled the fare to Academic Area.',
    choices: [
      {
        label: 'Pay the express fare (₦PC 350)',
        cgpaDelta: 0.02,
        energyDelta: 0,
        coinsDelta: -350,
        cloutDelta: 2,
        outcomeText: 'Caught the korope dry and made it to class ahead of attendance.',
      },
      {
        label: 'Trek the Spider walkway with coursemates',
        cgpaDelta: 0,
        energyDelta: -14,
        coinsDelta: 0,
        cloutDelta: 8,
        outcomeText: 'Trekked with the squad, saved ₦PC 350, and built camaraderie!',
      },
    ],
  },
  {
    id: 'tdb-power-outage',
    title: 'Power Outage During TDB',
    location: 'White House / Annex',
    prompt: 'Campus grid blinked at 1:30 AM! Everyone is scrambling for sockets at Tech Annex.',
    choices: [
      {
        label: 'Share your power bank with your row',
        cgpaDelta: 0.05,
        energyDelta: -10,
        coinsDelta: 0,
        cloutDelta: 14,
        outcomeText: 'Saved your row’s TDB session with backup power—instant legend!',
      },
      {
        label: 'Head back to hall & revise offline',
        cgpaDelta: 0.03,
        energyDelta: 8,
        coinsDelta: 0,
        cloutDelta: 0,
        outcomeText: 'Packed up early, rested well, and reviewed flashcards in the hall.',
      },
    ],
  },
  {
    id: 'buka-rush',
    title: 'New Buka Jollof Rush',
    location: 'New Buka Complex',
    prompt: 'Fresh party jollof just landed at New Buka, but the queue is 20 people deep.',
    choices: [
      {
        label: 'Wait it out & buy extra plantain',
        cgpaDelta: 0,
        energyDelta: 26,
        coinsDelta: -900,
        cloutDelta: 4,
        outcomeText: 'Secured hot New Buka jollof + dodo. Energy restored!',
      },
      {
        label: 'Grab quick SUB meat pie instead',
        cgpaDelta: 0,
        energyDelta: 12,
        coinsDelta: -400,
        cloutDelta: 1,
        outcomeText: 'Skipped the queue with a quick SUB meat pie and saved ₦PC 500.',
      },
    ],
  },
  {
    id: 'sug-debate',
    title: 'Impromptu Freedom Square Debate',
    location: 'SUB Freedom Square',
    prompt: 'Students gathered at SUB over shuttle tariffs and someone hands you the megaphone.',
    choices: [
      {
        label: 'Deliver a sharp 2-minute welfare speech',
        cgpaDelta: 0,
        energyDelta: -10,
        coinsDelta: 0,
        cloutDelta: 20,
        outcomeText: 'Your Freedom Square speech drew loud cheers (+20 Clout)!',
      },
      {
        label: 'Stay low-key & network with press editors',
        cgpaDelta: 0,
        energyDelta: -4,
        coinsDelta: 200,
        cloutDelta: 9,
        outcomeText: 'Shared sharp points with ACJ editors and picked up a freelance tip.',
      },
    ],
  },
];

export interface CampusHustle {
  id: string;
  title: string;
  description: string;
  minCgpa: number;
  minClout: number;
  energyCost: number;
  coinsReward: number;
  cloutReward: number;
}

export const CAMPUS_HUSTLES: CampusHustle[] = [
  {
    id: 'sub-print-run',
    title: 'SUB Print & Bind Run',
    description: 'Help coursemates print & spiral-bind lab manuals at SUB.',
    minCgpa: 2.0,
    minClout: 0,
    energyCost: 12,
    coinsReward: 650,
    cloutReward: 4,
  },
  {
    id: 'peer-tutorial',
    title: '100-Level Peer Tutorial',
    description: 'Host a 90-minute MTH 101 / CSC 101 crash class at ETF.',
    minCgpa: 3.5,
    minClout: 40,
    energyCost: 16,
    coinsReward: 1300,
    cloutReward: 12,
  },
  {
    id: 'hall-merch',
    title: 'Hall Week Merch Drop',
    description: 'Coordinate custom varsity tees & stickers for your hall.',
    minCgpa: 2.5,
    minClout: 100,
    energyCost: 18,
    coinsReward: 1800,
    cloutReward: 16,
  },
  {
    id: 'tech-repair',
    title: 'Campus Laptop & Wi-Fi Fix',
    description: 'Troubleshoot OS installs & project code for final-year students.',
    minCgpa: 3.2,
    minClout: 75,
    energyCost: 15,
    coinsReward: 1600,
    cloutReward: 10,
  },
];

export interface BackpackItemSpec {
  name: string;
  price: number;
  energyDelta: number;
  cgpaDelta: number;
  cloutDelta: number;
  effectLabel: string;
}

export const BACKPACK_CATALOG: BackpackItemSpec[] = [
  {
    name: 'SUB Meat Pie',
    price: 400,
    energyDelta: 18,
    cgpaDelta: 0,
    cloutDelta: 1,
    effectLabel: '+18% Energy',
  },
  {
    name: 'Buka Jollof Pack',
    price: 900,
    energyDelta: 32,
    cgpaDelta: 0,
    cloutDelta: 3,
    effectLabel: '+32% Energy · +3 Clout',
  },
  {
    name: 'Moremi Suya Wrap',
    price: 700,
    energyDelta: 24,
    cgpaDelta: 0,
    cloutDelta: 4,
    effectLabel: '+24% Energy · +4 Clout',
  },
  {
    name: 'Past Questions Pack',
    price: 500,
    energyDelta: -8,
    cgpaDelta: 0.1,
    cloutDelta: 2,
    effectLabel: '+0.10 CGPA · -8% Energy',
  },
  {
    name: 'Cold Zobo',
    price: 300,
    energyDelta: 14,
    cgpaDelta: 0,
    cloutDelta: 1,
    effectLabel: '+14% Energy',
  },
];

export interface HousingTier {
  id: string;
  name: string;
  zone: string;
  weeklyRent: number;
  unlockCost: number;
  energyBonus: number;
  healthBonus: number;
  perk: string;
}

export const HOUSING_TIERS: HousingTier[] = [
  {
    id: 'hall-8-man',
    name: '8-Man Hall Room',
    zone: 'Awo / Moremi / Fajuyi',
    weeklyRent: 150,
    unlockCost: 0,
    energyBonus: 0,
    healthBonus: 0,
    perk: 'Cheap & lively, but noisy before 8 AM lectures.',
  },
  {
    id: 'hall-4-man',
    name: '4-Man Quiet Block',
    zone: 'Angola / Mozambique',
    weeklyRent: 350,
    unlockCost: 1200,
    energyBonus: 6,
    healthBonus: 4,
    perk: '+6% weekly Energy & +4% Health recovery.',
  },
  {
    id: 'mayfair-selfcon',
    name: 'Mayfair Self-Con',
    zone: 'Mayfair, Ile-Ife',
    weeklyRent: 700,
    unlockCost: 2800,
    energyBonus: 12,
    healthBonus: 8,
    perk: 'Private kitchen & quiet nights (+12% Energy, +8% Health).',
  },
  {
    id: 'damico-lodge',
    name: 'Damico Executive Lodge',
    zone: 'Damico Estate',
    weeklyRent: 1100,
    unlockCost: 5000,
    energyBonus: 18,
    healthBonus: 12,
    perk: '24/7 solar & study desk (+18% Energy, +12% Health).',
  },
];

export interface CampusGearItem {
  id: string;
  name: string;
  price: number;
  perk: string;
  cgpaBonus: number;
  cloutBonus: number;
}

export const CAMPUS_GEAR: CampusGearItem[] = [
  {
    id: 'power-bank',
    name: '30,000mAh Inverter Bank',
    price: 1500,
    perk: 'Survive ETF TDB power outages (+0.03 CGPA/wk)',
    cgpaBonus: 0.03,
    cloutBonus: 1,
  },
  {
    id: 'campus-bicycle',
    name: 'Campus Bicycle',
    price: 2200,
    perk: 'Beat Main Gate korope queues (+4 Clout/wk)',
    cgpaBonus: 0,
    cloutBonus: 4,
  },
  {
    id: 'study-laptop',
    name: 'Refurbished ThinkPad',
    price: 4200,
    perk: 'Code, type lab reports & tutor faster (+0.05 CGPA/wk)',
    cgpaBonus: 0.05,
    cloutBonus: 3,
  },
];

export interface CampusContact {
  id: string;
  name: string;
  role: string;
  location: string;
  perk: string;
  hangoutCost: number;
}

export const CAMPUS_CONTACTS: CampusContact[] = [
  {
    id: 'segun-roomie',
    name: 'Segun (Roommate)',
    role: 'Hall Mate · Mechanical Eng.',
    location: 'Awolowo Hall',
    perk: 'At Level 3+, wakes you up for 8 AMs (+5% Energy)',
    hangoutCost: 200,
  },
  {
    id: 'amaka-tdb',
    name: 'Amaka (TDB Partner)',
    role: 'Scholar · Computer Science',
    location: 'Hezekiah Library',
    perk: 'At Level 3+, saves front-row TDB seats (+0.04 CGPA)',
    hangoutCost: 250,
  },
  {
    id: 'bola-acj',
    name: 'Bola (ACJ Editor)',
    role: 'Campus Press · Law',
    location: 'SUB Freedom Square',
    perk: 'At Level 3+, boosts your SUG & Desk Clout (+6 Clout)',
    hangoutCost: 300,
  },
  {
    id: 'mama-buka',
    name: 'Mama Buka',
    role: 'Chief Chef · Old Buka',
    location: 'Old Buka',
    perk: 'At Level 3+, adds extra meat & plantain (+8% Health)',
    hangoutCost: 350,
  },
];

export interface WalkErrand {
  id: string;
  npcName: string;
  prompt: string;
  targetLandmarkId: string;
  targetLabel: string;
  rewardCoins: number;
  rewardClout: number;
}

export const WALK_ERRANDS: WalkErrand[] = [
  {
    id: 'handout-etf',
    npcName: 'Tunde',
    prompt: '“Abeg help me drop this CSC 201 handout at ETF / LT!”',
    targetLandmarkId: 'lecture-theatres',
    targetLabel: 'ETF / LT',
    rewardCoins: 450,
    rewardClout: 6,
  },
  {
    id: 'flash-sub',
    npcName: 'Seyi',
    prompt: '“Can you deliver this campaign flash drive to SUB?”',
    targetLandmarkId: 'sub',
    targetLabel: 'SUB',
    rewardCoins: 500,
    rewardClout: 8,
  },
  {
    id: 'notes-library',
    npcName: 'Kemi',
    prompt: '“Please drop my past-question folder at Hezekiah Library!”',
    targetLandmarkId: 'library',
    targetLabel: 'Library',
    rewardCoins: 400,
    rewardClout: 5,
  },
  {
    id: 'jersey-sports',
    npcName: 'Chidi',
    prompt: '“Take these Dean’s Cup jerseys over to Sports Complex!”',
    targetLandmarkId: 'sports-complex',
    targetLabel: 'Sports Complex',
    rewardCoins: 550,
    rewardClout: 9,
  },
];

export function getDegreeClass(cgpa: number): string {
  if (cgpa >= 4.5) return 'First Class Honours';
  if (cgpa >= 3.5) return 'Second Class Upper (2:1)';
  if (cgpa >= 2.4) return 'Second Class Lower (2:2)';
  if (cgpa >= 1.5) return 'Third Class';
  return 'Pass';
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
}

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  {
    id: 'first-class',
    title: 'First Class Scholar',
    description: 'Reach 4.50+ CGPA in the semester simulator.',
  },
  {
    id: 'deans-cup-champ',
    title: 'Dean’s Cup Champion',
    description: 'Win a Dean’s Cup Football or Penalty match.',
  },
  {
    id: 'sug-leader',
    title: 'Union Heavyweight',
    description: 'Reach 300+ Clout or claim a Governance Desk.',
  },
  {
    id: 'campus-baller',
    title: 'Campus Baller',
    description: 'Hold ₦PC 2,500+ in wallet or savings.',
  },
  {
    id: 'squad-captain',
    title: 'Squad Captain',
    description: 'Reach Level 3+ friendship with any campus contact.',
  },
  {
    id: 'great-ife-grad',
    title: 'Great Ife Graduate',
    description: 'Complete 400L and attend Convocation at Oduduwa Hall.',
  },
];
