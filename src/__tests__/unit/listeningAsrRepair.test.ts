// @vitest-environment node
/**
 * 전사 고치기(D-166) — whisper 가 한국어 안내를 영어로 옮긴 뒤 같은 문장을 되풀이하며 대화를 덮은 구간만
 * 짧게 잘라 다시 전사한다. 그 구간을 고르고 · 조용한 곳에서 나누고 · 낱말을 바꿔 끼우는 순수 함수.
 * 낱말은 모두 지어낸 것이다.
 */
import { describe, expect, it } from "vitest";
import {
  looksLooped,
  mergeRepairedWords,
  repairSpans,
  splitAtSilences,
} from "@/lib/english/listening/asrRepair";

const sentence = (
  startMs: number,
  endMs: number,
  status: "aligned" | "review" | "unaligned" = "aligned",
  usableSpan = true,
) => ({ startMs, endMs, status, usableSpan });

describe("다시 전사할 구간", () => {
  it("맞지 않은 문장 앞뒤의 맞은 문장 사이를 여유와 함께 낸다 · 가까운 구간은 잇는다", () => {
    const spans = repairSpans(
      [
        sentence(1_000, 3_000),
        sentence(4_000, 6_000, "unaligned"),
        sentence(6_500, 8_000, "unaligned"),
        sentence(9_000, 10_000),
        sentence(10_500, 11_000, "review"),
        sentence(12_000, 14_000),
        sentence(30_000, 31_000),
        sentence(40_000, 40_100, "aligned", false),
        sentence(50_000, 52_000),
      ],
      60_000,
      { marginMs: 500, joinMs: 2_000 },
    );
    expect(spans).toEqual([
      // 3,000 ~ 9,000 과 10,000 ~ 12,000 은 1초 떨어져 있어 잇는다.
      { startMs: 2_500, endMs: 12_500 },
      // 쓸 수 없는 구간(200ms 미만)도 다시 본다.
      { startMs: 30_500, endMs: 50_500 },
    ]);
  });
  it("처음 · 끝 문장이 안 맞으면 음원 처음 · 끝까지 · 모두 맞으면 빈 목록", () => {
    expect(
      repairSpans(
        [
          sentence(5_000, 6_000, "unaligned"),
          sentence(8_000, 9_000),
          sentence(40_000, 41_000),
          sentence(50_000, 51_000, "unaligned"),
        ],
        60_000,
        { marginMs: 500, joinMs: 2_000 },
      ),
    ).toEqual([
      { startMs: 0, endMs: 8_500 },
      { startMs: 40_500, endMs: 60_000 },
    ]);
    expect(repairSpans([sentence(0, 1_000)], 5_000)).toEqual([]);
  });
});

describe("조용한 곳에서 나누기", () => {
  const silence = (startMs: number, endMs: number) => ({ startMs, endMs });
  it("상한보다 길면 하한 ~ 상한 사이의 가장 늦은 쉼 가운데에서 자른다", () => {
    expect(
      splitAtSilences(
        { startMs: 0, endMs: 200_000 },
        [
          silence(20_000, 21_000),
          silence(70_000, 71_000),
          silence(85_000, 86_000),
          silence(150_000, 150_400),
        ],
        { maxMs: 90_000, minMs: 30_000 },
      ),
    ).toEqual([
      { startMs: 0, endMs: 85_500 },
      { startMs: 85_500, endMs: 150_200 },
      { startMs: 150_200, endMs: 200_000 },
    ]);
  });
  it("쉼이 없으면 상한에서 자른다 · 상한보다 짧으면 그대로", () => {
    expect(
      splitAtSilences({ startMs: 0, endMs: 100_000 }, [], {
        maxMs: 90_000,
        minMs: 30_000,
      }),
    ).toEqual([
      { startMs: 0, endMs: 90_000 },
      { startMs: 90_000, endMs: 100_000 },
    ]);
    expect(
      splitAtSilences({ startMs: 5_000, endMs: 60_000 }, [
        silence(30_000, 31_000),
      ]),
    ).toEqual([{ startMs: 5_000, endMs: 60_000 }]);
  });
});

describe("낱말 바꿔 끼우기", () => {
  const word = (text: string, startMs: number) => ({
    text,
    startMs,
    endMs: startMs + 300,
  });
  it("다시 전사한 조각 안의 옛 낱말을 걷고 새 낱말을 넣는다 · 조각 밖 새 낱말은 버린다", () => {
    const merged = mergeRepairedWords(
      [
        word("good", 0),
        word("again", 1_000),
        word("again", 1_500),
        word("again", 2_000),
        word("bye", 4_000),
      ],
      [
        {
          startMs: 900,
          endMs: 3_000,
          words: [
            word("pass", 950),
            word("the", 1_300),
            word("salt", 1_700),
            word("tail", 3_100),
          ],
        },
      ],
    );
    expect(merged.map((w) => w.text)).toEqual([
      "good",
      "pass",
      "the",
      "salt",
      "bye",
    ]);
  });
});

describe("되풀이 알아보기", () => {
  it("같은 여섯 낱말이 네 번 넘게 되풀이되면 되풀이다", () => {
    const loop = Array.from(
      { length: 5 },
      () => "the quiet river meets the sea",
    ).join(". ");
    expect(looksLooped(loop)).toBe(true);
    expect(
      looksLooped(
        "the quiet river meets the sea and then the sea meets the sky",
      ),
    ).toBe(false);
  });
});
