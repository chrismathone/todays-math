// @vitest-environment node
/**
 * 원본 세트 — 문항 가장자리 문장의 구간을 그 문장 소리에 맞춰 자른다(D-166).
 * 원장님(2026-12-11): 학생 시연에서 문장 다시 듣기 때 문장 밖 소리(번호 · 발문 읽기)가 들린다.
 * 🔴 시각 · 쉼은 모두 지어낸 수다(원본 글 · 원본 시각 없음).
 */
import { describe, expect, it } from "vitest";
import {
  EDGE_LEAD_MS,
  EDGE_LOOSE_LEAD_MS,
  EDGE_LOOSE_TAIL_MS,
  EDGE_TAIL_MS,
  edgeFlags,
  edgeStart,
  headGapFlag,
  headOnset,
  innerStart,
  inQuiet,
  orphanChunks,
  trimEdgeEnd,
  trimEdgeStart,
  wordOffset,
  wordOnset,
} from "@/lib/english/listening/originalEdges";

/** 지어낸 쉼 — 10.0 ~ 11.5초 · 14.0 ~ 14.3초 · 20.0 ~ 30.0초. */
const quiet = [
  { startMs: 10_000, endMs: 11_500 },
  { startMs: 14_000, endMs: 14_300 },
  { startMs: 20_000, endMs: 30_000 },
];

describe("낱말 소리의 시작 · 끝", () => {
  it("전사 낱말 시작이 쉼 안이면 소리는 그 쉼 끝에서 시작한다 — 앞 여유는 그 쉼 안으로만", () => {
    expect(wordOnset(10_700, quiet)).toEqual({
      soundMs: 11_500,
      quietFromMs: 10_000,
    });
  });
  it("소리 덩이 머리에서 0.3초 안이면 덩이 머리가 시작이다", () => {
    expect(wordOnset(11_700, quiet)).toEqual({
      soundMs: 11_500,
      quietFromMs: 10_000,
    });
  });
  it("앞 쉼에서 0.3초 넘게 이어진 소리 안이면 낱말 시각 그대로 — 앞소리로 넘어가지 않는다", () => {
    expect(wordOnset(12_500, quiet)).toEqual({
      soundMs: 12_500,
      quietFromMs: null,
    });
  });
  it("앞에 쉼이 여럿이면 낱말에 가장 가까운(마지막) 쉼으로 잰다(3차 검토 3S2 · E16)", () => {
    // 앞 쉼 둘 — 10.0 ~ 11.5초(3초 앞) · 14.0 ~ 14.3초(0.2초 앞). 덩이 머리는 14.3초다.
    expect(wordOnset(14_500, quiet)).toEqual({
      soundMs: 14_300,
      quietFromMs: 14_000,
    });
    // 끝도 — 뒤 쉼 둘 가운데 가장 가까운(첫) 쉼.
    expect(wordOffset(13_800, quiet)).toEqual({
      soundMs: 14_000,
      quietToMs: 14_300,
    });
  });
  it("쉼 끝이 낱말 시각에서 2초 넘게 뒤면 쉼 끝을 믿지 않는다", () => {
    expect(wordOnset(22_000, quiet)).toEqual({
      soundMs: 22_000,
      quietFromMs: 20_000,
    });
  });
  it("끝은 거꾸로 — 쉼 안이면 쉼 시작 · 덩이 끝 0.3초 안이면 덩이 끝 · 아니면 그대로", () => {
    expect(wordOffset(20_400, quiet)).toEqual({
      soundMs: 20_000,
      quietToMs: 30_000,
    });
    expect(wordOffset(19_800, quiet)).toEqual({
      soundMs: 20_000,
      quietToMs: 30_000,
    });
    expect(wordOffset(18_000, quiet)).toEqual({
      soundMs: 18_000,
      quietToMs: null,
    });
  });
});

