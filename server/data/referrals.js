/**
 * Independent & affordable Indian mental health directory (F7).
 * Designed so students get real, affordable help even if their college has zero support.
 */
export const REFERRALS = [
  {
    id: 'ref-telemanas',
    name: 'Tele-MANAS (Government of India)',
    type: 'helpline',
    city: 'All India',
    cost: 'free',
    priceLabel: 'Free · 24/7',
    languages: ['English', 'Hindi', 'Hinglish', 'Marathi', 'Kannada', 'Tamil', 'Telugu', 'Bengali'],
    contact: 'Call 14416 or 1800-891-4416',
    phone: '14416',
    url: 'https://telemanas.mohfw.gov.in/',
    hours: '24/7, all days',
    notes: 'Free, confidential national tele-mental health line with trained counsellors and specialist escalation.',
    offlineSafe: true,
    independent: true,
  },
  {
    id: 'ref-icall',
    name: 'iCall Psychosocial Helpline (TISS)',
    type: 'helpline',
    city: 'All India (Online / Phone)',
    cost: 'free',
    priceLabel: 'Free',
    languages: ['English', 'Hindi', 'Hinglish', 'Marathi'],
    contact: 'Call 022-25521111 or 9152987821 · icall@tiss.edu',
    phone: '9152987821',
    url: 'https://icallhelpline.org/',
    hours: 'Mon–Sat, 8:00 AM – 10:00 PM',
    notes: 'Run by trained counselling psychologists at Tata Institute of Social Sciences. Anonymous, non-judgemental, zero college involvement.',
    offlineSafe: true,
    independent: true,
  },
  {
    id: 'ref-vandrevala',
    name: 'Vandrevala Foundation Helpline',
    type: 'helpline',
    city: 'All India (Phone / WhatsApp)',
    cost: 'free',
    priceLabel: 'Free · 24/7',
    languages: ['English', 'Hindi', 'Hinglish', 'Gujarati', 'Marathi', 'Tamil', 'Telugu'],
    contact: 'Call or WhatsApp +91 9999 666 555',
    phone: '+919999666555',
    whatsapp: '+919999666555',
    url: 'https://www.vandrevalafoundation.com/',
    hours: '24/7',
    notes: 'Free crisis and emotional support via call or WhatsApp for anxiety, low mood, and overwhelming stress.',
    offlineSafe: true,
    independent: true,
  },
  {
    id: 'ref-sneha',
    name: 'Sneha Suicide Prevention Centre',
    type: 'helpline',
    city: 'All India',
    cost: 'free',
    priceLabel: 'Free · 24/7',
    languages: ['English', 'Tamil', 'Hindi'],
    contact: 'Call 044-24640050 · help@snehaindia.com',
    phone: '04424640050',
    url: 'https://snehaindia.org/',
    hours: '24/7',
    notes: 'Confidential, volunteer-run emotional support and suicide prevention NGO.',
    offlineSafe: true,
    independent: true,
  },
  {
    id: 'ref-112',
    name: 'National Emergency Response',
    type: 'helpline',
    city: 'All India',
    cost: 'free',
    priceLabel: 'Free · 24/7',
    languages: ['English', 'Hindi', 'Regional'],
    contact: 'Call 112',
    phone: '112',
    url: '',
    hours: '24/7',
    notes: 'Immediate physical safety, medical emergency, or danger.',
    offlineSafe: true,
    independent: true,
  },
  {
    id: 'ref-tangent',
    name: 'Tangent Mental Health Initiative — PWYW from ₹100',
    type: 'therapist',
    city: 'Online & Bengaluru',
    cost: 'sliding',
    priceLabel: 'PWYW ₹100–₹1,000 / session',
    languages: ['English', 'Hindi', 'Hinglish', 'Tamil', 'Bengali'],
    contact: 'Book via tangentmhi.in · +91 98402 09980',
    phone: '+919840209980',
    url: 'https://tangentmhi.in/',
    hours: 'Flexible online & Bengaluru slots',
    notes: 'Queer-affirmative, trauma-informed & neurodiversity-friendly collective offering concessional Pay-What-You-Can therapy slots starting at ₹100.',
    independent: true,
  },
  {
    id: 'ref-pause',
    name: 'Pause for Perspective — Free Trainee Counselling',
    type: 'counsellor',
    city: 'Online & Hyderabad',
    cost: 'free',
    priceLabel: 'Free (supervised trainee) / sliding',
    languages: ['English', 'Hindi', 'Telugu'],
    contact: 'Call +91 94907 08947 · pauseforperspective.com',
    phone: '+919490708947',
    url: 'https://pauseforperspective.com/',
    hours: 'Mon–Sat',
    notes: 'Provides year-round free or ultra-low-cost online sessions with supervised trainee/intern counsellors.',
    independent: true,
  },
  {
    id: 'ref-mindara',
    name: 'Mindara — Under-₹200 & Budget Therapist Directory',
    type: 'therapist',
    city: 'Online (All India)',
    cost: 'sliding',
    priceLabel: 'From ₹200–₹300 / session',
    languages: ['English', 'Hindi', 'Hinglish'],
    contact: 'Filter by budget at mindara.in',
    url: 'https://mindara.in/',
    hours: 'Flexible online text / audio / video',
    notes: 'Directory of verified Indian practitioners with budget filters starting under ₹200 and under ₹300 per session.',
    independent: true,
  },
  {
    id: 'ref-manospandana',
    name: 'Manospandana — Student PWYW Therapy',
    type: 'counsellor',
    city: 'Online & Bengaluru',
    cost: 'sliding',
    priceLabel: 'PWYW from ₹299 / session',
    languages: ['English', 'Hindi', 'Kannada'],
    contact: 'Book online at manospandana.in',
    url: 'https://manospandana.in/',
    hours: 'Online video / voice / chat',
    notes: 'Student-focused Pay-What-You-Can tier starting at ₹299 with supervised trainee psychologists.',
    independent: true,
  },
  {
    id: 'ref-parivarthan',
    name: 'Parivarthan Counselling Helpline & Low-Cost Care',
    type: 'helpline',
    city: 'All India & Bengaluru',
    cost: 'free',
    priceLabel: 'Free helpline & subsidised care',
    languages: ['English', 'Hindi', 'Kannada', 'Tamil'],
    contact: 'Call +91 76766 02602',
    phone: '+917676602602',
    url: 'https://parivarthan.org/',
    hours: 'Mon–Fri, 1:00 PM – 10:00 PM',
    notes: 'Free confidential multi-lingual telephone counselling and low-cost ongoing support for students.',
    offlineSafe: true,
    independent: true,
  },
  {
    id: 'ref-snowflakes',
    name: 'Snowflakes Counselling — Student Tier',
    type: 'therapist',
    city: 'Online (All India)',
    cost: 'sliding',
    priceLabel: 'Student tier from ₹300',
    languages: ['English', 'Hindi', 'Hinglish'],
    contact: 'Book online at snowflakescounselling.com',
    url: 'https://snowflakescounselling.com/',
    hours: 'Flexible online slots',
    notes: 'Student & young-adult therapy tiers starting around ₹300 for introductory and concessional sessions.',
    independent: true,
  },
  {
    id: 'ref-mindclan',
    name: 'The Mind Clan — Inclusive Sliding-Scale Directory',
    type: 'therapist',
    city: 'Online (All India)',
    cost: 'sliding',
    priceLabel: 'Sliding scale / student concessions',
    languages: ['English', 'Hindi', 'Hinglish', 'Marathi', 'Tamil', 'Bengali'],
    contact: 'Browse & filter at themindclan.com',
    url: 'https://themindclan.com/',
    hours: 'Varies by therapist',
    notes: 'Curated queer-affirmative, trauma-informed directory where you can filter therapists and ask directly for student concessions.',
    independent: true,
  },
  {
    id: 'ref-mindpeers',
    name: 'MindPeers — Budget Online Therapy',
    type: 'therapist',
    city: 'Online (All India)',
    cost: 'sliding',
    priceLabel: 'From ₹500 / session',
    languages: ['English', 'Hindi', 'Hinglish'],
    contact: 'Book online at mindpeers.co',
    url: 'https://www.mindpeers.co/',
    hours: 'Flexible online slots',
    notes: 'Verified therapists with budget-friendly sessions starting around ₹500, plus mental strength tools.',
    independent: true,
  },
  {
    id: 'ref-manntalks',
    name: 'Mann Talks — Subsidised Online Counselling',
    type: 'counsellor',
    city: 'Online (All India)',
    cost: 'sliding',
    priceLabel: 'From ₹650 / session',
    languages: ['English', 'Hindi', 'Hinglish'],
    contact: 'Book online at manntalks.org',
    url: 'https://www.manntalks.org/',
    hours: 'Daily online slots',
    notes: 'Subsidised 1-on-1 virtual counselling with trained professionals, including queer-affirmative tracks.',
    independent: true,
  },
  {
    id: 'ref-altstory',
    name: 'The Alternative Story — Pay-What-You-Want Therapy',
    type: 'therapist',
    city: 'Online (All India)',
    cost: 'sliding',
    priceLabel: 'PWYW from ₹710 / session',
    languages: ['English', 'Hindi', 'Hinglish'],
    contact: 'Book via Step 0 matching at alternativestory.in',
    url: 'https://alternativestory.in/',
    hours: 'Mon–Sun online slots',
    notes: 'Trauma-informed, queer-affirmative, feminist, and anti-caste counselling with sliding-scale slots for students.',
    independent: true,
  },
  {
    id: 'ref-amaha',
    name: 'Amaha (Therapy & Psychiatry)',
    type: 'psychiatrist',
    city: 'Online & Mumbai / Delhi / Bengaluru',
    cost: 'paid',
    priceLabel: 'From ₹1,000+ / session',
    languages: ['English', 'Hindi', 'Marathi', 'Kannada', 'Tamil'],
    contact: 'Book online at amahahealth.com',
    url: 'https://www.amahahealth.com/',
    hours: 'Daily slots',
    notes: 'Licensed therapists, clinical psychologists, and psychiatrists for deeper care or medication assessment.',
    independent: true,
  },
  {
    id: 'ref-sangath',
    name: 'Sangath — Community Mental Health NGO',
    type: 'counsellor',
    city: 'Online / Goa / Delhi / Bhopal',
    cost: 'free',
    priceLabel: 'Free / subsidised programs',
    languages: ['English', 'Hindi', 'Marathi', 'Konkani'],
    contact: 'Explore programs at sangath.in',
    url: 'https://sangath.in/',
    hours: 'Mon–Fri',
    notes: 'Research-backed non-profit pioneering community and youth mental health programs across India.',
    independent: true,
  },
  {
    id: 'ref-pune-psychiatrist',
    name: 'Sassoon Hospital Psychiatry OPD',
    type: 'psychiatrist',
    city: 'Pune',
    cost: 'free',
    priceLabel: 'Free / nominal OPD',
    languages: ['English', 'Hindi', 'Marathi'],
    contact: 'OPD Wing 4, Near Pune Station · 020-26128000',
    phone: '02026128000',
    lat: 18.526,
    lon: 73.871,
    url: '',
    hours: 'Mon–Sat, 9:00 AM – 1:00 PM',
    notes: 'Government hospital psychiatric evaluation and prescribed medicines at nominal rates.',
  },
  {
    id: 'ref-bhopal-psychiatrist',
    name: 'AIIMS Bhopal Psychiatry OPD',
    type: 'psychiatrist',
    city: 'Bhopal',
    cost: 'free',
    priceLabel: 'Nominal ₹10 OPD',
    languages: ['English', 'Hindi'],
    contact: 'Saket Nagar OPD Block, Bhopal',
    lat: 23.208,
    lon: 77.459,
    url: '',
    hours: 'Mon–Sat, 8:30 AM – 1:00 PM',
    notes: 'Public medical assessment and psychiatric care.',
  },
  {
    id: 'ref-blr-psychiatrist',
    name: 'NIMHANS Screening & Psychiatry Clinic',
    type: 'psychiatrist',
    city: 'Bengaluru',
    cost: 'free',
    priceLabel: 'Free / nominal govt fee',
    languages: ['English', 'Hindi', 'Kannada', 'Telugu', 'Tamil'],
    contact: 'Hosur Road, Lakkasandra, Bengaluru 560029',
    phone: '08026995000',
    lat: 12.943,
    lon: 77.596,
    url: 'https://nimhans.ac.in/',
    hours: 'Mon–Sat, 9:00 AM – 12:30 PM',
    notes: 'National institute public clinical psychology and psychiatric evaluation.',
  },
  {
    id: 'ref-delhi-ihbas',
    name: 'IHBAS — Institute of Human Behaviour & Allied Sciences OPD',
    type: 'psychiatrist',
    city: 'Delhi NCR',
    cost: 'free',
    priceLabel: 'Free government OPD',
    languages: ['English', 'Hindi'],
    contact: 'Dilshad Garden, Delhi 110095 · 011-22583355',
    phone: '01122583355',
    lat: 28.682,
    lon: 77.319,
    url: 'https://ihbas.delhi.gov.in/',
    hours: 'Mon–Sat, 9:00 AM – 1:00 PM',
    notes: 'Government neuropsychiatry & clinical psychology hospital OPD in East Delhi.',
  },
  {
    id: 'ref-mumbai-kem',
    name: 'KEM Hospital Psychiatry & Counselling OPD',
    type: 'psychiatrist',
    city: 'Mumbai',
    cost: 'free',
    priceLabel: 'Free / nominal ₹10 OPD',
    languages: ['English', 'Hindi', 'Marathi'],
    contact: 'Acharya Donde Marg, Parel, Mumbai 400012 · 022-24107000',
    phone: '02224107000',
    lat: 19.002,
    lon: 72.842,
    url: 'https://www.kem.edu/',
    hours: 'Mon–Sat, 9:00 AM – 1:00 PM',
    notes: 'Public tertiary hospital psychiatry and student mental health evaluation in Central Mumbai.',
  },
  {
    id: 'ref-chennai-imh',
    name: 'Institute of Mental Health (IMH) Chennai OPD',
    type: 'psychiatrist',
    city: 'Chennai',
    cost: 'free',
    priceLabel: 'Free government OPD',
    languages: ['English', 'Tamil'],
    contact: 'Medavakkam Tank Road, Kilpauk, Chennai 600010 · 044-26421085',
    phone: '04426421085',
    lat: 13.081,
    lon: 80.237,
    url: '',
    hours: 'Mon–Sat, 8:30 AM – 12:30 PM',
    notes: 'State public psychiatry & counselling outpatient clinic in Chennai.',
  },
  {
    id: 'ref-hyd-imh',
    name: 'Institute of Mental Health (IMH) Erragadda OPD',
    type: 'psychiatrist',
    city: 'Hyderabad',
    cost: 'free',
    priceLabel: 'Free government OPD',
    languages: ['English', 'Hindi', 'Telugu'],
    contact: 'SR Nagar, Erragadda, Hyderabad 500038 · 040-23813251',
    phone: '04023813251',
    lat: 17.454,
    lon: 78.436,
    url: '',
    hours: 'Mon–Sat, 9:00 AM – 1:00 PM',
    notes: 'Public psychiatric & psychology outpatient assessment in Hyderabad.',
  },
  {
    id: 'ref-chandigarh-pgimer',
    name: 'PGIMER Department of Psychiatry OPD',
    type: 'psychiatrist',
    city: 'Chandigarh',
    cost: 'free',
    priceLabel: 'Nominal govt OPD',
    languages: ['English', 'Hindi', 'Punjabi'],
    contact: 'Sector 12, Chandigarh 160012 · 0172-2747585',
    phone: '01722747585',
    lat: 30.765,
    lon: 76.775,
    url: 'https://pgimer.edu.in/',
    hours: 'Mon–Sat, 8:30 AM – 1:00 PM',
    notes: 'National public teaching hospital psychiatry & clinical psychology department.',
  },
  {
    id: 'ref-kolkata-lifeline',
    name: 'Lifeline Foundation & Pavlov Psychiatry OPD',
    type: 'helpline',
    city: 'Kolkata',
    cost: 'free',
    priceLabel: 'Free helpline / nominal OPD',
    languages: ['English', 'Hindi', 'Bengali'],
    contact: 'Call +91 91639 44044 (10 AM – 10 PM) · Topsia / Park Circus, Kolkata',
    phone: '+919163944044',
    lat: 22.541,
    lon: 88.374,
    url: '',
    hours: '10:00 AM – 10:00 PM',
    notes: 'Free confidential Kolkata emotional listening line & local hospital psychiatry referrals.',
  },
  {
    id: 'ref-ahmedabad-saath',
    name: 'Saath Suicide Prevention & Counselling (Ahmedabad)',
    type: 'helpline',
    city: 'Ahmedabad',
    cost: 'free',
    priceLabel: 'Free helpline',
    languages: ['English', 'Hindi', 'Gujarati'],
    contact: 'Call +91 79-26305544 or +91 79-26300222 · Navrangpura, Ahmedabad 380009',
    phone: '07926305544',
    lat: 23.037,
    lon: 72.561,
    url: '',
    hours: 'Daily, 1:00 PM – 7:00 PM',
    notes: 'Free emotional support & suicide prevention helpline serving Ahmedabad & Gujarat students.',
  },
  {
    id: 'ref-kochi-maithri',
    name: 'Maithri Befriending & Counselling Centre (Kochi)',
    type: 'helpline',
    city: 'Kochi',
    cost: 'free',
    priceLabel: 'Free support',
    languages: ['English', 'Malayalam', 'Hindi'],
    contact: 'Call +91 484-2540530 · Kalamassery, Kochi 682022',
    phone: '04842540530',
    lat: 10.056,
    lon: 76.322,
    url: '',
    hours: 'Daily, 10:00 AM – 7:00 PM',
    notes: 'Confidential non-judgemental emotional listening & crisis befriending in Kerala.',
  },
  {
    id: 'ref-icc-committee',
    name: 'College Internal Complaints Committee (ICC)',
    type: 'committee',
    city: 'Campus',
    cost: 'free',
    priceLabel: 'Free (College duty)',
    languages: ['English', 'Hindi', 'Hinglish'],
    contact: 'Optional — see Campus Help Map if you choose',
    url: '',
    hours: 'College working hours',
    notes: 'Only if you choose to file a campus complaint; Nriti never sends anything without your explicit choice.',
  },
];

