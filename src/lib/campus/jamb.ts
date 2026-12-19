// Browser-safe JAMB UTME subjects, OAU course combinations, 400-point scoring,
// O'Level/UTME aggregate calculator, and built-in starter practice questions.

export type JambQuestion = {
  id: string;
  subject: string;
  topic: string;
  year?: number;
  examDate?: string;
  sourceKind?: 'past' | 'ai';
  q: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  explanation: string;
};

export const JAMB_YEARS = [2024, 2023, 2022, 2021, 2019, 2018] as const;

export type JambSubject = {
  id: string;
  name: string;
  mandatory?: boolean;
  topics: string[];
};

export const JAMB_SUBJECTS: JambSubject[] = [
  {
    id: 'english',
    name: 'Use of English',
    mandatory: true,
    topics: ['Comprehension & Summary', 'Lexis & Structure', 'Antonyms & Synonyms', 'Oral Forms (Vowels & Consonants)', 'Idioms & Figurative Usage', 'Concord & Tenses', 'The Lekki Headmaster (JAMB Novel)'],
  },
  {
    id: 'mathematics',
    name: 'Mathematics',
    topics: ['Number Bases & Modular Arithmetic', 'Indices, Logarithms & Surds', 'Quadratic Equations & Inequalities', 'Sequences & Series', 'Trigonometry', 'Calculus (Differentiation & Integration)', 'Probability & Statistics'],
  },
  {
    id: 'physics',
    name: 'Physics',
    topics: ['Motion, Force & Equilibrium', 'Work, Energy & Power', 'Heat & Thermodynamics', 'Waves, Sound & Optics', 'Electricity & Magnetism', 'Modern & Atomic Physics'],
  },
  {
    id: 'chemistry',
    name: 'Chemistry',
    topics: ['Atomic Structure & Periodicity', 'Chemical Bonding & Stoichiometry', 'Acids, Bases & Salts', 'Electrochemistry & Redox', 'Chemical Equilibrium & Kinetics', 'Organic Chemistry'],
  },
  {
    id: 'biology',
    name: 'Biology',
    topics: ['Cell Structure & Organization', 'Nutrition & Respiration', 'Transport & Excretion', 'Genetics & Heredity', 'Ecology & Ecosystems', 'Evolution & Adaptation'],
  },
  {
    id: 'economics',
    name: 'Economics',
    topics: ['Demand, Supply & Elasticity', 'Theory of Production & Cost', 'Market Structures', 'National Income & Inflation', 'Money, Banking & Fiscal Policy', 'International Trade'],
  },
  {
    id: 'government',
    name: 'Government',
    topics: ['Basic Concepts & Forms of Government', 'Constitutionalism & Federalism', 'Pre-Colonial & Colonial Nigeria', 'Nigerian Constitutional Development', 'Foreign Policy & ECOWAS/AU'],
  },
  {
    id: 'literature',
    name: 'Literature in English',
    topics: ['Literary Appreciation & Devices', 'Prose Analysis', 'Drama & Tragedy', 'Poetry & Meter', 'African & Non-African Texts'],
  },
  {
    id: 'crs',
    name: 'Christian Religious Studies',
    topics: ['Sovereignty of God & Creation', 'Leadership (Joseph, Moses, Joshua)', 'The Synoptic Gospels', 'Early Church & Paul\'s Epistles'],
  },
  {
    id: 'commerce',
    name: 'Commerce',
    topics: ['Occupation & Production', 'Trade & Business Units', 'Banking & Insurance', 'Transport, Communication & Marketing'],
  },
  {
    id: 'accounting',
    name: 'Principles of Accounting',
    topics: ['Double Entry & Trial Balance', 'Bank Reconciliation', 'Final Accounts & Adjustments', 'Partnership & Company Accounts'],
  },
  {
    id: 'geography',
    name: 'Geography',
    topics: ['Map Reading & GIS', 'Rocks, Weathering & Landforms', 'Weather, Climate & Vegetation', 'Population, Settlement & Industry'],
  },
];

export type OauCourseTarget = {
  id: string;
  course: string;
  faculty: string;
  subjects: [string, string, string, string];
  targetUtme: number;
  oLevelNote: string;
};

