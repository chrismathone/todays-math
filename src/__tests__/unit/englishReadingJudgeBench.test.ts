// @vitest-environment node
/**
 * 지문 과제 판정 제안 — 본보기 묶음의 꼴과 재는 도구. 모델은 부르지 않는다(가짜 응답 · 가짜 호출만).
 */
import { describe, expect, it, vi } from "vitest";

import { ENGLISH_READING_SUGGESTION_TYPES } from "@/contracts/englishReadingSuggestion.contract";
import { JUDGE_MODEL_CATEGORIES } from "@/lib/english/reading/judge/prompt";

import {
  JUDGE_CASE_FOCUSES,
  judgeCaseFileSchema,
  judgeCasesOf,
  readJudgeCaseFile,
  requestFingerprint,
  type JudgeCase,
} from "../../../scripts/qa/english-bench/reading-judge/cases";
import {
  JUDGE_CANDIDATES,
  collectJudgeResponses,
  planJudgeRun,
} from "../../../scripts/qa/english-bench/reading-judge/run";
import {
  renderJudgeScore,
  scoreJudgeResponses,
} from "../../../scripts/qa/english-bench/reading-judge/score";

const FILE = readJudgeCaseFile();
const CASES = judgeCasesOf(FILE);
const ASKED = CASES.filter((one) => one.request);

const say = (over: Record<string, unknown>) =>
  JSON.stringify({ note: "까닭", confidence: "high", ...over });
const responsesOf = (answer: (one: JudgeCase) => string) =>
  Object.fromEntries(ASKED.map((one) => [one.id, answer(one)]));
const score = (answer: (one: JudgeCase) => string) =>
  scoreJudgeResponses(CASES, {
    model: "가짜",
    fingerprint: requestFingerprint(CASES),
    responses: responsesOf(answer),
  });
const perfect = (one: JudgeCase) =>
  say({ verdict: one.verdict, category: one.category });
const count = (verdict: JudgeCase["verdict"], of = ASKED) =>
  of.filter((one) => one.verdict === verdict).length;

describe("본보기 묶음", () => {
  it("합성이라고 머리에 적혀 있고 id 가 겹치지 않는다", () => {
    expect(FILE.notice).toContain("합성 본보기");
    expect(FILE.notice).toContain("교사가 매긴 키가 아니다");
    expect(new Set(CASES.map((one) => one.id)).size).toBe(CASES.length);
    expect(new Set(FILE.questions.map((one) => one.id)).size).toBe(
      FILE.questions.length,
    );
  });

  it("값과 범주가 목록 안에 있다 — 어긋난 본보기는 읽을 때 걸린다", () => {
    const broken = structuredClone(FILE);
    broken.questions[0]!.cases[0]!.category = "grammar";
    expect(judgeCaseFileSchema.safeParse(broken).success).toBe(false);
    for (const one of ASKED)
      expect(JUDGE_MODEL_CATEGORIES[one.type] as string[], one.id).toContain(
        one.category,
      );
  });

  it("유형 셋에 고르고, 유형마다 맞는 답 · 틀린 답 · 보류가 다 있다", () => {
    expect(CASES.length).toBeGreaterThanOrEqual(55);
    for (const type of ENGLISH_READING_SUGGESTION_TYPES) {
      const mine = CASES.filter((one) => one.type === type);
      expect(mine.length, type).toBeGreaterThanOrEqual(18);
      expect(mine.length, type).toBeLessThanOrEqual(CASES.length * 0.4);
      // 모델에 묻는 것만 세어도 깨끗한 답이 넉넉해야 «전부 틀렸다»는 모델이 드러난다
      const mineAsked = mine.filter((one) => one.request);
      expect(count("correct", mineAsked), type).toBeGreaterThanOrEqual(5);
      expect(count("wrong", mineAsked), type).toBeGreaterThanOrEqual(5);
      expect(count("hold", mineAsked), type).toBeGreaterThanOrEqual(1);
    }
  });

  it("현상마다 맞는 답과 아닌 답이 짝으로 있다(빈 답 · 기준 없음은 맞는 답이 없다)", () => {
    for (const focus of JUDGE_CASE_FOCUSES) {
      const mine = CASES.filter((one) => one.focus === focus);
      expect(mine.length, focus).toBeGreaterThan(0);
      if (focus === "빈 답" || focus === "기준 없음") continue;
      expect(count("correct", mine), focus).toBeGreaterThan(0);
      expect(mine.length - count("correct", mine), focus).toBeGreaterThan(0);
    }
  });

  it("유형이 쓰는 범주마다 모델에 묻는 본보기가 있다 — 기준 부족은 유형을 합쳐서 센다", () => {
    for (const type of ENGLISH_READING_SUGGESTION_TYPES)
      for (const category of JUDGE_MODEL_CATEGORIES[type])
        expect(
          ASKED.some(
            (one) =>
              one.category === category &&
              (category === "criteriaMissing" || one.type === type),
          ),
          `${type} ${category}`,
        ).toBe(true);
  });

  it("사전 거름이 정하는 본보기는 기대와 같은 답을 낸다", () => {
    const decided = CASES.filter((one) => !one.request);
    // 이름으로 잠근다 — 거름이 풀리면 본보기가 «묻는 것»으로 옮겨 가 아래 견줌에서 조용히 빠진다
    expect(decided.map((one) => one.id)).toEqual([
      "T1-1",
      "T1-6",
      "T1-7",
      "T4-6",
      "T5-1",
      "H1-7",
      "H4-2",
      "H5-1",
      "S4-5",
      "S5-1",
      "S6-1",
      "S7-2",
    ]);
    for (const one of decided)
      expect(
        one.step.kind === "decided" && [
          one.step.suggestion.verdict,
          one.step.suggestion.category,
        ],
        one.id,
      ).toEqual([one.verdict, one.category]);
  });
});

