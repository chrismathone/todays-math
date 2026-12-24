// @vitest-environment node
/**
 * 지문 과제의 속 — 문항 얼리기 · 채점 · 재응시 판정 · 학생용 투영 (보강 계획 단계 0 · 1 · 2 의 순수 함수).
 * 계획: docs/planning/english-classcard-parity-plan-20261223.md
 */
import { describe, expect, it } from "vitest";

import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  ENGLISH_READING_DEFAULT_RULES,
  englishReadingGradeSchema,
  englishReadingRulesSchema,
  englishReadingSnapshotSchema,
  type EnglishReadingAttemptState,
  type EnglishReadingRules,
  type EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";
import { englishReadingStudentViewSchema } from "@/contracts/englishReadingStudent.contract";
import {
  planNextReadingAttempt,
  readingSteps,
} from "@/lib/english/reading/attempt";
import {
  freezeReadingSnapshot,
  type ReadingSourceSet,
} from "@/lib/english/reading/freeze";
import {
  gradeReadingAttempt,
  hasAnswerParts,
  judgeReadingAnswer,
  normalizeReadingAnswer,
  readingGradingOf,
  splitAcceptedAnswers,
} from "@/lib/english/reading/grade";
import {
  projectReadingStudentView,
  readingReleased,
} from "@/lib/english/reading/projection";
import {
  readingFlowStart,
  readingFlowSubmit,
  readingFlowView,
  type ReadingFlowAttempt,
  type ReadingFlowTask,
} from "@/lib/english/reading/studentFlow";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";

const PASSAGE =
  "Scientists discovered a new kind of frog in the mountains. " +
  "It seems that the frog sleeps during the day. " +
  "The frog, which is smaller than a coin, lives near cold streams. " +
  "Many people want to protect its home.";

const q = (
  type: EnglishQuestion["type"],
  answer: string,
  extra: Partial<EnglishQuestion> = {},
): EnglishQuestion => ({
  type,
  prompt: `${type} 발문`,
  options: [],
  answer,
  explanation: `해설-${type}-비밀`,
  evidence: "Scientists discovered a new kind of frog in the mountains.",
  ...extra,
});

const FIVE = ["보기 가", "보기 나", "보기 다", "보기 라", "보기 마"];

const SOURCE: ReadingSourceSet = {
  id: "11111111-1111-4111-8111-111111111111",
  revision: 3,
  title: "개구리 지문",
  passage: PASSAGE,
  passageId: null,
  questions: [
    q("주제", "2", { options: FIVE }),
    q("어법", "4", {
      options: ["discovered", "seems", "is", "want", "its"],
      prompt:
        "Scientists ①<u>discovered</u> a new kind of frog. It ②<u>seems</u> that the frog sleeps. The frog ③<u>is</u> small. Many people ④<u>wants</u> to protect ⑤<u>its</u> home.",
    }),
    q("영영풀이", "discovered / discover"),
    q("단어 배열", "Many people want to protect its home.", {
      prompt:
        "많은 사람들이 그것의 집을 지키고 싶어 한다.\n( protect / want / its home / many people / to )",
    }),
    q(
      "문장 전환",
      "The frog seems to sleep during the day. / The frog appears to sleep during the day.",
    ),
    q("해석", "동전보다 작은 그 개구리는 차가운 시냇물 근처에 산다."),
    q("서술형", "They want to protect the frog's home."),
  ],
};

function frozen(sets: readonly ReadingSourceSet[] = [SOURCE]) {
  const result = freezeReadingSnapshot(sets);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.snapshot;
}

const idOf = (snapshot: EnglishReadingSnapshot, type: string) =>
  snapshot.sets[0]!.questions.find((question) => question.type === type)!.id;

const allIds = (snapshot: EnglishReadingSnapshot) =>
  snapshot.sets.flatMap((set) => set.questions.map((question) => question.id));

const stateOf = (
  snapshot: EnglishReadingSnapshot,
  answers: Record<string, string>,
  extra: Partial<EnglishReadingAttemptState> = {},
): EnglishReadingAttemptState => ({
  questionIds: allIds(snapshot),
  answers,
  step: 0,
  reviewed: false,
  ...extra,
});

/** 기계가 채점하는 넷을 다 맞힌 답 */
const machineRight = (snapshot: EnglishReadingSnapshot) => ({
  [idOf(snapshot, "주제")]: "2",
  [idOf(snapshot, "어법")]: "4",
  [idOf(snapshot, "영영풀이")]: "discover",
  [idOf(snapshot, "단어 배열")]: "many people want to protect its home",
});

describe("지문 과제 — 유형별 채점 방식", () => {
  it("번호 · 글자 대조 · 대조 뒤 판정 · 판정으로 가른다", () => {
    for (const type of [
      "주제",
      "내용 일치",
      "어법",
      "빈칸 추론",
      "문장 삽입",
      "어휘",
      "언급 없음",
    ] as const)
      expect(readingGradingOf(type)).toBe("choice");
    for (const type of [
      "원문 복원",
      "공통 빈칸",
      "영영풀이",
      "단어 배열",
    ] as const)
      expect(readingGradingOf(type)).toBe("exact");
    expect(readingGradingOf("문장 전환")).toBe("exactOrJudge");
    expect(readingGradingOf("해석")).toBe("judge");
    expect(readingGradingOf("서술형")).toBe("judge");
  });
});

