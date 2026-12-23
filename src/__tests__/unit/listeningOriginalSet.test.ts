// @vitest-environment node
/**
 * 원본 연습 세트(D-166) 다리 — 맞춤 결과(`align-round.mts` 의 questions.json) · 정답 · 문제지 보기 · 번역을
 * 계약(`listeningPracticeSetSchema`) 세트로 옮기고, 사람이 볼 것을 목록으로 낸다.
 * 🔴 글은 모두 지어낸 것이다 — 원본 대본 · 발문 · 번역을 시험에 넣지 않는다.
 */
import { describe, expect, it } from "vitest";
import { listeningPracticeSetSchema } from "@/contracts/listeningPractice.contract";
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";
import {
  buildOriginalPracticeSet,
  classifyNationalListeningType,
  originalPracticeUuid,
  originalSetFileName,
  stemNeedsFigure,
  textSha256,
  type OriginalAlignedQuestion,
  type OriginalRoundInput,
} from "@/lib/english/listening/originalSet";

const line = (
  index: number,
  speaker: string,
  en: string,
  startMs: number,
  endMs: number,
  status: "aligned" | "review" | "unaligned" = "aligned",
) => ({
  index,
  speaker,
  en,
  startMs,
  endMs,
  status,
  usableSpan: endMs - startMs >= 200,
  matchedTokens: 3,
  totalTokens: 3,
});
const textChoices = (...texts: string[]) =>
  texts.map((text) => ({ kind: "text" as const, text }));
const image = (key: string) => ({ key, width: 120, height: 90 });
/** 번역을 그 영어 문장에 묶는다(`seal-translations.mts` 와 같은 일). */
const seal = (
  ko: Record<string, string>,
  questions: readonly OriginalAlignedQuestion[],
) => {
  const en = new Map(
    questions
      .filter((q) => !q.shared || q.shared.from === q.number)
      .flatMap((q) =>
        q.sentences.map((s, i): [string, string] => [`${q.number}:${i}`, s.en]),
      ),
  );
  return Object.fromEntries(
    Object.entries(ko).map(([key, value]) => [
      key,
      { ko: value, enSha256: textSha256(en.get(key) ?? "") },
    ]),
  );
};
const KO = {
  "1:0": "어느 색을 원하니?",
  "1:1": "초록색으로 줄래.",
  "2:0": "1번.",
  "2:1": "점심 뒤에 구름이 몰려옵니다.",
  "2:2": "얇은 겉옷을 챙기세요.",
  "19:0": "강변 산책길에 오신 것을 환영합니다.",
  "19:1": "길을 벗어나지 마세요.",
};

function round(
  overrides: Partial<OriginalRoundInput> = {},
): OriginalRoundInput {
  const input: OriginalRoundInput = {
    grade: "middle2",
    year: 2026,
    round: 2,
    audioSha256: "a".repeat(64),
    durationMs: 600_000,
    questions: [
      {
        number: 1,
        promptKo: "짧은 대화 뒤 두 사람이 구입할 물건을 고르시오.",
        shared: null,
        sentences: [
          line(0, "W", "Which color do you want?", 10_000, 11_500),
          line(1, "M", "The green one, please.", 12_000, 13_400),
        ],
      },
      {
        number: 2,
        promptKo: "들은 뒤 모레 하늘 그림을 고르시오.",
        shared: null,
        sentences: [
          line(0, "M", "Number One.", 40_000, 40_900),
          line(
            1,
            "M",
            "Clouds will roll in after lunch.",
            41_000,
            43_000,
            "review",
          ),
          line(2, "M", "Bring a light coat.", 43_200, 44_300, "unaligned"),
        ],
      },
      {
        number: 19,
        promptKo: "이어서 두 물음에 답하시오.",
        shared: { from: 19, to: 20 },
        sentences: [
          line(0, "W", "Welcome to the river walk.", 500_000, 502_000),
          line(1, "W", "Stay on the path.", 502_100, 502_200),
        ],
      },
      {
        number: 20,
        promptKo: "이어서 두 물음에 답하시오. 방송을 모두 마치겠습니다.",
        shared: { from: 19, to: 20 },
        sentences: [
          line(0, "W", "Welcome to the river walk.", 500_000, 502_000),
          line(1, "W", "Stay on the path.", 502_100, 502_200),
        ],
      },
    ],
    answers: { 1: 2, 2: 5, 19: 1, 20: 3 },
    paper: {
      1: {
        choices: textChoices("빨강", "초록", "노랑", "파랑", "보라"),
        notes: [],
      },
      2: {
        choices: [1, 2, 3, 4, 5].map((k) => ({
          kind: "image" as const,
          image: image(`2026-2/middle2/q02-c${k}.png`),
        })),
        pictureChoices: true,
        notes: [],
      },
      19: { choices: textChoices("강", "산", "들", "바다", "숲"), notes: [] },
      20: { choices: textChoices("가", "나", "다", "라", "마"), notes: [] },
    },
    translations: {},
    ...overrides,
  };
  return overrides.translations
    ? input
    : { ...input, translations: seal(KO, input.questions) };
}

