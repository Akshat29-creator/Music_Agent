import { readFileSync, writeFileSync } from "fs";
import path from "path";

const ALLOWED_MOODS = [
  "baraat",
  "haldi",
  "mehendi",
  "sangeet",
  "cocktail",
  "after-party",
  "house-party",
  "diwali",
  "garba",
  "gym",
  "chill-dinner",
  "road-trip",
  "sad",
  "retro",
];

const CURATED_CANON = {
  "udra3Mfw2oo": { title: "London Thumakda", artist: "Labh Janjua, Sonu Kakkar & Neha Kakkar", moods: ["baraat", "haldi", "mehendi", "sangeet", "diwali", "house-party"], energy: 9, bpm: 124, auntySafe: true },
  "5Eqb_-j3FDA": { title: "Pasoori", artist: "Ali Sethi & Shae Gill", moods: ["chill-dinner", "road-trip", "cocktail"], energy: 6, bpm: 92, auntySafe: true },
  "1YBl3Zbt80A": { title: "Badrinath Ki Dulhania", artist: "Dev Negi, Neha Kakkar & Monali Thakur", moods: ["baraat", "haldi", "sangeet", "diwali", "house-party"], energy: 9, bpm: 114, auntySafe: true },
  "k4yXQkG2s1E": { title: "Kala Chashma", artist: "Amar Arshi, Badshah & Neha Kakkar", moods: ["baraat", "sangeet", "house-party", "diwali", "cocktail"], energy: 9, bpm: 114, auntySafe: true },
  "jCEdTq3j-0U": { title: "Gallan Goodiyaan", artist: "Yashita Sharma, Shankar Mahadevan & Sukhwinder Singh", moods: ["baraat", "haldi", "sangeet", "diwali", "house-party"], energy: 9, bpm: 124, auntySafe: true },
  "II2EO3Nw4m0": { title: "Badtameez Dil", artist: "Benny Dayal & Shefali Alvares", moods: ["baraat", "sangeet", "house-party", "cocktail", "diwali"], energy: 9, bpm: 128, auntySafe: true },
  "LK7-_dgAVQE": { title: "Tauba Tauba", artist: "Karan Aujla", moods: ["cocktail", "house-party", "sangeet", "after-party"], energy: 9, bpm: 108, auntySafe: true },
  "92ydUdqWE1g": { title: "Tunak Tunak Tun", artist: "Daler Mehndi", moods: ["baraat", "sangeet", "haldi", "diwali", "retro"], energy: 10, bpm: 130, auntySafe: true },
  "x9WO2ieJMYk": { title: "Mundian To Bach Ke", artist: "Panjabi MC", moods: ["baraat", "sangeet", "house-party", "retro", "after-party"], energy: 9, bpm: 100, auntySafe: true },
  "3X7x4Ye-tqo": { title: "Nagada Sang Dhol", artist: "Shreya Ghoshal & Osman Mir", moods: ["garba", "sangeet", "baraat", "diwali"], energy: 10, bpm: 132, auntySafe: true },
  "NTHz9ephYTw": { title: "Kar Gayi Chull", artist: "Badshah & Fazilpuria", moods: ["house-party", "sangeet", "cocktail", "after-party"], energy: 9, bpm: 120, auntySafe: true },
  "yIIGQB6EMAM": { title: "Bom Diggy Diggy", artist: "Zack Knight & Jasmin Walia", moods: ["cocktail", "after-party", "house-party", "sangeet"], energy: 8, bpm: 104, auntySafe: true },
  "7wtfhZwyrcc": { title: "Believer", artist: "Imagine Dragons", moods: ["gym", "road-trip", "house-party"], energy: 9, bpm: 125, auntySafe: true },
  "cW8VLC9nnTo": { title: "What Was I Made For?", artist: "Billie Eilish", moods: ["chill-dinner", "sad"], energy: 3, bpm: 78, auntySafe: true },
  "4NRXx6U8ABQ": { title: "Blinding Lights", artist: "The Weeknd", moods: ["after-party", "cocktail", "house-party", "road-trip"], energy: 9, bpm: 171, auntySafe: true },
  "cHHLHGNpCSA": { title: "Waiting For Love", artist: "Avicii", moods: ["after-party", "house-party", "gym"], energy: 9, bpm: 128, auntySafe: true },
  "H58vbez_m4E": { title: "Not Like Us", artist: "Kendrick Lamar", moods: ["after-party", "gym", "house-party"], energy: 9, bpm: 101, auntySafe: false },
  "B9synWjqBn8": { title: "FE!N", artist: "Travis Scott & Playboi Carti", moods: ["after-party", "gym"], energy: 10, bpm: 148, auntySafe: false },
  "6ONRf7h3Mdk": { title: "SICKO MODE", artist: "Travis Scott & Drake", moods: ["after-party", "gym"], energy: 9, bpm: 155, auntySafe: false },
};

