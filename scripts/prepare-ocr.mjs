import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Generate the public assets from lockfile-pinned upstream npm packages.
// Only LSTM cores and compressed EN/FR data are needed; no third-party CDN at runtime.
const dest = "public/ocr/v7";
const core = "node_modules/tesseract.js-core";
rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync("node_modules/tesseract.js/dist/worker.min.js", join(dest, "worker.min.js"));
for (const file of ["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"]) {
  cpSync(join(core, file), join(dest, file));
}
for (const lang of ["eng", "fra"]) {
  const source = `node_modules/@tesseract.js-data/${lang}/4.0.0_best_int/${lang}.traineddata.gz`;
  cpSync(source, join(dest, `${lang}.traineddata.gz`));
}
cpSync("node_modules/tesseract.js/LICENSE.md", join(dest, "TESSERACT-JS-LICENSE.md"));
cpSync(join(core, "LICENSE"), join(dest, "TESSERACT-CORE-LICENSE.txt"));
const notice = ["Tesseract.js and Tesseract.js-core (Apache-2.0)",
  "English and French model data: Tesseract language data, Apache-2.0; see https://github.com/tesseract-ocr/tessdata_best",
  "Package sources: https://github.com/naptha/tesseract.js, https://github.com/naptha/tesseract.js-core",
  "Models distributed by @tesseract.js-data/eng and @tesseract.js-data/fra (npm package metadata: MIT; repository https://github.com/naptha/tessdata).",
].join("\n");
writeFileSync(join(dest, "NOTICE.txt"), notice + "\n");
console.log("Prepared same-origin OCR worker, language data and licenses:", dest);