describe("원본 연습 세트 다리", () => {
  it("계약을 지나는 원본 세트를 만든다 — 원본 · D-166 승인 · 학년 · 연도 · 회 · 정답 · 번역", () => {
    const result = buildOriginalPracticeSet(round());
    expect(result.issues).toEqual([]);
    expect(result.parsed).toBe(true);
    const set = listeningPracticeSetSchema.parse(result.set);
    expect(set).toMatchObject({
      grade: "middle2",
      year: 2026,
      round: 2,
      kind: "original",
      approval: LISTENING_SOURCE_APPROVAL_D166,
    });
    expect(set.items.map((i) => [i.number, i.answer, i.type])).toEqual([
      [1, 2, "detail"],
      [2, 5, "visual"],
      [19, 1, "unknown"],
      [20, 3, "unknown"],
    ]);
    expect(set.items[0]).toMatchObject({
      stemKo: "짧은 대화 뒤 두 사람이 구입할 물건을 고르시오.",
      audio: { startMs: 10_000, endMs: 13_400 },
      sentences: [
        {
          index: 0,
          speaker: "W",
          ko: "어느 색을 원하니?",
          startMs: 10_000,
          endMs: 11_500,
        },
        {
          index: 1,
          speaker: "M",
          ko: "초록색으로 줄래.",
          startMs: 12_000,
          endMs: 13_400,
        },
      ],
    });
  });

  it("ID 는 회차 · 문항으로 정해지고(다시 만들어도 같다) 음원 ID 는 음원 지문으로 정해진다", () => {
    const a = listeningPracticeSetSchema.parse(
      buildOriginalPracticeSet(round()).set,
    );
    const b = listeningPracticeSetSchema.parse(
      buildOriginalPracticeSet(round()).set,
    );
    expect(a.setId).toBe(b.setId);
    expect(a.items.map((i) => i.itemId)).toEqual(b.items.map((i) => i.itemId));
    expect(new Set(a.items.map((i) => i.itemId)).size).toBe(4);
    expect(a.items[0].audio.assetId).toBe(
      originalPracticeUuid(`audio:${"a".repeat(64)}`),
    );
    const other = listeningPracticeSetSchema.parse(
      buildOriginalPracticeSet(round({ round: 1 })).set,
    );
    expect(other.setId).not.toBe(a.setId);
  });

  it.each([
    ["학년만", { grade: "middle3" as const }],
    ["연도만", { year: 2025 as const }],
    ["회만", { round: 1 as const }],
  ])("%s 달라도 setId · itemId 가 모두 다르다", (_, other) => {
    const ids = (input: OriginalRoundInput) => {
      const set = listeningPracticeSetSchema.parse(
        buildOriginalPracticeSet(input).set,
      );
      return [set.setId, ...set.items.map((i) => i.itemId)];
    };
    const a = ids(round());
    const b = ids(round(other));
    expect(b.filter((id) => a.includes(id))).toEqual([]);
  });

  it("묶음 지문은 두 문항이 같은 문장 · 앞 문항 번호의 번역을 쓴다", () => {
    const set = listeningPracticeSetSchema.parse(
      buildOriginalPracticeSet(round()).set,
    );
    const [nineteen, twenty] = set.items.slice(2);
    expect(twenty.sentences.map((s) => s.ko)).toEqual(
      nineteen.sentences.map((s) => s.ko),
    );
    expect(twenty.audio).toEqual(nineteen.audio);
  });

  it("자동으로 고치는 것: 번호 안내 화자를 N 으로 · 짧은 구간을 이웃과 안 겹치게 200ms 로 넓힌다", () => {
    const result = buildOriginalPracticeSet(round());
    const set = listeningPracticeSetSchema.parse(result.set);
    expect(set.items[1].sentences[0].speaker).toBe("N");
    // 19번 문장 1 은 100ms — 뒤가 비어 있어 끝을 늘린다.
    expect(set.items[2].sentences[1]).toMatchObject({
      startMs: 502_100,
      endMs: 502_300,
    });
    expect(result.fixes).toEqual([
      { number: 2, index: 0, fix: "narrator_label" },
      { number: 19, index: 1, fix: "widened_span" },
      { number: 20, index: 1, fix: "widened_span" },
      { number: 20, fix: "trimmed_prompt" },
    ]);
  });

  it("발문은 마지막 «시오.» 까지만 — 뒤에 붙은 맺음 안내를 잘라 낸다", () => {
    const set = listeningPracticeSetSchema.parse(
      buildOriginalPracticeSet(round()).set,
    );
    expect(set.items[3].stemKo).toBe("이어서 두 물음에 답하시오.");
  });

  it("넓힐 자리가 없는 짧은 구간 · review · unaligned 문장은 사람 확인 목록에 낸다(세트에는 둔다)", () => {
    const base = round();
    base.questions[0].sentences[1] = line(
      1,
      "M",
      "The green one, please.",
      11_500,
      11_600,
    );
    base.questions[0].sentences.push(line(2, "W", "Got it.", 11_650, 12_000));
    base.translations["1:2"] = {
      ko: "알았어.",
      enSha256: textSha256("Got it."),
    };
    const result = buildOriginalPracticeSet(base);
    expect(result.parsed).toBe(true);
    expect(result.review).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ number: 1, index: 1, reason: "short_span" }),
        expect.objectContaining({
          number: 2,
          index: 1,
          reason: "sentence_review",
        }),
        expect.objectContaining({
          number: 2,
          index: 2,
          reason: "sentence_unaligned",
        }),
      ]),
    );
    expect(result.review.filter((r) => r.reason === "short_span")).toHaveLength(
      1,
    );
  });

  it("문항 안에서 앞 문장과 6초 넘게 떨어진 문장은 사람 확인 목록에 낸다(옮기지 않는다)", () => {
    const base = round();
    base.questions[0].sentences[1] = line(
      1,
      "M",
      "The green one, please.",
      18_000,
      19_400,
    );
    const result = buildOriginalPracticeSet(base);
    expect(result.parsed).toBe(true);
    expect(result.review.filter((r) => r.number <= 2)).toEqual([
      expect.objectContaining({
        number: 1,
        index: 1,
        reason: "long_gap",
        gapMs: 6_500,
      }),
      expect.objectContaining({
        number: 2,
        index: 1,
        reason: "sentence_review",
      }),
      expect.objectContaining({
        number: 2,
        index: 2,
        reason: "sentence_unaligned",
      }),
    ]);
    const set = listeningPracticeSetSchema.parse(result.set);
    expect(set.items[0].sentences[1]).toMatchObject({
      startMs: 18_000,
      endMs: 19_400,
    });
    // 6초 딱이면 내지 않는다.
    base.questions[0].sentences[1] = line(
      1,
      "M",
      "The green one, please.",
      17_500,
      19_400,
    );
    expect(
      buildOriginalPracticeSet(base).review.filter(
        (r) => r.reason === "long_gap",
      ),
    ).toEqual([]);
  });

  it("고침(overrides) — 영어에 묶인 고침만 먹고, 고친 문장의 까닭은 «고침으로 닫힘» · 영어가 바뀌면 «못 맞댐»", () => {
    const base = round();
    base.questions[0].sentences[1] = line(
      1,
      "M",
      "The green one, please.",
      18_000,
      19_400,
    );
    base.overrides = {
      sentences: [
        {
          number: 1,
          index: 1,
          enSha256: textSha256("The green one, please."),
          startMs: 11_800,
          endMs: 13_000,
          by: "relocate-flagged",
          at: "2026-12-11",
          from: { startMs: 18_000, endMs: 19_400 },
        },
        {
          number: 2,
          index: 1,
          enSha256: textSha256("Clouds will roll in after lunch."),
          speaker: "W",
          by: "사람",
          at: "2026-12-11",
        },
        {
          number: 2,
          index: 2,
          enSha256: textSha256("A sentence that was read before."),
          startMs: 43_400,
          endMs: 44_000,
          by: "사람",
          at: "2026-12-10",
        },
      ],
    };
    const result = buildOriginalPracticeSet(base);
    const set = listeningPracticeSetSchema.parse(result.set);
    expect(set.items[0].sentences[1]).toMatchObject({
      startMs: 11_800,
      endMs: 13_000,
    });
    expect(set.items[1].sentences[1].speaker).toBe("W");
    // 영어가 바뀐 고침은 안 먹는다 — 그 문장은 그대로 확인 목록에.
    expect(set.items[1].sentences[2]).toMatchObject({
      startMs: 43_200,
      endMs: 44_300,
    });
    // 화자만 고친 고침은 시각 확인 까닭을 닫지 않는다(2차 검토 2S1) — 그 문장의 review 는 그대로 목록에.
    expect(result.closed).toEqual([
      {
        number: 1,
        index: 1,
        reason: "long_gap",
        by: "relocate-flagged",
        at: "2026-12-11",
      },
    ]);
    expect(
      result.review.map((r) => [r.number, r.index ?? null, r.reason]),
    ).toEqual([
      [2, 2, "override_unmatched"],
      [2, 1, "sentence_review"],
      [2, 2, "sentence_unaligned"],
      [19, null, "type_unknown"],
      [20, null, "type_unknown"],
    ]);
    expect(result.fixes).toEqual(
      expect.arrayContaining([
        { number: 1, index: 1, fix: "override", by: "relocate-flagged" },
        { number: 2, index: 1, fix: "override", by: "사람" },
      ]),
    );
    // 표지는 세트로 나가지 않는다.
    expect(Object.keys(set.items[0].sentences[1]).sort()).toEqual([
      "en",
      "endMs",
      "index",
      "ko",
      "speaker",
      "startMs",
    ]);
  });

  it("묶음 지문의 고침은 앞 문항 번호로 — 두 문항 모두에 먹는다", () => {
    const base = round({
      overrides: {
        sentences: [
          {
            number: 19,
            index: 1,
            enSha256: textSha256("Stay on the path."),
            startMs: 502_100,
            endMs: 503_000,
            by: "사람",
            at: "2026-12-11",
          },
        ],
      },
    });
    const set = listeningPracticeSetSchema.parse(
      buildOriginalPracticeSet(base).set,
    );
    expect(set.items[2].sentences[1]).toMatchObject({ endMs: 503_000 });
    expect(set.items[3].sentences[1]).toMatchObject({ endMs: 503_000 });
  });

  it("발문 고침 — 대본 발문에 묶여 먹고, 문제지 발문과 다른 발문(공백 빼고)은 목록에", () => {
    const paper = round().paper;
    const withPrompt = (prompt: string) => ({
      ...paper,
      1: { ...paper[1], prompt },
    });
    const same = buildOriginalPracticeSet(
      round({
        paper: withPrompt("1. 짧은 대화 뒤 두 사람이 구입할 물건을 고르 시오."),
      }),
    );
    expect(same.review.filter((r) => r.reason === "stem_mismatch")).toEqual([]);
    const differs = round({
      paper: withPrompt(
        "1. 짧은 대화 뒤 두 사람이 구입할 물건을 하나 고르시오.",
      ),
    });
    expect(
      buildOriginalPracticeSet(differs).review.filter(
        (r) => r.reason === "stem_mismatch",
      ),
    ).toEqual([{ number: 1, reason: "stem_mismatch" }]);
    differs.overrides = {
      stems: [
        {
          number: 1,
          stemSha256: textSha256(
            "짧은 대화 뒤 두 사람이 구입할 물건을 고르시오.",
          ),
          stemKo: "짧은 대화 뒤 두 사람이 구입할 물건을 하나 고르시오.",
          by: "사람",
          at: "2026-12-11",
        },
      ],
    };
    const fixed = buildOriginalPracticeSet(differs);
    expect(fixed.review.filter((r) => r.reason === "stem_mismatch")).toEqual(
      [],
    );
    expect(fixed.closed).toEqual([
      { number: 1, reason: "stem_mismatch", by: "사람", at: "2026-12-11" },
    ]);
    expect(listeningPracticeSetSchema.parse(fixed.set).items[0].stemKo).toBe(
      "짧은 대화 뒤 두 사람이 구입할 물건을 하나 고르시오.",
    );
  });

  it("발문 고침은 대본 발문의 sha256 이 다르면 안 먹고 «못 맞댐»으로 낸다(2차 검토 2S5)", () => {
    const paper = round().paper;
    const differs = round({
      paper: {
        ...paper,
        1: {
          ...paper[1],
          prompt: "1. 짧은 대화 뒤 두 사람이 구입할 물건을 하나 고르시오.",
        },
      },
      overrides: {
        stems: [
          {
            number: 1,
            stemSha256: textSha256("대본 읽기가 바뀌기 전의 발문이었다."),
            stemKo: "짧은 대화 뒤 두 사람이 구입할 물건을 하나 고르시오.",
            by: "사람",
            at: "2026-12-11",
          },
        ],
      },
    });
    const result = buildOriginalPracticeSet(differs);
    expect(listeningPracticeSetSchema.parse(result.set).items[0].stemKo).toBe(
      "짧은 대화 뒤 두 사람이 구입할 물건을 고르시오.",
    );
    expect(
      result.review
        .filter((r) => r.number === 1)
        .map((r) => r.reason)
        .sort(),
    ).toEqual(["override_unmatched", "stem_mismatch"]);
    expect(result.closed).toEqual([]);
  });
  it("문제지 묶음 머리는 제 번호 범위의 문항에만 쓴다(2차 검토 2S5)", () => {
    const base = round();
    base.questions[1].promptKo = "대화를 듣고 여자가 할 대답을 하나 고르시오.";
    base.paper[2] = { ...base.paper[2], prompt: "2. Man:" };
    // 3 ~ 4번의 묶음 머리 — 2번과 상관없다. 2번은 견줄 발문이 없다.
    base.paper[19] = {
      ...base.paper[19],
      prompt: "【3-4】대화를 듣고 남자가 할 대답을 하나 고르시오. 3. Man:",
    };
    expect(
      buildOriginalPracticeSet(base).review.filter(
        (r) => r.reason === "stem_mismatch" && r.number === 2,
      ),
    ).toEqual([]);
  });

  it("문제지 묶음 머리(【a-b】) 아래 둘째 문항은 머리의 발문으로 견준다 · 견줄 발문이 없으면 견주지 않는다", () => {
    const base = round();
    base.questions[0].promptKo = "대화를 듣고 남자가 할 대답을 하나 고르시오.";
    base.questions[1].promptKo = "대화를 듣고 남자가 할 대답을 하나 고르시오.";
    base.paper[1] = {
      ...base.paper[1],
      prompt: "【1-2】대화를 듣고 남자가 할 대답을 하나 고르시오. 1. Man:",
    };
    base.paper[2] = { ...base.paper[2], prompt: "2. Man:" };
    base.paper[19] = { ...base.paper[19], prompt: "19. Woman:" };
    expect(
      buildOriginalPracticeSet(base).review.filter(
        (r) => r.reason === "stem_mismatch",
      ),
    ).toEqual([]);
    base.questions[1].promptKo = "대화를 듣고 여자가 할 대답을 하나 고르시오.";
    expect(
      buildOriginalPracticeSet(base).review.filter(
        (r) => r.reason === "stem_mismatch",
      ),
    ).toEqual([{ number: 2, reason: "stem_mismatch" }]);
  });

  it("확인 목록이 빈 세트만 set.json — 확인 대기는 set.pending.json · 계약 실패는 set.invalid.json", () => {
    const clean = round({
      paper: {
        ...round().paper,
        19: { choices: textChoices("강", "산", "들", "바다", "숲"), notes: [] },
      },
    });
    clean.questions[2].promptKo =
      "방송을 듣고 다음 물음에 대한 목적을 고르시오.";
    clean.questions[3].promptKo = "방송을 듣고 그 목적을 고르시오.";
    clean.questions[1].sentences = clean.questions[1].sentences.map((s) => ({
      ...s,
      status: "aligned" as const,
    }));
    const ok = buildOriginalPracticeSet(clean);
    expect(ok.review).toEqual([]);
    expect(originalSetFileName(ok)).toBe("set.json");
    expect(originalSetFileName(buildOriginalPracticeSet(round()))).toBe(
      "set.pending.json",
    );
    const broken = round();
    delete broken.translations["1:1"];
    expect(originalSetFileName(buildOriginalPracticeSet(broken))).toBe(
      "set.invalid.json",
    );
  });

  it("번역은 번역할 때의 영어에 묶인다 — 영어가 바뀌면 translation_stale(쓰지 않는다) · 안 쓴 열쇠는 translation_unused", () => {
    const base = round();
    // 대본 읽기가 바뀌어 1번 둘째 문장이 빠지면, 셋째 문장의 번역이 한 칸 당겨 붙는다.
    base.questions[0].sentences = [
      base.questions[0].sentences[0],
      line(1, "M", "Here you are.", 12_000, 13_400),
    ];
    const result = buildOriginalPracticeSet(base);
    expect(result.parsed).toBe(false);
    expect(result.review).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          number: 1,
          index: 1,
          reason: "translation_stale",
        }),
      ]),
    );
    const extra = round();
    extra.translations["1:5"] = { ko: "남는 번역.", enSha256: "0".repeat(64) };
    expect(
      buildOriginalPracticeSet(extra).review.filter(
        (r) => r.reason === "translation_unused",
      ),
    ).toEqual([{ number: 1, index: 5, reason: "translation_unused" }]);
  });

  it("정답 · 문제지 · 정답 표가 아는 번호인데 맞춤 결과에 없는 문항은 missing_question", () => {
    const base = round({ answerKey: { 1: 2, 2: 5, 3: 4, 19: 1, 20: 3 } });
    base.questions = base.questions.filter((q) => q.number !== 2);
    const result = buildOriginalPracticeSet(base);
    expect(result.parsed).toBe(true);
    expect(
      result.review
        .filter((r) => r.reason === "missing_question")
        .map((r) => r.number),
    ).toEqual([2, 3]);
  });

  it("짧은 구간은 앞뒤 문항의 문장 안으로 넓히지 않는다", () => {
    const base = round();
    // 2번 첫 문장(100ms)이 1번 끝에 붙어 있다 — 앞은 1번 끝, 뒤는 다음 문장이라 넓힐 자리가 모자란다.
    base.questions[1].sentences[0] = line(
      0,
      "M",
      "Number One.",
      13_450,
      13_550,
    );
    base.questions[1].sentences[1] = line(
      1,
      "M",
      "Clouds will roll in after lunch.",
      13_560,
      15_000,
    );
    const result = buildOriginalPracticeSet(base);
    expect(result.review).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ number: 2, index: 0, reason: "short_span" }),
      ]),
    );
    const set = listeningPracticeSetSchema.parse(result.set);
    expect(set.items[1].audio.startMs).toBeGreaterThanOrEqual(
      set.items[0].audio.endMs,
    );
  });

  it("발문이 그림 · 표 · 빈칸 · <보기> 를 가리키는데 발문 그림도 그림 보기도 없으면 figure_missing", () => {
    expect(
      [
        "다음 그림의 상황에 알맞은 것을 고르시오.",
        "표를 보면서 고르시오.",
        "빈칸에 들어갈 말",
        "<보기> 에서 고르시오.",
      ].map(stemNeedsFigure),
    ).toEqual([true, true, true, true]);
    expect(
      ["발표의 목적을 고르시오.", "표현으로 알맞은 것", "대표가 한 일"].map(
        stemNeedsFigure,
      ),
    ).toEqual([false, false, false]);
    const base = round();
    base.questions[0].promptKo =
      "대화를 듣고 표에서 두 사람이 고른 것을 고르시오.";
    expect(
      buildOriginalPracticeSet(base).review.filter(
        (r) => r.reason === "figure_missing",
      ),
    ).toEqual([{ number: 1, reason: "figure_missing" }]);
    base.paper[1] = { ...base.paper[1], stemImage: image("q01-stem.png") };
    expect(
      buildOriginalPracticeSet(base).review.filter(
        (r) => r.reason === "figure_missing",
      ),
    ).toEqual([]);
  });

  it("빠진 번역 · 정답은 세트가 계약을 못 지나고 목록에 낸다 · 정답 표끼리 다르면 목록에 낸다", () => {
    const missing = round();
    delete missing.translations["1:1"];
    delete missing.answers[2];
    const result = buildOriginalPracticeSet(missing);
    expect(result.parsed).toBe(false);
    expect(result.issues.length).toBeGreaterThan(0);
    expect(result.review).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          number: 1,
          index: 1,
          reason: "missing_translation",
        }),
        expect.objectContaining({ number: 2, reason: "missing_answer" }),
      ]),
    );
    const mismatch = buildOriginalPracticeSet(round({ answerKey: { 1: 3 } }));
    expect(mismatch.review).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ number: 1, reason: "answer_mismatch" }),
      ]),
    );
  });

  it("문제지에서 못 읽은 보기는 번호 보기로 두고, 문제지가 낸 까닭을 목록에 옮긴다", () => {
    const base = round();
    base.paper[1] = {
      choices: textChoices("①", "②", "③", "④", "⑤"),
      notes: ["choices_unreadable"],
    };
    delete base.paper[2];
    const result = buildOriginalPracticeSet(base);
    expect(result.parsed).toBe(true);
    const set = listeningPracticeSetSchema.parse(result.set);
    expect(set.items[1].choices).toEqual(textChoices("①", "②", "③", "④", "⑤"));
    expect(result.review).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ number: 1, reason: "choices_unreadable" }),
        expect.objectContaining({ number: 2, reason: "missing_paper" }),
      ]),
    );
  });
  /** 1번 첫 문장이 앞소리(8.0 ~ 9.0초)까지 잡혔다 · 끝 문장이 답 쓰는 쉼으로 1.2초 나갔다(지어낸 시각). */
  const edgeRound = () => {
    const base = round();
    base.questions[0].sentences = [
      {
        ...line(0, "W", "Which color do you want?", 8_000, 11_500),
        firstWordMs: 9_400,
      },
      {
        ...line(1, "M", "The green one, please.", 12_000, 15_000),
        lastWordMs: 13_500,
      },
    ];
    return base;
  };
  const quiet = [
    { startMs: 9_000, endMs: 9_600 },
    { startMs: 13_450, endMs: 16_000 },
    { startMs: 39_000, endMs: 40_000 },
    { startMs: 44_300, endMs: 60_000 },
    { startMs: 499_000, endMs: 500_000 },
    { startMs: 502_200, endMs: 510_000 },
  ];
  it("문항 가장자리 문장은 그 문장 소리에 맞춰 자른다 — 문항 음원은 앞 소리 꼬리만 걷는다(4차 검토 4F1)", () => {
    const result = buildOriginalPracticeSet({ ...edgeRound(), quiet });
    expect(result.parsed).toBe(true);
    const set = listeningPracticeSetSchema.parse(result.set);
    const item = set.items[0];
    // 첫 낱말 9.4초가 쉼(9.0 ~ 9.6초) 안 → 소리는 9.6초부터 · 앞 여유 0.25초. 끝 낱말 13.5초가 쉼 안 → 소리 끝 13.45초 + 0.35초.
    expect(item.sentences.map((s) => [s.startMs, s.endMs])).toEqual([
      [9_350, 11_500],
      [12_000, 13_800],
    ]);
    // 8.0 ~ 9.0초는 쉼 앞 소리(앞 안내의 꼬리) — 문항 음원은 첫 문장 시작(쉼 안)에서. 끝은 그대로.
    expect(item.audio).toMatchObject({ startMs: 9_350, endMs: 15_000 });
    expect(result.fixes).toEqual(
      expect.arrayContaining([
        { number: 1, index: 0, fix: "trimmed_start" },
        { number: 1, index: 1, fix: "trimmed_end" },
        { number: 1, fix: "audio_head" },
      ]),
    );
    expect(
      result.review.filter(
        (r) => r.number === 1 && r.reason === "audio_start_sound",
      ),
    ).toEqual([]);
    // 맞춤 구간 시작이 이미 쉼 안이면 문항 음원은 그대로(쉼째 튼다).
    const calm = buildOriginalPracticeSet({
      ...edgeRound(),
      quiet: [{ startMs: 7_500, endMs: 9_600 }, ...quiet.slice(1)],
    });
    expect(
      listeningPracticeSetSchema.parse(calm.set).items[0].audio.startMs,
    ).toBe(8_000);
    expect(calm.fixes).not.toContainEqual({ number: 1, fix: "audio_head" });
    expect(
      result.review.filter(
        (r) => r.number === 1 && r.reason.startsWith("edge_"),
      ),
    ).toEqual([]);
  });
  it("쉼을 모르면 자르지 않고 가드가 운다 — 첫 낱말 소리 앞 0.3초 · 끝 낱말 소리 뒤 0.4초 넘게 밖", () => {
    const result = buildOriginalPracticeSet(edgeRound());
    expect(result.set.items).toBeDefined();
    expect(result.review.filter((r) => r.reason.startsWith("edge_"))).toEqual([
      expect.objectContaining({
        number: 1,
        index: 0,
        reason: "edge_lead_in",
        wordMs: 9_400,
        startMs: 8_000,
      }),
      expect.objectContaining({
        number: 1,
        index: 1,
        reason: "edge_tail_out",
        wordMs: 13_500,
        endMs: 15_000,
      }),
    ]);
    expect(
      result.fixes.some(
        (f) => f.fix === "trimmed_start" || f.fix === "trimmed_end",
      ),
    ).toBe(false);
  });
  it("가장자리 낱말 시각이 없고 구간 끝이 소리 한가운데면 edge_word_missing — 짝 없는 문장은 이미 목록이라 빼고", () => {
    const result = buildOriginalPracticeSet({
      ...edgeRound(),
      quiet: quiet.filter((q) => q.startMs !== 39_000),
    });
    expect(
      result.review.filter((r) => r.reason === "edge_word_missing"),
    ).toEqual([
      expect.objectContaining({
        number: 2,
        index: 0,
        side: "start",
        startMs: 40_000,
      }),
    ]);
  });
  it("시각을 바꾼 고침은 맞춤의 낱말 시각을 버린다 — 도구 고침은 제 낱말 시각으로 자르고, 사람 고침은 그대로 둔다", () => {
    const base = edgeRound();
    const en0 = base.questions[0].sentences[0].en;
    const en1 = base.questions[0].sentences[1].en;
    const result = buildOriginalPracticeSet({
      ...base,
      quiet,
      overrides: {
        sentences: [
          {
            number: 1,
            index: 0,
            enSha256: textSha256(en0),
            startMs: 8_200,
            endMs: 11_500,
            by: "사람",
            at: "2026-12-11",
          },
          {
            number: 1,
            index: 1,
            enSha256: textSha256(en1),
            startMs: 12_000,
            endMs: 14_900,
            lastWordMs: 13_000,
            by: "relocate-flagged",
            at: "2026-12-11",
          },
        ],
      },
    });
    const item = listeningPracticeSetSchema.parse(result.set).items[0];
    // 사람 고침: 맞춤의 첫 낱말 9.4초를 버려 자르지 않는다. 도구 고침: 끝 낱말 13.0초 — 쉼(13.45초)까지 0.45초 소리가
    // 이어져(배경음 · 다음 소리) 낱말 끝 + 작은 여유 0.13초에서 끊는다(3차 검토 3S1).
    expect(item.sentences.map((s) => [s.startMs, s.endMs])).toEqual([
      [8_200, 11_500],
      [12_000, 13_130],
    ]);
    expect(result.review.filter((r) => r.reason.startsWith("edge_"))).toEqual(
      [],
    );
  });
  it("화자만 고친 고침은 맞춤의 낱말 시각을 그대로 써서 자른다(3차 검토 3S2 · I6)", () => {
    const base = edgeRound();
    const result = buildOriginalPracticeSet({
      ...base,
      quiet,
      overrides: {
        sentences: [
          {
            number: 1,
            index: 0,
            enSha256: textSha256(base.questions[0].sentences[0].en),
            speaker: "M",
            by: "사람",
            at: "2026-12-11",
          },
        ],
      },
    });
    const item = listeningPracticeSetSchema.parse(result.set).items[0];
    expect(item.sentences[0]).toMatchObject({ speaker: "M", startMs: 9_350 });
  });
  it("문장이 하나뿐인 문항도 처음과 끝을 다 자른다(3차 검토 3S2 · I8)", () => {
    const base = round();
    base.questions[0].sentences = [
      {
        ...line(0, "W", "Which color do you want?", 8_000, 15_000),
        firstWordMs: 9_400,
        lastWordMs: 13_500,
      },
    ];
    base.translations = seal({ ...KO, "1:1": undefined! }, base.questions);
    delete base.translations["1:1"];
    const result = buildOriginalPracticeSet({ ...base, quiet });
    const item = listeningPracticeSetSchema.parse(result.set).items[0];
    expect(item.sentences.map((s) => [s.startMs, s.endMs])).toEqual([
      [9_350, 13_800],
    ]);
  });
  it("쉼 없이 이웃 소리와 이어진 가장자리는 작은 여유를 앞 전사 낱말 끝까지만(3차 검토 3S1)", () => {
    const base = round();
    base.questions[0].sentences[0] = {
      ...line(0, "W", "Which color do you want?", 10_000, 11_500),
      firstWordMs: 10_500,
    };
    const words = [
      { text: "Okay", startMs: 10_000, endMs: 10_450 },
      { text: "Which", startMs: 10_500, endMs: 10_800 },
    ];
    const near = buildOriginalPracticeSet({ ...base, quiet: [], words });
    expect(
      listeningPracticeSetSchema.parse(near.set).items[0].sentences[0].startMs,
    ).toBe(10_450);
    const alone = buildOriginalPracticeSet({ ...base, quiet: [] });
    expect(
      listeningPracticeSetSchema.parse(alone.set).items[0].sentences[0].startMs,
    ).toBe(10_380);
    // 끝 문장: 끝 낱말 13.2초 뒤 0.05초에 이웃 낱말이 붙어 있으면 거기까지만(여유 0.13초 다 못 씀).
    base.questions[0].sentences[1] = {
      ...line(1, "M", "The green one, please.", 12_000, 13_400),
      lastWordMs: 13_200,
    };
    const tail = buildOriginalPracticeSet({
      ...base,
      quiet: [],
      words: [
        { text: "please", startMs: 12_900, endMs: 13_200 },
        { text: "Number", startMs: 13_250, endMs: 13_600 },
      ],
    });
    expect(
      listeningPracticeSetSchema.parse(tail.set).items[0].sentences[1].endMs,
    ).toBe(13_250);
  });
});

