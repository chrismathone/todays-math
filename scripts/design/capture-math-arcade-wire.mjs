/**
 * 수학 오락실 Wire 시안(build-math-arcade-wire.mjs 가 만든 HTML)을 머리 없는 크롬으로 그려
 * ① 글꼴이 실렸는지 ② 폰 틀(390 × 844) · PC 틀(1280 × 800) 안에서 넘치는 것이 없는지 재고
 * ③ PNG 를 뽑는다(폰은 2배, PC 는 1배 — PC 그림은 pc-*.png).
 *   node scripts/design/capture-math-arcade-wire.mjs [출력 폴더] [--rows]
 * 출력 폴더의 기본은 docs/design/mockups/math-arcade-wire-20261211 이다.
 * --rows 를 주면 안마다 세 화면을 한 줄로 찍은 row-a ~ row-e 도 뽑는다(검토용 — 저장소에는 안 넣었다).
 * 문제가 하나라도 있으면 종료 코드 1.
 */
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../..");
const DOC = join(REPO, "docs/design/mockups/math-arcade-wire-20261211.html");
const args = process.argv.slice(2);
const ROWS = args.includes("--rows");
const OUT = resolve(
  args.find((a) => !a.startsWith("--")) ??
    join(REPO, "docs/design/mockups/math-arcade-wire-20261211"),
);
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 2,
});
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(pathToFileURL(DOC).href);
await page.evaluate(() => document.fonts.ready);

const report = await page.evaluate(() => {
  const faces = [...document.fonts].map((f) => `${f.family}:${f.status}`);
  const out = {
    faces,
    pretendard: document.fonts.check("13px Pretendard"),
    screens: [],
  };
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
    const nav = root.querySelector("[data-nav]");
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
for (const s of report.screens) {
  console.log(
    `${s.problems.length ? "✗" : "✓"} ${s.id.padEnd(13)} 아래 여유 ${String(s.slack).padStart(4)}px${s.problems.length ? "\n    " + s.problems.join("\n    ") : ""}`,
  );
  bad += s.problems.length;
}

for (const fig of await page.$$("figure.shot:not(.pc)")) {
  const id = await fig.getAttribute("id");
  await fig.screenshot({ path: join(OUT, `${id}.png`) });
}
// PC 그림은 1배로 — 틀이 이미 1280 폭이라 2배면 파일만 커진다
const wide = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
await wide.goto(pathToFileURL(DOC).href);
await wide.evaluate(() => document.fonts.ready);
for (const fig of await wide.$$("figure.shot.pc")) {
  const id = await fig.getAttribute("id");
  await fig.screenshot({ path: join(OUT, `${id}.png`) });
}
await wide.close();
await (await page.$("#compare")).screenshot({ path: join(OUT, "compare.png") });
await (await page.$("#notes")).screenshot({ path: join(OUT, "notes.png") });
if (ROWS)
  for (const key of ["a", "b", "c", "d", "e"])
    await (
      await page.$(`#variant-${key}`)
    ).screenshot({ path: join(OUT, `row-${key}.png`) });

console.log("콘솔 오류:", errors.length ? errors.join(" | ") : "없음");
bad += errors.length;
console.log(bad ? `문제 ${bad}건` : "문제 없음");
console.log(`PNG: ${OUT}`);
await browser.close();
if (bad) process.exitCode = 1;
