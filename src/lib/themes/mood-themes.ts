export type ParticleStyle = "petals" | "sparks" | "neon" | "stars";

export type MoodVisualVariant =
  | "mehendi-henna"
  | "haldi-marigolds"
  | "sangeet-spotlights"
  | "cocktail-bubbles"
  | "baraat-fireworks"
  | "afterparty-lasers"
  | "houseparty-equalizer"
  | "diwali-diyas"
  | "garba-mandala"
  | "gym-pulse"
  | "roadtrip-horizon"
  | "chill-candles";

export interface MoodTheme {
  readonly id: string;
  readonly label: string;
  readonly category: "shaadi" | "party";
  readonly subtitle: string;
  readonly prompt: string;
  readonly lane: string;
  readonly bgTop: string;
  readonly bgBottom: string;
  readonly panelBg: string;
  readonly panelSurface: string;
  readonly cardBg: string;
  readonly cardBorder: string;
  readonly accent: string;
  readonly secondaryAccent: string;
  readonly accentGlow: string;
  readonly particleStyle: ParticleStyle;
  readonly visualVariant: MoodVisualVariant;
  readonly ornamentLabel: string;
  readonly cutStrategyLabel: string;
  readonly showGarland: boolean;
  readonly energyBand: "chill" | "build" | "peak" | "bangers";
  readonly defaultCurve: readonly number[];
}

