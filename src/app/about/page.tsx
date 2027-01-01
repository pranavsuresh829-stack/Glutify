import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ScanBarcode, Camera, AlignLeft, Bell, MapPin } from "lucide-react";
import { publicPage, SOCIAL_IMAGE } from "../../lib/site";

const title = "How Glutify Works | Gluten Label Checks";
const description = "Learn how Glutify looks up barcodes, reads English and French ingredient labels, flags possible gluten sources and links to Canadian food recalls. Understand its limitations.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: publicPage("/about") },
  openGraph: { title, description, url: publicPage("/about"), siteName: "Glutify", type: "website", locale: "en_CA", images: [SOCIAL_IMAGE] },
  twitter: { card: "summary_large_image", title, description, images: [SOCIAL_IMAGE] },
};

const methods = [
  { icon: ScanBarcode, name: "Barcode lookup", text: "Searches Open Food Facts and, for missing or incomplete records when available, USDA FoodData Central. Product records may be incomplete, outdated or from a different market." },
  { icon: Camera, name: "Photo of a label", text: "Reads English and French label photos on your device. Review and correct the extracted ingredient text before checking it." },
  { icon: AlignLeft, name: "Paste ingredients", text: "Checks the ingredient and allergen text you enter against a list of possible gluten sources and precautionary terms." },
] as const;

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-[720px] px-5 pb-12 pt-5 sm:px-8 sm:pt-9">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" aria-label="Glutify home" className="font-display text-[29px] font-extrabold tracking-[-0.07em]">glut<span className="text-[#687e00]">ify</span>.</Link>
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-bold"><ArrowLeft size={16} aria-hidden="true" /> Back to app</Link>
      </header>
      <section className="mt-6 rounded-[26px] bg-glutify-lime-soft p-5 sm:p-8">
        <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-[42px]">Gluten label checks, made simpler.</h1>
        <p className="mt-3 max-w-[510px] text-sm leading-relaxed text-[#394012] sm:text-base">Glutify Beta helps you review ingredient labels and spot terms worth checking more closely. It is free to test, with no account required. It is not clinically validated.</p>
        <Link href="/" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-glutify-ink px-5 py-3 text-sm font-bold text-glutify-lime">Open Glutify <ArrowRight size={17} aria-hidden="true" /></Link>
      </section>
      <section className="mt-8">
        <h2 className="font-display text-xl font-extrabold">Three ways to check a label</h2>
        <div className="mt-3 divide-y divide-glutify-line rounded-2xl border border-glutify-line bg-white px-4 sm:px-5">
          {methods.map(({icon: Icon, name, text}) => <div key={name} className="flex items-start gap-3 py-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-glutify-panel-2"><Icon size={22} aria-hidden="true" /></span><div><h3 className="font-bold">{name}</h3><p className="mt-1 text-sm leading-relaxed text-glutify-ink-dim">{text}</p></div></div>)}
        </div>
      </section>
      <section className="mt-8">
        <h2 className="font-display text-xl font-extrabold">More than the label scanner</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-glutify-line bg-white p-4"><Bell size={22} aria-hidden="true" /><h3 className="mt-3 font-bold">Canadian food recalls</h3><p className="mt-1 text-sm leading-relaxed text-glutify-ink-dim">Browse relevant official Canadian food recall notices and open the original notices for details.</p></div>
          <div className="rounded-2xl border border-glutify-line bg-white p-4"><MapPin size={22} aria-hidden="true" /><h3 className="mt-3 font-bold">Dining spots</h3><p className="mt-1 text-sm leading-relaxed text-glutify-ink-dim">Explore external map searches and keep a private list of places to try. Listings and visit history are not verified safety ratings.</p></div>
        </div>
      </section>
      <section className="mt-8 rounded-2xl border border-glutify-line bg-white p-5">
        <h2 className="font-display text-xl font-extrabold">What Glutify cannot tell you</h2>
        <p className="mt-2 text-sm leading-relaxed text-glutify-ink-dim">Glutify is an informational keyword-checking tool, not a guarantee that food is gluten-free or safe for you. It screens gluten-related terms only, not all food allergens; wheat allergy and celiac disease are different. It cannot detect cross-contact, determine the gluten content of food, or verify restaurant preparation. Do not use a result to decide whether a food is safe to eat. Always read the full physical label and confirm uncertain information with the manufacturer or restaurant. For celiac disease or food allergies, follow a qualified medical professional&apos;s guidance.</p>
      </section>
      <section className="mt-8">
        <h2 className="font-display text-xl font-extrabold">Frequently asked questions</h2>
        <dl className="mt-3 space-y-4 text-sm leading-relaxed">
          <div><dt className="font-bold">Do I need to download an app or create an account?</dt><dd className="mt-1 text-glutify-ink-dim">No. Use Glutify in your browser. You can also add it to your phone&apos;s home screen.</dd></div>
          <div><dt className="font-bold">Are my label photos uploaded?</dt><dd className="mt-1 text-glutify-ink-dim">No. Label reading happens in your browser. Scan history and saved dining spots stay on your device. Read our <Link href="/privacy" className="font-semibold underline underline-offset-2">privacy policy</Link> for details.</dd></div>
          <div><dt className="font-bold">What if a barcode is missing?</dt><dd className="mt-1 text-glutify-ink-dim">Try a photo or paste the full ingredient and allergen label directly. A missing record does not establish food safety.</dd></div>
        </dl>
      </section>
      <footer className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-glutify-line pt-5 text-sm font-bold"><Link href="/" className="inline-flex min-h-11 items-center gap-2 underline underline-offset-2">Open Glutify <ArrowRight size={16} aria-hidden="true" /></Link><Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-2">Privacy policy</Link></footer>
    </main>
  );
}
