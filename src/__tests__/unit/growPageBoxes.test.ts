/**
 * 문제 영역 자동 넓히기 — 원장님 2026-12-04 «16번».
 * 왼쪽 단의 마지막 문제(16번) 영역이 «④ 11»에서 끝나 «⑤ 12»가 잘렸고 오른쪽 끝 글자도 살짝 잘렸다.
 * 이웃 문항을 삼킬 수 없는 쪽으로만 넓힌다: 단의 마지막 문제는 아래로(잉크가 이어지는 데까지 · 쪽 아래 여백 전),
 * 두 단 지면에서는 단 사이 홈 쪽으로(홈 · 옆 단 문제 전까지). 다른 영역과 겹치게 되면 넓히지 않는다.
 */
import { describe, expect, it } from "vitest";
import {
  growPageBoxes,
  inkProbeFromPhoto,
  GROW_MAX_Y,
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

  it("잘린 한두 줄이 아니라 길게 이어지는 잉크(연필 풀이)면 넓히지 않는다 — 원장님 2026-12-13 서술형 2", () => {
    // 단마다 서술형 하나 — 발문 아래 쪽 끝까지 연필 풀이
    const essay = box(58, 76, 498, 194);
    const solution = box(70, 200, 480, 900);
    const [grown] = growPageBoxes([essay], { ink: inkAt(solution) });
    expect(grown).toEqual(essay);
    // 잘린 한 줄(바로 아래 17칸)은 그대로 살린다
    const [rescued] = growPageBoxes([essay], {
      ink: inkAt(box(70, 196, 300, 213)),
    });
    expect(edges(rescued).bottom).toBeGreaterThanOrEqual(213);
    expect(edges(rescued).bottom).toBeLessThanOrEqual(194 + GROW_MAX_Y);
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

  // 원장님 2026-12-13 — 경명여고 미적분Ⅰ 폰 사진: 왼쪽 단 마지막 문제(3번) 칸이 쪽 아래 꼬리말
  // «2026학년도 (2)학기 … 경명여자고등학교»까지 내려갔다. 꼬리말 위의 쪽 폭 가로줄에서 끊고 ⑤ 줄까지 걷는다.
  describe("쪽 아래 꼬리말 가로줄", () => {
    const rule = box(20, 800, 980, 802); // 두 단을 가로지르는 꼬리말 위 줄
    const footerText = box(30, 812, 400, 826); // «2026학년도 (2)학기 …»
    const q3 = box(100, 400, 500, 560); // 모델 영역 — ⑤ 줄(545~555)에서 끝남
    const q3Choices = box(120, 545, 300, 555);
    const q6 = box(530, 400, 930, 700);

    it("모델 영역이 꼬리말까지 내려왔으면 가로줄에서 끊고 마지막 잉크(⑤ 줄)까지 걷는다", () => {
      const tall = box(100, 400, 500, 900);
      const [cut] = growPageBoxes([tall, q6], {
        ink: inkAt(q3Choices, rule, footerText),
      });
      expect(edges(cut).bottom).toBeGreaterThanOrEqual(555);
      expect(edges(cut).bottom).toBeLessThan(570);
    });

    it("단의 마지막 문제를 넓혀도 가로줄을 넘지 않는다(그림자 · 워터마크가 이어져도)", () => {
      // ⑤ 줄 아래로 이어진 잉크(워터마크 · 남은 그림자) — 줄 위 20칸은 비어 넓히기가 줄 · 꼬리말까지 건너뛰려 한다
      const shade = box(110, 560, 480, 780);
      const [grown] = growPageBoxes([q3, q6], {
        ink: inkAt(q3Choices, shade, rule, footerText),
      });
      expect(edges(grown).bottom).toBeLessThanOrEqual(800);
    });

    it("한 단 안의 가로줄(수직선 · 그래프 축)은 꼬리말이 아니다", () => {
      const axis = box(110, 800, 490, 802); // 왼쪽 단 폭만
      const tall = box(100, 400, 500, 900);
      const [kept] = growPageBoxes([tall, q6], {
        ink: inkAt(q3Choices, axis, box(120, 810, 300, 880)),
      });
      expect(edges(kept).bottom).toBe(900);
    });

    it("줄 아래에서 시작하는 문제가 있으면 문항 사이 구분선이다 — 끊지 않는다", () => {
      const tall = box(100, 400, 500, 900);
      const below = box(530, 820, 930, 930);
      const [kept] = growPageBoxes([tall, below], {
        ink: inkAt(q3Choices, rule, box(120, 810, 300, 880)),
      });
      expect(edges(kept).bottom).toBe(900);
    });

    it("쪽 위쪽의 가로줄(머리 줄)은 보지 않는다", () => {
      const header = box(20, 300, 980, 302);
      const tall = box(100, 250, 500, 560);
      const [kept] = growPageBoxes([tall], {
        ink: inkAt(header, q3Choices),
      });
      expect(edges(kept).bottom).toBe(560);
    });
  });

  describe("사진 그림자 — 잉크는 둘레 밝기에 견준다", () => {
    it("어두운 그림자 바탕(회색 90)은 잉크가 아니고, 그 위 글자(회색 20)는 잉크다", () => {
      const w = 200;
      const h = 200;
      const grey = new Uint8Array(w * h).fill(240);
      for (let y = 100; y < 200; y++)
        for (let x = 0; x < w; x++) grey[y * w + x] = 90; // 아래 절반 그림자
      for (let y = 150; y < 154; y++)
        for (let x = 40; x < 80; x++) grey[y * w + x] = 20; // 그림자 위 글자
      const ink = inkProbeFromPhoto(grey, w, h);
      expect(ink(0, 1000, 850, 900)).toBe(false); // 그림자만
      expect(ink(200, 400, 750, 770)).toBe(true); // 글자
      expect(ink(0, 1000, 100, 400)).toBe(false); // 흰 바탕
    });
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

  it("그림 자리를 bbox {left,top,width,height} 꼴로 내도 받는다 — 2026-12-13 4번 · 6번", () => {
    const parsed = NativeOcrItemSchema.parse({
      number: 4,
      contents: [{ type: "text", value: "대진표를 작성하는 경우의 수는?" }],
      confidence: "high",
      figures: [
        {
          bbox: { left: 290, top: 350, width: 440, height: 330 },
          label: "대진표",
        },
      ],
    });
    expect(parsed.figures).toEqual([
      { box: [350, 290, 680, 730], label: "대진표" },
    ]);
    expect(() =>
      NativeOcrItemSchema.parse({
        number: 4,
        contents: [],
        confidence: "high",
        figures: [{ bbox: { left: "a" } }],
      }),
    ).toThrow();
  });

  it("번호를 못 읽은 응답(number 0)도 버리지 않고 «번호 모름»으로 받는다 — 2026-12-13 14번", () => {
    const parsed = NativeOcrItemSchema.parse({
      number: 0,
      contents: [{ type: "text", value: "사각형 PAQB의 넓이의 최솟값은?" }],
      choices: [],
      confidence: "medium",
    });
    expect(parsed.number).toBeUndefined();
    expect(normalizeNativeOcr(parsed).ocr.number).toBeUndefined();
    expect(() =>
      NativeOcrItemSchema.parse({
        number: -1,
        contents: [],
        confidence: "low",
      }),
    ).toThrow();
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
