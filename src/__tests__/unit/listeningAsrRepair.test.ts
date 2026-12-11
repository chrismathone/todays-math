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
  restorePieceEdges,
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

describe("조각 머리 낱말의 옛 시각 지키기(3차 검토 3F1)", () => {
  const word = (text: string, startMs: number, endMs = startMs + 300) => ({
    text,
    startMs,
    endMs,
  });
  const piece = { startMs: 10_000, endMs: 40_000 };
  const texts = (list: Array<{ text: string; startMs: number }>) =>
    list.map((w) => `${w.text}@${w.startMs}`);

  it("말 한가운데서 잘린 조각의 머리 낱말이 10초 뒤에 찍혔으면 옛 시각으로 되돌린다", () => {
    const old = [
      word("Please", 9_500),
      word("come", 10_200),
      word("home,", 10_600),
      word("again", 25_000),
      word("again", 26_000),
    ];
    const now = [
      word("Please", 9_500),
      word("come", 21_000),
      word("home", 21_400),
      word("Sure.", 30_000),
    ];
    expect(texts(restorePieceEdges(now, old, [piece]))).toEqual([
      "Please@9500",
      "come@10200",
      "home,@10600",
      "Sure.@30000",
    ]);
  });
  it("맞댄 머리 낱말 가운데 하나만 1초 넘게 밀려도 다 되돌린다(4차 검토 4S2 · P5 — «모두»가 아니다)", () => {
    const old = [word("come", 10_200), word("home", 10_600)];
    const now = [
      word("come", 10_400),
      word("home", 11_900),
      word("Sure", 30_000),
    ];
    expect(texts(restorePieceEdges(now, old, [piece]))).toEqual([
      "come@10200",
      "home@10600",
      "Sure@30000",
    ]);
  });
  it("잘린 반쪽 낱말을 새 전사가 흘렸으면 옛 쪽 첫 낱말 하나를 건너뛰어 맞추고 그 낱말도 되살린다", () => {
    const old = [word("go", 10_050), word("home", 10_500), word("now", 10_900)];
    const now = [
      word("home", 22_000),
      word("now", 22_400),
      word("Sure", 30_000),
    ];
    expect(texts(restorePieceEdges(now, old, [piece]))).toEqual([
      "go@10050",
      "home@10500",
      "now@10900",
      "Sure@30000",
    ]);
  });
  it("꼬리는 되돌리지 않는다 — 옛 전사가 조각 끝에 몰아 찍은 낱말이 맞다고 볼 근거가 없다", () => {
    const old = [word("see", 39_200), word("you", 39_600)];
    const now = [
      word("Sure", 20_000),
      word("see", 27_000),
      word("you", 27_400),
    ];
    expect(restorePieceEdges(now, old, [piece])).toEqual(now);
  });
  it("1초 안의 차이 · 다른 글 · 머리 폭 밖의 옛 낱말은 건드리지 않는다", () => {
    const near = [word("come", 10_900), word("home", 11_300)];
    expect(
      restorePieceEdges(
        near,
        [word("come", 10_200), word("home", 10_600)],
        [piece],
      ),
    ).toEqual(near);
    const other = [word("Thank", 21_000), word("you", 21_400)];
    expect(
      restorePieceEdges(
        other,
        [word("again", 10_200), word("again", 10_600)],
        [piece],
      ),
    ).toEqual(other);
    const far = [word("come", 21_000)];
    expect(restorePieceEdges(far, [word("come", 13_500)], [piece])).toEqual(
      far,
    );
  });
  it("뒤 조각이 덮은 머리는 이제 머리가 아니라 건너뛴다", () => {
    const old = [word("come", 10_200), word("home", 10_600)];
    const now = [word("come", 21_000), word("home", 21_400)];
    expect(
      restorePieceEdges(now, old, [piece, { startMs: 5_000, endMs: 15_000 }]),
    ).toEqual(now);
  });
  it("끼우기가 조각 머리를 지킨다", () => {
    const merged = mergeRepairedWords(
      [word("come", 10_200), word("home", 10_600), word("again", 20_000)],
      [
        {
          ...piece,
          words: [
            word("come", 21_000),
            word("home", 21_400),
            word("Sure", 30_000),
          ],
        },
      ],
    );
    expect(texts(merged)).toEqual(["come@10200", "home@10600", "Sure@30000"]);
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