export const SHAADI_FUNCTIONS: readonly MoodTheme[] = [
  {
    id: "mehendi",
    label: "MEHENDI",
    category: "shaadi",
    subtitle: "Daytime. Hands busy, everyone sings.",
    prompt: "Mehendi daytime function, sing-along Bollywood, Punjabi & folk hits, aunty-safe",
    lane: "hindi:wedding",
    bgTop: "#092a17",
    bgBottom: "#04120a",
    panelBg: "linear-gradient(155deg, rgba(10, 52, 29, 0.92), rgba(5, 22, 13, 0.96))",
    panelSurface: "rgba(13, 58, 32, 0.72)",
    cardBg: "rgba(9, 42, 23, 0.72)",
    cardBorder: "rgba(250, 204, 21, 0.35)",
    accent: "#facc15",
    secondaryAccent: "#34d399",
    accentGlow: "rgba(250, 204, 21, 0.32)",
    particleStyle: "petals",
    visualVariant: "mehendi-henna",
    ornamentLabel: "Henna Mandala Lounge",
    cutStrategyLabel: "Warm 24-bar vocal Pro-Blend from chorus entry",
    showGarland: true,
    energyBand: "build",
    defaultCurve: [5, 6, 6, 7, 7, 8, 7, 6],
  },
  {
    id: "haldi",
    label: "HALDI",
    category: "shaadi",
    subtitle: "Morning. Dhol, family, a little chaos.",
    prompt: "Haldi morning celebration, dhol, upbeat Punjabi & Bollywood family bangers",
    lane: "punjabi:wedding",
    bgTop: "#362204",
    bgBottom: "#140b02",
    panelBg: "linear-gradient(155deg, rgba(66, 40, 5, 0.92), rgba(24, 13, 3, 0.96))",
    panelSurface: "rgba(74, 44, 6, 0.72)",
    cardBg: "rgba(54, 34, 4, 0.72)",
    cardBorder: "rgba(251, 191, 36, 0.45)",
    accent: "#fbbf24",
    secondaryAccent: "#fb923c",
    accentGlow: "rgba(251, 191, 36, 0.36)",
    particleStyle: "petals",
    visualVariant: "haldi-marigolds",
    ornamentLabel: "Marigold Dhol Courtyard",
    cutStrategyLabel: "Beat-locked 16-bar dhol hook transition",
    showGarland: true,
    energyBand: "peak",
    defaultCurve: [7, 8, 8, 9, 9, 8, 8, 7],
  },
  {
    id: "sangeet",
    label: "SANGEET",
    category: "shaadi",
    subtitle: "The choreography night.",
    prompt: "Sangeet night, family + friends, high-energy Bollywood dance & Punjabi wedding hits",
    lane: "hindi:wedding",
    bgTop: "#340a14",
    bgBottom: "#140408",
    panelBg: "linear-gradient(155deg, rgba(62, 12, 26, 0.92), rgba(22, 5, 11, 0.96))",
    panelSurface: "rgba(68, 15, 30, 0.72)",
    cardBg: "rgba(52, 10, 20, 0.72)",
    cardBorder: "rgba(245, 158, 11, 0.4)",
    accent: "#f59e0b",
    secondaryAccent: "#f472b6",
    accentGlow: "rgba(245, 158, 11, 0.34)",
    particleStyle: "petals",
    visualVariant: "sangeet-spotlights",
    ornamentLabel: "Spotlight Choreo Stage",
    cutStrategyLabel: "Bar-quantized choreo hook cut with EQ blend",
    showGarland: true,
    energyBand: "peak",
    defaultCurve: [6, 7, 8, 9, 10, 10, 9, 8],
  },
  {
    id: "cocktail",
    label: "COCKTAIL",
    category: "shaadi",
    subtitle: "Dressed up. Punjabi and English.",
    prompt: "Cocktail night, glamorous Punjabi party, Bollywood & English pop/hip-hop groove",
    lane: "punjabi:party",
    bgTop: "#1a0b2e",
    bgBottom: "#080410",
    panelBg: "linear-gradient(155deg, rgba(33, 14, 58, 0.92), rgba(11, 5, 22, 0.96))",
    panelSurface: "rgba(38, 17, 66, 0.72)",
    cardBg: "rgba(26, 11, 46, 0.72)",
    cardBorder: "rgba(34, 211, 238, 0.35)",
    accent: "#22d3ee",
    secondaryAccent: "#c084fc",
    accentGlow: "rgba(34, 211, 238, 0.32)",
    particleStyle: "neon",
    visualVariant: "cocktail-bubbles",
    ornamentLabel: "Champagne Velvet Club",
    cutStrategyLabel: "Silky 20-bar groove filter & bass-swap",
    showGarland: false,
    energyBand: "build",
    defaultCurve: [5, 6, 7, 8, 9, 9, 8, 7],
  },
  {
    id: "baraat",
    label: "BARAAT",
    category: "shaadi",
    subtitle: "Dhol, ghodi, nonstop bangers.",
    prompt: "Baraat procession, nonstop dhol, peak Punjabi wedding & Bollywood bangers",
    lane: "punjabi:wedding",
    bgTop: "#3d0b14",
    bgBottom: "#160307",
    panelBg: "linear-gradient(155deg, rgba(72, 12, 24, 0.92), rgba(26, 4, 10, 0.96))",
    panelSurface: "rgba(78, 15, 29, 0.74)",
    cardBg: "rgba(61, 11, 20, 0.72)",
    cardBorder: "rgba(251, 113, 133, 0.45)",
    accent: "#fb7185",
    secondaryAccent: "#fbbf24",
    accentGlow: "rgba(251, 113, 133, 0.38)",
    particleStyle: "sparks",
    visualVariant: "baraat-fireworks",
    ornamentLabel: "Dhol Procession Fireworks",
    cutStrategyLabel: "Drop-aligned bass-swap & fast 4-bar slam",
    showGarland: true,
    energyBand: "bangers",
    defaultCurve: [9, 9, 10, 10, 10, 10, 9, 9],
  },
  {
    id: "after-party",
    label: "AFTER-PARTY",
    category: "shaadi",
    subtitle: "2 AM. Room 204. Still going.",
    prompt: "2am after-party, hip-hop, EDM, club Bollywood & late-night Punjabi bangers",
    lane: "english:edm",
    bgTop: "#0e1226",
    bgBottom: "#05060b",
    panelBg: "linear-gradient(155deg, rgba(16, 23, 48, 0.92), rgba(6, 8, 18, 0.96))",
    panelSurface: "rgba(20, 29, 58, 0.75)",
    cardBg: "rgba(14, 18, 38, 0.78)",
    cardBorder: "rgba(163, 230, 53, 0.35)",
    accent: "#a3e635",
    secondaryAccent: "#22d3ee",
    accentGlow: "rgba(163, 230, 53, 0.32)",
    particleStyle: "neon",
    visualVariant: "afterparty-lasers",
    ornamentLabel: "2AM Laser Underground",
    cutStrategyLabel: "Club-style drop-swap straight to chorus peak",
    showGarland: false,
    energyBand: "bangers",
    defaultCurve: [8, 9, 10, 10, 9, 9, 8, 7],
  },
];

