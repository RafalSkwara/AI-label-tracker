import { getCloudflareContext } from "@opennextjs/cloudflare";
import { DISCLOSURE, type Meta, type VideoJob } from "@/lib/video";

/**
 * YouTube title, description and tags for a song video. Workers AI writes only the creative bits (title tail,
 * a short blurb, hashtags, search tags); the lyrics, AI disclosure and ℗ line are put in by code, so they are exact.
 * Format follows the Kolor Records upload kit (kolor/juz-jade/opis_yt.md in project files).
 */
const MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
type Ai = { run(model: string, input: unknown): Promise<unknown> };
type Draft = { title_tail?: unknown; emoji?: unknown; blurb?: unknown; hashtags?: unknown; tags?: unknown };

/** Lyrics for the description: section tags like [Chorus: …] dropped, one blank line between sections */
export function plainLyrics(text: string): string {
  const out: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (/^\[.*\]$/.test(line) || !line) {
      if (out.length && out[out.length - 1] !== "") out.push("");
      continue;
    }
    out.push(line);
  }
  while (out.at(-1) === "") out.pop();
  return out.join("\n");
}

/** First sung line of the first chorus ("[Chorus…]" / "[Refren…]"), quoted at the top of a Short's description */
function chorusLine(text: string): string {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const i = lines.findIndex((l) => /^\[(chorus|refren|hook)/i.test(l));
  return i < 0 ? "" : lines.slice(i + 1).find((l) => l && !l.startsWith("[")) ?? "";
}

function prompt(pl: boolean) {
  const lang = pl ? "Polish" : "English";
  return `You write YouTube upload texts for a song video. Everything you write is in ${lang}, natural and specific to THIS song, no clichés, no exaggerated hype, no claims that are not in the lyrics.
Return JSON only:
{"title_tail": "2–4 words for SEO after a | in the title, e.g. ${pl ? "\"Piosenka świąteczna 2026\" or \"Nowy polski pop\"" : "\"Pop Punk 2026\""} (empty string if nothing fits)",
 "emoji": "one fitting emoji or empty string",
 "blurb": "1–2 sentences: what the song is about (from the lyrics) and its genre/mood, written for listeners",
 "hashtags": ["3–5 hashtags without spaces, lower case, ${pl ? "Polish words (diacritics allowed)" : "English"}"],
 "tags": ["8–12 search phrases people would type, ${pl ? "Polish" : "English"}, including the artist and the song title"]}`;
}

function parse(v: unknown): Draft {
  if (v && typeof v === "object" && "response" in v) v = (v as { response: unknown }).response;
  if (typeof v !== "string") return (v ?? {}) as Draft;
  const a = v.indexOf("{"), b = v.lastIndexOf("}");
  return a >= 0 && b > a ? (JSON.parse(v.slice(a, b + 1)) as Draft) : {};
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "");
const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => str(x, 60)).filter(Boolean) : []);

export async function aiMeta(job: VideoJob): Promise<Meta> {
  const p = job.params;
  const pl = job.brand === "kolor";
  const song = (p.song ?? job.title).trim();
  const artist = (p.artist ?? "").trim() || (pl ? "Kolor Records" : "Contents May Vary");
  const lyrics = plainLyrics(p.lyrics ?? "");
  const short = job.kind === "short";

  const ai = (getCloudflareContext().env as unknown as { AI?: Ai }).AI;
  if (!ai) throw new Error("AI niedostępne");
  const out = await ai.run(MODEL, {
    messages: [
      { role: "system", content: prompt(pl) },
      { role: "user", content: `Artist: ${artist}\nSong: ${song}\nVideo: ${short ? "YouTube Short (chorus clip)" : job.kind === "music_video" ? "official music video" : "lyric video"}\nYear: ${new Date().getFullYear()}\nLyrics:\n${lyrics.slice(0, 3000) || "(none)"}` },
    ],
    response_format: { type: "json_object" },
    max_tokens: 700,
    temperature: 0.5,
  });
  const d = parse(out);
  const emoji = str(d.emoji, 4);
  const tail = str(d.title_tail, 40);
  const blurb = str(d.blurb, 500);
  const hashtags = list(d.hashtags).map((h) => "#" + h.replace(/^#/, "").replace(/\s+/g, "").toLowerCase()).slice(0, 5);
  const artistTag = "#" + artist.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

  const label = job.kind === "music_video" ? "(Official Video)" : "(Official Lyric Video)";
  const head = `${artist} – ${song}`;
  const title = short
    ? `${head}${emoji ? ` ${emoji}` : ""} #shorts`
    : `${head} ${label}${tail ? ` | ${tail}` : ""}`;

  const year = new Date().getFullYear();
  const owner = pl ? "Kolor Records" : "Contents May Vary";
  const firstChorus = chorusLine(p.lyrics ?? "") || (lyrics.split("\n").find((l) => l) ?? "");
  const parts = short
    ? [`${firstChorus ? `„${firstChorus.replace(/[,.]$/, "")}…” ` : ""}${emoji}`.trim(), `${head}. ${pl ? "Pełny lyric video na kanale." : "Full lyric video on the channel."}`, blurb]
    : [`${head} ${label}${emoji ? ` ${emoji}` : ""}`, blurb];
  if (lyrics) parts.push(`${pl ? "TEKST" : "LYRICS"}\n${lyrics}`);
  parts.push(`${DISCLOSURE[pl ? "kolor" : "cmv"]}\n℗ ${year} ${owner}`);
  parts.push([...new Set([...hashtags, artistTag, ...(short ? ["#shorts"] : [])])].join(" "));
  const description = parts.filter(Boolean).join("\n\n").slice(0, 4900);

  // YouTube caps all tags together at 500 characters
  const tags: string[] = [];
  for (const t of [...new Set([...list(d.tags), artist, song, owner].map((t) => t.toLowerCase()))]) {
    if (tags.join(",").length + t.length + 1 > 480) break;
    tags.push(t);
  }
  return { ...job.meta, title: title.slice(0, 100), description, tags };
}