describe("문항 머리 — 파형으로 정한 첫 소리(4차 검토 4F1)", () => {
  // 1번 끝 · 다른 문항의 머리는 쉼에 둔다(이 묶음은 1번 머리만 본다).
  const others = [
    { startMs: 13_400, endMs: 14_000 },
    { startMs: 39_000, endMs: 40_000 },
    { startMs: 44_300, endMs: 60_000 },
    { startMs: 499_000, endMs: 500_000 },
    { startMs: 502_200, endMs: 510_000 },
  ];
  const head = (r: ReturnType<typeof buildOriginalPracticeSet>) => {
    const item = listeningPracticeSetSchema.parse(r.set).items[0];
    return {
      sentence: [item.sentences[0].startMs, item.sentences[0].endMs],
      audio: item.audio.startMs,
      fixes: r.fixes.filter((f) => f.number === 1 && f.index === 0),
      review: r.review
        .filter((x) => x.number === 1)
        .map((x) => [x.reason, x.startMs]),
    };
  };
  it("A꼴 — 첫 낱말이 안내 덩이 끝에 찍혔으면 첫 문장과 문항 음원을 안내 뒤 쉼 안에서 시작한다", () => {
    const base = round();
    base.questions[0].sentences[0] = {
      ...line(0, "W", "Which color do you want?", 9_150, 10_600),
      firstWordMs: 9_400,
    };
    const result = buildOriginalPracticeSet({
      ...base,
      // 안내 7.0 ~ 10.0초 · 쉼 10.0 ~ 10.8초 · 첫 소리 10.8 ~ 11.4초 · 쉼 11.4 ~ 11.7초.
      quiet: [
        { startMs: 6_000, endMs: 7_000 },
        { startMs: 10_000, endMs: 10_800 },
        { startMs: 11_400, endMs: 11_700 },
        ...others,
      ],
      words: [
        { text: "Which", startMs: 9_400, endMs: 10_200 },
        { text: "The", startMs: 12_250, endMs: 12_500 },
      ],
    });
    expect(head(result)).toEqual({
      sentence: [10_550, 11_700],
      audio: 10_550,
      fixes: [{ number: 1, index: 0, fix: "head_prompt" }],
      review: [],
    });
    // 맞춤 구간이 안내 앞 쉼에서 시작했어도(앞 소리 꼬리가 없어도) 문항 음원은 안내 뒤 쉼에서 — 안내 덩이를 통째로 품지 않는다.
    base.questions[0].sentences[0] = {
      ...line(0, "W", "Which color do you want?", 6_800, 10_600),
      firstWordMs: 9_400,
    };
    expect(
      head(
        buildOriginalPracticeSet({
          ...base,
          quiet: [
            { startMs: 6_000, endMs: 7_000 },
            { startMs: 10_000, endMs: 10_800 },
            { startMs: 11_400, endMs: 11_700 },
            ...others,
          ],
          words: [
            { text: "Which", startMs: 9_400, endMs: 10_200 },
            { text: "The", startMs: 12_250, endMs: 12_500 },
          ],
        }),
      ),
    ).toMatchObject({ sentence: [10_550, 11_700], audio: 10_550, review: [] });
  });
  it("A꼴 — 한 낱말 첫 문장과 둘째 문장의 경계가 첫 소리 덩이 꼬리에 떨어졌으면 경계를 그 뒤 쉼 안으로 함께 옮긴다 · 시각을 고친 둘째 문장은 옮기지 않는다", () => {
    const build = (timed: boolean) => {
      const base = round();
      base.questions[0].sentences = [
        {
          ...line(0, "W", "Which color do you want?", 9_150, 10_600),
          firstWordMs: 9_400,
        },
        {
          ...line(1, "M", "The green one, please.", 11_200, 13_400),
          firstWordMs: 11_500,
        },
      ];
      return buildOriginalPracticeSet({
        ...base,
        // 안내 7.0 ~ 10.0초 · 쉼 10.0 ~ 10.8초 · 첫 소리 10.8 ~ 11.3초 · 쉼 11.3 ~ 11.7초.
        quiet: [
          { startMs: 6_000, endMs: 7_000 },
          { startMs: 10_000, endMs: 10_800 },
          { startMs: 11_300, endMs: 11_700 },
          ...others,
        ],
        words: [
          { text: "Which", startMs: 9_400, endMs: 10_200 },
          { text: "The", startMs: 11_500, endMs: 11_900 },
        ],
        overrides: timed
          ? {
              sentences: [
                {
                  number: 1,
                  index: 1,
                  enSha256: textSha256("The green one, please."),
                  startMs: 11_200,
                  endMs: 13_400,
                  firstWordMs: 11_500,
                  by: "t",
                  at: "d",
                },
              ],
            }
          : undefined,
      });
    };
    const moved = build(false);
    const item = listeningPracticeSetSchema.parse(moved.set).items[0];
    expect(item.sentences.map((s) => [s.startMs, s.endMs])).toEqual([
      [10_550, 11_450],
      [11_450, 13_400],
    ]);
    expect(moved.fixes.filter((f) => f.number === 1)).toEqual(
      expect.arrayContaining([
        { number: 1, index: 0, fix: "head_prompt" },
        { number: 1, index: 1, fix: "head_prompt" },
      ]),
    );
    const kept = listeningPracticeSetSchema.parse(build(true).set).items[0];
    expect(kept.sentences.map((s) => [s.startMs, s.endMs])).toEqual([
      [10_550, 11_200],
      [11_200, 13_400],
    ]);
  });
  it("B꼴 — 첫 낱말이 짧은 덩이 뒤쪽에 늦게 찍혔으면 첫 문장과 문항 음원을 덩이 머리 앞 여유까지 당긴다", () => {
    const base = round();
    base.questions[0].sentences[0] = {
      ...line(0, "W", "Which color do you want?", 10_200, 11_500),
      firstWordMs: 10_450,
    };
    const result = buildOriginalPracticeSet({
      ...base,
      quiet: [
        { startMs: 9_000, endMs: 10_000 },
        { startMs: 10_600, endMs: 11_000 },
        ...others,
      ],
    });
    expect(head(result)).toEqual({
      sentence: [9_750, 11_500],
      audio: 9_750,
      fixes: [{ number: 1, index: 0, fix: "head_late" }],
      review: [],
    });
  });
  it("고쳐도 첫 문장 시작 · 문항 음원 시작이 쉼 없는 소리 안이면 확인 목록(edge_start_sound · audio_start_sound)", () => {
    const base = round();
    base.questions[0].sentences[0] = {
      ...line(0, "W", "Which color do you want?", 10_000, 11_500),
      firstWordMs: 10_500,
    };
    const result = buildOriginalPracticeSet({
      ...base,
      quiet: [{ startMs: 8_000, endMs: 9_000 }, ...others],
    });
    expect(head(result).review).toEqual([
      ["edge_start_sound", 10_380],
      ["audio_start_sound", 10_000],
    ]);
    // 첫 문장 시작은 쉼 안인데 문항 음원 시작(맞춤 구간)만 앞 소리 안이면 — 문항 음원을 첫 문장 시작으로 옮겨 닫는다.
    const audioOnly = buildOriginalPracticeSet({
      ...base,
      quiet: [{ startMs: 10_100, endMs: 10_480 }, ...others],
    });
    // 시각을 고친 첫 문장(사람 · 새 근거가 정함)은 가드가 보지 않는다 — 가장자리 가드와 같다.
    const timed = buildOriginalPracticeSet({
      ...base,
      quiet: [{ startMs: 8_000, endMs: 9_000 }, ...others],
      overrides: {
        sentences: [
          {
            number: 1,
            index: 0,
            enSha256: textSha256("Which color do you want?"),
            startMs: 10_000,
            endMs: 11_500,
            firstWordMs: 10_500,
            by: "t",
            at: "d",
          },
        ],
      },
    });
    expect(head(timed).review).toEqual([]);
    expect(head(audioOnly)).toMatchObject({
      sentence: [10_230, 11_500],
      audio: 10_230,
      review: [],
    });
    expect(audioOnly.fixes).toContainEqual({ number: 1, fix: "audio_head" });
  });
  it("문항 음원 시작이 첫 문장 시작과 같으면 audio_start_sound 는 겹쳐 내지 않는다(5차 검토 5S5 · S9)", () => {
    const base = round();
    base.questions[0].sentences[0] = {
      ...line(0, "W", "Which color do you want?", 10_000, 11_500),
      firstWordMs: 10_100,
    };
    const result = buildOriginalPracticeSet({
      ...base,
      quiet: [{ startMs: 8_000, endMs: 9_000 }, ...others],
    });
    expect(head(result)).toMatchObject({
      sentence: [10_000, 11_500],
      audio: 10_000,
      review: [["edge_start_sound", 10_000]],
    });
  });
  it("가장자리 가드가 이미 운 첫 문장에는 edge_start_sound 를 겹쳐 내지 않는다(5차 검토 5S5 · S4)", () => {
    const base = round();
    // 자르면 200ms 아래라 그대로 두는 짧은 첫 문장 — 첫 낱말 소리가 시작보다 0.38초 뒤라 edge_lead_in 이 운다.
    base.questions[0].sentences[0] = {
      ...line(0, "W", "Which color do you want?", 10_000, 10_300),
      firstWordMs: 10_380,
    };
    const result = buildOriginalPracticeSet({
      ...base,
      quiet: [{ startMs: 8_000, endMs: 9_000 }, ...others],
    });
    expect(
      result.review
        .filter((x) => x.number === 1 && x.index === 0)
        .map((x) => x.reason),
    ).toEqual(["edge_lead_in"]);
  });
  it("B꼴인데 덩이 뒤 쉼이 0.8초 넘으면 확인 목록(head_late_gap — 5차 검토 5S3 · 안내 마지막 마디를 첫 낱말로 고른 것일 수 있다)", () => {
    const base = round();
    base.questions[0].sentences[0] = {
      ...line(0, "W", "Which color do you want?", 10_200, 11_500),
      firstWordMs: 10_450,
    };
    const build = (gapEndMs: number) =>
      buildOriginalPracticeSet({
        ...base,
        quiet: [
          { startMs: 9_000, endMs: 10_000 },
          { startMs: 10_600, endMs: gapEndMs },
          ...others,
        ],
      });
    expect(head(build(11_450)).review).toEqual([["head_late_gap", 9_750]]);
    expect(
      build(11_450).review.find((x) => x.reason === "head_late_gap")?.gapMs,
    ).toBe(850);
    expect(head(build(11_400)).review).toEqual([]);
  });
  it("첫 문장의 첫 소리 덩이 뒤 0.8초 넘는 쉼 너머에 그 문장 끝 낱말이 있으면 확인 목록(head_gap — 5차 검토 5F1)", () => {
    // 첫 낱말이 쉼 9.5 ~ 10.2초에 찍혔고 · 덩이 10.2 ~ 10.9초(안내 마지막 마디일 수 있다) · 쉼 · 끝 낱말 12.1 ~ 12.25초.
    const build = (gapEndMs: number, timed = false) => {
      const base = round();
      base.questions[0].sentences[0] = {
        ...line(0, "W", "Which color do you want?", 9_800, 12_600),
        firstWordMs: 9_900,
        lastWordMs: 12_250,
      };
      base.questions[0].sentences[1] = line(
        1,
        "M",
        "The green one, please.",
        12_600,
        13_400,
      );
      return buildOriginalPracticeSet({
        ...base,
        quiet: [
          { startMs: 9_500, endMs: 10_200 },
          { startMs: 10_900, endMs: gapEndMs },
          { startMs: 12_300, endMs: 12_500 },
          ...others,
        ],
        words: [
          { text: "Which", startMs: 9_900, endMs: 10_000 },
          { text: "want", startMs: 12_100, endMs: 12_250 },
        ],
        overrides: timed
          ? {
              sentences: [
                {
                  number: 1,
                  index: 0,
                  enSha256: textSha256("Which color do you want?"),
                  startMs: 11_600,
                  endMs: 12_600,
                  by: "t",
                  at: "d",
                },
              ],
            }
          : undefined,
      });
    };
    const flagged = build(11_800);
    expect(head(flagged).review).toEqual([["head_gap", 9_950]]);
    expect(flagged.review.find((x) => x.reason === "head_gap")?.gapMs).toBe(
      900,
    );
    expect(head(build(11_600)).review).toEqual([]);
    // 귀 · 파형으로 정한 시각 고침(사람 고침)은 가드가 보지 않는다.
    expect(head(build(11_800, true)).review).toEqual([]);
  });
});

