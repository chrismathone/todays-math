// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» ② — 쪽 잘라내기 모델 답 → 계약의 영역(`segment.ts` — 시험대 `bench.mts` 의 번호표 갈래).
 * 합성 두 단 쪽(800×1100 · 단마다 글줄 20 · 줄 간격 36 · 글줄 높이 18)에 번호표 여백 90 을 덧붙였다고 보고 잰다.
 */
import { describe, expect, it } from "vitest";

import {
  englishExtractPageResponseSchema,
  type EnglishExtractRegion,
} from "@/contracts/englishExtract.contract";
import { pageLayout } from "@/lib/english/extract/lines";
import { EnglishExtractUnreadableError } from "@/lib/english/extract/modelJson";
import { segmentEnglishPage } from "@/lib/english/extract/segment";

import {
  TWO_COLUMN as T,
  blankPage,
  range,
  textLine,
  twoColumnPage,
} from "../helpers/englishExtractPage";

const PAD = 90;
const PW = T.W + PAD * 2;
const pageOf = (grey = twoColumnPage()) => ({
  ...pageLayout(grey.grey, grey.W, grey.H),
  pad: PAD,
});
/** 쪽 픽셀 상자 → 번호표 그림(여백 덧붙임) 위의 0~1000 좌표 — 모델이 보는 그림 */
const padded = (x0: number, y0: number, x1: number, y1: number) => ({
  left: ((x0 + PAD) * 1000) / PW,
  top: (y0 * 1000) / T.H,
  width: ((x1 - x0) * 1000) / PW,
  height: ((y1 - y0) * 1000) / T.H,
});
/** k 째 글줄(1부터)의 위 · 아래 */
const rowTop = (k: number) => T.top + (k - 1) * T.pitch;
const rowBottom = (k: number) => rowTop(k) + T.height;
/** 쪽 픽셀 → 계약 좌표(원래 쪽 0~1000) */
const boxOf = (x0: number, y0: number, x1: number, y1: number) => ({
  left: (x0 * 1000) / T.W,
  top: (y0 * 1000) / T.H,
  width: ((x1 - x0) * 1000) / T.W,
  height: ((y1 - y0) * 1000) / T.H,
});
const expectBox = (
  actual: EnglishExtractRegion["box"],
  expected: EnglishExtractRegion["box"],
) => {
  for (const key of ["left", "top", "width", "height"] as const)
    expect(actual[key]).toBeCloseTo(expected[key], 6);
};
const question = (label: string, lines: unknown, bbox: object, more = {}) => ({
  label,
  number: Number(label) || 0,
  continues: false,
  lines,
  content: "",
  answer: "",
  bbox,
  ...more,
});
const leftBox = padded(T.left[0], 95, T.left[1], 380);
const run = (raw: unknown, page = pageOf()) => {
  const out = segmentEnglishPage(raw, page);
  expect(englishExtractPageResponseSchema.safeParse(out).success).toBe(true);
  return out;
};

describe("번호표 → 상자", () => {
  it("글줄 범위를 글줄 사이 틈의 반(12px 상한)과 단 ±7px 상자로 바꾼다", () => {
    const page = pageOf();
    const [left, right] = page.columns;
    const out = run(
      {
        detectionOnly: true,
        warnings: [],
        detectedGrade: null,
        groups: [],
        problems: [
          question("1", ["L1", "L8"], leftBox),
          question("2", [" L9 ", "L20"], padded(60, 380, 380, 820)),
          question("3", ["R1", "R20"], padded(420, 95, 740, 820)),
        ],
      },
      page,
    );
    expect(out.columns).toBe(2);
    expect(out.warnings).toEqual([]);
    expect(out.regions.map((r) => [r.label, r.lines, r.attachedLines])).toEqual(
      [
        ["1", ["L1", "L8"], 0],
        ["2", ["L9", "L20"], 0],
        ["3", ["R1", "R20"], 0],
      ],
    );
    // 1번: 위는 첫 글줄 위 12(틈 40 의 반 20 → 상한 12) · 아래는 다음 글줄과의 틈 18 의 반 9
    expectBox(
      out.regions[0].box,
      boxOf(left.x0 - 7, rowTop(1) - 12, left.x1 + 7, rowBottom(8) + 9),
    );
    expectBox(
      out.regions[1].box,
      boxOf(left.x0 - 7, rowTop(9) - 9, left.x1 + 7, rowBottom(20) + 12),
    );
    expectBox(
      out.regions[2].box,
      boxOf(right.x0 - 7, rowTop(1) - 12, right.x1 + 7, rowBottom(20) + 12),
    );
  });
});

