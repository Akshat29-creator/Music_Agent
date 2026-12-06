import { PARTY_SONG_LISTS } from "@/lib/themes/mood-themes";

export type SeoLaneDefinition = (typeof PARTY_SONG_LISTS)[number];

export const SEO_LANES = PARTY_SONG_LISTS;
