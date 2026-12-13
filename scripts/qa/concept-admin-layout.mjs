/**
 * 오늘 개념 H3 실측. 오늘 개념 원장 화면 확인을 사용한다.
 * BASE=http://127.0.0.1:3217 node scripts/qa/concept-admin-layout.mjs [--report]
 * 개발 서버만 허용한다. 모든 API는 개발 화면 응답만 사용하고 실제 영상은 열지 않는다.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const BASE = new URL(process.env.BASE ?? "http://127.0.0.1:3217");
assert(["localhost", "127.0.0.1"].includes(BASE.hostname));
const report = process.argv.includes("--report");
const OUT = path.resolve(
  report
    ? "docs/planning/tracks/reports/concept-page-impl-20261213"
    : "scratch/concept-admin-h3",
);
const H3 = path.resolve(
  "docs/planning/tracks/reports/concept-page-hifi-20261213",
);
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-background-networking", "--disable-sync"],
});
const metrics = {
  chrome: browser.version(),
  external: 0,
  errors: [],
  scenes: [],
  regressions: [],
};
const failure = [];
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  deviceScaleFactor: 1,
  locale: "ko-KR",
  timezoneId: "Asia/Seoul",
  reducedMotion: "reduce",
  serviceWorkers: "block",
});
let still = "";
await context.route("**/*", async (route) => {
  const url = new URL(route.request().url());
  if (
    url.hostname === "www.youtube-nocookie.com" &&
    /^\/embed\/h3example\d\d$/.test(url.pathname)
  ) {
    return route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="ko"><style>body{margin:0;background:#14243d}img{width:100%;display:block}span{position:fixed;bottom:10px;right:10px;background:white;border-radius:4px;padding:6px 10px;color:#172b4d;font:600 12px system-ui}</style><img alt="H3 판서 예시" src="${still}"><span>영상 예시</span></html>`,
    });
  }
  if (url.protocol === "file:" || url.protocol === "data:")
    return route.continue();
  if (url.origin !== BASE.origin) {
    metrics.external++;
    return route.abort();
  }
  if (url.pathname.startsWith("/api/")) {
    if (url.pathname.startsWith("/api/concept"))
      metrics.errors.push("개발 화면 응답 누락");
    if (url.pathname === "/api/dev/unified/ai")
      return route.fulfill({
        json: {
          enabled: false,
          mode: "subscription-cli",
          defaultProvider: "codex",
          providers: [],
        },
      });
    return route.fulfill({
      status: 404,
      json: { error: { message: "개발 예시" } },
    });
  }
  return route.continue();
});
async function open(query, width = 1280) {
  const page = await context.newPage();
  await page.setViewportSize({ width, height: 900 });
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => {
    metrics.errors.push(e.name);
  });
  await page.goto(BASE.origin + "/dev/concept-hifi?" + query + "#concept", {
    waitUntil: "domcontentloaded",
    timeout: 180_000,
  });
  const table = page.getByRole("table", { name: "반별 이번 주 차시" });
  const menu = page
    .getByRole("navigation", { name: "작업실 메뉴" })
    .getByRole("button", { name: "오늘 개념" });
  await page.waitForFunction(
    () => typeof window.__conceptHifiFetch === "function",
    undefined,
    { timeout: 45000 },
  );
  await menu.waitFor({ timeout: 15000 });
  if (!(await table.isVisible())) await menu.click();
  await table.waitFor({ timeout: 15_000 });
  await page.addStyleTag({
    content: "nextjs-portal { display:none !important }",
  });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

