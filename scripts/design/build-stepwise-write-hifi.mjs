import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { build } = require(
  require.resolve("esbuild", { paths: [require.resolve("tsx")] }),
);
const root = new URL("../../", import.meta.url);
const source = new URL("scripts/design/stepwise-write-hifi/", root);
const target = new URL(
  "docs/design/mockups/stepwise-write-hifi-20261213.html",
  root,
);
const read = (path, base = root) => readFile(new URL(path, base), "utf8");

async function dataUrl(path, mime) {
  const file = await readFile(new URL(path, root));
  return `data:${mime};base64,${file.toString("base64")}`;
}

const [template, product, preview, pretendard, mathItalic, bundle] =
  await Promise.all([
    read("reviewer.html", source),
    read("src/components/stepwise/stepwise.module.css"),
    read("preview.css", source),
    dataUrl("public/fonts/PretendardVariable.woff2", "font/woff2"),
    dataUrl("node_modules/katex/dist/fonts/KaTeX_Math-Italic.woff2", "font/woff2"),
    build({
      absWorkingDir: fileURLToPath(root),
      entryPoints: [fileURLToPath(new URL("preview.ts", source))],
      bundle: true,
      minify: true,
      write: false,
      target: "es2022",
      charset: "utf8",
    }),
  ]);

// Keep the app's tokens, progress header and board assets in sync with the product.
const shellEnd = product.indexOf(".workspace {");
const boardStart = product.indexOf(".boardChalk {");
const boardEnd = product.indexOf("@keyframes boardWrite");
if (!(shellEnd > 0 && boardStart > shellEnd && boardEnd > boardStart)) {
  throw new Error("Could not locate the Stepwise shell and boards.");
}
const boardCss = product.slice(boardStart, boardEnd);
const assetPaths = [
  ...new Set(boardCss.match(/\/images\/stepwise\/boards\/[\w.-]+/g)),
];
if (assetPaths.length !== 8)
  throw new Error("Expected eight Stepwise board assets.");
const assets = await Promise.all(
  assetPaths.map(async (path) => [
    path,
    await dataUrl(
      `public${path}`,
      path.endsWith(".png") ? "image/png" : "image/svg+xml",
    ),
  ]),
);
const boards = assets.reduce(
  (css, [path, url]) => css.replaceAll(path, url),
  boardCss,
);
// 입력칸의 x 만 기울인다 — 풀이 줄과 같은 글꼴의 기운 꼴을 먼저 찾고, 없는 기기는 KaTeX 수식 x 로.
const fonts = `
@font-face{font-family:"Pretendard Variable";font-weight:45 920;src:url(${pretendard}) format("woff2")}
@font-face{font-family:"Stepwise Italic X";src:local("Cambria Italic"),local("Cambria-Italic"),local("Georgia Italic"),local("Georgia-Italic"),local("Noto Serif Italic"),local("NotoSerif-Italic"),url(${mathItalic}) format("woff2");unicode-range:U+0078}
`;
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = template
  .replace("/* INLINE STYLES */", () =>
    [fonts.trim(), product.slice(0, shellEnd), boards, preview].join("\n"),
  )
  .replace("/* INLINE BUNDLE */", () => script);
const size = Buffer.byteLength(html);
if (size >= 6_000_000) throw new Error(`HTML exceeds 6 MB (${size} bytes).`);
await writeFile(target, html);
console.log(`Stepwise Write Hi-fi · ${size} bytes`);
