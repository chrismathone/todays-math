/** 로컬 개발 서버의 합성 화면과 본문 경계만 검사한다. BASE=http://127.0.0.1:3217 node scripts/qa/concept-admin-guards.mjs */
import assert from "node:assert/strict";
import { request } from "node:http";
import { chromium, expect } from "@playwright/test";

const base = new URL(process.env.BASE ?? "http://127.0.0.1:3217");
assert(
  base.protocol === "http:" &&
    base.hostname === "127.0.0.1" &&
    base.port &&
    base.href === base.origin + "/",
);
const errors = [];
const check = async (name, test) => {
  try {
    await test();
    console.log(name + " 통과");
  } catch (error) {
    errors.push(name);
    console.error(
      name + " 실패",
      error.message.split("\n").slice(0, 4).join(" "),
    );
  }
};
// 서명·제작 정보가 없는 빈 객체를 보낸다. 수신이 크기 또는 서명에서 끝나야 한다.
function probe(size, chunked) {
  return new Promise((resolve, reject) => {
    const req = request(
      new URL("/api/concept/production", base),
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(chunked
            ? { "transfer-encoding": "chunked" }
            : { "content-length": size }),
        },
      },
      (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (piece) => (data += piece));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, error: JSON.parse(data).error });
          } catch {
            reject(new Error("확인할 수 없는 응답"));
          }
        });
      },
    );
    req.setTimeout(60000, () => req.destroy(new Error("응답 시간 초과")));
    req.on("error", reject);
    const bytes = Buffer.alloc(size - 2, 32);
    req.write("{}");
    for (let i = 0; i < bytes.length; i += 16384)
      req.write(bytes.subarray(i, i + 16384));
    req.end();
  });
}
const limit = 1024 * 1024;
for (const chunked of [false, true]) {
  for (const size of [limit - 1, limit, limit + 1]) {
    const label = (chunked ? "분할 전송" : "길이 헤더") + " " + size + "바이트";
    await check(label, async () => {
      const { status, error } = await probe(size, chunked);
      const oversized = size > limit;
      assert.equal(status, oversized ? 413 : 403);
      assert.equal(error.code, oversized ? "PAYLOAD_TOO_LARGE" : "FORBIDDEN");
      assert.match(
        error.message,
        oversized ? (chunked ? /본문.*1MiB/ : /요청 크기.*1MiB/) : /서명/,
      );
    });
  }
}

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-background-networking", "--disable-sync"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    locale: "ko-KR",
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== base.origin) {
      errors.push("외부 요청 차단");
      return route.abort();
    }
    if (url.pathname === "/api/dev/unified/ai")
      return route.fulfill({
        json: {
          enabled: false,
          mode: "subscription-cli",
          defaultProvider: "codex",
          providers: [],
        },
      });
    if (url.pathname.startsWith("/api/"))
      return route.fulfill({
        status: 404,
        json: { error: { message: "개발 예시" } },
      });
    return route.continue();
  });
  async function zoom(path, openerName, pageName, tabName) {
    const p = await context.newPage();
    p.on("pageerror", () => errors.push("페이지 오류"));
    p.setDefaultTimeout(15000);
    try {
      await p.goto(base.origin + path, {
        waitUntil: "domcontentloaded",
        timeout: 90000,
      });
      if (tabName) await p.getByRole("tab", { name: tabName }).click();
      const opener = p.getByRole("button", { name: openerName }).first();
      await opener.click();
      const dialogs = p.locator("dialog[open]");
      await expect(dialogs).toHaveCount(1);
      const button = dialogs.getByRole("button", { name: pageName }).first();
      await button.click();
      await expect(dialogs).toHaveCount(2);
      await expect(
        p.getByRole("dialog", { name: "지면 확대 보기" }),
      ).toBeVisible();
      await p.keyboard.press("Escape");
      await expect(dialogs, "첫 Esc는 확대만 닫아야 합니다.").toHaveCount(1);
      await expect(button).toBeFocused();
      await p.keyboard.press("Escape");
      await expect(dialogs).toHaveCount(0);
      await expect(opener).toBeFocused();
    } finally {
      await p.close();
    }
  }
  await check("오늘의 개념 교재 확대", () =>
    zoom(
      "/dev/concept-hifi?h3=1#concept",
      /최근 발행본/,
      /28쪽 수록 문항 확대/,
    ),
  );
  await check("반 성적표 인쇄 검토 확대", () =>
    zoom(
      "/dev/exam-report-screen-hifi",
      "반 성적표 인쇄",
      "인쇄 검토 1쪽 확대",
    ),
  );
  await check("영어듣기 반 전체 A4 확대", () =>
    zoom(
      "/dev/listening-practice-teacher?today=2026-12-01",
      "반 전체 A4",
      /크게 보기$/,
      "검사표",
    ),
  );
} finally {
  await browser.close();
}
if (errors.length) throw new Error("확인 필요 · " + errors.join(", "));