describe("지문 과제 — 문항 얼리기", () => {
  it("문항마다 id 를 붙이고 정답을 채점할 꼴로 바꾼다", () => {
    const snapshot = frozen();
    expect(englishReadingSnapshotSchema.safeParse(snapshot).success).toBe(true);
    const set = snapshot.sets[0]!;
    expect(set.id).toBe("s1");
    expect(set.source).toEqual({ setId: SOURCE.id, revision: 3 });
    expect(set.questions.map((question) => question.id)).toEqual([
      "s1q1",
      "s1q2",
      "s1q3",
      "s1q4",
      "s1q5",
      "s1q6",
      "s1q7",
    ]);
    expect(set.questions[0]!.key).toEqual({ kind: "choice", choice: 2 });
    expect(set.questions[2]!.key).toEqual({
      kind: "text",
      accepted: ["discovered", "discover"],
    });
    expect(set.questions[4]!.grading).toBe("exactOrJudge");
    expect(set.questions[4]!.key).toEqual({
      kind: "text",
      accepted: [
        "The frog seems to sleep during the day.",
        "The frog appears to sleep during the day.",
      ],
    });
  });

  it("묶음은 문항을 빠짐없이 한 번씩 담고, 원 지문이 든 독해 묶음이 맨 뒤다", () => {
    const set = frozen().sets[0]!;
    const inBundles = set.bundles.flatMap((bundle) => bundle.questions).sort();
    expect(inBundles).toEqual(set.questions.map((x) => x.id).sort());
    const last = set.bundles.at(-1)!;
    expect(last.kind).toBe("독해");
    expect(last.passage).toBe(true);
    expect(set.bundles.slice(0, -1).every((bundle) => !bundle.passage)).toBe(
      true,
    );
  });

  it("얼린 뒤 원본 세트를 고쳐도 얼린 묶음은 그대로다", () => {
    const source: ReadingSourceSet = structuredClone(SOURCE);
    const snapshot = frozen([source]);
    const before = JSON.stringify(snapshot);
    source.passage = "다른 지문";
    source.questions[0]!.answer = "5";
    source.questions[0]!.options[0] = "바뀐 보기";
    source.questions.pop();
    expect(JSON.stringify(snapshot)).toBe(before);
  });

  it("세트가 여럿이면 세트마다 번호가 선다", () => {
    const second = { ...SOURCE, id: "22222222-2222-4222-8222-222222222222" };
    const snapshot = frozen([SOURCE, second]);
    expect(snapshot.sets.map((set) => set.id)).toEqual(["s1", "s2"]);
    expect(snapshot.sets[1]!.questions[0]!.id).toBe("s2q1");
    expect(new Set(allIds(snapshot)).size).toBe(14);
  });

  it("정답 번호가 보기 밖이거나 인정 답이 비면 얼리지 않고 자리를 알린다", () => {
    const broken: ReadingSourceSet = {
      ...SOURCE,
      questions: [
        q("주제", "6", { options: FIVE }),
        q("언급 없음", "5", { options: FIVE.slice(0, 4) }),
        q("영영풀이", " / "),
      ],
    };
    const result = freezeReadingSnapshot([broken]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.issues.map((issue) => [issue.set, issue.question])).toEqual([
      [0, 0],
      [0, 1],
      [0, 2],
    ]);
  });

  it("세트가 없으면 얼리지 않는다", () => {
    expect(freezeReadingSnapshot([]).ok).toBe(false);
  });
});

describe("지문 과제 — 답 다듬기", () => {
  it("대소문자 · 띄어쓰기 · 문장부호 · 따옴표 모양을 지운다", () => {
    expect(normalizeReadingAnswer("  Many  people, want to protect it. ")).toBe(
      "many people want to protect it",
    );
    expect(normalizeReadingAnswer("the frog’s home")).toBe("the frog's home");
    expect(normalizeReadingAnswer("“Hello,” she said!")).toBe("hello she said");
  });

  it("인정 답은 띄어 쓴 빗금으로만 나눈다", () => {
    expect(splitAcceptedAnswers("discovered / discover")).toEqual([
      "discovered",
      "discover",
    ]);
    expect(splitAcceptedAnswers("and/or")).toEqual(["and/or"]);
    expect(splitAcceptedAnswers(" a /  / a / b ")).toEqual(["a", "b"]);
  });
});

