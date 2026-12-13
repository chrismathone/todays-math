// Run from the repo root with Node --conditions=react-server --import tsx.
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, extname, basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const { build } = require(
  require.resolve("esbuild", { paths: [require.resolve("tsx")] }),
);
const { samples } = require("./math-srs-route-hifi/data.ts");
const root = fileURLToPath(new URL("../../", import.meta.url));
const source = join(root, "scripts/design/math-srs-route-hifi");
const target = join(root, "docs/design/mockups/math-srs-route-hifi-20261213");
const assets = new Map();
const url = (kind, buffer) =>
  `data:${kind};base64,${buffer.toString("base64")}`;
const escapeScript = (text) => text.replace(/<\/(script|style)/gi, "<\\/$1");
const serialize = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
const seconds = 25;

function imageVar(path) {
  const name = basename(path, extname(path));
  const key = `--art-${name}`;
  assets.set(key, path);
  return `var(${key})`;
}

// Feed the current product modules to the offline preview. These substitutions
// apply only to the inlined bundle and make the three prototype rounds short.
const previewPatches = {
  "rain.ts": [
    [
      "export const RAIN_SECONDS = 60",
      `export const RAIN_SECONDS = ${seconds}`,
    ],
  ],
  "crush.ts": [
    [
      "export const CRUSH_DURATION_MS = 180_000",
      `export const CRUSH_DURATION_MS = ${seconds * 1000}`,
    ],
  ],
  "board.ts": [
    ['easy: { label: "쉬움", size: 3 }', 'easy: { label: "쉬움", size: 2 }'],
  ],
  "BoardGame.tsx": [
    [
      "boardStart(pickBoardCards(cards, seed), seed, difficulty)",
      "boardStart(cards, seed, difficulty)",
    ],
    ["  onDone,\n}", "  onDone,\n  onCard,\n}"],
    [
      "  onDone: (summary: ArcadeSummary) => void;",
      "  onDone: (summary: ArcadeSummary) => void;\n  onCard?: (id: string) => void;",
    ],
    [
      '    if (cell && state.feedback?.mark === "right")',
      '    if (cell && state.feedback) onCard?.(cell.card.id);\n    if (cell && state.feedback?.mark === "right")',
    ],
  ],
  "ChosungGame.tsx": [
    ["  onDone,\n}", "  onDone,\n  onFirst,\n}"],
    [
      "  onDone: (summary: ArcadeSummary) => void;",
      "  onDone: (summary: ArcadeSummary) => void;\n  onFirst?: (id: string, good: boolean) => void;",
    ],
    [
      "    if (result && mark)\n",
      "    if (result && mark) onFirst?.(item.id, mark === 'right');\n    if (result && mark)\n",
    ],
  ],
};
const previewPlugin = {
  name: "offline-hi-fi",
  setup(builder) {
    builder.onResolve(
      { filter: /^@\/components\/(math\/MathText|fading\/FadingMath)$/ },
      () => ({
        path: join(source, "OfflineMath.tsx"),
      }),
    );
    builder.onResolve({ filter: /^\.\/FadingMath$/ }, ({ importer }) =>
      importer.includes("/components/fading/")
        ? { path: join(source, "OfflineMath.tsx") }
        : undefined,
    );
    builder.onLoad({ filter: /\.(module\.css|tsx?)$/ }, async ({ path }) => {
      const file = basename(path);
      if (file.endsWith(".module.css")) {
        const css = (await readFile(path, "utf8")).replace(
          /url\(["']?((?:\.\.\/|\/images\/)[^)"']+\.(?:webp|png|svg))["']?\)/g,
          (_, relative) =>
            imageVar(
              relative.startsWith("/")
                ? join(root, "public", relative)
                : resolve(dirname(path), relative),
            ),
        );
        return {
          contents: css,
          loader: "local-css",
          resolveDir: dirname(path),
        };
      }
      if (file === "learningSoundManifest.ts") {
        let text = await readFile(path, "utf8");
        for (const [match, audio] of [
          ...text.matchAll(/url: "(\/audio\/math-learning\/[^"]+)"/g),
        ]) {
          text = text.replace(
            match,
            `url: "${url("audio/wav", await readFile(join(root, "public", audio)))}"`,
          );
        }
        return { contents: text, loader: "ts" };
      }
      const patches = path.includes("/math-arcade/") && previewPatches[file];
      if (!patches) return;
      let text = await readFile(path, "utf8");
      for (const [oldText, nextText] of patches) {
        if (!text.includes(oldText))
          throw new Error(`Preview patch no longer matches ${file}`);
        text = text.replace(oldText, nextText);
      }
      return { contents: text, loader: file.endsWith("tsx") ? "tsx" : "ts" };
    });
  },
};

