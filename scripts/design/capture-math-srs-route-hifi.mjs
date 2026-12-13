// Captures Sunday across five looks and checks both playable weekday routes.
// Usage: node scripts/design/capture-math-srs-route-hifi.mjs [output-directory]
import assert from "node:assert/strict";
import { mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, expect } from "@playwright/test";
import sharp from "sharp";

const mockups = fileURLToPath(
  new URL("../../docs/design/mockups/", import.meta.url),
);
const base = "math-srs-route-hifi-20261213";
const source = join(mockups, `${base}.html`);
const output = resolve(process.argv[2] ?? join(mockups, base));
const devices = {
  phone: { width: 390, height: 844 },
  pc: { width: 1280, height: 800 },
};
const scenes = ["entry", "handoff", "recall", "practice", "end"];
const fileUrl = pathToFileURL(source).href;
const errors = new Set();
const external = new Set();
const captureStyle =
  ".reviewer{display:none}.preview{padding:0;overflow:visible}iframe{box-shadow:none}";
const browser = await chromium.launch();
let count = 0;
let checked = 0;
const bytes = (await stat(source)).size;
assert(bytes < 4_000_000, `HTML weighs ${bytes} bytes`);
await mkdir(output, { recursive: true });

try {
  const context = await browser.newContext({
    offline: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await context.route(/^https?:\/\//, (route) => route.abort());
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning")
      errors.add(message.text().slice(0, 220));
  });
  page.on("pageerror", (error) => errors.add(error.message));
  page.on("request", (request) => {
    const url = request.url();
    if (url !== fileUrl && !url.startsWith("data:") && url !== "about:srcdoc")
      external.add(url);
  });
  await page.goto(fileUrl);
  const student = page.frameLocator("#student");
  const root = student.locator(".student");
  const button = (name) => student.getByRole("button", { name, exact: true });
  const select = (id, option) => page.selectOption(`#${id}`, String(option));
  const active = (scene) => expect(root).toHaveAttribute("data-scene", scene);
  const chooseScene = async (scene) => {
    await select("scene", scene);
    await active(scene);
  };
  const check = async (label, dimensions) => {
    const problems = await root.evaluate(async (node, size) => {
      await document.fonts.ready;
      const reports = [];
      const { scrollWidth, scrollHeight } = document.documentElement;
      if (innerWidth !== size.width || innerHeight !== size.height)
        reports.push(`viewport ${innerWidth}×${innerHeight}`);
      if (scrollWidth > innerWidth || scrollHeight > innerHeight)
        reports.push(`overflow ${scrollWidth}×${scrollHeight}`);
      const images = [...node.querySelectorAll("img")];
      for (const img of images) {
        try {
          await img.decode();
        } catch {
          reports.push(`undecoded image ${img.getAttribute("class") ?? ""}`);
        }
      }
      for (const child of node.querySelectorAll(
        ".hub :is(h1,h2,b,li,td,button), .practice-bar button, .station-line b",
      )) {
        if (child.clientWidth && child.scrollWidth > child.clientWidth + 1)
          reports.push(`clipped ${child.textContent}`);
      }
      if (/[!★☆✦✧]|\p{Extended_Pictographic}/u.test(node.innerText))
        reports.push("decorative symbol or exclamation mark");
      return reports;
    }, dimensions);
    for (const problem of problems) errors.add(`${label} · ${problem}`);
    checked++;
  };

  await active("entry");
  for (const [device, size] of Object.entries(devices)) {
    await page.setViewportSize(size);
    await select("device", device);
    for (let variant = 1; variant <= 5; variant++) {
      await select("variant", variant);
      await expect(root).toHaveClass(new RegExp(`skin-${variant}`));
      for (const scene of scenes) {
        await chooseScene(scene);
        const name = `h${variant}-${scene}-${device}`;
        await check(name, size);
        const png = await page
          .locator("#student")
          .screenshot({ animations: "disabled", style: captureStyle });
        const image = sharp(png);
        const { width, height } = await image.metadata();
        assert.deepEqual({ width, height }, size, name);
        await image.webp({ quality: 91 }).toFile(join(output, `${name}.webp`));
        count++;
      }
    }
    await select("day", 1);
    for (const scene of scenes) {
      await chooseScene(scene);
      await check(`화요일 · ${scene} · ${device}`, size);
    }
    await chooseScene("open");
    await expect(button("자유 오락실 가기")).toBeVisible();
    await check(`오락실 열림 · ${device}`, size);
    await select("sample", "middle");
    await chooseScene("practice");
    await expect(
      student.getByText("다음 줄 고르기", { exact: true }),
    ).toBeVisible();
    await check(`다음 줄 · ${device}`, size);
    await select("sample", "unlinked");
    await expect(
      student.getByText("참·거짓 가리기", { exact: true }),
    ).toBeVisible();
    await check(`연결 없는 화요일 · ${device}`, size);
    await select("sample", "elementary");
    await select("day", 6);
  }

  await page.setViewportSize({ width: 960, height: 980 });
  await select("device", "phone");
  await select("variant", 1);
  await select("sample", "rotation");
  await chooseScene("recall");
  await expect(
    student.locator(".offline-math").filter({ hasText: "27" }).first(),
  ).toBeVisible();
  await select("sample", "elementary");
  await chooseScene("handoff");
  await expect(
    student.getByText("6장 중 4장을 바로 떠올렸어요."),
  ).toBeVisible();
  await chooseScene("end");
  await expect(student.getByText("12월 14일", { exact: true })).toBeVisible();
  await expect(student.getByText("12월 16일", { exact: true })).toBeVisible();
  await expect(button("자유 오락실 가기")).toHaveCount(0);

  // Install the deterministic clock before loading the sandboxed student document.
  await page.clock.install();
  await page.reload();
  await active("entry");
  const sound = button("효과음");
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await sound.click();
  await expect(sound).toHaveAttribute("data-learning-sound-status", "ready");
  await sound.click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");

  const startRound = async (game) => {
    await button("루트 시작하기").click();
    await button("건너뛰기").click();
    await expect(
      student.locator(`[data-game="${game}"] [data-arcade-rect="frame"]`),
    ).toBeVisible();
  };
  const sundayWarmup = async () => {
    await select("day", 6);
    await page.locator("#restart").click();
    await active("entry");
    await startRound("rain");
    await expect(student.locator('[data-target="true"]').first()).toBeVisible();
    await student
      .locator('[data-arcade-rect="answers"] button')
      .first()
      .click();
    await check("몸풀기 rain", devices.phone);
    await page.clock.runFor(27_000);
    await active("handoff");
    await button("떠올리기로 가기").click();
    await button("건너뛰기").click();
    await active("recall");
  };
  const recall = async (skipSecond = false) => {
    const answers = ["배수", "배수", "없다", "공약수", "곱한", null];
    if (skipSecond) answers.splice(1, 1);
    const input = student.getByRole("textbox", { name: /빈칸/ });
    for (const [index, answer] of answers.entries()) {
      await expect(input).toBeVisible();
      if (answer) {
        await input.fill(answer);
        await input.press("Enter");
      } else await button("아직 모르겠어요").click();
      if (index === 0) {
        await expect(
          student.getByText("맞는 낱말", { exact: true }),
        ).toBeVisible();
        await button("다음 낱말").click();
      } else if (!answer) await button("결과 보기").click();
      else await page.clock.runFor(1200);
    }
    await active("handoff");
    await expect(
      student.getByText(/굳히기에서 다시 볼 카드 2장/),
    ).toBeVisible();
    await button("굳히기로 가기").click();
    await button("건너뛰기").click();
    await active("practice");
  };

  await sundayWarmup();
  await recall();
  await button("놓친 문장 다시 보기").click();
  await expect(student.locator("dialog mark")).toHaveText("약수");
  await button("다음 문장").click();
  await expect(student.locator("dialog mark")).toHaveText("최소공배수");
  await button("닫기").click();
  await student.getByRole("button", { name: /맞다/ }).click();
  await button("다음 문장").click();
  await student.getByRole("button", { name: /틀리다/ }).click();
  await page.clock.runFor(1200);
  await active("end");
  await expect(
    student.getByText("남은 오늘 공부", { exact: true }),
  ).toBeVisible();
  await expect(student.locator(".due-list div")).toHaveText([
    "12월 14일2장",
    "12월 16일4장",
  ]);
  await button("문장으로 복습하기").click();
  await expect(student.getByText("오늘 문장으로 볼 카드 1장")).toBeVisible();
  await button("문장 보기").click();
  await button("알고 있었어요").click();
  await button("학습 루트로 돌아가기").click();
  await expect(button("자유 오락실 가기")).toBeVisible();
  await button("자유 오락실 가기").click();
  await active("arcade");
  await expect(button("연산 산성비")).toBeVisible();
  await expect(button("계산 블록 깨기")).toBeVisible();
  await button("연산 산성비").click();
  await button("건너뛰기").click();
  await expect(
    student.locator('[data-game="rain"] [data-arcade-rect="frame"]'),
  ).toBeVisible();

  // The sentence-first path removes one game card before Tuesday's recall.
  await select("day", 1);
  await page.locator("#restart").click();
  await button("문장으로 복습하기").click();
  await button("문장 보기").click();
  await button("알고 있었어요").click();
  await button("다른 카드").click();
  await button("문장 보기").click();
  await button("알고 있었어요").click();
  await button("학습 루트로").click();
  await expect(student.locator(".entry-data dd").first()).toHaveText("5장");
  await startRound("crush");
  const blockInput = student.getByRole("textbox");
  await blockInput.fill("9");
  await blockInput.press("Enter");
  await expect(student.locator('[data-lit="true"]').first()).toBeVisible();
  await blockInput.fill("999");
  await blockInput.press("Enter");
  await check("몸풀기 crush", devices.phone);
  await page.clock.runFor(27_000);
  await button("떠올리기로 가기").click();
  await button("건너뛰기").click();
  await recall(true);
  await expect(student.locator("button[data-board-index]")).toHaveCount(4);
  await student.locator('button[data-board-index="0"]').click();
  await check("화요일 빙고 문항", devices.phone);
  await student.getByRole("button", { name: /나누어떨어지게/ }).click();
  await button("판으로 돌아가기").click();
  await expect(student.locator('[data-tile="flipped"]').first()).toBeVisible();
  await student.locator('button[data-board-index="1"]').click();
  await button("아직 모르겠어요").click();
  await button("판으로 돌아가기").click();
  await expect(student.getByText("다시", { exact: true })).toBeVisible();
  await button("여기까지 하고 결과 보기").click();
  await active("end");
  await expect(button("자유 오락실 가기")).toBeVisible();
} finally {
  await browser.close();
}

assert.equal(count, 50);
assert.deepEqual([...errors], [], "layout and browser errors");
assert.deepEqual([...external], [], "external or additional file requests");
console.log(
  `${count} WebP · ${checked} viewport checks · Sunday and Tuesday played · ${bytes} HTML bytes · 0 overflow, browser errors, external requests`,
);
