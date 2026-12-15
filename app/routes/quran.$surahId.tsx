import { useState, useEffect, useCallback, useRef } from "react";
import { cacheable, cacheHeaders } from "~/lib/cache";
import { Link, useParams, useSearchParams, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Volume2,
  Lock,
  Languages,
  Type,
} from "lucide-react";
import { quranAPI } from "~/services/api";
import { useAuth } from "~/contexts/AuthContext";
import type { Surah, Verse, QuranTranslationInfo, QuranReciter, AudioUrl, ScriptType } from "~/types";
import { JsonLd } from "~/components/JsonLd";
import { PremiumBadge } from "~/components/PremiumGate";
import { AudioPlayer } from "~/components/AudioPlayer";
import { track, trackOnce } from "~/lib/analytics";

const SCRIPT_OPTIONS: { value: ScriptType; label: string }[] = [
  { value: 'simple', label: 'Simple' },
  { value: 'uthmani', label: 'Uthmani' },
  { value: 'indopak', label: 'Indo-Pak' },
];

export async function loader({ params }: LoaderFunctionArgs) {
  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
  const id = params.surahId;
  if (!id) return cacheable({ surah: null, verses: [], hasMore: false, totalVerses: 0 }, false);
  try {
    const res = await fetch(`${API_BASE}/api/v1/islam/quran/surah/${id}`);
    if (!res.ok) return cacheable({ surah: null, verses: [], hasMore: false, totalVerses: 0 }, false);
    const json = await res.json();
    const data = json.data || json;
    if (!data) return cacheable({ surah: null, verses: [], hasMore: false, totalVerses: 0 }, false);

    const surah: Surah = {
      id: data.id || Number(id),
      name: data.name,
      nameArabic: data.nameArabic || data.name_arabic,
      nameTransliteration: data.nameTransliteration || data.name_transliteration || data.name,
      revelationPlace: data.revelationPlace || data.revelation_place,
      versesCount: data.versesCount || data.verses_count || data.verses?.length || 0,
    };

    const rawVerses: any[] = data.verses || [];
    const verses: Verse[] = rawVerses.map((v: any) => {
      let translation = v.textTranslation || v.text_translation || "";
      if (!translation && v.translations?.length > 0) {
        translation = v.translations[0].text || "";
      }
      return {
        id: v.id,
        surahId: v.surahId || v.surah_id || Number(id),
        verseNumber: v.verseNumber || v.verse_number || v.id,
        textArabic: v.textArabic || v.text_arabic || "",
        textTranslation: translation,
        textTransliteration: v.textTransliteration || v.text_transliteration,
      };
    });

    // SSR only first 30 verses to reduce HTML payload (Al-Baqarah was 920KB)
    const SSR_VERSE_LIMIT = 30;
    const initialVerses = verses.slice(0, SSR_VERSE_LIMIT);
    const hasMore = verses.length > SSR_VERSE_LIMIT;
    const totalVerses = verses.length;
    return cacheable({ surah, verses: initialVerses, hasMore, totalVerses }, true);
  } catch {
    return cacheable({ surah: null, verses: [], hasMore: false, totalVerses: 0 }, false);
  }
}

export const headers = cacheHeaders;

