import { readFileSync } from "fs";
import path from "path";

const EVAL_PROMPTS = [
  "haldi function, 30 min, high energy",
  "aunties ke liye kuch lagao, thoda retro",
  "slow it down for 3 songs",
  "no more Honey Singh",
  "something like Tunak Tunak but newer",
  "farewell party, 60 people, Punjabi + Bollywood, peaks at 11pm",
  "sangeet night, family + friends, full dance floor",
  "diwali house party, warm to peak energy",
  "hostel corridor 2am jam, nostalgic 2000s",
  "gym PR set, heavy Punjabi hip-hop",
  "road trip highway vibe, chill sing-along",
  "garba night energy, fast rhythmic dance",
  "less Punjabi, more retro Bollywood",
  "more energy, peak now",
  "dedicate the next song to Rahul",
  "wedding baraat entry bangers",
  "chill dinner background groove",
  "thoda aur fast karo, dance floor bhar gaya",
  "90s Bollywood hits only",
  "Punjabi party classics, no sad songs",
  "clean family-friendly songs for elders",
  "afterparty 3am wind down",
  "college fest DJ warm-up set",
  "bhangra workout sprint",
  "mix retro Hindi with modern Punjabi",
];

function loadSeedTracks() {
  const csv = readFileSync(path.join(process.cwd(), "data", "seed.csv"), "utf-8");
  const lines = csv
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.slice(1).map((line) => {
    const [title = "", artist = "", year = "", lang = "", moods = ""] =
      line.split(",");
    const id = `track-${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}`;
    return { id, title, artist, year, lang, moods };
  });
}

async function runEval() {
  const tracks = loadSeedTracks();
  const validIds = new Set(tracks.map((t) => t.id));
  const baseUrl = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL ?? "qwen3:8b-q4_K_M";

  console.log(
    `Evaluating model "${model}" at ${baseUrl} on ${EVAL_PROMPTS.length} prompts...\n`
  );

  let jsonValidCount = 0;
  let zeroHallucinationCount = 0;
  const latenciesMs = [];

  for (let i = 0; i < EVAL_PROMPTS.length; i++) {
    const prompt = EVAL_PROMPTS[i];
    const t0 = performance.now();

    try {
      const res = await fetch(`${baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          stream: false,
          think: false,
          options: { temperature: 0.2, num_ctx: 4096 },
          format: {
            type: "object",
            properties: {
              setName: { type: "string" },
              selectedIds: { type: "array", items: { type: "string" } },
            },
            required: ["setName", "selectedIds"],
          },
          messages: [
            {
              role: "system",
              content:
                "Pick track IDs ONLY from the provided catalog JSON. Never invent IDs.",
            },
            {
              role: "user",
              content: JSON.stringify({ prompt, catalog: tracks }),
            },
          ],
        }),
      });

      const dt = performance.now() - t0;
      latenciesMs.push(dt);
      const data = await res.json();
      const parsed = JSON.parse(data?.message?.content ?? "{}");

      if (Array.isArray(parsed.selectedIds)) {
        jsonValidCount += 1;
        const allExist = parsed.selectedIds.every((id) => validIds.has(id));
        if (allExist && parsed.selectedIds.length > 0) {
          zeroHallucinationCount += 1;
        }
      }
      console.log(`[${i + 1}/25] ${dt.toFixed(0)}ms OK: ${prompt}`);
    } catch (err) {
      console.log(`[${i + 1}/25] FAIL (${String(err)}): ${prompt}`);
    }
  }

  const avgMs =
    latenciesMs.length > 0
      ? latenciesMs.reduce((a, b) => a + b, 0) / latenciesMs.length
      : 0;
  console.log("\n=== EVAL SUMMARY ===");
  console.log(`JSON Valid: ${jsonValidCount}/${EVAL_PROMPTS.length}`);
  console.log(
    `Zero Hallucinated IDs: ${zeroHallucinationCount}/${EVAL_PROMPTS.length}`
  );
  console.log(`Avg Latency: ${avgMs.toFixed(0)}ms`);
}

void runEval();