describe("가장자리 자르기", () => {
  it("문항 첫 문장 — 앞 소리(번호 · 발문 읽기)가 든 구간의 시작을 첫 낱말 소리 앞 여유까지 당긴다", () => {
    // 맞춤이 9.0초부터 잡았다(흘린 낱말 넓히기가 9.0 ~ 10.0초 앞소리까지 들어감). 첫 낱말 전사 시각 10.9초.
    expect(trimEdgeStart(9_000, 13_000, 10_900, quiet)).toBe(
      11_500 - EDGE_LEAD_MS,
    );
  });
  it("앞 여유는 쉼 시작을 넘지 않는다 · 늘리지는 않는다", () => {
    const short = [{ startMs: 11_400, endMs: 11_500 }, ...quiet.slice(1)];
    expect(trimEdgeStart(9_000, 13_000, 11_450, short)).toBe(11_400);
    expect(trimEdgeStart(11_450, 13_000, 11_700, quiet)).toBe(11_450);
  });
  it("앞소리와 쉼 없이 이어지면 낱말 시각 0.12초 앞에서 — 앞 전사 낱말 끝을 넘지 않는다(3차 검토 3S1)", () => {
    expect(trimEdgeStart(12_000, 13_500, 12_500, quiet)).toBe(
      12_500 - EDGE_LOOSE_LEAD_MS,
    );
    // 앞 전사 낱말(이웃 문장 · 안내)이 12.45초에 끝났다 — 거기까지만.
    expect(trimEdgeStart(12_000, 13_500, 12_500, quiet, 12_450)).toBe(12_450);
    // 앞 낱말이 첫 낱말과 겹쳐 찍혔으면 여유 없음.
    expect(trimEdgeStart(12_000, 13_500, 12_500, quiet, 12_600)).toBe(12_500);
    // 앞 낱말이 여유보다 멀면 여유 그대로.
    expect(trimEdgeStart(12_000, 13_500, 12_500, quiet, 12_100)).toBe(12_380);
  });
  it("뒷소리와 쉼 없이 이어지면 낱말 시각 0.13초 뒤에서 — 뒤 전사 낱말 시작을 넘지 않는다(3차 검토 3S1)", () => {
    expect(trimEdgeEnd(12_000, 19_000, 17_000, quiet)).toBe(
      17_000 + EDGE_LOOSE_TAIL_MS,
    );
    expect(trimEdgeEnd(12_000, 19_000, 17_000, quiet, 17_050)).toBe(17_050);
    expect(trimEdgeEnd(12_000, 19_000, 17_000, quiet, 16_900)).toBe(17_000);
    // 늘리지 않는다.
    expect(trimEdgeEnd(12_000, 17_100, 17_000, quiet)).toBe(17_100);
  });
  it("문항 끝 문장 — 답 쓰는 쉼 · 다음 소리로 넘어간 끝을 끝 낱말 소리 뒤 여유까지 당긴다", () => {
    expect(trimEdgeEnd(15_000, 21_500, 20_400, quiet)).toBe(
      20_000 + EDGE_TAIL_MS,
    );
  });
  it("뒤 여유는 쉼 끝을 넘지 않는다", () => {
    expect(trimEdgeEnd(12_000, 14_900, 13_900, quiet)).toBe(14_300);
    // 원래 끝이 여유보다 앞이면 늘리지 않는다.
    expect(trimEdgeEnd(12_000, 13_950, 13_900, quiet)).toBe(13_950);
  });
  it("자르면 200ms 아래가 되는 구간은 그대로 둔다", () => {
    expect(trimEdgeStart(11_000, 11_400, 11_000, quiet)).toBe(11_000);
    expect(trimEdgeEnd(20_200, 20_500, 20_400, quiet)).toBe(20_500);
  });
});

