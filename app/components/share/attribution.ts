/**
 * Which translations we are allowed to bake into a shareable image.
 *
 * ## Why an allowlist and not "has an author"
 *
 * A card is a permanent, redistributable copy that leaves the site and cannot
 * be withdrawn. Rendering a copyrighted translation on a page we control is one
 * thing; publishing it as an image is another. So the question a card must
 * answer is not "is this attributed?" but "are we allowed to republish *this*
 * translation?" — and only a closed list can answer that.
 *
 * The failure this prevents is concrete. `/islam/quran/:surah/:ayah` shows
 * Saheeh International, which is under copyright; the Quran cards deliberately
 * show Pickthall instead. A guard of the form `authorName ? use : skip` would
 * have passed Saheeh International happily, because it *is* attributed. It
 * would equally pass any modern translator added by a future content import.
 *
 * ## Adding an entry
 *
 * Add a translator only after confirming the translation itself is public
 * domain or ours. Author death date is not enough — a modern *edition* of an
 * old translation can carry its own rights. Note the evidence in the comment,
 * as the existing entries do.
 */

/**
 * Keys are the exact `authorName` as stored by the API; values are what prints
 * on the card. The stored form is sometimes a provenance note rather than a
 * name ("M.N. Dutt (1891–94, public domain)"), which is useful in the database
 * and wrong on a card.
 */
const REDISTRIBUTABLE: Record<string, string> = {
  // Marmaduke Pickthall, "The Meaning of the Glorious Koran", 1930. Author died
  // 1936; the translation is long out of copyright and is the standard
  // public-domain English Quran text.
  Pickthall: "Pickthall",

  // Swami Swarupananda, "Srimad-Bhagavad-Gita", 1909. Public domain.
  "Swami Swarupananda": "Swami Swarupananda",

  // Manmatha Nath Dutt's Valmiki Ramayana, 1891–94. Public domain; the API
  // records the provenance inside the name field.
  "M.N. Dutt (1891–94, public domain)": "M.N. Dutt",

  // Siraat's own Hindi rendering — we hold the rights.
  "Siraat — सरल हिन्दी अनुवाद": "Siraat — सरल हिन्दी अनुवाद",
};

/**
 * The name to print on a card, or `undefined` if this translation must not be
 * published as an image. Callers treat `undefined` as "offer no share button" —
 * never as "fall back to another translation".
 */
export function cardAttribution(
  authorName: string | null | undefined,
): string | undefined {
  if (!authorName) return undefined;
  return REDISTRIBUTABLE[authorName.trim()];
}