describe("지문 과제 — 한 문항 판정", () => {
  const snapshot = frozen();
  const question = (type: string) =>
    snapshot.sets[0]!.questions.find((x) => x.type === type)!;

  it("번호는 같아야 정답이다", () => {
    expect(judgeReadingAnswer(question("주제"), "2")).toBe("correct");
    expect(judgeReadingAnswer(question("주제"), "3")).toBe("wrong");
    expect(judgeReadingAnswer(question("주제"), "보기 나")).toBe("wrong");
  });

  it("낱말 · 문장은 다듬은 글자가 인정 답 가운데 하나와 같아야 정답이다", () => {
    expect(judgeReadingAnswer(question("영영풀이"), "Discover")).toBe(
      "correct",
    );
    expect(judgeReadingAnswer(question("영영풀이"), "discovers")).toBe("wrong");
    expect(
      judgeReadingAnswer(
        question("단어 배열"),
        "many people want to protect its home",
      ),
    ).toBe("correct");
    expect(
      judgeReadingAnswer(
        question("단어 배열"),
        "Many people want its home to protect.",
      ),
    ).toBe("wrong");
  });

  it("문장 전환은 같으면 정답, 다르면 판정 대기다", () => {
    expect(
      judgeReadingAnswer(
        question("문장 전환"),
        "the frog appears to sleep during the day",
      ),
    ).toBe("correct");
    expect(
      judgeReadingAnswer(
        question("문장 전환"),
        "The frog seems to be sleeping in the daytime.",
      ),
    ).toBe("pending");
  });

  it("해석 · 서술형은 판정 대기다", () => {
    expect(judgeReadingAnswer(question("해석"), "개구리는 작다")).toBe(
      "pending",
    );
    expect(judgeReadingAnswer(question("서술형"), "They protect it.")).toBe(
      "pending",
    );
  });

  it("답이 여러 칸이면(칸 이름이 서로 다르면) 기계가 가리지 않는다 — 한 칸만 써도, 전부 써도 판정 대기다", () => {
    for (const [answer, one] of [
      ["(A) because / (B) went", "(A) because"],
      ["① went / ② gone", "② gone"],
      ["(1) discovered / (2) seems", "(1) discovered"],
      ["1) went / 2) gone", "1) went"],
      // 한 칸에 다른 표현이 있어도 칸은 둘이다
      ["(가) went / gone / (나) because", "gone"],
    ] as const)
      for (const type of ["영영풀이", "공통 빈칸", "문장 전환"] as const) {
        const [frozenOne] = frozen([
          { ...SOURCE, questions: [q(type, answer)] },
        ]).sets[0]!.questions;
        const what = `${type} ${answer}`;
        expect(frozenOne, what).toMatchObject({
          grading: "judge",
          key: { kind: "text", accepted: [answer] },
        });
        for (const typed of [one, answer, "모르겠다"])
          expect(judgeReadingAnswer(frozenOne!, typed), what).toBe("pending");
        expect(judgeReadingAnswer(frozenOne!, " "), what).toBe("wrong");
      }
  });

  /** 한 문항만 얼린다 */
  const freezeOne = (question: EnglishQuestion, passage = PASSAGE) =>
    frozen([{ ...SOURCE, passage, questions: [question] }]).sets[0]!
      .questions[0]!;

  it("칸 이름은 괄호 · 마침표 · 쌍점 · 동그라미 어느 꼴이든 알아본다", () => {
    for (const answer of [
      "A) because / B) went",
      "A. because / B. went",
      "A: because / B: went",
      "[A] because / [B] went",
      "(a) because / (b) went",
      "가) because / 나) went",
      "㉠ because / ㉡ went",
      "ⓐ because / ⓑ went",
      "1. because / 2. went",
      "（A） because / （B） went",
      // 꼴이 섞여도 이름이 다르면 다른 칸이다
      "(A) because / B) went",
      // 빗금이 아니라 쉼표 · 줄바꿈으로 늘어놓은 칸
      "(A) because, (B) went",
      "A) because\nB) went",
    ])
      for (const type of ["영영풀이", "단어 배열", "문장 전환"] as const) {
        const one = freezeOne(
          q(type, answer, { prompt: "( go / went / gone )" }),
        );
        expect(one, `${type} ${answer}`).toMatchObject({
          grading: "judge",
          key: { kind: "text", accepted: [answer] },
        });
        expect(judgeReadingAnswer(one, "went"), answer).toBe("pending");
      }
  });

  it("같은 이름의 다른 꼴 · 이름처럼 생긴 수와 약어 · 문장 첫머리의 관사는 여러 칸이 아니다", () => {
    for (const answer of [
      "(A) because / A) since",
      "(A) because / (a) since",
      "1.5 / 2.5",
      "7:30 / 8:30",
      "A.M. / P.M.",
      "A frog sleeps. / I saw a frog.",
      "(a) frog / frog(s)",
    ])
      expect(freezeOne(q("영영풀이", answer)), answer).toMatchObject({
        grading: "exact",
        key: { accepted: answer.split(" / ") },
      });
  });

  it("칸 이름이 없어도 문항이 여러 빈칸을 물으면 기계가 가리지 않는다", () => {
    const answer = "because / went";
    for (const prompt of [
      "빈칸에 알맞은 말을 쓰시오.\nI ________ home ________ it rained.",
      "빈칸에 알맞은 말을 쓰시오.\nI (    ) home (    ) it rained.",
      "첫 글자로 시작하는 말을 쓰시오.\nI w____ home b____ it rained.",
      "빈칸 (A), (B)에 들어갈 말을 쓰시오.",
      "㉠과 ㉡에 들어갈 말을 쓰시오.",
      "밑줄 친 우리말을 각각 영어로 쓰시오.",
      "윗글에서 두 단어를 모두 찾아 쓰시오.",
      "어법에 어긋난 두 곳을 고쳐 쓰시오.",
      // 이름 붙은 두 빈칸에 저마다 공통인 말 — 칸은 여전히 둘이다
      "빈칸 (A)와 (B)에 각각 공통으로 들어갈 말을 쓰시오.",
    ])
      for (const type of ["영영풀이", "단어 배열", "문장 전환"] as const) {
        const one = freezeOne(q(type, answer, { prompt }));
        const what = `${type} ${prompt}`;
        expect(one, what).toMatchObject({
          grading: "judge",
          key: { kind: "text", accepted: [answer] },
        });
        for (const typed of ["because", "went", "because went"])
          expect(judgeReadingAnswer(one, typed), what).toBe("pending");
      }
    // 두 칸의 답이 같은 말이어도 칸은 둘이다
    expect(
      freezeOne(
        q("영영풀이", "to / to", { prompt: "I want ____ go ____ it." }),
      ),
    ).toMatchObject({ grading: "judge", key: { accepted: ["to / to"] } });
    // 빈칸이 발문이 아니라 지문에 있을 때 — 발문이 빈칸을 물을 때만 본다
    const holes = "I ____ home ____ it rained. Scientists slept.";
    const ask = (prompt: string) =>
      freezeOne(q("영영풀이", answer, { prompt }), holes).grading;
    expect(ask("윗글의 빈칸에 들어갈 말을 쓰시오.")).toBe("judge");
    expect(ask("다음 영영풀이에 해당하는 단어를 쓰시오.")).toBe("exact");
  });

  it("공통 빈칸은 빈칸이 여럿이어도 답은 한 낱말이다 — 빗금은 다른 표현이다", () => {
    const prompt =
      "빈칸에 공통으로 들어갈 말을 쓰시오.\n① I know ________ he left.\n② The frog ________ sleeps is small.\n③ It seems ________ it rained.";
    for (const type of ["공통 빈칸", "영영풀이"] as const) {
      const one = freezeOne(q(type, "that / which", { prompt }));
      expect(one, type).toMatchObject({
        grading: "exact",
        key: { kind: "text", accepted: ["that", "which"] },
      });
      expect(judgeReadingAnswer(one, "That"), type).toBe("correct");
      expect(judgeReadingAnswer(one, "what"), type).toBe("wrong");
    }
    // 발문에 «공통»이 없어도 유형이 말해 준다
    expect(
      freezeOne(
        q("공통 빈칸", "that / which", {
          prompt: "알맞은 말은?\nI know ____ .\nIt seems ____ .",
        }),
      ).grading,
    ).toBe("exact");
  });

  it("빈칸이 하나인 틀 · 답이 하나인 문항은 지금처럼 기계가 먼저 견준다", () => {
    const alternates = "The frog seems to sleep. / The frog appears to sleep.";
    expect(
      freezeOne(
        q("문장 전환", alternates, {
          prompt:
            "두 문장을 한 문장으로 바꿔 쓰시오.\nIt seems that the frog sleeps.\n→ The frog ________.",
        }),
      ),
    ).toMatchObject({
      grading: "exactOrJudge",
      key: { accepted: alternates.split(" / ") },
    });
    const word = q("원문 복원", "discovered", {
      prompt:
        "원문에 쓰인 단어를 넣어 문장을 완성하시오.\nScientists ________ a new kind of frog.\n(첫 글자: d, 10글자)",
    });
    expect(freezeOne(word).grading).toBe("exact");
    // 빈칸이 여럿이어도 인정 답이 하나면 한 조각으로 정답이 될 수 없다
    expect(
      freezeOne(
        q("단어 배열", "Many people want to protect its home.", {
          prompt:
            "Many people ____ ____ ____ its home.\n( protect / want / to )",
        }),
      ).grading,
    ).toBe("exact");
  });

  it("얼린 여러 칸 답은 나중에 다시 보아도 여러 칸이다 — AI 판정 앞의 거름이 이것을 본다", () => {
    expect(hasAnswerParts(["because / went"])).toBe(true);
    expect(hasAnswerParts(["(A) because / (B) went"])).toBe(true);
    expect(hasAnswerParts(["because", "since"])).toBe(false);
    expect(hasAnswerParts(["and/or"])).toBe(false);
  });

  it("칸 이름이 없거나 하나뿐이면 빗금은 같은 답의 다른 표현이다", () => {
    for (const [answer, accepted] of [
      ["discovered / discover", ["discovered", "discover"]],
      ["(A) because / (A) since", ["(A) because", "(A) since"]],
      ["(A) because / since", ["(A) because", "since"]],
    ] as const) {
      const [frozenOne] = frozen([
        { ...SOURCE, questions: [q("영영풀이", answer)] },
      ]).sets[0]!.questions;
      expect(frozenOne, answer).toMatchObject({
        grading: "exact",
        key: { kind: "text", accepted },
      });
      for (const typed of accepted)
        expect(judgeReadingAnswer(frozenOne!, typed), typed).toBe("correct");
      expect(judgeReadingAnswer(frozenOne!, "found"), answer).toBe("wrong");
    }
  });

  it("빈 답은 어느 유형이든 오답이다", () => {
    for (const type of ["주제", "영영풀이", "문장 전환", "해석", "서술형"]) {
      expect(judgeReadingAnswer(question(type), undefined)).toBe("wrong");
      expect(judgeReadingAnswer(question(type), "  . ")).toBe("wrong");
    }
  });
});

