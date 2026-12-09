import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { V2_NOTE_MAX_LINES, v2NoteFits } from "../../src/lib/examReport/v2Note";
import { V2_FULL_NOTE } from "../../src/lib/examReport/v2/fixtures";

/** 판정이 허용하는 가장 긴 «한 글자만» 글 — 띄어쓰기 없이(낱말 하나가 글자로 끊김) · 띄어쓰기를 끼워서. */
function widest(ch: string, spaced: boolean) {
  const make = (n: number) =>
    spaced ? Array.from({ length: n }, () => ch).join(" ") : ch.repeat(n);
  let n = 1;
  while (v2NoteFits(make(n + 1))) n++;
  expect(v2NoteFits(make(n + 1))).toBe(false);
  return make(n);
}

/** 1쪽 한마디 칸에 실제로 그려진 줄 수 · 줄마다 칸 안쪽 폭을 얼마나 썼는지 · 칸 넘침. */
async function measure(page: Page, text: string) {
  await page.getByLabel("한마디 입력").fill(text);
  const note = page.locator('[data-exam-report-page="V2"] .v2-note').first();
  await expect(note).toHaveText(text.replace(/\s+$/, ""), {
    useInnerText: false,
  });
  return note.evaluate((el) => {
    const cs = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const scale = box.width / el.offsetWidth || 1;
    const left =
      box.left +
      (parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)) * scale;
    const inner =
      (el.clientWidth -
        parseFloat(cs.paddingLeft) -
        parseFloat(cs.paddingRight)) *
      scale;
    const range = document.createRange();
    range.selectNodeContents(el);
    const lines = new Map<number, number>();
    for (const r of range.getClientRects()) {
      if (!r.width) continue;
      const top = Math.round((r.top - box.top) / scale);
      lines.set(top, Math.max(lines.get(top) ?? 0, r.right - left));
    }
    const fills = [...lines.keys()]
      .sort((a, b) => a - b)
      .map((k) => +(lines.get(k)! / inner).toFixed(3));
    return {
      lines: fills.length,
      fills,
      overflow: el.scrollHeight > el.clientHeight + 1,
    };
  });
}

test("한마디 판정과 실제 조판 — 보통 문장은 칸 폭 90% 안팎까지, 허용된 가장 넓은 글도 4줄 안", async ({
  page,
}) => {
  await page.goto("/dev/exam-report-v2");
  await page.evaluate(() => document.fonts.ready);
  const rows: Record<string, unknown>[] = [];

  const full = await measure(page, V2_FULL_NOTE);
  rows.push({ case: "보통 문장 4줄", chars: V2_FULL_NOTE.length, ...full });
  expect(full.lines).toBe(V2_NOTE_MAX_LINES);
  expect(full.overflow).toBe(false);
  // 마지막 줄 말고는 칸 폭의 85% 넘게 쓴다(여유 4% + 낱말째 넘김).
  for (const fill of full.fills.slice(0, -1))
    expect(fill).toBeGreaterThan(0.85);
  expect(Math.max(...full.fills)).toBeGreaterThan(0.88);

  for (const ch of ["가", "7", "％", "—", "W", "漢", "m"])
    for (const spaced of [false, true]) {
      const text = widest(ch, spaced);
      const got = await measure(page, text);
      rows.push({
        case: `${ch}만${spaced ? " · 띄어쓰기" : ""}`,
        chars: text.length,
        ...got,
      });
      expect(got.lines, `${ch} ${spaced}`).toBeLessThanOrEqual(
        V2_NOTE_MAX_LINES,
      );
      expect(got.overflow, `${ch} ${spaced}`).toBe(false);
    }

  const out = path.join(process.cwd(), "test-results", "exam-report-v2-note");
  mkdirSync(out, { recursive: true });
  writeFileSync(path.join(out, "fill.json"), JSON.stringify(rows, null, 1));
  console.log(
    rows
      .map(
        (r) =>
          `${r.case}\t${r.chars}자\t${r.lines}줄\t${(r.fills as number[]).join(" ")}`,
      )
      .join("\n"),
  );
});
