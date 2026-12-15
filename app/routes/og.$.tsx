import type { LoaderFunctionArgs } from "react-router";
import { renderOgPng, type OgCard, type OgFaith } from "~/lib/og.server";
import { cardAttribution } from "~/components/share/attribution";

/**
 * Per-page Open Graph images, at `/og/<the page's own path>.png`.
 *
 * Mirroring the page path keeps the mapping obvious from either direction and
 * gives every verse its own cache key, so each image is rendered once and then
 * served from the CDN for as long as crawlers keep asking.
 *
 * ## Rights apply here exactly as they do to the share cards
 *
 * This emits a published image containing a translation, so it goes through
 * the same `cardAttribution` allowlist: Pickthall for the Quran rather than the
 * Saheeh International text the page itself shows, and only translators we may
 * republish. A verse with no allowlisted translation falls back to the generic
 * faith image instead of being rendered — never to a different translator.
 */

const APP_URL = "https://www.siraat.website";
const API_BASE = () =>
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

/** A year: these only change when the underlying text does, which is never. */
const CACHE_OK = "public, max-age=0, s-maxage=31536000, immutable";
const CACHE_FALLBACK = "public, max-age=0, s-maxage=600";

function staticFallback(faith: OgFaith) {
  const file =
    faith === "islam" ? "og-islam" : faith === "hindu" ? "og-hindu" : "og-default";
  return new Response(null, {
    status: 302,
    headers: { Location: `${APP_URL}/og/${file}.png`, "Cache-Control": CACHE_FALLBACK },
  });
}

async function quranCard(surahId: string, verseNumber: string): Promise<OgCard | null> {
  const res = await fetch(`${API_BASE()}/api/v1/islam/quran/verse/${surahId}:${verseNumber}`);
  if (!res.ok) return null;
  const json = await res.json();
  const verse = json.data || json;
  if (!verse?.id) return null;
  const t = (verse.translations as { authorName: string; text: string }[] | undefined)?.find(
    (x) => x.authorName === "Pickthall",
  );
  const credit = cardAttribution(t?.authorName);
  if (!t || !credit) return null;
  return {
    faith: "islam",
    quote: t.text,
    reference: `Quran ${verse.surahId}:${verse.verseNumber}`,
    attribution: credit,
  };
}

async function hinduCard(
  slug: string,
  chapterNumber: string,
  verseNumber: string,
): Promise<OgCard | null> {
  const [chRes, textRes] = await Promise.all([
    fetch(`${API_BASE()}/api/v1/hindu/scriptures/texts/${slug}/chapters/${chapterNumber}?lang=en`),
    fetch(`${API_BASE()}/api/v1/hindu/scriptures/texts/${slug}`),
  ]);
  if (!chRes.ok) return null;
  const chapter = (await chRes.json().then((j) => j.data || j)) as {
    verses?: {
      verseNumber: number;
      translations?: { languageCode: string; authorName?: string; text: string }[];
    }[];
  };
  const verse = chapter?.verses?.find((v) => v.verseNumber === Number(verseNumber));
  const en = verse?.translations?.find((x) => x.languageCode === "en");
  const credit = cardAttribution(en?.authorName);
  if (!en || !credit) return null;
  let textName = "Bhagavad Gita";
  try {
    if (textRes.ok) textName = (await textRes.json().then((j) => j.data || j))?.nameEnglish || textName;
  } catch {
    /* keep the default */
  }
  return {
    faith: "hindu",
    quote: en.text,
    reference: `${textName} ${chapterNumber}.${verseNumber}`,
    attribution: credit,
  };
}

export async function loader({ params, request }: LoaderFunctionArgs) {
  const path = (params["*"] || "").replace(/\.png$/, "");
  const parts = path.split("/").filter(Boolean);
  const faith: OgFaith =
    parts[0] === "islam" ? "islam" : parts[0] === "hindu" ? "hindu" : "default";

  let card: OgCard | null = null;
  try {
    if (parts[0] === "islam" && parts[1] === "quran" && parts.length === 4) {
      card = await quranCard(parts[2], parts[3]);
    } else if (parts[0] === "hindu" && parts[1] === "scriptures" && parts.length === 5) {
      card = await hinduCard(parts[2], parts[3], parts[4]);
    }
  } catch {
    card = null;
  }

  if (!card) return staticFallback(faith);

  try {
    const png = await renderOgPng(card, new URL(request.url).origin);
    return new Response(new Uint8Array(png), {
      headers: { "Content-Type": "image/png", "Cache-Control": CACHE_OK },
    });
  } catch {
    // A renderer that throws must not take the page's preview down with it.
    return staticFallback(faith);
  }
}