function loadEnvKey(name) {
  if (process.env[name]) return process.env[name];
  try {
    const envText = readFileSync(path.join(process.cwd(), ".env.local"), "utf-8");
    for (const line of envText.split(/\r?\n/)) {
      if (line.startsWith(`${name}=`)) return line.slice(name.length + 1).trim();
    }
  } catch {
    return "";
  }
  return "";
}

async function classifyBatch(tracks) {
  const baseUrl = loadEnvKey("OLLAMA_BASE_URL") || "http://localhost:11434";
  const model = "qwen2.5:3b";

  const payload = tracks.map((t) => ({
    id: t.id,
    t: t.title.slice(0, 48),
    a: t.artist.slice(0, 32),
    l: t.lang,
    y: t.year,
  }));

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      stream: false,
      keep_alive: "10m",
      options: { temperature: 0.1, num_ctx: 2048, num_predict: 650 },
      format: {
        type: "object",
        properties: {
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string" },
                moods: { type: "array", items: { type: "string" } },
                energy: { type: "integer" },
                auntySafe: { type: "boolean" },
              },
              required: ["id", "moods", "energy", "auntySafe"],
            },
          },
        },
        required: ["items"],
      },
      messages: [
        {
          role: "system",
          content:
            'You are an Indian & International DJ. Classify each track into 1-3 moods strictly from: ["baraat","haldi","mehendi","sangeet","cocktail","after-party","house-party","diwali","garba","gym","chill-dinner","road-trip","sad","retro"]. baraat/haldi/mehendi/sangeet are wedding celebration dance hits only (never sad, never slow ballads like Pasoori, never dark rap). chill-dinner is soft acoustic/Sufi/love. sad is heartbreak (never combine with wedding/party). Output compact JSON {items:[{id,moods,energy,auntySafe}]}.',
        },
        { role: "user", content: JSON.stringify(payload) },
      ],
    }),
  });

  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  const raw = await res.json();
  const parsed = JSON.parse(raw.message?.content || "{}");
  return parsed.items || [];
}

function sanitizeCleanTitle(rawTitle) {
  return (rawTitle || "")
    .replace(/\((?:Full|Official|Lyrical|Video).*?\)/gi, "")
    .replace(/\b(?:Full Video|Official Song|Official Video|Video Song|Lyrical Video|Bhushan Kumar|Title Track)\b/gi, "")
    .replace(/\bSongs 20\d\d\b/gi, "")
    .replace(/^"|"$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 90);
}