describe("지문 과제 — 한 차수 채점", () => {
  const snapshot = frozen();

  it("맞은 수 · 판정 대기 · 점수를 낸다. 판정 대기는 점수에 아직 들지 않는다", () => {
    const grade = gradeReadingAttempt(
      snapshot,
      stateOf(snapshot, {
        ...machineRight(snapshot),
        [idOf(snapshot, "문장 전환")]: "The frog sleeps.",
        [idOf(snapshot, "해석")]: "개구리는 산다",
      }),
    );
    expect(englishReadingGradeSchema.safeParse(grade).success).toBe(true);
    expect(grade.total).toBe(7);
    expect(grade.correct).toBe(4);
    expect(grade.pending).toBe(2);
    expect(grade.provisional).toBe(true);
    expect(grade.score).toBe(57);
    expect(grade.verdicts[idOf(snapshot, "서술형")]).toEqual({
      verdict: "wrong",
      by: "machine",
    });
  });

  it("오답만 다시 푼 차수는 안 낸 문항의 앞 판정을 그대로 잇는다", () => {
    const first = gradeReadingAttempt(
      snapshot,
      stateOf(snapshot, {
        ...machineRight(snapshot),
        [idOf(snapshot, "주제")]: "1",
      }),
    );
    expect(first.correct).toBe(3);
    const retry = gradeReadingAttempt(
      snapshot,
      stateOf(
        snapshot,
        { [idOf(snapshot, "주제")]: "2" },
        { questionIds: [idOf(snapshot, "주제")] },
      ),
      first,
    );
    expect(retry.total).toBe(7);
    expect(retry.correct).toBe(4);
    expect(retry.verdicts[idOf(snapshot, "어법")]).toEqual(
      first.verdicts[idOf(snapshot, "어법")],
    );
  });

  it("낼 문항에 없는 id 의 답은 무시한다", () => {
    const grade = gradeReadingAttempt(
      snapshot,
      stateOf(snapshot, { ...machineRight(snapshot), s9q9: "2" }),
    );
    expect(Object.keys(grade.verdicts).sort()).toEqual(allIds(snapshot).sort());
  });
});

