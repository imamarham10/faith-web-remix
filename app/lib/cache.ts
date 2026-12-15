import { data } from "react-router";

/**
 * Shared CDN cache policies for SSR documents.
 *
 * ## Why these pages are cacheable at all
 *
 * Every loader in this app is anonymous: none reads a cookie or a request
 * header, and auth lives entirely in `localStorage` (see `AuthContext`). Two
 * different visitors therefore receive byte-identical HTML, so a shared CDN
 * cache cannot leak one person's view to another. If a loader ever starts
 * reading the request, revisit this file before trusting it.
 *
 * ## Why the policy depends on whether the loader succeeded
 *
 * Content loaders here fail *soft* — a dead API returns `{ verse: null }` with
 * a 200, which renders a friendly "not found" card. Caching that for a day
 * would turn a thirty-second upstream blip into thousands of pages that claim
 * our own scripture does not exist, for a day, to Googlebot included. So the
 * long policy is only ever attached to a response that actually carries data;
 * a soft failure is marked uncacheable and retried by the next visitor.
 *
 * `s-maxage` targets shared caches only — browsers still revalidate, so a
 * reader never holds a stale page locally.
 */

/** Scripture and other content that changes only when we change it. */
export const CACHE_CONTENT =
  "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800";

/** Pages whose content rotates once a day (day-of-year picks, hijri date). */
export const CACHE_DAILY =
  "public, max-age=0, s-maxage=600, stale-while-revalidate=3600";

/** A soft failure, or anything we must not let a CDN hold onto. */
export const CACHE_NONE = "public, max-age=0, must-revalidate";

/**
 * Wraps a loader's return value with the right `Cache-Control`.
 *
 * `ok` is the loader's own judgement that it got real data — pass the same
 * condition the component uses to decide between content and its empty state.
 */
export function cacheable<T>(value: T, ok: boolean, policy = CACHE_CONTENT) {
  return data(value, {
    headers: { "Cache-Control": ok ? policy : CACHE_NONE },
  });
}

/**
 * Route `headers` export. React Router drops loader headers from the document
 * response unless a route asks for them, so every route using {@link cacheable}
 * needs `export const headers = cacheHeaders`.
 */
export function cacheHeaders({ loaderHeaders }: { loaderHeaders: Headers }) {
  return loaderHeaders;
}
