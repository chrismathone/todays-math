/** 교재 세부 편집 — 다른 에이전트 검토(2026-12-10)의 «jsdom 이 못 보는 것»을 실제 브라우저에서 잰다.
 *
 *   BASE=http://127.0.0.1:3197 OUT=<dir> node scripts/qa/measure-textbook-detail-edit-review.mjs
 *
 * 개발 화면 `/dev/textbook-create-flow`(화면 안 가짜 API — DB · 계정 안 씀)를 폭 1440 으로 연다.
 *  F1 알림이 보이는가 — 창이 열려 있으면 `dialog[open]` 안에 있고, 그 가운데 점의 `elementFromPoint` 가 알림이다.
 *     창이 없으면(아래로 내린 채 «PDF 만들기») 알림 줄이 화면 안으로 들어온다.
 *  F3 «이 구획 빼기» 창의 첫 초점이 [취소]다.
 *  F5 2단계 «칸마다 고르기» 색 칸의 계산 폭 · 높이(36 × 28) · 라디오는 18 × 18 그대로.
 *  F8 교재 설정 창의 몸통 왼쪽 여백(창 가장자리에서 폼까지).
 *  S6 넓은 창의 «닫기»가 머리 오른쪽 끝에 붙는다(책 전체 보기 · 2단계 등장인물 고르기).  S11 띠의 쪽 폭(두 쪽이 나란히 서는가).
 *  2차: N1 도구 창 안 알림 → 닫기에 화면이 튀지 않는가 · S5 구획 고르기 돋보기와 줄 맞춤 · 교재 설정 묻는 줄의 단추 사이.
 *  사진 채점 «답안 사진» 창은 실제 부품을 띄운 화면이 있을 때만(SCAN_PAGE — 개발 화면에 없다).
 * 재는 김에 같은 장면의 PNG 를 OUT 에 찍는다. 결과는 표준 출력의 JSON 한 덩어리다.
 */
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const base = process.env.BASE ?? "http://127.0.0.1:3197";
const out = path.resolve(
  process.env.OUT ?? ".qa-artifacts/textbook-detail-edit-review",
);
mkdirSync(out, { recursive: true });

const result = {};
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

// 개발 화면은 로그인 없이 연다 — 관문이 /textbook/ 정적 그림을 로그인 화면으로 돌리므로 public 의 파일을 그대로 내 준다
await page.route(
  /\/textbook\/(portraits|illustrations|editorial)\//,
  async (route) => {
    const file = path.join(
      process.cwd(),
      "public",
      decodeURIComponent(new URL(route.request().url()).pathname),
    );
    return existsSync(file) ? route.fulfill({ path: file }) : route.continue();
  },
);
await page.route(
  /\/api\/textbook\/editions\/[^/]+\/assets\/portrait\.([a-z0-9-]+)/,
  async (route) => {
    const id = new URL(route.request().url()).pathname.split("portrait.")[1];
    const file = path.join(
      process.cwd(),
      "public/textbook/portraits",
      `${id}.png`,
    );
    return existsSync(file) ? route.fulfill({ path: file }) : route.continue();
  },
);

const shot = async (name) => {
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  return `${name}.png`;
};
const shots = [];

/** 알림 줄이 보이는가 — 화면 안 · 가운데 점이 그 줄 · (창이면) 열린 창 안 */
const noticeSeen = (text) =>
  page.evaluate((wanted) => {
    const el = [...document.querySelectorAll('[role="status"]')].find((x) =>
      x.textContent?.includes(wanted),
    );
    if (!el) return { found: false };
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(
      r.left + r.width / 2,
      r.top + r.height / 2,
    );
    return {
      found: true,
      inOpenDialog: Boolean(el.closest("dialog[open]")),
      inViewport: r.top >= 0 && r.bottom <= window.innerHeight,
      hitIsNotice: Boolean(hit && (hit === el || el.contains(hit))),
      top: Math.round(r.top),
      tone: el.getAttribute("data-tone") ?? el.getAttribute("data-kind"),
    };
  }, text);