describe("지문 과제 — 응시 규칙", () => {
  const snapshot = frozen();
  const rules = (patch: Partial<EnglishReadingRules> = {}) =>
    englishReadingRulesSchema.parse({
      ...ENGLISH_READING_DEFAULT_RULES,
      ...patch,
    });
  const wrongTopic = () =>
    gradeReadingAttempt(
      snapshot,
      stateOf(snapshot, {
        ...machineRight(snapshot),
        [idOf(snapshot, "주제")]: "1",
      }),
    );

  it("기본 규칙은 목표 70 · 응시 3회 · 오답만 다시 · 해설을 본 뒤 재응시다", () => {
    expect(ENGLISH_READING_DEFAULT_RULES).toMatchObject({
      passMark: 70,
      maxAttempts: 3,
      retryWrongOnly: true,
      reviewBeforeRetry: true,
      release: "afterSubmit",
      answerOnly: false,
    });
  });

  it("해설을 본 뒤 재응시는 정답을 제출 직후에 열 때만 켤 수 있다", () => {
    expect(
      englishReadingRulesSchema.safeParse({
        ...ENGLISH_READING_DEFAULT_RULES,
        release: "afterDue",
        retryWrongOnly: false,
      }).success,
    ).toBe(false);
    expect(
      englishReadingRulesSchema.safeParse({
        ...ENGLISH_READING_DEFAULT_RULES,
        release: "afterDue",
        retryWrongOnly: false,
        reviewBeforeRetry: false,
      }).success,
    ).toBe(true);
  });

  it("첫 응시는 모든 문항을 낸다", () => {
    expect(planNextReadingAttempt(snapshot, rules(), [])).toEqual({
      allowed: true,
      ordinal: 1,
      questionIds: allIds(snapshot),
    });
  });

  it("푸는 중이면 새 차수를 열지 않는다", () => {
    expect(
      planNextReadingAttempt(snapshot, rules(), [
        { grade: null, reviewed: false },
      ]),
    ).toEqual({ allowed: false, reason: "open" });
  });

  it("목표에 못 미치면 해설을 본 뒤에 틀린 문항만 다시 낸다", () => {
    const grade = wrongTopic();
    expect(
      planNextReadingAttempt(snapshot, rules(), [{ grade, reviewed: false }]),
    ).toEqual({ allowed: false, reason: "review" });
    const next = planNextReadingAttempt(snapshot, rules(), [
      { grade, reviewed: true },
    ]);
    expect(next).toEqual({
      allowed: true,
      ordinal: 2,
      questionIds: [
        idOf(snapshot, "주제"),
        idOf(snapshot, "문장 전환"),
        idOf(snapshot, "해석"),
        idOf(snapshot, "서술형"),
      ],
    });
  });

  it("오답만 다시를 끄면 전부 다시 낸다", () => {
    const next = planNextReadingAttempt(
      snapshot,
      rules({ retryWrongOnly: false, reviewBeforeRetry: false }),
      [{ grade: wrongTopic(), reviewed: false }],
    );
    expect(next).toMatchObject({
      allowed: true,
      questionIds: allIds(snapshot),
    });
  });

  it("목표를 넘겼으면 다시 열지 않는다", () => {
    const grade = wrongTopic();
    expect(
      planNextReadingAttempt(snapshot, rules({ passMark: 40 }), [
        { grade, reviewed: true },
      ]),
    ).toEqual({ allowed: false, reason: "passed" });
  });

  it("응시 횟수를 다 쓰면 열지 않는다", () => {
    const grade = wrongTopic();
    expect(
      planNextReadingAttempt(snapshot, rules({ maxAttempts: 2 }), [
        { grade, reviewed: true },
        { grade, reviewed: true },
      ]),
    ).toEqual({ allowed: false, reason: "exhausted" });
  });

  it("틀린 것은 없고 판정 대기만 남았으면 판정을 기다린다", () => {
    const grade = gradeReadingAttempt(
      snapshot,
      stateOf(snapshot, {
        ...machineRight(snapshot),
        [idOf(snapshot, "문장 전환")]: "The frog sleeps in the day.",
        [idOf(snapshot, "해석")]: "개구리는 산다",
        [idOf(snapshot, "서술형")]: "They protect it.",
      }),
    );
    expect(grade.pending).toBe(3);
    expect(
      planNextReadingAttempt(snapshot, rules(), [{ grade, reviewed: true }]),
    ).toEqual({ allowed: false, reason: "pending" });
  });

  it("목표 점수가 없으면 틀린 문항이 남아 있는 동안 다시 연다", () => {
    const grade = wrongTopic();
    expect(
      planNextReadingAttempt(snapshot, rules({ passMark: null }), [
        { grade, reviewed: true },
      ]),
    ).toMatchObject({ allowed: true, ordinal: 2 });
  });
});

describe("지문 과제 — 푸는 차례", () => {
  it("묶음 차례대로 걸음을 세우고, 낼 문항이 없는 묶음은 건너뛴다", () => {
    const snapshot = frozen();
    const steps = readingSteps(snapshot, allIds(snapshot));
    expect(steps.flatMap((step) => step.questionIds).sort()).toEqual(
      allIds(snapshot).sort(),
    );
    expect(steps.at(-1)!.passage).toBe(true);
    const one = readingSteps(snapshot, [idOf(snapshot, "주제")]);
    expect(one).toHaveLength(1);
    expect(one[0]!.questionIds).toEqual([idOf(snapshot, "주제")]);
  });
});