describe("문항 안 문장 경계 — 늦게 찍힌 첫 낱말(5차 검토 5F2)", () => {
  // 1번 첫 문장 10.0 ~ 12.0초 · 둘째 문장 12.0 ~ 13.4초. 쉼 11.5 ~ 11.8초 뒤 덩이 머리에서 둘째 문장 소리가 시작하는데
  // 전사는 첫 낱말을 12.3초에 찍었다 — 맞춤 경계(12.0초)가 덩이 머리 0.2초를 먹는다.
  type Timed = {
    index: number;
    startMs: number;
    endMs: number;
    firstWordMs?: number;
  };
  const EN = ["Which color do you want?", "The green one, please."];
  const build = (
    extra: Array<{ text: string; startMs: number; endMs: number }> = [],
    timed: boolean | Timed = false,
    firstStartMs = 10_000,
  ) => {
    const base = round();
    base.questions[0].sentences[1] = {
      ...line(1, "M", EN[1], 12_000, 13_400),
      firstWordMs: 12_300,
    };
    base.questions[0].sentences[0] = line(0, "W", EN[0], firstStartMs, 12_000);
    const fix: Timed | null =
      timed === true
        ? { index: 1, startMs: 12_000, endMs: 13_400 }
        : timed || null;
    return buildOriginalPracticeSet({
      ...base,
      quiet: [
        { startMs: 9_000, endMs: 10_050 },
        { startMs: 11_500, endMs: 11_800 },
        { startMs: 13_400, endMs: 14_000 },
        { startMs: 39_000, endMs: 40_000 },
        { startMs: 44_300, endMs: 60_000 },
        { startMs: 499_000, endMs: 500_000 },
        { startMs: 502_200, endMs: 510_000 },
      ],
      words: [
        { text: "Which", startMs: 10_100, endMs: 11_400 },
        { text: "The", startMs: 12_300, endMs: 12_500 },
        ...extra,
      ],
      overrides: fix
        ? {
            sentences: [
              {
                number: 1,
                enSha256: textSha256(EN[fix.index]),
                by: "t",
                at: "d",
                ...fix,
              },
            ],
          }
        : undefined,
    });
  };
  const spans = (r: ReturnType<typeof buildOriginalPracticeSet>) =>
    listeningPracticeSetSchema
      .parse(r.set)
      .items[0].sentences.map((s) => [s.startMs, s.endMs]);
  it("경계를 덩이 머리 앞 쉼 안으로 당기고 앞 문장 끝도 같이 당긴다 — 문항 음원은 그대로", () => {
    const result = build();
    // 쉼이 0.3초라 덩이 머리 − 0.25초(11.55초)가 아니라 쉼 한가운데(11.65초 — 6차 검토 6S2).
    expect(spans(result)).toEqual([
      [10_000, 11_650],
      [11_650, 13_400],
    ]);
    expect(result.fixes).toContainEqual({
      number: 1,
      index: 1,
      fix: "inner_late",
    });
    expect(
      listeningPracticeSetSchema.parse(result.set).items[0].audio,
    ).toMatchObject({ startMs: 10_000, endMs: 13_400 });
  });
  it("덩이 머리에 걸친 전사 낱말이 있거나(앞 문장 소리) 시각을 고친 문장이면 당기지 않는다", () => {
    expect(
      spans(build([{ text: "x", startMs: 11_700, endMs: 11_900 }])),
    ).toEqual([
      [10_000, 12_000],
      [12_000, 13_400],
    ]);
    const timed = build([], true);
    expect(spans(timed)).toEqual([
      [10_000, 12_000],
      [12_000, 13_400],
    ]);
    expect(timed.fixes.filter((f) => f.fix === "inner_late")).toEqual([]);
    // 고침이 첫 낱말 시각을 들고 와도 — 사람이 정한 시각은 다리가 옮기지 않는다.
    expect(
      spans(
        build([], {
          index: 1,
          startMs: 12_000,
          endMs: 13_400,
          firstWordMs: 12_300,
        }),
      ),
    ).toEqual([
      [10_000, 12_000],
      [12_000, 13_400],
    ]);
    // 앞 문장의 시각을 고쳤으면 그 끝을 당기지 않으려고 경계째 그대로 둔다.
    expect(
      spans(build([], { index: 0, startMs: 10_000, endMs: 12_000 })),
    ).toEqual([
      [10_000, 12_000],
      [12_000, 13_400],
    ]);
  });
  it("앞 문장이 최소 길이(0.2초)를 지키는 자리보다 앞으로는 당기지 않는다", () => {
    // 앞 문장이 쉼 안 11.52초에서 시작하면 당긴 자리 11.65초(쉼 한가운데)는 앞 문장을 0.13초로 만든다 — 11.72초까지만.
    expect(spans(build([], false, 11_520))).toEqual([
      [11_520, 11_720],
      [11_720, 13_400],
    ]);
  });
});