export const PARTY_MOODS: readonly MoodTheme[] = [
  {
    id: "house-party",
    label: "HOUSE PARTY",
    category: "party",
    subtitle: "Living room packed. Drops only.",
    prompt: "House party, 50 people, Punjabi + Bollywood + English party hits, peaks at midnight",
    lane: "punjabi:party",
    bgTop: "#0f172a",
    bgBottom: "#06080f",
    panelBg: "linear-gradient(155deg, rgba(19, 30, 54, 0.92), rgba(7, 10, 20, 0.96))",
    panelSurface: "rgba(22, 36, 64, 0.74)",
    cardBg: "rgba(15, 23, 42, 0.78)",
    cardBorder: "rgba(34, 211, 238, 0.35)",
    accent: "#22d3ee",
    secondaryAccent: "#818cf8",
    accentGlow: "rgba(34, 211, 238, 0.32)",
    particleStyle: "neon",
    visualVariant: "houseparty-equalizer",
    ornamentLabel: "Midnight House Strobe",
    cutStrategyLabel: "High-energy 16-bar peak chorus mix",
    showGarland: false,
    energyBand: "peak",
    defaultCurve: [6, 7, 8, 9, 10, 10, 9, 8],
  },
  {
    id: "diwali",
    label: "DIWALI NIGHT",
    category: "party",
    subtitle: "Festive lights, crowd sing-alongs.",
    prompt: "Diwali party, festive Punjabi + Bollywood hits, warm to peak",
    lane: "diwali",
    bgTop: "#241134",
    bgBottom: "#090410",
    panelBg: "linear-gradient(155deg, rgba(48, 22, 68, 0.92), rgba(14, 6, 24, 0.96))",
    panelSurface: "rgba(56, 26, 78, 0.72)",
    cardBg: "rgba(36, 17, 52, 0.75)",
    cardBorder: "rgba(250, 204, 21, 0.4)",
    accent: "#facc15",
    secondaryAccent: "#fb7185",
    accentGlow: "rgba(250, 204, 21, 0.35)",
    particleStyle: "sparks",
    visualVariant: "diwali-diyas",
    ornamentLabel: "Diya & Sparkler Terrace",
    cutStrategyLabel: "Festive sing-along hook blend with sparkling outro",
    showGarland: true,
    energyBand: "peak",
    defaultCurve: [6, 7, 8, 9, 9, 10, 8, 7],
  },
  {
    id: "garba",
    label: "GARBA & DANDIYA",
    category: "party",
    subtitle: "Fast folk beats, circle never stops.",
    prompt: "Garba dandiya night, Gujarati folk & high-tempo Bollywood dance",
    lane: "garba-gujarati:garba",
    bgTop: "#330a24",
    bgBottom: "#10030b",
    panelBg: "linear-gradient(155deg, rgba(64, 13, 44, 0.92), rgba(20, 4, 14, 0.96))",
    panelSurface: "rgba(72, 16, 50, 0.74)",
    cardBg: "rgba(51, 10, 36, 0.75)",
    cardBorder: "rgba(251, 146, 60, 0.45)",
    accent: "#fb923c",
    secondaryAccent: "#f43f5e",
    accentGlow: "rgba(251, 146, 60, 0.35)",
    particleStyle: "petals",
    visualVariant: "garba-mandala",
    ornamentLabel: "Bandhani Dandiya Wheel",
    cutStrategyLabel: "Nonstop 8-bar folk cadence lock",
    showGarland: true,
    energyBand: "bangers",
    defaultCurve: [8, 9, 9, 10, 10, 10, 9, 8],
  },
  {
    id: "gym",
    label: "GYM / PR SET",
    category: "party",
    subtitle: "Heavy bass, zero slow intros.",
    prompt: "Gym workout PR session, heavy Punjabi hip-hop, Tamil mass & EDM",
    lane: "punjabi:gym",
    bgTop: "#2b090f",
    bgBottom: "#080305",
    panelBg: "linear-gradient(155deg, rgba(56, 12, 20, 0.92), rgba(14, 4, 8, 0.96))",
    panelSurface: "rgba(64, 14, 24, 0.76)",
    cardBg: "rgba(43, 9, 15, 0.8)",
    cardBorder: "rgba(244, 63, 94, 0.45)",
    accent: "#f43f5e",
    secondaryAccent: "#fb923c",
    accentGlow: "rgba(244, 63, 94, 0.35)",
    particleStyle: "sparks",
    visualVariant: "gym-pulse",
    ornamentLabel: "PR Kinetic Bass Floor",
    cutStrategyLabel: "Zero-intro drop slam at maximum energy",
    showGarland: false,
    energyBand: "bangers",
    defaultCurve: [9, 9, 10, 10, 10, 10, 9, 9],
  },
  {
    id: "road-trip",
    label: "ROAD TRIP",
    category: "party",
    subtitle: "Windows down. Retro & indie.",
    prompt: "Late-night road trip, 90s Bollywood retro, melodic Punjabi & acoustic chill",
    lane: "hindi:retro",
    bgTop: "#0a1d2e",
    bgBottom: "#040b12",
    panelBg: "linear-gradient(155deg, rgba(13, 36, 56, 0.92), rgba(5, 14, 24, 0.96))",
    panelSurface: "rgba(16, 44, 68, 0.72)",
    cardBg: "rgba(10, 29, 46, 0.75)",
    cardBorder: "rgba(56, 189, 248, 0.35)",
    accent: "#38bdf8",
    secondaryAccent: "#a78bfa",
    accentGlow: "rgba(56, 189, 248, 0.3)",
    particleStyle: "stars",
    visualVariant: "roadtrip-horizon",
    ornamentLabel: "Midnight Highway Horizon",
    cutStrategyLabel: "Breezy 24-bar sing-along glide",
    showGarland: false,
    energyBand: "build",
    defaultCurve: [5, 5, 6, 7, 7, 6, 5, 5],
  },
  {
    id: "chill-dinner",
    label: "CHILL DINNER",
    category: "party",
    subtitle: "Sufi, acoustic & velvet vocals.",
    prompt: "Chill dinner lounge, Hindi Sufi, romantic acoustic & mellow Punjabi R&B",
    lane: "hindi:sufi",
    bgTop: "#0b1922",
    bgBottom: "#050a0e",
    panelBg: "linear-gradient(155deg, rgba(15, 32, 46, 0.92), rgba(6, 13, 20, 0.96))",
    panelSurface: "rgba(19, 40, 56, 0.74)",
    cardBg: "rgba(11, 25, 34, 0.78)",
    cardBorder: "rgba(129, 140, 248, 0.35)",
    accent: "#818cf8",
    secondaryAccent: "#fbbf24",
    accentGlow: "rgba(129, 140, 248, 0.3)",
    particleStyle: "stars",
    visualVariant: "chill-candles",
    ornamentLabel: "Candlelit Sufi Lounge",
    cutStrategyLabel: "Velvet 32-bar harmonic fade across vocals",
    showGarland: false,
    energyBand: "chill",
    defaultCurve: [3, 3, 4, 4, 5, 4, 3, 3],
  },
];

