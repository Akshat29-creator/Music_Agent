import { readFileSync, writeFileSync } from "fs";
import path from "path";

const SAD_RE =
  /\b(sad|bewafa|bewaffa|qismat|mann bharrya|kaun hoyega|soch|dear mama|judai|dard|heartbreak|tanha|khairiyat|channa mereya|what was i made for|demons|tadap|alvida|titliaan|breakup)\b/i;

const CHILL_ROMANTIC_RE =
  /\b(pasoori|kaun tujhe|tujh mein rab|pehli dafa|gerua|kesariya|agar tum|shayad|zaalima|excuses|softly|raataan lambiyan|chand sifarish|kun faya|sufi|acoustic|ghazal|melody|unplugged|ballad|love song|tere sang|bol na halke|die with a smile|perfect|all of me|samjhawan|hawayein|bulleya)\b/i;

const WEDDING_FOLK_RE =
  /\b(mehendi|mehndi|haldi|sangeet|baraat|shaadi|wedding|dhol|ghodi|lehenga|banna|banni|navrai|din shagna|gal mitthi|thumakda|dulhania|chudi|payal|sasural|kudmayi|banno|ghoomar|nagada|sauda khara|morni|laung laachi|sadi gali|zingaat|dholida|chogada|genda|nachde|gur naalo|ainvayi|tainu leke|chunnari|chaiyya|tunak|mundian|gallan goodiyaan)\b/i;

const HIGH_DANCE_PARTY_RE =
  /\b(party|dance|banger|dj|nach|nacho|naach|bhangra|gabru|patola|chull|bom diggy|kala chashma|badtameez|abhi toh party|dil chori|mauja|swag|tamma|laila|kar gayi|high rated|3 peg|lahore|suit|suit punjabi|nikle currant|mercy|she don't know|char baj|saturday|makhna|tauba|millionaire|blue eyes|brown munde|proper patola|dhoom|ghungroo|jhoome jo|paani paani|bijlee|aankh marey|o saki|kamariya)\b/i;

const CLUB_EDM_HIPHOP_RE =
  /\b(blinding lights|waiting for love|titanium|levels|animals|sicko|fe!n|not like us|highest in the room|espresso|levitating|calm down|amplifier|295|so high|3:59 am|saza-e-maut|daaku|no cap|woh|makhna|millionaire|char baj|party all night|bom diggy|tauba|dj waley|blue eyes|hookah|edm|trap|bass|club|rave)\b/i;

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
};