describe("값싼 가드 셋 — 낱말 시각 자체가 틀린 것(3차 검토 3F1)", () => {
  it("문장 안 이웃 짝 전사 낱말 사이가 3초 넘게 벌어지면 word_gap — 시각을 고친 문장은 빼고", () => {
    const base = round();
    base.questions[0].sentences[1] = {
      ...line(1, "M", "The green one, please.", 12_000, 23_400),
      wordGapMs: 9_000,
    };
    base.questions[0].sentences[0] = {
      ...base.questions[0].sentences[0],
      wordGapMs: 2_999,
    };
    const result = buildOriginalPracticeSet(base);
    expect(result.review.filter((r) => r.reason === "word_gap")).toEqual([
      expect.objectContaining({
        number: 1,
        index: 1,
        gapMs: 9_000,
        startMs: 12_000,
        endMs: 23_400,
      }),
    ]);
    const fixed = buildOriginalPracticeSet({
      ...base,
      overrides: {
        sentences: [
          {
            number: 1,
            index: 1,
            enSha256: textSha256("The green one, please."),
            startMs: 12_000,
            endMs: 13_400,
            by: "사람",
            at: "2026-12-11",
          },
        ],
      },
    });
    expect(fixed.review.filter((r) => r.reason === "word_gap")).toEqual([]);
  });
  // 19 · 20번 둘째 문장(넓힌 0.2초 구간)은 덩이 하나를 통째로 품게 둔다 — 소리 0.3초 아래 하한(4S1)이 울지 않게.
  const wholeShort = [
    { startMs: 501_500, endMs: 502_100 },
    { startMs: 502_300, endMs: 503_000 },
  ];
  it("문장 구간의 85% 넘게가 쉼이면 span_quiet — 짝 없는 문장은 빼고", () => {
    const result = buildOriginalPracticeSet({
      ...round(),
      quiet: [
        { startMs: 12_050, endMs: 13_400 },
        // 짝 없는 문장(2번 셋째) 구간 — 이미 목록에 있다.
        { startMs: 43_200, endMs: 44_300 },
        ...wholeShort,
      ],
    });
    expect(result.review.filter((r) => r.reason === "span_quiet")).toEqual([
      expect.objectContaining({
        number: 1,
        index: 1,
        startMs: 12_000,
        endMs: 13_400,
        quietShare: 0.964,
      }),
    ]);
  });
  it("span_quiet 문턱은 0.85 — 0.87 은 울고 0.84 는 울지 않는다", () => {
    // 구간 끝(13.4초)은 쉼 안 — 소리 0.3초 아래 하한(4S1)은 구간 가장자리가 소리를 자를 때만 본다.
    const hits = (endMs: number) =>
      buildOriginalPracticeSet({
        ...round(),
        quiet: [
          { startMs: 12_050, endMs },
          { startMs: 13_400, endMs: 14_000 },
          ...wholeShort,
        ],
      }).review.filter((r) => r.reason === "span_quiet");
    expect(hits(13_270)).toEqual([
      expect.objectContaining({ number: 1, index: 1, quietShare: 0.871 }),
    ]);
    expect(hits(13_220)).toEqual([]);
  });
  it("몫이 0.85 아래여도 구간 안 소리가 0.3초 아래이고 구간 가장자리가 소리를 자르면 span_quiet(4차 검토 4S1 — 한 낱말 문장)", () => {
    const hits = (quiet: Array<{ startMs: number; endMs: number }>) =>
      buildOriginalPracticeSet({ ...round(), quiet })
        .review.filter((r) => r.reason === "span_quiet" && r.number === 1)
        .map((r) => [r.index, r.quietShare, r.soundMs]);
    // 1번 둘째 문장 12.0 ~ 13.4초 — 쉼 12.1 ~ 13.25초: 소리 0.25초(머리 0.1 · 꼬리 0.15), 두 가장자리가 소리 안.
    expect(hits([{ startMs: 12_100, endMs: 13_250 }])).toEqual([
      [1, 0.821, 250],
    ]);
    // 소리가 0.3초 넘으면 울지 않는다.
    expect(hits([{ startMs: 12_200, endMs: 13_100 }])).toEqual([]);
    // 덩이 하나를 통째로 품은 한 낱말 문장(가장자리가 다 쉼 안)은 소리가 짧아도 울지 않는다.
    expect(
      hits([
        { startMs: 11_500, endMs: 12_400 },
        { startMs: 12_650, endMs: 14_000 },
      ]),
    ).toEqual([]);
  });
  it("가장자리 하나만 소리를 잘라도 span_quiet(5차 검토 5S1 — 시작만 소리 안 · 끝은 쉼 안)", () => {
    // 1번 둘째 문장 12.0 ~ 13.4초 — 쉼 12.25 ~ 13.45초: 소리는 머리 0.25초뿐이고 끝은 쉼 안이다.
    expect(
      buildOriginalPracticeSet({
        ...round(),
        quiet: [{ startMs: 12_250, endMs: 13_450 }],
      })
        .review.filter((r) => r.reason === "span_quiet" && r.number === 1)
        .map((r) => [r.index, r.quietShare, r.soundMs]),
    ).toEqual([[1, 0.821, 250]]);
  });
  it("문항 음원 안의 전사 낱말이 영어뿐이면 audio_korean 이 없다(4차 검토 4S2 · G4b)", () => {
    expect(
      buildOriginalPracticeSet({
        ...round(),
        words: [
          { text: "Which", startMs: 10_200, endMs: 10_400 },
          { text: "green", startMs: 12_500, endMs: 12_800 },
          { text: "Number", startMs: 40_100, endMs: 40_500 },
        ],
      }).review.filter((r) => r.reason === "audio_korean"),
    ).toEqual([]);
  });
  it("문항 음원 안에 한글 전사 낱말이 있으면 audio_korean", () => {
    const result = buildOriginalPracticeSet({
      ...round(),
      words: [
        { text: "번", startMs: 10_200, endMs: 10_400 },
        { text: "다음", startMs: 10_500, endMs: 10_700 },
        // 문항 음원 밖의 한글(안내 읽기)은 괜찮다.
        { text: "듣기", startMs: 30_000, endMs: 30_400 },
      ],
    });
    expect(result.review.filter((r) => r.reason === "audio_korean")).toEqual([
      expect.objectContaining({
        number: 1,
        startMs: 10_200,
        endMs: 10_700,
        koreanWords: 2,
      }),
    ]);
  });
});

