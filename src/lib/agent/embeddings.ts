import { readFile } from "fs/promises";
import path from "path";
import type { CatalogTrack } from "@/lib/catalog/seed-importer";
import { scoreTrackForMoodAndQuality } from "./selector";
import { z } from "zod";

const OllamaEmbedResponseSchema = z.object({
  embeddings: z.array(z.array(z.number())).optional(),
});

let cachedTrackVectors: Record<string, number[]> | null = null;
let vectorLoadPromise: Promise<Record<string, number[]>> | null = null;

async function getPrecomputedVectors(): Promise<Record<string, number[]>> {
  if (cachedTrackVectors) return cachedTrackVectors;
  if (!vectorLoadPromise) {
    vectorLoadPromise = readFile(
      path.join(process.cwd(), "data", "catalog-embeddings.json"),
      "utf-8"
    )
      .then((raw) => {
        cachedTrackVectors = JSON.parse(raw) as Record<string, number[]>;
        return cachedTrackVectors;
      })
      .catch(() => {
        cachedTrackVectors = {};
        return cachedTrackVectors;
      });
  }
  return vectorLoadPromise;
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < len; i++) {
    const va = a[i]!;
    const vb = b[i]!;
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function trackSearchText(track: CatalogTrack): string {
  return `${track.title} ${track.artist} ${track.year} ${track.lang} ${track.moods.join(" ")} ${track.tags.join(" ")}`.toLowerCase();
}

function lexicalScore(query: string, track: CatalogTrack): number {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 2);
  if (tokens.length === 0) return 0;
  const hay = trackSearchText(track);
  let hits = 0;
  for (const tok of tokens) {
    if (hay.includes(tok)) hits += 1;
  }
  return hits / tokens.length;
}

export async function rankTracksByVibe(
  query: string,
  tracks: readonly CatalogTrack[],
  options?: {
    timeoutMs?: number;
    maxEmbedCandidates?: number;
    moodId?: string;
    energyBand?: "chill" | "build" | "peak" | "bangers";
    era?: "all" | "latest" | "retro" | "aunty-safe";
    recentTrackIds?: readonly string[];
  }
): Promise<CatalogTrack[]> {
  if (tracks.length <= 1) return [...tracks];

  // Multi-signal pre-ranking: YouTube Music quality + mood affinity + lexical alignment
  const scored = tracks.map((track) => ({
    track,
    baseScore:
      scoreTrackForMoodAndQuality(track, {
        prompt: query,
        moodId: options?.moodId,
        energyBand: options?.energyBand,
        era: options?.era,
        recentTrackIds: options?.recentTrackIds,
      }) +
      lexicalScore(query, track) * 14,
  }));

  const sortedByScore = [...scored]
    .sort((a, b) => b.baseScore - a.baseScore)
    .map((item) => item.track);

  if ((options?.timeoutMs ?? 900) <= 5) {
    return sortedByScore;
  }

  const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
  const model = process.env.OLLAMA_EMBED_MODEL ?? "nomic-embed-text:latest";
  const timeoutMs = options?.timeoutMs ?? 900;

  try {
    const vectorsMap = await getPrecomputedVectors();
    const withPrecomputed = scored.filter((item) => Boolean(vectorsMap[item.track.id]));

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    // Fast path: if precomputed catalog embeddings exist, only embed the single query (~15ms!)
    if (withPrecomputed.length >= Math.min(20, scored.length)) {
      const qRes = await fetch(`${baseUrl}/api/embed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, input: [query], keep_alive: "15m" }),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!qRes.ok) throw new Error(`Embed HTTP ${qRes.status}`);
      const qParsed = OllamaEmbedResponseSchema.parse(await qRes.json());
      const queryVec = qParsed.embeddings?.[0];
      if (!queryVec) throw new Error("Missing query vector");

      return [...scored]
        .map((item) => {
          const tVec = vectorsMap[item.track.id];
          const sim = tVec ? cosineSimilarity(queryVec, tVec) : 0;
          return {
            track: item.track,
            score: item.baseScore * 0.6 + sim * 52,
          };
        })
        .sort((a, b) => b.score - a.score)
        .map((item) => item.track);
    }

    const cap = options?.maxEmbedCandidates ?? 28;
    const head = sortedByScore.slice(0, cap);
    const tail = sortedByScore.slice(cap);
    const inputs = [query, ...head.map(trackSearchText)];
    const res = await fetch(`${baseUrl}/api/embed`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, input: inputs, keep_alive: "15m" }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`Embed HTTP ${res.status}`);
    const parsed = OllamaEmbedResponseSchema.parse(await res.json());
    const vectors = parsed.embeddings;
    if (!vectors || vectors.length !== inputs.length) {
      throw new Error("Embedding count mismatch");
    }

    const queryVec = vectors[0]!;
    const rankedHead = head
      .map((track, idx) => {
        const qualityWeight = scored[idx]?.baseScore ?? 50;
        const embedSim = cosineSimilarity(queryVec, vectors[idx + 1]!);
        return {
          track,
          score: qualityWeight * 0.55 + embedSim * 45,
        };
      })
      .sort((a, b) => b.score - a.score)
      .map((item) => item.track);

    return [...rankedHead, ...tail];
  } catch {
    return sortedByScore;
  }
}