export const ALL_MOOD_THEMES: readonly MoodTheme[] = [
  ...SHAADI_FUNCTIONS,
  ...PARTY_MOODS,
];

export function resolveMoodTheme(idOrLane?: string): MoodTheme {
  const key = (idOrLane ?? "").trim().toLowerCase();
  const byId = ALL_MOOD_THEMES.find((t) => t.id === key);
  if (byId) return byId;

  const byLane = ALL_MOOD_THEMES.find(
    (t) => t.lane === key || key.includes(t.id)
  );
  if (byLane) return byLane;

  return PARTY_MOODS[0]!;
}

export interface LanguageOption {
  readonly id: string;
  readonly label: string;
  readonly matchLangs: readonly string[];
}

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { id: "hindi", label: "HINDI", matchLangs: ["hindi"] },
  { id: "punjabi", label: "PUNJABI", matchLangs: ["punjabi"] },
  { id: "marathi", label: "MARATHI", matchLangs: ["marathi"] },
  { id: "haryanvi", label: "HARYANVI", matchLangs: ["haryanvi"] },
  { id: "bhojpuri", label: "BHOJPURI", matchLangs: ["bhojpuri"] },
  { id: "tamil-telugu", label: "TAMIL / TELUGU", matchLangs: ["tamil-telugu"] },
  { id: "garba-gujarati", label: "GARBA / GUJARATI", matchLangs: ["garba-gujarati"] },
  { id: "english", label: "ENGLISH", matchLangs: ["english"] },
] as const;