describe("문항 사이 겹침 · 보기 차례(2차 검토 2S2 · 2S3)", () => {
  it("고침이 문항 음원을 앞 문항과 겹치게 하면 audio_overlap — 묶음 지문의 두 문항은 같은 음원이라 빼고", () => {
    const base = round();
    const result = buildOriginalPracticeSet({
      ...base,
      overrides: {
        sentences: [
          {
            number: 2,
            index: 0,
            enSha256: textSha256("Number One."),
            startMs: 12_900,
            endMs: 13_800,
            by: "사람",
            at: "2026-12-11",
          },
        ],
      },
    });
    expect(result.review.filter((r) => r.reason === "audio_overlap")).toEqual([
      expect.objectContaining({
        number: 2,
        withNumber: 1,
        overlapMs: 500,
      }),
    ]);
    expect(
      buildOriginalPracticeSet(base).review.filter(
        (r) => r.reason === "audio_overlap",
      ),
    ).toEqual([]);
  });
  it("그림 보기 k 의 그림 이름이 cK 가 아니면 choice_order", () => {
    const base = round();
    base.paper[2] = {
      ...base.paper[2],
      choices: [2, 1, 3, 4, 5].map((k) => ({
        kind: "image" as const,
        image: image(`2026-2/middle2/q02-c${k}.png`),
      })),
    };
    expect(
      buildOriginalPracticeSet(base).review.filter(
        (r) => r.reason === "choice_order",
      ),
    ).toEqual([{ number: 2, reason: "choice_order" }]);
    expect(
      buildOriginalPracticeSet(round()).review.filter(
        (r) => r.reason === "choice_order",
      ),
    ).toEqual([]);
  });
});