const illustrationPaths = {
  stage: "public/images/arcade/sky-stage.webp",
  map: "public/images/journey/sky-board.webp",
  rider: "public/images/journey/sky-left.webp",
  riderUp: "public/images/journey/sky-up.webp",
  riderDown: "public/images/journey/sky-down.webp",
  islandOne: "public/images/journey/sky-base1.webp",
  islandTwo: "public/images/journey/sky-base2.webp",
  islandThree: "public/images/journey/sky-base3.webp",
  rain: "public/images/arcade/rain-cover.webp",
  crush: "public/images/arcade/crush-cover.webp",
  chosung: "public/images/arcade/chosung-cover.webp",
  truth: "public/images/arcade/truth-cover.webp",
  board: "public/images/arcade/board-cover.webp",
  nextLine: "public/images/arcade/next-line-cover.webp",
  marquee: "public/images/arcade/arcade-marquee.webp",
  cabinet: join(target, "art/cabinet.webp"),
  stamp: join(target, "art/stamp.webp"),
  ticket: join(target, "art/ticket.webp"),
};
const art = Object.fromEntries(
  Object.entries(illustrationPaths).map(([id, file]) => [
    id,
    imageVar(resolve(root, file)).slice(4, -1),
  ]),
);

const result = await build({
  absWorkingDir: root,
  entryPoints: [join(source, "preview.tsx")],
  outfile: "route-preview.js",
  bundle: true,
  write: false,
  minify: true,
  jsx: "automatic",
  target: "es2022",
  legalComments: "inline",
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [previewPlugin],
});
const values = {};
for (const [key, image] of assets) {
  const width = /\/journey\/sky-board/.test(image)
    ? 880
    : /-stage\.webp$/.test(image)
      ? 900
      : /-cover\.webp$/.test(image)
        ? 340
        : 720;
  values[key] = url(
    "image/webp",
    await sharp(image)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer(),
  );
}
const artCss = `:root{${Object.keys(values)
  .sort()
  .map((key) => `${key}:url("${values[key]}")`)
  .join(";")}}`;

const katexRoot = dirname(require.resolve("katex/dist/katex.min.css"));
let mathCss = await readFile(join(katexRoot, "katex.min.css"), "utf8");
mathCss = mathCss.replace(
  /,url\(fonts\/[^)]+\) format\("(woff|truetype)"\)/g,
  "",
);
for (const [match, font] of [
  ...mathCss.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g),
]) {
  mathCss = mathCss.replace(
    match,
    `url("${url("font/woff2", await readFile(join(katexRoot, font)))}")`,
  );
}
const styles = result.outputFiles.find((file) =>
  file.path.endsWith(".css"),
).text;
const javascript = result.outputFiles.find((file) =>
  file.path.endsWith(".js"),
).text;
const shellCSS = await readFile(join(source, "preview.css"), "utf8");
const shell = `<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src data:; media-src data:">
<title>오늘 공부 · 수학 오락실</title>
<style>${artCss}\n${mathCss}\n${styles}\n${shellCSS}</style>
<div id="root"></div>
<script>window.routeData=${serialize({ elementary: samples.elementary, middle: samples.middle, art })};</script>
<script>${escapeScript(javascript)}</script></html>`;

const reviewer = await readFile(join(source, "reviewer.html"), "utf8");
const html = reviewer.replace("/* OFFLINE DOCUMENT */ null", () =>
  serialize(shell),
);
if (Buffer.byteLength(html) >= 4_000_000)
  throw new Error(`Hi-fi HTML exceeds 4 MB (${Buffer.byteLength(html)} bytes)`);
await writeFile(`${target}.html`, html);
if (process.argv.includes("--evidence")) {
  console.log(JSON.stringify(samples, null, 2));
} else {
  console.log(`Hi-fi HTML · ${Buffer.byteLength(html).toLocaleString()} bytes`);
}
