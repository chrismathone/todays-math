/**
 * 교재 만들기 «2 구성 확인»(E안)을 Chromium 에서 잰다 — 실제 부품(AutoCreatePanel → QuickCreateReview),
 * 실제 화면 틀(옆 메뉴 240px · 쪽 여백 16px 20px). DB · AI 호출 없음.
 *
 * 1. 1280 · 1440 · 1024 폭에서 미리보기의 줄마다 «줄 끝 남는 칸 < 카드 한 장 폭»
 *    · 오른쪽 크게 보기가 왼쪽 아래로 넘지 않음(빈 곳이 안 남게) · 크게 보기에 실제 원고가 그려짐.
 * 2. 1280 화면 넷을 `.qa-artifacts/dialogue/lane-create-ui-*.png` 로 남긴다.
 *
 * 크게 보기의 원고는 실제 마른 실행이다 — 먼저 만든다(시험 DB · PGlite, AI 없음):
 *   TEXTBOOK_PREVIEW_DUMP=$PWD/.qa-artifacts/quick-create-review/preview.json \
 *     npx vitest run src/__tests__/unit/textbookQuickCreatePreview.test.ts --maxWorkers=2
 * 그다음: node scripts/qa/check-quick-create-review.mjs
 *
 * 개념서형 화면은 형태 문(`TEXTBOOK_CONCEPT_FORMATS_OPEN`)이 닫혀 있어 이 검사에서만 `?open` 으로 연다.
 */
import assert from "node:assert/strict";
import { existsSync, realpathSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium, expect } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, ".qa-artifacts/quick-create-review");
const shots =
  process.env.QA_SHOTS_DIR ??
  path.resolve(root, "../../../todays-math/.qa-artifacts/dialogue");
await mkdir(out, { recursive: true });
await mkdir(shots, { recursive: true });
if (!existsSync(path.join(out, "preview.json")))
  throw new Error("preview.json 이 없습니다 — 위의 마른 실행을 먼저 돌리세요.");

const units = [
  ["1. 소인수분해", "소수와 거듭제곱"],
  ["1. 소인수분해", "소인수분해"],
  ["1. 소인수분해", "공약수와 최대공약수"],
  ["1. 소인수분해", "공배수와 최소공배수"],
  ["1. 소인수분해", "최대공약수와 최소공배수의 활용"],
  ["2. 정수와 유리수", "정수와 유리수"],
  ["2. 정수와 유리수", "수의 대소관계"],
  ["2. 정수와 유리수", "유리수의 덧셈과 뺄셈"],
].map(([chapter, section], index) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  label: `${chapter} · ${section}`,
  chapter,
  section,
  problemCount: 16,
  conceptCount: 4,
}));

await writeFile(
  path.join(out, "index.html"),
  '<!doctype html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<script>globalThis.__QA_OPEN_FORMATS__ = location.search.includes("open");</script>' +
    '</head><body><div id="root"></div><script type="module" src="./entry.tsx"></script></body></html>',
);
await writeFile(
  path.join(out, "entry.tsx"),
  `import React from "react";
import { createRoot } from "react-dom/client";
import { AutoCreatePanel } from "/src/components/textbook/AutoCreatePanel.tsx";
import studio from "/src/components/textbook/textbook.module.css";
import "/src/app/globals.css";
import "katex/dist/katex.min.css";
import "./frame.css";
import fixture from "./preview.json";
const units = ${JSON.stringify(units)};
const api = {
  listUnits: async () => ({ units }),
  preview: async (body) => ({
    ...fixture,
    conceptFormatReady: !body.conceptFormat || body.conceptFormat === "dialogue",
  }),
  create: (body) => {
    window.__created = body;
    return new Promise(() => {});
  },
};
createRoot(document.getElementById("root")).render(
  <main className="qa-frame">
    <div className={studio.studio}>
      <AutoCreatePanel api={api} onCreated={async () => {}} />
    </div>
  </main>,
);
`,
);
await writeFile(
  path.join(out, "frame.css"),
  "body{margin:0;background:var(--learn-bg)}.qa-frame{margin-left:240px;padding:16px 20px;min-width:0}",
);

/** The formats gate is a constant; only this check opens it, by `?open`. */
const openFormats = {
  name: "qa-open-concept-formats",
  enforce: "pre",
  transform(code, id) {
    if (!id.endsWith("quickCreateComponentList.ts")) return null;
    const gate = "TEXTBOOK_CONCEPT_FORMATS_OPEN: boolean = false";
    assert.ok(code.includes(gate), "형태 문 상수를 찾지 못했습니다.");
    return code.replace(
      gate,
      "TEXTBOOK_CONCEPT_FORMATS_OPEN: boolean = globalThis.__QA_OPEN_FORMATS__ === true",
    );
  },
};