describe("문항 유형 가리기", () => {
  it.each([
    ["끝 대사를 들은 뒤 남자의 응답으로 맞는 것", "reply"],
    ["상황을 들은 뒤 민수가 할 말로 맞는 것", "reply"],
    ["짝지은 다섯 대화 가운데 어색한 것", "reply"],
    ["남자 대사에 담긴 의도로 맞는 것", "inference"],
    ["안내 방송의 목적으로 맞는 것", "purpose"],
    ["강연이 다룬 주제로 맞는 것", "gist"],
    ["남자가 밝힌 의견으로 맞는 것", "opinion"],
    ["두 화자의 관계로 맞는 것", "relationship"],
    ["대화가 오가는 장소로 맞는 곳", "location"],
    ["여자가 느낀 심정으로 맞는 것", "emotion"],
    ["여자가 낼 금액으로 맞는 것", "number"],
    ["두 사람이 만날 시각으로 맞는 것", "number"],
    ["여자가 남자에게 부탁한 것", "detail"],
    ["축제 안내에서 언급되지 않은 것", "detail"],
    ["표를 보면서 들은 뒤 고를 의자", "visual"],
    ["그림의 상황에 맞는 짧은 대화", "visual"],
  ])("%s → %s", (prompt, type) => {
    expect(classifyNationalListeningType(prompt, {})).toBe(type);
  });
  it("그림 보기면 발문과 상관없이 visual · 어디에도 안 맞으면 unknown", () => {
    expect(
      classifyNationalListeningType("들은 뒤 모레 하늘 그림을 고르시오.", {
        pictureChoices: true,
      }),
    ).toBe("visual");
    expect(
      classifyNationalListeningType("이어서 두 물음에 답하시오.", {}),
    ).toBe("unknown");
  });
});

