import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { format } from "prettier";
import { BrandArtwork } from "../src/components/layout/brand-artwork";

const require = createRequire(import.meta.url);
const sharp = require("sharp") as typeof import("sharp").default;
const check = process.argv.includes("--check");
const appIcons = new URL("../public/icons/app/", import.meta.url);

function artwork(tile?: { inset: number; radius: number }) {
  return renderToStaticMarkup(
    createElement(BrandArtwork, {
      idPrefix: "brand",
      label: "Pill happens",
      tile,
    }),
  );
}

async function emit(file: URL, contents: string | Buffer) {
  if (!check) return writeFile(file, contents);
  if (!(await readFile(file)).equals(Buffer.from(contents))) {
    throw new Error(`${file.pathname} is stale. Run npm run icons:app.`);
  }
}

async function main() {
  const logo = artwork();
  const launcher = artwork({ inset: 16, radius: 32 });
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
    { name: "icon-192.png", size: 192, svg: launcher },
    { name: "icon-512.png", size: 512, svg: launcher },
    // Let the OS cut the corners. Keep maskable artwork within the safe circle.
    {
      name: "icon-maskable-512.png",
      size: 512,
      svg: artwork({ inset: 26, radius: 0 }),
    },
    {
      name: "apple-touch-icon.png",
      size: 180,
      svg: artwork({ inset: 16, radius: 0 }),
    },
  ];
  for (const { name, size, svg } of targets) {
    const png = await sharp(Buffer.from(svg), { density: 384 })
      .resize(size, size)
      .png()
      .toBuffer();
    await emit(new URL(name, appIcons), png);
  }
  console.log(
    `${check ? "Verified" : "Generated"} both SVGs, offline branding and four installation icons.`,
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
