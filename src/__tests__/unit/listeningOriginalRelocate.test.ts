// @vitest-environment node
/**
 * 원본 연습 세트(D-166) — 사람 확인 문장을 «새 근거»로만 옮긴다. 앞 닻 끝 ~ 뒤 닻 시작 사이의 말소리 구간을 새로
 * 전사한 낱말로, 지금 맞춤 기준(`alignScriptToWords`) 그대로 다시 맞춰 «aligned» 일 때만 그 자리로 옮긴다.
 * 🔴 글은 모두 지어낸 것이다.
 */
import { describe, expect, it } from "vitest";
import {
  relocateRun,
  relocationOverrides,
  relocationRuns,
  speechSpans,
  uncoveredSpans,
  type RelocationRun,
} from "@/lib/english/listening/originalRelocate";
import {
  applySentenceOverrides,
  sentenceAlignFlags,
  textSha256,
} from "@/lib/english/listening/originalSet";

const sentence = (
  index: number,
  en: string,
  startMs: number,
  endMs: number,
  status: "aligned" | "review" | "unaligned" = "aligned",
) => ({
  index,
  speaker: index % 2 ? "M" : "W",
  en,
  startMs,
  endMs,
  status,
  usableSpan: true,
  matchedTokens: 3,
  totalTokens: 3,
});
/** 낱말마다 250ms. */
const spoken = (text: string, startMs: number) =>
  text.split(" ").map((word, k) => ({
    text: word,
    startMs: startMs + k * 250,
    endMs: startMs + k * 250 + 230,
  }));

describe("문장 확인 까닭 — 다리와 옮기기가 같은 판정", () => {
  it("앞 문장과 6초 넘게 떨어지면 long_gap · 맞춤 상태가 aligned 가 아니면 그 상태", () => {
    expect(
      sentenceAlignFlags([
        sentence(0, "a b c", 0, 1000),
        sentence(1, "a b c", 7_001, 8_000),
        sentence(2, "a b c", 8_100, 9_000, "review"),
        sentence(3, "a b c", 9_100, 9_500, "unaligned"),
        sentence(4, "a b c", 15_500, 16_000),
      ]),
    ).toEqual([
      { index: 1, reason: "long_gap", gapMs: 6_001 },
      { index: 2, reason: "sentence_review" },
      { index: 3, reason: "sentence_unaligned" },
    ]);
  });
});

describe("고친 문장", () => {
  it("시각을 고친 문장은 긴 틈이 그대로여도 다시 내지 않는다 — 상태 까닭은 그대로 본다 · 화자만 고친 문장은 긴 틈도 낸다(2차 검토 2S1)", () => {
    const override = { by: "relocate-flagged", at: "2026-12-11", timed: true };
    expect(
      sentenceAlignFlags([
        sentence(0, "a b c", 0, 1000),
        {
          ...sentence(1, "a b c", 9_000, 10_000),
          override: { ...override, timed: false },
        },
      ]),
    ).toEqual([{ index: 1, reason: "long_gap", gapMs: 8_000 }]);
    expect(
      sentenceAlignFlags([
        sentence(0, "a b c", 0, 1000),
        { ...sentence(1, "a b c", 9_000, 10_000), override },
        { ...sentence(2, "a b c", 17_000, 18_000, "review"), override },
      ]),
    ).toEqual([{ index: 2, reason: "sentence_review" }]);
  });
});