/** 열린 창 머리의 오른끝에서 «닫기» 오른끝까지(px) */
const closeGap = () =>
  page.evaluate(() => {
    const dialog = document.querySelector("dialog[open]");
    const head = dialog?.querySelector("header");
    const close = [...(head?.querySelectorAll("button") ?? [])].find(
      (x) => x.textContent?.trim() === "닫기",
    );
    if (!head || !close) return null;
    return Math.round(
      head.getBoundingClientRect().right - close.getBoundingClientRect().right,
    );
  });

await page.goto(`${base}/dev/textbook-create-flow`, {
  waitUntil: "networkidle",
});
await page.evaluate(() => document.fonts.ready);
await page.getByRole("table", { name: "만든 교재" }).waitFor();

// 1 · 2단계 — F5 색 칸 · 라디오
await page.getByRole("button", { name: "교재 만들기" }).click();
const next = page.getByRole("button", { name: "다음 — 구성 확인" });
await next.waitFor();
await page.waitForFunction(() => {
  const el = [...document.querySelectorAll("button")].find(
    (x) => x.textContent === "다음 — 구성 확인",
  );
  return el && !el.disabled;
});
const radioSizes = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('input[type="radio"]')]
      .map((x) => x.getBoundingClientRect())
      .filter((r) => r.width > 0)
      .map((r) => `${Math.round(r.width)}x${Math.round(r.height)}`),
  );
await page.getByRole("button", { name: "시작 범위 고르기" }).click();
const range = page.getByRole("dialog", { name: "시작 범위 고르기" });
await range.waitFor();
result.rangePickerRadios = [...new Set(await radioSizes())];
await range
  .getByRole("button", { name: /^(닫기|취소)$/ })
  .first()
  .click();
await range.waitFor({ state: "detached" });
await next.click();
await page.getByRole("button", { name: "초안 담기" }).waitFor();
await page.waitForTimeout(1200);
await page.getByRole("button", { name: "칸마다 고르기" }).click();
await page.locator('input[type="color"]').first().waitFor();
result.colorSlots = await page.evaluate(() =>
  [...document.querySelectorAll('input[type="color"]')].map((x) => {
    const s = getComputedStyle(x);
    return `${s.width}x${s.height}`;
  }),
);
await page.locator('input[type="color"]').first().scrollIntoViewIfNeeded();
shots.push(await shot("12-step2-slot-colors"));
// S6 넓은 창 — 2단계 «등장인물 고르기»(단추 하나뿐인 넓은 창)
await page.getByRole("button", { name: "등장인물 바꾸기" }).click();
const cast = page.getByRole("dialog", { name: "등장인물 고르기" });
await cast.waitFor();
result.castClose = await closeGap();
shots.push(await shot("15-cast-picker"));
await cast.getByRole("button", { name: "닫기" }).click();
await cast.waitFor({ state: "detached" });

// 담은 직후 세부 편집 — S1 아래 바 · S7 구획 이름 · S11 띠의 쪽 폭
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.getByRole("button", { name: "초안 담기" }).click();
await page
  .getByRole("group", { name: "고치는 구획" })
  .waitFor({ timeout: 20000 });
await page.waitForTimeout(3000);
await page.evaluate(() => window.scrollTo(0, 0));
result.current = (
  await page.getByRole("group", { name: "고치는 구획" }).innerText()
).replace(/\s+/g, " ");
result.stripPages = await page.evaluate(() =>
  [
    ...document.querySelectorAll(
      '[aria-label="이 구획 지면"] figure:has(> figcaption)',
    ),
  ].map((f) => Math.round(f.getBoundingClientRect().width)),
);
shots.push(await shot("2-detail-after-draft"));

// F3 빼기 확인 창의 첫 초점
await page.getByRole("button", { name: "이 구획 빼기" }).click();
const remove = page.getByRole("dialog", { name: "이 구획 빼기" });
await remove.waitFor();
await page.waitForTimeout(300);
result.removeFocus = await page.evaluate(
  () => document.activeElement?.textContent,
);
shots.push(await shot("5-remove-confirm"));
await remove.getByRole("button", { name: "취소" }).click();

