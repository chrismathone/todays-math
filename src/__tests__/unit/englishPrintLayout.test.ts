/**
 * 오늘의 영어 지면 — 쪽 나눔 순수 함수 (D-148 · 25 §5 · 브리프 english-print §1).
 *
 * 영어 지면은 1단이고 장당 문항 수가 정해져 있지 않다(수학 D-28 «장당 2문항»을 안 쓴다).
 * 그래서 문단·문항마다 높이를 재어 **순서대로 채우고 안 들어가면 다음 쪽**으로 넘긴다.
 * 재는 쪽(`useEnglishPages`)과 그리는 쪽(`EnglishPaper`)이 같은 블록 순서를 쓰므로,
 * 블록을 만드는 함수와 채우는 함수를 여기서 잠근다.
 */
import { describe, expect, it } from "vitest";

import {
  ENGLISH_BLOCK_GAP,
  ENGLISH_CONTINUED_HEIGHT,
  ENGLISH_PAGE_SLACK,
  ENGLISH_PARAGRAPH_GAP,
  englishLineCuts,
  englishPaperBlocks,
  packEnglishBlocks,
  splitPassageParagraphs,
} from "@/components/english/print/englishPaperLayout";

const question = {
  type: "주제" as const,
  prompt: "다음 글의 주제로 가장 적절한 것은?",
  options: ["a", "b", "c", "d", "e"],
  answer: "1",
  explanation: "",
  evidence: "Our town",
};

describe("splitPassageParagraphs — 지문을 빈 줄에서 문단으로 나눈다", () => {
  it("빈 줄이 없으면 문단 하나", () => {
    expect(splitPassageParagraphs("One line.\nSecond line.")).toEqual([
      "One line.\nSecond line.",
    ]);
  });

  it("빈 줄(공백만 있는 줄 포함)마다 문단이 갈리고, CRLF 도 같다", () => {
    expect(splitPassageParagraphs("First.\r\n\r\nSecond.\n  \nThird.")).toEqual(
      ["First.", "Second.", "Third."],
    );
  });

  it("비어 있는 지문도 문단 하나로 돌려 블록 순서가 흔들리지 않는다", () => {
    expect(splitPassageParagraphs("   ")).toEqual([""]);
  });
});

describe("englishPaperBlocks — 지문 문단이 먼저, 문항이 뒤", () => {
  it("문단 수 + 문항 수 만큼의 블록을 순서대로 만든다", () => {
    const blocks = englishPaperBlocks({
      passage: "A.\n\nB.",
      questions: [question, question],
    });
    expect(blocks.map((block) => block.kind)).toEqual([
      "passage",
      "passage",
      "question",
      "question",
    ]);
    expect(blocks[0]).toEqual({ kind: "passage", paragraph: 0, text: "A." });
    expect(blocks[3]).toEqual({ kind: "question", index: 1 });
  });
});

