import { CHECK, DEFINITE, TRACE_PHRASES } from "../lib/glutenCheck";

const GROUPS = [
  {
    title: "Gluten-source terms",
    dot: "bg-glutify-danger",
    desc: "These terms can identify gluten sources. Check the full label, context and any gluten-free claim; this list is not exhaustive.",
    items: DEFINITE,
  },
  {
    title: "Check closer, could go either way",
    dot: "bg-glutify-warn",
    desc: "These are ambiguous. Check the complete ingredient list and the manufacturer if unclear. This list includes oats and ingredients that may require more context.",
    items: CHECK,
  },
  {
    title: "Cross-contamination warnings",
    dot: "bg-glutify-ink-dim",
    desc: "These are precautionary statements, not proof of an ingredient. Cross-contact can occur even without a warning.",
    items: TRACE_PHRASES,
  },
];

export default function GuideTab() {
  return (
    <div>
      <h2 className="mb-3.5 text-xs font-bold uppercase tracking-wide text-glutify-ink-dim">
        Hidden Gluten Cheat Sheet
      </h2>
      <p className="mb-4 text-xs leading-relaxed text-glutify-ink-dim">Based on Canadian label-reading guidance. <a href="https://celiac.ca/resources/food-labelling/" target="_blank" rel="noreferrer" className="underline">Read Celiac Canada’s guidance.</a></p>
      <a href="https://celiac.ca/gluten-free-product-finder/" target="_blank" rel="noreferrer" className="mb-5 block rounded-2xl border border-glutify-line bg-glutify-panel-2 p-3">
        <p className="font-bold text-sm">Find certified products ↗</p>
        <p className="mt-1 text-xs leading-relaxed text-glutify-ink-dim">Browse Celiac Canada&apos;s official product finder. Check current packaging and product details; the directory is not real-time.</p>
      </a>
      {GROUPS.map((g, i) => (
        <div key={g.title} className={i < GROUPS.length - 1 ? "mb-5" : ""}>
          <div className="font-display mb-1.5 flex items-center gap-2.5 text-[14.5px] font-bold tracking-tight">
            <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${g.dot}`} />
            {g.title}
          </div>
          <div className="mb-2.5 text-[12.5px] leading-relaxed text-glutify-ink-dim">{g.desc}</div>
          <div className="flex flex-wrap gap-1.5">
            {g.items.map((item) => (
              <span
                key={item}
                className="font-mono rounded-full border border-glutify-line bg-glutify-panel-2 px-2.5 py-1.5 text-[11px]"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
