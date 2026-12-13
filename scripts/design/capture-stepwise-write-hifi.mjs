// node scripts/design/capture-stepwise-write-hifi.mjs [output-directory]
import assert from "node:assert/strict";
import { mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import sharp from "sharp";

const base = "stepwise-write-hifi-20261213";
const source = new URL(
  `../../docs/design/mockups/${base}.html`,
  import.meta.url,
);
const destination = resolve(
  process.argv[2] ?? fileURLToPath(new URL(`./${base}`, source)),
);
const scenes = ["entry", "alternate", "wrong", "shown", "twin", "end"];
const sizes = {
  phone: { width: 390, height: 844 },
  pc: { width: 1280, height: 800 },
};
const variants = ["1", "2", "3", "4", "5"];
const browserErrors = new Set();
const requests = new Set();
const layoutIssues = [];
const measurements = {};
let shots = 0;

assert((await stat(source)).size < 6_000_000, "Standalone HTML exceeds 6 MB");
await mkdir(destination, { recursive: true });
const browser = await chromium.launch();

async function open(device) {
  const mobile = device === "phone";
  const context = await browser.newContext({
    viewport: sizes[device],
    hasTouch: mobile,
    isMobile: mobile,
    offline: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await context.route(/^https?:\/\//, (route) => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", (error) => browserErrors.add(error.message));
  page.on("console", (message) => {
    if (["warning", "error"].includes(message.type()))
      browserErrors.add(message.text());
  });
  page.on("request", (request) => {
    const url = request.url();
    if (url !== source.href && !url.startsWith("data:")) requests.add(url);
  });
  await page.goto(source.href);
  await expect(page.locator("#device")).toHaveValue(device);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const pupil = (page) => page.locator("#student");
const button = (page, name) =>
  pupil(page).getByRole("button", { name, exact: true });
const input = (page) => pupil(page).locator("#line-input");
const feedback = (page) => pupil(page).locator("#feedback");
const lines = (page) => pupil(page).locator(".solution .written-line");
const rules = (page) => lines(page).locator(".rule-note");
const phase = (page, expected) =>
  expect(pupil(page)).toHaveAttribute("data-phase", expected);
const date = (page, expected) =>
  expect(pupil(page).locator(".review-date strong")).toHaveText(expected);
const tap = (locator) => locator.tap();

async function choose(page, variant, scene) {
  // The review controls are hidden only while the student screen is captured.
  await page.evaluate(
    ({ variant, scene }) => {
      for (const [id, value] of Object.entries({ variant, scene })) {
        const control = document.getElementById(id);
        control.value = value;
        control.dispatchEvent(new Event("change", { bubbles: true }));
      }
    },
    { variant, scene },
  );
  await page.evaluate(() => document.fonts.ready);
}

async function checkLayout(page, name, device, mode) {
  const problems = await page.evaluate(
    ({ size, mode, device }) => {
      const issues = [];
      const student = document.getElementById("student");
      const wholeShot = mode === "capture";
      const mustFitVertically = wholeShot || mode === "review";
      if (innerWidth !== size.width || innerHeight !== size.height) {
        issues.push(`viewport ${innerWidth}×${innerHeight}`);
      }
      if (document.documentElement.scrollWidth > innerWidth)
        issues.push("document width");
      if (
        mustFitVertically &&
        document.documentElement.scrollHeight > innerHeight
      ) {
        issues.push(
          `document height ${document.documentElement.scrollHeight}px`,
        );
      }
      const root = mode === "review" ? document.body : student;
      for (const node of root.querySelectorAll(
        "button, select, h1, h2, h3, .input-row, .keypad, .hint-content, .equation, .rule-note, .feedback, .surface, .review-date",
      )) {
        if (!node.getClientRects().length) continue;
        if (node.clientWidth && node.scrollWidth > node.clientWidth + 1) {
          issues.push(
            `horizontal clipping in ${node.className || node.tagName} ${node.textContent.trim().slice(0, 60)}`,
          );
        }
        if (
          mustFitVertically &&
          node.getBoundingClientRect().bottom > size.height + 1
        ) {
          issues.push(`below viewport: ${node.className || node.tagName}`);
        }
      }
      if (/[!★☆]|\p{Extended_Pictographic}|시험|평가/u.test(student.innerText))
        issues.push("student copy");
      const editor = student.querySelector("input");
      if (editor && (editor.inputMode === "none") !== (device === "phone"))
        issues.push("inputmode");
      if (editor && device === "phone" && mustFitVertically) {
        const y = editor.getBoundingClientRect().top;
        const pad = student.querySelector(".keypad").getBoundingClientRect();
        if (y < innerHeight / 2 || pad.bottom > innerHeight) {
          issues.push("input and keypad placement");
        }
      }
      const writtenEquations = [
        ...student.querySelectorAll(
          ".solution .written-line .equation:not(.wrap) .equals",
        ),
      ];
      if (writtenEquations.length > 1) {
        const positions = writtenEquations.map(
          (node) => node.getBoundingClientRect().x,
        );
        if (Math.max(...positions) - Math.min(...positions) > 1)
          issues.push("equals alignment");
      }
      return [...new Set(issues)];
    },
    { size: sizes[device], device, mode },
  );
  layoutIssues.push(...problems.map((problem) => `${name} · ${problem}`));
}

async function shot(page, name, device) {
  await checkLayout(page, name, device, "capture");
  const image = sharp(await page.screenshot({ animations: "disabled" }));
  const { width, height } = await image.metadata();
  assert.deepEqual({ width, height }, sizes[device], name);
  await image.webp({ quality: 90 }).toFile(join(destination, `${name}.webp`));
  shots++;
}

async function capture(device) {
  const page = await open(device);
  try {
    for (const variant of variants) {
      for (const scene of scenes) {
        await choose(page, variant, scene);
        await checkLayout(
          page,
          `h${variant}-${scene}-${device} review`,
          device,
          "review",
        );
      }
    }
    await page.addStyleTag({
      content:
        ".reviewer{display:none!important}body{grid-template-rows:1fr!important}",
    });
    await expect(page.locator("#rules")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    for (const variant of variants) {
      for (const scene of scenes) {
        await choose(page, variant, scene);
        await phase(page, ["twin", "end"].includes(scene) ? scene : "main");
        if (scene === "entry") await expect(lines(page)).toHaveCount(0);
        if (scene === "alternate") {
          await expect(lines(page)).toHaveCount(2);
          await expect(rules(page).first()).toContainText("분배법칙");
          await expect(rules(page).last()).toContainText("상수항 옮기기");
          await expect(lines(page).last().getByRole("math")).toHaveAttribute(
            "aria-label",
            "3x = x + 10",
          );
        }
        if (scene === "wrong") {
          await expect(input(page)).toHaveValue("4x − 6 = 4");
          await expect(feedback(page)).toContainText(
            "왼쪽에서는 부호가 바뀌어요",
          );
          await expect(page.locator(".hint-row[data-open=true]")).toHaveCount(
            2,
          );
        }
        if (scene === "shown")
          await expect(
            pupil(page).getByText("본 줄", { exact: true }),
          ).toBeVisible();
        if (scene === "twin")
          await expect(pupil(page).locator(".hints")).toHaveCount(0);
        if (scene === "end") {
          await date(page, "12월 14일");
          await expect(pupil(page).locator(".result-hint")).toHaveText([
            "목표",
            "그 줄",
            "방법",
            "없음",
          ]);
        }
        await shot(page, `h${variant}-${scene}-${device}`, device);
        if (device === "phone") {
          const values = await page.evaluate(() => {
            const visible = (selector) =>
              [...document.querySelectorAll(selector)].filter((node) => {
                const rect = node.getBoundingClientRect();
                return (
                  rect.height && rect.top >= 0 && rect.bottom <= innerHeight
                );
              });
            return {
              lines: visible(".solution .written-line").length,
              inputY: visible("#line-input")[0]?.getBoundingClientRect().top,
              keypadBottom:
                visible("#keypad")[0]?.getBoundingClientRect().bottom,
            };
          });
          (measurements[variant] ??= {})[scene] = values;
        }
      }
      if (device === "phone") {
        await choose(page, variant, "alternate");
        await page.evaluate(() => document.getElementById("rules").click());
        await expect(lines(page)).toHaveCount(2);
        await expect(rules(page)).toHaveCount(0);
        await shot(page, `h${variant}-alternate-phone-no-rules`, device);
        await page.evaluate(() => document.getElementById("rules").click());
        await expect(rules(page)).toHaveCount(2);
      }
    }
  } finally {
    await page.context().close();
  }
}

async function typeLine(page, text, normalized = text) {
  await input(page).click();
  await page.keyboard.type(text);
  await expect(input(page)).toHaveValue(normalized);
  await page.keyboard.press("Enter");
}

async function keyLine(page, text) {
  for (const char of text)
    await tap(pupil(page).locator(`[data-key="${char}"]`));
  await expect(input(page)).toHaveValue(text);
  await tap(button(page, "줄 넣기"));
}

async function desktopFlows() {
  const page = await open("pc");
  try {
    for (const variant of variants) {
      await choose(page, variant, "entry");
      await expect(pupil(page).locator(".keypad")).toBeHidden();
      await expect(pupil(page).locator("#key-help")).toHaveText(
        "자판으로 쳐요 · Enter로 넣어요",
      );
      await button(page, "화면 자판").click();
      await expect(pupil(page).locator(".keypad")).toBeVisible();
      await checkLayout(page, `h${variant} · PC 화면 자판`, "pc", "review");
      await button(page, "화면 자판").click();
      await expect(pupil(page).locator(".keypad")).toBeHidden();
      await typeLine(page, "3*(X-2)=ㅌ+4", "3(x-2)=x+4");
      await expect(feedback(page)).toContainText("앞 줄 그대로예요");
      await button(page, "힌트 1 열기").click();
      await expect(button(page, "힌트 2 열기")).toBeDisabled();
      await input(page).fill("2xx=4");
      await page.keyboard.press("Enter");
      await expect(feedback(page)).toContainText("식으로 읽지 못했어요");
      await expect(button(page, "힌트 2 열기")).toBeDisabled();
      await input(page).fill("");
      await typeLine(page, "3*ㅌ-6=X+4", "3x-6=x+4");
      await expect(rules(page)).toHaveCount(1);
      await typeLine(page, "2×X=10", "2x=10");
      await expect(rules(page).last()).toContainText(
        "x항 옮기기 · 상수항 옮기기",
      );
      await expect(rules(page).last()).toContainText("등식의 성질");
      await typeLine(page, "x=5");
      await phase(page, "end");
      await date(page, "12월 15일");
      await button(page, "처음부터 풀기").click();
      await phase(page, "main");
      await expect(input(page)).toBeFocused();
    }

    // Exercise composed Hangul in the browser, including conversion with no following keystroke.
    const ime = await page.context().newCDPSession(page);
    await page.keyboard.type("3");
    await ime.send("Input.imeSetComposition", {
      text: "ㅌ",
      selectionStart: 1,
      selectionEnd: 1,
    });
    await expect(input(page)).toHaveValue("3ㅌ");
    await ime.send("Input.insertText", { text: "ㅌ" });
    await expect(input(page)).toHaveValue("3x");
    await page.keyboard.type("-6=x+4");
    await page.keyboard.press("Enter");
    await expect(lines(page)).toHaveCount(1);
    await typeLine(page, "x=5");
    await phase(page, "end");
    await date(page, "12월 16일");
    await expect(rules(page)).toHaveCount(1); // Three engine steps to the final answer.
    await ime.detach();
  } finally {
    await page.context().close();
  }
}

async function phoneFlows() {
  const page = await open("phone");
  try {
    for (const variant of variants) {
      await choose(page, variant, "entry");
      await expect(pupil(page).locator(".keypad")).toBeVisible();
      await expect(input(page)).toHaveAttribute("inputmode", "none");
      await tap(pupil(page).locator('[data-key="8"]'));
      await tap(pupil(page).locator('[data-key="지우기"]'));
      await expect(input(page)).toHaveValue("");
      await keyLine(page, "3x−6=x+4");
      await keyLine(page, "4x−6=4");
      await expect(feedback(page)).toContainText("왼쪽에서는 부호가 바뀌어요");
      await tap(button(page, "힌트 1 열기"));
      await tap(button(page, "힌트 2 열기"));
      await tap(button(page, "힌트 3 열기"));
      await expect(lines(page).last().getByText("본 줄")).toBeVisible();
      await expect(rules(page)).toHaveCount(1);
      if (variant === "5") {
        await expect(
          pupil(page).locator(".answer-note .hint-row[data-open=true]"),
        ).toHaveCount(3);
        await tap(button(page, "다음 줄 힌트"));
        await expect(
          pupil(page).locator(".answer-note .hint-row[data-open=true]"),
        ).toHaveCount(1);
      }
      await keyLine(page, "2x=10");
      await keyLine(page, "x=5");
      await phase(page, "twin");
      await expect(pupil(page).locator(".hints")).toHaveCount(0);
      await keyLine(page, "x=1");
      await expect(feedback(page)).toContainText("앞 줄과 해가 달라졌어요");
      await input(page).fill("");
      await keyLine(page, "4x−4=2x+8");
      await keyLine(page, "2x=12");
      await keyLine(page, "x=6");
      await phase(page, "end");
      await date(page, "12월 14일");
    }

    await choose(page, "1", "twin");
    await tap(button(page, "아직 모르겠어요"));
    await expect(pupil(page).getByText("오늘은 여기까지")).toBeVisible();
    await date(page, "12월 14일");

    await choose(page, "3", "entry");
    await input(page).fill("2x=9999-9999+9999-9999+9999-9999+10");
    await tap(button(page, "줄 넣기"));
    await expect(lines(page).locator(".equation")).toHaveClass(/\bwrap\b/);
    await expect(rules(page)).toHaveCount(0);
    await keyLine(page, "2x=10");
    await expect(lines(page).locator(".equation.wrap")).toHaveCount(1);
    await expect(rules(page)).toHaveCount(1);
    await checkLayout(page, "long equation", "phone", "flow");

    await choose(page, "1", "alternate");
    await input(page).fill("2x=10");
    await page.selectOption("#device", "pc");
    await expect(input(page)).toHaveValue("2x=10");
    await expect(input(page)).not.toHaveAttribute("inputmode", "none");
    await expect(pupil(page).locator(".keypad")).toBeHidden();
    await page.selectOption("#device", "phone");
    await expect(pupil(page).locator(".keypad")).toBeVisible();
    await expect(input(page)).toHaveAttribute("inputmode", "none");
  } finally {
    await page.context().close();
  }
}

try {
  await capture("phone");
  await capture("pc");
  await desktopFlows();
  await phoneFlows();
  assert.equal(shots, 65);
  console.log(JSON.stringify(measurements, null, 2));
  assert.deepEqual(
    {
      layoutIssues,
      browserErrors: [...browserErrors],
      requests: [...requests],
    },
    {
      layoutIssues: [],
      browserErrors: [],
      requests: [],
    },
  );
  console.log(
    `${shots} WebP · 5 keyboard flows, 5 touch flows, CDP IME · 0 overflow, 0 browser errors or warnings, 0 external requests`,
  );
} finally {
  await browser.close();
}