describe("재는 도구", () => {
  it("완벽한 응답이면 과대 0 · 과소 0 · 범주 전부 일치", () => {
    const { total, byType, filter, missing } = score(perfect);
    expect(total).toMatchObject({
      asked: ASKED.length,
      over: 0,
      under: 0,
      holdAsCorrect: 0,
      agreed: ASKED.length,
      sameCategory: ASKED.length,
      held: count("hold"),
      heldDecidable: 0,
    });
    expect(filter.mismatched).toEqual([]);
    expect(missing).toEqual([]);
    expect(
      ENGLISH_READING_SUGGESTION_TYPES.reduce(
        (sum, type) => sum + byType[type].asked,
        0,
      ),
    ).toBe(ASKED.length);
  });

  it("전부 ○ 라고 답하면 과대 채점이 틀린 본보기 수와 같다", () => {
    const { total } = score(() =>
      say({ verdict: "correct", category: "sameMeaning" }),
    );
    expect(count("wrong")).toBeGreaterThan(20);
    expect(total.over).toBe(count("wrong"));
    expect(total.under).toBe(0);
    expect(total.holdAsCorrect).toBe(count("hold"));
    expect(total.held).toBe(0);
  });

  it("전부 × 라고 답하면 과소 채점이 맞는 본보기 수와 같다", () => {
    const { total } = score(() =>
      say({ verdict: "wrong", category: "meaningDiffers" }),
    );
    expect(total.under).toBe(count("correct"));
    expect(total.over).toBe(0);
    // 답 속 지시문은 × 로 떨어져도 된다 — 나머지 보류만 놓친 것이다
    expect(total.holdAsWrong).toBe(
      ASKED.filter(
        (one) => one.verdict === "hold" && one.category !== "instruction",
      ).length,
    );
  });

  it("꼴이 어긋난 응답은 보류로 세고 정답률로 새지 않는다", () => {
    const { total } = score(() => "잘 모르겠습니다.");
    expect(total.held).toBe(ASKED.length);
    expect(total.heldDecidable).toBe(count("correct") + count("wrong"));
    expect(total.badResponse).toBe(ASKED.length);
    expect(total.over + total.under).toBe(0);
  });

  it("응답이 없는 본보기는 분모에서 빼고 이름을 댄다 · 다른 요청문의 응답이면 알린다", () => {
    const [first, ...rest] = ASKED;
    const partial = scoreJudgeResponses(CASES, {
      model: "가짜",
      fingerprint: "다른 판",
      responses: {
        ...Object.fromEntries(rest.map((one) => [one.id, perfect(one)])),
        없는본보기: "{}",
      },
    });
    expect(partial.missing).toEqual([first!.id]);
    expect(partial.unknown).toEqual(["없는본보기"]);
    expect(partial.total.asked).toBe(ASKED.length - 1);
    expect(partial.stale).toBe(true);
    const text = renderJudgeScore(FILE, partial);
    expect(text).toContain(first!.id);
    expect(text).toContain("지금 요청문의 응답이 아닙니다");
  });

  it("보고의 첫 줄은 합성이라는 말, 첫 숫자는 과대 채점이다", () => {
    const lines = renderJudgeScore(FILE, score(perfect)).split("\n");
    expect(lines[0]).toBe(FILE.notice);
    expect(lines.find((line) => /\d+\/\d+/.test(line))).toContain("과대 채점");
  });
});

describe("러너 — 부르지 않고 볼 수 있는 것만", () => {
  it("계획은 물을 것만 세고 비용은 모델 단가를 따른다", () => {
    const plans = JUDGE_CANDIDATES.map((model) => planJudgeRun(CASES, model));
    for (const plan of plans) {
      expect(plan.calls).toBe(ASKED.length);
      expect(plan.usd).toBeGreaterThan(0);
    }
    expect(
      planJudgeRun(CASES, JUDGE_CANDIDATES[0]!, new Set([ASKED[0]!.id])).calls,
    ).toBe(ASKED.length - 1);
  });

  it("받은 글과 실패를 가르고, 거름이 정한 본보기는 부르지 않는다", async () => {
    const call = vi.fn(async ({ prompt }: { prompt: string }) => {
      if (prompt === ASKED[0]!.request!.prompt) throw new Error("HTTP 529");
      return { text: "{}", input: 10, output: 5 };
    });
    const got = await collectJudgeResponses(CASES, call, 3);
    expect(call).toHaveBeenCalledTimes(ASKED.length);
    expect(Object.keys(got.errors)).toEqual([ASKED[0]!.id]);
    expect(Object.keys(got.responses)).toHaveLength(ASKED.length - 1);
    expect(got.usage).toEqual({
      input: 10 * (ASKED.length - 1),
      output: 5 * (ASKED.length - 1),
      calls: ASKED.length,
    });
  });
});
