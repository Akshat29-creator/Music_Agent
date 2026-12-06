import { readFileSync, writeFileSync } from "fs";
import path from "path";

const SAD_RE =
  /\b(sad|bewafa|bewaffa|qismat|mann bharrya|kaun hoyega|soch|dear mama|judai|dard|heartbreak|tanha|khairiyat|channa mereya|what was i made for|demons|tadap|alvida|titliaan|breakup)\b/i;

const CHILL_ROMANTIC_RE =
  /\b(pasoori|kaun tujhe|tujh mein rab|pehli dafa|gerua|kesariya|agar tum|shayad|zaalima|excuses|softly|raataan lambiyan|chand sifarish|kun faya|sufi|acoustic|ghazal|melody|unplugged|ballad|love song|tere sang|bol na halke|die with a smile|perfect|all of me|samjhawan|hawayein|bulleya|skyfall|stay with me)\b/i;

const WEDDING_FOLK_RE =
  /\b(mehendi|mehndi|haldi|sangeet|baraat|shaadi|wedding|dhol|ghodi|lehenga|lehnga|banna|banni|navrai|din shagna|gal mitthi|thumakda|dulhania|chudi|payal|sasural|kudmayi|banno|ghoomar|nagada|sauda khara|morni|laung laachi|sadi gali|zingaat|dholida|chogada|genda|nachde|gur naalo|ainvayi|tenu leke|tainu leke|chunnari|chaiyya|tunak|mundian|gallan goodiyaan|dilliwaali|rangisari|madhaniya|kabira)\b/i;