describe("지문 과제 — 문항 순서 섞기", () => {
  const second = { ...SOURCE, id: "22222222-2222-4222-8222-222222222222" };
  const snapshot = frozen([SOURCE, second]);
  const NOW = new Date("2026-12-20T03:00:00.000Z");
  /** 늘 0 — 묶음마다 [a, b, c] 가 [b, c, a] 가 된다(문항이 둘 이상이면 종이 차례와 반드시 다르다) */
  const zero = () => 0;
  const rotated = (ids: readonly string[]) => [...ids.slice(1), ids[0]!];
  const taskOf = (patch: Partial<EnglishReadingRules>): ReadingFlowTask => ({
    title: "섞는 과제",
    snapshot,
    rules: englishReadingRulesSchema.parse({
      ...ENGLISH_READING_DEFAULT_RULES,
      ...patch,
    }),
    end_date: "2026-12-31",
    released_at: null,
    extra_attempts: 0,
  });
  const started = (
    task: ReadingFlowTask,
    random: () => number,
    before: readonly ReadingFlowAttempt[] = [],
  ): ReadingFlowAttempt => {
    const next = readingFlowStart(
      task,
      before,
      { attempt: before.length + 1 },
      NOW,
      random,
    );
    if (next.open) throw new Error("이미 푸는 중");
    return {
      ordinal: next.ordinal,
      revision: 1,
      state: next.state,
      grade: null,
      started_at: NOW.toISOString(),
    };
  };
  const questionsOf = (
    task: ReadingFlowTask,
    attempts: readonly ReadingFlowAttempt[],
  ) =>
    readingFlowView(task, attempts, NOW).sets.flatMap((set) =>
      set.bundles.map((bundle) => bundle.questions),
    );
  const paperBundles = snapshot.sets.flatMap((set) =>
    set.bundles.map((bundle) => bundle.questions),
  );
  const lastStep = paperBundles.length - 1;

  it("규칙의 기본은 끔이고, 칸이 없는 옛 규칙도 끔으로 읽는다", () => {
    expect(ENGLISH_READING_DEFAULT_RULES.shuffle).toBe(false);
    const { shuffle: _shuffle, ...old } = ENGLISH_READING_DEFAULT_RULES;
    void _shuffle;
    expect(englishReadingRulesSchema.parse(old)).toEqual(
      ENGLISH_READING_DEFAULT_RULES,
    );
  });

  it("답만 넣는 과제와 같이 켜면 까닭을 적어 거절한다", () => {
    const result = englishReadingRulesSchema.safeParse({
      ...ENGLISH_READING_DEFAULT_RULES,
      answerOnly: true,
      shuffle: true,
    });
    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["shuffle"],
        message:
          "답만 넣는 과제는 종이의 문항 차례를 따릅니다. 문항 순서를 섞을 수 없습니다.",
      }),
    ]);
  });

  it("끄면 종이 차례 그대로이고 난수를 부르지 않는다", () => {
    const task = taskOf({});
    const attempt = started(task, () => {
      throw new Error("난수를 불렀다");
    });
    expect(attempt.state.questionIds).toEqual(allIds(snapshot));
    attempt.state.step = lastStep;
    expect(
      questionsOf(task, [attempt]).map((xs) => xs.map((x) => x.id)),
    ).toEqual(paperBundles);
  });

  it("켜면 묶음 안에서만 바뀐다 — 세트 · 묶음의 차례와 보기는 그대로고, 번호는 푸는 차례로 1번부터다", () => {
    expect(paperBundles.some((ids) => ids.length > 1)).toBe(true);
    const task = taskOf({ shuffle: true });
    const attempt = started(task, zero);
    attempt.state.step = lastStep;
    const shown = questionsOf(task, [attempt]);
    expect(shown.map((xs) => xs.map((x) => x.id))).toEqual(
      paperBundles.map(rotated),
    );
    const view = readingFlowView(task, [attempt], NOW);
    expect(view.sets.map((set) => set.id)).toEqual(["s1", "s2"]);
    expect(
      view.sets.map((set) => set.bundles.map((bundle) => bundle.kind)),
    ).toEqual(
      snapshot.sets.map((set) => set.bundles.map((bundle) => bundle.kind)),
    );
    // 원장님 2026-12-24 «문제 순서 랜덤했으면 문제 번호는 알아서 매겨야지» — 세트를 넘어서도 이어진다
    expect(shown.flat().map((question) => question.number)).toEqual(
      allIds(snapshot).map((_, index) => index + 1),
    );
    expect(
      shown.flat().find((question) => question.label === "주제")!.options,
    ).toEqual(FIVE);
  });

  it("난수가 1 에 붙어도 문항을 빠뜨리거나 겹치지 않는다", () => {
    const state = started(taskOf({ shuffle: true }), () => 1 - 2 ** -53).state;
    expect([...state.questionIds].sort()).toEqual(allIds(snapshot).sort());
  });

  it("섞지 않아도 번호는 푸는 차례다 — 뒤에 있던 변형 문항을 먼저 내도 1번부터 시작한다", () => {
    const task = taskOf({});
    const attempt = started(task, zero);
    const first = questionsOf(task, [attempt])[0]!;
    // 세트에서는 2번 · 4번이던 변형 문항이 첫 묶음이다
    expect(first.map((x) => [x.id, x.number])).toEqual([
      ["s1q2", 1],
      ["s1q4", 2],
    ]);
    attempt.state.step = lastStep;
    expect(
      questionsOf(task, [attempt])
        .flat()
        .map((x) => x.number),
    ).toEqual(allIds(snapshot).map((_, index) => index + 1));
  });

  it("답만 넣는 과제의 번호는 종이의 번호다 — 세트마다 1번부터", () => {
    const task = taskOf({ answerOnly: true });
    const attempt = started(task, zero);
    attempt.state.step = 1;
    expect(
      questionsOf(task, [attempt])
        .flat()
        .map((x) => `${x.id} ${x.number}`),
    ).toEqual(
      snapshot.sets.flatMap((set) =>
        set.questions.map((question) => `${question.id} ${question.number}`),
      ),
    );
  });

  it("제출해도 결과 · 해설은 푼 차례와 번호 그대로다", () => {
    const task = taskOf({ shuffle: true });
    const attempt = started(task, zero);
    attempt.state.step = lastStep;
    const { state, grade } = readingFlowSubmit(
      task,
      [attempt],
      { attempt: 1, revision: 1, answers: {} },
      NOW,
    );
    expect(state.questionIds).toEqual(paperBundles.flatMap(rotated));
    const pairs = (attempts: readonly ReadingFlowAttempt[]) =>
      questionsOf(task, attempts)
        .flat()
        .map((x) => [x.id, x.number]);
    // «3번을 틀렸다»고 기억하는 학생이 결과에서 다른 3번을 보지 않는다
    expect(pairs([{ ...attempt, state, grade }])).toEqual(pairs([attempt]));
  });

  it("다음 차수는 다시 섞는다 — 앞 차수의 차례를 잇지 않는다", () => {
    const task = taskOf({ shuffle: true, reviewBeforeRetry: false });
    const first = started(task, zero);
    first.state.step = lastStep;
    const { state, grade } = readingFlowSubmit(
      task,
      [first],
      { attempt: 1, revision: 1, answers: {} },
      NOW,
    );
    const before = [{ ...first, state, grade }];
    // 전부 틀렸으므로 같은 문항이다 — 난수가 다르면 차례가 다르다
    const again = started(task, () => 0.999, before);
    expect(again.ordinal).toBe(2);
    expect(again.state.questionIds).toEqual(paperBundles.flat());
    expect(again.state.questionIds).not.toEqual(first.state.questionIds);
    expect(started(task, zero, before).state.questionIds).toEqual(
      paperBundles.flatMap(rotated),
    );
  });
});

describe("지문 과제 — 제한 시간이 끝나는 바로 그 순간", () => {
  it("시계가 0 이 된 같은 밀리초부터 중간 묶음의 제출을 받는다 — 1ms 전에는 받지 않는다", () => {
    const task: ReadingFlowTask = {
      title: "시간 과제",
      snapshot: frozen(),
      rules: englishReadingRulesSchema.parse({
        ...ENGLISH_READING_DEFAULT_RULES,
        timeLimitMinutes: 10,
      }),
      end_date: "2026-12-31",
      released_at: null,
      extra_attempts: 0,
    };
    const began = new Date("2026-12-20T03:00:00.000Z");
    const next = readingFlowStart(task, [], { attempt: 1 }, began, () => 0);
    if (next.open) throw new Error("이미 푸는 중");
    const attempt: ReadingFlowAttempt = {
      ordinal: 1,
      revision: 1,
      state: next.state,
      grade: null,
      started_at: began.toISOString(),
    };
    const view = readingFlowView(task, [attempt], began);
    expect(view.attempt!.steps).toBeGreaterThan(1);
    const ends = Date.parse(view.attempt!.endsAt!);
    const submitAt = (ms: number) =>
      readingFlowSubmit(
        task,
        [attempt],
        { attempt: 1, revision: 1, answers: {} },
        new Date(ms),
      );
    expect(() => submitAt(ends - 1)).toThrow("아직 풀지 않은 묶음이 있습니다.");
    expect(submitAt(ends).grade.total).toBe(7);
  });
});