// 형제 요소끼리, 실제 조작끼리 1px를 넘겨 겹친 곳을 센다. 공용 창의 세로 스크롤은 따로 기록한다.
function measure() {
  const root =
    document.querySelector("dialog[open]") ??
    document.querySelector("[data-workspace-page-header]").parentElement;
  const rect = (el) => el.getBoundingClientRect();
  const label = (el) =>
    el.tagName +
    " " +
    (el.getAttribute("aria-label") || el.innerText || "").trim().slice(0, 24);
  const shown = (el) =>
    el instanceof HTMLElement &&
    rect(el).width > 0 &&
    rect(el).height > 0 &&
    !el.closest(
      "script,style,option,svg,math,.katex-mathml,.katex-html,colgroup",
    ) &&
    getComputedStyle(el).visibility !== "hidden";
  const all = [root, ...root.querySelectorAll("*")].filter(shown);
  const overflow = [],
    overlap = [],
    controls = [],
    affordance = [],
    scroll = [];
  let pairs = 0;
  const clipped = (el) => {
    const box = rect(el);
    const boundary = el.closest('dialog[open] > div[class*="body"]');
    if (!boundary) return box;
    const b = rect(boundary);
    return {
      left: Math.max(b.left, box.left),
      right: Math.min(b.right, box.right),
      top: Math.max(b.top, box.top),
      bottom: Math.min(b.bottom, box.bottom),
    };
  };
  function compare(a, b, kind) {
    const box = kind === "조작" ? clipped : rect;
    const r = box(a),
      s = box(b);
    pairs++;
    if (
      Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1 &&
      Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1
    )
      overlap.push([kind, label(a), label(b)]);
  }
  if (document.documentElement.scrollWidth > innerWidth + 1)
    overflow.push([
      "페이지",
      document.documentElement.scrollWidth - innerWidth,
    ]);
  for (const el of all) {
    const style = getComputedStyle(el);
    if (style.display !== "inline" && el.clientWidth) {
      const x = el.scrollWidth - el.clientWidth,
        y = el.scrollHeight - el.clientHeight;
      if (x > 1) overflow.push(["가로", label(el), x]);
      if (y > 1 && style.overflowY !== "visible") {
        if (style.overflowY === "auto" || style.overflowY === "scroll")
          scroll.push([label(el), y]);
        else overflow.push(["세로", label(el), y]);
      }
    }
    if (
      el.matches(
        "button:enabled,a[href],label:has(input[type=checkbox]),select:enabled",
      )
    ) {
      controls.push(el);
      if (style.cursor !== "pointer" || rect(el).height < 43.99)
        affordance.push([label(el), rect(el).height, style.cursor]);
    }
    if (el.matches("th,td,tr,h2,h3") && style.cursor === "pointer")
      affordance.push([label(el), "불필요한 커서"]);
    if (style.display === "inline" || el.matches("select,.katex")) continue;
    const children = [...el.children].filter(
      (c) =>
        shown(c) &&
        getComputedStyle(c).display !== "inline" &&
        !["fixed", "absolute"].includes(getComputedStyle(c).position),
    );
    for (let i = 0; i < children.length; i++) {
      for (let j = i + 1; j < children.length; j++) {
        if (
          el.tagName === "TBODY" &&
          rect(children[j]).top >= rect(children[i]).bottom - 1
        )
          break;
        compare(children[i], children[j], "형제");
      }
    }
  }
  controls.sort((a, b) => rect(a).top - rect(b).top);
  for (let i = 0; i < controls.length; i++)
    for (
      let j = i + 1;
      j < controls.length &&
      rect(controls[j]).top < rect(controls[i]).bottom - 1;
      j++
    )
      compare(controls[i], controls[j], "조작");
  const dimensions = (el) =>
    el
      ? [rect(el).x, rect(el).y, rect(el).width, rect(el).height].map(
          Math.round,
        )
      : null;
  return {
    width: innerWidth,
    height: document.documentElement.scrollHeight,
    objects: all.length,
    pairs,
    overflow,
    overlap,
    affordance,
    scroll,
    table: dimensions(root.querySelector("table")),
    plate: dimensions(root.querySelector("aside")),
  };
}
async function capture(page, key) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  const m = await page.evaluate(measure);
  assert.equal(m.width, 1280);
  metrics.scenes.push({ key, ...m });
  if (m.overflow.length || m.overlap.length || m.affordance.length)
    failure.push(key);
  await page.screenshot({
    path: path.join(OUT, "impl-" + key + ".png"),
    fullPage: true,
    animations: "disabled",
  });
  console.log(
    `${key} · 넘침 ${m.overflow.length} · 겹침 ${m.overlap.length} · 어포던스 ${m.affordance.length}`,
  );
}
async function pair(key, title) {
  const asImage = (f) =>
    "data:image/png;base64," + fs.readFileSync(f).toString("base64");
  const ref = asImage(path.join(H3, "H3-" + key + ".png"));
  const impl = asImage(path.join(OUT, "impl-" + key + ".png"));
  const page = await context.newPage();
  await page.setViewportSize({ width: 2584, height: 920 });
  await page.setContent(`<!doctype html><html lang="ko"><meta charset="utf-8">
 <style>*{box-sizing:border-box}body{margin:0;display:grid;grid-template-columns:1280px 1280px;gap:24px;background:#dde3ec;color:#172b4d;font:700 18px system-ui}figure{margin:0}figcaption{background:white;padding:16px 20px;border-bottom:1px solid #dde3ec}section{overflow:hidden}img{display:block;width:1280px}figure:first-of-type img{margin-top:-93px}</style>
 <figure><figcaption>H3 시안 · ${title} · 1280px</figcaption><section><img src="${ref}"></section></figure>
 <figure><figcaption>구현 · ${title} · 1280px · 예시 자료</figcaption><section><img src="${impl}"></section></figure></html>`);
  await page.evaluate(() =>
    Promise.all([...document.images].map((image) => image.decode())),
  );
  await page.screenshot({
    path: path.join(OUT, "compare-" + key + ".png"),
    fullPage: true,
  });
  await page.close();
}