const server = await createServer({
  configFile: false,
  root,
  plugins: [react(), openFormats],
  define: { "process.env": "{}" },
  resolve: { alias: { "@": path.join(root, "src") } },
  optimizeDeps: { entries: [path.join(out, "index.html")] },
  server: {
    host: "127.0.0.1",
    port: 0,
    fs: { allow: [root, realpathSync(path.join(root, "node_modules"))] },
  },
  logLevel: "error",
});

let browser;
const failures = [];
const measurements = [];
const errors = [];

async function openReview(width, query = "") {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.on("pageerror", (error) => errors.push(`${width}: ${error.message}`));
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
  await page.goto(`${origin}/.qa-artifacts/quick-create-review/index.html${query}`, {
    waitUntil: "domcontentloaded",
    timeout: 90_000,
  });
  await page.getByRole("combobox", { name: "끝 범위" }).waitFor({ timeout: 90_000 });
  await page.getByRole("combobox", { name: "학년" }).selectOption("중1");
  await page.getByRole("option", { name: units.at(-1).section }).first().waitFor({ state: "attached" });
  await page
    .getByRole("combobox", { name: "끝 범위" })
    .selectOption(units.at(-1).id);
  await page.getByRole("button", { name: "이 범위로 교재 만들기" }).click();
  await page.getByRole("button", { name: "이 구성으로 조판 시작" }).waitFor();
  const aside = page.getByRole("complementary", { name: "선택한 쪽" });
  await aside.locator(".tb-measure").first().waitFor({ timeout: 30_000 });
  // Fonts and portraits settle the large view's height.
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  return page;
}

/** Rows of the 구성 미리보기, as the eye reads them: cards grouped by their top. */
async function measure(page) {
  return page.getByRole("region", { name: "구성 미리보기" }).evaluate((grid) => {
    const style = getComputedStyle(grid);
    const box = grid.getBoundingClientRect();
    const inner = {
      left: box.left + parseFloat(style.paddingLeft),
      right: box.right - parseFloat(style.paddingRight),
    };
    const figures = [...grid.querySelectorAll("figure")].map((figure) => {
      const rect = figure.getBoundingClientRect();
      return {
        name: figure.querySelector("figcaption")?.textContent?.trim() ?? "",
        wide: figure.hasAttribute("data-wide"),
        top: Math.round(rect.top),
        left: rect.left,
        right: rect.right,
        width: rect.width,
        height: rect.height,
      };
    });
    const card = figures.find((figure) => !figure.wide);
    const rows = new Map();
    for (const figure of figures) rows.set(figure.top, [...(rows.get(figure.top) ?? []), figure]);
    const work = grid.parentElement.getBoundingClientRect();
    const aside = document.querySelector('aside[aria-label="선택한 쪽"]').getBoundingClientRect();
    const large = document.querySelector('aside[aria-label="선택한 쪽"] .tb-measure')?.getBoundingClientRect();
    return {
      grid: { width: inner.right - inner.left, columns: style.gridTemplateColumns.split(" ").length },
      cardWidth: card.width,
      cardHeight: card.height,
      rows: [...rows.values()].map((row) => ({
        cards: row.map((figure) => figure.name.split(" ×")[0]),
        leftover: inner.right - Math.max(...row.map((figure) => figure.right)),
      })),
      work: { top: work.top, bottom: work.bottom },
      aside: { top: aside.top, bottom: aside.bottom, width: aside.width },
      largeHeight: large?.height ?? 0,
      split: getComputedStyle(grid.closest("[data-layout]")).gridTemplateColumns,
    };
  });
}

