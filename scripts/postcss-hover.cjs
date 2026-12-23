/** Native touch browsers can keep :hover active after a tap. Emit pointer-only
 * styles at build time, preserving keyboard/focus branches of mixed selectors. */
const desktopHover =
  "(min-width: 768px) and (hover: hover) and (pointer: fine)";
const pseudo = /(?<!\\):hover\b/g;

module.exports = () => ({
  postcssPlugin: "pill-desktop-hover",
  OnceExit(root, { postcss }) {
    const rules = [];
    root.walkRules((rule) => {
      if (!rule.selector.includes(":hover")) return;
      for (let parent = rule.parent; parent; parent = parent.parent) {
        if (
          parent.type === "atrule" &&
          parent.name === "media" &&
          parent.params.includes(desktopHover)
        )
          return;
      }
      rules.push(rule);
    });
    for (const rule of rules.reverse()) {
      const hover = [],
        base = [];
      for (const selector of rule.selectors) {
        const inactive = selector.replace(pseudo, ":not(*)");
        if (inactive === selector) base.push(selector);
        else {
          hover.push(selector);
          // A functional selector can also match by focus or by negation.
          if (/:(?:is|where|has|not)\(/.test(selector)) base.push(inactive);
        }
      }
      if (!hover.length) continue;
      const media = postcss.atRule({ name: "media", params: desktopHover });
      media.append(rule.clone({ selectors: hover }));
      rule.after(media);
      if (base.length) rule.selectors = base;
      else rule.remove();
    }
  },
});
module.exports.postcss = true;