describe("가장자리 가드", () => {
  const sentence = (
    startMs: number,
    endMs: number,
    words: { firstWordMs?: number; lastWordMs?: number } = {},
    extra: {
      status?: "aligned" | "review" | "unaligned";
      override?: { by: string; at: string; timed: boolean };
    } = {},
  ) => ({ startMs, endMs, status: "aligned" as const, ...words, ...extra });
  it("첫 낱말 소리보다 0.3초 넘게 앞에서 시작하면 · 끝 낱말 소리보다 0.4초 넘게 뒤에서 끝나면 운다", () => {
    expect(
      edgeFlags(
        [
          sentence(9_000, 11_000, { firstWordMs: 9_301 }),
          sentence(11_000, 13_000),
          sentence(13_000, 15_000, { lastWordMs: 14_599 }),
        ],
        quiet,
      ),
    ).toEqual([
      { index: 0, reason: "edge_lead_in", wordMs: 9_301 },
      { index: 2, reason: "edge_tail_out", wordMs: 14_599 },
    ]);
    expect(
      edgeFlags(
        [
          sentence(9_000, 11_000, { firstWordMs: 9_300 }),
          sentence(13_000, 15_000, { lastWordMs: 14_600 }),
        ],
        quiet,
      ),
    ).toEqual([]);
  });
  it("쉼을 알면 가드도 자르기와 같은 소리 가장자리에서 잰다 — 전사가 소리 덩이 머리 · 끝에서 0.3초 안으로 늦게 · 일찍 찍은 것은 울지 않는다", () => {
    // 첫 낱말 11.7초 → 소리는 덩이 머리 11.5초부터(낱말 시각에서 재면 0.45초 앞). 끝 낱말 13.8초 → 소리 끝 14.0초.
    expect(
      edgeFlags(
        [
          sentence(11_250, 12_000, { firstWordMs: 11_700 }),
          sentence(12_000, 14_300, { lastWordMs: 13_800 }),
        ],
        quiet,
      ),
    ).toEqual([]);
    expect(
      edgeFlags(
        [
          sentence(11_250, 12_000, { firstWordMs: 11_700 }),
          sentence(12_000, 14_300, { lastWordMs: 13_800 }),
        ],
        undefined,
      ).map((f) => f.reason),
    ).toEqual(["edge_lead_in", "edge_tail_out"]);
  });
  it("가장자리 낱말 시각이 없을 때는 구간 끝이 소리 한가운데일 때만 운다 — 쉼 안이면 문장 소리를 다 품었다", () => {
    expect(
      edgeFlags([sentence(12_000, 15_000), sentence(15_000, 18_000)], quiet),
    ).toEqual([
      { index: 0, reason: "edge_word_missing", side: "start" },
      { index: 1, reason: "edge_word_missing", side: "end" },
    ]);
    expect(
      edgeFlags([sentence(10_500, 15_000), sentence(15_000, 25_000)], quiet),
    ).toEqual([]);
  });
  it("짝 없는 문장(이미 확인 목록) · 고친 문장(사람 · 새 근거가 정함)은 보지 않는다 · 쉼을 모르면 시각 없는 쪽은 보지 않는다", () => {
    expect(
      edgeFlags(
        [
          sentence(12_000, 15_000, {}, { status: "unaligned" }),
          sentence(
            15_000,
            18_000,
            {},
            { override: { by: "t", at: "d", timed: true } },
          ),
        ],
        quiet,
      ),
    ).toEqual([]);
    expect(edgeFlags([sentence(12_000, 15_000)], undefined)).toEqual([]);
  });
  it("시각을 안 바꾼 고침(화자만)은 가드를 끄지 않는다(2차 검토 2S1)", () => {
    expect(
      edgeFlags(
        [
          sentence(
            9_000,
            15_000,
            { firstWordMs: 9_500, lastWordMs: 14_800 },
            { override: { by: "t", at: "d", timed: false } },
          ),
        ],
        quiet,
      ).map((f) => f.reason),
    ).toEqual(["edge_lead_in"]);
  });
  it("문장 하나뿐인 문항은 처음과 끝을 다 본다", () => {
    expect(
      edgeFlags(
        [sentence(9_000, 15_000, { firstWordMs: 9_500, lastWordMs: 14_000 })],
        quiet,
      ),
    ).toEqual([
      { index: 0, reason: "edge_lead_in", wordMs: 9_500 },
      { index: 0, reason: "edge_tail_out", wordMs: 14_000 },
    ]);
  });
});

/**
 * 문항 첫 낱말 시각이 쉼 없는 소리 안일 때 — 파형으로 첫 소리를 정한다(4차 검토 4F1).
 * 지어낸 회차: 안내 덩이 30.0 ~ 32.0초 · 쉼 32.0 ~ 33.0초 · 첫 낱말 소리 33.0 ~ 33.4초 · 쉼 33.4 ~ 33.7초 · 대화 33.7 ~ 40.0초 ·
 * 쉼 40.0 ~ 41.0초 · 짧은 덩이 41.0 ~ 41.6초 · 쉼 41.6 ~ 42.0초.
 */