describe("안전장치 — 떨군 글줄을 붙인다", () => {
  it("영역 바로 뒤의 주인 없는 글줄이 보통 간격으로 이어지면 붙이고 attachedLines 에 적는다", () => {
    const page = pageOf();
    const out = run(
      {
        problems: [
          // 모델이 각주에서 끊어 보기 L7 · L8 을 떨궜다
          question("1", ["L1", "L6"], leftBox),
          question("2", ["L9", "L20"], padded(60, 380, 380, 820)),
        ],
      },
      page,
    );
    const [one, two] = out.regions;
    expect(one).toMatchObject({ lines: ["L1", "L6"], attachedLines: 2 });
    expect(two.attachedLines).toBe(0);
    const [left] = page.columns;
    expectBox(
      one.box,
      boxOf(left.x0 - 7, rowTop(1) - 12, left.x1 + 7, rowBottom(8) + 9),
    );
  });

  it("넓은 틈(1.8줄 이상) · 얇은 줄(14px 미만) · 쪽 93% 아래 줄은 붙이지 않는다", () => {
    const grey = twoColumnPage({ left: [], right: range(27) });
    // 왼쪽 단: 1~6째 글줄 · 넓은 틈 · 9~12째 / 그 뒤 얇은 줄(높이 10) 하나 · 보통 글줄
    for (const k of [...range(6), ...range(4, 8)])
      textLine(grey, 60, 380, T.top + k * T.pitch, 18, k * 13);
    textLine(grey, 60, 380, T.top + 12 * T.pitch, 10, 0);
    textLine(grey, 60, 380, T.top + 13 * T.pitch, 18, 5);
    const page = pageOf(grey);
    const ids = page.lines.filter((l) => l.col === 0).map((l) => l.id);
    expect(ids).toEqual(range(12, 1).map((k) => `L${k}`));
    const out = run(
      {
        problems: [
          question("1", ["L1", "L6"], padded(60, 95, 380, 300)), // 뒤는 넓은 틈
          question("2", ["L7", "L10"], padded(60, 380, 380, 520)), // 뒤는 얇은 줄
          // 오른쪽: R1~R24 뒤의 R25 · R26 은 붙고(아래 끝 1018 < 쪽 93% 1023), R27(아래 끝 1054)은 안 붙는다
          question("3", ["R1", "R24"], padded(420, 95, 740, 980)),
        ],
      },
      page,
    );
    expect(out.regions.map((r) => [r.label, r.attachedLines])).toEqual([
      ["1", 0],
      ["2", 0],
      ["3", 2],
    ]);
  });
});

describe("번호표가 없거나 틀리면 대략 상자를 글줄에 맞춘다(lines: null)", () => {
  it.each([
    ["끝이 처음보다 앞", ["L8", "L1"]],
    ["없는 번호표", ["L1", "X9"]],
    ["두 단에 걸침", ["L1", "R8"]],
    ["번호표 없음", undefined],
    ["빈 목록", []],
  ])("%s", (_name, lines) => {
    const page = pageOf();
    const out = run(
      {
        problems: [
          question("1", lines, leftBox),
          question("2", ["L9", "L20"], padded(60, 380, 380, 820)),
        ],
      },
      page,
    );
    const [one] = out.regions;
    expect(one.lines).toBeNull();
    expect(one.attachedLines).toBe(0);
    // 대략 상자(위 95 · 아래 380)가 글줄 사이 틈에 맞춰져 1~8째 글줄이 된다
    const [left] = page.columns;
    expectBox(
      one.box,
      boxOf(left.x0 - 7, rowTop(1) - 12, left.x1 + 7, rowBottom(8) + 9),
    );
  });
});

describe("덧붙인 여백을 걷은 좌표", () => {
  it("글줄이 없는 자리의 대략 상자는 원래 쪽 좌표로 그대로 나간다", () => {
    const page = pageOf(twoColumnPage({ left: range(20), right: range(10) }));
    const out = run(
      {
        groups: [
          {
            from: "5",
            to: null,
            continues: false,
            bbox: padded(420, 900, 740, 960),
          },
        ],
        problems: [],
      },
      page,
    );
    expect(out.regions).toHaveLength(1);
    expect(out.regions[0]).toMatchObject({ kind: "group", lines: null });
    expectBox(out.regions[0].box, boxOf(420, 900, 740, 960));
  });
});

