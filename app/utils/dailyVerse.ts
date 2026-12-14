import type { FaithKey } from "./faithConfig";

/**
 * The verses shown above the fold on the anonymous landing page.
 *
 * Why this is static data rather than an API call: `/` is the page we most
 * need to be fast (see the home-page latency work), and a verse of the day
 * does not justify a request on every landing. The text below was generated
 * from our own API — see `scripts/generate-daily-verses.md` — so the Arabic
 * and Sanskrit are byte-exact copies of what the scripture pages serve and
 * were never retyped by hand. Regenerate rather than edit in place.
 *
 * Translations are the same ones the corresponding verse pages already show
 * publicly: Saheeh International for the Quran, Swami Swarupananda (d. 1906,
 * public domain) for the Gita. `translator` must render wherever the verse
 * renders — the attribution rule in team/growth-shareability-plan.md section 3.
 *
 * The list alternates tradition entry by entry, so consecutive days never show
 * the same faith twice. Keep that property when adding verses: append in
 * muslim/hindu pairs and keep the length even.
 */
export interface DailyVerse {
  faith: FaithKey;
  /** The verse in its original script. */
  script: string;
  scriptDir: "rtl" | "ltr";
  /** Romanisation, where the tradition's pages show one. */
  transliteration?: string;
  translation: string;
  /** Rendered with the verse, always. */
  translator: string;
  /** Human-readable citation, e.g. "Surah Ash-Sharh 94:5". */
  reference: string;
  /** Label for the action leading into the chapter this came from. */
  cta: string;
  href: string;
}

export const DAILY_VERSES: DailyVerse[] = [
  {
    faith: "muslim",
    script: "فَإِنَّ مَعَ ٱلۡعُسۡرِ يُسۡرًا",
    scriptDir: "rtl",
    transliteration: undefined,
    translation: "For indeed, with hardship [will be] ease",
    translator: "Saheeh International",
    reference: "Surah Ash-Sharh 94:5",
    cta: "Read Surah Ash-Sharh",
    href: "/islam/quran/94",
  },
  {
    faith: "hindu",
    script: "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि।।2.47।।",
    scriptDir: "ltr",
    transliteration: "karmaṇy-evādhikāras te mā phaleṣhu kadāchana\nmā karma-phala-hetur bhūr mā te saṅgo ’stvakarmaṇi",
    translation: "Thy right is to work only; but never to the fruits thereof. Be thou not the producer of the fruits of (thy) actions; neither let thy attachment be towards inaction.",
    translator: "Swami Swarupananda",
    reference: "Bhagavad Gita 2:47",
    cta: "Read Bhagavad Gita, Chapter 2",
    href: "/hindu/scriptures/bhagavad-gita/2",
  },
  {
    faith: "muslim",
    script: "فَٱذۡكُرُونِيٓ أَذۡكُرۡكُمۡ وَٱشۡكُرُواْ لِي وَلَا تَكۡفُرُونِ",
    scriptDir: "rtl",
    transliteration: undefined,
    translation: "So remember Me; I will remember you. And be grateful to Me and do not deny Me",
    translator: "Saheeh International",
    reference: "Surah Al-Baqarah 2:152",
    cta: "Read Surah Al-Baqarah",
    href: "/islam/quran/2",
  },
  {
    faith: "hindu",
    script: "यदा यदा हि धर्मस्य ग्लानिर्भवति भारत।\nअभ्युत्थानमधर्मस्य तदाऽऽत्मानं सृजाम्यहम्।।4.7।।",
    scriptDir: "ltr",
    transliteration: "yadā yadā hi dharmasya glānir bhavati bhārata\nabhyutthānam adharmasya tadātmānaṁ sṛijāmyaham",
    translation: "Whenever, O descendant of Bharata, there is decline of Dharma, and rise of Adharma, then I body Myself forth.",
    translator: "Swami Swarupananda",
    reference: "Bhagavad Gita 4:7",
    cta: "Read Bhagavad Gita, Chapter 4",
    href: "/hindu/scriptures/bhagavad-gita/4",
  },
  {
    faith: "muslim",
    script: "وَلَا تَهِنُواْ وَلَا تَحۡزَنُواْ وَأَنتُمُ ٱلۡأَعۡلَوۡنَ إِن كُنتُم مُّؤۡمِنِينَ",
    scriptDir: "rtl",
    transliteration: undefined,
    translation: "So do not weaken and do not grieve, and you will be superior if you are [true] believers",
    translator: "Saheeh International",
    reference: "Surah Ali 'Imran 3:139",
    cta: "Read Surah Ali 'Imran",
    href: "/islam/quran/3",
  },
  {
    faith: "hindu",
    script: "सर्वधर्मान्परित्यज्य मामेकं शरणं व्रज।अहं त्वा सर्वपापेभ्यो मोक्षयिष्यामि मा शुचः।।18.66।।",
    scriptDir: "ltr",
    transliteration: "sarva-dharmān parityajya mām ekaṁ śharaṇaṁ vraja\nahaṁ tvāṁ sarva-pāpebhyo mokṣhayiṣhyāmi mā śhuchaḥ",
    translation: "Relinquishing all Dharmas take refuge in Me alone; I will liberate thee from all sins; grieve not.",
    translator: "Swami Swarupananda",
    reference: "Bhagavad Gita 18:66",
    cta: "Read Bhagavad Gita, Chapter 18",
    href: "/hindu/scriptures/bhagavad-gita/18",
  },
  {
    faith: "muslim",
    script: "ٱلَّذِينَ ءَامَنُواْ وَتَطۡمَئِنُّ قُلُوبُهُم بِذِكۡرِ ٱللَّهِۗ أَلَا بِذِكۡرِ ٱللَّهِ تَطۡمَئِنُّ ٱلۡقُلُوبُ",
    scriptDir: "rtl",
    transliteration: undefined,
    translation: "Those who have believed and whose hearts are assured by the remembrance of Allah. Unquestionably, by the remembrance of Allah hearts are assured",
    translator: "Saheeh International",
    reference: "Surah Ar-Ra'd 13:28",
    cta: "Read Surah Ar-Ra'd",
    href: "/islam/quran/13",
  },
  {
    faith: "hindu",
    script: "यथा दीपो निवातस्थो नेङ्गते सोपमा स्मृता।\nयोगिनो यतचित्तस्य युञ्जतो योगमात्मनः।।6.19।।",
    scriptDir: "ltr",
    transliteration: "yathā dīpo nivāta-stho neṅgate sopamā smṛitā\nyogino yata-chittasya yuñjato yogam ātmanaḥ",
    translation: "\"As a lamp in a spot sheltered from the wind does not flicker,\"—even such has been the simile used for a Yogi of subdued mind, practising concentration in the Self.",
    translator: "Swami Swarupananda",
    reference: "Bhagavad Gita 6:19",
    cta: "Read Bhagavad Gita, Chapter 6",
    href: "/hindu/scriptures/bhagavad-gita/6",
  },
];

/**
 * Pick the verse for a given day.
 *
 * Deterministic on the UTC date so that the server render and the client
 * hydration always agree — picking on local time would hand an IST visitor a
 * different verse than the one the server rendered, and React would blow up on
 * the mismatch. It also means the page is cacheable for a day and two visitors
 * in different places see the same verse.
 */
export function getDailyVerse(now: Date = new Date()): DailyVerse {
  const dayIndex = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86_400_000);
  return DAILY_VERSES[dayIndex % DAILY_VERSES.length];
}
