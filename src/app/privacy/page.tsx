import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Glutify",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-glutify-bg">
      <div className="mx-auto max-w-[560px] px-[22px] py-10">
        <Link href="/" className="text-[13px] font-bold text-glutify-ink-dim hover:text-glutify-ink">
          ← Back to Glutify
        </Link>

        <h1 className="font-display mt-4 text-[28px] font-extrabold tracking-tight">Privacy Policy</h1>
        <p className="mt-1 text-[12.5px] text-glutify-ink-dim">Last updated: December 21, 2026</p>

        <div className="mt-6 space-y-6 text-[13.5px] leading-relaxed text-glutify-ink">
          <section>
            <h2 className="font-display mb-2 text-base font-bold">The short version</h2>
            <p className="text-glutify-ink-dim">
              Glutify does not have user accounts, does not run ad tracking, and does not have a
              server database of user profiles. Your scan history and food bookmarks stay on your own device. The only
              things that leave your device are: what you type into the feedback form, the barcode
              number when you look up a product, anonymous visit counts (details below), and a
              one-time download of the software that powers label reading. Your photos themselves are
              never uploaded anywhere.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">What&apos;s stored on your device</h2>
            <p className="text-glutify-ink-dim">
              Your scan history, saved items, food bookmarks, and whether you&apos;ve acknowledged the
              disclaimer are all stored in your browser&apos;s local storage. This data never leaves
              your device and is not visible to us. Clearing your browser data or uninstalling the app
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
              To conserve the USDA request allowance, the server may cache public barcode results. When shared quota protection is configured, a Redis service stores only anonymous aggregate request counters, not barcode numbers, IP addresses or scan history.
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
              (Tesseract.js). The first time you use it, your browser downloads the reading software
              itself from a public CDN (jsdelivr), which sees your IP address the same way any website
              request does. Only that software is downloaded, never your photo or the text it reads.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Feedback form</h2>
            <p className="text-glutify-ink-dim">
              If you send feedback, your message and any name or email you choose to provide are sent
              via Web3Forms to the developer&apos;s inbox, so we can read and, if you left an email,
              reply to it. That&apos;s the only reason we&apos;d have your email: you gave it to us on
              purpose. We don&apos;t add it to any list or use it for anything else.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Analytics</h2>
            <p className="text-glutify-ink-dim">
              We use Cloudflare Web Analytics to see how many people visit the site and which pages
              they land on. It doesn&apos;t use cookies, doesn&apos;t fingerprint your device, and
              doesn&apos;t give us any way to identify you individually or follow you across other
              sites. It only reports aggregate counts: visits and page views. We have no advertising
              trackers of any kind.
            </p>
            <p className="mt-3 text-glutify-ink-dim">
              The one other thing that isn&apos;t analytics but is worth noting here: the CDN request
              described above when you first use the Photo tab, which is standard for how that
              software is distributed, not something we set up to track you.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Changes</h2>
            <p className="text-glutify-ink-dim">
              If Glutify adds features that change what data is collected (for example, a shared
              database for Safe Spots), this page will be updated first.
            </p>
          </section>

          <section>
            <h2 className="font-display mb-2 text-base font-bold">Contact</h2>
            <p className="text-glutify-ink-dim">
              Questions about this policy: reach out through the feedback form in the app, or email{" "}
              <a
                href="mailto:pranavsuri829@gmail.com"
                className="underline decoration-1 underline-offset-2 hover:text-glutify-ink-dim"
              >
                pranavsuri829@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