describe("문항 머리 — 파형으로 정한 첫 소리(4차 검토 4F1)", () => {
  const wave = [
    { startMs: 29_000, endMs: 30_000 },
    { startMs: 32_000, endMs: 33_000 },
    { startMs: 33_400, endMs: 33_700 },
    { startMs: 40_000, endMs: 41_000 },
    { startMs: 41_600, endMs: 42_000 },
  ];
  // 첫 낱말이 안내 덩이 끝에 길게 찍혔고(31.4 ~ 32.2초), 다음 전사 낱말은 대화 덩이에서 시작한다.
  const prompted = [
    { startMs: 31_400, endMs: 32_200 },
    { startMs: 33_900, endMs: 34_300 },
  ];
  it("A꼴 — 1초 넘는 덩이 끝에 찍힌 첫 낱말 뒤로 0.5초 넘는 쉼이 오면 그 쉼 끝이 첫 소리다", () => {
    expect(headOnset(31_400, wave, prompted)).toEqual({
      soundMs: 33_000,
      quietFromMs: 32_000,
      kind: "prompt",
      headEndMs: 33_400,
      headTailMs: 33_700,
    });
  });
  it("A꼴이 아닌 것 — 덩이 안에 뒤 낱말이 둘 이상 · 쉼이 0.5초 아래 · 쉼 끝이 3초 밖 · 전사 낱말을 모름", () => {
    const busy = [
      ...prompted,
      { startMs: 31_600, endMs: 31_700 },
      { startMs: 31_800, endMs: 31_900 },
    ];
    expect(headOnset(31_400, wave, busy).kind).toBe("none");
    const short = [
      { startMs: 29_000, endMs: 30_000 },
      { startMs: 32_000, endMs: 32_450 },
      { startMs: 33_400, endMs: 33_700 },
    ];
    expect(headOnset(31_400, short, prompted).kind).toBe("none");
    // 안내 덩이 26.0 ~ 32.0초 한가운데(29.5초)에 찍힌 낱말 — 쉼 끝 33.0초가 3.5초 뒤다.
    const far = [
      { startMs: 25_000, endMs: 26_000 },
      { startMs: 32_000, endMs: 33_000 },
      { startMs: 33_400, endMs: 33_700 },
    ];
    expect(
      headOnset(29_500, far, [
        { startMs: 29_500, endMs: 30_300 },
        { startMs: 33_900, endMs: 34_300 },
      ]).kind,
    ).toBe("none");
    expect(headOnset(31_400, wave).kind).toBe("none");
    expect(headOnset(31_400, wave).soundMs).toBe(31_400);
    // 그 뒤 쉼 다음에 쉼이 더 없으면(음원 끝) 첫 소리의 끝을 몰라 A꼴로 보지 않는다.
    expect(
      headOnset(
        31_400,
        [
          { startMs: 29_000, endMs: 30_000 },
          { startMs: 32_000, endMs: 33_000 },
        ],
        prompted,
      ).kind,
    ).toBe("none");
  });
  it("A꼴은 1초 넘는 덩이만 — 뒤 쉼이 길어도 짧은 덩이는 B꼴이다", () => {
    expect(
      headOnset(
        41_450,
        [
          { startMs: 40_000, endMs: 41_000 },
          { startMs: 41_600, endMs: 42_500 },
          { startMs: 43_000, endMs: 43_300 },
        ],
        [{ startMs: 41_450, endMs: 41_600 }],
      ),
    ).toEqual({
      soundMs: 41_000,
      quietFromMs: 40_000,
      kind: "late",
      gapMs: 900,
    });
  });
  it("B꼴 — 쉼 뒤 0.9초 아래 짧은 덩이 안에 늦게 찍힌 첫 낱말은 덩이 머리가 첫 소리다 · 덩이 머리에 다른 전사 낱말이 있으면 아니다", () => {
    expect(headOnset(41_450, wave)).toEqual({
      soundMs: 41_000,
      quietFromMs: 40_000,
      kind: "late",
      gapMs: 400,
    });
    expect(
      headOnset(41_450, wave, [{ startMs: 41_050, endMs: 41_300 }]).kind,
    ).toBe("none");
    // 덩이 머리 앞(쉼 안)에서 시작해 덩이 안에서 끝나는 전사 낱말도 덩이 머리의 소리다.
    expect(
      headOnset(41_450, wave, [{ startMs: 40_800, endMs: 41_200 }]).kind,
    ).toBe("none");
    // 덩이가 0.9초를 넘으면(대화 덩이 33.7 ~ 40.0초) 낱말 시각 그대로.
    expect(headOnset(34_500, wave).kind).toBe("none");
  });
  it("쉼 안 · 덩이 머리 0.3초 안은 전처럼(quiet · snap)", () => {
    expect(headOnset(32_500, wave, prompted)).toMatchObject({
      kind: "quiet",
      soundMs: 33_000,
    });
    expect(headOnset(33_900, wave, prompted)).toMatchObject({
      kind: "snap",
      soundMs: 33_700,
    });
  });
  it("A꼴 고침 — 시작을 안내 뒤 쉼 안으로 옮기고, 문장이 첫 소리 끝보다 일찍 끝나면 끝도 다음 문장 시작까지만 옮긴다", () => {
    // 한 낱말 문장이 통째로 안내 덩이 안에 찍혔다(31.15 ~ 32.55초).
    expect(
      edgeStart({ startMs: 31_150, endMs: 32_550, firstWordMs: 31_400 }, wave, {
        words: prompted,
        next: { startMs: 33_650, endMs: 36_000 },
      }),
    ).toEqual({ startMs: 32_750, endMs: 33_650, kind: "prompt" });
    expect(
      edgeStart({ startMs: 31_150, endMs: 32_550, firstWordMs: 31_400 }, wave, {
        words: prompted,
      }),
    ).toEqual({ startMs: 32_750, endMs: 33_700, kind: "prompt" });
    // 다음 문장 시작이 첫 소리 덩이 안(33.2초)이고 다음 문장 첫 낱말 소리가 그 뒤 쉼 끝(33.7초)이면 — 경계를 그 쉼 안으로 함께 옮긴다.
    expect(
      edgeStart({ startMs: 31_150, endMs: 32_550, firstWordMs: 31_400 }, wave, {
        words: prompted,
        next: { startMs: 33_200, endMs: 36_000, firstWordMs: 33_600 },
      }),
    ).toEqual({
      startMs: 32_750,
      endMs: 33_450,
      kind: "prompt",
      nextStartMs: 33_450,
    });
    // 옮기면 다음 문장이 200ms 아래가 될 때는 옮기지 않는다.
    expect(
      edgeStart({ startMs: 31_150, endMs: 32_550, firstWordMs: 31_400 }, wave, {
        words: prompted,
        next: { startMs: 33_200, endMs: 33_620, firstWordMs: 33_450 },
      }),
    ).toEqual({ startMs: 32_750, endMs: 33_200, kind: "prompt" });
    // 다음 문장 첫 소리가 그 덩이 안이면 옮기지 않고 다음 문장 시작까지만.
    expect(
      edgeStart({ startMs: 31_150, endMs: 32_550, firstWordMs: 31_400 }, wave, {
        words: prompted,
        next: { startMs: 33_200, endMs: 36_000, firstWordMs: 33_250 },
      }),
    ).toEqual({ startMs: 32_750, endMs: 33_200, kind: "prompt" });
    // 끝이 이미 첫 소리 뒤면 끝은 그대로.
    expect(
      edgeStart({ startMs: 31_150, endMs: 36_000, firstWordMs: 31_400 }, wave, {
        words: prompted,
      }),
    ).toEqual({ startMs: 32_750, endMs: 36_000, kind: "prompt" });
    expect(
      trimEdgeStart(31_150, 36_000, 31_400, wave, undefined, prompted),
    ).toBe(32_750);
  });
  it("B꼴 고침 — 시작을 덩이 머리 앞 여유까지 당긴다(늘린다) · 앞 쉼 시작 · 앞 전사 낱말 끝을 넘지 않는다", () => {
    expect(
      edgeStart({ startMs: 41_200, endMs: 43_000, firstWordMs: 41_450 }, wave),
    ).toEqual({ startMs: 40_750, endMs: 43_000, kind: "late", gapMs: 400 });
    expect(
      edgeStart({ startMs: 41_200, endMs: 43_000, firstWordMs: 41_450 }, wave, {
        outsideMs: 40_900,
      }).startMs,
    ).toBe(40_900);
    const near = [
      { startMs: 40_900, endMs: 41_000 },
      { startMs: 41_600, endMs: 42_000 },
    ];
    expect(
      edgeStart({ startMs: 41_200, endMs: 43_000, firstWordMs: 41_450 }, [
        { startMs: 39_000, endMs: 40_500 },
        ...near,
      ]).startMs,
    ).toBe(40_900);
  });
  it("가드도 같은 첫 소리로 잰다 — 고친 머리는 울지 않는다", () => {
    const sentence = (startMs: number, firstWordMs: number) => ({
      startMs,
      endMs: startMs + 3_000,
      status: "aligned" as const,
      firstWordMs,
      lastWordMs: startMs + 2_650,
    });
    expect(edgeFlags([sentence(40_750, 41_450)], wave)).toEqual([]);
    expect(edgeFlags([sentence(32_750, 31_400)], wave, prompted)).toEqual([]);
  });
  it("쉼 안(앞뒤 0.05초 너그러움)", () => {
    expect(inQuiet(32_500, wave)).toBe(true);
    expect(inQuiet(33_040, wave)).toBe(true);
    expect(inQuiet(33_100, wave)).toBe(false);
    expect(inQuiet(31_960, wave)).toBe(true);
    expect(inQuiet(31_900, wave)).toBe(false);
  });
});