function cleanName(str) {
  return (str || "")
    .replace(/\((?:Full|Official|Lyrical|Video).*?\)/gi, "")
    .replace(/\b(?:Full Video|Official Song|Official Video|Video Song|Lyrical Video|Bhushan Kumar)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function main() {
  const catalogPath = path.join(process.cwd(), "data", "harvested-catalog.json");
  const moodPlaylistsPath = path.join(process.cwd(), "data", "mood-playlists.json");
  const tracks = JSON.parse(readFileSync(catalogPath, "utf-8").replace(/^\uFEFF/, ""));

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
      // Fix swapped "Artist Song — Song Title" pattern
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

    // Fix corrupted e=1..2 on upbeat pop/club songs
    if (!isSad && !isChill && t.energy <= 4) {
      t.energy = isClub || isDance ? 8 : 7;
    }

    const assignedMoods = new Set();

    if (isSad) {
      assignedMoods.add("sad");
      assignedMoods.add("chill-dinner");
      t.energy = Math.min(t.energy, 5);
    } else if (isChill && !isWedding && !isDance) {
      // Strictly mellow / acoustic / Sufi songs stay in chill / road-trip / romantic evening
      assignedMoods.add("chill-dinner");
      assignedMoods.add("road-trip");
      if (t.energy >= 5 && t.energy <= 7) {
        assignedMoods.add("cocktail");
      }
      t.energy = Math.min(t.energy, 6);
    } else {
      if (isWedding) {
        if (/mehendi|mehndi|navrai|chudi|payal|aaj sajeya|din shagna|thumakda|laembadgini|kudmayi|sasural|gal mitthi|chand|banno|morni|cutiepie|gallan|badrinath|laung/i.test(hay)) {
          assignedMoods.add("mehendi");
        }
        if (/haldi|navrai|genda|badrinath|gallan|london|morni|suit|balle|nachde|sadi gali|laembadgini|chudi|payal|gur naalo|laung|tauba|she don/i.test(hay)) {
          assignedMoods.add("haldi");
        }
        if (/baraat|dhol|bhangra|sauda khara|london thumakda|gallan|badrinath|kala chashma|badtameez|tunak|mundian|morni|nagada|zingaat|laung|sadi gali|abhi toh party|mauja|dil chori|tainu leke|high rated|3 peg|proper patola|swag/i.test(hay)) {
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
        if (t.energy >= 8 && (/dhol|bhangra|chull|kala|badtameez|swag|dil chori|mauja|high rated|3 peg|tauba|morni|gallan|badrinath|london|zingaat|laung/i.test(hay) || t.lang === "punjabi")) {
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
        if (t.energy >= 8 || /295|levels|so high|believer|sicko|fe!n|not like us|waiting for love|animals/i.test(hay)) {
          assignedMoods.add("gym");
        }
      }

      if (t.lang === "garba-gujarati" || /garba|dandiya|nagada|dholida|chogada|kamariya|ghoomar/i.test(hay)) {
        assignedMoods.add("garba");
        assignedMoods.add("mehendi");
        assignedMoods.add("haldi");
        assignedMoods.add("sangeet");
      }

      // General pop / upbeat track categorization without leaking everywhere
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

    // Never mix sad/dark gangsta rap into joyful family/wedding functions
    if (/saza-e-maut|3:59|fe!n|sicko|not like us|295|daaku/i.test(hay)) {
      for (const fam of ["baraat", "haldi", "mehendi", "sangeet", "diwali", "chill-dinner", "garba"]) {
        assignedMoods.delete(fam);
      }
    }
    if (/espresso|shower|believer|demons|animals|beauty and a beat|radioactive|september|hey ya|party rock|blinding lights|waiting for love/i.test(hay)) {
      assignedMoods.delete("chill-dinner");
      assignedMoods.delete("mehendi");
      assignedMoods.delete("haldi");
      assignedMoods.add("house-party");
      assignedMoods.add("cocktail");
      if (t.energy <= 5) t.energy = 8;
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

  // Recompute clean sorted playlists for all 12 moods
  const moodPlaylists = {};
  for (const mood of ALL_MOOD_IDS) {
    moodPlaylists[mood] = tracks
      .filter((t) => t.moods.includes(mood) || t.tags.includes(mood))
      .sort((a, b) => {
        const aCanon = DIRECT_FIXES[a.ytId] ? 25 : 0;
        const bCanon = DIRECT_FIXES[b.ytId] ? 25 : 0;
        const aPrimary = a.moods[0] === mood ? 15 : 0;
        const bPrimary = b.moods[0] === mood ? 15 : 0;
        return bCanon + bPrimary + (b.qualityScore || 50) - (aCanon + aPrimary + (a.qualityScore || 50));
      })
      .map((t) => t.id);
  }

  writeFileSync(catalogPath, JSON.stringify(tracks, null, 2), "utf-8");
  writeFileSync(moodPlaylistsPath, JSON.stringify(moodPlaylists, null, 2), "utf-8");

  console.log("Polished 12 mood playlists cleanly:");
  for (const m of ALL_MOOD_IDS) {
    const sample = moodPlaylists[m].slice(0, 6).map((id) => {
      const tr = tracks.find((x) => x.id === id);
      return `${tr.title} — ${tr.artist} [${tr.lang}, e=${tr.energy}]`;
    });
    console.log(`  ${m} (${moodPlaylists[m].length}):`, sample);
  }
}

main();
