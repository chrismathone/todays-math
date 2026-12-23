// @vitest-environment node
/** 영어 글의 수치와 문항 초안 — 값은 글을 손으로 세어 적었다. */
import { describe, expect, it } from "vitest";
import type { ListeningDraft } from "@/contracts/englishListeningHttp.contract";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import {
  listeningItemDrafts,
  practiceItemDrafts,
  questionItemDrafts,
  stemOf,
} from "@/lib/english/items/draft";
import {
  countNumbers,
  readingGrade,
  textShape,
  vocabularyOf,
  wordOverlap,
} from "@/lib/english/text/measure";
import {
  listeningDocument,
  practiceSet,
  question,
  questionSet,
} from "../helpers/englishItemFixture";
import { uuid } from "../helpers/listeningPracticeFixture";

const AT = "2026-12-22T00:00:00.000Z";

describe("영어 글 재기", () => {
  it("문장 · 낱말 · 부정을 센다 — Mr. 와 p.m. 에서 끊지 않는다", () => {
    expect(
      textShape([
        "Mr. Kim isn't here. He left at 3 p.m. with no bag!",
        "Really?",
      ]),
    ).toEqual({
      words: 13,
      sentences: 3,
      averageSentenceWords: 4.3,
      longestSentenceWords: 8,
      negatives: 2,
    });
    expect(textShape([])).toMatchObject({ words: 0, sentences: 0 });
  });

  it.each([
    ["It is three hundred and twenty dollars.", 1],
    ["The bus leaves at 3:30, not at two thirty.", 2],
    ["I like that one.", 0],
    ["Two tickets for 1,200 won, please.", 2],
    ["No numbers here.", 0],
  ])("수를 센다 — %s", (text, count) => {
    expect(countNumbers([text])).toBe(count);
  });

  it("어려운 낱말만 고른다 — 이름 · 숫자 · 굴절형 · 기본 어휘는 아니다", () => {
    const vocabulary = vocabularyOf([
      "Minji bought happier flowers, but the librarian was fermenting cabbage with Minji on Monday at 3.",
    ]);
    expect(vocabulary.hardWords).toContain("librarian");
    expect(vocabulary.hardWords).toContain("fermenting");
    for (const word of ["minji", "bought", "happier", "flowers", "monday"])
      expect(vocabulary.hardWords).not.toContain(word);
    expect(vocabulary.beyondBasicShare).toBeGreaterThan(0);
    expect(vocabularyOf(["The and of."]).beyondBasicShare).toBeNull();
  });

  it("보기의 낱말이 글에 그대로 나오는 몫 — 굴절은 같게 본다", () => {
    expect(wordOverlap("buying flowers", ["She bought a flower."])).toBe(1);
    expect(wordOverlap("a red car", ["She bought a flower."])).toBe(0);
    expect(wordOverlap("It is.", ["It is."])).toBeNull();
  });

  it("읽기 학년은 문장과 낱말이 길수록 높다", () => {
    const easy = readingGrade(["I see a cat. It is big."])!;
    const hard = readingGrade([
      "International organizations frequently coordinate environmental regulations across independent governments.",
    ])!;
    expect(easy).toBeLessThan(2);
    expect(hard).toBeGreaterThan(15);
    expect(readingGrade([""])).toBeNull();
  });
});

