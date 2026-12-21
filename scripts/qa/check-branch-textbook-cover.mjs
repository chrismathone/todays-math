/**
 * 지점관리 «교재 표지» 탭(2026-12-21 · Hi-fi H3)을 Chromium 에서 잰다 — 실제 부품(BranchTextbookCover)을
 * 지점관리 화면 틀(admin.module.css) 안에 띄운다. DB · 로그인 없음(API 는 화면 안에서 흉내 낸다).
 *
 * 1. PC 1440 · 폰 390 에서 화면이 옆으로 넘치지 않는다 · 단추 · 칸이 두 줄이 되지 않는다.
 * 2. 자리 조각 여덟 — 학원 이름 · 영문의 잉크가 조각 창 안에 든다(창이 이름을 자르지 않는다).
 * 3. 워터마크 글은 칸 안에 든다(칸 폭에 맞춰 준다).
 * 4. 상태마다 PNG — `ACADEMY_SHOTS`(기본 `.qa-artifacts/branch-textbook-cover/`).
 *
 *   node scripts/qa/check-branch-textbook-cover.mjs
 */
import assert from "node:assert/strict";
import { existsSync, realpathSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, ".qa-artifacts/branch-textbook-cover");
const shots = process.env.ACADEMY_SHOTS ?? out;
await mkdir(out, { recursive: true });
await mkdir(shots, { recursive: true });

await writeFile(
  path.join(out, "index.html"),
  '<!doctype html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
    '<body><div id="root"></div><script type="module" src="./entry.tsx"></script></body></html>',
);
await writeFile(
  path.join(out, "entry.tsx"),
  `import React from "react";
import { createRoot } from "react-dom/client";
import BranchTextbookCover from "/src/components/branch/BranchTextbookCover.tsx";
import TodayMathMark from "/src/components/brand/TodayMathMark.tsx";
import s from "/src/components/admin/admin.module.css";
import "/src/app/globals.css";
const query = new URLSearchParams(location.search);
let saved = {
  branchName: "인재원 침산",
  name: query.get("name") ?? "인재원 수학",
  latin: query.has("latin") ? query.get("latin") || null : "INJAEWON",
  saved: true,
};
const realFetch = window.fetch.bind(window);
window.fetch = async (url, init) => {
  if (String(url) !== "/api/branch/textbook-cover") return realFetch(url, init);
  if (init?.method === "PATCH") {
    const body = JSON.parse(init.body);
    saved = { ...saved, name: body.name.trim(), latin: body.latin.trim().toUpperCase() || null };
  }
  return new Response(JSON.stringify({ data: saved }), { headers: { "Content-Type": "application/json" } });
};
createRoot(document.getElementById("root")).render(
  <div className={s.shell}>
    <header className={s.header}>
      <div className={s.headerBrand}>
        <a href="#" className={s.brand}><TodayMathMark size={28} inverse /><span>오늘 수학</span></a>
        <span className={s.adminLabel}>지점관리</span>
      </div>
      <div className={s.headerRight}>
        <p className={s.navCaption}>지점 메뉴</p>
        <nav className={s.headerNav} aria-label="지점관리 메뉴">
          <a className={s.workroomLink} href="#" aria-current="page"><span aria-hidden="true">◫</span> 지점관리</a>
          <a className={s.workroomLink} href="#"><span aria-hidden="true">↗</span> 작업실로 이동</a>
        </nav>
        <div className={s.headerFooter}>
          <div className={s.identity} aria-label="로그인한 계정">
            <span className={s.avatar} aria-hidden="true">원</span>
            <span className={s.identityText}><strong>인재원 침산 원장</strong><span>owner@example.com</span></span>
          </div>
        </div>
      </div>
    </header>
    <main className={s.main}>
      <div className={s.titleRow}><div>
        <p className={s.eyebrow}>BRANCH MANAGEMENT</p>
        <h1>지점관리</h1>
        <p className={s.subtitle}>반과 학생, 지점 계정을 한곳에서 관리하세요.</p>
      </div></div>
      <nav className={s.branchTabs} aria-label="지점관리 세부 메뉴">
        <a href="#">반 관리</a><a href="#">학생 반 배정</a><a href="#">계정 관리</a><a href="#">사용 메뉴</a>
        <a href="#" aria-current="page">교재 표지</a>
      </nav>
      <BranchTextbookCover />
    </main>
  </div>,
);
`,
);

const mainModules = path.resolve(root, "../../../node_modules");
const server = await createServer({
  configFile: false,
  root,
  plugins: [react()],
  define: { "process.env": "{}" },
  resolve: { alias: { "@": path.join(root, "src") } },
  optimizeDeps: { entries: [path.join(out, "index.html")] },
  server: {
    host: "127.0.0.1",
    port: 0,
    fs: {
      allow: [
        root,
        realpathSync(path.join(root, "node_modules")),
        ...(existsSync(mainModules) ? [realpathSync(mainModules)] : []),
      ],
    },
  },
  logLevel: "error",
});
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;

const browser = await chromium.launch();
const failures = [];
const errors = [];

async function open(width, query = "") {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
  });
  page.on("pageerror", (error) => errors.push(`${width}: ${error.message}`));
  await page.goto(
    `${origin}/.qa-artifacts/branch-textbook-cover/index.html${query}`,
    { waitUntil: "domcontentloaded", timeout: 90_000 },
  );
  await page.getByLabel("학원 이름").waitFor({ timeout: 90_000 });
  await settle(page);
  return page;
}

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
}

