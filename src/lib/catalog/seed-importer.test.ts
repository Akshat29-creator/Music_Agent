import { readFileSync } from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { importSeedCatalog, matchesLane, queryCatalog } from "@/lib/db/catalog-repo";
import { parseIso8601Duration } from "@/lib/youtube/data-api";
import { parseSeedCsv } from "./seed-importer";

describe("parseSeedCsv and lane matching", () => {
  it("parses all 12 songs from data/seed.csv without fabricating hook timestamps", () => {
    const csv = readFileSync(path.join(process.cwd(), "data", "seed.csv"), "utf-8");
    const { tracks, hooks } = parseSeedCsv(csv);

    expect(tracks.length).toBe(12);
    expect(hooks.length).toBe(0);
    for (const track of tracks) {
      expect(track.hook.source).toBe("fallback");
      expect(track.hook.status).toBe("unverified");
    }
  });

  it("queries language x mood lanes and diwali union correctly", () => {
    const csv = readFileSync(path.join(process.cwd(), "data", "seed.csv"), "utf-8");
    const { tracks } = parseSeedCsv(csv);

    const punjabiParty = tracks.filter((t) => matchesLane(t, "punjabi:party"));
    expect(punjabiParty.length).toBeGreaterThanOrEqual(6);
    expect(punjabiParty.every((t) => t.lang === "punjabi")).toBe(true);

    const hindiRetro = tracks.filter((t) => matchesLane(t, "hindi:retro"));
    expect(hindiRetro.some((t) => t.title === "Chaiyya Chaiyya")).toBe(true);

    const diwali = tracks.filter((t) => matchesLane(t, "diwali"));
    expect(diwali.some((t) => t.lang === "punjabi")).toBe(true);
    expect(diwali.some((t) => t.lang === "hindi")).toBe(true);
  });

  it("parses YouTube ISO-8601 durations", () => {
    expect(parseIso8601Duration("PT3M35S")).toBe(215);
    expect(parseIso8601Duration("PT1H2M5S")).toBe(3725);
    expect(parseIso8601Duration("invalid")).toBeNull();
  });

  it("queries mood playlists with preserved harvested hooks and distinct headliners", async () => {
    const imp = await importSeedCatalog();
    expect(imp.importedCount).toBeGreaterThan(1000);

    const mehendi = await queryCatalog({ mood: "mehendi" });
    const baraat = await queryCatalog({ mood: "baraat" });
    const afterParty = await queryCatalog({ mood: "after-party" });
    const sangeet = await queryCatalog({ mood: "sangeet" });

    expect(mehendi.length).toBeGreaterThan(0);
    expect(baraat.length).toBeGreaterThan(0);
    expect(afterParty.length).toBeGreaterThan(0);

    expect(mehendi[0]?.id).not.toBe(baraat[0]?.id);
    expect(baraat[0]?.id).not.toBe(afterParty[0]?.id);

    const anyCommentHooks = [
      ...mehendi.slice(0, 15),
      ...baraat.slice(0, 15),
      ...afterParty.slice(0, 15),
      ...sangeet,
    ].some((t) => t.hook.source === "llm_guess");
    expect(anyCommentHooks).toBe(true);
  });
});
