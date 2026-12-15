import { type RouteConfig, index, route } from "@react-router/dev/routes";

const REDIRECT = "routes/redirect-to-islam.tsx";

export default [
  // Static / faith-neutral
  // Per-page Open Graph images, mirroring each page's own path.
  route("og/*", "routes/og.$.tsx"),
  route("sitemap.xml", "routes/sitemap[.]xml.ts"),
  route("sitemap-static.xml", "routes/sitemap-static[.]xml.ts"),
  route("sitemap-quran.xml", "routes/sitemap-quran[.]xml.ts"),
  route("sitemap-hadiths.xml", "routes/sitemap-hadiths[.]xml.ts"),
  route("sitemap-islam-misc.xml", "routes/sitemap-islam-misc[.]xml.ts"),
  route("sitemap-gita.xml", "routes/sitemap-gita[.]xml.ts"),
  route("sitemap-ramayana.xml", "routes/sitemap-ramayana[.]xml.ts"),
  route("sitemap-hindu-misc.xml", "routes/sitemap-hindu-misc[.]xml.ts"),
  route("about", "routes/about.tsx"),
  route("privacy", "routes/privacy.tsx"),
  // Dhruva is its own app with its own store listing, so it needs its
  // own policy — /privacy above is Siraat's.
  route("dhruva/privacy", "routes/dhruva.privacy.tsx"),
  // Play wants a deletion URL that works without installing the app.
  route("dhruva/delete-account", "routes/dhruva.delete-account.tsx"),
  route("terms", "routes/terms.tsx"),
  route("contact", "routes/contact.tsx"),
  // Play's Account Deletion policy requires this reachable without the app.
  route("delete-account", "routes/delete-account.tsx"),
  index("routes/home.tsx"),
  route("subscribe", "routes/subscribe.tsx"),
  route("settings", "routes/settings.tsx"),

  // Auth
  route("auth", "routes/auth.tsx", [
    route("login", "routes/auth.login.tsx"),
    route("register", "routes/auth.register.tsx"),
    route("forgot-password", "routes/auth.forgot-password.tsx"),
    route("reset-password", "routes/auth.reset-password.tsx"),
  ]),

  // Faith: Islam
  route("islam", "routes/islam.tsx"),
  route("islam/calendar", "routes/calendar.tsx"),
  route("islam/prayers", "routes/prayers.tsx"),
  route("islam/quran", "routes/quran.tsx"),
  route("islam/quran/bookmarks", "routes/quran.bookmarks.tsx"),
  route("islam/quran/:surahId", "routes/quran.$surahId.tsx"),
  route("islam/quran/:surahId/:verseNumber", "routes/quran.$surahId.$verseNumber.tsx"),
  route("islam/qibla", "routes/qibla.tsx"),
  route("islam/dhikr", "routes/dhikr.tsx"),
  route("islam/names", "routes/names.tsx"),
  route("islam/names/muhammad", "routes/names.muhammad.tsx"),
  route("islam/feelings", "routes/feelings.tsx"),
  route("islam/feelings/:slug", "routes/feelings.detail.tsx"),
  route("islam/duas", "routes/duas.tsx"),
  route("islam/duas/:id", "routes/duas.$id.tsx"),
  route("islam/hadiths", "routes/hadiths.tsx"),
  route("islam/hadiths/:hadithId", "routes/hadiths.$hadithId.tsx"),

  // Faith: Hindu
  route("hindu", "routes/hindu.tsx"),
  route("hindu/puja-times", "routes/hindu.puja-times.tsx"),
  route("hindu/japa", "routes/hindu.japa.tsx"),
  route("hindu/panchang", "routes/hindu.panchang.tsx"),
  route("hindu/scriptures", "routes/hindu.scriptures.tsx"),
  route("hindu/scriptures/bookmarks", "routes/hindu.scriptures.bookmarks.tsx"),
  route("hindu/scriptures/:slug", "routes/hindu.scriptures.$slug.tsx"),
  route("hindu/scriptures/:slug/:chapterNumber", "routes/hindu.scriptures.$slug.$chapterNumber.tsx"),
  route("hindu/scriptures/:slug/:chapterNumber/:verseNumber", "routes/hindu.scriptures.$slug.$chapterNumber.$verseNumber.tsx"),
  route("hindu/stotras", "routes/hindu.stotras.tsx"),
  route("hindu/stotras/:slug", "routes/hindu.stotras.$slug.tsx"),
  route("hindu/temples", "routes/hindu.temples.tsx"),
  route("hindu/temples/:id", "routes/hindu.temples.$id.tsx"),
  route("hindu/feelings", "routes/hindu.feelings.tsx"),
  route("hindu/feelings/:slug", "routes/hindu.feelings.$slug.tsx"),
  route("hindu/stories", "routes/hindu.stories.tsx"),
  route("hindu/stories/:id", "routes/hindu.stories.$id.tsx"),

  // 301 redirects from old top-level Islamic paths -> /islam/*
  route("calendar", REDIRECT, { id: "redir-calendar" }),
  route("prayers", REDIRECT, { id: "redir-prayers" }),
  route("quran", REDIRECT, { id: "redir-quran" }),
  route("quran/bookmarks", REDIRECT, { id: "redir-quran-bookmarks" }),
  route("quran/:surahId", REDIRECT, { id: "redir-quran-surah" }),
  route("qibla", REDIRECT, { id: "redir-qibla" }),
  route("dhikr", REDIRECT, { id: "redir-dhikr" }),
  route("names", REDIRECT, { id: "redir-names" }),
  route("names/muhammad", REDIRECT, { id: "redir-names-muhammad" }),
  route("feelings", REDIRECT, { id: "redir-feelings" }),
  route("feelings/:slug", REDIRECT, { id: "redir-feelings-slug" }),
  route("duas", REDIRECT, { id: "redir-duas" }),
  route("duas/:id", REDIRECT, { id: "redir-duas-id" }),
  route("hadiths", REDIRECT, { id: "redir-hadiths" }),
  route("hadiths/:hadithId", REDIRECT, { id: "redir-hadiths-id" }),
] satisfies RouteConfig;