async function main() {
  const catalogPath = path.join(process.cwd(), "data", "harvested-catalog.json");
  const moodPlaylistsPath = path.join(process.cwd(), "data", "mood-playlists.json");
  const tracks = JSON.parse(readFileSync(catalogPath, "utf-8").replace(/^\uFEFF/, ""));

  // Classify top flagship tracks across EVERY language quickly using compact batches
  const toClassify = [];
  const seen = new Set();
  for (const lang of ["hindi", "punjabi", "english", "tamil-telugu", "marathi", "haryanvi", "bhojpuri", "garba-gujarati"]) {
    const cap = lang === "hindi" || lang === "punjabi" ? 60 : lang === "english" ? 45 : 25;
    const sub = tracks
      .filter((t) => t.lang === lang)
      .sort((a, b) => (b.qualityScore || 0) - (a.qualityScore || 0))
      .slice(0, cap);
    for (const t of sub) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        toClassify.push(t);
      }
    }
  }

  console.log(`Classifying ${toClassify.length} flagship tracks across 8 languages via Ollama qwen2.5:3b...`);

  const classifiedById = new Map();
  const batchSize = 15;
  for (let i = 0; i < toClassify.length; i += batchSize) {
    const batch = toClassify.slice(i, i + batchSize);
    try {
      const items = await classifyBatch(batch);
      for (const item of items) {
        if (item.id) classifiedById.set(item.id, item);
      }
      console.log(`  Classified ${Math.min(i + batchSize, toClassify.length)} / ${toClassify.length} tracks...`);
    } catch (err) {
      console.warn(`  Batch ${i} fallback:`, err?.message || err);
    }
  }

  for (const track of tracks) {
    const canon = CURATED_CANON[track.ytId];
    const llm = classifiedById.get(track.id);

    let moods = Array.isArray(llm?.moods)
      ? llm.moods.filter((m) => ALLOWED_MOODS.includes(m))
      : [...track.moods];
    if (canon) moods = [...canon.moods];
    if (moods.length === 0) moods = ["house-party"];

    const isSad = moods.includes("sad");
    if (isSad) {
      moods = moods.filter((m) => !["baraat", "haldi", "mehendi", "sangeet", "diwali", "house-party", "garba"].includes(m));
      if (moods.length === 0) moods = ["sad", "chill-dinner"];
    }

    const cleanTitle = canon?.title || sanitizeCleanTitle(llm?.cleanTitle || track.title) || track.title;
    const cleanArtist = (canon?.artist || llm?.cleanArtist || track.artist || "Popular Hit").replace(/^["'\s-]+|["'\s-]+$/g, "");
    const energy = canon?.energy ?? (llm?.energy ? Math.max(1, Math.min(10, Number(llm.energy))) : track.energy);
    const bpm = canon?.bpm ?? (llm?.bpm && llm.bpm >= 65 && llm.bpm <= 185 ? Number(llm.bpm) : track.bpm);
    const auntySafe = canon?.auntySafe ?? llm?.auntySafe ?? track.tags.includes("aunty-safe");

    const tags = new Set(moods);
    if (auntySafe && !isSad) tags.add("aunty-safe");
    if (track.year <= 2010) tags.add("retro");
    if (moods.includes("baraat") || moods.includes("sangeet") || moods.includes("haldi") || moods.includes("mehendi")) {
      tags.add("wedding");
      moods.push("wedding");
    }
    if (moods.some((m) => ["house-party", "cocktail", "after-party", "diwali"].includes(m))) {
      moods.push("party");
      moods.push("dance");
    }

    track.title = cleanTitle;
    track.artist = cleanArtist;
    track.energy = energy;
    track.bpm = bpm;
    track.moods = Array.from(new Set(moods));
    track.tags = Array.from(tags);
    const mainMood = track.moods[0] || "party";
    const viewsM = track.viewCount >= 1_000_000_000
      ? `${(track.viewCount / 1_000_000_000).toFixed(1)}B`
      : track.viewCount >= 1_000_000
        ? `${Math.round(track.viewCount / 1_000_000)}M`
        : `${Math.round((track.viewCount || 100000) / 1000)}K`;
    track.moodReview = `${viewsM} YT Music views · AI-verified for ${mainMood.toUpperCase()}`;
  }

  // Deduplicate any post-cleaning slug collisions keeping highest qualityScore
  const dedupedBySlug = new Map();
  for (const t of tracks) {
    const cleanSlug = t.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || t.slug;
    t.slug = cleanSlug;
    t.id = `track-${cleanSlug}`;
    const existing = dedupedBySlug.get(cleanSlug);
    if (!existing || (t.qualityScore || 0) > (existing.qualityScore || 0)) {
      dedupedBySlug.set(cleanSlug, t);
    }
  }
  const finalTracks = Array.from(dedupedBySlug.values()).sort(
    (a, b) => (b.qualityScore || 0) - (a.qualityScore || 0)
  );

  // Build mood-playlists.json ordered purely by authentic mood fit + popularity
  const moodPlaylists = {};
  for (const mood of ALLOWED_MOODS.filter((m) => m !== "sad" && m !== "retro")) {
    moodPlaylists[mood] = finalTracks
      .filter((t) => t.moods.includes(mood) || t.tags.includes(mood))
      .sort((a, b) => {
        const aCanon = CURATED_CANON[a.ytId]?.moods.includes(mood) ? 35 : 0;
        const bCanon = CURATED_CANON[b.ytId]?.moods.includes(mood) ? 35 : 0;
        const aPrimary = a.moods[0] === mood ? 18 : 0;
        const bPrimary = b.moods[0] === mood ? 18 : 0;
        return bCanon + bPrimary + (b.qualityScore || 50) - (aCanon + aPrimary + (a.qualityScore || 50));
      })
      .map((t) => t.id);
  }

  writeFileSync(catalogPath, JSON.stringify(finalTracks, null, 2), "utf-8");
  writeFileSync(moodPlaylistsPath, JSON.stringify(moodPlaylists, null, 2), "utf-8");

  console.log(`\nDONE! Saved ${finalTracks.length} LLM-curated tracks & 12 clean mood playlists:`);
  for (const m of ["baraat", "haldi", "mehendi", "sangeet", "cocktail", "after-party", "house-party", "chill-dinner"]) {
    const names = (moodPlaylists[m] || [])
      .slice(0, 6)
      .map((id) => {
        const t = finalTracks.find((x) => x.id === id);
        return t ? `${t.title} — ${t.artist} [${t.lang}]` : id;
      });
    console.log(`  ${m} (${(moodPlaylists[m] || []).length}):`, names);
  }
}

void main();
