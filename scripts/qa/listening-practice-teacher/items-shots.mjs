/**
 * 교사 «듣기 문항» 화면 — 시연 화면을 진짜 브라우저로 찍고 잰다(2026-12-22).
 *
 *   node scripts/qa/listening-practice-teacher/items-shots.mjs [포트=3005] [나갈 폴더]
 *
 * 1920×1080 · 1366×768 · 태블릿 834 · 폰 390 에서 문항 · 묶음 · 고른 문항 · 거르기 · 담은 문항을 찍는다.
 * 재는 것: 가로 넘침 0 · 넓은 화면에서 쪽이 안 구름 · 잘린 글(말줄임을 정한 칸 밖) 0 · 겹친 단추 0 · 키보드만으로 거르기 · 재생 · 담기.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const PORT = process.argv[2] ?? "3005";
const OUT = process.argv[3] ?? ".qa-artifacts/listening-items";
const BASE = `http://localhost:${PORT}/dev/listening-practice-teacher`;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  args: ["--lang=ko-KR", "--autoplay-policy=no-user-gesture-required"],
});
const results = {};
const errors = [];

/** 보이는 것만 잰다 — 창이 열려 있으면 창 안만 */
const measure = () => {
  const root =
    document.querySelector("dialog[open]") ??
    document.querySelector("[data-listening-items]");
  const name = (el) =>
    `${el.tagName.toLowerCase()} «${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}»`;
  const scroller = (el) => {
    for (
      let p = el.parentElement;
      p && p !== document.body;
      p = p.parentElement
    )
      if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
    return document.documentElement;
  };
  // 구르는 칸의 끝에 걸친 줄은 뺀다 — 가운데가 칸 안에 있는 것만
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const parent = scroller(el);
    const box =
      parent === document.documentElement
        ? { top: 0, bottom: innerHeight }
        : parent.getBoundingClientRect();
    const y = r.top + r.height / 2;
    return y > Math.max(0, box.top) && y < Math.min(innerHeight, box.bottom);
  };
  const clipped = [];
  for (const el of root.querySelectorAll("*")) {
    if (el.closest(".sr-only") || !visible(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.opacity === "0") continue; // 초점이 갈 때만 보이는 [목록으로]
    const own = [...el.childNodes].some(
      (n) => n.nodeType === 3 && n.textContent.trim(),
    );
    if (!own || cs.textOverflow === "ellipsis" || cs.webkitLineClamp !== "none")
      continue;
    if (el.matches("select, option, input")) continue;
    if (el.scrollWidth > el.clientWidth + 1 && cs.display !== "inline")
      clipped.push(`${name(el)} ${el.scrollWidth}>${el.clientWidth}`);
  }
  const controls = [...root.querySelectorAll("button, select, input")].filter(
    visible,
  );
  const overlaps = [];
  for (const el of controls) {
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) {
      if (x < 0 || x > innerWidth) overlaps.push(`화면 밖 ${name(el)}`);
      continue;
    }
    const hit = document.elementFromPoint(x, y);
    // 붙어 서는 줄(머리 · 담은 문항) 아래로 지나가는 것은 가려진 것이지 겹친 것이 아니다
    if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) {
      const label = hit.closest("label");
      if (label?.contains(el)) continue;
      let sticky = false;
      for (let p = hit; p; p = p.parentElement)
        if (
          /sticky|fixed|absolute/.test(getComputedStyle(p).position) ||
          p.matches("[aria-label='고른 문항']")
        )
          sticky = true;
      if (!sticky) overlaps.push(`${name(el)} ← ${name(hit)}`);
    }
  }
  const page = document.documentElement;
  return {
    가로넘침: page.scrollWidth - page.clientWidth,
    세로넘침: page.scrollHeight - page.clientHeight,
    잘림: clipped.slice(0, 12),
    겹침: overlaps.slice(0, 12),
  };
};

