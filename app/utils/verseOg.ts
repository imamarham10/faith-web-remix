/**
 * Swaps a section's default share image for a page-specific one.
 *
 * ## Why this filters instead of appending
 *
 * Appending a second `og:image` does not override the first — crawlers read
 * multiple `og:image` tags as a gallery and take the earliest as primary, so
 * the generic section image would keep winning and the per-verse card would
 * never be seen. The section defaults have to come out before ours go in.
 */

const APP_URL = "https://www.siraat.website";

type MetaTag = Record<string, string>;

const REPLACED_PROPERTIES = new Set([
  "og:image",
  "og:image:width",
  "og:image:height",
  "og:image:alt",
]);

/**
 * @param base    the section's shared tags (ISLAM_OG_TAGS / HINDU_OG_TAGS)
 * @param ogPath  path under `/og/`, mirroring the page's own path
 * @param alt     alt text describing this specific card
 */
export function withPageOgImage(
  base: readonly MetaTag[],
  ogPath: string,
  alt: string,
): MetaTag[] {
  const img = `${APP_URL}/og/${ogPath}.png`;
  const kept = base.filter(
    (t) =>
      !(t.property && REPLACED_PROPERTIES.has(t.property)) &&
      t.name !== "twitter:image",
  );
  return [
    ...kept,
    { property: "og:image", content: img },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: alt },
    { name: "twitter:image", content: img },
  ];
}
