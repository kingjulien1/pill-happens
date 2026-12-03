import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { format } from "prettier";
import { BRAND_LOBES, BRAND_VIEW_BOX } from "../src/lib/brand-artwork";

const require = createRequire(import.meta.url);
const sharp = require("sharp") as typeof import("sharp").default;
const check = process.argv.includes("--check");
const appIcons = new URL("../public/icons/app/", import.meta.url);

function artwork(palette: "ink" | "launcher") {
  const paths = BRAND_LOBES.map(
    (lobe) => `  <path fill="${lobe[palette]}" d="${lobe.path}" />`,
  );
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${BRAND_VIEW_BOX}" role="img" aria-label="Pill happens">`,
    ...paths,
    "</svg>",
  ].join("\n");
}

async function emit(file: URL, contents: string | Buffer) {
  if (!check) return writeFile(file, contents);
  if (!(await readFile(file)).equals(Buffer.from(contents))) {
    throw new Error(`${file.pathname} is stale. Run npm run icons:app.`);
  }
}

async function main() {
  const logo = artwork("ink");
  const launcher = artwork("launcher");
  await emit(new URL("pill-happens.svg", appIcons), logo + "\n");
  await emit(new URL("../src/app/icon.svg", import.meta.url), launcher + "\n");

  // Embed the wordmark artwork so an offline fallback needs no second request.
  const offlineFile = new URL("../public/offline.html", import.meta.url);
  const offline = await readFile(offlineFile, "utf8");
  const slot = /<!-- BEGIN APP LOGO -->[\s\S]*?<!-- END APP LOGO -->/;
  if (!slot.test(offline)) throw new Error("Missing offline app logo slot.");
  await emit(
    offlineFile,
    await format(
      offline.replace(
        slot,
        `<!-- BEGIN APP LOGO -->\n${logo}\n<!-- END APP LOGO -->`,
      ),
      { parser: "html" },
    ),
  );

  const targets = [
    { name: "icon-192.png", size: 192, scale: 1 },
    { name: "icon-512.png", size: 512, scale: 1 },
    { name: "icon-maskable-512.png", size: 512, scale: 0.64 },
    { name: "apple-touch-icon.png", size: 180, scale: 0.8 },
  ];
  for (const { name, size, scale } of targets) {
    const side = Math.round(size * scale);
    const before = Math.floor((size - side) / 2);
    const after = size - side - before;
    let image = sharp(Buffer.from(launcher), { density: 384 }).resize(
      side,
      side,
    );
    if (scale < 1) {
      // Maskable artwork fits the central safe circle. Apple supplies its own corner mask.
      image = image.flatten({ background: "white" }).extend({
        top: before,
        left: before,
        bottom: after,
        right: after,
        background: "white",
      });
    }
    await emit(new URL(name, appIcons), await image.png().toBuffer());
  }
  console.log(
    `${check ? "Verified" : "Generated"} both SVGs, offline branding and four installation icons.`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
