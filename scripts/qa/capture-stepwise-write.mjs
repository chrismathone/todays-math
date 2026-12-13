// node scripts/qa/capture-stepwise-write.mjs [base-url]
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import sharp from "sharp";

const base = process.argv[2] ?? "http://localhost:3417";
const destination = fileURLToPath(
  new URL(
    "../../docs/planning/tracks/reports/stepwise-write-impl-20261213/",
    import.meta.url,
  ),
);
const devices = {
  pc: { width: 1280, height: 800 },
  // 원장님 창(2026-12-13 사진 폭) — 1240 아래라 글꼴 목록이 머리 아래 띠로 선다.
  laptop: { width: 1175, height: 760 },
  phone: { width: 390, height: 844 },
};
const boards = { chalk: "칠판", white: "화이트보드" };
const issues = { horizontal: [], desktopVertical: [], console: new Set() };
const measurements = [];
let captures = 0;
await mkdir(destination, { recursive: true });
const browser = await chromium.launch();

const input = (page) => page.getByRole("textbox", { name: "다음 줄을 써요" });
const keys = (page) => page.getByRole("group", { name: "수식 자판" });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const next = (page) => page.getByRole("button", { name: /^다음 문제/ });

async function enter(device, board) {
  const phone = device === "phone";
  const context = await browser.newContext({
    viewport: devices[device],
    hasTouch: phone,
    isMobile: phone,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => issues.console.add(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") issues.console.add(message.text());
  });
  await page.goto(new URL("/dev/stepwise?seed=7", base).href);
  if (board === "white") await button(page, boards[board]).click();
  await button(page, "다음 구간으로(시연)").click();
  await expect(input(page)).toBeVisible();
  await expect(page.locator("[data-equation]").first()).toContainText("27");
  await page.evaluate(() => document.fonts.ready);
  return page;
}

// PC 는 화면 맨 위부터, 폰은 시연 도구를 위로 밀어 두고 진행 줄이 화면 맨 위에 와요.
async function studentTop(page) {
  return page.evaluate(() => ({
    pageTop: window.visualViewport?.pageTop ?? 0,
    segmentTop:
      document
        .querySelector('[aria-label="오늘의 차례"]')
        ?.getBoundingClientRect().top ?? null,
  }));
}

async function capture(page, name) {
  await page.evaluate(() => document.fonts.ready);
  const screenshot = await page.screenshot();
  const top = await studentTop(page);
  if (name.startsWith("phone"))
    assert(
      top.segmentTop !== null && top.segmentTop >= 0 && top.segmentTop < 24,
      `${name}: 진행 줄이 화면 맨 위 ${top.segmentTop}`,
    );
  else assert.equal(top.pageTop, 0, `${name}: 첫 화면 위치`);
  await sharp(screenshot)
    .webp({ quality: 90 })
    .toFile(join(destination, `${name}.webp`));
  captures++;
}

async function checkAxis(page, label) {
  const locations = await page
    .locator("[data-equation]")
    .evaluateAll((rows) =>
      rows
        .filter((row) => getComputedStyle(row).display === "grid")
        .map((row) => row.children[1].getBoundingClientRect().x),
    );
  if (locations.length > 1) {
    assert(
      Math.max(...locations) - Math.min(...locations) < 1,
      `${label}: 등호 자리 ${locations}`,
    );
  }
}

async function measure(page, device, board, scene) {
  await page.evaluate(() => document.fonts.ready);
  const label = `${device}-${board}-${scene}`;
  const size = await page.evaluate(() => ({
    // 폰은 내용이 넓으면 화면을 줄여(innerWidth 가 커져) 넘침이 0 으로 보인다 — 기기 폭과 견준다.
    width: document.documentElement.scrollWidth - window.innerWidth,
    innerWidth: window.innerWidth,
    height: document.documentElement.scrollHeight - window.innerHeight,
    scrollY: window.scrollY,
  }));
  if (size.width > 0 || size.innerWidth !== devices[device].width)
    issues.horizontal.push(`${label}: ${size.width}px · 폭 ${size.innerWidth}`);
  if (device !== "phone" && size.height > 0)
    issues.desktopVertical.push(`${label}: ${size.height}px`);

  const equations = page.locator("[data-equation]");
  await checkAxis(page, label);

  if (device !== "phone") {
    const boardHeading = page.getByRole("heading", {
      name: /^(풀 방정식|줄마다 쓴 힌트)$/,
    });
    const left = await boardHeading.locator("../..").boundingBox();
    const right = await page
      .getByRole("region", { name: "지금 물음" })
      .boundingBox();
    assert(left && right);
    assert(right.x >= left.x + left.width, `${label}: 좌우 판`);
    assert(
      Math.abs(left.y + left.height - right.y - right.height) < 1,
      `${label}: 판 아래 끝`,
    );
    measurements.push({ scene: label, boardHeight: Math.round(left.height) });
  } else if (scene !== "end") {
    await expect(input(page)).toHaveAttribute("inputmode", "none");
    const left = await page
      .getByRole("heading", { name: "풀 방정식" })
      .locator("../..")
      .boundingBox();
    const problem = await equations.first().boundingBox();
    assert(
      left && problem && problem.y + problem.height + 5 <= left.y + left.height,
      `${label}: 문제 식이 판 안에 있어야 해요.`,
    );
    const field = await input(page).boundingBox();
    const keypad = await keys(page).boundingBox();
    assert(
      field &&
        keypad &&
        field.y >= 0 &&
        keypad.y + keypad.height <= devices.phone.height,
      `${label}: 입력 칸과 자판의 위치`,
    );
    measurements.push({
      scene: label,
      boardHeight: Math.round(left.height),
      fieldY: Math.round(field.y),
      keypadBottom: Math.round(keypad.y + keypad.height),
    });
  }
  await capture(page, label);
}

async function submit(page, device, text) {
  if (device === "phone") {
    for (const key of text)
      await keys(page).getByRole("button", { name: key, exact: true }).tap();
    await button(page, "줄 넣기").tap();
  } else {
    await input(page).fill(text);
    await input(page).press("Enter");
  }
}

async function runScenes(device, board) {
  const page = await enter(device, board);
  try {
    if (device === "phone") {
      assert.deepEqual(
        (await keys(page).getByRole("button").allTextContents()).slice(0, 6),
        ["1", "2", "3", "x", "(", ")"],
      );
    } else {
      await expect(keys(page)).toBeHidden();
    }
    await measure(page, device, board, "entry");
    await submit(page, device, "3x+3=27");
    await expect(page.getByText(/괄호 안의 모든 항에/)).toBeVisible();
    await button(page, "힌트 1 열기").click();
    await button(page, "힌트 2 열기").click();
    await measure(page, device, board, "wrong");
    await button(page, "힌트 3 열기").click();
    await expect(page.getByText("본 줄", { exact: true })).toBeVisible();
    await measure(page, device, board, "shown");
    await submit(page, device, "3x=18");
    await expect(
      page.getByText("상수항 옮기기", { exact: true }),
    ).toBeVisible();
    await submit(page, device, "x=6");
    await expect(page.getByText("이번엔 힌트 없이 한 번 더")).toBeVisible();
    await expect(page.getByRole("region", { name: "힌트 사다리" })).toHaveCount(
      0,
    );
    await measure(page, device, board, "twin");
    if (device === "phone") {
      await button(page, "아직 모르겠어요").tap();
    } else {
      await submit(page, device, "3x+3=33");
      await expect(
        page.getByText("앞 줄과 해가 달라졌어요. 어디서 달라졌는지 봐요."),
      ).toBeVisible();
      await submit(page, device, "x=8");
    }
    await expect(next(page)).toBeVisible();
    await expect(
      page.getByRole("list", { name: "줄마다 쓴 힌트" }),
    ).toContainText("그 줄");
    await measure(page, device, board, "end");
    await button(page, "선생님 보기").click();
    await expect(
      page.getByText(
        device === "phone" ? "쌍둥이 · 멈췄어요" : "쌍둥이 · 풀었어요",
      ),
    ).toBeVisible();
  } finally {
    await page.context().close();
  }
}

async function keyboardAndComposition() {
  const page = await enter("pc", "chalk");
  try {
    const field = input(page);
    await page.keyboard.type("3ㅌ-6=X+4");
    await expect(field).toHaveValue("3x−6=x+4");
    const font = await field.evaluate(async (input) => {
      await document.fonts.ready;
      return {
        stack: getComputedStyle(input).fontFamily,
        xLoaded: [...document.fonts].some(
          (face) =>
            face.family.includes("Stepwise Italic X") &&
            face.status === "loaded" &&
            face.unicodeRange === "U+78",
        ),
      };
    });
    assert.match(font.stack, /Stepwise Italic X.*KaTeX_Main/);
    assert(font.xLoaded, "입력 칸의 KaTeX x가 읽혀야 해요.");
    await capture(page, "pc-chalk-italic-x");

    await field.evaluate((input) => input.setSelectionRange(1, 2));
    await button(page, "화면 자판").click();
    await keys(page).getByRole("button", { name: "x", exact: true }).click();
    await expect(field).toHaveValue("3x−6=x+4");
    assert.equal(await field.evaluate((input) => input.selectionStart), 2);
    await button(page, "화면 자판").click();

    await field.fill("3");
    await field.focus();
    const ime = await page.context().newCDPSession(page);
    await ime.send("Input.imeSetComposition", {
      text: "ㅌ",
      selectionStart: 1,
      selectionEnd: 1,
    });
    await expect(field).toHaveValue("3ㅌ");
    await page.keyboard.press("Enter");
    await expect(page.getByText("식으로 읽지 못했어요.")).toHaveCount(0);
    await ime.send("Input.insertText", { text: "ㅌ" });
    await expect(field).toHaveValue("3x");
    await page.keyboard.type("+9=27");
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("list", { name: "풀이" }).getByRole("listitem"),
    ).toHaveCount(1);
    await ime.detach();

    await page.getByRole("button", { name: /개구$/ }).click();
    await page.evaluate(() => document.fonts.ready);
    assert.match(
      await field.evaluate((input) => getComputedStyle(input).fontFamily),
      /Gaegu/,
    );
    await checkAxis(page, "개구 글꼴");
    await page.setViewportSize({ width: 721, height: 800 });
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    const left = await page
      .getByRole("heading", { name: "풀 방정식" })
      .locator("../..")
      .boundingBox();
    const right = await page
      .getByRole("region", { name: "지금 물음" })
      .boundingBox();
    assert(
      left && right && right.x >= left.x + left.width,
      "721px에서도 판은 좌우로 보여요.",
    );
    await checkAxis(page, "721px");

    await submit(page, "pc", "3x=18");
    await submit(page, "pc", "x=5");
    for (const level of [1, 2, 3])
      await button(page, `힌트 ${level} 열기`).click();
    await expect(page.getByText("본 줄", { exact: true })).toBeVisible();
    await button(page, "쌍둥이 문제 풀기").click();
    await expect(page.getByText("이번엔 힌트 없이 한 번 더")).toBeVisible();
  } finally {
    await page.context().close();
  }
}

try {
  for (const device of Object.keys(devices)) {
    for (const board of Object.keys(boards)) await runScenes(device, board);
  }
  await keyboardAndComposition();
  console.log(
    JSON.stringify(
      {
        captures,
        measurements,
        horizontalOverflow: issues.horizontal.length,
        desktopVerticalScroll: issues.desktopVertical.length,
        consoleErrors: issues.console.size,
        keyboard: "3ㅌ-6=X+4 → 3x−6=x+4",
        composition:
          "CDP Input.imeSetComposition → Enter 차단 → ㅌ 확정 → x → 줄 넣기",
        resize: "개구 글꼴 전환 · 721px 좌우 배치 · 등호 다시 맞춤",
        lastHint: "마지막 본 줄 확인 → 쌍둥이 문제 풀기",
      },
      null,
      2,
    ),
  );
  assert.deepEqual(
    [...issues.horizontal, ...issues.desktopVertical, ...issues.console],
    [],
  );
} finally {
  await browser.close();
}
