import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { build } = require(
  require.resolve("esbuild", { paths: [require.resolve("tsx")] }),
);
const root = fileURLToPath(new URL("../../", import.meta.url));
const source = join(root, "scripts/design/stepwise-write-wire");
const target = join(
  root,
  "docs/design/mockups/stepwise-write-wire-20261213.html",
);

const [template, productCss, previewCss, font, bundle] = await Promise.all([
  readFile(join(source, "reviewer.html"), "utf8"),
  readFile(join(root, "src/components/stepwise/stepwise.module.css"), "utf8"),
  readFile(join(source, "preview.css"), "utf8"),
  readFile(join(root, "public/fonts/PretendardVariable.woff2")),
  build({
    absWorkingDir: root,
    entryPoints: [join(source, "preview.ts")],
    bundle: true,
    minify: true,
    write: false,
    target: "es2022",
    charset: "utf8",
  }),
]);

// Reuse the product's shared shell, controls and responsive sizes. The later
// product rules reference image-based boards and views outside this prototype.
const boardStart = productCss.indexOf("/* ── 판(");
if (boardStart < 0)
  throw new Error("Could not locate the shared Stepwise CSS.");
const fontCss = `@font-face{font-family:"Pretendard Variable";font-style:normal;font-weight:45 920;font-display:swap;src:url(data:font/woff2;base64,${font.toString("base64")}) format("woff2")}`;
const styles = [fontCss, productCss.slice(0, boardStart), previewCss].join(
  "\n",
);
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = template
  .replace("/* INLINE STYLES */", () => styles)
  .replace("/* INLINE BUNDLE */", () => script);
const size = Buffer.byteLength(html);
if (size >= 3_000_000) throw new Error(`HTML exceeds 3 MB (${size} bytes).`);
await writeFile(target, html);
console.log(`Stepwise Write Wire · ${size} bytes`);
