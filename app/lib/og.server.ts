import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

/**
 * Open Graph card rendering.
 *
 * ## Why this card is Latin-only, on purpose
 *
 * Satori has no complex-script shaping: it measures a string by summing each
 * letter's isolated advance width, so Arabic never joins and Devanagari never
 * forms conjuncts. The failure is silent — it emits a plausible-looking image
 * with wrong glyphs — and an OG image is cached by crawlers for a long time
 * and shown beside our name. Rendering scripture wrong is worse than not
 * rendering it, so these cards carry the English translation and the citation
 * and leave the script to the page itself.
 *
 * The in-app share cards (`app/components/share/`) are the opposite case: they
 * rasterise through a real browser, which does shape correctly, which is why
 * they *do* show Arabic and Devanagari.
 *
 * ## Fonts
 *
 * Satori reads ttf, otf and woff — **not woff2**. The `@fontsource-variable`
 * packages the site itself uses ship woff2 only, so the static `@fontsource`
 * builds are vendored into `public/fonts/` and fetched over the deployment's
 * own origin. Fetching beats bundling here because a Vite SSR build gives no
 * stable filesystem path to node_modules inside the serverless function.
 */

const FONT_FILES = [
  { file: "jakarta-500.woff", name: "Jakarta", weight: 500 as const },
  { file: "jakarta-700.woff", name: "Jakarta", weight: 700 as const },
  { file: "playfair-600.woff", name: "Playfair", weight: 600 as const },
];

type LoadedFont = {
  name: string;
  data: ArrayBuffer;
  weight: 500 | 700 | 600;
  style: "normal";
};

let fontCache: Promise<LoadedFont[]> | null = null;

/** Loaded once per warm instance; three small woffs, ~60KB total. */
function loadFonts(origin: string): Promise<LoadedFont[]> {
  fontCache ??= Promise.all(
    FONT_FILES.map(async ({ file, name, weight }) => {
      const res = await fetch(new URL(`/fonts/${file}`, origin));
      if (!res.ok) throw new Error(`font ${file} -> ${res.status}`);
      return {
        name,
        data: await res.arrayBuffer(),
        weight,
        style: "normal" as const,
      };
    }),
  );
  return fontCache;
}

export type OgFaith = "islam" | "hindu" | "default";

const THEME: Record<OgFaith, { bg: string; ink: string; muted: string; accent: string }> = {
  islam: { bg: "#F3F7F4", ink: "#14211C", muted: "#6B7D75", accent: "#1B6B4E" },
  hindu: { bg: "#FBF6EC", ink: "#241318", muted: "#866A70", accent: "#6B1F2A" },
  default: { bg: "#F5F2ED", ink: "#1A1D23", muted: "#6B7280", accent: "#1B6B4E" },
};

export interface OgCard {
  faith: OgFaith;
  /** The English line. Trimmed to fit rather than overflowing the canvas. */
  quote: string;
  /** e.g. "Quran 2:153" */
  reference: string;
  /** e.g. "Pickthall". Omitted when we have no nameable translator. */
  attribution?: string;
}

/**
 * Longest quote the card can hold at the larger size before it stops fitting.
 * Satori does not reflow-and-shrink, so the size is picked from the length and
 * anything past the cap is cut at a word boundary with an ellipsis.
 */
function fit(quote: string): { text: string; size: number } {
  const clean = quote.replace(/\s+/g, " ").trim();
  if (clean.length <= 150) return { text: clean, size: 46 };
  if (clean.length <= 260) return { text: clean, size: 36 };
  const cut = clean.slice(0, 257);
  const at = cut.lastIndexOf(" ");
  return { text: `${(at > 200 ? cut.slice(0, at) : cut).trim()}…`, size: 36 };
}

export async function renderOgPng(card: OgCard, origin: string): Promise<Buffer> {
  const t = THEME[card.faith];
  const { text, size } = fit(card.quote);

  // Satori is not a browser: every div is a flex container, text only wraps
  // inside a bounded box, and `justifyContent` on the root proved unreliable
  // once children had intrinsic heights. So the quote block gets an explicit
  // width and the wordmark is positioned absolutely rather than relying on
  // the main column to push it down — the quote's height varies per verse and
  // must not be able to move it.
  const W = 1200;
  const H = 630;
  const PAD_X = 84;
  const CONTENT_W = W - PAD_X * 2;

  const div = (style: Record<string, unknown>, children: unknown) => ({
    type: "div",
    props: { style: { display: "flex", ...style }, children },
  });

  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          position: "relative",
          width: W,
          height: H,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: t.bg,
          padding: `0 ${PAD_X}px`,
          fontFamily: "Jakarta",
        },
        children: [
          div(
            { width: 64, height: 5, borderRadius: 3, background: t.accent, marginBottom: 38 },
            [],
          ),
          div(
            {
              width: CONTENT_W,
              fontFamily: "Playfair",
              fontWeight: 600,
              fontSize: size,
              lineHeight: 1.35,
              color: t.ink,
              letterSpacing: "-0.01em",
            },
            text,
          ),
          div({ width: CONTENT_W, marginTop: 34, alignItems: "baseline", gap: 14 }, [
            div(
              { fontWeight: 700, fontSize: 26, color: t.accent, letterSpacing: "0.02em" },
              card.reference,
            ),
            card.attribution
              ? div({ fontSize: 20, color: t.muted }, `· ${card.attribution}`)
              : null,
          ].filter(Boolean)),
          div(
            {
              position: "absolute",
              bottom: 52,
              left: PAD_X,
              fontSize: 20,
              fontWeight: 700,
              color: t.muted,
              letterSpacing: "0.1em",
            },
            "SIRAAT.WEBSITE",
          ),
        ],
      },
    } as never,
    { width: W, height: H, fonts: await loadFonts(origin) },
  );

  return Buffer.from(
    new Resvg(svg, { fitTo: { mode: "width", value: W } }).render().asPng(),
  );
}