export default function SurahDetailPage() {
  const { surahId } = useParams();
  const { user, isPremium } = useAuth();
  const loaderData = useLoaderData<typeof loader>();
  const [surah, setSurah] = useState<Surah | null>(loaderData?.surah || null);
  const [verses, setVerses] = useState<Verse[]>(loaderData?.verses || []);
  const [loading, setLoading] = useState(loaderData?.surah ? false : true);
  const [copiedVerse, setCopiedVerse] = useState<number | null>(null);
  const [bookmarkedVerse, setBookmarkedVerse] = useState<number | null>(null);
  const [showBookmarkToast, setShowBookmarkToast] = useState(false);
  const [searchParams] = useSearchParams();
  const [highlightedVerse, setHighlightedVerse] = useState<number | null>(null);
  const [allVersesLoaded, setAllVersesLoaded] = useState(!loaderData?.hasMore);
  const [loadingMore, setLoadingMore] = useState(false);

  // Surahs are this scripture's chapters. Gated on verses being present so a
  // surah that failed to load is not counted as opened, and keyed so the
  // incremental "load more verses" fetches cannot re-report the same surah.
  useEffect(() => {
    if (!surahId || verses.length === 0) return;
    trackOnce(`chapter_open:quran:${surahId}`, "scripture_chapter_open", {
      scripture: "quran",
      chapter: Number(surahId),
    });
  }, [surahId, verses.length]);

  // Script selector state
  const [selectedScript, setSelectedScript] = useState<ScriptType>('simple');
  const scriptCache = useRef<Record<string, Record<number, string>>>({});

  // Premium features state
  const [availableTranslations, setAvailableTranslations] = useState<QuranTranslationInfo[]>([]);
  const [selectedTranslations, setSelectedTranslations] = useState<string[]>(['Saheeh International']);
  const [showTransliteration, setShowTransliteration] = useState(false);
  const [reciters, setReciters] = useState<QuranReciter[]>([]);
  const [selectedReciter, setSelectedReciter] = useState('ar.alafasy');
  const [audioUrls, setAudioUrls] = useState<AudioUrl[]>([]);
  const [isAudioActive, setIsAudioActive] = useState(false);
  const [currentAudioVerse, setCurrentAudioVerse] = useState(1);

  useEffect(() => {
    if (!surahId) return;
    if (loaderData?.surah && String(loaderData.surah.id) === surahId) return;
    setLoading(true);
    quranAPI
      .getSurah(Number(surahId))
      .then((res) => {
        const data = res.data?.data || res.data;
        if (data) {
          setSurah({
            id: data.id || Number(surahId),
            name: data.name,
            nameArabic: data.nameArabic || data.name_arabic,
            nameTransliteration: data.nameTransliteration || data.name_transliteration || data.name,
            revelationPlace: data.revelationPlace || data.revelation_place,
            versesCount: data.versesCount || data.verses_count || data.verses?.length || 0,
          });
          const rawVerses: any[] = data.verses || [];
          setVerses(
            rawVerses.map((v: any) => {
              let translation = v.textTranslation || v.text_translation || "";
              if (!translation && v.translations?.length > 0) {
                translation = v.translations[0].text || "";
              }
              return {
                id: v.id,
                surahId: v.surahId || v.surah_id || Number(surahId),
                verseNumber: v.verseNumber || v.verse_number || v.id,
                textArabic: v.textArabic || v.text_arabic || "",
                textTranslation: translation,
                textTransliteration: v.textTransliteration || v.text_transliteration,
              };
            })
          );
          setAllVersesLoaded(true);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [surahId]);

  // Lazy-load remaining verses when user scrolls near the bottom
  useEffect(() => {
    if (allVersesLoaded || loading || !loaderData?.hasMore) return;

    const sentinel = document.getElementById("load-more-sentinel");
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingMore) {
          setLoadingMore(true);
          quranAPI
            .getSurah(Number(surahId))
            .then((res) => {
              const data = res.data?.data || res.data;
              if (data) {
                const rawVerses: any[] = data.verses || [];
                setVerses(
                  rawVerses.map((v: any) => {
                    let translation = v.textTranslation || v.text_translation || "";
                    if (!translation && v.translations?.length > 0) {
                      translation = v.translations[0].text || "";
                    }
                    return {
                      id: v.id,
                      surahId: v.surahId || v.surah_id || Number(surahId),
                      verseNumber: v.verseNumber || v.verse_number || v.id,
                      textArabic: v.textArabic || v.text_arabic || "",
                      textTranslation: translation,
                      textTransliteration: v.textTransliteration || v.text_transliteration,
                    };
                  })
                );
                setAllVersesLoaded(true);
              }
            })
            .catch(() => {})
            .finally(() => setLoadingMore(false));
        }
      },
      { rootMargin: "600px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [allVersesLoaded, loading, surahId, loadingMore]);

  // Fetch available translations and reciters (public endpoints)
  useEffect(() => {
    quranAPI.getAvailableTranslations().then((res) => {
      const data = res.data?.data || res.data;
      if (Array.isArray(data)) setAvailableTranslations(data);
    }).catch(() => {});
    quranAPI.getReciters().then((res) => {
      const data = res.data?.data || res.data;
      if (Array.isArray(data)) setReciters(data);
    }).catch(() => {});
  }, []);

  // Re-fetch verses when script changes
  useEffect(() => {
    if (!surahId || selectedScript === 'simple') {
      // Reset to original loader data for 'simple'
      if (selectedScript === 'simple' && loaderData?.verses) {
        setVerses((prev) =>
          prev.map((v) => {
            const orig = loaderData.verses.find(
              (lv: Verse) => lv.verseNumber === v.verseNumber
            );
            return orig ? { ...v, textArabic: orig.textArabic } : v;
          })
        );
      }
      return;
    }

    // Check cache first
    const cached = scriptCache.current[selectedScript];
    if (cached) {
      setVerses((prev) =>
        prev.map((v) => ({
          ...v,
          textArabic: cached[v.verseNumber] || v.textArabic,
        }))
      );
      return;
    }

    quranAPI
      .getSurah(Number(surahId), selectedScript)
      .then((res) => {
        const data = res.data?.data || res.data;
        if (data?.verses) {
          const cache: Record<number, string> = {};
          for (const pv of data.verses) {
            const num = pv.verseNumber || pv.verse_number;
            cache[num] = pv.textArabic || pv.text_arabic || '';
          }
          scriptCache.current[selectedScript] = cache;
          setVerses((prev) =>
            prev.map((v) => ({
              ...v,
              textArabic: cache[v.verseNumber] || v.textArabic,
            }))
          );
        }
      })
      .catch(() => {});
  }, [selectedScript, surahId]);

  // Lazy-load Nastaliq font when Indo-Pak script is selected
  useEffect(() => {
    if (selectedScript !== 'indopak') return;
    if (typeof document === 'undefined') return;
    if (document.getElementById('nastaliq-font')) return;
    const link = document.createElement('link');
    link.id = 'nastaliq-font';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;700&display=swap';
    document.head.appendChild(link);
  }, [selectedScript]);

  // Fetch premium translations when user selects additional ones
  useEffect(() => {
    if (!isPremium || !surahId) return;
    if (selectedTranslations.length <= 1 && !showTransliteration) return;

    quranAPI.getSurahPremium(Number(surahId), selectedTranslations, showTransliteration)
      .then((res) => {
        const data = res.data?.data || res.data;
        if (data?.verses) {
          setVerses((prev) =>
            prev.map((v) => {
              const match = data.verses.find(
                (pv: any) => (pv.verseNumber || pv.verse_number) === v.verseNumber
              );
              if (!match) return v;
              return {
                ...v,
                translations: match.translations?.map((t: any) => ({
                  authorName: t.authorName || t.author_name,
                  text: t.text,
                })),
                transliteration: match.transliteration?.text,
              };
            })
          );
        }
      })
      .catch(() => {});
  }, [isPremium, selectedTranslations, showTransliteration, surahId]);

  const toggleTranslation = (authorName: string) => {
    setSelectedTranslations((prev) => {
      if (prev.includes(authorName)) {
        return prev.length > 1 ? prev.filter((t) => t !== authorName) : prev;
      }
      return [...prev, authorName];
    });
  };

  const handlePlayAudio = async () => {
    if (!isPremium || !surahId) return;
    try {
      const res = await quranAPI.getSurahAudio(Number(surahId), selectedReciter);
      const data = res.data?.data || res.data;
      if (data?.urls) {
        setAudioUrls(data.urls);
        setCurrentAudioVerse(1);
        setIsAudioActive(true);
      }
    } catch {}
  };

  const handleReciterChange = async (slug: string) => {
    setSelectedReciter(slug);
    if (!isAudioActive || !surahId) return;
    try {
      const res = await quranAPI.getSurahAudio(Number(surahId), slug);
      const data = res.data?.data || res.data;
      if (data?.urls) setAudioUrls(data.urls);
    } catch {}
  };

  const handleAudioVerseChange = (verseNum: number) => {
    setCurrentAudioVerse(verseNum);
    const el = document.getElementById(`verse-${verseNum}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Scroll to and highlight a specific verse when ?verse=N is in the URL
  useEffect(() => {
    const verseParam = searchParams.get('verse');
    if (!verseParam || verses.length === 0) return;
    const verseNum = parseInt(verseParam, 10);
    if (isNaN(verseNum)) return;

    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      const el = document.getElementById(`verse-${verseNum}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedVerse(verseNum);
        // Remove highlight after 30 seconds
        setTimeout(() => setHighlightedVerse(null), 30000);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [verses, searchParams]);

  const handleCopy = async (verse: Verse) => {
    const text = `${verse.textArabic}\n${verse.textTranslation}\n— Surah ${surah?.nameTransliteration}, ${verse.verseNumber}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedVerse(verse.verseNumber || verse.id);
      setTimeout(() => setCopiedVerse(null), 2000);
    } catch {}
  };

  const handleBookmark = async (verse: Verse) => {
    if (!user) return;
    const verseNum = verse.verseNumber || verse.id;
    try {
      await quranAPI.addBookmark(Number(surahId), verseNum);
      track("bookmark_add", { scripture: "quran", reference: `${surahId}:${verseNum}` });
      // Show inline icon feedback
      setBookmarkedVerse(verseNum);
      setTimeout(() => setBookmarkedVerse(null), 2500);
      // Show toast
      setShowBookmarkToast(true);
      setTimeout(() => setShowBookmarkToast(false), 2500);
    } catch {}
  };

  const prevSurah = Number(surahId) > 1 ? Number(surahId) - 1 : null;
  const nextSurah = Number(surahId) < 114 ? Number(surahId) + 1 : null;

  return (
    <div className="bg-gradient-surface min-h-screen">
      {surah && (
        <JsonLd data={{
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": `Surah ${surah.nameTransliteration || surah.name} - ${surah.nameArabic || surah.name}`,
          "description": `Read Surah ${surah.nameTransliteration || surah.name} (${surah.nameArabic || surah.name}) with Arabic text and English translation. ${surah.versesCount} Ayahs${surah.revelationPlace ? `, revealed in ${surah.revelationPlace}` : ""}.`,
          "url": `https://www.siraat.website/quran/${surah.id}`,
          "inLanguage": ["en", "ar"],
          "image": "https://www.siraat.website/og-image.png",
          "datePublished": "2026-02-01",
          "dateModified": new Date().toISOString().split("T")[0],
          "mainEntityOfPage": `https://www.siraat.website/quran/${surah.id}`,
          "author": { "@type": "Organization", "name": "Siraat", "url": "https://www.siraat.website" },
          "publisher": { "@type": "Organization", "name": "Siraat", "url": "https://www.siraat.website", "logo": { "@type": "ImageObject", "url": "https://www.siraat.website/og-image.png" } }
        }} />
      )}
      {/* Bookmark toast */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-3 bg-text text-white rounded-xl shadow-lg text-sm font-medium transition-all duration-300 ${
          showBookmarkToast
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <BookmarkCheck size={16} className="text-primary shrink-0" />
        Verse saved to bookmarks
      </div>

      {/* Hero */}
      <section className="bg-hero-warm text-white pattern-islamic">
        <div className="container-faith py-8 md:py-12">
          <Link
            to="/islam/quran"
            className="inline-flex items-center gap-2 text-white/90 hover:text-white text-sm mb-6 transition-colors"
          >
            <ArrowLeft size={16} />
            All Surahs
          </Link>

          {loading ? (
            <div className="animate-pulse">
              <div className="h-10 w-48 bg-white/10 rounded-lg mb-3" />
              <div className="h-5 w-32 bg-white/10 rounded-lg" />
            </div>
          ) : surah ? (
            <div className="text-center animate-fade-in-up">
              <div className="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-sm mb-4">
                <BookOpen size={14} />
                Surah {surah.id}
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold font-playfair mb-2">
                {surah.nameTransliteration}
              </h1>
              <p className="font-amiri text-2xl sm:text-3xl text-white/80 mb-3">
                {surah.nameArabic}
              </p>
              <div className="flex items-center justify-center gap-4 text-white/90 text-sm">
                <span>{surah.versesCount} Ayahs</span>
                {surah.revelationPlace && (
                  <>
                    <span>·</span>
                    <span>{surah.revelationPlace}</span>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <div className="container-faith py-8 md:py-12 max-w-3xl mx-auto">
        {/* Premium Controls Toolbar */}
        {!loading && verses.length > 0 && availableTranslations.length > 0 && (
          <div className="card-elevated p-4 mb-6 animate-fade-in-up">
            <div className="flex flex-wrap items-center gap-3">
              {/* Translation selector */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-text-muted">
                  <Languages size={14} />
                  <span className="text-xs font-medium">Translations:</span>
                </div>
                {availableTranslations.map((t) => {
                  const isSelected = selectedTranslations.includes(t.authorName);
                  const isLocked = t.isPremium && !isPremium;
                  return (
                    <button
                      key={t.authorName}
                      onClick={() => {
                        if (isLocked) return;
                        toggleTranslation(t.authorName);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-primary/10 text-primary border border-primary/20'
                          : isLocked
                            ? 'bg-black/3 text-text-muted cursor-not-allowed border border-transparent'
                            : 'bg-black/3 text-text-secondary hover:bg-black/5 border border-transparent'
                      }`}
                    >
                      {t.authorName}
                      {isLocked && <PremiumBadge />}
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:block w-px h-6 bg-border-light" />

              {/* Script selector */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-text-muted">
                  <Type size={14} />
                  <span className="text-xs font-medium">Script:</span>
                </div>
                {SCRIPT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setSelectedScript(opt.value)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      selectedScript === opt.value
                        ? 'bg-primary/10 text-primary border border-primary/20'
                        : 'bg-black/3 text-text-secondary hover:bg-black/5 border border-transparent'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="hidden sm:block w-px h-6 bg-border-light" />

              {/* Transliteration toggle */}
              <button
                onClick={() => {
                  if (!isPremium) return;
                  setShowTransliteration(!showTransliteration);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  showTransliteration
                    ? 'bg-primary/10 text-primary border border-primary/20'
                    : !isPremium
                      ? 'bg-black/3 text-text-muted cursor-not-allowed'
                      : 'bg-black/3 text-text-secondary hover:bg-black/5'
                }`}
              >
                <Type size={12} />
                Transliteration
                {!isPremium && <PremiumBadge />}
              </button>

              {/* Audio button */}
              <button
                onClick={() => {
                  if (!isPremium) return;
                  if (isAudioActive) {
                    setIsAudioActive(false);
                    setAudioUrls([]);
                  } else {
                    handlePlayAudio();
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  isAudioActive
                    ? 'bg-primary text-white'
                    : !isPremium
                      ? 'bg-black/3 text-text-muted cursor-not-allowed'
                      : 'bg-primary/10 text-primary hover:bg-primary/15 border border-primary/20'
                }`}
              >
                <Volume2 size={12} />
                {isAudioActive ? 'Stop Audio' : 'Listen'}
                {!isPremium && <PremiumBadge />}
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center py-20">
            <Loader2 size={32} className="animate-spin text-primary mb-3" />
            <p className="text-text-muted text-sm">Loading verses...</p>
          </div>
        ) : verses.length > 0 ? (
          <>
            {/* Bismillah */}
            {Number(surahId) !== 9 && Number(surahId) !== 1 && (
              <div className="text-center mb-8">
                <p className={`text-text leading-relaxed ${
                  selectedScript === 'indopak'
                    ? 'font-nastaliq text-xl sm:text-2xl leading-[3.0]'
                    : 'font-amiri text-2xl sm:text-3xl'
                }`} dir="rtl">
                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                </p>
                <p className="text-sm text-text-muted mt-2">
                  In the name of Allah, the Most Gracious, the Most Merciful
                </p>
              </div>
            )}

            {/* Verses */}
            <div className="space-y-4 stagger-children">
              {verses.map((verse) => {
                const verseNum = verse.verseNumber || verse.id;
                const arabicText = verse.textArabic || "";
                const translation = verse.textTranslation || "";
                const isCopied = copiedVerse === verseNum;
                const isBookmarked = bookmarkedVerse === verseNum;

                const isAudioPlaying = isAudioActive && currentAudioVerse === verseNum;

                return (
                  <div
                    key={verseNum}
                    id={`verse-${verseNum}`}
                    className={`card p-5 sm:p-6 transition-all duration-500 ${
                      isAudioPlaying
                        ? 'ring-2 ring-amber-400 ring-offset-2 bg-amber-50/50'
                        : highlightedVerse === verseNum
                          ? 'ring-2 ring-primary ring-offset-2 bg-primary/5'
                          : ''
                    }`}
                  >
                    {/* Verse Number (permalink) + Actions */}
                    <div className="flex items-center justify-between mb-4">
                      <Link
                        to={`/islam/quran/${surahId}/${verseNum}`}
                        className="w-9 h-9 rounded-lg bg-primary/8 flex items-center justify-center hover:bg-primary/15 transition-colors"
                        title={`Quran ${surahId}:${verseNum} — Arabic text and English translation`}
                      >
                        <span className="text-xs font-bold text-primary">{verseNum}</span>
                      </Link>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleCopy(verse)}
                          className="p-2 rounded-lg hover:bg-black/3 text-text-muted hover:text-text transition-colors"
                          title="Copy verse"
                        >
                          {isCopied ? <Check size={15} className="text-success" /> : <Copy size={15} />}
                        </button>
                        {user && (
                          <button
                            onClick={() => handleBookmark(verse)}
                            className="p-2 rounded-lg hover:bg-black/3 transition-colors"
                            title={isBookmarked ? "Bookmarked!" : "Bookmark this verse"}
                          >
                            {isBookmarked
                              ? <BookmarkCheck size={15} className="text-primary" />
                              : <Bookmark size={15} className="text-text-muted hover:text-primary" />
                            }
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Arabic Text */}
                    {arabicText && (
                      <p
                        className={`text-text text-right mb-4 ${
                          selectedScript === 'indopak'
                            ? 'font-nastaliq text-xl sm:text-2xl leading-[3.0]'
                            : 'font-amiri text-2xl sm:text-[1.75rem] leading-[2.2]'
                        }`}
                        dir="rtl"
                      >
                        {arabicText}
                      </p>
                    )}

                    {/* Transliteration (premium) */}
                    {showTransliteration && verse.transliteration && (
                      <p className="text-text-muted text-sm italic leading-relaxed mb-3">
                        {verse.transliteration}
                      </p>
                    )}

                    {/* Translations */}
                    {verse.translations && verse.translations.length > 0 ? (
                      <div className="space-y-2.5">
                        {verse.translations.map((t, idx) => (
                          <div key={idx}>
                            {verse.translations!.length > 1 && (
                              <span className="text-xs font-medium text-primary/70 mb-0.5 block">
                                {t.authorName}
                              </span>
                            )}
                            <p className="text-text-secondary text-sm sm:text-[0.9375rem] leading-relaxed">
                              {t.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : translation ? (
                      <p className="text-text-secondary text-sm sm:text-[0.9375rem] leading-relaxed">
                        {translation}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Load more sentinel for lazy-loading remaining verses */}
            {!allVersesLoaded && (
              <div id="load-more-sentinel" className="flex items-center justify-center py-8 gap-2">
                <Loader2 size={20} className="animate-spin text-primary" />
                <span className="text-sm text-text-muted">Loading more verses...</span>
              </div>
            )}

            {/* Complete ayah index. The verse list above is SSR-capped at 30 and
                lazy-loads the rest on scroll, so without this a crawler sees only
                the first 30 ayah URLs of a 286-ayah surah — the remaining ~3,000
                verse pages sitewide are in the sitemap but have no internal link. */}
            {surah && surah.versesCount > 0 && (
              <nav
                aria-label={`All ayahs in Surah ${surah.nameTransliteration || surah.name}`}
                className="mt-10 pt-6 border-t border-border-light"
              >
                <h2 className="text-sm font-semibold text-text mb-3">
                  All {surah.versesCount} Ayahs
                </h2>
                <ul className="flex flex-wrap gap-1.5">
                  {Array.from({ length: surah.versesCount }, (_, i) => i + 1).map((n) => (
                    <li key={n}>
                      <Link
                        to={`/islam/quran/${surahId}/${n}`}
                        className="inline-flex min-w-[2.25rem] items-center justify-center rounded-lg border border-border-light px-2 py-1 text-xs text-text-secondary hover:border-primary/30 hover:text-primary transition-colors"
                      >
                        {n}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-10 pt-6 border-t border-border-light">
              {prevSurah ? (
                <Link
                  to={`/islam/quran/${prevSurah}`}
                  className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                >
                  <ChevronLeft size={16} />
                  Previous Surah
                </Link>
              ) : (
                <div />
              )}
              {nextSurah ? (
                <Link
                  to={`/islam/quran/${nextSurah}`}
                  className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                >
                  Next Surah
                  <ChevronRight size={16} />
                </Link>
              ) : (
                <div />
              )}
            </div>
          </>
        ) : (
          <div className="card p-8 text-center">
            <p className="text-text-secondary">No verses available for this Surah.</p>
          </div>
        )}
      </div>

      {/* Audio Player */}
      {isAudioActive && audioUrls.length > 0 && (
        <AudioPlayer
          audioUrls={audioUrls}
          currentVerseNumber={currentAudioVerse}
          onVerseChange={handleAudioVerseChange}
          onClose={() => {
            setIsAudioActive(false);
            setAudioUrls([]);
          }}
          reciterName={reciters.find((r) => r.slug === selectedReciter)?.name || 'Reciter'}
          surahName={surah?.nameTransliteration || ''}
          reciters={reciters}
          selectedReciterSlug={selectedReciter}
          onReciterChange={handleReciterChange}
        />
      )}
    </div>
  );
}