describe("연습 세트 문항", () => {
  const drafts = (set: ListeningPracticeSet) =>
    practiceItemDrafts({ set, version: 3, updatedAt: AT });

  /** 문장마다 2초 말하고 1초 쉰다 */
  function spaced(kind: ListeningPracticeSet["kind"]) {
    const set = practiceSet(kind, 100);
    for (const item of set.items)
      item.sentences.forEach((sentence, index) => {
        sentence.startMs = item.audio.startMs + index * 3_000;
        sentence.endMs = sentence.startMs + 2_000;
      });
    return set;
  }

  it("변형은 말하는 시간만으로 빠르기를 재고, 쉼을 따로 센다", () => {
    const set = drafts(spaced("mid"));
    expect(set).toMatchObject({
      store: "practice_set",
      version: 3,
      ownerId: null,
      national: false,
      title: "중2 2026 2회 · 변형 중",
      family: "national:middle2:2026-2",
      familyOrder: 2,
      grade: "중2",
      durationMs: 90_000,
    });
    // 4 + 6 + 3 = 13낱말, 말한 시간 6초 → 130
    expect(set.items[0].metadata).toMatchObject({
      audio: {
        durationMs: 30_000,
        wordsPerMinute: 130,
        pauseMs: 2_000,
        voice: "synthetic",
        sentenceTimed: true,
      },
      script: {
        words: 13,
        sentences: 3,
        speakers: 2,
        turns: 3,
        voices: "mixed",
        format: "dialogue",
      },
      generation: { mode: "variant" },
      ability: "production",
    });
    expect(set.items[0]).toMatchObject({
      difficulty: "mid",
      origin: "national_variant",
      assignable: true,
      number: 1,
    });
  });

  it("🔴 실제 기출처럼 문장 시각이 붙어 있으면 빠르기를 지어내지 않는다", () => {
    const set = drafts(practiceSet("original", 100));
    expect(set.national).toBe(true);
    for (const { metadata, difficulty, origin } of set.items) {
      expect(metadata).toMatchObject({
        audio: { wordsPerMinute: null, pauseMs: null, sentenceTimed: true },
        generation: null,
        source: { year: 2026, round: 2 },
      });
      expect(difficulty).toBe("mid");
      expect(origin).toBe("national");
    }
  });

  it("어림한 난이도와 정한 난이도를 출처로 가른다", () => {
    const from = (set: ReturnType<typeof drafts>) => {
      const [{ difficulty, metadata }] = set.items;
      return [difficulty, metadata.provenance.difficulty];
    };
    expect(from(drafts(practiceSet("original", 100)))).toEqual([
      "mid",
      "measured",
    ]);
    expect(from(drafts(practiceSet("mid", 200)))).toEqual(["mid", "source"]);

    // 직접 쓴 듣기 — 정한 값이 없으면 대본의 길이로, 정했으면 정한 값 그대로
    const own = (edit: (document: ListeningDraft) => void) => {
      const document = listeningDocument({ id: uuid(1) });
      edit(document);
      const read = listeningItemDrafts({
        document,
        published: true,
        updatedAt: "2026-12-22T00:00:00.000Z",
      });
      if (!read.ok) throw new Error(read.reason);
      return from(read.set);
    };
    expect(
      own(({ groups: [group] }) => delete group.transcript.speechPace),
    ).toEqual(["low", "measured"]);
    expect(
      own(({ groups: [group] }) => {
        delete group.transcript.speechPace;
        for (const line of group.transcript.lines!)
          if (line.speaker !== "N") line.text = `${line.text} `.repeat(8);
      }),
    ).toEqual(["high", "measured"]);
    expect(own(() => undefined)).toEqual(["high", "generated"]);
    // 대본 하나를 두 문항이 같이 쓰면 비워 둔다
    expect(
      own(({ groups: [group] }) => {
        delete group.transcript.speechPace;
        const [question] = group.questions;
        group.questions.push({ ...question, id: uuid(9) });
      }),
    ).toEqual([null, undefined]);

    // 지문형은 견줄 문항이 없어 비워 둔다
    const [reading] = questionItemDrafts(
      questionSet({ id: uuid(3), meta: null }),
    ).items;
    expect(reading.difficulty).toBeNull();
  });

  it("안내(N)는 대본이 아니다 · 시각이 바뀌어도 글의 지문은 그대로다", () => {
    const set = spaced("low");
    const before = drafts(set).items[0];
    set.items[0].sentences[0].speaker = "N";
    const after = drafts(set).items[0];
    expect(after.metadata).toMatchObject({
      script: { words: 9, sentences: 2 },
    });
    expect(after.contentSha256).not.toBe(before.contentSha256);
    const moved = spaced("low");
    moved.items[0].sentences[2].endMs += 500;
    expect(drafts(moved).items[0].contentSha256).toBe(before.contentSha256);
  });

  it.each([
    ["여자의 마지막 말에 대한 남자의 응답으로 가장 적절한 것은?", "male"],
    [
      "남자의 마지막 말에 이어질 여자의 말로 가장 적절한 것을 고르시오.",
      "female",
    ],
    ["Mina가 Jake에게 할 말로 가장 적절한 것은?", null],
  ])("답하는 사람 — %s", (stemKo, respondent) => {
    const set = spaced("mid");
    set.items[0].stemKo = stemKo;
    expect(drafts(set).items[0].metadata).toMatchObject({
      question: { respondent },
    });
  });

  it.each([
    ["언급되지 않은 것을 고르시오.", true],
    ["두 사람의 대화가 어색한 것을 고르시오.", true],
    ["여자가 경기를 보러 갈 수 없는 이유로 가장 적절한 것은?", false],
  ])("부정 발문 — %s", (stemKo, negativeStem) => {
    const set = spaced("mid");
    set.items[1].stemKo = stemKo;
    expect(drafts(set).items[1].metadata.answer.negativeStem).toBe(
      negativeStem,
    );
  });

  it.each([
    [["$32", "$40", "$45"], "number"],
    [["10:00 a.m.", "11:30 a.m.", "2 p.m."], "number"],
    [["①", "②", "③"], "mark"],
    [["지루함", "설렘", "A형"], "korean"],
    [["I like it.", "Sure.", "No, thanks."], "english"],
  ])("보기의 갈래 — %j", (choices, kind) => {
    const set = spaced("mid");
    set.items[1].choices = choices.map((text) => ({ kind: "text", text }));
    set.items[1].answer = 1;
    expect(drafts(set).items[1].metadata.answer.choiceKind).toBe(kind);
  });
});