// F8 교재 설정 창 — 몸통 여백 · F1 검증 알림은 창 안
await page.getByRole("button", { name: /^더 보기/ }).click();
await page
  .getByRole("group", { name: "더 보기" })
  .getByRole("button", { name: /^교재 설정/ })
  .click();
const config = page.getByRole("dialog", { name: "교재 설정" });
await config.waitFor();
result.configPadding = await page.evaluate(() => {
  const dialog = document.querySelector("dialog[open]");
  const form = dialog?.querySelector("form");
  if (!dialog || !form) return null;
  const d = dialog.getBoundingClientRect();
  const f = form.getBoundingClientRect();
  return {
    left: Math.round(f.left - d.left),
    right: Math.round(d.right - f.right),
  };
});
shots.push(await shot("13-config-dialog"));
await config.getByRole("textbox", { name: "권 코드" }).fill("");
await config.getByRole("button", { name: "저장", exact: true }).click();
await page.waitForTimeout(300);
result.configNotice = await noticeSeen("제목과 권 코드가 필요합니다.");
shots.push(await shot("13b-config-invalid"));
await config.getByRole("button", { name: "취소" }).click();
const ask = config.getByRole("group", { name: "저장하지 않은 설정" });
await ask.waitFor();
result.askButtonGap = await ask.evaluate((row) => {
  const [a, b] = [...row.querySelectorAll("button")].map((x) =>
    x.getBoundingClientRect(),
  );
  return a && b ? Math.round(b.left - a.right) : null;
});
shots.push(await shot("13c-config-ask"));
await ask.getByRole("button", { name: "버리고 닫기" }).click();
await config.waitFor({ state: "detached" });

// F1 도구 창(개념 원고) — 접힌 «고급» 칸을 가리키면 펴고, 알림은 창 안
await page.getByRole("button", { name: "개념 원고 열기" }).click();
const concept = page.getByRole("dialog", { name: "개념 원고" });
await concept.waitFor();
await concept.getByRole("button", { name: "고급" }).click();
await concept.getByRole("textbox", { name: "개념 키" }).fill("");
await concept.getByRole("button", { name: "고급" }).click();
await concept.getByRole("textbox", { name: "개념 제목" }).fill("유리수");
await concept.getByRole("button", { name: "개념 원고 만들기" }).click();
await page.waitForTimeout(300);
result.conceptNotice = await noticeSeen("개념 키와 제목이 필요합니다.");
result.conceptKeyShown = await concept
  .getByRole("textbox", { name: "개념 키" })
  .isVisible();
shots.push(await shot("14-concept-notice"));
await concept.getByRole("button", { name: "닫기" }).click();

// F6 문항 가져오기 — 출처 · 대상 전에는 넓은 단추가 잠겨 있다
await page.getByRole("button", { name: "문항 열기" }).click();
const items = page.getByRole("dialog", { name: "문항 가져오기" });
await items.waitFor();
result.itemsSubmitDisabled = await items
  .getByRole("button", { name: "문항 가져오기", exact: true })
  .last()
  .isDisabled();
shots.push(await shot("11-items-capture"));
await items.getByRole("button", { name: "닫기" }).click();

// S6 넓은 창 — «닫기»가 머리 오른쪽 끝
await page.getByRole("button", { name: "책 전체 보기" }).click();
const book = page.getByRole("dialog", { name: "책 전체 보기" });
await book.waitFor();
result.wideClose = await closeGap();
await book.getByRole("button", { name: "닫기" }).first().click();