describe("깨진 영역", () => {
  it("상자가 숫자가 아니거나 쪽 밖이거나 없는 영역은 버리고 그 수를 warnings 에 적는다", () => {
    const out = run({
      problems: [
        question("1", ["L1", "L8"], leftBox),
        question("7", ["L9", "L20"], {
          left: "a",
          top: 1,
          width: 1,
          height: 1,
        }),
        question("8", ["R1", "R3"], padded(820, 100, 880, 200)),
        question("9", ["R4", "R5"], padded(420, 1150, 740, 1200)),
        { label: "10", lines: ["R6", "R7"] },
        "junk",
      ],
      groups: [{ from: "3", to: "4", bbox: { left: NaN } }],
    });
    expect(out.regions.map((r) => r.label)).toEqual(["1"]);
    expect(out.warnings).toContain(
      "잘못되거나 쪽 밖인 영역 6개를 제외했습니다.",
    );
  });

  it("번호표 여백이나 쪽 아래로 삐져나간 상자는 쪽 안으로 잘라 살린다(번호표가 맞으면 상자는 글줄로 다시 정해진다)", () => {
    const page = pageOf();
    const [, right] = page.columns;
    const out = run(
      {
        problems: [
          question("8", ["R1", "R3"], padded(420, 95, 860, 200)),
          question("9", ["R4", "R20"], padded(420, 200, 740, 1150)),
        ],
      },
      page,
    );
    expect(out.warnings).toEqual([]);
    expect(out.regions.map((r) => [r.label, r.lines])).toEqual([
      ["8", ["R1", "R3"]],
      ["9", ["R4", "R20"]],
    ]);
    expectBox(
      out.regions[0].box,
      boxOf(right.x0 - 7, rowTop(1) - 12, right.x1 + 7, rowBottom(3) + 9),
    );
  });
});

describe("이름 · 머리 범위 · 읽는 차례", () => {
  it("오른쪽 단을 먼저 답해도 읽는 차례로 · 서술형은 «서술형 n» · 머리 범위는 글자로", () => {
    const out = run({
      groups: [
        {
          from: 3,
          to: 4,
          continues: false,
          lines: ["R1", "R1"],
          bbox: padded(420, 95, 740, 125),
        },
        {
          from: "서술형1",
          continues: true,
          lines: ["L1", "L2"],
          bbox: padded(60, 95, 380, 160),
        },
      ],
      problems: [
        question("서술형1", ["L3", "L20"], padded(60, 160, 380, 820)),
        question("3", ["R2", "R10"], padded(420, 130, 740, 460)),
        question("", ["R11", "R20"], padded(420, 460, 740, 820), {
          continues: true,
        }),
      ],
    });
    expect(
      out.regions.map((r) => ({
        kind: r.kind,
        label: r.label,
        from: r.from,
        to: r.to,
        continues: r.continues,
      })),
    ).toEqual([
      { kind: "group", label: "", from: "서술형 1", to: null, continues: true },
      {
        kind: "question",
        label: "서술형 1",
        from: null,
        to: null,
        continues: false,
      },
      { kind: "group", label: "", from: "3", to: "4", continues: false },
      { kind: "question", label: "3", from: null, to: null, continues: false },
      { kind: "question", label: "", from: null, to: null, continues: true },
    ]);
  });
});

describe("학년 · 경고 · 빈 쪽 · 못 읽음", () => {
  it("학년 판별은 수학 page-ocr 규칙 — 틀린 값은 빼고 알린다 · 모델 경고는 뒤에 싣는다", () => {
    const ok = run({
      problems: [],
      groups: [],
      warnings: ["  4쪽 아래가 흐림  ", 3, ""],
      detectedGrade: {
        grade: "고1",
        confidence: "medium",
        evidence: "제1학년 공통과정",
      },
    });
    expect(ok.detectedGrade).toEqual({
      grade: "고1",
      confidence: "medium",
      evidence: "제1학년 공통과정",
    });
    expect(ok.warnings).toEqual(["4쪽 아래가 흐림"]);
    const bad = run({
      problems: [],
      detectedGrade: { grade: "1학년", confidence: "high", evidence: "1학년" },
      warnings: ["모델 경고"],
    });
    expect(bad.detectedGrade).toBeNull();
    expect(bad.warnings).toEqual([
      "잘못된 학년 인식 정보는 제외했습니다.",
      "모델 경고",
    ]);
  });

  it("문항이 없는 쪽은 빈 목록", () => {
    expect(run({ problems: [], groups: [] }).regions).toEqual([]);
  });

  /*
   * 쪽 방향(2026-12-08 — 수학 «문제 추출»의 «거꾸로 스캔된 쪽 자동 회전»을 영어에도). 모델이 true 라고 할 때만 싣는다 —
   * false · 없음 · 글자 «true» 는 칸을 두지 않는다(옛 화면의 엄격한 계약이 뒤집히지 않은 쪽의 응답을 그대로 읽는다).
   */
  it("뒤집힌 쪽(upsideDown: true)만 upsideDown 칸을 싣는다 — 영역은 평소처럼 낸다", () => {
    const flipped = run({
      problems: [question("1", ["L1", "L8"], leftBox)],
      groups: [],
      upsideDown: true,
    });
    expect(flipped.upsideDown).toBe(true);
    expect(flipped.regions).toHaveLength(1);
    for (const value of [false, undefined, "true", 1, null])
      expect(
        run({ problems: [], groups: [], upsideDown: value }),
      ).not.toHaveProperty("upsideDown");
  });

  it("글줄이 하나도 없는 빈 쪽은 한 단으로 알린다", () => {
    const blank = blankPage(T.W, T.H);
    const out = run(
      { problems: [], groups: [] },
      { ...pageLayout(blank.grey, blank.W, blank.H), pad: PAD },
    );
    expect(out.columns).toBe(1);
  });

  it.each([
    [[]],
    ["text"],
    [null],
    [{}],
    [{ problems: {} }],
    [{ groups: "x" }],
  ])("약속한 꼴이 아니면 못 읽음 — %j", (raw) => {
    expect(() => segmentEnglishPage(raw, pageOf())).toThrow(
      EnglishExtractUnreadableError,
    );
  });
});