for (const [label, width, height] of [
  ["1920", 1920, 1080],
  ["1366", 1366, 768],
  ["834", 834, 1112],
  ["390", 390, 844],
]) {
  const page = await browser.newPage({
    viewport: { width, height },
    locale: "ko-KR",
    timezoneId: "Asia/Seoul",
  });
  page.on("pageerror", (e) => errors.push(`${label}: ${e}`));
  page.on("console", (m) => {
    if (m.type() === "error")
      errors.push(`${label}: ${m.text().slice(0, 300)}`);
  });
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    results[`${label}-${name}`] = await page.evaluate(measure);
    await page.screenshot({ path: path.join(OUT, `${label}-${name}.png`) });
  };
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.addStyleTag({
    content: "nextjs-portal { display: none !important; }",
  });
  await page.getByRole("tab", { name: "듣기 문항" }).click();
  const list = page.getByRole("list", { name: "듣기 문항" });
  await list.waitFor();
  const narrow = await page
    .locator("[data-listening-items]")
    .evaluate((el) => el.dataset.band === "narrow");
  await shot("1-items");
  // 이어서 담고 하나를 고른다
  const picks = list.getByRole("button", { name: / 담기$/ });
  await picks.nth(0).click();
  await picks.nth(5).click({ modifiers: ["Shift"] });
  await list
    .locator('[data-col="open"]')
    .nth(narrow ? 1 : 2)
    .click();
  await page.waitForTimeout(400);
  await shot("2-detail");
  if (label === "1920" || label === "390") {
    // 고른 칸의 아래쪽 — 분류 · 메타데이터
    await page
      .getByRole("region", { name: "분류" })
      .evaluate((el) => el.scrollIntoView({ block: "start" }));
    await shot("3-detail-metadata");
  }
  if (narrow)
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "닫기", exact: true })
      .click();
  else if (label === "1366")
    await page
      .getByRole("region", { name: "고른 문항" })
      .getByRole("button", { name: "닫기" })
      .click();
  if (narrow) {
    await page.getByRole("button", { name: /^거르기/ }).click();
    await shot("4-filters");
  }
  await page.getByRole("checkbox", { name: /^실제 기출/ }).click();
  await page.getByRole("checkbox", { name: /^기출 변형/ }).click();
  if (narrow)
    await page
      .getByRole("button", { name: "보기", exact: true })
      .last()
      .click();
  await page.waitForTimeout(500);
  await shot("5-filtered");
  await page
    .getByRole("group", { name: "보기" })
    .getByRole("button", { name: "묶음" })
    .click();
  const sets = page.getByRole("list", { name: "듣기 묶음" });
  await sets.waitFor();
  await page.waitForTimeout(400);
  await shot("6-sets");
  await sets.locator('button[aria-expanded="false"]').nth(1).click();
  await page.waitForTimeout(500);
  await shot("7-set-open");
  await page.getByRole("button", { name: "담은 문항 보기" }).click();
  await shot("8-picked");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "닫기", exact: true })
    .click();
  await page.getByRole("button", { name: "모두 지우기" }).click();
  // 만든 자료의 묶음
  if (narrow) await page.getByRole("button", { name: /^거르기/ }).click();
  await page.getByRole("checkbox", { name: /^AI로 만든 것/ }).click();
  await page.getByRole("checkbox", { name: /^문제지에서/ }).click();
  if (narrow)
    await page
      .getByRole("button", { name: "보기", exact: true })
      .last()
      .click();
  await page.waitForTimeout(500);
  await shot("9-material-sets");
  await page.getByRole("button", { name: "모두 지우기" }).click();
  // 한 문항 · 없음
  if (narrow) await page.getByRole("button", { name: /^거르기/ }).click();
  await page.getByRole("searchbox").fill("없는 말로 찾기");
  if (narrow)
    await page
      .getByRole("button", { name: "보기", exact: true })
      .last()
      .click();
  await page
    .getByRole("heading", { name: "조건에 맞는 문항이 없습니다." })
    .waitFor();
  await shot("10-none");
  await page.close();
}

// ── 키보드만으로 — 거르기 · 재생 · 담기 ──
{
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  await page.goto(BASE, { waitUntil: "networkidle" });
  const focusOf = () =>
    page.evaluate(() => {
      const el = document.activeElement;
      return el?.getAttribute("aria-label") ?? el?.textContent ?? "";
    });
  const tabTo = async (test, max = 90) => {
    for (let i = 0; i < max; i++) {
      await page.keyboard.press("Tab");
      const now = await focusOf();
      if (test(now)) return i + 1;
    }
    throw new Error("Tab 으로 닿지 못함");
  };
  await page.getByRole("tab", { name: "과제", exact: true }).focus();
  await tabTo((t) => t === "듣기 문항");
  await page.keyboard.press("Enter");
  const list = page.getByRole("list", { name: "듣기 문항" });
  await list.waitFor();
  await tabTo((t) => t.includes("찾기"));
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await page.getByRole("group", { name: "고른 조건" }).waitFor();
  // [목록으로]는 거르기의 첫 단추 — 찾기 칸 앞에 있다
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  results.건너뛰기 = await focusOf();
  await page.keyboard.press("Enter");
  const landed = await focusOf();
  if (!/ 재생$/.test(landed)) throw new Error(`목록으로 가지 못함: ${landed}`);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);
  const playing = await page.evaluate(() => {
    const a = document.querySelector("audio");
    return { paused: a.paused, at: a.currentTime };
  });
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
  }
  results.키보드 = {
    재생: playing,
    담은것: await page
      .getByRole("region", { name: "담은 문항" })
      .getByRole("status")
      .textContent(),
    초점: await focusOf(),
  };
  // 담은 문항 — 줄째 끌어 차례를 바꾼다(1번을 3번 아래로)
  await page.getByRole("button", { name: "담은 문항 보기" }).click();
  const picked = page.getByRole("list", { name: "담은 문항 차례" });
  const order = () =>
    picked.locator("li p").evaluateAll((all) => all.map((p) => p.textContent));
  const was = await order();
  const [from, to] = await Promise.all(
    [0, 2].map((i) => picked.locator("li").nth(i).boundingBox()),
  );
  await page.mouse.move(from.x + 200, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 200, to.y + to.height / 2, { steps: 8 });
  await page.mouse.move(from.x + 200, to.y + to.height - 4, { steps: 4 });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.join(OUT, "drag.png") });
  await page.mouse.up();
  await page.waitForTimeout(200);
  const now = await order();
  results.끌기 = {
    전: was,
    뒤: now,
    옮겨짐: now[2] === was[0] && now[0] === was[1],
  };
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "닫기", exact: true })
    .click();
  // 아래로 내리면 저절로 이어 읽는다
  const rows = () => list.locator(":scope > li").count();
  const before = await rows();
  await list.evaluate((el) => {
    el.parentElement.scrollTop = el.parentElement.scrollHeight;
  });
  await page.waitForTimeout(700);
  results.이어보기 = { 처음: before, 내린뒤: await rows() };
  await page.close();
}
results.오류 = errors;
writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 1));
await browser.close();