async function regression(key, query, width, count) {
  const p = await open(query, width);
  const result = await p.evaluate(() => {
    const t = document.querySelector('table[aria-label="반별 이번 주 차시"]');
    const panel = document.querySelector('aside[aria-label="차시 판"]');
    const longest =
      "1-1-2 받아올림이 두 번, 세 번 있는 (세 자리 수)+(세 자리 수)";
    const match = [...t.querySelectorAll("td span")].find(
      (n) => n.textContent === longest,
    );
    const a = t.parentElement.getBoundingClientRect(),
      b = panel.getBoundingClientRect();
    const lines = (el) =>
      Math.round(
        el.getBoundingClientRect().height /
          parseFloat(getComputedStyle(el).lineHeight),
      );
    // 원래 반 이름과 캡처는 유지하고 같은 단추 안에서 실제 글꼴로 폭을 잰다.
    const label = t.querySelector("td button strong");
    const sample = label.cloneNode(false);
    label.after(sample);
    const namesFit = [
      "중등M 중1 BS2F",
      "중등M 중2 PS2S",
      "고등M 단체 BS4F",
    ].every((name) => {
      sample.textContent = name;
      return (
        lines(sample) === 1 &&
        sample.scrollWidth <= sample.clientWidth + 1 &&
        sample.parentElement.scrollWidth <= sample.parentElement.clientWidth + 1
      );
    });
    sample.remove();
    return {
      width: innerWidth,
      namesFit,
      page: document.documentElement.scrollWidth - innerWidth,
      scroll: t.parentElement.scrollWidth - t.parentElement.clientWidth,
      overlap:
        Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1 &&
        Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1,
      active: t.querySelectorAll("tbody button[aria-pressed]").length,
      maxNameLines: Math.max(
        ...[...t.querySelectorAll("td button strong")].map(lines),
      ),
      longest: match
        ? {
            lines: lines(match),
            overflow: match.scrollWidth - match.clientWidth,
          }
        : null,
    };
  });
  const toggle = p.getByRole("button", { name: /반 공통 진도 없음 .*개 반/ });
  if (await toggle.count()) await toggle.click();
  const folded = await p
    .getByRole("table", { name: "공통 진도가 없는 반" })
    .locator("tbody tr")
    .count();
  const valid =
    result.active + folded === count &&
    result.page <= 1 &&
    !result.overlap &&
    result.namesFit &&
    result.maxNameLines <= 3 &&
    result.longest &&
    result.longest.overflow <= 1 &&
    result.longest.lines <= 3 &&
    (width < 1280 || result.scroll <= 1);
  metrics.regressions.push({ key, ...result, folded, valid });
  if (!valid) failure.push(key + "-" + width);
  if (key === "viewer")
    assert.equal(
      await p.getByRole("button", { name: "강의 묶음 등록" }).count(),
      0,
    );
  if (key === "noviews")
    await p.getByText(/아직 학생 시청 기록이 없습니다/).waitFor();
  if (!report)
    await p.screenshot({
      path: path.join(OUT, key + "-" + width + ".png"),
      fullPage: true,
    });
  await p.close();
}
try {
  // 유튜브 대신 시안에 이미 있는 판서 한 장을 영상 칸에서만 사용한다.
  const reference = await context.newPage();
  await reference.goto(
    pathToFileURL(
      path.resolve("docs/design/mockups/concept-page-hifi-20261213.html"),
    ).href + "#H3-week",
  );
  still = await reference.locator(".film img").first().getAttribute("src");
  assert(still.startsWith("data:image/"));
  await reference.close();
  const p = await open("h3=1&embed=1");
  const panel = p.getByRole("complementary", { name: "차시 판" });
  const table = p.getByRole("table", { name: "반별 이번 주 차시" });
  await panel.getByText("강의와 함께 풀기").waitFor();
  await p.frameLocator("iframe").getByAltText("H3 판서 예시").waitFor();
  await capture(p, "week");
  await panel.getByRole("button", { name: "확인 문제 3번" }).click();
  await table.getByRole("button", { name: /7\/10명$/ }).click();
  await panel.getByText("강하린").waitFor();
  await panel.locator("[data-figure-svg] svg").waitFor();
  await capture(p, "plate");
  await panel.getByRole("button", { name: /최근 발행본/ }).click();
  const dialog = p.getByRole("dialog");
  await dialog
    .getByRole("combobox", { name: "발행본" })
    .selectOption({ index: 1 });
  await dialog.getByText(/발행 · 36쪽/).waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("tab", { name: /전체 강의 현황/ }).click();
  await p.getByRole("table", { name: "중2 단원별 현황" }).waitFor();
  await capture(p, "status");
  await p.getByRole("button", { name: "6. 도형의 닮음" }).click();
  await dialog.getByRole("button", { name: "삼각형의 닮음 조건" }).click();
  await dialog.getByRole("heading", { name: "삼각형의 닮음 조건" }).waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "강의 묶음 등록" }).click();
  await p.getByRole("button", { name: "선택 바꾸기" }).click();
  assert.equal(
    await dialog.getByRole("checkbox", { checked: true }).count(),
    3,
  );
  await capture(p, "pick");
  await dialog.getByRole("button", { name: "3편 선택 완료" }).click();
  await p.getByRole("button", { name: "미리 보기" }).click();
  await p.getByRole("button", { name: "3편 등록 · 게시" }).waitFor();
  assert.equal(await p.getByText(/확인 문제 [34]문항/).count(), 3);
  await capture(p, "preview");
  await p.close();
  for (const [key, title] of Object.entries({
    week: "이번 주 진도",
    plate: "차시 판",
    status: "전체 강의 현황",
    pick: "강의 고르기",
    preview: "미리 보기",
  }))
    await pair(key, title);
  for (const width of [1880, 1536, 1366, 1280, 400])
    await regression("mockup12", "", width, 12);
  for (const width of [1536, 1280, 400])
    await regression("stress25", "stress=1", width, 25);
  await regression("viewer", "admin=0", 1536, 12);
  await regression("noviews", "views=0", 1536, 12);
} finally {
  fs.writeFileSync(
    path.join(OUT, "layout.json"),
    JSON.stringify(metrics, null, 2) + "\n",
  );
  await browser.close();
}
if (failure.length || metrics.errors.length || metrics.external)
  throw new Error(
    "확인 필요 · " +
      failure.join(", ") +
      " · 오류 " +
      metrics.errors.length +
      " · 외부 요청 " +
      metrics.external,
  );
console.log(`H3 다섯 화면과 회귀 검사 ${metrics.regressions.length}건 통과`);