describe("옮길 묶음 고르기", () => {
  const questions = [
    {
      number: 8,
      promptKo: "",
      shared: null,
      sentences: [
        sentence(0, "We should leave right now.", 534_000, 536_900),
        sentence(1, "Hold on, I will ask Ben.", 562_450, 563_380),
      ],
    },
    {
      number: 9,
      promptKo: "",
      shared: null,
      sentences: [
        sentence(0, "Dad, where is the blue van?", 575_000, 577_500),
        sentence(1, "I lost my key again.", 577_600, 579_000, "unaligned"),
        sentence(2, "Wait, I will look.", 579_100, 580_000, "review"),
        sentence(3, "Thanks a lot, Mom.", 580_100, 581_000),
      ],
    },
    {
      number: 19,
      promptKo: "",
      shared: { from: 19, to: 20 },
      sentences: [
        sentence(0, "Hello and welcome, everyone.", 900_000, 902_000),
      ],
    },
    {
      number: 20,
      promptKo: "",
      shared: { from: 19, to: 20 },
      sentences: [
        sentence(0, "Hello and welcome, everyone.", 900_000, 902_000),
      ],
    },
  ];

  it("이어진 확인 문장을 한 묶음으로 · 앞뒤 닻(다른 문항이어도) · 그 사이 틈", () => {
    const runs = relocationRuns(questions, 1_000_000);
    expect(
      runs.map((run) => ({
        flagged: run.flagged.map((f) => [f.number, f.index, f.reasons]),
        previous: run.previous && [run.previous.number, run.previous.index],
        next: run.next && [run.next.number, run.next.index],
        gap: run.gap,
      })),
    ).toEqual([
      {
        flagged: [[8, 1, ["long_gap"]]],
        previous: [8, 0],
        next: [9, 0],
        gap: { startMs: 536_900, endMs: 575_000 },
      },
      {
        flagged: [
          [9, 1, ["sentence_unaligned"]],
          [9, 2, ["sentence_review"]],
        ],
        previous: [9, 0],
        next: [9, 3],
        gap: { startMs: 577_500, endMs: 580_100 },
      },
    ]);
  });
  it("묶음 지문은 앞 문항 한 벌만 시간줄에 둔다 — 둘째 문항의 같은 확인 문장으로 묶음을 또 만들지 않는다(2차 검토 2S4)", () => {
    const shared = (number: number) => ({
      number,
      promptKo: "",
      shared: { from: 19, to: 20 },
      sentences: [
        sentence(0, "Hello and welcome, everyone.", 900_000, 902_000),
        sentence(1, "Today we talk about rain.", 902_100, 904_000, "review"),
        sentence(2, "Thank you for listening.", 904_100, 906_000),
      ],
    });
    const runs = relocationRuns([shared(19), shared(20)], 1_000_000);
    expect(
      runs.map((run) => run.flagged.map((f) => [f.number, f.index])),
    ).toEqual([[[19, 1]]]);
    expect(runs[0].next).toMatchObject({ number: 19, index: 2 });
  });
});

describe("말소리 구간", () => {
  it("틈에서 쉼을 뺀 자리 · 앞뒤 여유 · 틈 안으로 · 너무 짧은 것은 버린다", () => {
    expect(
      speechSpans({ startMs: 10_000, endMs: 20_000 }, [
        { startMs: 9_000, endMs: 10_500 },
        { startMs: 11_200, endMs: 15_000 },
        { startMs: 15_100, endMs: 15_600 },
        { startMs: 16_000, endMs: 21_000 },
      ]),
    ).toEqual([
      { startMs: 10_250, endMs: 11_450 },
      { startMs: 15_350, endMs: 16_250 },
    ]);
  });
  it("쉼이 없으면 틈 전체 · 틈이 없으면 빈 목록", () => {
    expect(speechSpans({ startMs: 0, endMs: 3_000 }, [])).toEqual([
      { startMs: 0, endMs: 3_000 },
    ]);
    expect(speechSpans({ startMs: 5_000, endMs: 5_000 }, [])).toEqual([]);
  });
});