describe("지문 과제 — 학생에게 가는 것", () => {
  const snapshot = frozen();
  const base = {
    title: "개구리 과제",
    dueDate: "2026-12-31",
    snapshot,
    rules: ENGLISH_READING_DEFAULT_RULES,
    closed: false,
    now: new Date("2026-12-20T03:00:00.000Z"),
  };
  const SECRETS = [
    "해설-",
    "appears to sleep",
    "discovered / discover",
    "동전보다 작은",
    "evidence",
    "accepted",
    '"key"',
    '"grading"',
    '"source"',
    SOURCE.id,
  ];

  it("시작 전에는 문항을 싣지 않는다", () => {
    const view = projectReadingStudentView({
      ...base,
      attempts: [],
      released: false,
    });
    expect(englishReadingStudentViewSchema.safeParse(view).success).toBe(true);
    expect(view.attempt).toBeNull();
    expect(view.sets).toEqual([]);
    expect(view.next).toEqual({ allowed: true, reason: null });
  });

  it("푸는 중에는 지금 묶음까지만 싣고, 정답 · 해설 · 근거는 어디에도 없다", () => {
    const firstId = readingSteps(snapshot, allIds(snapshot))[0]!
      .questionIds[0]!;
    const state = stateOf(snapshot, { [firstId]: "3" });
    const view = projectReadingStudentView({
      ...base,
      attempts: [{ ordinal: 1, state, grade: null }],
      released: false,
    });
    expect(englishReadingStudentViewSchema.safeParse(view).success).toBe(true);
    const text = JSON.stringify(view);
    for (const secret of SECRETS) expect(text).not.toContain(secret);
    // 원 지문은 독해 묶음에만 실리고, 거기 닿기 전에는 가지 않는다
    expect(text).not.toContain("smaller than a coin");
    const bundles = view.sets.flatMap((set) => set.bundles);
    expect(bundles).toHaveLength(1);
    expect(bundles[0]!.state).toBe("open");
    expect(view.attempt).toMatchObject({
      ordinal: 1,
      status: "open",
      step: 0,
      score: null,
    });
    expect(view.attempt!.steps).toBe(
      readingSteps(snapshot, allIds(snapshot)).length,
    );
    const first = bundles[0]!.questions.find((x) => x.id === firstId)!;
    expect(first.answer).toBe("3");
    expect(first.result).toBeNull();
    expect(first.review).toBeNull();
  });

  it("앞 묶음은 잠기고, 원 지문은 독해 묶음에 닿았을 때 실린다", () => {
    const steps = readingSteps(snapshot, allIds(snapshot));
    const state = stateOf(snapshot, {}, { step: steps.length - 1 });
    const view = projectReadingStudentView({
      ...base,
      attempts: [{ ordinal: 1, state, grade: null }],
      released: false,
    });
    const bundles = view.sets.flatMap((set) => set.bundles);
    expect(bundles).toHaveLength(steps.length);
    expect(
      bundles.slice(0, -1).every((bundle) => bundle.state === "locked"),
    ).toBe(true);
    expect(bundles.at(-1)!.state).toBe("open");
    expect(bundles.at(-1)!.passage).toBe(PASSAGE);
    expect(
      bundles.slice(0, -1).every((bundle) => bundle.passage === null),
    ).toBe(true);
  });

  it("제출 뒤 정답을 열지 않았으면 점수와 맞은 수만 보인다 — 문항별 정오는 없다", () => {
    const state = stateOf(snapshot, machineRight(snapshot), {
      step: readingSteps(snapshot, allIds(snapshot)).length - 1,
    });
    const grade = gradeReadingAttempt(snapshot, state);
    const view = projectReadingStudentView({
      ...base,
      attempts: [{ ordinal: 1, state, grade }],
      released: false,
    });
    expect(englishReadingStudentViewSchema.safeParse(view).success).toBe(true);
    const text = JSON.stringify(view);
    for (const secret of SECRETS) expect(text).not.toContain(secret);
    expect(view.attempt).toMatchObject({
      status: "submitted",
      score: 57,
      correct: 4,
      total: 7,
      provisional: false,
      released: false,
    });
    const questions = view.sets.flatMap((set) =>
      set.bundles.flatMap((bundle) => bundle.questions),
    );
    expect(questions).toHaveLength(7);
    expect(questions.every((x) => x.result === null)).toBe(true);
    expect(questions.every((x) => x.review === null)).toBe(true);
    expect(view.next).toEqual({ allowed: false, reason: "review" });
  });

  it("정답을 열면 정답과 해설이 실린다 — 근거와 채점 칸은 그때도 안 간다", () => {
    const state = stateOf(snapshot, machineRight(snapshot), { reviewed: true });
    const grade = gradeReadingAttempt(snapshot, state);
    const view = projectReadingStudentView({
      ...base,
      attempts: [{ ordinal: 1, state, grade }],
      released: true,
    });
    expect(englishReadingStudentViewSchema.safeParse(view).success).toBe(true);
    const questions = view.sets.flatMap((set) =>
      set.bundles.flatMap((bundle) => bundle.questions),
    );
    expect(view.attempt!.released).toBe(true);
    expect(questions.find((x) => x.label === "주제")!.result).toBe("correct");
    expect(questions.find((x) => x.label === "해석")!.result).toBe("wrong");
    expect(questions.find((x) => x.label === "주제")!.review).toEqual({
      answer: "2",
      explanation: "해설-주제-비밀",
    });
    expect(questions.find((x) => x.label === "영영풀이")!.review!.answer).toBe(
      "discovered / discover",
    );
    const text = JSON.stringify(view);
    for (const secret of [
      "evidence",
      "accepted",
      '"key"',
      '"grading"',
      SOURCE.id,
    ])
      expect(text).not.toContain(secret);
    expect(view.next).toMatchObject({ allowed: true });
    expect(view.history).toEqual([
      { ordinal: 1, score: 57, provisional: false },
    ]);
  });

  it("답만 넣는 과제는 발문 · 보기 글 · 지문을 싣지 않는다", () => {
    const rules = englishReadingRulesSchema.parse({
      ...ENGLISH_READING_DEFAULT_RULES,
      answerOnly: true,
    });
    const view = projectReadingStudentView({
      ...base,
      rules,
      attempts: [{ ordinal: 1, state: stateOf(snapshot, {}), grade: null }],
      released: false,
    });
    expect(englishReadingStudentViewSchema.safeParse(view).success).toBe(true);
    const bundles = view.sets.flatMap((set) => set.bundles);
    // 종이로 푸는 과제는 묶음을 가르지 않는다 — 한 걸음에 전부
    expect(bundles).toHaveLength(1);
    const questions = bundles.flatMap((bundle) => bundle.questions);
    expect(questions).toHaveLength(7);
    expect(
      questions.every((x) => x.prompt === null && x.options === null),
    ).toBe(true);
    expect(questions.find((x) => x.label === "주제")!.choices).toBe(5);
    expect(questions.find((x) => x.label === "해석")!.choices).toBe(0);
    expect(JSON.stringify(view)).not.toContain("frog");
  });

  it("발문과 보기는 종이와 같은 규칙으로 가른 «그릴 꼴»로 간다 — 꺾쇠 표기는 글자로 가지 않는다", () => {
    const source: ReadingSourceSet = {
      ...SOURCE,
      questions: [
        SOURCE.questions[1]!, // 어법 — ①<u>…</u>
        q("주제", "2", {
          options: ["① 보기 가", "② 보기 나", "보기 다", "④", "⑤ 보기 마"],
          prompt: "글의 주제로 <u>알맞은</u> 것은?",
        }),
        q("내용 일치", "1", {
          options: FIVE,
          prompt: "윗글의 내용과 일치하지 않는 것은? 사용하지 않고 고르시오.",
        }),
        q("문장 삽입", "3", {
          options: ["①", "②", "③", "④", "⑤"],
          prompt: "A ( ① ) B ( ② ) C ( ③ ) D ( ④ ) E ( ⑤ ) F",
        }),
      ],
    };
    const frozen = freezeReadingSnapshot([source]);
    if (!frozen.ok) throw new Error("얼리기 실패");
    const state = stateOf(frozen.snapshot, {});
    // 제출하고 정답을 연 차수 — 모든 묶음이 실린다
    const view = projectReadingStudentView({
      ...base,
      snapshot: frozen.snapshot,
      attempts: [
        {
          ordinal: 1,
          state,
          grade: gradeReadingAttempt(frozen.snapshot, state),
        },
      ],
      released: true,
    });
    const byLabel = (label: string) =>
      view.sets
        .flatMap((set) => set.bundles)
        .flatMap((bundle) => bundle.questions)
        .find((x) => x.label === label)!;
    // 어법 — 번호는 선 밖, 표현만 밑줄
    const grammar = byLabel("어법").prompt!;
    expect(grammar.slice(0, 4)).toEqual([
      { text: "Scientists ①", underline: false, strong: false },
      { text: "discovered", underline: true, strong: false },
      { text: " a new kind of frog. It ②", underline: false, strong: false },
      { text: "seems", underline: true, strong: false },
    ]);
    expect(JSON.stringify(grammar)).not.toContain("<u>");
    // 밑줄 유형이 아니면 표기를 글자 그대로 둔다(지면과 같다)
    expect(byLabel("주제").prompt).toEqual([
      {
        text: "글의 주제로 <u>알맞은</u> 것은?",
        underline: false,
        strong: false,
      },
    ]);
    // 발문의 부정어는 굵은 밑줄 — «것» 바로 앞일 때만(수학과 같은 함수)
    expect(byLabel("내용 일치").prompt).toEqual([
      { text: "윗글의 내용과 일치하지 ", underline: false, strong: false },
      { text: "않는", underline: true, strong: true },
      {
        text: " 것은? 사용하지 않고 고르시오.",
        underline: false,
        strong: false,
      },
    ]);
    // 보기 글이 자기 번호로 시작하면 그 번호를 걷고, 번호뿐이면 빈 글
    expect(byLabel("주제").options).toEqual([
      "보기 가",
      "보기 나",
      "보기 다",
      "",
      "보기 마",
    ]);
    // 발문 속 번호가 곧 보기인 문항은 보기 글이 없다 — 번호만 고른다
    expect(byLabel("문장 삽입").options).toEqual(["", "", "", "", ""]);
    expect(byLabel("문장 삽입").choices).toBe(5);
  });
});

