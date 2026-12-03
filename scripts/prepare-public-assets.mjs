import { randomUUID } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";

// Installed clients discover updates by comparing the bytes served at /sw.js.
const release =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  (process.argv.includes("--production") ? randomUUID() : "development");
const worker = await readFile(
  new URL("./service-worker.js", import.meta.url),
  "utf8",
);
await writeFile(
  "public/sw.js",
  worker.replace('"__APP_RELEASE__"', () => JSON.stringify(release)),
);

const destination = "public/sleep-ocr";
await mkdir(destination, { recursive: true });
const files = [
  ["tesseract.js/dist/worker.min.js", "worker.min.js"],
  [
    "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
    "eng.traineddata.gz",
  ],
  ...["", "-simd", "-relaxedsimd"].map((variant) => {
    const name = `tesseract-core${variant}-lstm.wasm.js`;
    return ["tesseract.js-core/" + name, name];
  }),
];
await Promise.all(
  files.map(([source, name]) =>
    copyFile("node_modules/" + source, destination + "/" + name),
  ),
);