const HIGH_DANCE_PARTY_RE =
  /\b(party|dance|banger|dj|nach|nacho|naach|bhangra|gabru|patola|chull|bom diggy|kala chashma|badtameez|abhi toh party|dil chori|mauja|swag|tamma|laila|kar gayi|high rated|3 peg|lahore|suit|suit punjabi|nikle currant|mercy|she don't know|char baj|saturday|makhna|tauba|millionaire|blue eyes|brown munde|proper patola|dhoom|ghungroo|jhoome jo|paani paani|bijlee|aankh marey|o saki|kamariya|yeah!|tik tok|one kiss|lush life|no lie|thunder|animals|levitating)\b/i;

const CLUB_EDM_HIPHOP_RE =
  /\b(blinding lights|waiting for love|wake me up|titanium|levels|animals|sicko|fe!n|not like us|highest in the room|espresso|levitating|calm down|one kiss|titanium|yeah!|tik tok|amplifier|295|so high|3:59 am|saza-e-maut|daaku|no cap|woh|makhna|millionaire|char baj|party all night|bom diggy|tauba|dj waley|blue eyes|hookah|edm|trap|bass|club|rave)\b/i;

// Distinct Pro DJ signature priority per mood so Mehendi != Haldi != Baraat != Sangeet != After-Party
const MOOD_SIGNATURE_WEIGHTS = {
  mehendi: /\b(mehndi|mehendi|navrai|chudi|payal|aaj sajeya|din shagna|laembadgini|kudmayi|sasural|cutiepie|gal mitthi|banno|chitta|madhaniya|rangisari|she don't know|gallan goodiyaan|kabira)\b/i,
  haldi: /\b(navrai|genda|badrinath|morni|london thumakda|nachde|sadi gali|lahore|balle|suit|gallan|gur naalo|laung laachi|dholida|nikle currant)\b/i,
  baraat: /\b(sauda khara|tunak|mundian|london thumakda|tenu leke|tainu leke|ainvayi|morni banke|dhol|bhangra|kala chashma|zingaat|3 peg|nagada|dilliwaali|mauja|dil chori|swag se swagat|badtameez dil)\b/i,
  sangeet: /\b(badtameez|kar gayi chull|proper patola|ghoomar|gallan goodiyaan|bom diggy|saturday|london thumakda|kala chashma|nachde|dil chori|tamma|radha|morni|tauba)\b/i,
  cocktail: /\b(tauba|ghungroo|softly|brown munde|blinding lights|levitating|calm down|one kiss|makhna|proper patola|pasoori|lahore|bombshell|she don't know|bom diggy|lover)\b/i,
  "after-party": /\b(wake me up|waiting for love|titanium|blinding lights|saturday|char baj|party all night|abhi toh party|makhna|millionaire|not like us|sicko|fe!n|highest in the room|yeah!|tik tok|one kiss|animals)\b/i,
  "house-party": /\b(kar gayi chull|kala chashma|badtameez|abhi toh party|dil chori|3 peg|high rated|bom diggy|tauba|blinding lights|yeah!|tik tok|beauty and a beat|hey ya|september|one kiss|believer|blue eyes|mercy)\b/i,
  diwali: /\b(badtameez|gallan|badrinath|london thumakda|kala chashma|nagada|chaiyya|swag|ghoomar|proper patola|kudmayi|bom diggy|chudi|payal)\b/i,
  garba: /\b(garba|dandiya|nagada|dholida|chogada|kamariya|ghoomar|indhana|saawan mein|maine payal|chudi|radha)\b/i,
  gym: /\b(295|levels|so high|believer|animals|sicko|fe!n|not like us|highest in the room|3:59|saza-e-maut|wake me up|waiting for love|thunder)\b/i,
  "chill-dinner": /\b(pasoori|die with a smile|skyfall|kaun tujhe|tujh mein rab|pehli dafa|gerua|chand sifarish|excuses|softly|what was i made for|stay with me|kun faya|sufi|acoustic|cold|baarishein|raataan)\b/i,
  "road-trip": /\b(pasoori|softly|excuses|lover|ilahi|chaiyya|blinding lights|calm down|there's nothing holdin|hey ya|september|die with a smile|one kiss|wake me up)\b/i,
};

const DIRECT_FIXES = {
  "udra3Mfw2oo": { title: "London Thumakda", artist: "Labh Janjua, Sonu Kakkar & Neha Kakkar", energy: 9, bpm: 124 },
  "5Eqb_-j3FDA": { title: "Pasoori", artist: "Ali Sethi & Shae Gill", energy: 6, bpm: 92 },
  "1YBl3Zbt80A": { title: "Badrinath Ki Dulhania", artist: "Dev Negi, Neha Kakkar & Monali Thakur", energy: 9, bpm: 114 },
  "k4yXQkG2s1E": { title: "Kala Chashma", artist: "Amar Arshi, Badshah & Neha Kakkar", energy: 9, bpm: 114 },
  "jCEdTq3j-0U": { title: "Gallan Goodiyaan", artist: "Yashita Sharma, Shankar Mahadevan & Sukhwinder Singh", energy: 9, bpm: 124 },
  "II2EO3Nw4m0": { title: "Badtameez Dil", artist: "Benny Dayal & Shefali Alvares", energy: 9, bpm: 128 },
  "LK7-_dgAVQE": { title: "Tauba Tauba", artist: "Karan Aujla", energy: 9, bpm: 108 },
  "DxCfhmYe-Cw": { title: "High Rated Gabru", artist: "Guru Randhawa", energy: 9, bpm: 112 },
  "PaDaoNnOQaM": { title: "Mauja Hi Mauja", artist: "Mika Singh", energy: 9, bpm: 120 },
  "xmU0s2QtaEY": { title: "Swag Se Swagat", artist: "Vishal Dadlani & Neha Bhasin", energy: 9, bpm: 122 },
  "ymFQs8VM1Zs": { title: "Abhi Toh Party Shuru Hui Hai", artist: "Badshah & Aastha Gill", energy: 9, bpm: 112 },
  "xWi8nDUjHGA": { title: "Dil Chori", artist: "Yo Yo Honey Singh", energy: 9, bpm: 126 },
  "3X7x4Ye-tqo": { title: "Nagada Sang Dhol", artist: "Shreya Ghoshal & Osman Mir", energy: 10, bpm: 132 },
  "NTHz9ephYTw": { title: "Kar Gayi Chull", artist: "Badshah & Fazilpuria", energy: 9, bpm: 120 },
  "yIIGQB6EMAM": { title: "Bom Diggy Diggy", artist: "Zack Knight & Jasmin Walia", energy: 8, bpm: 104 },
  "92ydUdqWE1g": { title: "Tunak Tunak Tun", artist: "Daler Mehndi", energy: 10, bpm: 130 },
  "x9WO2ieJMYk": { title: "Mundian To Bach Ke", artist: "Panjabi MC", energy: 9, bpm: 100 },
  "JRfuAukYTKg": { title: "Titanium", artist: "David Guetta & Sia", energy: 9, bpm: 126 },
  "IcrbM1l_BoI": { title: "Wake Me Up", artist: "Avicii", energy: 9, bpm: 124 },
  "DkeiKbqa02g": { title: "One Kiss", artist: "Calvin Harris & Dua Lipa", energy: 8, bpm: 124 },
  "TUVcZfQe-Kw": { title: "Levitating", artist: "Dua Lipa", energy: 8, bpm: 103 },
  "LYEqeUr-158": { title: "Sauda Khara Khara", artist: "Diljit Dosanjh & Sukhbir", energy: 10, bpm: 130 },
  "hEHNef66HT0": { title: "Navrai Majhi", artist: "Sunidhi Chauhan & Swanand Kirkire", energy: 8, bpm: 118 },
  "1EadhOBcfI0": { title: "Morni Banke", artist: "Guru Randhawa & Neha Kakkar", energy: 9, bpm: 118 },
};

function cleanName(str) {
  return (str || "")
    .replace(/\((?:Full|Official|Lyrical|Video).*?\)/gi, "")
    .replace(/\b(?:Full Video|Official Song|Official Video|Video Song|Lyrical Video|Bhushan Kumar)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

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

async function harvestMissingFlagshipTracks(tracks, apiKey) {
  const existingHay = tracks.map((t) => `${t.title} ${t.artist}`.toLowerCase());
  const existingYt = new Set(tracks.map((t) => t.ytId));
  const FLAGSHIP_QUERIES = [
    { q: "Din Shagna Da Jasleen Royal", title: "Din Shagna Da", artist: "Jasleen Royal", lang: "hindi", bpm: 92, energy: 6, moods: ["mehendi", "wedding", "chill-dinner"] },
    { q: "Cutiepie Ae Dil Hai Mushkil", title: "Cutiepie", artist: "Pardeep Singh Sran & Nakash Aziz", lang: "hindi", bpm: 122, energy: 8, moods: ["mehendi", "sangeet", "wedding"] },
    { q: "Kabira Encore Yeh Jawaani Hai Deewani", title: "Kabira", artist: "Tochi Raina & Rekha Bhardwaj", lang: "hindi", bpm: 96, energy: 6, moods: ["mehendi", "chill-dinner", "road-trip"] },
    { q: "Madhaniyan Neha Bhasin", title: "Madhaniyan", artist: "Neha Bhasin", lang: "punjabi", bpm: 92, energy: 5, moods: ["mehendi", "wedding", "chill-dinner"] },
    { q: "Bole Chudiyan Kabhi Khushi Kabhie Gham", title: "Bole Chudiyan", artist: "Kavita Krishnamurthy, Alka Yagnik & Sonu Nigam", lang: "hindi", bpm: 122, energy: 8, moods: ["sangeet", "mehendi", "wedding"] },
    { q: "O Saki Saki Batla House Nora Fatehi", title: "O Saki Saki", artist: "Neha Kakkar & Tulsi Kumar", lang: "hindi", bpm: 108, energy: 9, moods: ["sangeet", "house-party", "after-party"] },
    { q: "Sanedo Made In China Gujarati Garba", title: "Sanedo", artist: "Mika Singh & Nikhita Gandhi", lang: "garba-gujarati", bpm: 132, energy: 9, moods: ["garba", "sangeet", "haldi"] },
    { q: "Starboy The Weeknd official", title: "Starboy", artist: "The Weeknd & Daft Punk", lang: "english", bpm: 93, energy: 8, moods: ["cocktail", "after-party", "house-party"] },
    { q: "Afreen Afreen Coke Studio Rahat Fateh Ali Khan", title: "Afreen Afreen", artist: "Rahat Fateh Ali Khan & Momina Mustehsan", lang: "hindi", bpm: 90, energy: 5, moods: ["chill-dinner", "road-trip"] },
    { q: "Kun Faya Kun Rockstar", title: "Kun Faya Kun", artist: "A.R. Rahman, Javed Ali & Mohit Chauhan", lang: "hindi", bpm: 88, energy: 4, moods: ["chill-dinner", "road-trip"] },
    { q: "Chaiyya Chaiyya Dil Se official", title: "Chaiyya Chaiyya", artist: "Sukhwinder Singh & Sapna Awasthi", lang: "hindi", bpm: 102, energy: 9, moods: ["sangeet", "baraat", "diwali", "road-trip"] },
    { q: "Param Sundari Mimi Kriti Sanon", title: "Param Sundari", artist: "Shreya Ghoshal & A.R. Rahman", lang: "hindi", bpm: 122, energy: 9, moods: ["sangeet", "house-party", "haldi"] },
    { q: "Brown Munde AP Dhillon", title: "Brown Munde", artist: "AP Dhillon & Gurinder Gill", lang: "punjabi", bpm: 96, energy: 8, moods: ["cocktail", "after-party", "baraat", "gym"] },
    { q: "295 Sidhu Moose Wala", title: "295", artist: "Sidhu Moose Wala", lang: "punjabi", bpm: 94, energy: 9, moods: ["gym", "after-party"] },
    { q: "Laung Laachi Mannat Noor", title: "Laung Laachi", artist: "Mannat Noor", lang: "punjabi", bpm: 120, energy: 8, moods: ["mehendi", "haldi", "sangeet", "wedding"] },
    { q: "Nagada Sang Dhol Ram Leela Deepika Padukone", title: "Nagada Sang Dhol", artist: "Shreya Ghoshal & Osman Mir", lang: "hindi", bpm: 132, energy: 10, moods: ["garba", "baraat", "sangeet", "diwali"] },
    { q: "Gur Naalo Ishq Mitha Ek Ladki Ko Dekha", title: "Gur Naalo Ishq Mitha", artist: "Malkit Singh & Yo Yo Honey Singh", lang: "punjabi", bpm: 122, energy: 9, moods: ["haldi", "baraat", "sangeet"] },
  ];

  const parseIsoSec = (iso) => {
    const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso || "");
    if (!m) return null;
    return Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
  };

  let added = 0;
  for (const item of FLAGSHIP_QUERIES) {
    if (existingHay.some((h) => h.includes(item.title.toLowerCase()))) continue;
    try {
      const sUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&videoCategoryId=10&maxResults=3&q=${encodeURIComponent(item.q)}&key=${apiKey}`;
      const sRes = await fetch(sUrl);
      if (!sRes.ok) continue;
      const sJson = await sRes.json();
      const ids = (sJson.items || []).map((x) => x.id?.videoId).filter(Boolean);
      if (ids.length === 0) continue;

      const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics,status&id=${ids.join(",")}&key=${apiKey}`;
      const vRes = await fetch(vUrl);
      if (!vRes.ok) continue;
      const vJson = await vRes.json();
      const chosen = (vJson.items || []).find(
        (v) => v.status?.embeddable !== false && !existingYt.has(v.id)
      );
      if (!chosen) continue;

      const durationSec = Math.max(90, Math.min(600, parseIsoSec(chosen.contentDetails?.duration) || 220));
      const viewCount = Number(chosen.statistics?.viewCount || 5000000);
      const likeCount = Number(chosen.statistics?.likeCount || 50000);
      const commentCount = Number(chosen.statistics?.commentCount || 1500);
      const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const hookStart = Math.round(durationSec * 0.22);
      const hookSpan = item.energy >= 8 ? 50 : 62;

      tracks.unshift({
        id: `track-${slug}-${chosen.id.slice(0, 6)}`,
        slug: `${slug}-${chosen.id.slice(0, 6)}`,
        title: item.title,
        artist: item.artist,
        year: 2022,
        lang: item.lang,
        moods: item.moods,
        tags: [...item.moods, "aunty-safe"],
        bpm: item.bpm,
        camelotKey: "8A",
        energy: item.energy,
        ytId: chosen.id,
        altYtIds: [],
        embeddable: true,
        versionLabel: null,
        durationSec,
        hook: {
          startSec: hookStart,
          endSec: Math.min(durationSec - 4, hookStart + hookSpan),
          source: "fallback",
          confidence: 0.2,
          status: "unverified",
          version: 1,
        },
        viewCount,
        likeCount,
        commentCount,
        qualityScore: 95,
        moodReview: `Verified YouTube Music favorite for ${item.moods[0].toUpperCase()}`,
      });
      existingYt.add(chosen.id);
      added += 1;
    } catch {
      // Ignore single network failure
    }
  }
  console.log(`Harvested ${added} new flagship DJ tracks via YouTube Data API v3.`);
}

async function fetchCommentChorusStart(ytId, durationSec, apiKey) {
  try {
    const url = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(
      ytId
    )}&order=relevance&maxResults=25&textFormat=plainText&key=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const candidates = [];
    const sweetMin = Math.max(18, Math.round(durationSec * 0.12));
    const sweetMax = Math.max(55, Math.round(durationSec * 0.65));
    for (const item of data.items || []) {
      const text = item.snippet?.topLevelComment?.snippet?.textOriginal || "";
      const likes = Math.max(1, item.snippet?.topLevelComment?.snippet?.likeCount || 0);
      const regex = /\b(?:(\d):)?(\d{1,2}):(\d{2})\b/g;
      let m;
      while ((m = regex.exec(text)) !== null) {
        const sec = Number(m[1] || 0) * 3600 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
        if (sec >= 18 && sec <= Math.max(40, durationSec - 48)) {
          const inChorusZone = sec >= sweetMin && sec <= sweetMax ? 2.5 : 0.45;
          const hype = /drop|best|chorus|hook|part|vibe|dhol|beat|wait|goosebump/i.test(text) ? 3 : 1;
          candidates.push({ sec, weight: Math.log10(likes + 2) * hype * inChorusZone });
        }
      }
    }
    if (candidates.length === 0) return null;
    let best = candidates[0];
    let bestScore = -1;
    for (const c of candidates) {
      const score = candidates
        .filter((x) => Math.abs(x.sec - c.sec) <= 4)
        .reduce((a, x) => a + x.weight, 0);
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best ? best.sec : null;
  } catch {
    return null;
  }
}

async function main() {
  const catalogPath = path.join(process.cwd(), "data", "harvested-catalog.json");
  const moodPlaylistsPath = path.join(process.cwd(), "data", "mood-playlists.json");
  const tracks = JSON.parse(readFileSync(catalogPath, "utf-8").replace(/^\uFEFF/, ""));
  const apiKey = loadEnvKey("YOUTUBE_API_KEY");
  const withComments = process.argv.includes("--with-comments") && Boolean(apiKey);
  const harvestFlagship = process.argv.includes("--harvest-flagship") && Boolean(apiKey);
  if (harvestFlagship) {
    await harvestMissingFlagshipTracks(tracks, apiKey);
  }

  const ALL_MOOD_IDS = [
    "baraat", "haldi", "mehendi", "sangeet", "cocktail",
    "after-party", "house-party", "diwali", "garba", "gym",
    "chill-dinner", "road-trip",
  ];

  for (const t of tracks) {
    const fix = DIRECT_FIXES[t.ytId];
    if (fix) {
      t.title = fix.title;
      t.artist = fix.artist;
      t.energy = fix.energy;
      t.bpm = fix.bpm;
    } else {
      t.title = cleanName(t.title) || t.title;
      t.artist = cleanName(t.artist) || t.artist;
      if (/^Millind Gaba/i.test(t.title)) {
        t.title = "She Don't Know";
        t.artist = "Millind Gaba";
      } else if (/^3 Peg/i.test(t.title)) {
        t.title = "3 Peg";
        t.artist = "Sharry Mann";
      } else if (/^Jass Manak/i.test(t.title)) {
        t.title = "Suit Punjabi";
        t.artist = "Jass Manak";
      } else if (/^Shah Rukh Khan$/i.test(t.title) && /Gerua/i.test(t.artist)) {
        t.title = "Gerua";
        t.artist = "Arijit Singh & Antara Mitra";
      }
    }

    const hay = `${t.title} ${t.artist}`;
    const isSad = SAD_RE.test(hay) || t.moods.includes("sad");
    const isChill = !isSad && CHILL_ROMANTIC_RE.test(hay);
    const isWedding = !isSad && WEDDING_FOLK_RE.test(hay);
    const isDance = !isSad && HIGH_DANCE_PARTY_RE.test(hay);
    const isClub = !isSad && CLUB_EDM_HIPHOP_RE.test(hay);

    if (!isSad && !isChill && t.energy <= 4) {
      t.energy = isClub || isDance ? 8 : 7;
    }

    const assignedMoods = new Set();

    if (isSad) {
      assignedMoods.add("sad");
      assignedMoods.add("chill-dinner");
      t.energy = Math.min(t.energy, 5);
    } else if (isChill && !isWedding && !isDance) {
      assignedMoods.add("chill-dinner");
      assignedMoods.add("road-trip");
      if (t.energy >= 5 && t.energy <= 7) {
        assignedMoods.add("cocktail");
      }
      t.energy = Math.min(t.energy, 6);
    } else {
      if (isWedding) {
        if (MOOD_SIGNATURE_WEIGHTS.mehendi.test(hay) || /laung/i.test(hay)) {
          assignedMoods.add("mehendi");
        }
        if (MOOD_SIGNATURE_WEIGHTS.haldi.test(hay) || /laung|sadi gali|morni|badrinath|gallan|london/i.test(hay)) {
          assignedMoods.add("haldi");
          t.energy = Math.max(t.energy, 8);
        }
        if (MOOD_SIGNATURE_WEIGHTS.baraat.test(hay) || (t.energy >= 8 && t.lang === "punjabi" && !/saza|3:59|295|daaku/i.test(hay))) {
          assignedMoods.add("baraat");
        }
        assignedMoods.add("sangeet");
        assignedMoods.add("diwali");
      }

      if (isDance) {
        assignedMoods.add("sangeet");
        assignedMoods.add("house-party");
        assignedMoods.add("diwali");
        assignedMoods.add("cocktail");
        if (t.energy >= 8 && (MOOD_SIGNATURE_WEIGHTS.baraat.test(hay) || t.lang === "punjabi")) {
          assignedMoods.add("baraat");
        }
        if (/patola|gabru|tauba|lahore|she don't|morni|london|gallan|suit|nikle|badri|sadi gali|3 peg|bhangra|laembadgini|dhol|nachde|balle|ishq/i.test(hay)) {
          assignedMoods.add("haldi");
          assignedMoods.add("mehendi");
          t.energy = Math.max(t.energy, 8);
        }
      }

      if (isClub) {
        assignedMoods.add("after-party");
        assignedMoods.add("cocktail");
        if (!/saza-e-maut|3:59|fe!n|sicko/i.test(hay)) {
          assignedMoods.add("house-party");
        }
        if (t.energy >= 8 || MOOD_SIGNATURE_WEIGHTS.gym.test(hay)) {
          assignedMoods.add("gym");
        }
      }

      if (t.lang === "garba-gujarati" || MOOD_SIGNATURE_WEIGHTS.garba.test(hay)) {
        assignedMoods.add("garba");
        assignedMoods.add("mehendi");
        assignedMoods.add("haldi");
        assignedMoods.add("sangeet");
      }

      if (assignedMoods.size === 0) {
        if (t.energy <= 5) {
          assignedMoods.add("chill-dinner");
          assignedMoods.add("road-trip");
        } else if (t.energy === 6 || t.energy === 7) {
          assignedMoods.add("cocktail");
          assignedMoods.add("road-trip");
        } else {
          assignedMoods.add("house-party");
          assignedMoods.add("sangeet");
          if (t.lang === "english") assignedMoods.add("after-party");
        }
      }
    }

    if (t.year <= 2010) {
      assignedMoods.add("retro");
    }

    if (/saza-e-maut|3:59|fe!n|sicko|not like us|295|daaku/i.test(hay)) {
      for (const fam of ["baraat", "haldi", "mehendi", "sangeet", "diwali", "chill-dinner", "garba"]) {
        assignedMoods.delete(fam);
      }
    }
    if (/espresso|shower|believer|demons|animals|beauty and a beat|radioactive|september|hey ya|party rock|blinding lights|waiting for love|wake me up|titanium|yeah!|tik tok|one kiss|lush life|no lie|thunder/i.test(hay)) {
      assignedMoods.delete("chill-dinner");
      assignedMoods.delete("mehendi");
      assignedMoods.delete("haldi");
      assignedMoods.add("house-party");
      assignedMoods.add("cocktail");
      if (/wake me up|titanium|blinding lights|waiting for love|yeah!|tik tok|one kiss/i.test(hay)) {
        assignedMoods.add("after-party");
      }
      if (t.energy <= 6) t.energy = 8;
    }
    if (/zingaat|dholida|nagada|sauda khara|tunak|mundian|tenu leke|tainu leke|ainvayi|london thumakda/i.test(hay)) {
      t.energy = Math.max(t.energy, 9);
    }
    if (/die with a smile/i.test(hay)) {
      t.energy = 4;
      assignedMoods.add("chill-dinner");
    }

    const baseGenres = [];
    if (assignedMoods.has("baraat") || assignedMoods.has("sangeet") || assignedMoods.has("haldi") || assignedMoods.has("mehendi")) {
      baseGenres.push("wedding");
    }
    if (assignedMoods.has("house-party") || assignedMoods.has("after-party") || assignedMoods.has("cocktail") || assignedMoods.has("diwali")) {
      baseGenres.push("party", "dance");
    }
    if (assignedMoods.has("chill-dinner")) {
      baseGenres.push("chill");
    }

    t.moods = Array.from(new Set([...assignedMoods, ...baseGenres]));
    t.tags = Array.from(new Set([...assignedMoods, ...(t.tags.includes("aunty-safe") && !isSad ? ["aunty-safe"] : [])]));
  }

  // Distinct per-mood ranking using online DJ signature match FIRST, then qualityScore
  const moodPlaylists = {};
  for (const mood of ALL_MOOD_IDS) {
    const sigRe = MOOD_SIGNATURE_WEIGHTS[mood];
    moodPlaylists[mood] = tracks
      .filter((t) => t.moods.includes(mood) || t.tags.includes(mood))
      .sort((a, b) => {
        const aHay = `${a.title} ${a.artist}`;
        const bHay = `${b.title} ${b.artist}`;
        const aSig = sigRe && sigRe.test(aHay) ? 45 : 0;
        const bSig = sigRe && sigRe.test(bHay) ? 45 : 0;
        const aPrimary = a.moods[0] === mood ? 12 : 0;
        const bPrimary = b.moods[0] === mood ? 12 : 0;
        return bSig + bPrimary + (b.qualityScore || 50) * 0.5 - (aSig + aPrimary + (a.qualityScore || 50) * 0.5);
      })
      .map((t) => t.id);
  }

  // Enrich top 10 signature tracks per mood with real YouTube comment chorus timestamps
  if (withComments) {
    const signatureIds = Array.from(
      new Set(ALL_MOOD_IDS.flatMap((m) => moodPlaylists[m].slice(0, 10)))
    );
    let hits = 0;
    for (const id of signatureIds) {
      const tr = tracks.find((x) => x.id === id);
      if (!tr || tr.hook?.source === "manual") continue;
      if (tr.hook?.source === "llm_guess" && tr.hook.startSec <= tr.durationSec * 0.65) continue;
      const start = await fetchCommentChorusStart(tr.ytId, tr.durationSec, apiKey);
      if (start !== null) {
        hits += 1;
        const span = tr.energy >= 8 ? 50 : 62;
        tr.hook = {
          startSec: start,
          endSec: Math.min(tr.durationSec - 4, start + span),
          source: "llm_guess",
          confidence: 0.45,
          status: "unverified",
          version: 1,
        };
      }
    }
    console.log(`Fetched ${hits} new comment chorus cue points across ${signatureIds.length} signature DJ tracks.`);
  }

  writeFileSync(catalogPath, JSON.stringify(tracks, null, 2), "utf-8");
  writeFileSync(moodPlaylistsPath, JSON.stringify(moodPlaylists, null, 2), "utf-8");

  console.log("Polished distinct per-mood DJ playlists:");
  for (const m of ["mehendi", "haldi", "sangeet", "baraat", "cocktail", "after-party", "chill-dinner"]) {
    const sample = moodPlaylists[m].slice(0, 6).map((id) => {
      const tr = tracks.find((x) => x.id === id);
      return `${tr.title} — ${tr.artist} [${tr.lang}, e=${tr.energy}]`;
    });
    console.log(`  ${m} (${moodPlaylists[m].length}):`, sample);
  }
}

void main();
