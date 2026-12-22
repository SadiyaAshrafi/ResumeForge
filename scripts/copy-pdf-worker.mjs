import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const source = resolve(
  process.cwd(),
  "node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs"
);
const destination = resolve(process.cwd(), "public/pdf.worker.min.mjs");

mkdirSync(dirname(destination), { recursive: true });
copyFileSync(source, destination);
