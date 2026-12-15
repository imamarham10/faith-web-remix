/**
 * GA4 event tracking.
 *
 * The event names below are the contract from `team/growth-shareability-plan.md` §0,
 * with one deliberate deviation: where GA4 defines a *recommended* event for the same
 * action (`sign_up`, `login`, `purchase`), we use GA4's name instead of the plan's.
 * Custom names do not populate GA's built-in revenue and user-acquisition reports,
 * and revenue reporting is the whole reason we measure subscriptions.
 *
 * Firing an event here does NOT make it a key event (conversion) — that is a separate
 * toggle in GA4 Admin → Key events. A newly-fired event can take up to 24h to appear
 * in the Admin → Events list.
 *
 * Privacy: params carry content slugs and ids only. Never pass a user's free text
 * (a feeling, a search term, a prayer) and never set a user-scoped `faith` property —
 * that turns pageview data into religious-belief profiling.
 */

export type Plan = "monthly" | "yearly";

/** Plan prices in INR, mirroring PLANS in routes/subscribe.tsx. */
export const PLAN_PRICE_INR: Record<Plan, number> = {
  monthly: 199,
  yearly: 1999,
};

type EventMap = {
  /** GA4 recommended. */
  sign_up: { method: "password" };
  /** GA4 recommended. */
  login: { method: "password" };

  /** Razorpay checkout opened for a plan. Funnel top. */
  subscribe_started: { plan: Plan };
  /**
   * GA4 recommended — populates Total revenue. Stands in for the plan's
   * `subscribe_completed`. Fired only after server-side signature verification.
   */
  purchase: {
    transaction_id: string;
    value: number;
    currency: "INR";
    items: { item_id: Plan; item_name: string; price: number; quantity: 1 }[];
  };
  subscribe_failed: { plan: Plan; reason: string };
  subscribe_cancelled: Record<string, never>;

  /**
   * A scripture chapter was *displayed* — fired once its verses are on screen,
   * not merely when the route was entered, so a failed load does not count.
   * `scripture` is a slug: quran, bhagavad-gita, ramayana-bala-kanda.
   */
  scripture_chapter_open: { scripture: string; chapter: number };
  /**
   * Recitation/narration playback actually started (not merely requested).
   * `verse` is omitted for whole-chapter narration, which has no single verse.
   */
  audio_play: { scripture: string; reference: string; verse?: number };
  bookmark_add: { scripture: string; reference: string };

  /**
   * The landing page's verse-of-the-day action was used. Distinct from
   * `scripture_chapter_open`, which also fires for everyone who reaches a
   * chapter by any other route — without this, a click on the new hero is
   * indistinguishable from any other arrival, and D1 of the
   * activation-retention plan ships unmeasurable.
   */
  daily_verse_open: { reference: string };

  /**
   * GA4 recommended name, per this file's deviation rule. A scripture card was
   * actually handed off — the share sheet accepted it, or the PNG was saved —
   * never merely that the button was pressed.
   *
   * `reference` is a scripture citation ("Quran 2:153"), and on a feelings card
   * it is still the citation, never the emotion slug. A share event that
   * recorded which feeling someone was looking for would be exactly the
   * religious/emotional profiling the header forbids.
   */
  share: {
    surface: "quran_verse" | "gita_verse" | "feeling";
    reference: string;
    method: "web_share" | "download" | "whatsapp";
  };
};

/**
 * Send an event to GA4. No-ops during SSR and whenever gtag is absent — which
 * includes every dev build, since GoogleAnalytics.tsx only loads gtag in PROD.
 */
export function track<K extends keyof EventMap>(name: K, params: EventMap[K]): void {
  if (typeof window === "undefined") return;
  if (typeof window.gtag !== "function") return;
  window.gtag("event", name, params);
}

/**
 * Keys already reported during this page load. Module-level rather than a
 * component ref, so closing and reopening a player — or remounting any other
 * component — does not report the same thing twice. Only ever touched on the
 * client, so an SSR server process cannot leak one visitor's keys to the next.
 */
const reported = new Set<string>();

/** Like `track`, but at most once per `key` for the life of this page load. */
export function trackOnce<K extends keyof EventMap>(
  key: string,
  name: K,
  params: EventMap[K],
): void {
  if (typeof window === "undefined") return;
  if (reported.has(key)) return;
  reported.add(key);
  track(name, params);
}

/** Convenience wrapper so callers don't rebuild the GA4 items array by hand. */
export function trackPurchase(plan: Plan, transactionId: string): void {
  const price = PLAN_PRICE_INR[plan];
  track("purchase", {
    transaction_id: transactionId,
    value: price,
    currency: "INR",
    items: [
      {
        item_id: plan,
        item_name: `Siraat Premium ${plan === "monthly" ? "Monthly" : "Yearly"}`,
        price,
        quantity: 1,
      },
    ],
  });
}
