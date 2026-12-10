/**
 * 수학 오락실 Hi-fi — 캔버스에 올리는 아트보드가 저장소 시안과 같은 그림인지 화소로 견준다.
 *   node scripts/design/compare-math-arcade-hifi-canvas.mjs [출력 폴더]
 * 출력 폴더의 기본은 .qa-artifacts/math-arcade-hifi/compare 이다(저장소에 안 든다).
 *
 * 왜 따로 재는가 — 넘침 검사(capture-math-arcade-hifi.mjs)는 시안 문서 안의 화면을 잰다. 캔버스의 아트보드는
 * 그 문서 밖에서 혼자 서고, 올린 그림의 주소를 머리의 규칙으로 옮겨 싣는다. 화면 조각이 문서의 전역 규칙에
 * 기대고 있으면 캔버스에서만 다르게 그려진다 — 2026-12-11 에 80장 가운데 56장이 그랬다(단추 글꼴 · 상자 크기 · 문단 여백).
 *
 * 하는 일 — 그림 · 글꼴을 로컬 주소로 바꿔 아트보드를 다시 짓고(build … --asset-root), 캔버스 런타임 없이 파일
 * 그대로 열어 시안의 같은 화면과 1배로 찍어 견준다. 캔버스 화면 자체를 재는 것은 아니다 — 올리는 파일이 시안과
 * 같은 그림인지까지다.
 *
 * 판정 — 한 채널이라도 48 넘게 다른 화소가 있으면 어긋남(글자 · 상자 · 색이 달라지면 이만큼 벌어진다).
 * 10 넘게 다른 화소는 수만 적는다 — 큰 그림을 5배 넘게 줄여 쓰는 자리(H3 목록의 섬 그림)는 줄이는 계산의
 * 잡음으로 드문드문 30 ~ 40 까지 다르다.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, "../..");
const OUT = resolve(
  process.argv[2] ?? join(REPO, ".qa-artifacts/math-arcade-hifi/compare"),
);
const CANVAS = join(OUT, "canvas");
mkdirSync(OUT, { recursive: true });

const built = spawnSync(
  process.execPath,
  [
    join(HERE, "build-math-arcade-hifi.mjs"),
    `--canvas=${CANVAS}`,
    `--font=${pathToFileURL(join(REPO, "public/fonts/PretendardVariable.woff2")).href}`,
    `--asset-root=${pathToFileURL(join(REPO, "public/images")).href}`,
  ],
  { encoding: "utf8" },
);
if (built.status !== 0) {
  console.error(built.stderr || built.stdout);
  process.exit(1);
}

const SHOTS = [
  "lobby",
  "a-play",
  "b-play",
  "c-play",
  "d-play",
  "e-play",
  "a-wrong",
  "a-end",
];
const SKINS = ["h1", "h2", "h3", "h4", "h5"];
const camel = (id) =>
  id.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());

const browser = await chromium.launch();
const docPage = await browser.newPage({
  viewport: { width: 1400, height: 900 },
  deviceScaleFactor: 1,
});
await docPage.goto(
  pathToFileURL(
    join(REPO, "docs/design/mockups/math-arcade-hifi-20261211.html"),
  ).href,
);
await docPage.evaluate(() => document.fonts.ready);
// 시안의 틀을 화면 왼쪽 위 정수 자리에 붙여 찍는다 — 문서 흐름 속 자리는 소수 화소라 한 줄이 더 찍힌다
await docPage.addStyleTag({
  content:
    "[data-cmp]{position:fixed !important;left:0 !important;top:0 !important;z-index:99999 !important;border:0 !important;border-radius:0 !important;box-shadow:none !important}",
});
const cmpPage = await browser.newPage();
await cmpPage.goto("about:blank");

let bad = 0;
let noisy = 0;
const rows = [];
for (const skin of SKINS) {
  for (const pc of [false, true]) {
    for (const shot of SHOTS) {
      const w = pc ? 1280 : 390;
      const h = pc ? 800 : 844;
      const file = `Hf${skin.toUpperCase()}${pc ? "Pc" : "Phone"}${camel(shot)}.dc.html`;
      const id = `${skin}-${pc ? "pc" : "phone"}-${shot}`;
      const page = await browser.newPage({
        viewport: { width: w, height: h },
        deviceScaleFactor: 1,
      });
      const failed = [];
      // support.js 는 캔버스가 주는 런타임이다 — 여기에는 없다
      page.on("requestfailed", (r) => {
        if (!r.url().endsWith("support.js"))
          failed.push(r.url().split("/").pop());
      });
      await page.goto(pathToFileURL(join(CANVAS, "project", file)).href);
      await page.evaluate(() => document.fonts.ready);
      const meta = await page.evaluate(() => {
        const r = document.querySelector("x-dc > div").getBoundingClientRect();
        return {
          rootH: Math.round(r.height),
          docW: document.documentElement.scrollWidth,
          font: [...document.fonts].some(
            (f) => f.family === "Pretendard" && f.status === "loaded",
          ),
        };
      });
      const a = await page.screenshot({
        clip: { x: 0, y: 0, width: w, height: h },
      });
      await page.close();
      await docPage.evaluate((figureId) => {
        for (const node of document.querySelectorAll("[data-cmp]"))
          node.removeAttribute("data-cmp");
        document
          .querySelector(`#${figureId} .phone, #${figureId} .pcframe`)
          .setAttribute("data-cmp", "1");
      }, id);
      const b = await docPage.screenshot({
        clip: { x: 0, y: 0, width: w, height: h },
      });
      const diff = await cmpPage.evaluate(
        async ({ a, b }) => {
          const load = async (b64) => {
            const img = new Image();
            img.src = `data:image/png;base64,${b64}`;
            await img.decode();
            return img;
          };
          const [ia, ib] = await Promise.all([load(a), load(b)]);
          if (ia.width !== ib.width || ia.height !== ib.height)
            return {
              size: `${ia.width}x${ia.height} / ${ib.width}x${ib.height}`,
            };
          const w = ia.width;
          const h = ia.height;
          const read = (img) => {
            const ctx = new OffscreenCanvas(w, h).getContext("2d");
            ctx.drawImage(img, 0, 0);
            return ctx.getImageData(0, 0, w, h).data;
          };
          const da = read(ia);
          const db = read(ib);
          let small = 0;
          let big = 0;
          let x0 = w;
          let y0 = h;
          let x1 = -1;
          let y1 = -1;
          for (let i = 0; i < da.length; i += 4) {
            const d = Math.max(
              Math.abs(da[i] - db[i]),
              Math.abs(da[i + 1] - db[i + 1]),
              Math.abs(da[i + 2] - db[i + 2]),
            );
            if (d <= 10) continue;
            small += 1;
            if (d > 48) big += 1;
            const x = (i / 4) % w;
            const y = Math.floor(i / 4 / w);
            if (x < x0) x0 = x;
            if (y < y0) y0 = y;
            if (x > x1) x1 = x;
            if (y > y1) y1 = y;
          }
          return { small, big, box: small ? `${x0},${y0}~${x1},${y1}` : "" };
        },
        { a: a.toString("base64"), b: b.toString("base64") },
      );
      const wrong =
        Boolean(diff.size) ||
        diff.big > 0 ||
        meta.rootH !== h ||
        meta.docW > w + 1 ||
        !meta.font ||
        failed.length > 0;
      if (wrong) {
        bad += 1;
        writeFileSync(join(OUT, `${id}-canvas.png`), a);
        writeFileSync(join(OUT, `${id}-doc.png`), b);
      } else if (diff.small > 0) noisy += 1;
      if (wrong || diff.small > 0)
        rows.push(
          `${wrong ? "✗" : "·"} ${id.padEnd(18)} ${
            diff.size
              ? `크기 다름 ${diff.size}`
              : `48 넘게 다른 화소 ${diff.big} · 10 넘게 ${diff.small} (${diff.box})`
          }${meta.rootH !== h ? ` · 뿌리 높이 ${meta.rootH}` : ""}${meta.docW > w + 1 ? ` · 문서 폭 ${meta.docW}` : ""}${meta.font ? "" : " · 글꼴 안 실림"}${failed.length ? ` · 못 받은 것 ${failed.join(", ")}` : ""}`,
        );
    }
  }
}
await browser.close();
if (rows.length) console.log(rows.join("\n"));
console.log(
  bad
    ? `어긋난 화면 ${bad}장 — 두 그림을 ${OUT} 에 남겼다`
    : `80장 모두 시안과 같다(48 넘게 다른 화소 0)${noisy ? ` — ${noisy}장은 줄인 그림의 잡음뿐` : ""}`,
);
process.exit(bad ? 1 : 0);
