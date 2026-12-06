import { readFileSync, writeFileSync } from "fs";
import { execSync } from "child_process";
import path from "path";

function loadEnvKey(name) {
  if (process.env[name]) return process.env[name];
  try {
    const envText = readFileSync(path.join(process.cwd(), ".env.local"), "utf-8");
    for (const line of envText.split(/\r?\n/)) {
      if (line.startsWith(`${name}=`)) {
        return line.slice(name.length + 1).trim();
      }
    }
  } catch {
    return "";
  }
  return "";
}

function extractBestHookFromComments(comments, durationSec) {
  const candidates = [];
  for (const c of comments) {
    const text = c.text || "";
    const likes = Math.max(1, c.likes || 0);
    const regex = /\b(?:(\d):)?(\d{1,2}):(\d{2})\b/g;
    let m;
    while ((m = regex.exec(text)) !== null) {
      const sec = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
      if (sec >= 18 && sec <= Math.max(40, durationSec - 52)) {
        const hypeBonus =
          /drop|best|chorus|hook|part|goosebump|vibe|fire|dhol|beat|wait for/i.test(text)
            ? 3
            : 1;
        candidates.push({ sec, weight: Math.log10(likes + 1) * hypeBonus });
      }
    }
  }

  if (candidates.length === 0) return null;

  // Cluster timestamps within +/- 4s and pick strongest weight cluster
  let bestCluster = candidates[0];
  let bestScore = -1;
  for (const c of candidates) {
    const clusterWeight = candidates
      .filter((x) => Math.abs(x.sec - c.sec) <= 4)
      .reduce((acc, x) => acc + x.weight, 0);
    if (clusterWeight > bestScore) {
      bestScore = clusterWeight;
      bestCluster = c;
    }
  }

  return bestCluster ? bestCluster.sec : null;
}

async function fetchCommentTimestamps(ytId, durationSec, apiKey) {
  try {
    const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(
      ytId
    )}&order=relevance&maxResults=15&textFormat=plainText&key=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const comments = (data.items || []).map((i) => ({
      text: i.snippet?.topLevelComment?.snippet?.textOriginal || "",
      likes: i.snippet?.topLevelComment?.snippet?.likeCount || 0,
    }));
    return extractBestHookFromComments(comments, durationSec);
  } catch {
    return null;
  }
}