describe("문항 안 문장 경계 — 늦게 찍힌 첫 낱말(5차 검토 5F2)", () => {
  // 앞 문장은 10.0초 앞에서 끝났고 쉼 10.0 ~ 11.5초 · 소리 덩이 11.5 ~ 14.0초 · 쉼 14.0 ~ 14.3초.
  const prev = [{ startMs: 9_200, endMs: 9_900 }];
  const at = (startMs: number, firstWordMs: number) => ({
    startMs,
    endMs: 13_900,
    firstWordMs,
  });
  it("경계가 소리 덩이 안이고 그 문장 첫 낱말이 같은 덩이에 늦게 찍혔으면 덩이 머리 앞 여유까지 당긴다", () => {
    expect(innerStart(at(11_700, 11_950), quiet, { words: prev })).toBe(
      11_500 - EDGE_LEAD_MS,
    );
    // 여러 낱말 문장이어도 같다 — 첫 낱말 뒤 낱말은 보지 않는다.
    expect(
      innerStart(at(11_700, 11_950), quiet, {
        words: [
          ...prev,
          { startMs: 11_950, endMs: 12_200 },
          { startMs: 12_300, endMs: 12_600 },
        ],
      }),
    ).toBe(11_250);
  });
  it("앞 쉼 시작 · 앞 전사 낱말 끝 · 앞 문장의 최소 길이를 넘지 않는다", () => {
    expect(
      innerStart(at(11_700, 11_950), quiet, {
        words: [{ startMs: 10_900, endMs: 11_350 }],
      }),
    ).toBe(11_350);
    expect(
      innerStart(at(11_700, 11_950), quiet, { words: prev, floorMs: 11_400 }),
    ).toBe(11_400);
    expect(
      innerStart(
        { startMs: 14_500, endMs: 16_000, firstWordMs: 14_700 },
        [{ startMs: 14_000, endMs: 14_200 }],
        {
          words: prev,
        },
      ),
    ).toBe(14_100);
  });
  it("짧은 쉼(0.5초 아래)이면 경계를 쉼 시작 쪽이 아니라 쉼 한가운데에 둔다 — 앞 문장의 잦아드는 꼬리를 남긴다(6차 검토 6S2)", () => {
    const at14 = (quietEndMs: number) =>
      innerStart(
        { startMs: 14_500, endMs: 16_000, firstWordMs: 14_700 },
        [{ startMs: 14_000, endMs: quietEndMs }],
        { words: prev },
      );
    expect(at14(14_220)).toBe(14_110);
    // 쉼이 꼭 0.25초면 앞 여유 자리가 쉼 시작이다 — 이것도 한가운데로.
    expect(at14(14_250)).toBe(14_125);
    // 쉼이 0.5초 아래면 앞 여유 자리가 쉼 시작 쪽 절반에 든다 — 0.29초 쉼(중3/2025-2 2·1 꼴)도 한가운데로.
    expect(at14(14_290)).toBe(14_145);
    // 쉼이 0.5초 넘으면 전처럼 덩이 머리 − 0.25초(한가운데보다 뒤).
    expect(
      innerStart(
        { startMs: 14_800, endMs: 16_000, firstWordMs: 15_000 },
        [{ startMs: 14_000, endMs: 14_600 }],
        { words: prev },
      ),
    ).toBe(14_350);
    // 한가운데여도 앞 전사 낱말 끝은 넘지 않는다.
    expect(
      innerStart(
        { startMs: 14_500, endMs: 16_000, firstWordMs: 14_700 },
        [{ startMs: 14_000, endMs: 14_200 }],
        { words: [{ startMs: 13_500, endMs: 14_150 }] },
      ),
    ).toBe(14_150);
  });
  it("당기지 않는 것 — 경계가 쉼 안 · 덩이 머리에 걸친 전사 낱말 · 첫 낱말이 덩이 밖 · 1초 넘게 늦은 첫 낱말 · 전사 낱말을 모름", () => {
    expect(innerStart(at(11_480, 11_700), quiet, { words: prev })).toBeNull();
    // 쉼 끝 너그러움(0.05초) 안의 경계도 쉼 안이다 — 앞 쉼이 그 쉼이라도 당기지 않는다.
    expect(innerStart(at(11_530, 11_700), quiet, { words: prev })).toBeNull();
    // 덩이가 짧아 첫 낱말이 다음 쉼 뒤(다음 덩이)에 찍혔으면 — 거리는 1초 안이어도 덩이 머리가 그 낱말의 소리가 아니다.
    expect(
      innerStart(
        { startMs: 11_700, endMs: 13_900, firstWordMs: 12_100 },
        [quiet[0], { startMs: 11_800, endMs: 12_000 }, ...quiet.slice(1)],
        { words: prev },
      ),
    ).toBeNull();
    expect(
      innerStart(at(11_700, 11_950), quiet, {
        words: [...prev, { startMs: 11_300, endMs: 11_600 }],
      }),
    ).toBeNull();
    expect(innerStart(at(11_700, 14_400), quiet, { words: prev })).toBeNull();
    expect(innerStart(at(12_400, 12_650), quiet, { words: prev })).toBeNull();
    expect(innerStart(at(11_700, 11_950), quiet)).toBeNull();
    // 당긴 자리가 앞 문장 최소 길이에 막혀 경계보다 뒤면 그대로.
    expect(
      innerStart(at(11_700, 11_950), quiet, { words: prev, floorMs: 11_800 }),
    ).toBeNull();
  });
});

