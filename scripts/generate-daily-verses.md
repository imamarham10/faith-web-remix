# Regenerating `app/utils/dailyVerse.ts`

The landing-page verses are static data, generated from our own API so the Arabic
and Sanskrit are byte-exact and never retyped. **Edit this process, not the
generated file** — a hand-typed character in a scripture line is the kind of error
nobody catches in review.

## When to regenerate

- Adding or swapping verses in the rotation.
- A translation changes on the scripture pages (the landing page must not drift
  from what `/islam/quran/:id` and `/hindu/scriptures/:slug/:n` show).

## How

1. Pick references. Two rules:
   - Keep the list **even and alternating** `muslim, hindu, muslim, hindu…` —
     `getDailyVerse` walks it one per day, so that ordering is what stops the same
     tradition appearing two days running.
   - Keep translations **short**. This is hero copy; anything past ~170 characters
     pushes the tradition chooser below the fold, which defeats the point of the
     change. Check the printed length before committing to a verse.

2. Fetch and inspect candidates. `API` is the backend base URL. It is **not** in
   this repo — it comes from `VITE_API_BASE_URL`, set in the Vercel project. The
   value below was read out of the deployed client bundle on 2026-12-14, so treat
   it as a snapshot rather than canonical, and re-check it if the backend moves:
   `https://unified-faith-service.vercel.app`

   ```bash
   curl -s "$API/api/v1/islam/quran/surah/94" | python3 -m json.tool | less
   curl -s "$API/api/v1/hindu/scriptures/texts/bhagavad-gita/chapters/2" | python3 -m json.tool | less
   ```

   Quran verses carry `textArabic` and `translations[]`; Gita verses carry
   `sanskritText`, `transliteration` and `translations[]`.

3. Copy fields across verbatim — `textArabic`/`sanskritText` into `script`,
   `translations[0].text` into `translation`, `translations[0].authorName` into
   `translator`. Never retype them.

4. `npm run typecheck && npm run build`, then check the rendered fold at 1440×900
   and at 400px. Compare against `team/assets/siraat-anon-fold-2026-12-14.png`,
   which is the "before".

## Rights

Use whatever translation the corresponding verse page already shows publicly —
today Saheeh International for the Quran and Swami Swarupananda (d. 1906, public
domain) for the Gita. The landing page must not introduce a translation the site
is not already publishing.

Note this is a *weaker* constraint than the one on share cards. Per
`team/growth-shareability-plan.md` §3, generated image cards are restricted to
public-domain or Siraat-owned translations, because an image is screenshot-
permanent in a way a page is not. Do not copy a verse from here into a card
without re-checking it against that rule.

`translator` renders wherever the verse renders. No exceptions.
