import { Link } from "react-router";
import { JsonLd } from "~/components/JsonLd";

/**
 * Account + data deletion instructions.
 *
 * Google Play's Account Deletion policy requires a *web* URL for this, reachable
 * by someone who has already uninstalled the app — which is why the off-app
 * email route below matters as much as the in-app one, and why this page must
 * not simply say "open Settings".
 *
 * The claims here are deliberately specific, and they have to keep matching
 * `unified-faith-service/src/users-service/services/account.service.ts`, which
 * hard-deletes the user row and every user-owned child row rather than setting
 * the schema's soft-delete `deletedAt` flag. If that ever becomes a soft delete,
 * this page and `faith_mobile/docs/play-data-safety.md` both become untrue.
 */

const SUPPORT_EMAIL = "imamarham10@gmail.com";

export function meta() {
  return [
    { title: "Delete Your Account - Siraat" },
    {
      name: "description",
      content:
        "How to permanently delete your Siraat account and all associated data, from inside the app or by email.",
    },
  ];
}

const DELETED = [
  "Your account, name, email address and phone number",
  "Your profile and app preferences",
  "Prayer logs and qada counts",
  "Quran bookmarks and reading progress",
  "Dhikr and japa counts",
  "Saved locations and notification device tokens",
];

export default function DeleteAccountPage() {
  return (
    <div className="bg-gradient-surface min-h-screen">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: "Delete Your Account - Siraat",
          description:
            "How to permanently delete your Siraat account and all associated data.",
          url: "https://www.siraat.website/delete-account",
        }}
      />

      {/* Hero */}
      <section className="relative bg-hero-gradient overflow-hidden">
        <div className="absolute inset-0 pattern-islamic opacity-20" />
        <div className="relative container-faith py-12 md:py-16 text-center">
          <h1 className="font-playfair text-3xl md:text-4xl font-bold text-white mb-3">
            Delete Your Account
          </h1>
          <p className="text-white/90 text-sm md:text-base max-w-xl mx-auto">
            You can delete your Siraat account and all of its data at any time.
            Here are both ways to do it.
          </p>
        </div>
      </section>

      <section className="container-faith py-12 md:py-16">
        <div className="max-w-3xl mx-auto space-y-8">
          {/* In-app */}
          <div className="card-elevated p-6 md:p-8">
            <h2 className="font-playfair text-xl md:text-2xl font-bold text-text mb-4">
              If you still have the app
            </h2>
            <ol className="space-y-3 text-text-secondary text-sm leading-relaxed list-decimal pl-5">
              <li>Open Siraat and make sure you are signed in.</li>
              <li>
                Go to <strong className="text-text">Settings</strong>.
              </li>
              <li>
                Tap <strong className="text-text">Delete account</strong>.
              </li>
              <li>
                Type the confirmation word shown on that screen, then confirm.
              </li>
            </ol>
            <p className="text-text-secondary text-sm leading-relaxed mt-4">
              The deletion runs immediately. You will be signed out as soon as
              it finishes.
            </p>
          </div>

          {/* By email */}
          <div className="card-elevated p-6 md:p-8">
            <h2 className="font-playfair text-xl md:text-2xl font-bold text-text mb-4">
              If you have already uninstalled the app
            </h2>
            <p className="text-text-secondary text-sm leading-relaxed mb-4">
              You do not need to reinstall anything. Email us and we will delete
              the account for you.
            </p>
            <p className="text-text-secondary text-sm leading-relaxed mb-4">
              Send a message to{" "}
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Delete%20my%20Siraat%20account`}
                className="text-primary hover:underline font-semibold"
              >
                {SUPPORT_EMAIL}
              </a>{" "}
              with:
            </p>
            <ul className="space-y-2 text-text-secondary text-sm leading-relaxed list-disc pl-5">
              <li>
                The subject line{" "}
                <strong className="text-text">Delete my Siraat account</strong>
              </li>
              <li>
                The email address you registered with — please send it{" "}
                <strong className="text-text">from that address</strong>, so we
                can confirm the request is yours
              </li>
            </ul>
            <p className="text-text-secondary text-sm leading-relaxed mt-4">
              We will action the request within 30 days and email you once the
              account has been deleted. We will not ask you for your password.
            </p>
          </div>

          {/* What is removed */}
          <div className="card-elevated p-6 md:p-8">
            <h2 className="font-playfair text-xl md:text-2xl font-bold text-text mb-4">
              What gets deleted
            </h2>
            <p className="text-text-secondary text-sm leading-relaxed mb-4">
              Deletion is permanent. We remove your account record and every row
              of data attached to it — this is a real deletion, not an account
              deactivation, and it cannot be undone or recovered afterwards.
              That includes:
            </p>
            <ul className="space-y-2 text-text-secondary text-sm leading-relaxed list-disc pl-5">
              {DELETED.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>

            <h3 className="text-sm font-semibold text-text mt-6 mb-2">
              What was never on our servers
            </h3>
            <p className="text-text-secondary text-sm leading-relaxed">
              Your mood journal and reflection history are stored only on your
              own device and are never uploaded to us. Uninstalling the app, or
              clearing its storage, removes them.
            </p>

            <h3 className="text-sm font-semibold text-text mt-6 mb-2">
              If you subscribe
            </h3>
            <p className="text-text-secondary text-sm leading-relaxed">
              Deleting your account does not by itself cancel an active
              subscription. Cancel it first — through Google Play if you
              subscribed on Android, or from your billing settings if you
              subscribed on the web. Records we are required to keep for tax and
              accounting purposes are retained as the law requires, separately
              from your account.
            </p>
          </div>

          {/* Footer links */}
          <div className="card-elevated p-6 md:p-8">
            <p className="text-text-secondary text-sm leading-relaxed">
              For anything else, see our{" "}
              <Link to="/privacy" className="text-primary hover:underline">
                Privacy Policy
              </Link>{" "}
              or{" "}
              <Link to="/contact" className="text-primary hover:underline">
                get in touch
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
