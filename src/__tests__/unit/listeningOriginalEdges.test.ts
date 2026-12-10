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
