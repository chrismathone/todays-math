/**
 * Captures all 50 student views from the standalone Wire using installed Chromium.
 * Run with node scripts/design/capture-math-srs-route-wire.mjs [output-directory].
 */
import { mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const mockups = fileURLToPath(new URL("../../docs/design/mockups/", import.meta.url));
const base = "math-srs-route-wire-20261213";
const source = join(mockups, `${base}.html`);
const output = resolve(process.argv[2] ?? join(mockups, base));
const devices = {
  phone: { width: 390, height: 844 },
  pc: { width: 1280, height: 800 },
};
const scenes = ["entry", "handoff", "recall", "practice", "end"];
const captureStyle = `
  .reviewer, .measure, .notes { display: none }
  .previewArea { padding: 0; overflow: visible }
  .frame { border: 0; border-radius: 0; box-shadow: none }
`;
const errors = new Set();
const unexpectedRequests = new Set();
const fileUrl = pathToFileURL(source).href;
let count = 0;
let minimumSlack = Infinity;
let tightestView = "";

const bytes = (await stat(source)).size;
if (bytes >= 2_000_000) throw new Error(`HTML is ${bytes} bytes`);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const browserContext = await browser.newContext({
    viewport: { width: 1340, height: 1040 },
    deviceScaleFactor: 1,
    offline: true,
    reducedMotion: "reduce",
  });
  await browserContext.route(/^https?:\/\//, (route) => route.abort());
  const page = await browserContext.newPage();
  page.on("request", (request) => {
    const url = request.url();
    if (url !== fileUrl && !url.startsWith("data:")) unexpectedRequests.add(url);
  });
  page.on("requestfailed", (request) => errors.add(`Request failed: ${request.url().slice(0, 120)}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.add(message.text().slice(0, 240));
  });
  page.on("pageerror", (error) => errors.add(error.message));
  await page.goto(fileUrl);
  await page.evaluate(() => document.fonts.ready);

  const frame = page.locator("#student");
  const select = (id, value) => page.selectOption(`#${id}`, String(value));
  const checkFrame = async (width, height, label) => {
    const report = await frame.evaluate(async (root, size) => {
      const issues = [];
      const frameBox = root.getBoundingClientRect();
      const bottom = root.querySelector(".bottom-tabs");
      const end = bottom && getComputedStyle(bottom).display !== "none"
        ? bottom.getBoundingClientRect().top
        : frameBox.bottom;
      let last = root.getBoundingClientRect().top;
      if (frameBox.width !== size.width || frameBox.height !== size.height) {
        issues.push(`wrong canvas: ${frameBox.width} × ${frameBox.height}`);
      }
      const visible = [...root.querySelectorAll("*")].filter((node) => node.getClientRects().length);
      const imageUrls = new Set();
      for (const node of [root, ...visible]) {
        const rect = node.getBoundingClientRect();
        const label = node.id || node.className || node.tagName;
        const isRider = node.classList.contains("rider");
        if (rect.left < frameBox.left - 0.5 || rect.right > frameBox.right + 0.5 ||
            rect.top < frameBox.top - 0.5 || rect.bottom > frameBox.bottom + 0.5) {
          issues.push(`outside frame: ${label}`);
        }
        if (node.parentElement?.closest(".student-main")) {
          last = Math.max(last, isRider ? 0 : rect.bottom);
          if (rect.bottom > end + 0.5) issues.push(`below content area: ${label}`);
        }
        if (!isRider && node.clientWidth && node.scrollWidth > node.clientWidth + 1) {
          issues.push(`horizontal overflow: ${label}`);
        }
        if (node.matches("button,input") && !node.matches(".cells input") && rect.height < 43.5) {
          issues.push(`small control: ${node.textContent.trim()}`);
        }
        if (node instanceof HTMLImageElement) imageUrls.add(node.src);
        for (const hit of getComputedStyle(node).backgroundImage.matchAll(/url\("([^"]+)"\)/g)) {
          imageUrls.add(hit[1]);
        }
      }
      for (const url of imageUrls) {
        const probe = new Image();
        probe.src = url;
        try {
          await probe.decode();
        } catch {
          issues.push(`image decode failed: ${url.slice(0, 40)}`);
        }
      }
      if (root.dataset.scene === "recall" && root.innerText.includes("약수")) {
        issues.push("recall answer visible before submit");
      }
      if (/\p{Extended_Pictographic}|!|[★☆✦✧]/u.test(root.innerText.replaceAll("↵", ""))) {
        issues.push("student copy includes a decorative symbol or an exclamation mark");
      }
      return { issues, slack: Math.round(end - last) };
    }, { width, height });
    for (const issue of report.issues) errors.add(`${label} · ${issue}`);
    if (report.slack < minimumSlack) {
      minimumSlack = report.slack;
      tightestView = label;
    }
  };

  for (const [device, { width, height }] of Object.entries(devices)) {
    await page.setViewportSize({ width, height });
    await select("device", device);
    for (let variant = 1; variant <= 5; variant += 1) {
      await select("variant", variant);
      for (const scene of scenes) {
        await select("scene", scene);
        const id = `v${variant}-${scene}-${device}`;
        await checkFrame(width, height, id);
        const png = await page.screenshot({
          path: join(output, `${id}.png`),
          style: captureStyle,
        });
        if (png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) {
          errors.add(`${id} · wrong PNG dimensions`);
        }
        count += 1;
      }
    }
  }
  await page.setViewportSize({ width: 1340, height: 1040 });
  const choose = async (variant, scene) => {
    await select("device", "phone");
    await select("variant", variant);
    await select("scene", scene);
  };
  const assertVisible = async (selector, text) => {
    const target = frame.locator(selector);
    if (!(await target.isVisible()) || !(await target.innerText()).includes(text)) {
      errors.add(`missing interactive state: ${text}`);
    }
  };
  for (let variant = 1; variant <= 5; variant += 1) {
    await choose(variant, "entry");
    await frame.getByRole("button", { name: "문장으로 복습하기" }).click();
    await assertVisible("dialog", "같은 6장을");
    await frame.getByRole("button", { name: "닫기" }).click();
    await frame.getByRole("button", { name: "루트 시작하기" }).click();
    if (await frame.locator("dialog").isVisible()) {
      await frame.getByRole("button", { name: "떠올리기로 가기" }).click();
    }
    const input = frame.locator("#word");
    await input.fill("배수");
    await frame.locator("#confirm-word").click();
    await assertVisible("#recall-response", "맞는 낱말 · 약수");
    await frame.getByRole("button", { name: "정거장 결과 보기" }).click();
    await assertVisible(".quiet-banner", "뒤에서 다시 볼 카드 2장");
    await frame.locator('button[data-action="practice"]').click();
    await frame.getByRole("button", { name: "놓친 문장 2장 다시 보기" }).click();
    await assertVisible("dialog", "최소공배수");
    await frame.getByRole("button", { name: "닫기" }).click();
    await frame.getByRole("button", { name: "틀려요" }).click();
    await assertVisible("#practice-response", variant === 1 || variant === 4 ? "맞는 문장이에요" : "잘 생각했어요");
    if (variant !== 1 && variant !== 4) {
      await frame.getByRole("button", { name: "다음 문장" }).click();
      await assertVisible(".band-head", "2 / 2 문장");
    }
    await frame.getByRole("button", { name: "길 이어 가기" }).click();
    if (variant !== 3) {
      await assertVisible("dialog", "놀이 기록에만");
      await frame.getByRole("button", { name: "루트 끝 보기" }).click();
    }
    await assertVisible(".next-dates", "12월 14일");
    await assertVisible(".next-dates", "12월 16일");
    await frame.getByRole("button", { name: "오락실 둘러보기" }).click();
    await assertVisible("dialog", "다음 줄 고르기");
    await frame.getByRole("button", { name: "닫기" }).click();
  }
} finally {
  await browser.close();
}
console.log(`${count} shots · HTML ${bytes} bytes · minimum content slack ${minimumSlack}px (${tightestView}) · ${unexpectedRequests.size} external or sibling-file requests · ${errors.size} issues`);
if (errors.size || unexpectedRequests.size) {
  for (const issue of errors) console.error(issue);
  for (const url of unexpectedRequests) console.error(`Unexpected request: ${url}`);
  process.exitCode = 1;
}