describe("새 낱말로 다시 맞추기", () => {
  const previous = {
    number: 8,
    ...sentence(0, "We should leave right now.", 534_000, 536_900),
  };
  const next = {
    number: 9,
    ...sentence(0, "Dad, where is the blue van?", 575_000, 577_500),
  };
  const flagged = {
    number: 8,
    ...sentence(1, "Hold on, I will ask Ben.", 562_450, 563_380),
    reasons: ["long_gap" as const],
  };
  const run: RelocationRun = {
    flagged: [flagged],
    previous,
    next,
    gap: { startMs: 536_900, endMs: 575_000 },
  };
  const oldWords = [
    ...spoken("We should leave right now", 534_250),
    // 쉼 동안 지어낸 전사 — 옛 전사에만 있다.
    ...spoken("Hold on Ben", 562_700),
    ...spoken("Dad where is the blue van", 575_250),
  ];

  it("새 전사가 대본과 맞으면 그 자리로 옮긴다 — 닻 사이로 묶는다", () => {
    const newWords = [
      ...spoken("Hold on I will ask Ben", 537_300),
      ...spoken("Number nine listen to the conversation", 568_000),
    ];
    const [outcome] = relocateRun(run, oldWords, newWords);
    expect(outcome).toMatchObject({
      number: 8,
      index: 1,
      outcome: "moved",
      before: { startMs: 562_450, endMs: 563_380, status: "aligned" },
    });
    expect(outcome.after!.startMs).toBeGreaterThanOrEqual(536_900);
    expect(outcome.after!.startMs).toBeLessThanOrEqual(537_300);
    expect(outcome.after!.endMs).toBeGreaterThanOrEqual(538_730);
    expect(outcome.after!.endMs).toBeLessThan(540_000);
    expect(outcome.after!.matchedTokens).toBe(6);
    // 새 전사의 첫 · 끝 낱말 시각 — 다리가 문항 가장자리를 자를 때 쓴다.
    expect(outcome.after).toMatchObject({
      firstWordMs: 537_300,
      lastWordMs: 537_300 + 5 * 250 + 230,
    });
  });

  it("앞 닻 끝 바로 뒤에서 말이 시작해도 옮긴 시작은 앞 닻 끝 앞으로 가지 않는다(2차 검토 2S4)", () => {
    const [outcome] = relocateRun(
      run,
      oldWords,
      spoken("Hold on I will ask Ben", 536_950),
    );
    expect(outcome.outcome).toBe("moved");
    // 맞춤은 앞 여유 0.25초를 붙여 536,700 에서 시작하려 한다 — 앞 닻(문항 8 첫 문장) 안이다.
    expect(outcome.after!.startMs).toBe(536_900);
  });
  it("뒤 닻 시작 바로 앞에서 말이 끝나도 옮긴 끝은 뒤 닻 시작 뒤로 가지 않는다(2차 검토 2S4)", () => {
    const words = spoken("Hold on I will ask Ben", 573_500);
    expect(words.at(-1)!.endMs).toBe(574_980);
    const [outcome] = relocateRun(run, oldWords, words);
    expect(outcome.outcome).toBe("moved");
    expect(outcome.after!.endMs).toBe(575_000);
  });
  it("문장 낱말이 하나도 같은 글로 없으면(비슷한 글로만 맞으면) 옮기지 않는다(2차 검토 2S4)", () => {
    const [outcome] = relocateRun(
      {
        ...run,
        flagged: [
          {
            number: 8,
            ...sentence(1, "Please bring those books.", 562_450, 563_380),
            reasons: ["long_gap"],
          },
        ],
      },
      oldWords,
      spoken("Pleas brings these book", 537_300),
    );
    expect(outcome).toMatchObject({ outcome: "kept", why: "stretched" });
  });
  it("닻 사이로 묶은 구간이 200ms 아래면 옮기지 않는다(2차 검토 2S4)", () => {
    const [outcome] = relocateRun(
      {
        previous: {
          number: 3,
          ...sentence(0, "Good morning to you all.", 8_000, 9_800),
        },
        next: {
          number: 3,
          ...sentence(2, "See you later then, okay.", 9_950, 11_500),
        },
        flagged: [
          {
            number: 3,
            ...sentence(1, "Yes.", 9_800, 9_950, "unaligned"),
            reasons: ["sentence_unaligned"],
          },
        ],
        gap: { startMs: 9_800, endMs: 9_950 },
      },
      [
        ...spoken("Good morning to you all", 8_250),
        ...spoken("See you later then okay", 10_200),
      ],
      [{ text: "yes", startMs: 9_810, endMs: 9_940 }],
    );
    expect(outcome).toMatchObject({ outcome: "kept", why: "too_short" });
  });

  it("새 전사가 대본과 안 맞으면 옮기지 않는다", () => {
    const [outcome] = relocateRun(
      run,
      oldWords,
      spoken("Thank you for watching", 560_000),
    );
    expect(outcome).toMatchObject({ outcome: "kept", why: "not_aligned" });
    expect(outcome.after).toBeUndefined();
  });

  it("틈 안의 옛 전사 낱말은 근거로 쓰지 않는다 — 옛 전사에 문장이 통째로 있어도", () => {
    const [outcome] = relocateRun(
      run,
      [
        ...spoken("We should leave right now", 534_250),
        ...spoken("Hold on I will ask Ben", 562_700),
        ...spoken("Dad where is the blue van", 575_250),
      ],
      spoken("Thank you for watching", 560_000),
    );
    expect(outcome).toMatchObject({ outcome: "kept", why: "not_aligned" });
  });

  describe("옮긴 자리는 새 전사가 대야 한다 — 옛 전사 찌꺼기가 끝을 끌지 못한다", () => {
    const short: RelocationRun = {
      previous,
      next: { ...next, startMs: 575_000 },
      flagged: [
        {
          number: 8,
          ...sentence(1, "Hold on, Ben.", 562_450, 575_000),
          reasons: ["long_gap"],
        },
      ],
      gap: { startMs: 536_900, endMs: 575_000 },
    };
    const zero = (text: string, at: number) => ({
      text,
      startMs: at,
      endMs: at,
    });
    const fresh = [
      ...spoken("Hold on Ben", 537_300),
      ...spoken("Thanks for watching", 570_000),
    ];

    it("닻 경계의 길이 0 옛 낱말은 닻 낱말로 쓰지 않는다", () => {
      const [outcome] = relocateRun(
        short,
        [
          ...spoken("We should leave right now", 534_250),
          zero("on", 575_000),
          zero("Ben", 575_000),
          zero("Dad", 575_000),
          ...spoken("where is the blue van", 575_500),
        ],
        fresh,
      );
      expect(outcome.outcome).toBe("moved");
      expect(outcome.after!.endMs).toBeLessThan(540_000);
    });

    it("앞 닻 경계의 길이 0 옛 낱말도 닻 낱말로 쓰지 않는다(2차 검토 2S4)", () => {
      const [outcome] = relocateRun(
        {
          ...short,
          gap: { startMs: 536_900, endMs: 575_000 },
        },
        [
          ...spoken("We should leave right now", 534_250),
          // 옮기려는 문장의 옛 찌꺼기가 앞 닻 끝(틈 시작)에 길이 0 으로 붙어 있다.
          zero("Hold", 536_900),
          zero("on", 536_900),
          zero("Ben", 536_900),
          ...spoken("Dad where is the blue van", 575_250),
        ],
        [
          ...spoken("Hold on Benny", 537_300),
          ...spoken("Thanks for watching", 570_000),
        ],
      );
      expect(outcome.outcome).toBe("moved");
      expect(outcome.after!.startMs).toBe(537_050);
    });

    it("닻 안의 옛 낱말이 문장 끝을 끌어 늘리면 옮기지 않는다", () => {
      const [outcome] = relocateRun(
        {
          ...short,
          next: { ...next, startMs: 574_000 },
          gap: { startMs: 536_900, endMs: 574_000 },
        },
        [
          ...spoken("We should leave right now", 534_250),
          ...spoken("on Ben", 574_000),
          ...spoken("Dad where is the blue van", 575_250),
        ],
        fresh,
      );
      expect(outcome).toMatchObject({ outcome: "kept", why: "stretched" });
    });
  });

  it("앞 닻이 새 맞춤에서 안 맞으면(근거의 앞뒤가 안 서면) 옮기지 않는다", () => {
    const [outcome] = relocateRun(
      run,
      oldWords.filter((word) => word.startMs > 540_000),
      spoken("Hold on I will ask Ben", 537_300),
    );
    expect(outcome).toMatchObject({
      outcome: "kept",
      why: "anchor_not_aligned",
    });
  });

  it("제자리에서 맞으면 «자리 확인» — 0.5초 안에서 구간을 다듬고 aligned 로", () => {
    const inPlace: RelocationRun = {
      ...run,
      flagged: [
        {
          ...flagged,
          startMs: 537_000,
          endMs: 539_000,
          status: "review",
          reasons: ["sentence_review"],
        },
      ],
    };
    const [outcome] = relocateRun(
      inPlace,
      oldWords,
      spoken("Hold on I will ask Ben", 537_300),
    );
    expect(outcome.outcome).toBe("confirmed");
    expect(outcome.after).toBeDefined();
  });

  it("묶음 안에서 하나만 옮겨져 차례가 어긋나면 묶음 전체를 옮기지 않는다", () => {
    const pair: RelocationRun = {
      previous: {
        number: 3,
        ...sentence(0, "Good morning to you all.", 8_000, 9_800),
      },
      next: {
        number: 3,
        ...sentence(3, "See you later then, okay.", 20_000, 21_500),
      },
      flagged: [
        {
          number: 3,
          ...sentence(1, "The red bag is mine.", 10_000, 15_000, "unaligned"),
          reasons: ["sentence_unaligned"],
        },
        {
          number: 3,
          ...sentence(2, "The blue cap is yours.", 15_000, 20_000, "unaligned"),
          reasons: ["sentence_unaligned"],
        },
      ],
      gap: { startMs: 9_800, endMs: 20_000 },
    };
    const outcomes = relocateRun(
      pair,
      [
        ...spoken("Good morning to you all", 8_250),
        ...spoken("See you later then okay", 20_250),
      ],
      spoken("The blue cap is yours", 10_500),
    );
    expect(outcomes.map((o) => [o.index, o.outcome, o.why])).toEqual([
      [1, "kept", "order"],
      [2, "kept", "order"],
    ]);
  });
});

