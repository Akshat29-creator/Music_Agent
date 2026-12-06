import type { CatalogTrack } from "@/lib/catalog/seed-importer";
import { z } from "zod";

const OllamaEmbedResponseSchema = z.object({
  embeddings: z.array(z.array(z.number())).optional(),
});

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
  options?: { timeoutMs?: number; maxEmbedCandidates?: number }
): Promise<CatalogTrack[]> {
  if (tracks.length <= 1) return [...tracks];

  // Fast lexical pre-ranking keeps embedding batches small (~30 items -> <100ms on Ollama)
  const lexicallySorted = [...tracks]
    .map((track) => ({ track, score: lexicalScore(query, track) }))
    .sort((a, b) => b.score - a.score)
    .map((item) => item.track);

  const cap = options?.maxEmbedCandidates ?? 32;
  const head = lexicallySorted.slice(0, cap);
  const tail = lexicallySorted.slice(cap);

  const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
  const model = process.env.OLLAMA_EMBED_MODEL ?? "nomic-embed-text:latest";
  const timeoutMs = options?.timeoutMs ?? 900;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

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
      .map((track, idx) => ({
        track,
        score: cosineSimilarity(queryVec, vectors[idx + 1]!),
      }))
      .sort((a, b) => b.score - a.score)
      .map((item) => item.track);

    return [...rankedHead, ...tail];
  } catch {
    return lexicallySorted;
  }
}