const PIN_CITY_MAP = [
  [/^403\d{3}$/, 'goa'],
  [/^11\d{4}$/, 'delhi'],
  [/^40\d{4}$/, 'mumbai'],
  [/^41\d{4}$/, 'pune'],
  [/^56\d{4}$/, 'bengaluru'],
  [/^50\d{4}$/, 'hyderabad'],
  [/^60\d{4}$/, 'chennai'],
  [/^70\d{4}$/, 'kolkata'],
  [/^16\d{4}$/, 'chandigarh'],
  [/^46\d{4}$/, 'bhopal'],
  [/^38\d{4}$/, 'ahmedabad'],
  [/^68\d{4}$/, 'kochi'],
];

const AREA_ALIASES = [
  { rx: /\b(koramangala|indiranagar|jayanagar|whitefield|malleshwaram|hsr|btm|electronic city|bangalore)\b/i, city: 'bengaluru' },
  { rx: /\b(bandra|andheri|dadar|parel|powai|colaba|borivali|thane|navi mumbai)\b/i, city: 'mumbai' },
  { rx: /\b(hauz khas|saket|dwarka|rohini|noida|gurgaon|gurugram|faridabad|lajpat|connaught|new delhi)\b/i, city: 'delhi' },
  { rx: /\b(kothrud|baner|viman nagar|shivajinagar|aundh|wakad|hinjewadi|katraj)\b/i, city: 'pune' },
  { rx: /\b(banjara hills|jubilee hills|madhapur|gachibowli|begumpet|secunderabad)\b/i, city: 'hyderabad' },
  { rx: /\b(adyar|velachery|anna nagar|kilpauk|t nagar|mylapore)\b/i, city: 'chennai' },
  { rx: /\b(salt lake|park street|ballygunge|topsia|jadavpur)\b/i, city: 'kolkata' },
];

