// node scripts/design/capture-stepwise-write-wire.mjs [output-directory]
import assert from "node:assert/strict";
import { mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, expect } from "@playwright/test";
import sharp from "sharp";

const mockups = fileURLToPath(
  new URL("../../docs/design/mockups/", import.meta.url),
);
const base = "stepwise-write-wire-20261213";
const source = join(mockups, `${base}.html`);
const destination = resolve(process.argv[2] ?? join(mockups, base));
const url = pathToFileURL(source).href;
const scenes = ["entry", "alternate", "wrong", "shown", "twin", "end"];
const captureCss = `.reviewer,#review{display:none!important}.preview-layout{display:block!important;max-width:none!important;width:100%;padding:0!important}.root.student{border-radius:0;min-height:100dvh!important;max-width:none!important}`;
const sizes = {
  phone: { width: 390, height: 844 },
  pc: { width: 1280, height: 800 },
};
const errors = new Set();
const requests = new Set();
const clipping = [];
let shots = 0;

assert((await stat(source)).size < 3_000_000, "Standalone HTML exceeds 3 MB");
await mkdir(destination, { recursive: true });
const browser = await chromium.launch();

async function open(device) {
  const context = await browser.newContext({
    viewport: sizes[device],
    hasTouch: device === "phone",
    isMobile: device === "phone",
    offline: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await context.route(/^https?:\/\//, (route) => route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", (error) => errors.add(error.message));
  page.on("console", (message) => {
    if (message.type() === "warning" || message.type() === "error")
      errors.add(message.text());
  });
  page.on("request", (request) => {
    const target = request.url();
    if (target !== url && !target.startsWith("data:")) requests.add(target);
  });
  await page.goto(url);
  await page.selectOption("#device", device);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const choose = async (page, variant, scene = "entry") => {
  await page.selectOption("#variant", String(variant));
  await page.selectOption("#scene", scene);
};
const pupil = (page) => page.locator("#student");
const btn = (page, name) =>
  pupil(page).getByRole("button", { name, exact: true });
const phase = (page, label) =>
  expect(pupil(page)).toHaveAttribute("data-phase", label);
const equation = (page) => pupil(page).locator("#line-input");
const key = (page, char) => pupil(page).locator(`.keypad [data-key="${char}"]`);
const tap = (page, locator) =>
  page.viewportSize().width === 390 ? locator.tap() : locator.click();

async function typeKeys(page, input) {
  for (const char of input) await tap(page, key(page, char));
}

async function keyboardLine(page, value) {
  await equation(page).fill(value);
  await equation(page).press("Enter");
}

async function checkLayout(page, name, size, studentOnly) {
  const issues = await page.evaluate(
    ({ size, studentOnly }) => {
      const problems = [];
      if (innerWidth !== size.width || innerHeight !== size.height)
        problems.push(`viewport ${innerWidth}×${innerHeight}`);
      if (document.documentElement.scrollWidth > innerWidth)
        problems.push(
          `horizontal overflow ${document.documentElement.scrollWidth}px`,
        );
      if (studentOnly && document.documentElement.scrollHeight > innerHeight)
        problems.push(
          `vertical overflow ${document.documentElement.scrollHeight}px`,
        );
      const root = studentOnly
        ? document.querySelector("#student")
        : document.body;
      for (const node of root.querySelectorAll(
        "button, h1, h2, h3, td, th, .hint-content, .lineMath, .lane, .input-row, .term-picker",
      )) {
        if (node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 1)
          problems.push(`clipped ${node.textContent.trim()}`);
        if (
          studentOnly &&
          node.getBoundingClientRect().bottom > size.height + 1
        )
          problems.push(`below viewport ${node.textContent.trim()}`);
      }
      const student = document.querySelector("#student");
      if (/[!★☆]|\p{Extended_Pictographic}|시험|평가/u.test(student.innerText))
        problems.push("unexpected student copy");
      if (student.querySelector('input:not([inputmode="none"])'))
        problems.push("system keyboard input mode");
      return problems;
    },
    { size, studentOnly },
  );
  clipping.push(...issues.map((issue) => `${name} · ${issue}`));
}

async function capture() {
  for (const [device, size] of Object.entries(sizes)) {
    const page = await open(device);
    await checkLayout(page, `${device} reviewer`, size, false);
    await page.addStyleTag({ content: captureCss });
    for (let variant = 1; variant <= 5; variant++) {
      for (const scene of scenes) {
        const name = `w${variant}-${scene}-${device}`;
        // Review controls are hidden in the capture, so switch through their DOM APIs.
        await page.evaluate(
          ({ variant, scene }) => {
            for (const [id, value] of Object.entries({ variant, scene })) {
              const field = document.getElementById(id);
              field.value = String(value);
              field.dispatchEvent(new Event("change", { bubbles: true }));
            }
          },
          { variant, scene },
        );
        await phase(
          page,
          scene === "end" || scene === "twin"
            ? scene
            : variant === 4 && scene === "alternate"
              ? "paperDone"
              : "main",
        );
        if (scene === "shown")
          await expect(
            pupil(page).getByText("본 줄", { exact: true }),
          ).toBeVisible();
        if (scene === "twin")
          await expect(
            pupil(page).locator(".hints, .answer-sheet"),
          ).toHaveCount(0);
        if (scene === "end")
          await expect(
            pupil(page).getByText("12월 14일", { exact: true }),
          ).toBeVisible();
        if (scene === "wrong" && variant !== 4)
          await expect(pupil(page).locator("#feedback")).toContainText(
            "왼쪽에서는 부호가 바뀌어요",
          );
        await checkLayout(page, name, size, true);
        const image = sharp(await page.screenshot({ animations: "disabled" }));
        const { width, height } = await image.metadata();
        assert.deepEqual({ width, height }, size, name);
        await image
          .webp({ quality: 90 })
          .toFile(join(destination, `${name}.webp`));
        shots++;
      }
    }
    await page.context().close();
  }
}

async function textFlows(page) {
  await choose(page, 1);
  await expect(equation(page)).toHaveValue("");
  await btn(page, "힌트 1 열기").click();
  await expect(btn(page, "힌트 2 열기")).toBeDisabled();
  for (const bad of [
    "",
    "2xx = 4",
    "2.5x = 5",
    "1 2x = 60",
    "x = 5 = 5",
    "5(x)(x) = 25",
    "x = 50000",
  ]) {
    await keyboardLine(page, bad);
    await expect(pupil(page).locator("#feedback")).toContainText(
      "식으로 읽지 못했어요",
    );
    await expect(btn(page, "힌트 2 열기")).toBeDisabled();
  }
  await keyboardLine(page, "-x=-5");
  await expect(pupil(page).getByRole("list", { name: "풀이" })).toContainText(
    "−x = −5",
  );
  await expect(btn(page, "힌트 1 열기")).toBeEnabled();
  await keyboardLine(page, "x=5");
  await phase(page, "end");
  await expect(
    pupil(page).getByText("12월 15일", { exact: true }),
  ).toBeVisible();

  await choose(page, 1);
  await keyboardLine(page, "3 (x − 2) = +x + 4");
  await expect(pupil(page).locator("#feedback")).toContainText(
    "앞 줄 그대로예요",
  );
  await keyboardLine(page, "3x−2=x+4");
  await expect(pupil(page).locator("#feedback")).toContainText(
    "괄호 안의 모든 항에 3을 곱해야 해요",
  );
  await keyboardLine(page, "3x - 6 = x + 4");
  await keyboardLine(page, "3x = x + 10");
  await expect(pupil(page).getByRole("list", { name: "풀이" })).toContainText(
    "3x = x + 10",
  );
  await keyboardLine(page, "x = 5");
  await phase(page, "end");
  await expect(
    pupil(page).getByText("12월 16일", { exact: true }),
  ).toBeVisible();

  // 실제 PC 자판: 글자마다 누른다. 한글 상태의 x 키(«ㅌ») · Shift(«X») · 곱하기(«*»)도 받는다.
  await choose(page, 1);
  await equation(page).click();
  await page.keyboard.type("3ㅌ-6=X+4");
  await expect(equation(page)).toHaveValue("3x-6=x+4");
  await page.keyboard.press("Enter");
  // 한글 입력기가 «ㅌ»를 조합하다가 다음 글자에서 끝내는 차례 그대로.
  const ime = await page.context().newCDPSession(page);
  await page.keyboard.type("2");
  await ime.send("Input.imeSetComposition", {
    text: "ㅌ",
    selectionStart: 1,
    selectionEnd: 1,
  });
  await ime.send("Input.insertText", { text: "ㅌ" });
  // 조합이 끝나는 순간 칸에 x 로 보여야 한다(줄 끝의 x 는 다음 글자가 없다).
  await expect(equation(page)).toHaveValue("2x");
  await page.keyboard.type("-6=4");
  await expect(equation(page)).toHaveValue("2x-6=4");
  await page.keyboard.press("Enter");
  await page.keyboard.type("2*x=10");
  await expect(equation(page)).toHaveValue("2x=10");
  await page.keyboard.press("Enter");
  await page.keyboard.type("X=5");
  await page.keyboard.press("Enter");
  await phase(page, "end");
  await expect(
    pupil(page).getByText("12월 16일", { exact: true }),
  ).toBeVisible();
  await ime.detach();

  await choose(page, 1);
  await keyboardLine(page, "2x=10");
  await expect(pupil(page).getByRole("list", { name: "풀이" })).toContainText(
    "2x = 10",
  );
  await keyboardLine(page, "x=8");
  await expect(pupil(page).locator("#feedback")).toContainText(
    "오른쪽 수도 2로 나누어요",
  );
  for (const step of [1, 2, 3]) await btn(page, `힌트 ${step} 열기`).click();
  await phase(page, "twin");
  await keyboardLine(page, "x=6");
  await phase(page, "end");
  await expect(
    pupil(page).getByText("12월 14일", { exact: true }),
  ).toBeVisible();

  await choose(page, 1);
  await keyboardLine(page, "3x-6=x+4");
  await keyboardLine(page, "4x-6=4");
  for (const step of [1, 2, 3]) await btn(page, `힌트 ${step} 열기`).click();
  await expect(pupil(page).getByText("본 줄", { exact: true })).toBeVisible();
  await keyboardLine(page, "x=5");
  await keyboardLine(page, "x=81");
  await expect(pupil(page).locator("#feedback")).toContainText(
    "앞 줄과 해가 달라졌어요",
  );
  await btn(page, "아직 모르겠어요").click();
  await expect(pupil(page).getByText("내일 다시 만나요.")).toBeVisible();

  await choose(page, 3);
  await expect(pupil(page).locator(".strategy-choices button")).toHaveCount(5);
  await btn(page, "힌트 1 열기").click();
  await btn(page, "계수로 나누기").click();
  await expect(pupil(page).locator("#feedback")).toContainText(
    "할 수 있는 일을 골라 봐요",
  );
  await expect(btn(page, "힌트 2 열기")).toBeDisabled();
  await btn(page, "괄호 풀기").click();
  await keyboardLine(page, "3x-6=x+4");
  await btn(page, "상수항 옮기기").click();
  await keyboardLine(page, "3x=x+10");
  await expect(pupil(page).getByRole("list", { name: "풀이" })).toContainText(
    "3x = x + 10",
  );
  await btn(page, "x항 옮기기").click();
  await keyboardLine(page, "x=5");
  await phase(page, "end");
  await choose(page, 3, "shown");
  await btn(page, "상수항 옮기기").click();
  await keyboardLine(page, "x=5");
  await phase(page, "twin");
  await btn(page, "괄호 풀기").click();
  await keyboardLine(page, "x=6");
  await phase(page, "end");
}

async function touchFlows(page) {
  await choose(page, 1);
  await typeKeys(page, "3x−6=x+4");
  await tap(page, btn(page, "줄 넣기"));
  await typeKeys(page, "2x−6=4");
  await tap(page, btn(page, "줄 넣기"));
  await expect(pupil(page).getByRole("list", { name: "풀이" })).toContainText(
    "2x − 6 = 4",
  );

  await choose(page, 2);
  await expect(equation(page)).toHaveValue("3(x − 2) = x + 4");
  await tap(page, btn(page, "줄 넣기"));
  await expect(pupil(page).locator("#feedback")).toContainText(
    "앞 줄 그대로예요",
  );
  // 앞 줄을 그대로 넣은 것은 써 본 것이 아니다 — 힌트 2 가 열리면 안 된다
  await tap(page, btn(page, "힌트 1 열기"));
  await expect(btn(page, "힌트 2 열기")).toBeDisabled();
  await tap(page, btn(page, "3(x − 2)"));
  await typeKeys(page, "3x−6");
  await tap(page, btn(page, "줄 넣기"));
  await tap(page, btn(page, "3x"));
  await typeKeys(page, "2x");
  await tap(
    page,
    pupil(page).locator('#terms [data-side="1"][data-index="0"]'),
  );
  await tap(page, key(page, "지우기"));
  await expect(equation(page)).toHaveValue("2x − 6 = 4");
  await tap(page, btn(page, "줄 넣기"));
  await expect(pupil(page).getByRole("list", { name: "풀이" })).toContainText(
    "2x − 6 = 4",
  );
  await tap(page, btn(page, "힌트 1 열기"));
  await typeKeys(page, "1");
  await tap(page, btn(page, "줄 넣기"));
  await tap(page, btn(page, "힌트 2 열기"));
  await tap(page, btn(page, "힌트 3 열기"));
  await keyboardLine(page, "x=5");
  await phase(page, "twin");
  await keyboardLine(page, "x=6");
  await phase(page, "end");

  await choose(page, 3);
  await tap(page, btn(page, "괄호 풀기"));
  await typeKeys(page, "3x−6=x+4");
  await tap(page, btn(page, "줄 넣기"));
  await tap(page, btn(page, "x항 옮기기"));
  await typeKeys(page, "2x−6=4");
  await tap(page, btn(page, "줄 넣기"));
  await expect(pupil(page).getByRole("list", { name: "풀이" })).toContainText(
    "2x − 6 = 4",
  );

  await choose(page, 4);
  await typeKeys(page, "5");
  await tap(page, btn(page, "답 넣기"));
  await phase(page, "paperDone");
  await tap(page, btn(page, "마치기"));
  await phase(page, "end");

  await choose(page, 4);
  const answerLine = btn(page, "2번째 줄");
  await tap(page, answerLine);
  await expect(btn(page, "힌트 2 열기")).toBeDisabled();
  await typeKeys(page, "8");
  await tap(page, btn(page, "답 넣기"));
  await expect(btn(page, "힌트 2 열기")).toBeEnabled();
  await tap(page, btn(page, "힌트 2 열기"));
  await tap(page, btn(page, "힌트 3 열기"));
  await expect(pupil(page).getByText("본 줄", { exact: true })).toBeVisible();
  await tap(page, key(page, "지우기"));
  await typeKeys(page, "5");
  await tap(page, btn(page, "답 넣기"));
  await tap(page, btn(page, "쌍둥이 풀기"));
  await phase(page, "twin");
  await typeKeys(page, "6");
  await tap(page, btn(page, "답 넣기"));
  await phase(page, "end");
  await expect(
    pupil(page).getByText("12월 14일", { exact: true }),
  ).toBeVisible();
}

const chip = (page, side, text) =>
  pupil(page)
    .locator(`.lane[data-lane="${side}"]`)
    .getByRole("button", { name: text, exact: true });

async function editChip(page, side, label, value) {
  await tap(page, chip(page, side, label));
  await tap(page, btn(page, "고치기"));
  await typeKeys(page, value);
  await tap(page, btn(page, "적용"));
}

async function chipFlows(phone, pc) {
  await choose(phone, 5);
  await editChip(phone, 0, "3(x − 2)", "3x−6");
  await tap(phone, btn(phone, "줄 넣기"));
  await tap(phone, chip(phone, 1, "x"));
  await tap(phone, btn(phone, "왼쪽에 놓기"));
  await expect(chip(phone, 0, "+x")).toBeVisible();
  await tap(phone, btn(phone, "부호 바꾸기"));
  await expect(chip(phone, 0, "−x")).toBeVisible();
  await tap(phone, chip(phone, 0, "3x"));
  await typeKeys(phone, "2x");
  await tap(phone, btn(phone, "적용"));
  await tap(phone, btn(phone, "줄 넣기"));
  await expect(pupil(phone).getByRole("list", { name: "풀이" })).toContainText(
    "2x − 6 = 4",
  );
  await tap(phone, chip(phone, 0, "−6"));
  await tap(phone, btn(phone, "오른쪽에 놓기"));
  await tap(phone, btn(phone, "부호 바꾸기"));
  await tap(phone, chip(phone, 1, "4"));
  await typeKeys(phone, "10");
  await tap(phone, btn(phone, "적용"));
  await tap(phone, btn(phone, "줄 넣기"));
  await editChip(phone, 0, "2x", "x");
  await editChip(phone, 1, "10", "5");
  await tap(phone, btn(phone, "줄 넣기"));
  await phase(phone, "end");
  await expect(
    pupil(phone).getByText("12월 16일", { exact: true }),
  ).toBeVisible();

  await choose(pc, 5);
  await chip(pc, 1, "x").dragTo(pupil(pc).locator('.lane[data-lane="0"]'));
  await expect(chip(pc, 0, "+x")).toBeVisible();
  await choose(pc, 5, "shown");
  await editChip(pc, 0, "2x", "x");
  await chip(pc, 0, "−6").click();
  await btn(pc, "지우기").click();
  await editChip(pc, 1, "4", "5");
  await btn(pc, "줄 넣기").click();
  await phase(pc, "twin");
  await editChip(pc, 0, "4(x − 1)", "x");
  await chip(pc, 1, "2x").click();
  await btn(pc, "지우기").click();
  await chip(pc, 1, "8").click();
  await btn(pc, "고치기").click();
  const field = pupil(pc).locator("#chip-input");
  await field.press("6");
  await field.press("Enter");
  await btn(pc, "줄 넣기").click();
  await phase(pc, "end");
}

try {
  await capture();
  assert.equal(shots, 60);
  assert.deepEqual(clipping, [], "Layout problems");
  const phone = await open("phone");
  const pc = await open("pc");
  await textFlows(pc);
  await touchFlows(phone);
  await chipFlows(phone, pc);
  assert.deepEqual([...errors], [], "Browser console errors or warnings");
  assert.deepEqual([...requests], [], "External requests");
  console.log(
    `${shots} WebP · 5 playable flows · 0 overflow · 0 browser errors or warnings · 0 external requests`,
  );
} finally {
  await browser.close();
}