try {
  await server.listen();
  browser = await chromium.launch({ headless: true });
  for (const width of [1280, 1440, 1024]) {
    const page = await openReview(width);
    const result = await measure(page);
    measurements.push({ width, ...result });
    for (const [index, row] of result.rows.entries())
      if (row.leftover >= result.cardWidth)
        failures.push(
          `${width}: ${index + 1}째 줄 끝에 ${row.leftover.toFixed(0)}px 가 남습니다(카드 ${result.cardWidth.toFixed(0)}px) — ${row.cards.join(" · ")}`,
        );
    const beside = result.aside.top < result.work.bottom;
    // 옆 메뉴가 있는 1280 · 1440 은 E안대로 나란히(오른쪽 크게 보기), 1024 는 아래로 내려간다.
    if (beside !== (width >= 1280))
      failures.push(`${width}: 크게 보기가 ${beside ? "옆" : "아래"}에 섭니다`);
    if (beside && result.aside.bottom > result.work.bottom + 2)
      failures.push(
        `${width}: 크게 보기가 미리보기 아래로 ${(result.aside.bottom - result.work.bottom).toFixed(0)}px 넘습니다`,
      );
    if (result.largeHeight < 100) failures.push(`${width}: 크게 보기에 원고가 그려지지 않았습니다`);
    await page.screenshot({ path: path.join(out, `review-${width}.png`), fullPage: true });
    await page.close();
  }

  // 1280 화면 넷.
  const shot = (name) => path.join(shots, `lane-create-ui-${name}.png`);
  {
    const page = await openReview(1280);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: shot("dialogue-basic"), fullPage: true });
    // 끌기 중: «유형·실전 문제»를 «개념 정리» 앞으로 끄는 중 — 순서 바꾸기 공용 끌기(원장님 2026-12-08
    // «손잡이(⠿ · ≡) 없이 카드째 끈다»). 진짜 마우스로 카드 한가운데를 눌러 옮긴다 — 손잡이 · 브라우저 끌기 없음.
    const grid = page.getByRole("region", { name: "구성 미리보기" });
    const handles = await grid.evaluate((node) => ({
      glyphs: /[⠿≡]/.test(node.textContent ?? ""),
      draggable: node.querySelectorAll('[draggable="true"]').length,
      surfaces: node.querySelectorAll("[data-reorder-handle]").length,
      buttons: node.querySelectorAll("figure button").length,
      grab: getComputedStyle(node.querySelector("[data-reorder-handle]")).cursor,
    }));
    if (handles.glyphs) failures.push("끌기: 손잡이 표지(⠿ · ≡)가 보입니다");
    if (handles.draggable) failures.push(`끌기: 브라우저 끌기 카드 ${handles.draggable}장`);
    if (handles.surfaces !== handles.buttons)
      failures.push(`끌기: 카드째 끌기 ${handles.surfaces} / 카드 단추 ${handles.buttons}`);
    if (handles.grab !== "grab") failures.push(`끌기: 끌 수 있는 카드의 커서가 ${handles.grab}`);
    const from = await grid.getByRole("button", { name: "유형·실전 문제 크게 보기" }).boundingBox();
    const to = await grid.getByRole("button", { name: "개념 정리 크게 보기" }).boundingBox();
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    const toX = to.x + to.width * 0.2;
    const toY = to.y + to.height / 2;
    await page.mouse.move(toX, toY, { steps: 12 });
    await expect(page.locator("figure[data-reorder-dragging]")).toHaveCount(1);
    await expect(page.locator("[data-reorder-drop='before']")).toHaveCount(1);
    await page.waitForTimeout(150);
    await page.screenshot({ path: shot("dragging"), fullPage: true });
    // 그만두기(Esc) — 차례는 그대로 두고 크게 보기로 간다.
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(page.locator("figure[data-reorder-dragging]")).toHaveCount(0);
    // 크게 보기 · 유형 문제.
    await page.getByRole("button", { name: "유형·실전 문제 크게 보기" }).click();
    const aside = page.getByRole("complementary", { name: "선택한 쪽" });
    await aside.locator(".tb-problem").first().waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.screenshot({ path: shot("large-practice"), fullPage: true });
    await page.close();
  }
  {
    const page = await openReview(1280, "?open");
    await page.getByRole("radio", { name: "개념서형" }).click();
    await page.getByRole("button", { name: /바다/ }).click();
    await expect(page.getByRole("button", { name: "등장인물 바꾸기" })).toHaveCount(0);
    await page
      .getByRole("complementary", { name: "선택한 쪽" })
      .getByText(/새 원고 준비 중/)
      .waitFor();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: shot("book-ocean"), fullPage: true });
    await page.close();
  }

  await writeFile(
    path.join(out, "report.json"),
    JSON.stringify({ measurements, failures, errors }, null, 2),
  );
  for (const { width, grid, cardWidth, rows, aside, work } of measurements)
    console.log(
      `${width}px: 칸 ${grid.columns} · 카드 ${cardWidth.toFixed(0)}px · 줄 ${rows.length} · 줄 끝 남는 칸 최대 ${Math.max(...rows.map((row) => row.leftover)).toFixed(1)}px · 크게 보기 ${aside.top < work.bottom ? `옆(왼쪽보다 ${(work.bottom - aside.bottom).toFixed(0)}px 짧음)` : "아래"}`,
    );
  assert.deepEqual(errors, []);
  assert.deepEqual(failures, []);
  console.log("구성 확인: 세 폭 모두 줄 끝 남는 칸 < 카드 한 장 · 크게 보기 높이 맞음. 화면 넷 저장.");
} finally {
  await browser?.close();
  await server.close();
}
