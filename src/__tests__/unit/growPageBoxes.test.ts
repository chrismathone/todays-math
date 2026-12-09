/**
 * 문제 영역 자동 넓히기 — 원장님 2026-12-04 «16번».
 * 왼쪽 단의 마지막 문제(16번) 영역이 «④ 11»에서 끝나 «⑤ 12»가 잘렸고 오른쪽 끝 글자도 살짝 잘렸다.
 * 이웃 문항을 삼킬 수 없는 쪽으로만 넓힌다: 단의 마지막 문제는 아래로(잉크가 이어지는 데까지 · 쪽 아래 여백 전),
 * 두 단 지면에서는 단 사이 홈 쪽으로(홈 · 옆 단 문제 전까지). 다른 영역과 겹치게 되면 넓히지 않는다.
 */
import { describe, expect, it } from "vitest";
import {
  growPageBoxes,
  PAGE_CONTENT_BOTTOM,
  type InkProbe,
  type PageBox,
} from "@/lib/mathgen/growPageBoxes";
import { normalizeNativeOcr, NativeOcrItemSchema } from "@/lib/mathgen/ocr";

const box = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  width: right - left,
  height: bottom - top,
});
const edges = (b: PageBox) => ({
  left: b.left,
  top: b.top,
  right: b.left + b.width,
  bottom: b.top + b.height,
});
const inkAt =
  (...rects: PageBox[]): InkProbe =>
  (x0, x1, y0, y1) =>
    rects.some(
      (r) =>
        r.left < x1 &&
        r.left + r.width > x0 &&
        r.top < y1 &&
        r.top + r.height > y0,
    );

// 16번 지면: 왼쪽 단 15·16번, 오른쪽 단 17·18번.
const p15 = box(100, 100, 500, 600);
const p16 = box(105, 620, 505, 785);
const p17 = box(530, 100, 930, 450);
const p18 = box(530, 470, 930, 800);
const choice5 = box(120, 795, 300, 812); // «⑤ 12» — 영역 아래로 잘린 보기
const pageNumber = box(480, 960, 520, 972); // 쪽 번호

describe("growPageBoxes", () => {
  it("grows the last box of a column down to where its ink ends, above the page footer", () => {
    const [, grown16] = growPageBoxes([p15, p16, p17, p18], {
      ink: inkAt(choice5, pageNumber),
    });
    const e = edges(grown16);
    expect(e.bottom).toBeGreaterThanOrEqual(812);
    expect(e.bottom).toBeLessThan(830);
    expect(e.top).toBe(620);
  });

  it("never grows past the page's lower margin even when ink runs on", () => {
    const [, grown16] = growPageBoxes([p15, p16, p17, p18], {
      ink: inkAt(box(120, 785, 300, 1000)),
    });
    expect(edges(grown16).bottom).toBeLessThanOrEqual(PAGE_CONTENT_BOTTOM);
  });

  it("does not grow a box that has another problem below it in the same column", () => {
    const between = box(120, 602, 300, 615); // 15번과 16번 사이 잉크
    const [grown15] = growPageBoxes([p15, p16, p17, p18], {
      ink: inkAt(between, choice5),
    });
    expect(grown15).toEqual(p15);
  });

  it("does not grow when there is no ink right below the box", () => {
    const [, , , grown18] = growPageBoxes([p15, p16, p17, p18], {
      ink: inkAt(pageNumber),
    });
    expect(grown18).toEqual(p18);
  });

  it("leaves boxes untouched without pixel evidence", () => {
    expect(growPageBoxes([p15, p16, p17, p18], { ink: null })).toEqual([
      p15,
      p16,
      p17,
      p18,
    ]);
  });

  it("treats user-adjusted crops as fixed: never changes them and never grows into them", () => {
    const manual = box(100, 800, 505, 900); // 원장님이 직접 잡은 영역(16번 아래)
    const result = growPageBoxes([p15, p16, p17, p18], {
      ink: inkAt(choice5),
      fixed: [manual],
    });
    expect(result).toHaveLength(4);
    expect(result[1]).toEqual(p16);
  });

  it("never makes a box overlap a neighbour it did not overlap before", () => {
    // 아래로 이어지는 잉크가 오른쪽 단까지 걸친 넓은 문제(가로 전체) 위에서 멈춘다.
    const wide = box(100, 830, 930, 930);
    const result = growPageBoxes([p15, p16, p17, wide], {
      ink: inkAt(box(120, 785, 300, 900)),
    });
    expect(result[1]).toEqual(p16);
    expect(result[3]).toEqual(wide);
  });

  it("grows the gutter-side edge over clipped text, stopping before the gutter", () => {
    const clipped = box(500, 650, 512, 665); // «f(x)에» 의 잘린 끝
    const [, grown16] = growPageBoxes([p15, p16, p17, p18], {
      ink: inkAt(clipped),
    });
    const e = edges(grown16);
    expect(e.right).toBeGreaterThanOrEqual(512);
    expect(e.right).toBeLessThan(517.5); // 홈의 가운데 (505 + 530) / 2
    expect(e.left).toBe(105);
  });

  it("stops sideways growth at the gutter even when ink runs into the next column", () => {
    const [, grown16] = growPageBoxes([p15, p16, p17, p18], {
      ink: inkAt(box(500, 650, 700, 665)),
    });
    expect(edges(grown16).right).toBeLessThan(517.5);
    expect(edges(grown16).right).toBeLessThan(530);
  });

  it("grows a right-column box's left edge toward the gutter, not past it", () => {
    const [, , grown17] = growPageBoxes([p15, p16, p17, p18], {
      ink: inkAt(box(522, 200, 531, 210)),
    });
    const e = edges(grown17);
    expect(e.left).toBeLessThanOrEqual(522);
    expect(e.left).toBeGreaterThan(517.5);
  });

  it("does not grow sideways on a single-column page", () => {
    const single = [box(100, 100, 600, 300), box(100, 320, 600, 500)];
    const result = growPageBoxes(single, {
      ink: inkAt(box(600, 150, 700, 160)),
    });
    expect(result).toEqual(single);
  });
});

describe("truncated last choice warning", () => {
  const item = (count: number) =>
    NativeOcrItemSchema.parse({
      number: 16,
      contents: [{ type: "text", value: "넓이를 구하시오." }],
      choices: Array.from({ length: count }, (_, i) => ({
        number: i + 1,
        contents: [{ type: "equation", value: String(9 + i) }],
      })),
      confidence: "high",
    });

  it("says the last choice may be cut when ①–④ are read in order", () => {
    const { ocr, warnings } = normalizeNativeOcr(item(4));
    expect(ocr.choicesMissing).toBe(true);
    expect(warnings).toContain(
      "마지막 보기가 잘렸을 수 있습니다 — 영역을 넓혀 다시 인식해 주세요.",
    );
    expect(warnings.some((w) => w.startsWith("인식된 객관식 보기는"))).toBe(
      false,
    );
  });

  it("keeps the general count warning when the numbers are not a cut-off run", () => {
    const parsed = item(4);
    parsed.choices[1].number = 3;
    const { warnings } = normalizeNativeOcr(parsed);
    expect(warnings.some((w) => w.startsWith("인식된 객관식 보기는"))).toBe(
      true,
    );
    expect(warnings.some((w) => w.startsWith("마지막 보기가"))).toBe(false);
  });

  it("adds nothing for a complete set of five", () => {
    const { warnings } = normalizeNativeOcr(item(5));
    expect(warnings.some((w) => w.includes("보기"))).toBe(false);
  });
});