describe("packEnglishBlocks — 순서대로 채우고 넘치면 다음 쪽", () => {
  const avail = { first: 1000, cont: 1100 };

  it("다 들어가면 한 쪽", () => {
    const result = packEnglishBlocks({
      blocks: [
        { kind: "passage", height: 300 },
        { kind: "question", height: 200 },
        { kind: "question", height: 200 },
      ],
      avail,
      passageChrome: 40,
    });
    expect(result.pages).toEqual([[0, 1, 2]]);
    expect(result.oversized).toEqual([]);
  });

  it("문항 사이 간격과 지문 상자 여분까지 세어 넘치는 문항을 다음 쪽으로 보낸다", () => {
    // 지문 300 + 상자 40 = 340 · 간격 14 + 문항 300 = 654 · 간격 14 + 문항 300 = 968 (들어간다)
    // · 간격 14 + 문항 40 = 1022 > 988(1000 − 여유 12) → 다음 쪽
    const result = packEnglishBlocks({
      blocks: [
        { kind: "passage", height: 300 },
        { kind: "question", height: 300 },
        { kind: "question", height: 300 },
        { kind: "question", height: 40 },
      ],
      avail,
      passageChrome: 40,
    });
    expect(result.pages).toEqual([[0, 1, 2], [3]]);
    expect(ENGLISH_BLOCK_GAP).toBe(14);
  });

  it("지문 문단이 쪽을 넘으면 상자 여분을 두 쪽 모두에 센다 (이어지는 상자도 테두리·제목이 있다)", () => {
    // 첫 쪽(988): 문단 600 + 여분 40 = 640 · 문단 간격 10 + 문단 400 = 1050 > 988 → 둘째 문단은 다음 쪽
    // 둘째 쪽(1088): 문단 400 + 여분 40 = 440 · 간격 14 + 문항 600 = 1054 (들어간다)
    const result = packEnglishBlocks({
      blocks: [
        { kind: "passage", height: 600 },
        { kind: "passage", height: 400 },
        { kind: "question", height: 600 },
      ],
      avail,
      passageChrome: 40,
    });
    expect(result.pages).toEqual([[0], [1, 2]]);
    expect(ENGLISH_PARAGRAPH_GAP).toBe(10);
  });

  it("한 쪽보다 큰 블록은 혼자 한 쪽을 차지하고 `oversized` 에 적힌다 — 조용히 사라지지 않는다", () => {
    const result = packEnglishBlocks({
      blocks: [
        { kind: "passage", height: 100 },
        { kind: "question", height: 1500 },
        { kind: "question", height: 100 },
      ],
      avail,
      passageChrome: 40,
    });
    expect(result.pages).toEqual([[0], [1], [2]]);
    expect(result.oversized).toEqual([1]);
  });

  it("첫 쪽과 이어지는 쪽의 높이가 다르다 — 머리가 작은 둘째 쪽이 더 많이 담는다", () => {
    const result = packEnglishBlocks({
      blocks: [
        { kind: "question", height: 500 },
        { kind: "question", height: 500 },
        { kind: "question", height: 500 },
        { kind: "question", height: 500 },
        { kind: "question", height: 60 },
      ],
      avail: { first: 1000, cont: 1100 },
      passageChrome: 40,
    });
    // 첫 쪽(988) 500 + 14 + 500 = 1014 > 988 → 하나씩 · 둘째 쪽(1088) 500+14+500 = 1014 ≤ 1088 → 둘
    // 셋째 쪽 500 + 14 + 60 = 574
    expect(result.pages).toEqual([[0], [1, 2], [3, 4]]);
  });

  it("블록이 없어도 빈 쪽 하나는 돌려준다 (지면은 늘 최소 한 장)", () => {
    expect(
      packEnglishBlocks({ blocks: [], avail, passageChrome: 0 }).pages,
    ).toEqual([[]]);
  });

  it("본문 높이에서 여유 12px 를 빼고 채운다 — 딱 맞는 블록은 다음 쪽으로 (리드 검토 D2)", () => {
    expect(ENGLISH_PAGE_SLACK).toBe(12);
    // 500 + 14 + 486 = 1000 = 본문 그대로 → 여유를 빼면 988 을 넘어 다음 쪽
    expect(
      packEnglishBlocks({
        blocks: [
          { kind: "question", height: 500 },
          { kind: "question", height: 486 },
        ],
        avail,
        passageChrome: 0,
      }).pages,
    ).toEqual([[0], [1]]);
    // 500 + 14 + 474 = 988 = 여유를 뺀 딱 그 높이 → 한 쪽
    expect(
      packEnglishBlocks({
        blocks: [
          { kind: "question", height: 500 },
          { kind: "question", height: 474 },
        ],
        avail,
        passageChrome: 0,
      }).pages,
    ).toEqual([[0, 1]]);
  });
});