function resolveAreaQuery(raw) {
  const q = String(raw || '').trim().toLowerCase();
  if (!q) return '';
  const pinMatch = q.match(/\b(\d{6})\b/);
  if (pinMatch) {
    const mapped = PIN_CITY_MAP.find(([rx]) => rx.test(pinMatch[1]));
    if (mapped) return mapped[1];
  }
  const alias = AREA_ALIASES.find((a) => a.rx.test(q));
  if (alias) return alias.city;
  return q;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function filterReferrals({ type = '', city = '', cost = '', language = '', area = '', lat = null, lon = null } = {}) {
  const resolved = resolveAreaQuery(area) || resolveAreaQuery(city);
  const rawQ = String(area || city || '').trim().toLowerCase();
  const hasCoords = Number.isFinite(Number(lat)) && Number.isFinite(Number(lon)) && lat !== '' && lon !== '' && lat !== null && lon !== null;
  const userLat = Number(lat);
  const userLon = Number(lon);

  const filtered = REFERRALS.filter((r) => {
    if (type && r.type !== type) return false;
    if (cost && r.cost !== cost) return false;
    if (language && !r.languages.some((l) => l.toLowerCase() === language.toLowerCase())) return false;
    if (resolved) {
      const hay = `${r.city} ${r.name} ${r.contact} ${r.notes}`.toLowerCase();
      const tokens = `${resolved} ${rawQ}`.split(/[\s,]+/).filter((t) => t.length >= 2);
      const localMatch = hay.includes(resolved) || tokens.some((tok) => hay.includes(tok));
      const isOnlineNationwide = r.city.toLowerCase().includes('all india') || r.city.toLowerCase().startsWith('online');
      if (!localMatch && !isOnlineNationwide) return false;
    }
    return true;
  }).map((r) => {
    if (hasCoords && Number.isFinite(r.lat) && Number.isFinite(r.lon)) {
      return { ...r, distanceKm: Number(haversineKm(userLat, userLon, r.lat, r.lon).toFixed(1)) };
    }
    return { ...r };
  });

  if (hasCoords) {
    return [...filtered].sort((a, b) => {
      const aDist = Number.isFinite(a.distanceKm) ? a.distanceKm : 99999;
      const bDist = Number.isFinite(b.distanceKm) ? b.distanceKm : 99999;
      if (aDist !== bDist) return aDist - bDist;
      const aLocal = resolved && `${a.city} ${a.contact}`.toLowerCase().includes(resolved) ? 0 : 1;
      const bLocal = resolved && `${b.city} ${b.contact}`.toLowerCase().includes(resolved) ? 0 : 1;
      return aLocal - bLocal;
    });
  }

  if (!resolved) return filtered;
  return [...filtered].sort((a, b) => {
    const aHay = `${a.city} ${a.contact} ${a.notes}`.toLowerCase();
    const bHay = `${b.city} ${b.contact} ${b.notes}`.toLowerCase();
    const aScore = rawQ && aHay.includes(rawQ) ? 0 : `${a.city} ${a.contact}`.toLowerCase().includes(resolved) ? 1 : 2;
    const bScore = rawQ && bHay.includes(rawQ) ? 0 : `${b.city} ${b.contact}`.toLowerCase().includes(resolved) ? 1 : 2;
    return aScore - bScore;
  });
}
