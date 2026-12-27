import type { LoaderFunctionArgs } from "react-router";
import {
  CONTENT_LAST_MODIFIED,
  SITEMAP_PRODUCTION_URL,
} from "~/utils/sitemap.server";

// Sitemap index — points at one sub-sitemap per content vertical. See
// app/utils/sitemap.server.ts for why this replaced a single mega-sitemap.
const SUB_SITEMAPS: string[] = [
  "/sitemap-static.xml",
  "/sitemap-quran.xml",
  "/sitemap-hadiths.xml",
  "/sitemap-islam-misc.xml",
  "/sitemap-gita.xml",
  "/sitemap-ramayana.xml",
  "/sitemap-hindu-misc.xml",
];

export async function loader(_args: LoaderFunctionArgs) {
  const entries = SUB_SITEMAPS.map(
    (path) =>
      `  <sitemap>\n    <loc>${SITEMAP_PRODUCTION_URL}${path}</loc>\n    <lastmod>${CONTENT_LAST_MODIFIED}</lastmod>\n  </sitemap>`,
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</sitemapindex>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
