import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const postcss = require("postcss");
const desktopHover = require("../../scripts/postcss-hover.cjs");

test("touch layouts keep focus and selection styles while desktop retains hover", async () => {
  const { root } = await postcss([desktopHover()]).process(
    ".card:hover,.selected{color:red}.action:is(:focus-visible,:hover){color:blue}",
    { from: undefined },
  );
  assert.equal(root.nodes[0].selector, ".selected");
  assert.equal(root.nodes[2].selector, ".action:is(:focus-visible,:not(*))");
  for (const index of [1, 3]) {
    const media = root.nodes[index];
    assert.equal(media.params, "(min-width: 768px) and (hover: hover) and (pointer: fine)");
    assert.match(media.first.selector, /:hover/);
  }
});