export interface PartySongListDef {
  readonly slug: string;
  readonly title: string;
  readonly laneQuery: string;
  readonly lang: string;
  readonly moodFilter: string;
  readonly headline: string;
  readonly description: string;
}

export const PARTY_SONG_LISTS: readonly PartySongListDef[] = [
  {
    slug: "diwali-party-songs",
    title: "DIWALI PARTY SONGS",
    laneQuery: "diwali",
    lang: "hindi",
    moodFilter: "diwali",
    headline: "Festive Bollywood & Punjabi anthems for Diwali house nights.",
    description: "Every song cues straight to its festive chorus drop for uninterrupted celebration.",
  },
  {
    slug: "hindi-dance-songs",
    title: "HINDI DANCE SONGS",
    laneQuery: "hindi:dance",
    lang: "hindi",
    moodFilter: "dance",
    headline: "High-BPM Bollywood dance floor fillers.",
    description: "Beat-matched club & party hits built for tight transitions.",
  },
  {
    slug: "hindi-retro-songs",
    title: "HINDI RETRO SONGS",
    laneQuery: "hindi:retro",
    lang: "hindi",
    moodFilter: "retro",
    headline: "90s & 2000s Bollywood sing-along classics.",
    description: "Timeless crowd favorites tuned for nostalgic party transitions.",
  },
  {
    slug: "hindi-romantic-songs",
    title: "HINDI ROMANTIC SONGS",
    laneQuery: "hindi:romantic",
    lang: "hindi",
    moodFilter: "romantic",
    headline: "Velvet Bollywood love songs & acoustic grooves.",
    description: "Smooth, mellow blends for chill dinners and warm-up sets.",
  },
  {
    slug: "hindi-sufi-songs",
    title: "HINDI SUFI SONGS",
    laneQuery: "hindi:sufi",
    lang: "hindi",
    moodFilter: "sufi",
    headline: "Soulful Sufi & Coke Studio acoustic sessions.",
    description: "Deep vocal harmonies and warm mid-tempo transitions.",
  },
  {
    slug: "hindi-desi-hip-hop-songs",
    title: "HINDI DESI HIP-HOP SONGS",
    laneQuery: "hindi:hip-hop",
    lang: "hindi",
    moodFilter: "hip-hop",
    headline: "Desi rap bars, heavy 808s & club cyphers.",
    description: "Hard-hitting Hindi hip-hop drops mixed on 4-beat bars.",
  },
  {
    slug: "punjabi-party-songs",
    title: "PUNJABI PARTY SONGS",
    laneQuery: "punjabi:party",
    lang: "punjabi",
    moodFilter: "party",
    headline: "Peak-hour Punjabi dance & bass bangers.",
    description: "From Diljit & Karan Aujla to Guru Randhawa and AP Dhillon.",
  },
  {
    slug: "punjabi-wedding-songs",
    title: "PUNJABI WEDDING SONGS",
    laneQuery: "punjabi:wedding",
    lang: "punjabi",
    moodFilter: "wedding",
    headline: "Dhol, sangeet & baraat Punjabi staples.",
    description: "Nonstop wedding floor hits that get every generation dancing.",
  },
  {
    slug: "punjabi-sad-songs",
    title: "PUNJABI SAD SONGS",
    laneQuery: "punjabi:sad",
    lang: "punjabi",
    moodFilter: "sad",
    headline: "Late-night 2am Punjabi feels & slow drives.",
    description: "Emotional vocals mixed smoothly for late-night wind-downs.",
  },
  {
    slug: "punjabi-gym-workout-songs",
    title: "PUNJABI GYM / WORKOUT SONGS",
    laneQuery: "punjabi:gym",
    lang: "punjabi",
    moodFilter: "gym",
    headline: "PR-ready Punjabi adrenaline & heavy bass.",
    description: "Zero dead air — straight from drop to drop between sets.",
  },
  {
    slug: "marathi-party-songs",
    title: "MARATHI PARTY SONGS",
    laneQuery: "marathi:party",
    lang: "marathi",
    moodFilter: "party",
    headline: "Marathi DJ halgi & Zingaat floor shakers.",
    description: "High-energy Marathi dance hits for baraats and festivals.",
  },
  {
    slug: "haryanvi-party-songs",
    title: "HARYANVI PARTY SONGS",
    laneQuery: "haryanvi:party",
    lang: "haryanvi",
    moodFilter: "party",
    headline: "Haryanvi DJ anthems & high-energy hooks.",
    description: "Crowd-moving Haryanvi hits mixed seamlessly.",
  },
  {
    slug: "bhojpuri-party-songs",
    title: "BHOJPURI PARTY SONGS",
    laneQuery: "bhojpuri:party",
    lang: "bhojpuri",
    moodFilter: "party",
    headline: "High-tempo Bhojpuri dance & wedding bangers.",
    description: "Pure dance-floor energy cued straight to the chorus.",
  },
  {
    slug: "tamil-telugu-kuthu-songs",
    title: "TAMIL & TELUGU KUTHU SONGS",
    laneQuery: "tamil-telugu:kuthu",
    lang: "tamil-telugu",
    moodFilter: "kuthu",
    headline: "Explosive Tamil & Telugu kuthu beats.",
    description: "Relentless percussive drops for peak dance energy.",
  },
  {
    slug: "tamil-telugu-melody-songs",
    title: "TAMIL & TELUGU MELODY SONGS",
    laneQuery: "tamil-telugu:melody",
    lang: "tamil-telugu",
    moodFilter: "melody",
    headline: "Soothing South Indian melodies & road-trip classics.",
    description: "Smooth acoustic and orchestral cuts for relaxed sessions.",
  },
  {
    slug: "tamil-telugu-mass-songs",
    title: "TAMIL & TELUGU MASS SONGS",
    laneQuery: "tamil-telugu:mass",
    lang: "tamil-telugu",
    moodFilter: "mass",
    headline: "Theater-level mass elevation & hero intro bangers.",
    description: "Big brass, heavy bass, and huge crowd energy.",
  },
  {
    slug: "garba-gujarati-dandiya-songs",
    title: "GARBA & GUJARATI GARBA & DANDIYA SONGS",
    laneQuery: "garba-gujarati:garba",
    lang: "garba-gujarati",
    moodFilter: "garba",
    headline: "Traditional & Bollywood Garba / Dandiya classics.",
    description: "Beat-locked Gujarati folk rhythms built for continuous circles.",
  },
  {
    slug: "english-hip-hop-songs",
    title: "ENGLISH HIP-HOP SONGS",
    laneQuery: "english:hip-hop",
    lang: "english",
    moodFilter: "hip-hop",
    headline: "Club hip-hop & trap party staples.",
    description: "Clean hook drops and rhythmic crossfades for cocktails and after-parties.",
  },
  {
    slug: "english-pop-songs",
    title: "ENGLISH POP SONGS",
    laneQuery: "english:pop",
    lang: "english",
    moodFilter: "pop",
    headline: "Global pop & synth-dance crowd pleasers.",
    description: "Bright vocal hooks blended seamlessly.",
  },
  {
    slug: "english-love-songs",
    title: "ENGLISH LOVE SONGS",
    laneQuery: "english:love",
    lang: "english",
    moodFilter: "love",
    headline: "Acoustic & slow-dance English love tracks.",
    description: "Warm, intimate melodies for dinners and slow moments.",
  },
  {
    slug: "english-edm-songs",
    title: "ENGLISH EDM SONGS",
    laneQuery: "english:edm",
    lang: "english",
    moodFilter: "edm",
    headline: "Festival progressive & club EDM drops.",
    description: "128 BPM club drops mixed with 8s Pro Blend curves.",
  },
] as const;