describe("문장 밖 말소리 덩이 — 확인 목록(리드 결정 · 6S3 뒤)", () => {
  // 1번 문장 10.0 ~ 11.5초 · 12.0 ~ 13.4초. 쉼 11.5 ~ 11.6초 · 11.95 ~ 12.05초 사이 0.35초 덩이는 어느 문장에도 없다.
  const quiet = [
    { startMs: 8_000, endMs: 10_000 },
    { startMs: 11_500, endMs: 11_600 },
    { startMs: 11_950, endMs: 12_050 },
    { startMs: 13_400, endMs: 14_000 },
    { startMs: 39_000, endMs: 40_000 },
    { startMs: 44_300, endMs: 60_000 },
    { startMs: 499_000, endMs: 500_000 },
    { startMs: 502_200, endMs: 510_000 },
  ];
  const asked: Array<[number, number]> = [];
  const build = (kind?: "speech" | "tone" | "noise", loud = -20) =>
    buildOriginalPracticeSet({
      ...round(),
      quiet,
      ...(kind
        ? {
            sound: {
              loudAt: () => loud,
              kindOf: (startMs: number, endMs: number) => {
                asked.push([startMs, endMs]);
                return kind;
              },
            },
          }
        : {}),
    }).review.filter((r) => r.reason === "orphan_speech");
  it("말소리 꼴이면 확인 목록에 낸다 — 덩이 자리와 큰 소리 길이", () => {
    asked.length = 0;
    expect(build("speech")).toEqual([
      {
        number: 1,
        reason: "orphan_speech",
        startMs: 11_600,
        endMs: 11_950,
        soundMs: 350,
      },
    ]);
    expect(asked).toContainEqual([11_600, 11_950]);
  });
  it("신호음 · 잡음 꼴 · 작은 소리 · 소리를 모르면 내지 않는다", () => {
    expect(build("tone")).toEqual([]);
    expect(build("noise")).toEqual([]);
    expect(build("speech", -31)).toEqual([]);
    expect(build()).toEqual([]);
  });
});

describe("직접 청취로 확인한 구간", () => {
  const heard = {
    number: 2,
    index: 1,
    reason: "sentence_review" as const,
    startMs: 41000,
    endMs: 43000,
    audioSha256: "a".repeat(64),
    enSha256: textSha256("Clouds will roll in after lunch."),
    by: "검토자",
    at: "2026-12-22",
    note: "두 번 들음",
  };
  it("일치하는 한 건만 닫고 문장과 다른 확인 건은 유지한다", () => {
    const before = buildOriginalPracticeSet(round());
    const after = buildOriginalPracticeSet(
      round({ overrides: { heard: [heard] } }),
    );
    expect(after.set).toEqual(before.set);
    expect(after.closed).toContainEqual(
      expect.objectContaining({
        number: 2,
        index: 1,
        reason: heard.reason,
        by: heard.by,
      }),
    );
    expect(after.review).toEqual(
      before.review.filter((r) => r.reason !== heard.reason),
    );
  });
  it("문항, 문장, 까닭, 양끝, 영어, 음원이 달라지면 다시 확인한다", () => {
    for (const change of [
      { number: 3 },
      { index: 2 },
      { reason: "word_gap" as const },
      { startMs: 41001 },
      { endMs: 43001 },
      { enSha256: "" },
      { audioSha256: "" },
    ]) {
      const result = buildOriginalPracticeSet(
        round({ overrides: { heard: [{ ...heard, ...change }] } }),
      );
      expect(result.review.some((r) => r.reason === heard.reason)).toBe(true);
      expect(result.review.some((r) => r.reason === "override_unmatched")).toBe(
        true,
      );
    }
  });
});