describe("듣기 자료 문항", () => {
  const only = (document: ReturnType<typeof listeningDocument>) => {
    const result = listeningItemDrafts({
      document,
      published: true,
      updatedAt: AT,
    });
    if (!result.ok) throw new Error(result.reason);
    return result.set;
  };

  it("AI 듣기 — 말한 사람 · 빠르기 · 근거 자리 · 만든 조건", () => {
    const set = only(listeningDocument({ id: uuid(1), revision: 4 }));
    expect(set).toMatchObject({ version: 4, grade: "중2", durationMs: 15_000 });
    const [item] = set.items;
    expect(item).toMatchObject({
      type: "detail",
      difficulty: "high",
      origin: "ai",
      assignable: true,
      blockedReason: null,
    });
    // 6 + 6 + 5 + 6 = 23낱말, 네 문장에 8초 → 173. 근거는 세째(12~17)와 네째(17~23) 문장
    expect(item.metadata).toMatchObject({
      audio: { wordsPerMinute: 173, pauseMs: 3_000, voice: "synthetic" },
      script: { words: 23, numbers: 1, speakers: 2, turns: 4 },
      question: { path: { evidenceAt: 0.75, evidenceSentences: 2 } },
      answer: { position: 2, choiceCount: 5, choiceKind: "korean" },
      generation: { model: "claude-sonnet-5-5" },
      provenance: { type: "generated", difficulty: "generated" },
    });
  });

  it("🔴 대본과 정답 글은 싣지 않는다", () => {
    const document = listeningDocument({ id: uuid(1) });
    // 분류가 읽는 글(`text`)은 표에 가지 않는다 — 적힌 줄은 `englishItemStore.test.ts` 가 본다
    const json = JSON.stringify(only(document), (key, value) =>
      key === "text" ? undefined : value,
    );
    for (const { text } of document.groups[0].transcript.lines!)
      if (/^[A-Z]/.test(text)) expect(json).not.toContain(text);
    expect(json).not.toContain("주스를 사 오겠다고");
    expect(json).not.toContain(document.groups[0].questions[0].choices[1].text);
  });

  it.each([
    [
      "음성 없음",
      (d) => (d.groups[0].audio = null),
      "음성을 아직 만들지 않았습니다.",
    ],
    [
      "고친 대본",
      (d) => (d.groups[0].transcript.linesStale = true),
      "대본을 고친 뒤 음성을 다시 만들지 않았습니다.",
    ],
    [
      "정답 없음",
      (d) => (d.groups[0].questions[0].answerChoiceId = null),
      "보기나 정답이 비어 있습니다.",
    ],
    [
      "배포 허락 없음",
      (d) => (d.rights = { rightsStatus: "unknown", allowedUses: [] }),
      "학생에게 내도 되는 자료인지 아직 확인하지 않았습니다.",
    ],
  ] as [
    string,
    (d: ReturnType<typeof listeningDocument>) => unknown,
    string,
  ][])("과제로 못 내는 까닭 — %s", (_, change, reason) => {
    const document = listeningDocument({ id: uuid(1) });
    change(document);
    expect(only(document).items[0]).toMatchObject({
      assignable: false,
      blockedReason: reason,
    });
  });

  it("발행하지 않은 판은 못 내고, 문장 시각이 없어도 발행했으면 낸다", () => {
    const document = listeningDocument({ id: uuid(1) });
    const row = (published: boolean) => {
      const result = listeningItemDrafts({
        document,
        published,
        updatedAt: AT,
      });
      return result.ok && result.set.items[0];
    };
    expect(row(false)).toMatchObject({
      assignable: false,
      blockedReason: expect.stringContaining("확인 끝 · 과제에 쓰기"),
    });
    delete document.groups[0].transcript.lines;
    expect(row(true)).toMatchObject({
      assignable: true,
      blockedReason: null,
      metadata: { audio: { sentenceTimed: false } },
    });
  });

  it("문장으로 나누지 않은 대본은 줄 머리의 이름표로 읽는다", () => {
    const document = listeningDocument({ id: uuid(1) });
    delete document.groups[0].transcript.lines;
    document.groups[0].transcript.text =
      "여자: Hello there.\nM: Hi! How are you?\nIt is late.";
    expect(only(document).items[0].metadata).toMatchObject({
      script: { words: 9, sentences: 4, speakers: 2, turns: 2 },
      audio: { sentenceTimed: false, wordsPerMinute: null },
      question: { path: { evidenceAt: null } },
    });
    // 이름표가 하나도 없으면 몇 사람인지 모른다 — 한 사람으로 적지 않는다
    document.groups[0].transcript.text = "Hello there.\nIt is late.";
    expect(only(document).items[0].metadata).toMatchObject({
      script: { speakers: null },
    });
  });

  it.each([
    ["중2", "중2"],
    [" 고3 ", "고3"],
    ["중학교 1학년 · A2", "중1"],
    ["고등학교 2학년", "고2"],
    ["중학교 2~3학년 · B1", null],
    ["고등학교 1 - 2학년", null],
    ["중1·2", null],
    ["중12", null],
    ["초등학교 6학년", null],
    ["B1", null],
  ])("손으로 적은 학년 «%s» → %s", (level, grade) => {
    const document = listeningDocument({ id: uuid(1) });
    document.level = level;
    document.groups[0].questions[0].metadata!.level = level;
    delete document.groups[0].transcript.speechPace;
    const result = listeningItemDrafts({
      document,
      published: true,
      updatedAt: "2026-12-22T00:00:00.000Z",
    });
    expect(result).toMatchObject(
      grade
        ? { ok: true, set: { grade } }
        : { ok: false, reason: "학년을 하나로 읽을 수 없습니다." },
    );
  });

  it("학년을 모르면 줄을 만들지 않고 까닭을 돌려준다", () => {
    const document = listeningDocument({ id: uuid(1) });
    document.level = null;
    document.groups[0].transcript.speechPace = undefined;
    document.groups[0].questions[0].metadata!.level = null;
    expect(
      listeningItemDrafts({ document, published: true, updatedAt: AT }),
    ).toEqual({
      ok: false,
      reason: "학년이 적혀 있지 않습니다.",
    });
  });
});