// F1 창이 없을 때 — 아래로 내린 채 «PDF 만들기» → 위의 막힘 알림이 화면 안으로
await page.getByRole("button", { name: "구획 고르기" }).click();
const picker = page.getByRole("dialog", { name: "구획 고르기" });
await picker.waitFor();
result.sectionPickerRadios = [...new Set(await radioSizes())];
result.pickerAlign = await picker.evaluate((dialog) => {
  const search = dialog.querySelector('input[type="search"]');
  const icon = search?.parentElement?.querySelector("svg");
  const radio = dialog.querySelector('input[type="radio"]');
  const chapter = dialog.querySelector('[role="radiogroup"] p');
  const left = (el) =>
    el ? Math.round(el.getBoundingClientRect().left) : null;
  const range = chapter ? document.createRange() : null;
  range?.selectNodeContents(chapter);
  return {
    search: left(search),
    icon: left(icon),
    radio: left(radio),
    chapterText: range ? Math.round(range.getBoundingClientRect().left) : null,
  };
});
shots.push(await shot("3-section-picker"));
await picker
  .getByRole("radio", { name: "유리수와 소수 · 개념 대화" })
  .evaluate((x) => x.click());
await page.getByRole("textbox", { name: "대사" }).first().waitFor();
await page.waitForTimeout(1500);
const line = page.getByRole("textbox", { name: "대사" }).nth(1);
await line.fill(`${await line.inputValue()} 분모를 소인수분해해 봐요.`);
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(400);
result.scrollBeforePdf = await page.evaluate(() => Math.round(window.scrollY));
await page.getByRole("button", { name: "PDF 만들기" }).click();
await page.waitForTimeout(1200);
result.pdfNotice = await noticeSeen(
  "수정한 원고를 저장한 뒤 PDF를 만들어 주세요.",
);
result.scrollAfterPdf = await page.evaluate(() => Math.round(window.scrollY));
shots.push(await shot("9-pdf-blocked-scrolled"));

// N1(2차) — 원고 열 맨 아래 도구 줄에서 창을 열고, 창 안에서 알림이 난 뒤 닫아도 화면이 튀지 않는다
const conceptOpen = page.getByRole("button", { name: "개념 원고 열기" });
await conceptOpen.evaluate((x) => x.scrollIntoView({ block: "center" }));
await page.waitForTimeout(400);
const n1Before = await page.evaluate(() => Math.round(window.scrollY));
const n1ButtonBefore = Math.round((await conceptOpen.boundingBox()).y);
await conceptOpen.click();
const conceptAgain = page.getByRole("dialog", { name: "개념 원고" });
await conceptAgain.waitFor();
await conceptAgain.getByRole("textbox", { name: "개념 제목" }).fill("");
await conceptAgain.getByRole("button", { name: "개념 원고 만들기" }).click();
await page.waitForTimeout(300);
const n1InDialog = await noticeSeen("개념 키와 제목이 필요합니다.");
await conceptAgain.getByRole("button", { name: "닫기" }).click();
await conceptAgain.waitFor({ state: "detached" });
await page.waitForTimeout(1200);
result.n1 = {
  inDialog: n1InDialog.inOpenDialog,
  scrollBefore: n1Before,
  scrollAfter: await page.evaluate(() => Math.round(window.scrollY)),
  buttonTopBefore: n1ButtonBefore,
  buttonTopAfter: Math.round((await conceptOpen.boundingBox()).y),
  headNoticeAfter: (await noticeSeen("개념 키와 제목이 필요합니다.")).found,
};
shots.push(await shot("17-n1-after-close"));

// 사진 채점 «답안 사진» 창(실제 `ScanPhoto`) — 부품을 띄운 화면 주소가 있을 때만
if (process.env.SCAN_PAGE) {
  await page.goto(`${base}${process.env.SCAN_PAGE}`, {
    waitUntil: "networkidle",
  });
  await page.getByRole("button", { name: "크게 보기" }).click();
  await page.getByRole("dialog", { name: /답안 사진/ }).waitFor();
  result.scanPhotoClose = await closeGap();
  shots.push(await shot("16-scan-photo-dialog"));
}

result.shots = shots;
result.pageErrors = errors.slice(0, 3);
console.log(JSON.stringify(result, null, 2));
await browser.close();