/** 화면 넘침 · 두 줄 단추 · 조각 창이 자른 이름 · 워터마크 넘침 */
async function measure(page, label) {
  const result = await page.evaluate(() => {
    const out = { overflowX: 0, wrapped: [], clipped: [], marks: [] };
    out.overflowX = document.documentElement.scrollWidth - window.innerWidth;
    for (const el of document.querySelectorAll(
      "main button, main input, main [role=tab], main nav a",
    )) {
      if (el.tagName === "INPUT" || !el.getBoundingClientRect().width) continue;
      // 글 줄의 윗변이 둘 이상이면 두 줄이다
      const range = document.createRange();
      range.selectNodeContents(el);
      const tops = new Set(
        [...range.getClientRects()]
          .filter((rect) => rect.width > 0.5)
          .map((rect) => Math.round(rect.top / 4)),
      );
      if (tops.size > 1) out.wrapped.push(el.textContent.trim().slice(0, 20));
    }
    const targets = {
      "cover-line": ".tb-cover-title>p",
      head: ".tb-running-brand",
      back: ".tb-bind-academy",
      "cover-top": ".tb-cover-top",
      "cover-bottom": ".tb-cover-bottom b",
      foot: ".tb-footer-brand",
      spine: '.tb-bind-v[data-bind-part="academy"]',
    };
    for (const figure of document.querySelectorAll("[data-academy-slot]")) {
      const key = figure.getAttribute("data-academy-slot");
      const crop = figure.querySelector("[data-academy-crop]").getBoundingClientRect();
      if (key === "mark") {
        const canvas = figure.querySelector(".tb-bank-recall-canvas");
        const mark = figure.querySelector(".tb-bank-watermark");
        out.marks.push({
          overflow: Math.max(
            canvas.scrollWidth - canvas.clientWidth,
            mark.scrollWidth - mark.clientWidth,
          ),
          font: getComputedStyle(mark, "::before").fontSize,
          content: getComputedStyle(mark, "::before").content,
        });
        continue;
      }
      const target = figure.querySelector(targets[key]);
      if (!target) continue;
      const range = document.createRange();
      // 앞표지 맨 위는 영문 글 마디만(학교급 꼬리표는 좁은 화면에서 창 밖이어도 된다)
      const node =
        key === "cover-top"
          ? [...target.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim())
          : target;
      if (!node) continue;
      range.selectNodeContents(node);
      const ink = range.getBoundingClientRect();
      if (!ink.width) continue;
      const cut = Math.max(
        crop.left - ink.left,
        ink.right - crop.right,
        crop.top - ink.top,
        ink.bottom - crop.bottom,
      );
      if (cut > 0.5) out.clipped.push(`${key} ${cut.toFixed(1)}px`);
    }
    return out;
  });
  if (result.overflowX > 0) failures.push(`${label}: 화면 가로 넘침 ${result.overflowX}px`);
  if (result.wrapped.length) failures.push(`${label}: 두 줄 ${result.wrapped.join(", ")}`);
  if (result.clipped.length) failures.push(`${label}: 조각 창이 이름을 자름 ${result.clipped.join(", ")}`);
  for (const mark of result.marks)
    if (mark.overflow > 0) failures.push(`${label}: 워터마크 넘침 ${mark.overflow}px`);
  return result;
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true });
}

const report = [];
try {
  for (const [width, tag] of [
    [1440, "pc-1440"],
    [390, "phone-390"],
  ]) {
    // 1. 침산 값(지금 지면과 같은 이름)
    let page = await open(width);
    report.push([`${tag} 침산 값`, await measure(page, `${tag} 침산 값`)]);
    await shot(page, `${tag}-chimsan`);
    // 2. 붙여 넣은 23자 — 셈 빨강 · 저장 막힘
    await page.getByLabel("학원 이름").fill("인재원 수학학원 대구광역시 북구 침산캠퍼스");
    await settle(page);
    assert.equal(
      await page.getByRole("button", { name: "교재 표지 저장" }).isDisabled(),
      true,
      "23자면 저장 단추가 막혀야 한다",
    );
    report.push([`${tag} 23자`, await measure(page, `${tag} 23자`)]);
    await shot(page, `${tag}-over-limit`);
    await page.close();

    // 3. 한글 20자 · 영문 16자(넓은 글자) — 상한 안의 가장 긴 이름
    page = await open(width);
    await page.getByLabel("학원 이름").fill("모멘텀수학학원대구광역시북구침산캠퍼스점");
    await page.getByLabel("영문 표지").fill("wowmath momentum");
    await settle(page);
    report.push([`${tag} 20자 · 16자`, await measure(page, `${tag} 20자 · 16자`)]);
    await shot(page, `${tag}-long-20-16`);
    await page.close();

    // 4. 영문 없음 · 지점 이름(값이 없는 지점)
    page = await open(width, "?name=%EB%8D%B0%EB%AA%A8%20%EC%A7%80%EC%A0%90&latin=");
    report.push([`${tag} 영문 없음`, await measure(page, `${tag} 영문 없음`)]);
    await shot(page, `${tag}-no-latin`);
    await page.close();
  }

  // 5. 지면 전체 보기(PC)
  const page = await open(1440);
  await page.getByRole("button", { name: "지면 전체 보기" }).click();
  await page.getByRole("dialog", { name: "지면 전체 보기" }).waitFor();
  await settle(page);
  await page.screenshot({ path: path.join(shots, "pc-1440-sheets.png") });
  await page.close();
} finally {
  await browser.close();
  await server.close();
}

for (const [label, result] of report)
  console.log(
    `${label} — 가로 넘침 ${result.overflowX} · 두 줄 ${result.wrapped.length} · 잘림 ${result.clipped.length} · 워터마크 ${result.marks
      .map((mark) => `${mark.content} ${mark.font} 넘침 ${mark.overflow}`)
      .join(", ")}`,
  );
if (errors.length) failures.push(...errors.map((error) => `오류 ${error}`));
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log(`통과 — PNG: ${shots}`);
