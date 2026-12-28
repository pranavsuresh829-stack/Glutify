import Link from "next/link";
import type { Metadata } from "next";
import { publicPage, SOCIAL_IMAGE } from "../../lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy | Glutify",
  description: "How Glutify processes label checks, bookmarks, analytics and feedback.",
  alternates: { canonical: publicPage("/privacy") },
  robots: { index: false, follow: false },
  openGraph: { title: "Glutify Privacy Policy", description: "How Glutify handles data.", url: publicPage("/privacy"), siteName: "Glutify", type: "website", images: [SOCIAL_IMAGE] },
  twitter: { card: "summary_large_image", title: "Glutify Privacy Policy", description: "How Glutify handles data.", images: [SOCIAL_IMAGE] },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-glutify-bg">
      <div className="mx-auto max-w-[560px] px-[22px] py-10">
        <Link href="/" className="text-[13px] font-bold text-glutify-ink-dim hover:text-glutify-ink">
          ← Back to Glutify
        </Link>

        <h1 className="font-display mt-4 text-[28px] font-extrabold tracking-tight">Privacy Policy</h1>
        <p className="mt-1 text-[12.5px] text-glutify-ink-dim">Last updated: December 27, 2026</p>

        <div className="mt-6 space-y-6 text-[13.5px] leading-relaxed text-glutify-ink">
          <section>
            <h2 className="font-display mb-2 text-base font-bold">The short version</h2>
            <p className="text-glutify-ink-dim">
              Glutify does not have user accounts, does not run ad tracking, and does not have a
              server database of user profiles. Your scan history and food bookmarks stay on your own device. The only
              things that leave your device are: what you type into the feedback form, the barcode
              number when you look up a product, privacy-conscious website analytics (details below), requests to download the software that powers label reading and publicly available product photos, and search terms when you choose to open an external dining map (details below). Your photos themselves are
              never uploaded anywhere.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">What&apos;s stored on your device</h2>
            <p className="text-glutify-ink-dim">
              Your scan history, saved items, food bookmarks, and whether you&apos;ve acknowledged the
              disclaimer are all stored in your browser&apos;s local storage. This data is not uploaded to Glutify or visible to us. If you choose to open a map for a saved spot, only its place name and city are included in that external search. Clearing your browser data or uninstalling the app
              deletes it permanently.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Barcode lookups</h2>
            <p className="text-glutify-ink-dim">
              When you look up a barcode, the barcode number is sent to{" "}
              <a
                href="https://world.openfoodfacts.org"
                target="_blank"
                rel="noreferrer"
                className="underline decoration-1 underline-offset-2 hover:text-glutify-ink-dim"
              >
                Open Food Facts
              </a>
              , a free, independent product database. If a record is missing or incomplete and the service is configured, the barcode
              is sent to a Glutify server endpoint that queries USDA FoodData Central. The endpoint does not send
              your photo, ingredient text, scan history, or account information. The service and hosting providers
              may process standard network and request metadata. See the data providers&apos; privacy policies.
              To conserve the USDA request allowance, the server may cache public barcode results. When shared quota protection is configured, a Redis service stores aggregate usage counters and short-lived, keyed network buckets (derived from the connection address and expiring after two minutes) to prevent abuse. Raw IP addresses, barcode numbers and scan history are not stored in those Redis counters.
              The Canadian recall feed is fetched through a Glutify server endpoint, without sending your
              barcode or personal scan history.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Photo and camera use</h2>
            <p className="text-glutify-ink-dim">
              Photos you take or upload for barcode scanning or label reading are processed entirely in
              your browser. They are never uploaded to us or to any server. Once you leave the page,
              they&apos;re gone.
            </p>
            <p className="mt-3 text-glutify-ink-dim">
              To read text off a label, the Photo tab uses an on-device reading engine
              (Tesseract.js). When you request label reading, your browser downloads its worker, OCR software and English/French model files from Glutify’s hosting. Only the software is downloaded; neither your photo nor its extracted text is uploaded.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Spots and external dining searches</h2>
            <p className="text-glutify-ink-dim">
              Spots stores your bookmarks, visit status and private notes locally. We do not request
              your precise location or upload your list. When you choose to open Google Maps, the
              search sends either your entered city and selected place category or the saved place name
              and city to Google. Private notes and visit status are not included. External dining
              links are governed by their providers&apos; privacy policies. Browsing or typing in Spots
              does not make a map request.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Feedback form</h2>
            <p className="text-glutify-ink-dim">
              If you send feedback, your selected category, message, and email (only if you choose to provide one) are sent
              via Web3Forms to the developer&apos;s inbox, so we can read and, if you left an email,
              reply to it. That&apos;s the only reason we&apos;d have your email: you gave it to us on
              purpose. We don&apos;t add it to any list or use it for anything else. No scan result, history, barcode, photo, or bookmark is automatically included with feedback. Web3Forms processes the submission and ordinary network metadata under its own privacy policy. There is no sign-in, and feedback can be submitted without supplying an email.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Analytics</h2>
            <p className="text-glutify-ink-dim">
              We use Vercel Web Analytics to measure page views, estimated visitors, referral
              sources, general geographic region and browser/device categories. Vercel does not use
              analytics cookies; it estimates unique visitors using a request-derived identifier
              that resets daily. Only public page views (home, About, and Privacy) are sent, with query strings and fragments
              stripped. We do not send barcode numbers, ingredient text, photos, scan results, saved
              items, restaurant bookmarks or health information to analytics. Glutify honors
              browser Do Not Track and Global Privacy Control signals for analytics events.
              We do not use advertising trackers. See <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noreferrer" className="underline">Vercel&apos;s analytics privacy information</a>.
            </p>
            <p className="mt-3 text-glutify-ink-dim">
              We also use Vercel Speed Insights on the home and About pages to sample page performance, such as loading and layout responsiveness, and browser, device and network categories. We sample 25% of page loads, strip URL query strings and fragments, honor Do Not Track and Global Privacy Control for these events, and do not send scan contents or custom events. Vercel uses a pseudonymous device identifier that rotates daily. See <a href="https://vercel.com/docs/speed-insights/privacy-policy" target="_blank" rel="noreferrer" className="underline">Vercel&apos;s Speed Insights privacy information</a>.
            </p>
            <p className="mt-3 text-glutify-ink-dim">
              Product photos, when available, are fetched directly from Open Food Facts’ image host. Its hosting provider may process ordinary request metadata; we do not send personal information or your photos to it.
            </p>
          </section>

          {process.env.NEXT_PUBLIC_FEEDBACK_CAPTCHA === "1" && <section>
            <h2 className="font-display mb-2 text-base font-bold">Feedback spam prevention</h2>
            <p className="text-glutify-ink-dim">The feedback form loads hCaptcha only when opened to help block automated submissions. hCaptcha processes connection and interaction data for verification. See <a href="https://www.hcaptcha.com/privacy" target="_blank" rel="noreferrer" className="underline">its privacy policy</a>. Verification does not send your scan history or photos.</p>
          </section>}
          <section>
            <h2 className="font-display mb-2 text-base font-bold">Changes</h2>
            <p className="text-glutify-ink-dim">
              If Glutify adds features that change what data is collected (for example, a shared
              database for Spots), this page will be updated first.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Contact</h2>
            <p className="text-glutify-ink-dim">
              Questions about this policy? Reach out through the feedback form on the
              <Link href="/" className="ml-1 underline decoration-1 underline-offset-2">Glutify home page</Link>.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
