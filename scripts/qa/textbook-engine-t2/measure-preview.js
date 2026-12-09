// Executed in the pinned Orca page. Inspect rendered glyphs, not scrollWidth
// alone (KaTeX children can paint outside a block without changing that width).
(async () => {
  await document.fonts.load('15px "TM Noto Serif KR"');
  await document.fonts.ready;
  const blocks = [...document.querySelectorAll(".content,.ans,.sol")];
  const overflows = blocks.flatMap((block, index) => {
    const rect = block.getBoundingClientRect();
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let text;
    let right = rect.left;
    let left = rect.right;
    while ((text = walker.nextNode())) {
      if (text.parentElement?.closest(".katex-mathml")) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      for (const r of range.getClientRects()) {
        right = Math.max(right, r.right);
        left = Math.min(left, r.left);
      }
    }
    for (const element of block.querySelectorAll(".katex-html .base,svg")) {
      const r = element.getBoundingClientRect();
      right = Math.max(right, r.right);
      left = Math.min(left, r.left);
    }
    return right > rect.right + 1 || left < rect.left - 1
      ? [
          {
            block: index,
            overflowPx: Math.max(right - rect.right, rect.left - left),
            text: block.textContent.slice(0, 100),
          },
        ]
      : [];
  });
  return {
    viewportWidth: window.innerWidth,
    items: document.querySelectorAll(".item").length,
    katexErrors: document.querySelectorAll(
      '.katex-error,[style*="color:#cc0000"],[style*="color: rgb(204, 0, 0)"]',
    ).length,
    fontsFailed: [...document.fonts]
      .filter((font) => font.status === "error")
      .map((font) => font.family),
    bodyFontLoaded: [...document.fonts].some(
      (font) =>
        font.family.replaceAll('"', "") === "TM Noto Serif KR" &&
        font.status === "loaded",
    ),
    overflows,
  };
})();
