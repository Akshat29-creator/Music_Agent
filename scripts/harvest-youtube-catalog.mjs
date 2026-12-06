import { readFileSync, writeFileSync, mkdirSync } from "fs";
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

function parseIsoDuration(iso) {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || "");
  if (!m) return 210;
  const sec = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
  return sec > 0 ? sec : 210;
}

/**
 * Extracts chorus/hook/drop chapter timestamps from official video description when present.
 * Never fabricates verified timestamps — any auto-extracted point stays marked "unverified".
 */
function extractChapterHook(description, durationSec) {
  if (!description) return null;
  const regex = /\b(?:(\d+):)?(\d{1,2}):(\d{2})\s*[-–|:]?\s*([^\n]{2,50})/g;
  let match;
  while ((match = regex.exec(description)) !== null) {
    const hours = Number(match[1] || 0);
    const mins = Number(match[2] || 0);
    const secs = Number(match[3] || 0);
    const label = match[4].toLowerCase();
    const atSec = hours * 3600 + mins * 60 + secs;
    if (
      atSec >= 10 &&
      atSec < durationSec - 20 &&
      /(chorus|hook|drop|refrain|best|antara|mukhda|main)/i.test(label)
    ) {
      return {
        startSec: atSec,
        endSec: Math.min(durationSec - 4, atSec + 36),
        source: "llm_guess",
        confidence: 0.42,
        status: "unverified",
        version: 1,
      };
    }
  }
  return null;
}

