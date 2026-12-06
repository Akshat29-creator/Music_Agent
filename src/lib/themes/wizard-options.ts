export const ERA_OPTIONS = [
  { id: "all" as const, label: "All Eras", sub: "Best classics + fresh hits" },
  { id: "latest" as const, label: "Latest Hits (2019+)", sub: "Modern viral drops" },
  { id: "retro" as const, label: "90s / 2000s Retro", sub: "Nostalgic sing-alongs" },
  { id: "aunty-safe" as const, label: "Aunty-Safe Family", sub: "Clean hits for every age" },
] as const;

export const TRAJECTORY_OPTIONS = [
  {
    id: "build",
    label: "Warm-Up → Peak",
    sub: "Gradual build to midnight",
    energyBand: "peak" as const,
    curve: [4, 5, 6, 7, 8, 9, 10, 8],
  },
  {
    id: "bangers",
    label: "All Bangers",
    sub: "Nonstop 9–10 energy",
    energyBand: "bangers" as const,
    curve: [9, 9, 10, 10, 10, 10, 9, 9],
  },
  {
    id: "wave",
    label: "Rollercoaster Wave",
    sub: "Peaks + breather grooves",
    energyBand: "peak" as const,
    curve: [6, 8, 9, 6, 9, 10, 7, 8],
  },
  {
    id: "chill",
    label: "Slow & Soulful",
    sub: "Velvet acoustic & Sufi",
    energyBand: "chill" as const,
    curve: [3, 4, 4, 5, 5, 4, 4, 3],
  },
] as const;

export function getMoodShowcaseImage(moodId: string): string {
  switch (moodId) {
    case "mehendi":
    case "haldi":
    case "chill-dinner":
      return "/images/vibe-mehendi.jpg";
    case "baraat":
    case "sangeet":
      return "/images/vibe-baraat.jpg";
    case "diwali":
    case "garba":
      return "/images/vibe-diwali-garba.jpg";
    case "after-party":
    case "house-party":
    case "cocktail":
    case "gym":
    case "road-trip":
    default:
      return "/images/vibe-afterparty.jpg";
  }
}

export const SHOWCASE_WORLDS = [
  {
    moodId: "mehendi",
    title: "Mehendi & Haldi Courtyards",
    tag: "Mandap Pillars · Marigold Canopy",
    desc: "Swaying flower garlands, Henna Mandala geometry & warm 24-bar vocal blends.",
    image: "/images/vibe-mehendi.jpg",
  },
  {
    moodId: "baraat",
    title: "Baraat & Sangeet Nights",
    tag: "Dhol Drums · DMX Trusses · Fireworks",
    desc: "Chhatris, exploding skybursts, stage spotlights & drop-aligned bass-swaps.",
    image: "/images/vibe-baraat.jpg",
  },
  {
    moodId: "diwali",
    title: "Diwali & Garba Festivals",
    tag: "Sky Lanterns · Diyas · Charkhi Wheels",
    desc: "Floating Akash Kandil lanterns, Rangoli glow, Dandiya sticks & Bandhani wheels.",
    image: "/images/vibe-diwali-garba.jpg",
  },
  {
    moodId: "after-party",
    title: "2AM Club & After-Party",
    tag: "DMX Laser Matrix · Subwoofers",
    desc: "Volumetric acid-lime laser beams, speaker stacks & peak chorus club drops.",
    image: "/images/vibe-afterparty.jpg",
  },
] as const;