describe("문항 머리 가드 — 첫 소리 덩이 뒤 긴 쉼(5차 검토 5F1)", () => {
  // 첫 낱말이 쉼 9.5 ~ 10.2초에 찍혔고 · 덩이 10.2 ~ 10.9초 · 쉼 10.9 ~ 11.9초 · 덩이 11.9 ~ 12.4초에 끝 낱말.
  const split = [
    { startMs: 9_500, endMs: 10_200 },
    { startMs: 10_900, endMs: 11_900 },
    { startMs: 12_400, endMs: 13_000 },
  ];
  const sentence = { startMs: 9_950, endMs: 12_650, lastWordMs: 12_300 };
  const words = [
    { startMs: 9_900, endMs: 10_000 },
    { startMs: 12_100, endMs: 12_300 },
  ];
  it("첫 소리 덩이에 전사 낱말이 하나 이하이고 그 뒤 0.8초 넘는 쉼 너머에 같은 문장 끝 낱말이 있으면 운다", () => {
    expect(headGapFlag(sentence, split, words)).toEqual({
      chunkStartMs: 10_200,
      chunkEndMs: 10_900,
      gapMs: 1_000,
    });
    // 첫 낱말이 덩이에 걸쳐도 하나면 운다.
    expect(
      headGapFlag(sentence, split, [
        { startMs: 10_100, endMs: 10_400 },
        words[1],
      ]),
    ).not.toBeNull();
  });
  it("울지 않는 것 — 쉼 0.8초 이하 · 덩이에 전사 낱말 둘 · 끝 낱말이 쉼 앞 · 전사 낱말을 모름", () => {
    const shorter = [split[0], { startMs: 10_900, endMs: 11_700 }, split[2]];
    expect(headGapFlag(sentence, shorter, words)).toBeNull();
    expect(
      headGapFlag(sentence, split, [
        ...words,
        { startMs: 10_300, endMs: 10_500 },
        { startMs: 10_600, endMs: 10_800 },
      ]),
    ).toBeNull();
    expect(
      headGapFlag({ ...sentence, lastWordMs: 10_800 }, split, words),
    ).toBeNull();
    expect(headGapFlag(sentence, split)).toBeNull();
  });
});

