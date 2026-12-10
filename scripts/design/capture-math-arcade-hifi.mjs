/**
 * 수학 오락실 Hi-fi 시안(build-math-arcade-hifi.mjs 가 만든 HTML)을 머리 없는 크롬으로 그려
 * ① 글꼴이 실렸는지 ② 그림이 다 실렸는지(<img> · 배경 그림) ③ 폰 틀(390 × 844) · PC 틀(1280 × 800)
 * 안에서 넘치는 것이 없는지 재고 ④ PNG 를 뽑는다(폰은 2배, PC 는 1배).
 *   node scripts/design/capture-math-arcade-hifi.mjs [출력 폴더] [--sheets] [--only=h1,h2]
 * 출력 폴더의 기본은 docs/design/mockups/math-arcade-hifi-20261211 이다.
 * --sheets 를 주면 옷마다 여덟 화면을 한 장에 모은 sheet-<옷>-phone / -pc 도 뽑는다(검토용 — 저장소에는 안 넣는다).
 * 문제가 하나라도 있으면 종료 코드 1.
 */
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");
const DOC = join(REPO, "docs/design/mockups/math-arcade-hifi-20261211.html");
const args = process.argv.slice(2);
const SHEETS = args.includes("--sheets");
const ONLY = args
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",");
const OUT = resolve(
  args.find((a) => !a.startsWith("--")) ??
    join(REPO, "docs/design/mockups/math-arcade-hifi-20261211"),
);
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 2,
});
const errors = [];
const failed = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
page.on("requestfailed", (r) => failed.push(r.url().split("/").pop()));
await page.goto(pathToFileURL(DOC).href);
await page.waitForLoadState("networkidle");
await page.evaluate(() => document.fonts.ready);

const report = await page.evaluate(async () => {
  const faces = [...document.fonts].map((f) => `${f.family}:${f.status}`);
  const out = {
    faces,
    pretendard: document.fonts.check("13px Pretendard"),
    screens: [],
    images: { img: 0, bg: 0, broken: [] },
  };
  // 배경 그림은 <img> 가 아니라 «실렸는지»를 브라우저가 말해 주지 않는다 — 주소마다 따로 실어 본다
  const bgUrls = new Set();
  for (const node of document.querySelectorAll("figure.shot *")) {
    const cs = getComputedStyle(node);
    for (const value of [cs.backgroundImage, cs.borderImageSource])
      for (const hit of value.matchAll(/url\("?([^")]+)"?\)/g))
        bgUrls.add(hit[1]);
  }
  await Promise.all(
    [...bgUrls].map(
      (url) =>
        new Promise((done) => {
          const probe = new Image();
          probe.onload = () => {
            if (!probe.naturalWidth) out.images.broken.push(url);
            done();
          };
          probe.onerror = () => {
            out.images.broken.push(url);
            done();
          };
          probe.src = url;
        }),
    ),
  );
  out.images.bg = bgUrls.size;
  for (const img of document.querySelectorAll("figure.shot img")) {
    out.images.img += 1;
    if (!img.complete || !img.naturalWidth) out.images.broken.push(img.src);
  }

  for (const fig of document.querySelectorAll("figure.shot")) {
    const pc = fig.classList.contains("pc");
    const frame = fig.querySelector(pc ? ".pcframe" : ".phone");
    const root = frame.firstElementChild;
    // PC 의 뿌리는 폭이 흐르고 높이가 자란다 — 틀(1280 × 800)의 안쪽에 대어 잰다
    const fr = frame.getBoundingClientRect();
    const rr = pc
      ? {
          left: fr.left + frame.clientLeft,
          right: fr.left + frame.clientLeft + frame.clientWidth,
          bottom: fr.top + frame.clientTop + frame.clientHeight,
        }
      : root.getBoundingClientRect();
    const problems = [];
    if (pc) {
      const over = Math.round(
        root.getBoundingClientRect().height - frame.clientHeight,
      );
      if (over > 0) problems.push(`틀 세로 넘침 ${over}px`);
      if (root.scrollWidth > frame.clientWidth + 1)
        problems.push(`틀 가로 넘침 ${root.scrollWidth - frame.clientWidth}px`);
    } else {
      if (root.scrollHeight > root.clientHeight + 1)
        problems.push(
          `틀 세로 넘침 ${root.scrollHeight - root.clientHeight}px`,
        );
      if (root.scrollWidth > root.clientWidth + 1)
        problems.push(`틀 가로 넘침 ${root.scrollWidth - root.clientWidth}px`);
    }
    // 내용이 끝나는 자리 — 폰: 아래 메뉴가 있으면 그 위, 없으면 내용 칸의 바닥 · PC: 틀의 바닥
    const ct = root.querySelector("[data-ct]");
    const nav = pc ? null : root.querySelector("[data-nav]");
    const limit = pc
      ? rr.bottom
      : nav
        ? nav.getBoundingClientRect().top
        : ct.getBoundingClientRect().bottom;
    let lowest = 0;
    for (const kid of ct.children)
      lowest = Math.max(lowest, kid.getBoundingClientRect().bottom);
    const slack = Math.round(limit - lowest);
    if (slack < 6) problems.push(`내용이 아래 한계를 ${-slack}px 넘거나 붙음`);
    for (const node of root.querySelectorAll("*")) {
      // 일부러 면 밖으로 잘라 그리는 장식(배경 그림 조각)은 잘림이 뜻이다
      if (node.closest("[data-clip]")) continue;
      const r = node.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (r.right > rr.right + 0.5 || r.left < rr.left - 0.5)
        problems.push(
          `가로 밖: <${node.tagName.toLowerCase()}> «${(node.textContent || "").trim().slice(0, 18)}» ${Math.round(r.left - rr.left)}~${Math.round(r.right - rr.left)}`,
        );
      if (
        (node.tagName === "BUTTON" || node.tagName === "A") &&
        (node.scrollWidth > node.clientWidth + 1 ||
          node.scrollHeight > node.clientHeight + 1)
      )
        problems.push(
          `단추 안 넘침: «${node.textContent.trim().slice(0, 18)}» ${node.scrollWidth}x${node.scrollHeight} > ${node.clientWidth}x${node.clientHeight}`,
        );
      // 누르는 자리는 44px 이상(아래 메뉴는 앱의 실제 치수 그대로라 뺀다)
      if (
        node.tagName === "BUTTON" &&
        (r.height < 43.5 || r.width < 43.5) &&
        !node.closest("[data-nav]")
      )
        problems.push(
          `작은 단추: «${node.textContent.trim().slice(0, 18)}» ${Math.round(r.width)}x${Math.round(r.height)}`,
        );
      // 글이 제 칸 밖으로 새는 것(가로) — 보기 · 칸 · 알약
      if (
        node.children.length === 0 &&
        node.scrollWidth > node.clientWidth + 1 &&
        getComputedStyle(node).display !== "inline"
      )
        problems.push(
          `글 넘침: «${(node.textContent || "").trim().slice(0, 18)}» ${node.scrollWidth} > ${node.clientWidth}`,
        );
    }
    out.screens.push({ id: fig.id, slack, problems });
  }
  return out;
});

