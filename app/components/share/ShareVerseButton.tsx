import { useRef, useState } from "react";
import { Share2, Loader2, Check, Download } from "lucide-react";
import { track } from "~/lib/analytics";
import { ShareCard, type ShareCardProps } from "./ShareCard";

/**
 * "Share this verse" — renders {@link ShareCard} to a PNG and hands it to the
 * platform share sheet.
 *
 * ## Why an image and not a link
 *
 * A link preview is produced by whoever renders it and can be stripped, cached
 * stale, or ignored. The point of this feature is that the verse itself travels
 * into a WhatsApp thread, so the verse has to *be* the payload.
 *
 * ## Why `canShare`, not `share`
 *
 * `navigator.share` exists on desktop Chrome, where sharing *files* does not
 * work — feature-detecting it (as `hadiths.$hadithId.tsx` does for its text-only
 * share) would hand those users a silent failure. `navigator.canShare({ files })`
 * is the only check that answers the question actually being asked. Everyone
 * else gets the file downloaded plus a WhatsApp text link, which is a worse
 * experience but never a broken one.
 *
 * ## Why the card is always mounted
 *
 * `html-to-image` snapshots real laid-out DOM, so the node must exist and have
 * layout — `display:none` yields an empty image. It is parked off-screen and
 * hidden from assistive tech instead; the visible page already carries this text.
 */

export interface ShareVerseButtonProps extends ShareCardProps {
  /** Coarse surface name for analytics. Never carries a feeling or free text. */
  surface: "quran_verse" | "gita_verse" | "feeling";
  /** Filename stem for the downloaded PNG, e.g. "quran-2-153". */
  fileStem: string;
  /**
   * Canonical page URL. Printed on the card, offered to the share sheet, and
   * used for the WhatsApp fallback — see {@link ShareCardProps.pageUrl} for
   * why it has to be on the image and not only in the share payload.
   */
  pageUrl: string;
  className?: string;
  label?: string;
}

type State = "idle" | "working" | "done" | "error";

export function ShareVerseButton({
  surface,
  fileStem,
  pageUrl,
  className,
  label = "Share this verse",
  ...card
}: ShareVerseButtonProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>("idle");
  const [fellBack, setFellBack] = useState(false);

  async function handleShare() {
    if (state === "working" || !cardRef.current) return;
    setState("working");
    try {
      // Imported lazily: ~40KB that only a sharer ever needs, and it touches
      // `window` at module scope, so it must stay out of the SSR bundle.
      const { toBlob } = await import("html-to-image");
      await document.fonts.ready;

      // `toBlob`, not `toPng` + `fetch(dataUrl)`. Our CSP sets
      // `connect-src 'self' https:`, which does not cover the `data:` scheme,
      // so fetching a data URL is blocked in production — and never in dev,
      // because vercel.json's headers are not applied by the dev server.
      // `toBlob` goes through canvas and makes no request at all.
      const blob = await toBlob(cardRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#ffffff",
      });
      if (!blob) throw new Error("the card produced no image");
      const file = new File([blob], `${fileStem}.png`, { type: "image/png" });

      /*
       * The link has to go with the image, or a share costs us the reader who
       * receives it: they get scripture and no way back to the site.
       *
       * `text` is deliberately URL-free and the link is passed only as `url`.
       * WhatsApp, Telegram and X auto-link any URL they find in the text, so
       * putting it in both fields shows the recipient the same link twice.
       * On Android the two are merged into the intent's EXTRA_TEXT anyway —
       * that platform never populates a separate url field — so one link in
       * one place is what actually arrives.
       *
       * Not every target accepts files *and* a url, and `canShare` rejects the
       * whole payload when it cannot, so fall back to the image alone rather
       * than lose the share. The card prints the URL for exactly this case.
       */
      const withLink = {
        files: [file],
        title: card.reference,
        text: card.reference,
        url: pageUrl,
      };
      const imageOnly = { files: [file], title: card.reference };

      if (navigator.canShare?.(withLink)) {
        await navigator.share(withLink);
        track("share", { surface, reference: card.reference, method: "web_share" });
        setState("done");
      } else if (navigator.canShare?.(imageOnly)) {
        await navigator.share(imageOnly);
        track("share", { surface, reference: card.reference, method: "web_share" });
        setState("done");
      } else {
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = `${fileStem}.png`;
        a.click();
        URL.revokeObjectURL(href);
        track("share", { surface, reference: card.reference, method: "download" });
        setFellBack(true);
        setState("done");
      }
    } catch (err) {
      // Dismissing the share sheet rejects with AbortError. That is the user
      // changing their mind, not a failure worth showing them.
      if (err instanceof DOMException && err.name === "AbortError") {
        setState("idle");
        return;
      }
      setState("error");
    }
    setTimeout(() => setState((s) => (s === "working" ? s : "idle")), 2500);
  }

  const waText = encodeURIComponent(`${card.reference} — ${card.translation}\n\n${pageUrl}`);

  return (
    <>
      <div
        aria-hidden="true"
        style={{ position: "absolute", left: -99999, top: 0, pointerEvents: "none" }}
      >
        <ShareCard ref={cardRef} {...card} pageUrl={pageUrl} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleShare}
          disabled={state === "working"}
          className={
            className ??
            "inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold cursor-pointer bg-primary/5 text-primary hover:bg-primary/10 transition-colors disabled:opacity-60"
          }
        >
          {state === "working" ? (
            <Loader2 size={16} className="animate-spin" />
          ) : state === "done" ? (
            fellBack ? <Download size={16} /> : <Check size={16} />
          ) : (
            <Share2 size={16} />
          )}
          {state === "working"
            ? "Preparing…"
            : state === "done"
              ? fellBack
                ? "Image saved"
                : "Shared"
              : state === "error"
                ? "Couldn't create image"
                : label}
        </button>

        {fellBack && (
          <a
            href={`https://wa.me/?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              track("share", { surface, reference: card.reference, method: "whatsapp" })
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold cursor-pointer text-text-secondary hover:text-primary transition-colors"
          >
            Send on WhatsApp
          </a>
        )}
      </div>
    </>
  );
}
