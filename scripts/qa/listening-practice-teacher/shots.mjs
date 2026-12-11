/**
 * 듣기평가 연습 교사 화면(D-166) — 시연 화면을 진짜 브라우저로 찍고 잰다.
 *
 *   node scripts/qa/listening-practice-teacher/shots.mjs [포트=3005] [나갈 폴더]
 *
 * 개발 서버가 `/dev/listening-practice-teacher` 를 내야 한다(`LISTENING_PRACTICE_DEV_ROOT` 가 있으면 실제 세트 · 음원).
 * 찍는 장면은 최종 그림(`docs/design/mockups/listening-practice-teacher-hifi-20261211/final-*.png`)과 같은 차례 —
 * PC 1440 폭 화면 열 장 + A4 넷(채운 한마디 · 빈 칸 · 흑백 · 인쇄 PDF).
 * 재는 것(🔴 지면은 글꼴을 다 싣고 잰다 — 2026-10-03 · 2026-10-21 교훈):
 *  - 계산된 스타일 셋 — 작업실 틀 안의 밑줄 탭 · 눌린 마디 · 지면 띠의 «크게 보기» 덮개(2026-11-25 교훈)
 *  - A4 넘침 0 — 지면 상자 밖으로 나간 글자(지면이 `overflow: hidden` 이라 잘린 것이 안 보인다) · 칸 넘침
 *  - 인쇄 PDF 쪽 수(한 학생 = 한 장 · 반 전체 = 학생 수)
 *  - 2차 검토(2026-12-11 · 2F1): 반 전체 A4 의 기본 기간(지난달)을 장마다 — 세로 넘침(scrollHeight − clientHeight) 0 ·
 *    한마디 글이 칸 밖 0. 기본 장면 12장 · 큰 반 30장(숙제 둘 여섯 장) · «네 줄 가득» 한마디 장 하나(네 줄 · 칸 밖 0 · 한 자 더는 칸이 막음).
 *  - 검토 반영(2026-12-11): B1 인쇄 작업이 없을 때 인쇄 매체에서 작업실이 보이나 · 큰 반 장면(`?scene=big&today=2026-12-31`)의
 *    검사표 인쇄 31칸 × 30명이 가로 A4 본문(1047 × 718px)에 드나 · 숙제 둘 · 31칸 A4 의 넘침 · 숙제한 날 줄의 칸 수
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const PORT = process.argv[2] ?? "3005";
const OUT = process.argv[3] ?? ".qa-artifacts/listening-practice-teacher";
const BASE = `http://localhost:${PORT}/dev/listening-practice-teacher`;
mkdirSync(OUT, { recursive: true });

const results = { styles: {}, a4: {}, pdf: {} };
// 날짜 칸이 한국어 꼴(2026. 12. 14.)로 보이게 — 맥락의 locale 은 날짜 입력의 꼴을 안 바꾼다
const browser = await chromium.launch({ args: ["--lang=ko-KR"] });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
  locale: "ko-KR",
  timezoneId: "Asia/Seoul",
});
const page = await context.newPage();
// 인쇄 창은 띄우지 않는다 — 지면(인쇄 뿌리)은 그대로 남아 잰다
await page.addInitScript(() => {
  window.print = () => {
    window.__printed = (window.__printed ?? 0) + 1;
  };
});
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

const shot = async (name, opts = {}) => {
  // 개발 서버의 알림 단추(서버 로그 — 워크트리에 .env 가 없어 auth 비밀 없음)는 찍지 않는다
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  if (opts.fullPage !== false) await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await page.screenshot({
    path: path.join(OUT, `${name}.png`),
    fullPage: true,
    ...opts,
  });
};
const tab = (name) => page.getByRole("tab", { name, exact: true }).click();

await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: /걸린 숙제/ }).waitFor();
await shot("0-list");

// ── 계산된 스타일: 밑줄 탭(선택) · 영역 탭 ──
results.styles.innerTab = await page.evaluate(() => {
  const el = document.querySelector('[role="tab"][aria-selected="true"]');
  const cs = getComputedStyle(el);
  return {
    color: cs.color,
    borderBottom: cs.borderBottomColor,
    boxShadow: cs.boxShadow,
    fontSize: cs.fontSize,
    cursor: cs.cursor,
  };
});

// ── 새 숙제 + 대상 고르기 ──
await page.getByRole("button", { name: "새 숙제" }).click();
await page.getByRole("button", { name: "대상 고르기" }).click();
const picker = page.getByRole("dialog", { name: "대상 고르기" });
await picker.getByRole("button", { name: /^중2 화목반/ }).click();
await shot("11-picker", { fullPage: false });
await picker.getByRole("button", { name: "적용" }).click();
const grade = page.getByRole("group", { name: "학년" });
await grade.getByRole("button", { name: "중2" }).click();
await page
  .getByRole("group", { name: "난이도" })
  .getByRole("button", { name: "중" })
  .click();
for (const d of ["월", "화", "수", "목", "금"])
  await page
    .getByRole("group", { name: "숙제 요일" })
    .getByRole("button", { name: d })
    .click();
await page
  .getByRole("group", { name: "받아쓰기" })
  .getByRole("button", { name: "틀린 것만" })
  .click();
results.styles.segPressed = await page.evaluate(() => {
  const el = document.querySelector(
    '[role="group"][aria-label="학년"] button[aria-pressed="true"]',
  );
  const cs = getComputedStyle(el);
  return {
    background: cs.backgroundColor,
    color: cs.color,
    borderRadius: cs.borderRadius,
    fontSize: cs.fontSize,
  };
});
await shot("1-assign");

// ── 검사표 · 11월 ──
await tab("검사표");
await page
  .getByRole("group", { name: "달" })
  .getByRole("button", { name: "11월" })
  .click();
await page.getByRole("table", { name: "검사표" }).waitFor();
await shot("2-check");
await page.getByRole("button", { name: /^김도현 11-24\(화\)/ }).click();
await page
  .getByRole("dialog", { name: /김도현 · 11-24/ })
  .getByRole("table")
  .waitFor();
await shot("3-day", { fullPage: false });
await page.keyboard.press("Escape");

// ── 학생 리포트 옆 창(final-4 는 창 높이 1450) ──
await page.setViewportSize({ width: 1440, height: 1450 });
await page.getByRole("button", { name: "김도현", exact: true }).click();
const drawer = page.getByRole("dialog", { name: "김도현 리포트" });
await drawer.getByRole("group", { name: "한 번에 맞힘" }).waitFor();
await drawer
  .getByRole("textbox", { name: "A4 에 넣을 한마디" })
  .fill(
    "11월에는 숙제를 거의 빠짐없이 했습니다. 한 번에 맞히는 비율이 꾸준히 올랐고, 세부 정보 문항에서 같은 문장을 여러 번 다시 듣는 버릇이 보입니다. 12월에는 숫자 · 시각이 나오는 문장을 처음 들을 때 메모하는 연습을 합니다.",
  );
await drawer.locator("textarea").evaluate((el) => el.blur());
await page.evaluate(() => {
  for (const el of document.querySelectorAll('[role="dialog"] *'))
    if (el.scrollTop) el.scrollTop = 0;
});
await shot("4-report", { fullPage: false });
await page.setViewportSize({ width: 1440, height: 1000 });

// ── A4 — 인쇄 뿌리를 인쇄 매체로 찍는다 ──
async function measureA4(label) {
  return page.evaluate((label) => {
    const papers = [...document.querySelectorAll("[data-print-root] article")];
    return papers.map((a) => {
      const box = a.getBoundingClientRect();
      const out = [];
      for (const el of a.querySelectorAll("*")) {
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        if (
          r.bottom > box.bottom + 0.5 ||
          r.right > box.right + 0.5 ||
          r.left < box.left - 0.5
        )
          out.push(
            `${el.tagName.toLowerCase()}.${el.className} ${Math.round(r.bottom - box.bottom)}px`,
          );
        // 칸 넘침(말줄임 «…» 으로 둔 영어 문장은 뺀다)
        const cs = getComputedStyle(el);
        if (
          el.scrollWidth > el.clientWidth + 1 &&
          cs.textOverflow !== "ellipsis" &&
          cs.overflowX !== "visible"
        )
          out.push(`가로 넘침 ${el.tagName.toLowerCase()}.${el.className}`);
      }
      const note = a.querySelector("section[class*='anote']");
      const serif = getComputedStyle(a.querySelector("h2")).fontFamily;
      return {
        label,
        size: [Math.round(box.width), Math.round(box.height)],
        overflow: out,
        // 지면 세로 넘침(검토 2F1) — 0 이어야 한다(지면이 overflow: hidden 이라 넘친 몫은 말없이 잘린다)
        scroll: Math.round(a.scrollHeight - a.clientHeight),
        // 한마디 글이 칸 테두리 밖으로 나간 몫
        noteOver: note
          ? Math.max(
              0,
              Math.round(
                Math.max(
                  ...[...note.children].map(
                    (c) => c.getBoundingClientRect().bottom,
                  ),
                ) - note.getBoundingClientRect().bottom,
              ),
            )
          : 0,
        budget: a.dataset.budget,
        // 머리 학생 · 반 · 기간 · 숙제 줄 — 실제 줄 수(높이 + 줄 사이 4 ÷ 22.6)와 예산의 어림(4차 검토 4S2)
        metaRows: (() => {
          const m = a.querySelector("header div[class*='meta']");
          return m
            ? Math.round((m.getBoundingClientRect().height + 4) / 22.6)
            : null;
        })(),
        metaEst: Number(a.dataset.metaLines),
        headerH:
          Math.round(
            a.querySelector("header").getBoundingClientRect().height * 10,
          ) / 10,
        name: a.getAttribute("aria-label")?.split(" ")[0],
        noteHeight: note
          ? Math.round(note.getBoundingClientRect().height)
          : null,
        // 한마디 글이 차지한 줄 수(줄 수 제한 전의 높이 ÷ 줄 높이) · 글 폭 — 네 줄까지(원장님 12-11 · noteFit.ts 의 654px)
        ...(() => {
          const p = note?.querySelector("p");
          if (!p) return { noteLines: 0, noteWidth: null };
          const lh = parseFloat(getComputedStyle(p).lineHeight);
          const shown = Math.round(p.getBoundingClientRect().height / lh);
          const clamp = p.style.cssText;
          p.style.display = "block";
          p.style.webkitLineClamp = "none";
          const full = Math.round(p.getBoundingClientRect().height / lh);
          p.style.cssText = clamp;
          return {
            noteLines: full,
            noteShown: shown,
            noteWidth: p.clientWidth,
          };
        })(),
        serif,
      };
    });
  }, label);
}
await page.evaluate(() => {
  window.__printed = 0;
});
await drawer.getByRole("button", { name: "A4 인쇄" }).click();
await page.waitForFunction(() => window.__printed > 0);
await page.emulateMedia({ media: "print" });
await page.evaluate(() => document.fonts.ready);
results.fontsLoaded = await page.evaluate(async () => {
  // 지면이 쓰는 글꼴 낯(face)이 실제로 실렸나 — 대체 글꼴로 재지 않는다
  const used = new Set();
  for (const el of document.querySelectorAll("[data-print-root] article *")) {
    const cs = getComputedStyle(el);
    used.add(
      `${cs.fontWeight} ${cs.fontFamily.split(",")[0].replace(/"/g, "").trim()}`,
    );
  }
  const faces = [...document.fonts].map((f) => ({
    family: f.family.replace(/"/g, ""),
    weight: f.weight,
    status: f.status,
  }));
  const families = [
    ...new Set([...used].map((u) => u.split(" ").slice(1).join(" "))),
  ];
  return {
    families,
    loaded: families.map((fam) => ({
      fam,
      faces: faces
        .filter((f) => f.family === fam)
        .map((f) => `${f.weight}:${f.status}`),
    })),
  };
});
results.a4.filled = await measureA4("한마디 있음");
const a4 = page.locator("[data-print-root] article").first();
await a4.screenshot({ path: path.join(OUT, "5-a4.png") });
await page.evaluate(() => {
  document.documentElement.style.filter = "grayscale(1)";
});
await a4.screenshot({ path: path.join(OUT, "7-a4-gray.png") });
await page.evaluate(() => {
  document.documentElement.style.filter = "";
});
const pdf1 = await page.pdf({ preferCSSPageSize: true, printBackground: true });
writeFileSync(path.join(OUT, "a4-one.pdf"), pdf1);
results.pdf.one = (
  pdf1.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []
).length;
await page.emulateMedia({ media: "screen" });
await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));

// 빈 한마디
await drawer.getByRole("textbox", { name: "A4 에 넣을 한마디" }).fill("");
await drawer.getByRole("button", { name: "A4 인쇄" }).click();
await page.waitForFunction(() =>
  document.querySelector("[data-print-root] article"),
);
await page.emulateMedia({ media: "print" });
results.a4.blank = await measureA4("빈 칸");
await page
  .locator("[data-print-root] article")
  .first()
  .screenshot({ path: path.join(OUT, "6-a4-blank.png") });
await page.emulateMedia({ media: "screen" });
await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
await drawer.getByRole("button", { name: "닫기" }).click();

// ── 반 전체 A4 ──
await page.getByRole("button", { name: "반 전체 A4" }).click();
const classA4 = page.getByRole("dialog", { name: "반 전체 A4" });
await classA4.getByRole("figure").first().waitFor();
results.styles.stripEnlarge = await page.evaluate(() => {
  const el = document.querySelector('dialog [aria-label$="크게 보기"]');
  if (!el) return null;
  const cs = getComputedStyle(el);
  return {
    background: cs.backgroundColor,
    border: cs.borderTopWidth,
    opacity: cs.opacity,
  };
});
await shot("8-class-a4", { fullPage: false });
await page.evaluate(() => {
  window.__printed = 0;
});
await classA4.getByRole("button", { name: /장 인쇄하기/ }).click();
await page.waitForFunction(() => window.__printed > 0);
await page.emulateMedia({ media: "print" });
// 반 전체 A4 의 기본 기간은 지난달 — 장마다 세로 넘침까지(검토 2F1)
results.a4.class = (await measureA4("반 전체")).map((x, i) => ({
  i,
  name: x.name,
  budget: x.budget,
  scroll: x.scroll,
  noteOver: x.noteOver,
  overflow: x.overflow,
  size: x.size,
}));
const pdfAll = await page.pdf({
  preferCSSPageSize: true,
  printBackground: true,
});
writeFileSync(path.join(OUT, "a4-class.pdf"), pdfAll);
results.pdf.class = (
  pdfAll.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []
).length;
await page.emulateMedia({ media: "screen" });
await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));

// ── 검사표 인쇄(가로) ──
await page.getByRole("button", { name: "인쇄하기", exact: true }).click();
await page.waitForFunction(() => document.querySelector("[data-print-root]"));
await page.emulateMedia({ media: "print" });
// 찍기를 먼저 — `page.pdf()` 는 afterprint 를 일으켜 인쇄 뿌리를 걷는다
await page
  .locator("[data-print-root]")
  .screenshot({ path: path.join(OUT, "2p-check-print.png") });
// 인쇄 뿌리에서도 표 모양이 걸렸나(화면 CSS 는 .root 아래에만 — 2026-12-11 빠졌던 것)
results.styles.sheetPrint = await page.evaluate(() => {
  const th = document.querySelector("[data-print-root] table thead th");
  const cs = th && getComputedStyle(th);
  return cs
    ? {
        height: cs.height,
        borderBottom: cs.borderBottomWidth,
        fontSize: cs.fontSize,
      }
    : null;
});
const pdfSheet = await page.pdf({
  preferCSSPageSize: true,
  printBackground: true,
});
writeFileSync(path.join(OUT, "check-sheet.pdf"), pdfSheet);
results.pdf.sheet = (
  pdfSheet.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []
).length;
await page.emulateMedia({ media: "screen" });
await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));

// ── 회차 · 재생 줄 · 숙제에 쓰기 ──
await tab("회차");
await page.getByRole("table", { name: "회차" }).waitFor();
// 최종 그림(final-9)의 자리 — 중1 2025 2회 변형 하. 음원이 없는(지어낸) 세트면 다음 후보로
for (const name of [
  "중1 2025 2회 변형 하",
  "중1 2025 1회 변형 하",
  "중2 2025 1회 변형 중",
  "중1 2025 2회 실제 기출",
]) {
  await page.getByRole("button", { name: `${name} 재생` }).click();
  await page.getByRole("region", { name: "재생 줄" }).waitFor();
  await page.waitForFunction(
    () =>
      !/읽는 중/.test(
        document.querySelector('[aria-label="재생 줄"]').textContent,
      ),
  );
  const text = await page
    .getByRole("region", { name: "재생 줄" })
    .textContent();
  if (!text.includes("음원이 없는")) {
    results.roundsPlayed = name;
    break;
  }
}
await page.waitForTimeout(1200);
await shot("9-rounds", { fullPage: false });
results.player = await page.evaluate(() => {
  const bar = document.querySelector('[aria-label="재생 줄"]');
  const wrap = document.querySelector('[class*="roundsWrap"]');
  const cs = getComputedStyle(wrap);
  return {
    bar: Math.round(bar.getBoundingClientRect().height),
    padBottom: cs.paddingBottom,
    marginBottom: cs.marginBottom,
  };
});
await page.getByRole("button", { name: "숙제에 쓰기" }).click();
await page.getByRole("button", { name: "대상 고르기" }).waitFor();
await shot("10-prefill", { fullPage: false });

// ── 검토 반영(2026-12-11) — B1 · F3 · F4 를 진짜 브라우저로 잰다 ──
// B1: 이 화면이 인쇄하지 않을 때(인쇄 작업 없음) 인쇄 매체로 바꿔도 작업실이 가려지지 않는다(다른 인쇄가 빈 종이가 되던 것)
await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: /걸린 숙제/ }).waitFor();
const shown = () =>
  page.evaluate(() =>
    [...document.body.children].map(
      (el) => getComputedStyle(el).display !== "none",
    ),
  );
const onScreen = await shown();
await page.emulateMedia({ media: "print" });
const onPrint = await shown();
results.b1 = {
  flag: await page.evaluate(() =>
    document.body.hasAttribute("data-practice-printing"),
  ),
  // 화면에서 보이던 것이 인쇄 매체에서 가려진 수 — 0 이어야 한다
  newlyHidden: onScreen.filter((v, i) => v && !onPrint[i]).length,
};
await page.emulateMedia({ media: "screen" });

// «네 줄 가득» 한마디 장 하나(원장님 12-11 — 한마디는 A4 네 줄까지 · 칸이 셈으로 막는다)
await page.goto(BASE, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: /걸린 숙제/ }).waitFor();
await tab("검사표");
await page.getByRole("table", { name: "검사표" }).waitFor();
await page
  .getByRole("table", { name: "검사표" })
  .getByRole("button", { name: "윤채원", exact: true })
  .click();
const noteDrawer = page.getByRole("dialog", { name: "윤채원 리포트" });
await noteDrawer.getByRole("group", { name: "한 번에 맞힘" }).waitFor();
const SENT =
  "11월에는 숙제를 거의 빠짐없이 했고 한 번에 맞히는 비율이 꾸준히 올랐습니다. 세부 정보 문항에서 같은 문장을 여러 번 다시 듣는 버릇이 보입니다. ".repeat(
    8,
  );
// 셈이 받는 가장 긴 앞부분(288자 — listeningPracticeNoteFit.test.ts) · 한 자 더는 칸이 받지 않는다
const FULL = SENT.slice(0, 288);
const noteBox = noteDrawer.getByRole("textbox", { name: "A4 에 넣을 한마디" });
await noteBox.fill(FULL);
const fullHint = await noteDrawer.getByText(/^A4 에는 4줄까지/).textContent();
await noteBox.press("End");
await noteBox.type("다");
const refused = {
  value: (await noteBox.inputValue()).length,
  hint: await noteDrawer.getByText(/^A4 에는 4줄까지/).textContent(),
};
await page.evaluate(() => {
  window.__printed = 0;
});
await noteDrawer.getByRole("button", { name: "A4 인쇄" }).click();
await page.waitForFunction(() => window.__printed > 0);
await page.emulateMedia({ media: "print" });
await page.evaluate(() => document.fonts.ready);
results.noteFull = {
  chars: FULL.length,
  fullHint,
  refused,
  ...(await measureA4("네 줄 가득 한마디"))[0],
};
await page
  .locator("[data-print-root] article")
  .first()
  .screenshot({ path: path.join(OUT, "14-a4-note-full.png") });
await page.emulateMedia({ media: "screen" });
await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
await page.keyboard.press("Escape");

// 큰 반 · 기본 기간(지난달 11월) 반 전체 A4 30장 — 숙제 둘인 여섯 장이 넘치던 자리(검토 2F1)
await page.goto(`${BASE}?scene=big`, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: /걸린 숙제/ }).waitFor();
await tab("검사표");
await page.getByRole("table", { name: "검사표" }).waitFor();
await page.getByRole("button", { name: "반 전체 A4" }).click();
const bigClass = page.getByRole("dialog", { name: "반 전체 A4" });
await bigClass.getByRole("figure").first().waitFor();
await page.evaluate(() => {
  window.__printed = 0;
});
await bigClass.getByRole("button", { name: /장 인쇄하기/ }).click();
await page.waitForFunction(() => window.__printed > 0);
await page.emulateMedia({ media: "print" });
await page.evaluate(() => document.fonts.ready);
const bigPages = await measureA4("큰 반 지난달");
results.bigClassLastMonth = {
  pages: bigPages.length,
  over: bigPages
    .filter((x) => x.scroll > 0 || x.noteOver > 0 || x.overflow.length)
    .map((x) => x.name),
  budgets: Object.entries(
    bigPages.reduce(
      (m, x) => ({ ...m, [x.budget]: [...(m[x.budget] ?? []), x.name] }),
      {},
    ),
  ).map(([budget, names]) => ({
    budget,
    count: names.length,
    names: names.slice(0, 6),
  })),
  // 머리 줄: 어림이 실제보다 적은 장(있으면 안 된다) · 두 줄 넘는 장
  metaUnder: bigPages
    .filter((x) => x.metaEst < x.metaRows)
    .map((x) => `${x.name} ${x.metaEst}<${x.metaRows}`),
  metaMulti: bigPages
    .filter((x) => x.metaRows > 1)
    .map((x) => ({
      name: x.name,
      rows: x.metaRows,
      est: x.metaEst,
      budget: x.budget,
      scroll: x.scroll,
      headerH: x.headerH,
    })),
};
// 숙제 넷(설정이 다 다름)인 나윤슬 — 머리 숙제 줄이 길어지는 장(4S2)
await page
  .locator("[data-print-root] article")
  .filter({ hasText: "나윤슬" })
  .first()
  .screenshot({ path: path.join(OUT, "16-big-a4-four-homeworks.png") });
await page
  .locator("[data-print-root] article")
  .filter({ hasText: "강해솔" })
  .first()
  .screenshot({ path: path.join(OUT, "15-big-a4-last-month.png") });
const pdfBigClass = await page.pdf({
  preferCSSPageSize: true,
  printBackground: true,
});
results.bigClassLastMonth.pdfPages = (
  pdfBigClass.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []
).length;
await page.emulateMedia({ media: "screen" });
await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
await page.keyboard.press("Escape");

// 큰 반 장면 — 30명 매일 숙제(고1 매일반) · 그중 여섯 명은 월 ~ 토 숙제 하나 더. 오늘 = 12-31(이번 달 31칸)
await page.goto(`${BASE}?scene=big&today=2026-12-31`, {
  waitUntil: "networkidle",
});
await page.getByRole("heading", { name: /걸린 숙제/ }).waitFor();
await tab("검사표");
await page.getByRole("table", { name: "검사표" }).waitFor();
// 첫 검사표 = 가장 먼저 시작한 숙제(고1 매일반) — 이번 달(12월) 31칸
results.big = {
  sheet: await page.evaluate(() => {
    const t = document.querySelector('table[aria-label="검사표"]');
    return {
      students: t.querySelectorAll("tbody tr").length - 1,
      dates: t.querySelectorAll("thead th").length,
    };
  }),
};
await page.getByRole("button", { name: "인쇄하기", exact: true }).click();
await page.waitForFunction(() => document.querySelector("[data-print-root]"));
await page.emulateMedia({ media: "print" });
await page.evaluate(() => document.fonts.ready);
// 가로 A4 본문(277 × 190mm = 1047 × 718px) 안에 드나 — 화면 폭(1440)에서도 인쇄 매체의 칸 크기로 잰다
results.big.sheetPrint = await page.evaluate(() => {
  const sheet = document.querySelector("[data-print-root] > *");
  const table = sheet.querySelector("table");
  const r = table.getBoundingClientRect();
  const s = sheet.getBoundingClientRect();
  return {
    sheetWidth: Math.round(s.width),
    tableWidth: Math.round(r.width),
    tableScroll: table.parentElement.scrollWidth,
    height: Math.round(s.height),
    fitsWidth: r.width <= 1047,
    fitsHeight: s.height <= 718,
  };
});
await page
  .locator("[data-print-root]")
  .screenshot({ path: path.join(OUT, "12-big-check-print.png") });
const pdfBig = await page.pdf({
  preferCSSPageSize: true,
  printBackground: true,
});
writeFileSync(path.join(OUT, "big-check-sheet.pdf"), pdfBig);
results.big.sheetPages = (
  pdfBig.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []
).length;
await page.emulateMedia({ media: "screen" });
await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));

// A4 — 숙제 둘 · 이번 달(12월) 31칸 + 월 ~ 토 · 합격선 70 · 80
await page
  .getByRole("table", { name: "검사표" })
  .getByRole("button", { name: "강다온", exact: true })
  .click();
const bigDrawer = page.getByRole("dialog", { name: "강다온 리포트" });
await bigDrawer.getByRole("group", { name: "한 번에 맞힘" }).waitFor();
await bigDrawer.getByRole("combobox", { name: "기간" }).selectOption("2026-12");
await bigDrawer.getByRole("group", { name: "한 번에 맞힘" }).waitFor();
await page.waitForTimeout(300);
await page.evaluate(() => {
  window.__printed = 0;
});
await bigDrawer.getByRole("button", { name: "A4 인쇄" }).click();
await page.waitForFunction(() => window.__printed > 0);
await page.emulateMedia({ media: "print" });
await page.evaluate(() => document.fonts.ready);
results.big.a4 = await measureA4("숙제 둘 · 31칸");
results.big.a4cal = await page.evaluate(() =>
  [...document.querySelectorAll("[data-print-root] [data-cal-row]")].map(
    (tr) => ({
      cells: tr.querySelectorAll("td").length,
      width: Math.round(tr.getBoundingClientRect().width),
    }),
  ),
);
await page
  .locator("[data-print-root] article")
  .first()
  .screenshot({ path: path.join(OUT, "13-big-a4.png") });
const pdfBigA4 = await page.pdf({
  preferCSSPageSize: true,
  printBackground: true,
});
writeFileSync(path.join(OUT, "big-a4.pdf"), pdfBigA4);
results.big.a4Pages = (
  pdfBigA4.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []
).length;
await page.emulateMedia({ media: "screen" });
await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));

results.errors = errors;
writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
await browser.close();