describe("문장 밖 덩이를 세는 자(6차 검토 6S3)", () => {
  // 문항 음원 10.0 ~ 20.0초 · 쉼 9.0 ~ 11.0 · 13.0 ~ 13.5 · 14.5 ~ 15.0 · 17.0 ~ 18.0 · 19.5 ~ 21.0초.
  // 덩이: 11.0 ~ 13.0 · 13.5 ~ 14.5 · 15.0 ~ 17.0 · 18.0 ~ 19.5초.
  const quiet6 = [
    { startMs: 9_000, endMs: 11_000 },
    { startMs: 13_000, endMs: 13_500 },
    { startMs: 14_500, endMs: 15_000 },
    { startMs: 17_000, endMs: 18_000 },
    { startMs: 19_500, endMs: 21_000 },
  ];
  const audio = { startMs: 10_000, endMs: 20_000 };
  const sentences = [
    { startMs: 10_800, endMs: 13_200 },
    { startMs: 14_800, endMs: 17_200 },
  ];
  it("어느 문장에도 들지 않는 큰 소리 덩이를 낸다 — 문장이 품은 덩이 · 작은 덩이는 내지 않는다", () => {
    expect(orphanChunks(audio, sentences, quiet6, () => -20)).toEqual([
      { startMs: 13_500, endMs: 14_500, loudMs: 1_000 },
      { startMs: 18_000, endMs: 19_500, loudMs: 1_500 },
    ]);
    expect(orphanChunks(audio, sentences, quiet6, () => -31)).toEqual([]);
    // 큰 소리가 0.3초뿐이면 내지 않는다 · 0.31초면 낸다.
    const burst = (ms: number) =>
      ms >= 13_500 && ms < 13_500 + 300 ? -20 : -40;
    expect(orphanChunks(audio, sentences, quiet6, burst)).toEqual([]);
    const longer = (ms: number) => (ms >= 13_500 && ms < 13_810 ? -20 : -40);
    expect(orphanChunks(audio, sentences, quiet6, longer)).toEqual([
      { startMs: 13_500, endMs: 14_500, loudMs: 310 },
    ]);
  });
  it("덩이의 일부를 문장이 품으면(문장 밖 몫 0.9 이하) 내지 않는다 · 문항 음원 밖 덩이는 보지 않는다", () => {
    // 13.5 ~ 14.5초 덩이는 0.05초만 품겨 몫 0.95(낸다) · 18.0 ~ 19.5초 덩이는 0.2초를 품겨 몫 0.87(안 낸다).
    expect(
      orphanChunks(
        audio,
        [
          ...sentences,
          { startMs: 13_400, endMs: 13_550 },
          { startMs: 18_000, endMs: 18_200 },
        ],
        quiet6,
        () => -20,
      ),
    ).toEqual([{ startMs: 13_500, endMs: 14_500, loudMs: 950 }]);
    expect(
      orphanChunks(
        { startMs: 10_000, endMs: 17_500 },
        sentences,
        quiet6,
        () => -20,
      ),
    ).toEqual([{ startMs: 13_500, endMs: 14_500, loudMs: 1_000 }]);
    // 몫이 꼭 0.9 면 내지 않는다(0.1초를 품긴 13.5 ~ 14.5초 덩이).
    expect(
      orphanChunks(
        audio,
        [...sentences, { startMs: 13_400, endMs: 13_600 }],
        quiet6,
        () => -20,
      ),
    ).toEqual([{ startMs: 18_000, endMs: 19_500, loudMs: 1_500 }]);
    // 문항 음원 끝이 덩이 안이면(덩이 뒤 쉼이 문항 음원 밖) 그 덩이는 보지 않는다 — 이웃 쉼 둘 사이만 덩이다.
    expect(
      orphanChunks(
        { startMs: 10_000, endMs: 14_000 },
        sentences,
        quiet6,
        () => -20,
      ),
    ).toEqual([]);
  });
});