console.log(
  "글꼴:",
  report.faces.join(", "),
  "| Pretendard 쓸 수 있음:",
  report.pretendard,
);
let bad = report.pretendard ? 0 : 1;
if (!report.pretendard)
  console.log("✗ 앱 글꼴(Pretendard)이 안 실렸다 — 대체 글꼴로 잰 값이다");
console.log(
  `그림: <img> ${report.images.img}개 · 배경 그림 주소 ${report.images.bg}개 · 못 실은 것 ${report.images.broken.length}개`,
);
for (const url of report.images.broken) console.log(`  ✗ ${url}`);
bad += report.images.broken.length;
for (const s of report.screens) {
  if (ONLY && !ONLY.some((k) => s.id.startsWith(`${k}-`))) continue;
  console.log(
    `${s.problems.length ? "✗" : "✓"} ${s.id.padEnd(18)} 아래 여유 ${String(s.slack).padStart(4)}px${s.problems.length ? "\n    " + s.problems.join("\n    ") : ""}`,
  );
  bad += s.problems.length;
}

const wanted = async (fig) => {
  const id = await fig.getAttribute("id");
  return !ONLY || ONLY.some((k) => id.startsWith(`${k}-`)) ? id : null;
};
for (const fig of await page.$$("figure.shot:not(.pc)")) {
  const id = await wanted(fig);
  if (id) await fig.screenshot({ path: join(OUT, `${id}.png`) });
}
// PC 그림은 1배로 — 틀이 이미 1280 폭이라 2배면 파일만 커진다
const wide = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
await wide.goto(pathToFileURL(DOC).href);
await wide.waitForLoadState("networkidle");
await wide.evaluate(() => document.fonts.ready);
for (const fig of await wide.$$("figure.shot.pc")) {
  const id = await wanted(fig);
  if (id) await fig.screenshot({ path: join(OUT, `${id}.png`) });
}
if (SHEETS)
  for (const section of await wide.$$("section.variant")) {
    const id = (await section.getAttribute("id")).replace("skin-", "");
    if (ONLY && !ONLY.includes(id)) continue;
    const rows = await section.$$(".row");
    await rows[0].screenshot({ path: join(OUT, `sheet-${id}-phone.png`) });
    await rows[1].screenshot({ path: join(OUT, `sheet-${id}-pc-1.png`) });
    await rows[2].screenshot({ path: join(OUT, `sheet-${id}-pc-2.png`) });
  }
await wide.close();
await (await page.$("#notes")).screenshot({ path: join(OUT, "notes.png") });
await (await page.$("#ask")).screenshot({ path: join(OUT, "ask.png") });

console.log(
  "콘솔 오류:",
  errors.length ? errors.join(" | ") : "없음",
  "| 못 받은 요청:",
  failed.length ? failed.join(", ") : "없음",
);
bad += errors.length + failed.length;
console.log(bad ? `문제 ${bad}건` : "문제 없음");
console.log(`PNG: ${OUT}`);
await browser.close();
if (bad) process.exitCode = 1;