/*
 * 문항 안의 도표 · 그림 상자(2026-12-08 원장님 «수학의 도형 엔진을 빌려오면 … 도표같은건 그려낼수 있을텐데») — 쪽 인식이
 * 문항마다 도형 상자(`figures`)도 찾아 준다. 수학 쪽 인식(page-ocr 의 문항 `figures`)과 같은 일이고, 화면은 그 상자를
 * 수학처럼 «내부 도형»으로 둔다. 상자는 bbox 와 같이 덧붙인 여백을 걷고, 문항 영역(글줄로 다시 정한 상자) 안으로 자른다.
 */
describe("문항 안의 도형 상자(figures)", () => {
  // 1번 영역은 L1~L8 — 쪽 픽셀 x 53~387 · y 88~379
  const first = (figures: unknown, more = {}) =>
    run({
      groups: [
        {
          from: "1",
          to: "2",
          continues: false,
          lines: ["R1", "R2"],
          bbox: padded(420, 95, 740, 170),
          figures: [padded(450, 100, 700, 160)],
        },
      ],
      problems: [question("1", ["L1", "L8"], leftBox, { figures, ...more })],
    });

  it("여백을 걷어 쪽 좌표로 싣고, 문항 상자를 넘은 자리는 잘라 낸다", () => {
    const out = first([padded(100, 150, 300, 250), padded(300, 300, 500, 420)]);
    const region = out.regions.find((r) => r.kind === "question")!;
    expect(region.figures).toHaveLength(2);
    expectBox(region.figures![0], boxOf(100, 150, 300, 250));
    // 오른쪽은 문항 상자(단 끝 +7px)까지 잘린다 — 아래는 안전장치가 뒤 글줄을 붙여 상자 안이다
    const start = boxOf(300, 300, 301, 420);
    expect(region.box.left + region.box.width).toBeLessThan(
      boxOf(500, 0, 501, 1).left,
    );
    expect(region.box.top + region.box.height).toBeGreaterThan(
      start.top + start.height,
    );
    expectBox(region.figures![1], {
      left: start.left,
      top: start.top,
      width: region.box.left + region.box.width - start.left,
      height: start.height,
    });
    expect(out.warnings).toEqual([]);
  });

  it("문항 밖 · 너무 작음 · 깨진 상자는 버리고 그 수를 알린다 — 머리(group)의 도형은 받지 않는다", () => {
    const out = first([
      padded(450, 500, 700, 700),
      padded(100, 150, 102, 152),
      { left: "x", top: 1, width: 1, height: 1 },
      "그림",
      padded(100, 150, 300, 250),
    ]);
    const question = out.regions.find((r) => r.kind === "question")!;
    expect(question.figures).toHaveLength(1);
    expectBox(question.figures![0], boxOf(100, 150, 300, 250));
    expect(out.regions.find((r) => r.kind === "group")).not.toHaveProperty(
      "figures",
    );
    expect(out.warnings).toEqual([
      "문항 밖이거나 너무 작거나 잘못된 도형 영역 4개를 제외했습니다.",
    ]);
  });

  it("도형이 없는 문항은 칸을 두지 않는다 — 옛 응답 · 옛 저장본과 같은 꼴", () => {
    for (const figures of [undefined, null, [], "없음"]) {
      const out = first(figures);
      expect(out.regions.find((r) => r.kind === "question")).not.toHaveProperty(
        "figures",
      );
    }
  });
});