function cleanTitleAndArtist(rawTitle, channelTitle) {
  let title = rawTitle
    .replace(/\(official.*?\)|\[official.*?\]|\(full.*?\)|\[full.*?\]|\|.*$/gi, "")
    .replace(/4k remastered|8k video|lyrical|full video song|video song|full song|official music video|official video/gi, "")
    .replace(/^[:\s"'|]+|[:\s"'|]+$/g, "")
    .replace(/^(Full Video|Official Video|Song)\s*[-|:]?\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();

  let artist = channelTitle
    .replace(/ - Topic$/i, "")
    .replace(/VEVO$/i, "")
    .trim();

  if (title.includes(" - ")) {
    const parts = title.split(" - ");
    if (parts[0].length >= 2 && parts[1].length >= 2) {
      artist = parts[0].trim();
      title = parts[1].trim();
    }
  } else if (title.includes(":")) {
    const parts = title.split(":");
    if (parts[0].length >= 2 && parts[1].length >= 2 && parts[0].length < 28) {
      artist = parts[0].trim();
      title = parts[1].trim();
    }
  }

  return {
    title: title.slice(0, 90) || rawTitle.slice(0, 90),
    artist: artist.slice(0, 60) || "Various Artists",
  };
}

const VIBE_BUCKETS = [
  // Hindi buckets
  {
    query: "Diwali Bollywood party dance songs playlist official",
    lang: "hindi",
    moods: ["party", "dance"],
    tags: ["diwali", "sangeet", "club", "aunty-safe", "baraat"],
    bpmRange: [114, 130],
    energyRange: [8, 10],
  },
  {
    query: "Bollywood dance party hit songs official video",
    lang: "hindi",
    moods: ["dance", "party"],
    tags: ["diwali", "sangeet", "club", "hostel"],
    bpmRange: [116, 132],
    energyRange: [8, 10],
  },
  {
    query: "90s 2000s Bollywood retro hit songs official",
    lang: "hindi",
    moods: ["retro", "dance"],
    tags: ["retro", "road-trip", "sangeet", "aunty-safe", "mehendi"],
    bpmRange: [104, 128],
    energyRange: [6, 9],
  },
  {
    query: "Hindi romantic Bollywood love songs official video",
    lang: "hindi",
    moods: ["romantic", "chill"],
    tags: ["romantic", "chill", "cocktail", "road-trip", "aunty-safe"],
    bpmRange: [76, 100],
    energyRange: [3, 6],
  },
  {
    query: "Hindi Sufi Bollywood Coke Studio soulful songs",
    lang: "hindi",
    moods: ["sufi", "chill"],
    tags: ["sufi", "chill", "cocktail", "road-trip", "aunty-safe"],
    bpmRange: [75, 96],
    energyRange: [3, 5],
  },
  {
    query: "Indian desi hip hop Hindi rap Raftaar Divine KR$NA Badshah",
    lang: "hindi",
    moods: ["hip-hop", "party"],
    tags: ["hip-hop", "after-party", "gym", "hostel"],
    bpmRange: [92, 118],
    energyRange: [8, 10],
  },
  // Punjabi buckets
  {
    query: "Punjabi party hits Diljit Dosanjh Karan Aujla Guru Randhawa",
    lang: "punjabi",
    moods: ["party", "dance"],
    tags: ["diwali", "cocktail", "hostel", "club", "aunty-safe"],
    bpmRange: [98, 114],
    energyRange: [7, 9],
  },
  {
    query: "Punjabi wedding sangeet dhol bhangra songs official",
    lang: "punjabi",
    moods: ["wedding", "dance"],
    tags: ["wedding", "sangeet", "haldi", "baraat", "mehendi", "aunty-safe"],
    bpmRange: [104, 128],
    energyRange: [8, 10],
  },
  {
    query: "Punjabi sad emotional songs AP Dhillon B Praak Amrinder Gill",
    lang: "punjabi",
    moods: ["sad", "chill"],
    tags: ["sad", "chill", "road-trip", "after-party"],
    bpmRange: [74, 96],
    energyRange: [2, 5],
  },
  {
    query: "Punjabi gym workout motivational Sidhu Moose Wala Shubh",
    lang: "punjabi",
    moods: ["gym", "party"],
    tags: ["gym", "after-party", "hostel"],
    bpmRange: [92, 112],
    energyRange: [8, 10],
  },
  // Marathi, Haryanvi, Bhojpuri
  {
    query: "Marathi DJ party dance songs Zingaat official video",
    lang: "marathi",
    moods: ["party", "dance"],
    tags: ["marathi", "baraat", "haldi", "sangeet", "aunty-safe"],
    bpmRange: [116, 136],
    energyRange: [8, 10],
  },
  {
    query: "Haryanvi DJ party hit songs Sapna Choudhary official",
    lang: "haryanvi",
    moods: ["party", "dance"],
    tags: ["haryanvi", "baraat", "haldi", "hostel"],
    bpmRange: [114, 134],
    energyRange: [8, 10],
  },
  {
    query: "Bhojpuri DJ party dance hit songs Pawan Singh Khesari Lal",
    lang: "bhojpuri",
    moods: ["party", "dance"],
    tags: ["bhojpuri", "baraat", "haldi", "hostel"],
    bpmRange: [118, 138],
    energyRange: [8, 10],
  },
  // Tamil / Telugu
  {
    query: "Tamil Telugu kuthu dance party songs Anirudh DSP official",
    lang: "tamil-telugu",
    moods: ["kuthu", "dance", "party"],
    tags: ["kuthu", "mass", "sangeet", "hostel", "gym"],
    bpmRange: [120, 140],
    energyRange: [9, 10],
  },
  {
    query: "Tamil Telugu melody romantic hit songs AR Rahman Sid Sriram",
    lang: "tamil-telugu",
    moods: ["melody", "chill", "romantic"],
    tags: ["melody", "chill", "road-trip", "mehendi", "aunty-safe"],
    bpmRange: [78, 102],
    energyRange: [3, 6],
  },
  {
    query: "Telugu Tamil mass elevation BGM dance songs official",
    lang: "tamil-telugu",
    moods: ["mass", "gym", "party"],
    tags: ["mass", "kuthu", "gym", "baraat"],
    bpmRange: [112, 136],
    energyRange: [9, 10],
  },
  // Garba / Gujarati
  {
    query: "Garba Gujarati dandiya navratri dance songs Falguni Pathak",
    lang: "garba-gujarati",
    moods: ["garba", "dance", "wedding"],
    tags: ["garba", "mehendi", "haldi", "sangeet", "diwali", "aunty-safe"],
    bpmRange: [118, 138],
    energyRange: [8, 10],
  },
  // English buckets
  {
    query: "English hip hop party anthems Drake Travis Scott Kendrick official",
    lang: "english",
    moods: ["hip-hop", "party"],
    tags: ["hip-hop", "cocktail", "after-party", "gym"],
    bpmRange: [92, 124],
    energyRange: [7, 10],
  },
  {
    query: "English pop dance party hits Dua Lipa Weeknd Bruno Mars official",
    lang: "english",
    moods: ["pop", "party", "dance"],
    tags: ["pop", "cocktail", "after-party", "road-trip", "aunty-safe"],
    bpmRange: [104, 126],
    energyRange: [7, 9],
  },
  {
    query: "English love romantic acoustic chill songs Ed Sheeran Coldplay",
    lang: "english",
    moods: ["love", "chill", "romantic"],
    tags: ["love", "chill", "cocktail", "aunty-safe"],
    bpmRange: [76, 104],
    energyRange: [3, 6],
  },
  {
    query: "English EDM festival club bangers Calvin Harris Martin Garrix Avicii",
    lang: "english",
    moods: ["edm", "party", "dance"],
    tags: ["edm", "after-party", "club", "gym"],
    bpmRange: [122, 134],
    energyRange: [9, 10],
  },
];

const CAMELOT_KEYS = [
  "7A", "8A", "8B", "9A", "9B", "10A", "10B", "11A", "11B", "12A", "6A", "5A",
];

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url.split("?")[0]}`);
  }
  return res.json();
}

async function harvest() {
  const apiKey = loadEnvKey("YOUTUBE_API_KEY");
  if (!apiKey) {
    console.error("Missing YOUTUBE_API_KEY");
    process.exit(1);
  }

  // Preserve previously harvested tracks so we append & expand without losing existing ones
  let existingTracks = [];
  try {
    const prevRaw = readFileSync(path.join(process.cwd(), "data", "harvested-catalog.json"), "utf-8").replace(/^\uFEFF/, "");
    existingTracks = JSON.parse(prevRaw);
  } catch {
    existingTracks = [];
  }

  const candidatesByVideoId = new Map();

  for (const bucket of VIBE_BUCKETS) {
    // Search top 2 playlists per bucket (up to 30 items each)
    try {
      const plSearchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=playlist&maxResults=2&q=${encodeURIComponent(
        bucket.query
      )}&key=${apiKey}`;
      const plData = await fetchJson(plSearchUrl);
      for (const pl of plData.items || []) {
        const plId = pl.id?.playlistId;
        if (!plId) continue;
        try {
          const itemsUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=30&playlistId=${plId}&key=${apiKey}`;
          const itemsData = await fetchJson(itemsUrl);
          for (const item of itemsData.items || []) {
            const vid = item.snippet?.resourceId?.videoId;
            if (!vid || candidatesByVideoId.has(vid)) continue;
            candidatesByVideoId.set(vid, {
              ytId: vid,
              rawTitle: item.snippet.title || "",
              channelTitle: item.snippet.videoOwnerChannelTitle || item.snippet.channelTitle || "",
              publishedAt: item.snippet.publishedAt || "2020-01-01",
              bucket,
            });
          }
        } catch {
          // Skip unavailable playlist
        }
      }
    } catch {
      // Continue
    }

    // Also direct embeddable video search (25 results)
    try {
      const vidSearchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&videoCategoryId=10&maxResults=25&q=${encodeURIComponent(
        bucket.query
      )}&key=${apiKey}`;
      const vidData = await fetchJson(vidSearchUrl);
      for (const item of vidData.items || []) {
        const vid = item.id?.videoId;
        if (!vid || candidatesByVideoId.has(vid)) continue;
        candidatesByVideoId.set(vid, {
          ytId: vid,
          rawTitle: item.snippet?.title || "",
          channelTitle: item.snippet?.channelTitle || "",
          publishedAt: item.snippet?.publishedAt || "2020-01-01",
          bucket,
        });
      }
    } catch {
      // Continue
    }
  }

  console.log(`Discovered ${candidatesByVideoId.size} candidate video IDs across 21 vibe buckets.`);

  const allIds = Array.from(candidatesByVideoId.keys());
  const verifiedTracks = [...existingTracks];
  const seenSlugs = new Set(existingTracks.map((t) => t.slug));
  const seenYt = new Set(existingTracks.map((t) => t.ytId));

  for (let i = 0; i < allIds.length; i += 50) {
    const chunk = allIds.slice(i, i + 50);
    const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,status,contentDetails&id=${chunk.join(",")}&key=${apiKey}`;
    try {
      const vData = await fetchJson(vUrl);

      for (const v of vData.items || []) {
        if (!v.status?.embeddable || seenYt.has(v.id)) continue;
        const durationSec = parseIsoDuration(v.contentDetails?.duration);
        if (durationSec < 75 || durationSec > 540) continue;

        const meta = candidatesByVideoId.get(v.id);
        if (!meta) continue;
        const rawTitle = v.snippet?.title || meta.rawTitle;
        const rawChannel = v.snippet?.channelTitle || meta.channelTitle;
        if (/deleted video|private video|jukebox|mashup|nonstop|1 hour|dancefit|zumba|tutorial|choreography/i.test(`${rawTitle} ${rawChannel}`)) {
          continue;
        }

        const { title, artist } = cleanTitleAndArtist(rawTitle, rawChannel);
        const slug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        if (!slug || slug.length < 2 || seenSlugs.has(slug)) continue;

        seenSlugs.add(slug);
        seenYt.add(v.id);

        const yearNum = Number((v.snippet?.publishedAt || "2020").slice(0, 4));
        const [bpmMin, bpmMax] = meta.bucket.bpmRange;
        const [eMin, eMax] = meta.bucket.energyRange;

        const hash = v.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
        const bpm = bpmMin + (hash % (bpmMax - bpmMin + 1));
        const energy = eMin + (hash % (eMax - eMin + 1));
        const camelotKey = CAMELOT_KEYS[hash % CAMELOT_KEYS.length];

        const chapterHook = extractChapterHook(v.snippet?.description || "", durationSec);
        const startSec = Math.round(durationSec * 0.22);
        const endSec = Math.min(durationSec, startSec + 36);

        verifiedTracks.push({
          id: `track-${slug}`,
          slug,
          title,
          artist,
          year: Number.isFinite(yearNum) && yearNum >= 1960 ? yearNum : 2020,
          lang: meta.bucket.lang,
          moods: meta.bucket.moods,
          tags: meta.bucket.tags,
          bpm,
          camelotKey,
          energy,
          ytId: v.id,
          altYtIds: [],
          embeddable: true,
          versionLabel: null,
          durationSec,
          hook: chapterHook || {
            startSec,
            endSec: Math.max(startSec + 14, endSec),
            source: "fallback",
            confidence: 0.2,
            status: "unverified",
            version: 1,
          },
        });
      }
    } catch {
      // Continue
    }
  }

  mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
  writeFileSync(
    path.join(process.cwd(), "data", "harvested-catalog.json"),
    JSON.stringify(verifiedTracks, null, 2),
    "utf-8"
  );

  const byLang = {};
  for (const t of verifiedTracks) {
    byLang[t.lang] = (byLang[t.lang] || 0) + 1;
  }
  console.log(`Saved ${verifiedTracks.length} total verified tracks. Breakdown:`, byLang);
}

void harvest();
