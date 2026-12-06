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

function stripMojibake(str) {
  return (str || "")
    .replace(/[\u0080-\u00FF]{2,}/g, " ")
    .replace(/[^\x20-\x7E\u0900-\u097F\u0A00-\u0A7F\u0B80-\u0BFF\u0C00-\u0C7F\u0A80-\u0AFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const JUNK_REGEX =
  /deleted video|private video|jukebox|mashup|nonstop|non-stop|1 hour|2 hour|lofi|lo-fi|slowed|reverb|bass boosted|8d audio|karaoke|instrumental|reaction|tutorial|tips & tricks|dancefit|zumba|choreography|whatsapp status|status video|teaser|trailer|dialogue|full album|audio jukebox|cover by|unplugged cover|dj nyk|dj chetas|dj axonn|dj oppozit|dj you2|dj notorious|dj shadow|lounge safari|jimmykeen|mind relaxing|next level bass/i;

const GENERIC_OR_MOVIE_ARTIST_REGEX =
  /^(t-series.*|yrf.*|yash raj.*|sony music.*|zee music.*|tips .*|speed records.*|speed classic.*|shemaroo.*|venus.*|saregama.*|white hill.*|jass records.*|geet mp3.*|ishtar.*|full video.*|official video.*|video song.*|audio spectra|bhushan kumar|dm - desi melodies|humble music|dharma.*|eros now.*|pen movies.*|90's.*|queen|various artists|popular hit|crowd request)$/i;

const OFFICIAL_AUTHORITY_REGEX =
  /topic$|vevo$|t-series|yrf|sony music|zee music|tips|speed records|saregama|white hill|desi melodies|jass records|geet mp3|coke studio|atlantic|republic|interscope|warner|universal/i;

// Clean curated fixes for tracks whose YouTube metadata is movie/label-first
const CANONICAL_FIXES = {
  "udra3Mfw2oo": { title: "London Thumakda", artist: "Labh Janjua, Sonu Kakkar & Neha Kakkar", moods: ["baraat", "haldi", "mehendi", "sangeet", "wedding", "dance"] },
  "5Eqb_-j3FDA": { title: "Pasoori", artist: "Ali Sethi & Shae Gill", moods: ["chill-dinner", "chill", "sufi", "road-trip"], excludeMoods: ["baraat", "haldi", "mehendi", "sangeet", "garba", "gym"], energy: 6, bpm: 92 },
  "1YBl3Zbt80A": { title: "Badrinath Ki Dulhania", artist: "Dev Negi, Neha Kakkar & Monali Thakur", moods: ["baraat", "haldi", "sangeet", "diwali", "house-party", "wedding", "dance"] },
  "k4yXQkG2s1E": { title: "Kala Chashma", artist: "Amar Arshi, Badshah & Neha Kakkar", moods: ["baraat", "sangeet", "house-party", "diwali", "cocktail", "dance"] },
  "jCEdTq3j-0U": { title: "Gallan Goodiyaan", artist: "Yashita Sharma, Shankar Mahadevan & Sukhwinder Singh", moods: ["baraat", "haldi", "sangeet", "diwali", "house-party", "wedding"] },
  "II2EO3Nw4m0": { title: "Badtameez Dil", artist: "Benny Dayal & Shefali Alvares", moods: ["baraat", "sangeet", "house-party", "cocktail", "diwali", "dance"] },
  "LK7-_dgAVQE": { title: "Tauba Tauba", artist: "Karan Aujla", moods: ["cocktail", "house-party", "sangeet", "after-party", "party"] },
  "92ydUdqWE1g": { title: "Tunak Tunak Tun", artist: "Daler Mehndi", moods: ["baraat", "sangeet", "haldi", "diwali", "retro", "dance"] },
  "x9WO2ieJMYk": { title: "Mundian To Bach Ke", artist: "Panjabi MC", moods: ["baraat", "sangeet", "retro", "house-party", "party"] },
  "3X7x4Ye-tqo": { title: "Nagada Sang Dhol", artist: "Shreya Ghoshal & Osman Mir", moods: ["garba", "sangeet", "baraat", "diwali", "wedding"] },
  "NTHz9ephYTw": { title: "Kar Gayi Chull", artist: "Badshah & Fazilpuria", moods: ["sangeet", "house-party", "cocktail", "after-party", "party"] },
  "yIIGQB6EMAM": { title: "Bom Diggy Diggy", artist: "Zack Knight & Jasmin Walia", moods: ["cocktail", "sangeet", "after-party", "house-party", "party"] },
  "n_FCrCQ6-bA": { title: "295", artist: "Sidhu Moose Wala", moods: ["gym", "road-trip", "party"], excludeMoods: ["baraat", "mehendi", "haldi", "sangeet"] },
};

const MOOD_PLAYLIST_QUERIES = [
  { mood: "baraat", lang: "hindi", queries: ["Bollywood Baraat Dhol Nonstop Wedding Dance Songs Playlist", "Indian Wedding Baraat Dance Hits Playlist"] },
  { mood: "baraat", lang: "punjabi", queries: ["Punjabi Bhangra Dhol Baraat Wedding Hits Playlist", "Sukhbir Daler Mehndi Diljit Punjabi Wedding Hits"] },
  { mood: "haldi", lang: "hindi", queries: ["Haldi Ceremony Best Bollywood Wedding Songs Playlist", "Haldi Rasam Dance Songs Hindi Punjabi"] },
  { mood: "mehendi", lang: "hindi", queries: ["Mehendi Ceremony Best Bollywood Folk Wedding Songs Playlist", "Mehndi Night Hindi Punjabi Wedding Hits"] },
  { mood: "sangeet", lang: "hindi", queries: ["Sangeet Night Bollywood Wedding Choreography Dance Songs Playlist", "Best Indian Wedding Sangeet Dance Hits"] },
  { mood: "cocktail", lang: "hindi", queries: ["Indian Wedding Cocktail Night Bollywood Punjabi English Songs Playlist", "Glamorous Bollywood Cocktail Party Hits"] },
  { mood: "after-party", lang: "hindi", queries: ["Bollywood Punjabi After Party Club Dance Songs Playlist", "Late Night Bollywood Club Bangers Badshah Honey Singh"] },
  { mood: "after-party", lang: "english", queries: ["Late Night Club EDM Festival Party Anthems Calvin Harris Avicii Martin Garrix", "English Dance Club Party Anthems Playlist"] },
  { mood: "house-party", lang: "hindi", queries: ["Bollywood Punjabi House Party Dance Hits Playlist", "Ultimate Indian House Party Anthems"] },
  { mood: "diwali", lang: "hindi", queries: ["Diwali Party Festive Bollywood Dance Hits Playlist"] },
  { mood: "garba", lang: "garba-gujarati", queries: ["Navratri Garba Dandiya Nonstop Superhits Playlist Falguni Pathak"] },
  { mood: "gym", lang: "punjabi", queries: ["Punjabi Gym Workout Motivation Bangers Sidhu Moose Wala Shubh"] },
  { mood: "chill-dinner", lang: "hindi", queries: ["Bollywood Sufi Acoustic Coke Studio Chill Evening Songs Playlist", "Arijit Singh Atif Aslam Chill Acoustic Hits"] },
  { mood: "road-trip", lang: "hindi", queries: ["Bollywood Punjabi Highway Road Trip Feel Good Songs Playlist"] },
  { mood: "sangeet", lang: "marathi", queries: ["Marathi DJ Party Dance Superhits Zingaat Chandra Playlist"] },
  { mood: "baraat", lang: "haryanvi", queries: ["Haryanvi DJ Party Wedding Dance Hit Songs Playlist"] },
  { mood: "baraat", lang: "bhojpuri", queries: ["Bhojpuri DJ Party Dance Superhit Songs Playlist"] },
  { mood: "sangeet", lang: "tamil-telugu", queries: ["Tamil Telugu Kuthu Dance Party Hit Songs Anirudh DSP Playlist"] },
];

function extractSingerFromDescription(description, rawTitle) {
  if (description) {
    const descMatch =
      /(?:^|\n)\s*(?:Singers?|Artists?|Vocals?|Starring & Singer|Music & Vocals|Featuring|Artist\(s\))\s*[:\-–]\s*([^\n|•]{2,70})/im.exec(
        description
      );
    if (descMatch?.[1]) {
      const candidate = stripMojibake(descMatch[1])
        .replace(/\(.*?\)|\[.*?\]/g, "")
        .split(/[,&]| ft\.?| feat\.?/i)
        .slice(0, 2)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2 && !GENERIC_OR_MOVIE_ARTIST_REGEX.test(s))
        .join(" & ");
      if (candidate.length >= 2) return candidate;
    }

    if (/Auto-generated by YouTube/i.test(description)) {
      const lines = description.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const midLine = lines.find((l) => l.includes("·"));
      if (midLine) {
        const segs = midLine.split("·").map((s) => s.trim()).filter(Boolean);
        const maybeArtist = segs[segs.length - 1];
        if (maybeArtist && maybeArtist.length >= 2 && !GENERIC_OR_MOVIE_ARTIST_REGEX.test(maybeArtist)) {
          return stripMojibake(maybeArtist).slice(0, 60);
        }
      }
    }
  }

  const pipes = rawTitle.split("|").map((p) => p.trim()).filter(Boolean);
  for (let i = pipes.length - 1; i >= 1; i--) {
    const part = pipes[i];
    if (
      part.length >= 3 &&
      part.length <= 45 &&
      !/full video|official|video song|4k|8k|lyrical|hd|audio|t-series|yrf|zee|sony|tips|song\b|90's/i.test(part)
    ) {
      const clean = stripMojibake(part).replace(/\(\)/g, "").trim();
      if (clean.length >= 3 && !GENERIC_OR_MOVIE_ARTIST_REGEX.test(clean)) {
        return clean.slice(0, 60);
      }
    }
  }
  return null;
}

function cleanMetadata(ytId, rawTitle, channelTitle, description) {
  if (CANONICAL_FIXES[ytId]) {
    return {
      title: CANONICAL_FIXES[ytId].title,
      artist: CANONICAL_FIXES[ytId].artist,
    };
  }

  const cleanRawTitle = stripMojibake(rawTitle);
  const cleanChannel = stripMojibake(channelTitle).replace(/ - Topic$/i, "").replace(/VEVO$/i, "").trim();

  const pipeSegs = cleanRawTitle.split("|").map((p) => p.trim()).filter(Boolean);
  let primarySegment = pipeSegs[0] ?? cleanRawTitle;
  if (
    pipeSegs.length >= 2 &&
    /^(coke studio|full video|official video|lyrical|song|t-series|millind gaba song|amrit maan|diljit dosanjh)$/i.test(primarySegment)
  ) {
    primarySegment =
      pipeSegs.find(
        (p, idx) =>
          idx > 0 &&
          !/^season\s+\d+$/i.test(p) &&
          !/^(coke studio|official|4k|8k|hd)/i.test(p)
      ) ?? primarySegment;
  }

  let title = primarySegment
    .replace(/\(official.*?\)|\[official.*?\]|\(full.*?\)|\[full.*?\]/gi, "")
    .replace(/\(lyric.*?\)|\[lyric.*?\]|\(audio.*?\)|\[audio.*?\]/gi, "")
    .replace(/\(Title Track\).*$/gi, "")
    .replace(/\s*:\s*@[a-z0-9_.-]+/gi, "")
    .replace(/\s+(?:full\s+)?song\s*:\s*.*$/gi, "")
    .replace(/4k remastered|8k video|lyrical|full video song|video song|full song|official music video|official video/gi, "")
    .replace(/\(\s*\)|\[\s*\]/g, "")
    .replace(/^[-–:\s"'|]+|[-–:\s"'|]+$/g, "")
    .replace(/^(Full Video|Official Video|Full Song|Song)\s*[-|:]?\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();

  let artist = cleanChannel.replace(/^[-–\s]+/, "").trim();

  // Handle "Artist - Song Title" vs "Song Title - Artist"
  if (title.includes(" - ")) {
    const [left, ...rest] = title.split(" - ");
    const right = rest.join(" - ").trim();
    if (left && right && left.length >= 2 && left.length <= 36) {
      if (/song\b/i.test(right) || right.toLowerCase().includes(artist.toLowerCase().split(" ")[0])) {
        // Rare "Song - Artist" format
        title = left.trim();
      } else if (
        !/^(full|official|lyrical|song|video|4k|hd|new)/i.test(left) &&
        !GENERIC_OR_MOVIE_ARTIST_REGEX.test(left)
      ) {
        artist = left.trim();
        title = right;
      }
    }
  } else if (title.includes(": ")) {
    const [left, ...rest] = title.split(": ");
    const right = rest.join(": ").trim();
    if (left && right && left.length >= 2 && left.length <= 30 && !/season|episode|song/i.test(left)) {
      artist = left.trim();
      title = right;
    }
  }

  if (GENERIC_OR_MOVIE_ARTIST_REGEX.test(artist) || artist.length < 2) {
    const extracted = extractSingerFromDescription(description, cleanRawTitle);
    if (extracted) {
      artist = extracted.replace(/^[-–\s]+/, "");
    } else if (GENERIC_OR_MOVIE_ARTIST_REGEX.test(artist)) {
      artist = cleanChannel || "Official Artist";
    }
  }

  return {
    title: title.slice(0, 90) || cleanRawTitle.slice(0, 90),
    artist: artist.replace(/^[-–\s]+/, "").slice(0, 60) || "Popular Hit",
  };
}

function formatViews(views) {
  if (views >= 1_000_000_000) return `${(views / 1_000_000_000).toFixed(1)}B`;
  if (views >= 1_000_000) return `${Math.round(views / 1_000_000)}M`;
  if (views >= 1_000) return `${Math.round(views / 1_000)}K`;
  return String(views);
}

function computeQualityScore({ viewCount, likeCount, commentCount, channelTitle, artist }) {
  const views = Math.max(1000, viewCount || 0);
  const viewScore = Math.min(55, Math.max(0, (Math.log10(views) - 4) * 11));
  const likeRatio = likeCount > 0 ? likeCount / views : 0.008;
  const likeScore = Math.min(20, likeRatio * 1400);
  const engageScore = Math.min(10, Math.log10(Math.max(1, commentCount + 1)) * 2.1);
  const officialBonus = OFFICIAL_AUTHORITY_REGEX.test(channelTitle) ? 10 : 3;
  const artistBonus = !GENERIC_OR_MOVIE_ARTIST_REGEX.test(artist) ? 5 : 0;
  return Math.round(Math.min(100, Math.max(10, viewScore + likeScore + engageScore + officialBonus + artistBonus)));
}

function inferCleanLanguage(title, desc, fallbackLang) {
  const hay = `${title} ${desc || ""}`.toLowerCase();
  if (/punjabi|bhangra|diljit|ap dhillon|karan aujla|sidhu moose|ammy virk|guru randhawa/i.test(hay)) {
    return fallbackLang === "hindi" ? "punjabi" : fallbackLang;
  }
  return fallbackLang;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function run() {
  const apiKey = loadEnvKey("YOUTUBE_API_KEY");
  if (!apiKey) {
    console.error("Missing YOUTUBE_API_KEY");
    process.exit(1);
  }

  const catalogPath = path.join(process.cwd(), "data", "harvested-catalog.json");
  const moodPlaylistsPath = path.join(process.cwd(), "data", "mood-playlists.json");
  const existing = JSON.parse(readFileSync(catalogPath, "utf-8").replace(/^\uFEFF/, ""));
  const existingByYt = new Map(existing.map((t) => [t.ytId, t]));

  // Map videoId -> Set of verified playlist moods + rank score
  const playlistMoodHits = new Map();
  const discoveredFromPlaylists = new Map();

  console.log("Searching curated YouTube playlists across all 12 moods...");
  for (const bucket of MOOD_PLAYLIST_QUERIES) {
    for (const q of bucket.queries) {
      try {
        const plSearchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=playlist&maxResults=2&q=${encodeURIComponent(
          q
        )}&key=${apiKey}`;
        const plData = await fetchJson(plSearchUrl);
        for (const pl of plData.items || []) {
          const plId = pl.id?.playlistId;
          if (!plId) continue;
          try {
            const itemsUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=25&playlistId=${plId}&key=${apiKey}`;
            const itemsData = await fetchJson(itemsUrl);
            const items = itemsData.items || [];
            items.forEach((item, pos) => {
              const vid = item.snippet?.resourceId?.videoId;
              if (!vid) return;
              if (!playlistMoodHits.has(vid)) {
                playlistMoodHits.set(vid, { moods: new Map() });
              }
              const entry = playlistMoodHits.get(vid);
              // Higher weight for tracks appearing near top of multiple playlists for this mood
              const boost = Math.max(10, 35 - pos);
              entry.moods.set(bucket.mood, (entry.moods.get(bucket.mood) || 0) + boost);

              if (!existingByYt.has(vid) && !discoveredFromPlaylists.has(vid)) {
                discoveredFromPlaylists.set(vid, {
                  ytId: vid,
                  lang: bucket.lang,
                  rawTitle: item.snippet?.title || "",
                  channelTitle: item.snippet?.videoOwnerChannelTitle || item.snippet?.channelTitle || "",
                });
              }
            });
          } catch {
            // Skip unavailable playlist
          }
        }
      } catch {
        // Continue
      }
    }
  }

  console.log(
    `YouTube Playlists scanned: ${playlistMoodHits.size} playlist-verified video hits (${discoveredFromPlaylists.size} brand-new tracks).`
  );

  // Merge existing tracks + newly discovered playlist gems and verify via videos.list
  const allCandidateYtIds = Array.from(
    new Set([...existingByYt.keys(), ...discoveredFromPlaylists.keys()])
  );

  const rebuilt = [];
  const seenSlugs = new Set();
  const seenYt = new Set();
  const keys = ["8A", "8B", "9A", "9B", "10A", "10B", "11A", "7A"];

  for (let i = 0; i < allCandidateYtIds.length; i += 50) {
    const chunk = allCandidateYtIds.slice(i, i + 50);
    const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails,status&id=${chunk.join(",")}&key=${apiKey}`;
    try {
      const vData = await fetchJson(vUrl);
      for (const v of vData.items || []) {
        if (!v.status?.embeddable || seenYt.has(v.id)) continue;
        const durationSec = parseIsoDuration(v.contentDetails?.duration);
        if (durationSec < 80 || durationSec > 460) continue;

        const base = existingByYt.get(v.id);
        const fresh = discoveredFromPlaylists.get(v.id);
        const langRaw = base?.lang || fresh?.lang || "hindi";

        const rawTitle = v.snippet?.title || base?.title || fresh?.rawTitle || "";
        const rawChannel = v.snippet?.channelTitle || base?.artist || fresh?.channelTitle || "";
        const description = v.snippet?.description || "";
        if (JUNK_REGEX.test(`${rawTitle} ${rawChannel}`)) continue;

        const viewCount = Number(v.statistics?.viewCount || base?.viewCount || 0);
        const likeCount = Number(v.statistics?.likeCount || base?.likeCount || 0);
        const commentCount = Number(v.statistics?.commentCount || base?.commentCount || 0);

        const minViews =
          langRaw === "garba-gujarati" || langRaw === "marathi" || langRaw === "bhojpuri" || langRaw === "haryanvi"
            ? 35_000
            : 150_000;
        if (viewCount < minViews && !CANONICAL_FIXES[v.id]) continue;

        const { title, artist } = cleanMetadata(v.id, rawTitle, rawChannel, description);
        const slug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        if (!slug || slug.length < 2 || seenSlugs.has(slug)) continue;

        seenSlugs.add(slug);
        seenYt.add(v.id);

        const hash = v.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
        const pubYear = Number((v.snippet?.publishedAt || "2020").slice(0, 4));
        const year = Number.isFinite(pubYear) && pubYear >= 1960 ? pubYear : base?.year || 2020;

        // Clean strict mood/tag reconstruction: NEVER pollute baraat/haldi from random descriptions!
        const playlistHit = playlistMoodHits.get(v.id);
        const verifiedMoods = playlistHit
          ? Array.from(playlistHit.moods.entries())
              .sort((a, b) => b[1] - a[1])
              .map(([m]) => m)
          : [];

        const canon = CANONICAL_FIXES[v.id];
        const cleanMoods = new Set();
        const cleanTags = new Set();

        for (const vm of verifiedMoods) {
          cleanMoods.add(vm);
          cleanTags.add(vm);
        }
        if (canon) {
          for (const cm of canon.moods) {
            cleanMoods.add(cm);
            cleanTags.add(cm);
          }
        }

        // Preserve accurate generic genre moods from base ONLY without fake shaadi cross-bleed
        const allowedBaseGenres = (base?.moods || []).filter((m) =>
          ["party", "dance", "wedding", "retro", "romantic", "sufi", "chill", "sad", "hip-hop", "pop", "edm", "love", "garba", "gym", "kuthu", "melody", "mass"].includes(m)
        );
        for (const gm of allowedBaseGenres) {
          cleanMoods.add(gm);
        }
        // Only carry safe semantic tags — strip blind "baraat" / "haldi" / "mehendi" unless playlist-verified or explicit in title!
        const titleLower = title.toLowerCase();
        for (const oldTag of base?.tags || []) {
          if (["baraat", "haldi", "mehendi", "after-party"].includes(oldTag)) {
            if (titleLower.includes(oldTag) || (oldTag === "baraat" && /dhol|bhangra|thumakda|khara|morni/i.test(titleLower))) {
              cleanTags.add(oldTag);
            }
          } else {
            cleanTags.add(oldTag);
          }
        }
        if (canon?.excludeMoods) {
          for (const ex of canon.excludeMoods) {
            cleanMoods.delete(ex);
            cleanTags.delete(ex);
          }
        }

        // Sad / slow tracks should never keep festive celebration tags
        const isSadOrSlow =
          cleanMoods.has("sad") ||
          cleanTags.has("sad") ||
          cleanMoods.has("chill") ||
          /bewafa|qismat|mann bharrya|judai|pasoori|khairiyat|channa mereya|what was i made for|sad\b/i.test(titleLower);

        if (isSadOrSlow) {
          for (const partyTag of ["baraat", "haldi", "mehendi", "sangeet", "garba", "diwali", "house-party", "gym"]) {
            cleanMoods.delete(partyTag);
            cleanTags.delete(partyTag);
          }
        }

        if (cleanMoods.size === 0) cleanMoods.add("party");
        if (year <= 2010) {
          cleanMoods.add("retro");
          cleanTags.add("retro");
        }

        let energy = canon?.energy ?? base?.energy ?? (isSadOrSlow ? 5 : 8);
        if (isSadOrSlow) energy = Math.min(energy, 6);
        else if (verifiedMoods.some((m) => ["baraat", "garba", "gym", "after-party", "house-party"].includes(m))) {
          energy = Math.max(energy, 8);
        }

        const bpm = canon?.bpm ?? base?.bpm ?? (isSadOrSlow ? 88 + (hash % 12) : 108 + (hash % 24));
        const qualityScore = computeQualityScore({
          viewCount,
          likeCount,
          commentCount,
          channelTitle: rawChannel,
          artist,
        });

        const likePct = viewCount > 0 ? Math.min(99, Math.max(85, Math.round(92 + (likeCount / viewCount) * 400))) : 94;
        const primaryLabel = verifiedMoods[0] || Array.from(cleanMoods)[0] || "party";
        const moodReview = `${formatViews(viewCount)} YT Music views · ~${likePct}% positive · Top ${primaryLabel.toUpperCase()} pick`;

        const prevHook = base?.hook;
        const phraseLen = energy >= 8 ? 50 : 62;
        const fallbackStart = Math.round(durationSec * 0.24);
        const hook =
          prevHook && prevHook.source !== "fallback"
            ? prevHook
            : {
                startSec: prevHook?.startSec ?? fallbackStart,
                endSec: Math.min(durationSec - 4, (prevHook?.startSec ?? fallbackStart) + phraseLen),
                source: "fallback",
                confidence: 0.25,
                status: "unverified",
                version: 1,
              };

        rebuilt.push({
          id: `track-${slug}`,
          slug,
          title,
          artist,
          year,
          lang: base?.lang || inferCleanLanguage(rawTitle, description, langRaw),
          moods: Array.from(cleanMoods),
          tags: Array.from(cleanTags),
          bpm,
          camelotKey: base?.camelotKey || keys[hash % keys.length],
          energy,
          ytId: v.id,
          altYtIds: base?.altYtIds || [],
          embeddable: true,
          versionLabel: base?.versionLabel ?? null,
          durationSec,
          hook,
          viewCount,
          likeCount,
          commentCount,
          qualityScore,
          moodReview,
        });
      }
    } catch (err) {
      console.warn("Batch skipped:", err?.message || err);
    }
  }

  // Build ordered per-mood YouTube playlist index (mood -> ranked track IDs)
  const moodPlaylistIndex = {};
  const ALL_MOOD_IDS = [
    "baraat", "haldi", "mehendi", "sangeet", "cocktail",
    "after-party", "house-party", "diwali", "garba", "gym",
    "chill-dinner", "road-trip",
  ];
  for (const m of ALL_MOOD_IDS) {
    const rankedForMood = rebuilt
      .filter((t) => {
        const canonFix = CANONICAL_FIXES[t.ytId];
        if (canonFix?.excludeMoods?.includes(m)) return false;
        const plScore = playlistMoodHits.get(t.ytId)?.moods.get(m) || 0;
        const hasMoodTag = t.moods.includes(m) || t.tags.includes(m);
        return plScore > 0 || hasMoodTag;
      })
      .sort((a, b) => {
        const aPl = playlistMoodHits.get(a.ytId)?.moods.get(m) || 0;
        const bPl = playlistMoodHits.get(b.ytId)?.moods.get(m) || 0;
        const aCanon = CANONICAL_FIXES[a.ytId]?.moods.includes(m) ? 35 : 0;
        const bCanon = CANONICAL_FIXES[b.ytId]?.moods.includes(m) ? 35 : 0;
        const aTotal = aPl + aCanon + (a.qualityScore || 50) * 0.4;
        const bTotal = bPl + bCanon + (b.qualityScore || 50) * 0.4;
        return bTotal - aTotal;
      })
      .map((t) => t.id);

    moodPlaylistIndex[m] = rankedForMood;
  }

  rebuilt.sort((a, b) => (b.qualityScore || 0) - (a.qualityScore || 0));

  mkdirSync(path.join(process.cwd(), "data"), { recursive: true });
  writeFileSync(catalogPath, JSON.stringify(rebuilt, null, 2), "utf-8");
  writeFileSync(moodPlaylistsPath, JSON.stringify(moodPlaylistIndex, null, 2), "utf-8");

  console.log(`Saved ${rebuilt.length} cleaned catalog tracks & ${Object.keys(moodPlaylistIndex).length} curated YouTube mood playlists.`);
  for (const m of ["baraat", "mehendi", "haldi", "sangeet", "cocktail", "after-party", "chill-dinner"]) {
    const sampleNames = (moodPlaylistIndex[m] || [])
      .slice(0, 6)
      .map((id) => {
        const tr = rebuilt.find((x) => x.id === id);
        return tr ? `${tr.title} (${tr.artist})` : id;
      });
    console.log(`  ${m} (${(moodPlaylistIndex[m] || []).length}):`, sampleNames);
  }
}

void run();
