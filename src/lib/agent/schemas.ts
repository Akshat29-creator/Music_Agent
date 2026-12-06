import { z } from "zod";
import { TransitionTypeSchema } from "@/lib/player/types";

export const PlannedTrackSchema = z.object({
  id: z.string().min(1),
  hookStart: z.number().min(0),
  hookEnd: z.number().positive(),
  transition: TransitionTypeSchema,
  overlapSec: z.number().min(4).max(10),
  reason: z.string().min(3).max(180),
  rulesApplied: z.array(z.string()).default([]),
});

export type PlannedTrack = z.infer<typeof PlannedTrackSchema>;

export const AgentPlanSchema = z.object({
  setName: z.string().min(1).max(120),
  lane: z.string().min(1).max(80),
  energyCurve: z.array(z.number().int().min(1).max(10)).min(1).max(16),
  tracks: z.array(PlannedTrackSchema).min(1).max(40),
  dedication: z
    .object({
      to: z.string().min(1).max(80),
      message: z.string().max(180).optional(),
    })
    .nullable()
    .optional(),
  excludedArtists: z.array(z.string()).default([]),
  providerUsed: z.enum(["ollama", "claude", "deterministic"]).default("deterministic"),
});

export type AgentPlan = z.infer<typeof AgentPlanSchema>;

export const AgentRequestSchema = z.object({
  mode: z.enum(["plan", "replan", "refill"]).default("plan"),
  prompt: z.string().min(1).max(500),
  lane: z.string().max(80).optional().default("punjabi:party"),
  langs: z.array(z.string().max(40)).max(10).default([]),
  moodId: z.string().max(50).optional(),
  era: z.enum(["all", "latest", "retro", "aunty-safe"]).default("all"),
  energyBand: z.enum(["chill", "build", "peak", "bangers"]).optional(),
  energyCurve: z
    .array(z.number().int().min(1).max(10))
    .min(2)
    .max(12)
    .default([4, 5, 6, 8, 9, 10, 8, 6]),
  targetCount: z.number().int().min(5).max(35).default(30),
  lockedTrackIds: z.array(z.string()).max(2).default([]),
  recentTrackIds: z.array(z.string()).max(60).default([]),
  excludeArtists: z.array(z.string()).max(20).default([]),
  peakNow: z.boolean().default(false),
});

export type AgentRequest = z.infer<typeof AgentRequestSchema>;
