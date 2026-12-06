import { z } from "zod";

export const VibeChipSchema = z.object({
  id: z.string(),
  label: z.string(),
  lane: z.string(),
  prompt: z.string(),
  energy: z.number().int().min(1).max(10),
});

export type VibeChip = z.infer<typeof VibeChipSchema>;

export const VIBE_CHIPS: readonly VibeChip[] = [
  {
    id: "house-party",
    label: "House party",
    lane: "punjabi:party",
    prompt: "House party, 40 people, Punjabi + Bollywood bangers, starts upbeat and peaks at midnight",
    energy: 8,
  },
  {
    id: "sangeet",
    label: "Sangeet",
    lane: "hindi:wedding",
    prompt: "Sangeet night, family + friends, high-energy Bollywood dance & Punjabi wedding hits",
    energy: 9,
  },
  {
    id: "diwali",
    label: "Diwali",
    lane: "diwali",
    prompt: "Diwali house gathering, festive Bollywood + Punjabi party classics, warm to peak",
    energy: 7,
  },
  {
    id: "garba",
    label: "Garba",
    lane: "hindi:dance",
    prompt: "Garba & dandiya energy, fast rhythmic folk-fusion and Bollywood dance",
    energy: 9,
  },
  {
    id: "gym",
    label: "Gym",
    lane: "punjabi:gym",
    prompt: "Heavy lifting session, bass-heavy Punjabi hip-hop & high-BPM adrenaline",
    energy: 10,
  },
  {
    id: "road-trip",
    label: "Road trip",
    lane: "hindi:retro",
    prompt: "Late-night highway drive, sing-along Bollywood + indie + Punjabi groove",
    energy: 5,
  },
  {
    id: "chill-dinner",
    label: "Chill dinner",
    lane: "hindi:chill",
    prompt: "Chill dinner with friends, mellow acoustic Bollywood and smooth Punjabi R&B",
    energy: 3,
  },
  {
    id: "hostel-night",
    label: "Hostel night",
    lane: "punjabi:party",
    prompt: "Hostel corridor 2am jam, nostalgic 2000s Bollywood + Punjabi throwbacks",
    energy: 7,
  },
] as const;