describe("지문 과제 — 정답을 여는 때", () => {
  const at = { today: "2026-12-20", dueDate: "2026-12-25", manualAt: null };

  it("제출 직후 · 마감 뒤 · 교사가 열 때", () => {
    expect(readingReleased("afterSubmit", { ...at, submitted: true })).toBe(
      true,
    );
    expect(readingReleased("afterSubmit", { ...at, submitted: false })).toBe(
      false,
    );
    expect(readingReleased("afterDue", { ...at, submitted: true })).toBe(false);
    expect(
      readingReleased("afterDue", {
        ...at,
        submitted: true,
        today: "2026-12-26",
      }),
    ).toBe(true);
    expect(
      readingReleased("afterDue", { ...at, submitted: true, dueDate: null }),
    ).toBe(false);
    expect(readingReleased("manual", { ...at, submitted: true })).toBe(false);
    expect(
      readingReleased("manual", {
        ...at,
        submitted: true,
        manualAt: "2026-12-20T03:00:00.000Z",
      }),
    ).toBe(true);
    // 제출하지 않은 학생에게는 어느 방식이든 열지 않는다
    expect(
      readingReleased("manual", {
        ...at,
        submitted: false,
        manualAt: "2026-12-20T03:00:00.000Z",
      }),
    ).toBe(false);
  });
});

describe("지문 과제 — 스위치", () => {
  it("글자 그대로 on 일 때만 켜진다", () => {
    expect(readingTaskEnabled({})).toBe(false);
    expect(readingTaskEnabled({ ENGLISH_READING_TASK: "on" })).toBe(true);
    for (const value of ["ON", "true", " on", "1", ""])
      expect(readingTaskEnabled({ ENGLISH_READING_TASK: value })).toBe(false);
  });
});
