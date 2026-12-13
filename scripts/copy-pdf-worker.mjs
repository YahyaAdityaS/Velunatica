import { copyFile, cp, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pdfjs = resolve(root, "node_modules/pdfjs-dist");
const publicDir = resolve(root, "public");

const files = [
  ["build/pdf.worker.min.mjs", "pdf.worker.min.mjs"],
];
const folders = [
  ["wasm", "pdfjs/wasm"],
  ["cmaps", "pdfjs/cmaps"],
  ["standard_fonts", "pdfjs/standard_fonts"],
  ["iccs", "pdfjs/iccs"],
];

for (const [source, target] of files) {
  const destination = resolve(publicDir, target);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(resolve(pdfjs, source), destination);
}

for (const [source, target] of folders) {
  await cp(resolve(pdfjs, source), resolve(publicDir, target), {
    recursive: true,
    force: true,
  });
}
