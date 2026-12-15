import { forwardRef } from "react";

/**
 * The image that gets shared. This is a *rasterisation target*, not a normal
 * component — it is rendered off-screen and snapshotted by `useShareCard`.
 *
 * ## Why everything here is inline-styled with literal hex
 *
 * The output is a PNG that outlives this page and cannot be re-rendered once
 * someone has saved it. Tailwind tokens and theme variables are free to change;
 * a card published last month must not become unreadable because
 * `--color-surface` moved. Font *families* are the deliberate exception — they
 * come from `font-amiri` / `font-devanagari`, because those classes are what we
 * verified rasterise correctly.
 *
 * ## Fonts were verified, not assumed
 *
 * `html-to-image` serialises the DOM into an SVG `foreignObject`; web fonts only
 * survive if their bytes get inlined, and a failure is silent — it falls back to
 * a system font, which for Arabic and Devanagari means wrong glyphs baked into a
 * permanent image. Both scripts were rasterised and visually checked before this
 * shipped: Arabic contextual joining and harakat, Devanagari conjuncts, matras
 * and dandas all render. Re-check with the same method if the font stack moves.
 *
 * ## Attribution is rendered, not metadata
 *
 * `attribution` prints on the card itself rather than in share text or alt text,
 * because the asset is what travels. A card may legitimately show a different
 * translation than the page it came from (the Quran pages show Saheeh
 * International, which we cannot redistribute as an image; cards use Pickthall),
 * and naming the translator is what keeps that honest rather than looking like a
 * bug.
 */

export type ShareCardFaith = "islam" | "hindu";

export interface ShareCardProps {
  faith: ShareCardFaith;
  /** Arabic or Sanskrit. Omitted when the source has no script line. */
  scriptText?: string | null;
  /** Roman transliteration. Dropped first when the card is long. */
  transliteration?: string | null;
  /** The English line. Must be redistributable — see `attribution`. */
  translation: string;
  /**
   * Who translated `translation`. Required, and deliberately not optional: a
   * card with no nameable translator is a card we are not allowed to publish.
   */
  attribution: string;
  /** Human reference, e.g. "Quran 2:153" or "Bhagavad Gita 2.47". */
  reference: string;
  /**
   * The page this verse lives on, printed on the card without its scheme.
   *
   * The card is the thing that travels, and it gets forwarded, screenshotted
   * and re-saved far beyond the share sheet that first sent it. A share-sheet
   * `url` is tappable but survives none of that, so the route back has to be
   * part of the image itself — otherwise every onward hop is a dead end.
   */
  pageUrl: string;
}

const THEME: Record<
  ShareCardFaith,
  { ink: string; muted: string; accent: string; bg: string; panel: string; rule: string }
> = {
  islam: {
    ink: "#14211C",
    muted: "#6B7D75",
    accent: "#1B6B4E",
    bg: "#DCE9E1",
    panel: "#FFFFFF",
    rule: "#DCE8E1",
  },
  hindu: {
    ink: "#241318",
    muted: "#866A70",
    accent: "#6B1F2A",
    bg: "#F2E3D0",
    panel: "#FFFFFF",
    rule: "#EEDFD4",
  },
};

/** CSS width of the card. Rasterised at pixelRatio 2 → a 1080px-wide PNG. */
export const CARD_WIDTH = 540;

export const ShareCard = forwardRef<HTMLDivElement, ShareCardProps>(
  function ShareCard(
    {
      faith,
      scriptText,
      transliteration,
      translation,
      attribution,
      reference,
      pageUrl,
    },
    ref,
  ) {
    const t = THEME[faith];
    const isArabic = faith === "islam";

    return (
      <div
        ref={ref}
        style={{
          width: CARD_WIDTH,
          background: t.bg,
          padding: 28,
          boxSizing: "border-box",
          fontFamily: '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", sans-serif',
        }}
      >
        <div
          style={{
            background: t.panel,
            borderRadius: 20,
            padding: "34px 30px 26px",
            border: `1px solid ${t.rule}`,
            boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
          }}
        >
          {scriptText && (
            <p
              className={isArabic ? "font-amiri" : "font-devanagari"}
              lang={isArabic ? "ar" : "sa"}
              dir={isArabic ? "rtl" : "ltr"}
              style={{
                margin: 0,
                color: t.ink,
                fontSize: isArabic ? 30 : 24,
                lineHeight: isArabic ? 2.05 : 1.85,
                textAlign: "center",
              }}
            >
              {scriptText}
            </p>
          )}

          {transliteration && (
            <p
              style={{
                margin: scriptText ? "18px 0 0" : 0,
                color: t.muted,
                fontSize: 13,
                lineHeight: 1.65,
                fontStyle: "italic",
                textAlign: "center",
              }}
            >
              {transliteration}
            </p>
          )}

          {(scriptText || transliteration) && (
            <div style={{ height: 1, background: t.rule, margin: "24px 0" }} />
          )}

          <p
            style={{
              margin: 0,
              color: t.ink,
              fontSize: 17,
              lineHeight: 1.62,
              fontWeight: 500,
              textAlign: "center",
            }}
          >
            {translation}
          </p>

          <p
            style={{
              margin: "20px 0 0",
              color: t.accent,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.04em",
              textAlign: "center",
            }}
          >
            {reference}
          </p>
          <p
            style={{
              margin: "5px 0 0",
              color: t.muted,
              fontSize: 11,
              textAlign: "center",
            }}
          >
            Translation: {attribution}
          </p>
        </div>

        <p
          style={{
            margin: "16px 0 0",
            color: t.muted,
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.04em",
            textAlign: "center",
            wordBreak: "break-all",
          }}
        >
          {pageUrl.replace(/^https?:\/\/(www\.)?/, "")}
        </p>
      </div>
    );
  },
);
