import { expect, test } from "@playwright/test";
import { v2ReportOverflow } from "../../src/lib/examReport/v2/overflowDom";

/**
 * 성적표 v2 1쪽 «소단원별 맞힌 수»(오른쪽 긴 열 · 원장님 2026-12-09) — 최악 조합(한마디 4줄 꽉 참 · 반 평균 · 띠)에서
 * 1쪽도 뒷장도 넘치지 않는다. 19개를 넘으면 차례대로 묶고(«첫 ~ 끝») 소단원 하나하나는 뒷장 «소단원별 결과» 표.
 * 판정 기준(`v2UnitBarsPlan` 의 19줄 · 이름 칸 24.4em)이 이 실측에서 나왔다.
 */
const CASES = [
  { scenario: "소단원 13개 · 이름 41자", bars: 13, grouped: false },
  { scenario: "소단원 19개 · 이름 41자", bars: 19, grouped: false },
  { scenario: "소단원 32개 · 이름 41자 — 묶음", grouped: true },
  { scenario: "소단원 32개 · 이름 22자 — 묶음", grouped: true },
  { scenario: "소단원 32개 · 차례 모름(문항 번호 순) — 묶음", grouped: true },
] as const;

for (const c of CASES)
  test(`넘침 0 — ${c.scenario}`, async ({ page }) => {
    await page.goto("/dev/exam-report-v2");
    await page.getByLabel(c.scenario).check();
    await page.getByLabel("4줄 꽉 참").check();
    await page.getByLabel("반 평균 칸").check();
    await page.evaluate(() => document.fonts.ready);
    const strip = page.locator('[data-v2-page="요약"]').first();
    await expect(strip).toBeVisible();
    expect(await page.evaluate(v2ReportOverflow)).toBe(0);
    const first = page.locator('[data-v2-page="요약"] .v2-units').first();
    const names = first.locator(".v2-r > span:first-child");
    if (c.grouped) {
      await expect(first.locator(".v2-sh")).toContainText("단원별 맞힌 수");
      expect(await names.count()).toBeLessThanOrEqual(19);
      // 묶음 이름은 두 줄 고정 — «첫 소단원» 한 줄 + «~ 끝 소단원» 한 줄, 줄마다 꺾이지 않는다.
      const shapes = await names.evaluateAll((els) =>
        els.map((el) =>
          [...el.querySelectorAll(".v2-rl")].map((line) => ({
            text: line.textContent ?? "",
            lines: Math.round(
              line.getBoundingClientRect().height /
                parseFloat(getComputedStyle(line).lineHeight),
            ),
          })),
        ),
      );
      for (const shape of shapes) {
        expect(shape.length === 1 || shape.length === 2).toBe(true);
        for (const line of shape) expect(line.lines, line.text).toBe(1);
        if (shape.length === 2)
          expect(shape[1].text.startsWith("~ ")).toBe(true);
      }
      await expect(
        page.locator('[data-v2-page="소단원별 결과"]').first(),
      ).toBeAttached();
      expect(
        await page
          .locator('[data-v2-page="소단원별 결과"]')
          .first()
          .locator("[data-v2-unit-row]")
          .count(),
      ).toBeGreaterThan(0);
    } else {
      expect(await names.count()).toBe(c.bars);
      await expect(page.locator('[data-v2-page="소단원별 결과"]')).toHaveCount(
        0,
      );
      // 이름은 한 줄.
      const lines = await names.evaluateAll((els) =>
        els.map((el) =>
          Math.round(
            el.getBoundingClientRect().height /
              parseFloat(getComputedStyle(el).lineHeight),
          ),
        ),
      );
      expect(Math.max(...lines)).toBe(1);
    }
    // 반 평균 눈금은 제 막대의 줄 안에 선다 — 이웃 막대의 줄로 삐져나오지 않는다.
    const outside = await first.evaluate(
      (el) =>
        [...el.querySelectorAll(".v2-r")].filter((row) => {
          const tick = row.querySelector(".v2-avg");
          if (!tick) return false;
          const r = row.getBoundingClientRect();
          const t = tick.getBoundingClientRect();
          return t.top < r.top - 0.5 || t.bottom > r.bottom + 0.5;
        }).length,
    );
    expect(outside).toBe(0);
  });
