// Copies the on-device OCR runtime and language data into public/ocr so OCR works with no internet.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const out = join("public", "ocr");
mkdirSync(out, { recursive: true });
const nm = "node_modules";
const copy = (from, name) => copyFileSync(from, join(out, name ?? from.split(/[\\/]/).pop()));

copy(join(nm, "tesseract.js", "dist", "worker.min.js"));
for (const f of readdirSync(join(nm, "tesseract.js-core"))) if (/lstm\.wasm\.js$/.test(f)) copy(join(nm, "tesseract.js-core", f));
for (const lang of ["eng", "tam"]) {
  const src = join(nm, "@tesseract.js-data", lang, "4.0.0", `${lang}.traineddata.gz`);
  if (!existsSync(src)) throw new Error(`missing OCR language data: ${src}`);
  copy(src);
}
console.log("OCR assets ready in public/ocr");