describe("옮긴 것을 고침으로", () => {
  it("옮김 · 제자리 확인만 고침으로 — 영어 sha256 · 옮기기 전 구간 · 묶음 지문은 앞 문항 번호로 두 문항 모두에", () => {
    const questions = [19, 20].map((number) => ({
      number,
      promptKo: "",
      shared: { from: 19, to: 20 },
      sentences: [
        sentence(0, "Hello and welcome, everyone.", 900_000, 902_000),
        sentence(1, "Please sit down now.", 930_000, 931_000),
      ],
    }));
    const overrides = relocationOverrides(
      questions,
      [
        {
          number: 19,
          index: 1,
          reasons: ["long_gap"],
          outcome: "moved",
          before: { startMs: 930_000, endMs: 931_000, status: "aligned" },
          after: {
            startMs: 902_100,
            endMs: 903_400,
            matchedTokens: 4,
            totalTokens: 4,
            firstWordMs: 902_350,
            lastWordMs: 903_050,
          },
        },
        {
          number: 19,
          index: 0,
          reasons: ["sentence_review"],
          outcome: "kept",
          why: "not_aligned",
          before: { startMs: 900_000, endMs: 902_000, status: "review" },
        },
      ],
      { at: "2026-12-11" },
    );
    expect(overrides).toEqual([
      {
        number: 19,
        index: 1,
        enSha256: textSha256("Please sit down now."),
        startMs: 902_100,
        endMs: 903_400,
        by: "relocate-flagged",
        at: "2026-12-11",
        note: "moved",
        from: { startMs: 930_000, endMs: 931_000 },
        firstWordMs: 902_350,
        lastWordMs: 903_050,
      },
    ]);
    const applied = applySentenceOverrides(questions, overrides);
    for (const question of applied.questions)
      expect(question.sentences[1]).toMatchObject({
        startMs: 902_100,
        endMs: 903_400,
        status: "aligned",
        firstWordMs: 902_350,
        lastWordMs: 903_050,
      });
    expect(questions[1].sentences[1].startMs).toBe(930_000);
    expect(applied.closed.map((c) => [c.number, c.index, c.reason])).toEqual([
      [19, 1, "long_gap"],
      [20, 1, "long_gap"],
    ]);
  });
});

describe("받아 둔 전사로 덮이는가", () => {
  it("이미 전사한 구간 안(여유 0.3초)의 말소리 구간만 덮인다", () => {
    expect(
      uncoveredSpans(
        [
          { startMs: 1_000, endMs: 2_000 },
          { startMs: 4_800, endMs: 6_100 },
          { startMs: 9_000, endMs: 9_500 },
        ],
        [
          { startMs: 800, endMs: 2_500 },
          { startMs: 5_000, endMs: 6_000 },
        ],
      ),
    ).toEqual([{ startMs: 9_000, endMs: 9_500 }]);
  });
});