describe("packEnglishBlocks — 끊을 자리를 주면 한 쪽보다 긴 블록을 이어 싣는다 (주간 오답)", () => {
  const avail = { first: 912, cont: 1012 }; // 여유 12 를 빼면 900 · 1000
  const lines = (count: number) =>
    Array.from({ length: count }, (_, line) => ({ at: (line + 1) * 100 }));

  it("들어가는 마지막 줄까지 싣고 나머지를 다음 쪽에 — 이어진 쪽은 표시 줄의 높이도 센다", () => {
    const { pages, cuts, oversized } = packEnglishBlocks({
      blocks: [
        { kind: "question", height: 2_400, cuts: lines(24) },
        { kind: "question", height: 300 },
      ],
      avail,
      passageChrome: 0,
    });
    // 첫 쪽 900 → 다음 쪽은 1000 − 표시 줄 22 = 978 → 900 더 → 남은 600 + 22 + 간격 14 + 300 = 936
    expect(pages).toEqual([[0], [0], [0, 1]]);
    expect(cuts).toEqual({ 0: [900, 1_800] });
    expect(oversized).toEqual([]);
    expect(ENGLISH_CONTINUED_HEIGHT).toBe(22);
  });

  it("긴 지문 문단도 같은 규칙이고, 쪽마다 지문 상자의 여분을 센다", () => {
    const { pages, cuts } = packEnglishBlocks({
      blocks: [
        { kind: "passage", height: 1_200, cuts: lines(12) },
        { kind: "question", height: 400 },
      ],
      avail,
      passageChrome: 46,
    });
    // 첫 쪽 900 − 46 = 854 → 800 · 남은 400 + 46 + 14 + 400 = 860
    expect(pages).toEqual([[0], [0, 1]]);
    expect(cuts).toEqual({ 0: [800] });
  });

  it("정답 상자의 위에서 끊어 상자가 다음 쪽에 통째로 들면 거기서 끊는다", () => {
    const cuts = [...lines(5), { at: 600, whole: true }, ...lines(11).slice(6)];
    expect(
      packEnglishBlocks({
        blocks: [{ kind: "question", height: 1_100, cuts }],
        avail,
        passageChrome: 0,
      }).cuts,
    ).toEqual({ 0: [600] });
    // 상자가 한 쪽보다 길면 상자를 옮겨도 또 끊긴다 — 실을 수 있는 데까지 싣는다
    expect(
      packEnglishBlocks({
        blocks: [
          {
            kind: "question",
            height: 2_000,
            cuts: [{ at: 600, whole: true }, ...lines(19).slice(6)],
          },
        ],
        avail,
        passageChrome: 0,
      }).cuts,
    ).toEqual({ 0: [900, 1_800] });
  });

  it("🔴 머리가 큰 첫 쪽에만 안 드는 문항은 끊지 않고 다음 쪽에 통째로 싣는다", () => {
    const { pages, cuts, oversized } = packEnglishBlocks({
      blocks: [{ kind: "question", height: 950, cuts: lines(9) }],
      avail,
      passageChrome: 0,
    });
    expect(pages).toEqual([[], [0]]);
    expect(cuts).toEqual({});
    expect(oversized).toEqual([]);
  });

  it("끊을 자리가 하나도 안 들면 지어내지 않고 `oversized` 로 알린다", () => {
    const { pages, cuts, oversized } = packEnglishBlocks({
      blocks: [{ kind: "question", height: 1_500, cuts: [{ at: 1_200 }] }],
      avail,
      passageChrome: 0,
    });
    expect(pages).toEqual([[0]]);
    expect(cuts).toEqual({});
    expect(oversized).toEqual([0]);
  });

  it("끊을 자리는 글줄 사이다 — 겹친 줄(번호와 발문 · 이름표와 글)은 한 줄로 보고, 상자의 위가 먼저다", () => {
    expect(
      englishLineCuts(
        [
          [0, 20],
          [2, 18],
          [30, 50],
          [80, 100],
        ],
        60,
      ),
    ).toEqual([{ at: 25 }, { at: 60, whole: true }]);
    expect(englishLineCuts([[0, 20]])).toEqual([]);
  });
});

describe("englishPaperBlocks — 묶음을 주면 그 묶음의 블록만 (D-151 · 25 §12.11)", () => {
  const set = {
    passage: "A.\n\nB.",
    questions: [question, question, question, question],
  };

  it("변형 묶음: 지문 문단 없이 그 문항만 — 문항 번호는 세트의 번호 그대로", () => {
    expect(
      englishPaperBlocks(set, { questions: [3, 1], passage: false }),
    ).toEqual([
      { kind: "question", index: 1 },
      { kind: "question", index: 3 },
    ]);
  });

  it("독해 묶음: 지문 문단이 먼저, 그 묶음의 문항이 뒤", () => {
    expect(
      englishPaperBlocks(set, { questions: [0, 2], passage: true }).map(
        (block) => (block.kind === "passage" ? "p" : block.index),
      ),
    ).toEqual(["p", "p", 0, 2]);
  });

  it("세트에 없는 번호는 버린다 — 빈 문항 블록이 서지 않는다", () => {
    expect(
      englishPaperBlocks(set, { questions: [2, 9, -1], passage: false }),
    ).toEqual([{ kind: "question", index: 2 }]);
  });
});