describe("지문 세트 문항", () => {
  const first = (over: Parameters<typeof question>[0]) =>
    questionItemDrafts(
      questionSet({ id: uuid(1), questions: [question(over)] }),
    ).items[0];

  it("지문의 수치 · 근거 자리 · 만든 조건", () => {
    const set = questionItemDrafts(
      questionSet({ id: uuid(1), questions: [question(), question()] }),
    );
    expect(set).toMatchObject({ skill: "reading", grade: "고1", version: 1 });
    expect(set.items[1]).toMatchObject({
      type: "주제",
      difficulty: "high",
      origin: "ai",
      assignable: false,
    });
    const { metadata } = set.items[1];
    expect(metadata).toMatchObject({
      ability: "main_idea",
      passage: {
        questionCount: 2,
        questionIndex: 2,
        paragraphs: 2,
        words: 27,
        sentences: 4,
        negatives: 2,
        text: "modified",
      },
      question: { path: { evidenceSentences: 1 }, open: null },
      source: { school: "가나고", label: "2학기 기말" },
      generation: { promptVersion: "v7", mode: "variation" },
    });
    if (metadata.skill !== "reading") throw new Error("지문형이 아니다");
    expect(metadata.question.path.evidenceAt).toBeCloseTo(0.67, 1);
    expect(set.items[0].metadata).toMatchObject({
      passage: { key: metadata.passage.key },
    });
  });

  it("🔴 묻는 낱말이 곧 정답인 유형은 낱말을 싣지 않는다", () => {
    const item = first({
      type: "공통 빈칸",
      prompt: "빈칸에 공통으로 들어갈 말을 쓰시오.\n____ one.\n____ two.",
      options: [],
      answer: "carry",
    });
    expect(item.metadata).toMatchObject({
      answer: { format: "short", choiceCount: null, position: null },
      question: {
        vocabularyTargets: [],
        blankUnit: "word",
        open: { answerWords: 1, conditions: 0, wordsGiven: false },
      },
    });
    expect(JSON.stringify({ ...item, text: null })).not.toContain('"carry"');
  });

  it("서술형의 조건과 주어진 낱말", () => {
    expect(
      first({
        type: "서술형",
        prompt:
          "<보기>의 단어를 써서 조건에 맞게 쓰시오.\n<조건>\n1. 6단어로 쓸 것\n2. 과거로 쓸 것\n<보기> plant / seed",
        options: [],
        answer: "Many plants could not make seeds.",
      }).metadata,
    ).toMatchObject({
      answer: { format: "sentence" },
      question: { open: { conditions: 2, wordsGiven: true, answerWords: 6 } },
    });
  });

  it("글을 가리키는 보기에는 낱말 겹침을 재지 않는다", () => {
    expect(
      first({
        type: "어법",
        options: ["are", "carry", "could", "make", "know"],
      }).metadata,
    ).toMatchObject({
      question: { path: { answerOverlap: null, distractorOverlap: null } },
    });
  });

  it("발문만 남긴다 — 문제용 지문은 빼고 밑줄 표지는 걷는다", () => {
    expect(
      stemOf(
        "다음 글의 <u>밑줄 친</u> 부분 중\n어법상 틀린 것은?\nBees <u>are</u> small.\n윗글",
      ),
    ).toBe("다음 글의 밑줄 친 부분 중 어법상 틀린 것은?");
    expect(stemOf("Which is true?\nBees fly.")).toBe("Which is true?");
  });
});