async function embedBatch(inputs) {
  const baseUrl = loadEnvKey("OLLAMA_BASE_URL") || "http://localhost:11434";
  const model = loadEnvKey("OLLAMA_EMBED_MODEL") || "nomic-embed-text:latest";
  const res = await fetch(`${baseUrl}/api/embed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, input: inputs, keep_alive: "15m" }),
  });
  if (!res.ok) throw new Error(`Ollama embed HTTP ${res.status}`);
  const data = await res.json();
  return data.embeddings || [];
}

async function main() {
  const apiKey = loadEnvKey("YOUTUBE_API_KEY");
  const catalogPath = path.join(process.cwd(), "data", "harvested-catalog.json");
  const tracks = JSON.parse(readFileSync(catalogPath, "utf-8").replace(/^\uFEFF/, ""));
  console.log(`Upgrading ${tracks.length} tracks: listener hook peaks + Ollama nomic-embed vectors...`);

  // 1. Query official YouTube comments on top 120 tracks to pinpoint chorus/drop timestamps
  let commentHits = 0;
  if (apiKey && !process.argv.includes("--embed-only")) {
    const topSlice = tracks.slice(0, 120);
    for (let i = 0; i < topSlice.length; i += 8) {
      const batch = topSlice.slice(i, i + 8);
      await Promise.all(
        batch.map(async (track) => {
          if (track.hook?.source === "manual" || track.hook?.source === "curated") return;
          const ts = await fetchCommentTimestamps(track.ytId, track.durationSec, apiKey);
          const phraseLen = track.energy >= 8 ? 50 : 62;
          if (ts !== null) {
            commentHits += 1;
            track.hook = {
              startSec: ts,
              endSec: Math.min(track.durationSec - 4, ts + phraseLen),
              source: "llm_guess",
              confidence: 0.65,
              status: "unverified",
              version: 1,
            };
          } else {
            const start = track.hook?.startSec ?? Math.round(track.durationSec * 0.24);
            track.hook = {
              startSec: start,
              endSec: Math.min(track.durationSec - 4, start + phraseLen),
              source: track.hook?.source || "fallback",
              confidence: track.hook?.confidence || 0.25,
              status: track.hook?.status || "unverified",
              version: track.hook?.version || 1,
            };
          }
        })
      );
    }
  }

  // Expand fallback windows cleanly on remaining tracks so Pro DJ phrases never feel chopped short
  for (let i = 120; i < tracks.length; i++) {
    const t = tracks[i];
    if (t.hook?.source === "manual" || t.hook?.source === "curated") continue;
    const start = t.hook?.startSec ?? Math.round(t.durationSec * 0.24);
    const phraseLen = t.energy >= 8 ? 50 : 62;
    t.hook = {
      startSec: start,
      endSec: Math.min(t.durationSec - 4, start + phraseLen),
      source: t.hook?.source || "fallback",
      confidence: t.hook?.confidence || 0.25,
      status: t.hook?.status || "unverified",
      version: t.hook?.version || 1,
    };
  }

  writeFileSync(catalogPath, JSON.stringify(tracks, null, 2), "utf-8");
  console.log(`Listener comment hook consensus found on ${commentHits}/120 flagship tracks.`);

  // 2. Compute whole-catalog semantic embeddings using local Ollama nomic-embed-text
  const vectorsById = {};
  try {
    const batchSize = 64;
    for (let i = 0; i < tracks.length; i += batchSize) {
      const slice = tracks.slice(i, i + batchSize);
      const inputs = slice.map(
        (t) =>
          `${t.title} by ${t.artist} (${t.lang}, ${t.year}) · moods: ${t.moods.join(", ")} · vibes: ${t.tags.join(", ")} · ${t.bpm} BPM · energy ${t.energy}/10`
      );
      const embs = await embedBatch(inputs);
      for (let j = 0; j < slice.length; j++) {
        if (embs[j]?.length) {
          vectorsById[slice[j].id] = embs[j].map((v) => Number(v.toFixed(4)));
        }
      }
    }
    const embedOut = path.join(process.cwd(), "data", "catalog-embeddings.json");
    writeFileSync(embedOut, JSON.stringify(vectorsById), "utf-8");
    console.log(`Computed & saved ${Object.keys(vectorsById).length} semantic embeddings to data/catalog-embeddings.json`);

    // Also populate Docker pgvector database if running
    try {
      const rows = Object.entries(vectorsById)
        .slice(0, 500)
        .map(([id, vec]) => {
          const t = tracks.find((x) => x.id === id);
          const safeId = id.replace(/'/g, "''");
          const safeYt = (t?.ytId || "").replace(/'/g, "''");
          return `('${safeId}', '${safeYt}', '[${vec.join(",")}]')`;
        });
      if (rows.length > 0) {
        const sql = `INSERT INTO public.track_embeddings (track_id, yt_id, embedding) VALUES ${rows.join(
          ","
        )} ON CONFLICT (track_id) DO UPDATE SET embedding = EXCLUDED.embedding, updated_at = now();`;
        execSync("docker exec -i cueclub-postgres psql -U cueclub -d cueclub", {
          input: sql,
          stdio: ["pipe", "ignore", "pipe"],
        });
        console.log(`Synced ${rows.length} pgvector embeddings into Docker cueclub-postgres.`);
      }
    } catch (pgErr) {
      console.log("Docker pgvector optional sync skipped:", pgErr?.message || pgErr);
    }
  } catch (err) {
    console.log("Ollama embedding pass skipped (offline):", err?.message || err);
  }
}

void main();