export const OAU_COURSE_TARGETS: OauCourseTarget[] = [
  // College of Health Sciences
  { id: 'medicine', course: 'Medicine & Surgery', faculty: 'College of Health Sciences', subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'], targetUtme: 290, oLevelNote: '5 credits in one sitting: English, Maths, Biology, Chemistry, Physics.' },
  { id: 'dentistry', course: 'Dentistry', faculty: 'College of Health Sciences', subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'], targetUtme: 270, oLevelNote: '5 credits in one sitting: English, Maths, Biology, Chemistry, Physics.' },
  { id: 'nursing', course: 'Nursing Science', faculty: 'College of Health Sciences', subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'], targetUtme: 265, oLevelNote: '5 credits in one sitting: English, Maths, Biology, Chemistry, Physics.' },
  { id: 'med-rehab', course: 'Medical Rehabilitation', faculty: 'College of Health Sciences', subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'], targetUtme: 245, oLevelNote: '5 credits: English, Maths, Biology, Chemistry, Physics.' },
  { id: 'nutrition', course: 'Human Nutrition and Dietetics', faculty: 'College of Health Sciences', subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'], targetUtme: 230, oLevelNote: '5 credits: English, Maths, Biology, Chemistry, Physics.' },

  // Computing
  { id: 'computer-science', course: 'Computer Science & Engineering', faculty: 'Computing', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 260, oLevelNote: '5 credits: English, Maths, Physics, Chemistry + one other science.' },
  { id: 'software-eng', course: 'Software Engineering', faculty: 'Computing', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 255, oLevelNote: '5 credits: English, Maths, Physics, Chemistry + one other science.' },
  { id: 'cyber-security', course: 'Cyber Security', faculty: 'Computing', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 250, oLevelNote: '5 credits: English, Maths, Physics, Chemistry + one other science.' },
  { id: 'info-systems', course: 'Information Systems', faculty: 'Computing', subjects: ['Use of English', 'Mathematics', 'Physics', 'Economics'], targetUtme: 235, oLevelNote: '5 credits: English, Maths, Physics + two science/commercial subjects.' },

  // Technology
  { id: 'eee', course: 'Electronic & Electrical Engineering', faculty: 'Technology', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 255, oLevelNote: '5 credits: English, Maths, Physics, Chemistry + one other science.' },
  { id: 'mechanical-eng', course: 'Mechanical Engineering', faculty: 'Technology', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 250, oLevelNote: '5 credits: English, Maths, Physics, Chemistry + one other science.' },
  { id: 'civil-eng', course: 'Civil Engineering', faculty: 'Technology', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 245, oLevelNote: '5 credits: English, Maths, Physics, Chemistry + one other science.' },
  { id: 'chemical-eng', course: 'Chemical Engineering', faculty: 'Technology', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 245, oLevelNote: '5 credits: English, Maths, Physics, Chemistry + one other science.' },
  { id: 'aerospace-eng', course: 'Aerospace Engineering', faculty: 'Technology', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 250, oLevelNote: '5 credits: English, Maths, Physics, Chemistry + one other science.' },
  { id: 'food-tech', course: 'Food Science and Technology', faculty: 'Technology', subjects: ['Use of English', 'Mathematics', 'Chemistry', 'Biology'], targetUtme: 220, oLevelNote: '5 credits: English, Maths, Chemistry, Biology, Physics.' },

  // Pharmacy
  { id: 'pharmacy', course: 'Pharmacy', faculty: 'Pharmacy', subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'], targetUtme: 265, oLevelNote: '5 credits: English, Maths, Biology, Chemistry, Physics.' },

  // Law
  { id: 'law', course: 'Law', faculty: 'Law', subjects: ['Use of English', 'Literature in English', 'Government', 'Christian Religious Studies'], targetUtme: 270, oLevelNote: '5 credits including English Language, Literature in English, and Mathematics.' },

  // Administration
  { id: 'accounting', course: 'Accounting', faculty: 'Administration', subjects: ['Use of English', 'Mathematics', 'Economics', 'Principles of Accounting'], targetUtme: 245, oLevelNote: '5 credits: English, Maths, Economics + two other social science/commercial subjects.' },
  { id: 'business-admin', course: 'Business Administration', faculty: 'Administration', subjects: ['Use of English', 'Mathematics', 'Economics', 'Commerce'], targetUtme: 235, oLevelNote: '5 credits: English, Maths, Economics + two commercial/social science subjects.' },
  { id: 'intl-relations', course: 'International Relations', faculty: 'Administration', subjects: ['Use of English', 'Government', 'Economics', 'Literature in English'], targetUtme: 240, oLevelNote: '5 credits: English, Maths, Government + two arts/social science subjects.' },
  { id: 'public-admin', course: 'Public Administration', faculty: 'Administration', subjects: ['Use of English', 'Government', 'Economics', 'Mathematics'], targetUtme: 225, oLevelNote: '5 credits: English, Maths, Government + two social science/arts subjects.' },

  // Social Sciences
  { id: 'economics', course: 'Economics', faculty: 'Social Sciences', subjects: ['Use of English', 'Mathematics', 'Economics', 'Government'], targetUtme: 240, oLevelNote: '5 credits: English, Maths, Economics + two other relevant subjects.' },
  { id: 'mass-comm', course: 'Mass Communication', faculty: 'Social Sciences', subjects: ['Use of English', 'Literature in English', 'Government', 'Economics'], targetUtme: 240, oLevelNote: '5 credits: English, Maths, Literature in English + two arts/social sciences.' },
  { id: 'political-science', course: 'Political Science', faculty: 'Social Sciences', subjects: ['Use of English', 'Government', 'Economics', 'Literature in English'], targetUtme: 230, oLevelNote: '5 credits: English, Maths, Government + two social science/arts subjects.' },
  { id: 'psychology', course: 'Psychology', faculty: 'Social Sciences', subjects: ['Use of English', 'Biology', 'Economics', 'Government'], targetUtme: 225, oLevelNote: '5 credits: English, Maths, Biology + two social science subjects.' },
  { id: 'geography', course: 'Geography', faculty: 'Social Sciences', subjects: ['Use of English', 'Geography', 'Economics', 'Mathematics'], targetUtme: 215, oLevelNote: '5 credits: English, Maths, Geography + two social science/science subjects.' },

  // Science
  { id: 'biochemistry', course: 'Biochemistry', faculty: 'Science', subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'], targetUtme: 235, oLevelNote: '5 credits: English, Maths, Biology, Chemistry, Physics.' },
  { id: 'microbiology', course: 'Microbiology', faculty: 'Science', subjects: ['Use of English', 'Biology', 'Chemistry', 'Physics'], targetUtme: 230, oLevelNote: '5 credits: English, Maths, Biology, Chemistry, Physics.' },
  { id: 'chemistry', course: 'Chemistry', faculty: 'Science', subjects: ['Use of English', 'Chemistry', 'Physics', 'Mathematics'], targetUtme: 215, oLevelNote: '5 credits: English, Maths, Chemistry, Physics + Biology/Agric.' },
  { id: 'mathematics', course: 'Mathematics', faculty: 'Science', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 215, oLevelNote: '5 credits: English, Maths, Physics + two science subjects.' },
  { id: 'physics', course: 'Physics', faculty: 'Science', subjects: ['Use of English', 'Physics', 'Mathematics', 'Chemistry'], targetUtme: 215, oLevelNote: '5 credits: English, Maths, Physics, Chemistry + one science.' },

  // Environmental Design and Management
  { id: 'architecture', course: 'Architecture', faculty: 'Environmental Design and Management', subjects: ['Use of English', 'Mathematics', 'Physics', 'Geography'], targetUtme: 235, oLevelNote: '5 credits: English, Maths, Physics + two of Chemistry, Geography, Fine Art, Technical Drawing.' },
  { id: 'estate-mgmt', course: 'Estate Management', faculty: 'Environmental Design and Management', subjects: ['Use of English', 'Mathematics', 'Economics', 'Geography'], targetUtme: 215, oLevelNote: '5 credits: English, Maths, Economics + two relevant subjects.' },
  { id: 'quantity-surveying', course: 'Quantity Surveying', faculty: 'Environmental Design and Management', subjects: ['Use of English', 'Mathematics', 'Physics', 'Economics'], targetUtme: 215, oLevelNote: '5 credits: English, Maths, Physics + two relevant subjects.' },

  // Arts
  { id: 'english', course: 'English', faculty: 'Arts', subjects: ['Use of English', 'Literature in English', 'Government', 'Christian Religious Studies'], targetUtme: 225, oLevelNote: '5 credits including English Language, Literature in English, and Maths.' },
  { id: 'philosophy', course: 'Philosophy', faculty: 'Arts', subjects: ['Use of English', 'Government', 'Christian Religious Studies', 'Literature in English'], targetUtme: 215, oLevelNote: '5 credits including English and Maths + three arts/social science subjects.' },

  // Agriculture
  { id: 'agric-econ', course: 'Agricultural Economics', faculty: 'Agriculture', subjects: ['Use of English', 'Chemistry', 'Biology', 'Economics'], targetUtme: 210, oLevelNote: '5 credits: English, Maths, Chemistry, Biology/Agric + one relevant subject.' },
  { id: 'animal-science', course: 'Animal Sciences', faculty: 'Agriculture', subjects: ['Use of English', 'Chemistry', 'Biology', 'Physics'], targetUtme: 205, oLevelNote: '5 credits: English, Maths, Chemistry, Biology/Agric + Physics.' },

  // Education
  { id: 'edu-mgmt', course: 'Educational Management', faculty: 'Education', subjects: ['Use of English', 'Economics', 'Government', 'Mathematics'], targetUtme: 205, oLevelNote: '5 credits including English, Maths, and three relevant subjects.' },
  { id: 'sci-tech-edu', course: 'Science and Technology Education', faculty: 'Education', subjects: ['Use of English', 'Mathematics', 'Physics', 'Chemistry'], targetUtme: 205, oLevelNote: '5 credits: English, Maths, and relevant science subjects.' },
];

export const JAMB_NOVEL = {
  title: 'The Lekki Headmaster',
  author: 'Kabir Alabi Garba',
  protagonist: 'Mr. Adebepo Adewale ("Bepo"), Principal of Stardom Schools',
  summary:
    'The compulsory Use of English novel follows Mr. Bepo, a dedicated Nigerian educator torn between his passion for shaping students at Stardom Schools and intense family pressure to emigrate abroad (the "Japa" syndrome).',
  themes: [
    'Integrity & dedication in school leadership',
    'The "Japa" syndrome and brain drain in Nigeria',
    'Patriotism vs. family expectations',
    'Mentorship and student transformation',
  ],
} as const;

export type SubjectScore = {
  subject: string;
  correct: number;
  total: number;
  score: number; // out of 100
};

export type JambMockResult = {
  totalScore: number; // out of 400
  maxScore: number;
  percent: number;
  bySubject: SubjectScore[];
  missedIndexes: number[];
};

export function scoreJambMock(questions: JambQuestion[], picks: (number | null)[]): JambMockResult {
  const buckets = new Map<string, { correct: number; total: number }>();
  const missedIndexes: number[] = [];

  questions.forEach((q, i) => {
    const cur = buckets.get(q.subject) ?? { correct: 0, total: 0 };
    cur.total += 1;
    if (picks[i] === q.answer) cur.correct += 1;
    else missedIndexes.push(i);
    buckets.set(q.subject, cur);
  });

  const bySubject: SubjectScore[] = [...buckets.entries()].map(([subject, s]) => ({
    subject,
    correct: s.correct,
    total: s.total,
    score: s.total ? Math.round((s.correct / s.total) * 100) : 0,
  }));

  const totalScore = bySubject.reduce((sum, s) => sum + s.score, 0);
  const maxScore = Math.max(100, bySubject.length * 100);
  const percent = Math.round((totalScore / maxScore) * 100);
  return { totalScore, maxScore, percent, bySubject, missedIndexes };
}

export const OLEVEL_POINTS = {
  A1: 10,
  B2: 9,
  B3: 8,
  C4: 7,
  C5: 6,
  C6: 5,
} as const;

export type OLevelGrade = keyof typeof OLEVEL_POINTS;

/**
 * Estimates admission aggregate on a 100-point scale:
 * - UTME (out of 400) contributes up to 50 points (utme / 8)
 * - 5 O'Level subjects (each 5..10 pts, max 50) contribute up to 40 points ((sum / 50) * 40)
 * - Post-UTME / screening (out of 100) contributes up to 10 points (postUtme * 0.1)
 */
export function estimateOauAggregate(utmeScore: number, oLevelGrades: OLevelGrade[], postUtmePercent = 70) {
  const clampedUtme = Math.max(0, Math.min(400, utmeScore));
  const clampedPost = Math.max(0, Math.min(100, postUtmePercent));
  const utmePart = clampedUtme / 8;
  const oLevelRaw = oLevelGrades.slice(0, 5).reduce((sum, g) => sum + OLEVEL_POINTS[g], 0);
  const oLevelPart = (oLevelRaw / 50) * 40;
  const postPart = clampedPost * 0.1;
  const total = Math.round((utmePart + oLevelPart + postPart) * 10) / 10;
  return {
    utmePart: Math.round(utmePart * 10) / 10,
    oLevelPart: Math.round(oLevelPart * 10) / 10,
    postPart: Math.round(postPart * 10) / 10,
    total,
  };
}

export function jambCoachFeedback(totalScore: number, target = 250) {
  if (totalScore >= target + 20) return 'Outstanding UTME pace! Keep drilling timed mocks to lock in a top-merit score.';
  if (totalScore >= target) return 'Right on target! Focus on speed and eliminating silly mistakes in your weaker subject.';
  if (totalScore >= 200) return 'Solid foundation — review every missed explanation and drill your lowest-scoring subject.';
  return 'Keep building momentum! Practice one topic at a time in Study Mode before sitting another timed mock.';
}

export const STARTER_JAMB_QUESTIONS: JambQuestion[] = [
  {
    id: 'eng-1',
    subject: 'Use of English',
    topic: 'Concord & Tenses',
    year: 2023,
    examDate: 'JAMB UTME 2023 · April 2023',
    sourceKind: 'past',
    q: 'Neither the principal nor the teachers _____ aware of the sudden change in timetable.',
    options: ['was', 'were', 'is', 'has been'],
    answer: 1,
    explanation: 'With "neither...nor", the verb agrees with the nearer subject ("the teachers", plural), so "were" is correct.',
  },
  {
    id: 'eng-2',
    subject: 'Use of English',
    topic: 'Lexis & Structure',
    year: 2022,
    examDate: 'JAMB UTME 2022 · May 2022',
    sourceKind: 'past',
    q: 'Choose the option opposite in meaning to the capitalized word: The witness gave a CANDID account of the incident.',
    options: ['frank', 'evasive', 'sincere', 'brief'],
    answer: 1,
    explanation: '"Candid" means open and truthful; its opposite is "evasive" (avoiding direct truth).',
  },
  {
    id: 'eng-3',
    subject: 'Use of English',
    topic: 'Idioms & Figurative Usage',
    year: 2021,
    examDate: 'JAMB UTME 2021 · June 2021',
    sourceKind: 'past',
    q: 'After missing the deadline twice, Tunde was told to pull his socks up. This means he should _____',
    options: ['dress more neatly', 'make a greater effort', 'resign immediately', 'wait for another chance'],
    answer: 1,
    explanation: '"Pull one\'s socks up" is an idiom meaning to work harder or improve one\'s performance.',
  },
  {
    id: 'eng-4',
    subject: 'Use of English',
    topic: 'Oral Forms (Vowels & Consonants)',
    year: 2024,
    examDate: 'JAMB UTME 2024 · April 2024',
    sourceKind: 'past',
    q: 'Choose the word that has the same vowel sound as the underlined part in "seat".',
    options: ['sit', 'set', 'key', 'say'],
    answer: 2,
    explanation: '"Seat" and "key" both contain the long vowel /iː/.',
  },
  {
    id: 'eng-5',
    subject: 'Use of English',
    topic: 'Lexis & Structure',
    year: 2019,
    examDate: 'JAMB UTME 2019 · April 2019',
    sourceKind: 'past',
    q: 'The committee consists _____ twelve members drawn from different faculties.',
    options: ['in', 'with', 'of', 'by'],
    answer: 2,
    explanation: 'The correct preposition with "consist" (meaning "be made up of") is "of".',
  },
  {
    id: 'math-1',
    subject: 'Mathematics',
    topic: 'Indices, Logarithms & Surds',
    year: 2023,
    examDate: 'JAMB UTME 2023 · April 2023',
    sourceKind: 'past',
    q: 'Evaluate log₁₀(25) + log₁₀(4).',
    options: ['1', '2', '10', '100'],
    answer: 1,
    explanation: 'log₁₀(25) + log₁₀(4) = log₁₀(25 × 4) = log₁₀(100) = 2.',
  },
  {
    id: 'math-2',
    subject: 'Mathematics',
    topic: 'Quadratic Equations & Inequalities',
    year: 2022,
    examDate: 'JAMB UTME 2022 · May 2022',
    sourceKind: 'past',
    q: 'Find the sum of the roots of the equation 2x² - 6x + 5 = 0.',
    options: ['-3', '3', '5/2', '-5/2'],
    answer: 1,
    explanation: 'For ax² + bx + c = 0, sum of roots = -b/a = -(-6)/2 = 3.',
  },
  {
    id: 'math-3',
    subject: 'Mathematics',
    topic: 'Sequences & Series',
    year: 2024,
    examDate: 'JAMB UTME 2024 · April 2024',
    sourceKind: 'past',
    q: 'The 5th term of an arithmetic progression is 17 and the 1st term is 5. Find the common difference.',
    options: ['2', '3', '4', '5'],
    answer: 1,
    explanation: 'T₅ = a + 4d ⇒ 17 = 5 + 4d ⇒ 4d = 12 ⇒ d = 3.',
  },
  {
    id: 'math-4',
    subject: 'Mathematics',
    topic: 'Calculus (Differentiation & Integration)',
    year: 2021,
    examDate: 'JAMB UTME 2021 · June 2021',
    sourceKind: 'past',
    q: 'If y = 3x⁴ - 2x + 7, find dy/dx.',
    options: ['12x³ - 2', '12x⁴ - 2', '3x³ - 2', '12x³ + 7'],
    answer: 0,
    explanation: 'Differentiating term by term: d/dx(3x⁴) = 12x³, d/dx(-2x) = -2, d/dx(7) = 0.',
  },
  {
    id: 'math-5',
    subject: 'Mathematics',
    topic: 'Probability & Statistics',
    year: 2018,
    examDate: 'JAMB UTME 2018 · March 2018',
    sourceKind: 'past',
    q: 'A fair die is rolled once. What is the probability of obtaining a prime number?',
    options: ['1/6', '1/3', '1/2', '2/3'],
    answer: 2,
    explanation: 'Prime numbers on a die are {2, 3, 5} — 3 outcomes out of 6, giving 3/6 = 1/2.',
  },
  {
    id: 'phy-1',
    subject: 'Physics',
    topic: 'Motion, Force & Equilibrium',
    year: 2023,
    examDate: 'JAMB UTME 2023 · April 2023',
    sourceKind: 'past',
    q: 'A body of mass 4 kg accelerates at 2.5 m/s². What net force acts on it?',
    options: ['1.6 N', '6.5 N', '10 N', '20 N'],
    answer: 2,
    explanation: 'Using Newton\'s second law: F = m × a = 4 × 2.5 = 10 N.',
  },
  {
    id: 'phy-2',
    subject: 'Physics',
    topic: 'Electricity & Magnetism',
    year: 2022,
    examDate: 'JAMB UTME 2022 · May 2022',
    sourceKind: 'past',
    q: 'Three resistors of 2 Ω, 3 Ω, and 6 Ω are connected in parallel. What is their equivalent resistance?',
    options: ['1 Ω', '2 Ω', '5.5 Ω', '11 Ω'],
    answer: 0,
    explanation: '1/R = 1/2 + 1/3 + 1/6 = (3 + 2 + 1)/6 = 6/6 = 1 ⇒ R = 1 Ω.',
  },
  {
    id: 'phy-3',
    subject: 'Physics',
    topic: 'Waves, Sound & Optics',
    year: 2024,
    examDate: 'JAMB UTME 2024 · April 2024',
    sourceKind: 'past',
    q: 'A wave has frequency 50 Hz and wavelength 6 m. Calculate its speed.',
    options: ['8.3 m/s', '56 m/s', '300 m/s', '600 m/s'],
    answer: 2,
    explanation: 'Wave speed v = f × λ = 50 × 6 = 300 m/s.',
  },
  {
    id: 'phy-4',
    subject: 'Physics',
    topic: 'Work, Energy & Power',
    year: 2019,
    examDate: 'JAMB UTME 2019 · April 2019',
    sourceKind: 'past',
    q: 'Which of the following is a vector quantity?',
    options: ['Energy', 'Speed', 'Momentum', 'Temperature'],
    answer: 2,
    explanation: 'Momentum (mass × velocity) has both magnitude and direction, making it a vector.',
  },
  {
    id: 'chem-1',
    subject: 'Chemistry',
    topic: 'Acids, Bases & Salts',
    year: 2023,
    examDate: 'JAMB UTME 2023 · April 2023',
    sourceKind: 'past',
    q: 'What is the pH of a 0.001 M solution of HCl (completely ionized)?',
    options: ['1', '2', '3', '4'],
    answer: 2,
    explanation: '[H⁺] = 10⁻³ M, so pH = -log₁₀(10⁻³) = 3.',
  },
  {
    id: 'chem-2',
    subject: 'Chemistry',
    topic: 'Atomic Structure & Periodicity',
    year: 2021,
    examDate: 'JAMB UTME 2021 · June 2021',
    sourceKind: 'past',
    q: 'Which gas is evolved when dilute hydrochloric acid reacts with zinc granules?',
    options: ['Oxygen', 'Chlorine', 'Hydrogen', 'Nitrogen'],
    answer: 2,
    explanation: 'Zn(s) + 2HCl(aq) → ZnCl₂(aq) + H₂(g). Hydrogen gas is liberated.',
  },
  {
    id: 'chem-3',
    subject: 'Chemistry',
    topic: 'Organic Chemistry',
    year: 2024,
    examDate: 'JAMB UTME 2024 · April 2024',
    sourceKind: 'past',
    q: 'The general formula for alkanes is _____',
    options: ['CₙH₂ₙ', 'CₙH₂ₙ₊₂', 'CₙH₂ₙ₋₂', 'CₙHₙ'],
    answer: 1,
    explanation: 'Saturated hydrocarbons (alkanes) follow the general formula CₙH₂ₙ₊₂.',
  },
  {
    id: 'chem-4',
    subject: 'Chemistry',
    topic: 'Electrochemistry & Redox',
    year: 2018,
    examDate: 'JAMB UTME 2018 · March 2018',
    sourceKind: 'past',
    q: 'In the reaction Fe²⁺ → Fe³⁺ + e⁻, iron(II) ion undergoes _____',
    options: ['reduction', 'oxidation', 'neutralization', 'hydrolysis'],
    answer: 1,
    explanation: 'Loss of electrons (and increase in oxidation state from +2 to +3) is oxidation.',
  },
  {
    id: 'bio-1',
    subject: 'Biology',
    topic: 'Cell Structure & Organization',
    year: 2024,
    examDate: 'JAMB UTME 2024 · April 2024',
    sourceKind: 'past',
    q: 'Which organelle is responsible for aerobic cellular respiration (ATP production) in eukaryotic cells?',
    options: ['Ribosome', 'Golgi apparatus', 'Mitochondrion', 'Lysosome'],
    answer: 2,
    explanation: 'The mitochondrion is the site of the Krebs cycle and oxidative phosphorylation.',
  },
  {
    id: 'bio-2',
    subject: 'Biology',
    topic: 'Genetics & Heredity',
    year: 2023,
    examDate: 'JAMB UTME 2023 · April 2023',
    sourceKind: 'past',
    q: 'If a heterozygous tall pea plant (Tt) is crossed with a homozygous short plant (tt), what percentage of the offspring will be tall?',
    options: ['25%', '50%', '75%', '100%'],
    answer: 1,
    explanation: 'Tt × tt yields Tt, Tt, tt, tt — 2 out of 4 (50%) are tall.',
  },
  {
    id: 'bio-3',
    subject: 'Biology',
    topic: 'Transport & Excretion',
    year: 2022,
    examDate: 'JAMB UTME 2022 · May 2022',
    sourceKind: 'past',
    q: 'Which blood vessel carries oxygenated blood from the lungs to the left atrium of the heart?',
    options: ['Pulmonary artery', 'Pulmonary vein', 'Aorta', 'Vena cava'],
    answer: 1,
    explanation: 'The pulmonary vein is the only vein that carries oxygenated blood, returning it from the lungs to the heart.',
  },
  {
    id: 'bio-4',
    subject: 'Biology',
    topic: 'Ecology & Ecosystems',
    year: 2019,
    examDate: 'JAMB UTME 2019 · April 2019',
    sourceKind: 'past',
    q: 'In a food chain, organisms that convert solar energy into chemical energy are called _____',
    options: ['primary consumers', 'decomposers', 'producers', 'scavengers'],
    answer: 2,
    explanation: 'Green plants and photosynthetic organisms are producers (autotrophs).',
  },
  {
    id: 'eco-1',
    subject: 'Economics',
    topic: 'Demand, Supply & Elasticity',
    year: 2023,
    examDate: 'JAMB UTME 2023 · April 2023',
    sourceKind: 'past',
    q: 'If a 10% rise in price leads to a 20% fall in quantity demanded, demand is said to be _____',
    options: ['unitary elastic', 'perfectly inelastic', 'elastic', 'inelastic'],
    answer: 2,
    explanation: 'Price elasticity of demand = 20% / 10% = 2 (> 1), so demand is elastic.',
  },
  {
    id: 'eco-2',
    subject: 'Economics',
    topic: 'Money, Banking & Fiscal Policy',
    year: 2021,
    examDate: 'JAMB UTME 2021 · June 2021',
    sourceKind: 'past',
    q: 'Which institution acts as the lender of last resort in Nigeria\'s banking system?',
    options: ['Commercial banks', 'Central Bank of Nigeria', 'NDIC', 'Securities and Exchange Commission'],
    answer: 1,
    explanation: 'The Central Bank of Nigeria (CBN) regulates banks and serves as lender of last resort.',
  },
  {
    id: 'gov-1',
    subject: 'Government',
    topic: 'Nigerian Constitutional Development',
    year: 2024,
    examDate: 'JAMB UTME 2024 · April 2024',
    sourceKind: 'past',
    q: 'Which Nigerian constitution introduced the federal system of government?',
    options: ['Clifford Constitution of 1922', 'Richards Constitution of 1946', 'Macpherson Constitution of 1951', 'Lyttelton Constitution of 1954'],
    answer: 3,
    explanation: 'The Lyttelton Constitution of 1954 formally established federalism in Nigeria.',
  },
  {
    id: 'gov-2',
    subject: 'Government',
    topic: 'Basic Concepts & Forms of Government',
    year: 2022,
    examDate: 'JAMB UTME 2022 · May 2022',
    sourceKind: 'past',
    q: 'The principle of separation of powers is most closely associated with _____',
    options: ['Jean-Jacques Rousseau', 'Baron de Montesquieu', 'Karl Marx', 'Thomas Hobbes'],
    answer: 1,
    explanation: 'Montesquieu popularized the separation of executive, legislative, and judicial powers.',
  },
  {
    id: 'lit-1',
    subject: 'Literature in English',
    topic: 'Literary Appreciation & Devices',
    year: 2023,
    examDate: 'JAMB UTME 2023 · April 2023',
    sourceKind: 'past',
    q: '"The classroom was a zoo during break time" is an example of _____',
    options: ['simile', 'metaphor', 'oxymoron', 'alliteration'],
    answer: 1,
    explanation: 'It directly equates the classroom to a zoo without using "like" or "as" — a metaphor.',
  },
  {
    id: 'novel-1',
    subject: 'Use of English',
    topic: 'The Lekki Headmaster (JAMB Novel)',
    year: 2025,
    examDate: 'JAMB Novel · The Lekki Headmaster',
    sourceKind: 'past',
    q: 'In "The Lekki Headmaster" by Kabir Alabi Garba, what is the full name of the protagonist affectionately called Bepo?',
    options: ['Adebepo Adewale', 'Babatunde Adeyemi', 'Adekunle Balogun', 'Oluwaseun Ajayi'],
    answer: 0,
    explanation: 'Bepo is Mr. Adebepo Adewale, the dedicated principal of Stardom Schools.',
  },
  {
    id: 'novel-2',
    subject: 'Use of English',
    topic: 'The Lekki Headmaster (JAMB Novel)',
    year: 2025,
    examDate: 'JAMB Novel · The Lekki Headmaster',
    sourceKind: 'past',
    q: 'What central personal conflict drives Mr. Bepo throughout "The Lekki Headmaster"?',
    options: [
      'Choosing between his commitment to Stardom Schools in Nigeria and relocating abroad ("Japa")',
      'Running for local government chairmanship in Lagos',
      'Competing with another principal for a federal ministry appointment',
      'Deciding whether to switch from teaching to banking',
    ],
    answer: 0,
    explanation: 'Bepo is torn between his dedication to his students in Nigeria and family pressure to emigrate abroad.',
  },
  {
    id: 'novel-3',
    subject: 'Use of English',
    topic: 'The Lekki Headmaster (JAMB Novel)',
    year: 2025,
    examDate: 'JAMB Novel · The Lekki Headmaster',
    sourceKind: 'past',
    q: 'Which school does Mr. Adebepo Adewale lead in "The Lekki Headmaster"?',
    options: ['Kings College Lekki', 'Stardom Schools', 'Victoria Island Academy', 'Emerald High School'],
    answer: 1,
    explanation: 'Mr. Bepo serves as principal at Stardom Schools.',
  },
];

export function starterQuestionsFor(
  subjects: string[],
  topicFilter = '',
  countPerSubject = 5,
  yearFilter: number | null = null,
): JambQuestion[] {
  const chosen = new Set(subjects);
  const matching = STARTER_JAMB_QUESTIONS.filter(
    (q) =>
      chosen.has(q.subject) &&
      (!topicFilter || q.topic === topicFilter) &&
      (!yearFilter || q.year === yearFilter),
  );
  const out: JambQuestion[] = [];
  for (const subj of subjects) {
    out.push(...matching.filter((q) => q.subject === subj).slice(0, countPerSubject));
  }
  return out;
}
