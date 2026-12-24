import type {
  ExamStudyDraft,
  ExamStudyFamily,
  ExamStudyVerification,
} from "@/contracts/examStudy.contract";
import {
  EXTENDING_DIFFICULTIES,
  REASONING_DIFFICULTIES,
} from "@/contracts/difficulty";
import {
  assertNativeRubric,
  type NativeCriterionR2,
  type NativeRubricR2,
} from "@/contracts/nativeDescriptive.contract";
import { normalizeTaskText, sha256, stableStringify } from "../../identity";
import {
  prepareReasoningText,
  assertPrintableReasoning,
  reviewReasoningText,
} from "./proofread";
import {
  REASONING_REQUIREMENT_ID,
  type ReasoningCase,
  type ReasoningFamily,
} from "./types";

function buildRubric(entry: ReasoningCase): NativeRubricR2 {
  // 칸(`points` · `evidence` · `answerError`)이 없으면 지금 값 그대로 — 공개한 문항의 채점 기준은 글자까지 같다.
  const criteria = entry.methods.map<NativeCriterionR2>((mark, i) => ({
    criterionId: `method-${i + 1}`,
    requirementId: REASONING_REQUIREMENT_ID,
    role: "method",
    factKey: `step-${i + 1}`,
    points: mark.points ?? 2,
    expected: mark.full,
    evidence: mark.evidence ?? `풀이 근거 ${i + 1}`,
    alternatives: [mark.alternative],
    errors: [mark.error],
    scoring: {
      full: mark.full,
      // 1점 기준에 부분 점수 1점을 두면 만점과 같아진다.
      partial:
        mark.points === 1 ? [] : [{ points: 1, condition: mark.partial }],
      zero: "해당 판단의 근거를 찾을 수 없다.",
    },
    carryForward: {
      fromFactKeys: (
        mark.after ?? entry.methods.slice(0, i).map((_, j) => j)
      ).map((j) => `step-${j + 1}`),
      rule: "preserve-method-points",
      condition: "앞에서 얻은 값으로 이 단계를 바르게 추론한 경우",
    },
  }));
  criteria.push({
    criterionId: "answer",
    requirementId: REASONING_REQUIREMENT_ID,
    role: "answer",
    factKey: "answer",
    points: 1,
    expected: entry.answer,
    evidence: "발문에서 요구한 결론",
    alternatives: ["같은 뜻을 나타내는 다른 수학적 표현"],
    errors: [
      entry.answerError ?? "답의 일부가 빠지거나 조건에 맞지 않는 답을 포함함",
    ],
    scoring: {
      full: "요구한 답을 빠짐없이 정확히 썼다.",
      partial: [],
      zero: "답이 없거나 결론이 틀렸다.",
    },
    carryForward: {
      fromFactKeys: [],
      rule: "preserve-method-points",
      condition: "결론과 풀이 과정은 각각 채점한다.",
    },
  });
  const rubric: NativeRubricR2 = {
    revision: 2,
    totalPoints: criteria.reduce((n, c) => n + c.points, 0),
    criteria,
  };
  assertNativeRubric(rubric);
  if (rubric.totalPoints < 4 || rubric.totalPoints > 12)
    throw new Error("서술형 총점 범위 오류");
  return rubric;
}

/** Alternate solution branches when practicing a single family repeatedly. */
function interleave(cases: readonly ReasoningCase[]) {
  const groups = new Map<string, ReasoningCase[]>();
  for (const task of cases) {
    const lane = groups.get(task.branch) ?? [];
    lane.push(task);
    groups.set(task.branch, lane);
  }
  const result: ReasoningCase[] = [];
  for (let i = 0; result.length < cases.length; i++) {
    for (const lane of groups.values()) if (lane[i]) result.push(lane[i]);
  }
  // A simple round-robin leaves a long run of the largest branch at the
  // end. Reverse a segment only if its two outer boundaries improve. This
  // also checks the seam where one practice cycle rolls into the next.
  const penalty = (a: ReasoningCase, b: ReasoningCase) =>
    Number(a.branch === b.branch) + Number(a.answer === b.answer);
  const n = result.length;
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < n; i++) {
      const prev = result[(i + n - 1) % n];
      for (let j = i + 1; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const next = result[(j + 1) % n];
        if (
          penalty(prev, result[i]) + penalty(result[j], next) <=
          penalty(prev, result[j]) + penalty(result[i], next)
        )
          continue;
        result.splice(i, j - i + 1, ...result.slice(i, j + 1).reverse());
        improved = true;
      }
    }
  }
  return result;
}

/**
 * General written practice only. No claim about a school's historic exam,
 * no automatic promotion to the shared bank, and no student response grading.
 */
export function createReasoningFamily(
  author: ReasoningFamily,
): ExamStudyFamily {
  const {
    id,
    grade,
    section,
    title,
    difficulty,
    solve,
    methodEvidence,
    prerequisites,
  } = author;
  if (!REASONING_DIFFICULTIES.includes(difficulty))
    throw new Error(`${id} 서술형 대상 난도가 아닙니다.`);
  if (
    !methodEvidence &&
    !EXTENDING_DIFFICULTIES.some((level) => difficulty === level)
  )
    throw new Error(`${id} 중간값 검산이 필요합니다.`);
  const authored = structuredClone(author.cases);
  const order = author.practiceOrder;
  const original = order
    ? order.map((index) => authored[index])
    : interleave(authored);
  if (
    order &&
    (order.length !== authored.length ||
      new Set(order).size !== authored.length ||
      original.some((entry, index) => {
        const next = original[(index + 1) % original.length];
        return (
          !entry ||
          !next ||
          entry.answer === next.answer ||
          entry.branch === next.branch
        );
      }))
  )
    throw new Error(`${id} 순환 출제 차례가 저작 사례와 맞지 않습니다.`);
  const sourceText = new Map<ReasoningCase, string>();
  const cases = original.map((entry) => {
    const { corrected } = prepareReasoningText(author, entry);
    sourceText.set(corrected, entry.content);
    return corrected;
  });
  const insight = reviewReasoningText(author, author.insight).text;
  const byParameters = new Map(
    cases.map((task) => [stableStringify(task.parameters), task]),
  );
  const uniquePrompts = new Set(
    cases.map((task) =>
      stableStringify([
        normalizeTaskText(task.content),
        task.figureSpec ?? null,
      ]),
    ),
  );
  if (
    !cases.length ||
    byParameters.size !== cases.length ||
    uniquePrompts.size !== cases.length
  )
    throw new Error(`${id} 조건 또는 발문 중복`);
  const withFigure = Boolean(cases[0].figureSpec);
  if (
    cases.some(
      (task) =>
        Boolean(task.figureSpec) !== withFigure ||
        !task.content.trim() ||
        !task.answer.trim() ||
        !task.branch.trim() ||
        task.steps.length < 5 ||
        task.steps.some((step) => !step.trim()),
    )
  )
    throw new Error(`${id} 발문, 그림 또는 풀이 정보 누락`);

  // The private clone is never exposed. Cache only successful checks on that
  // immutable source, never a draft, changed payload or shared family id.
  const printable = new WeakSet<ReasoningCase>();
  function draft(task: ReasoningCase): ExamStudyDraft {
    if (!printable.has(task)) {
      assertPrintableReasoning(task, insight);
      printable.add(task);
    }
    return {
      questionType: "서술형",
      difficulty,
      difficultyBasis: [insight],
      content: task.content,
      answer: task.answer,
      solution: task.steps.join("\n"),
      parameters: structuredClone(task.parameters),
      figureSpec: task.figureSpec ? structuredClone(task.figureSpec) : null,
      rubric: buildRubric(task),
    };
  }

  function verify(item: ExamStudyDraft): ExamStudyVerification {
    try {
      // Verify the printed givens before invoking the parser so altered bounds
      // can never turn a bounded independent search into an unbounded one.
      const task = byParameters.get(stableStringify(item.parameters));
      if (
        !task ||
        task.content !== item.content ||
        stableStringify(task.figureSpec ?? null) !==
          stableStringify(item.figureSpec)
      )
        throw new Error("발문·그림과 출제 조건이 다릅니다.");
      // Parsers read the exact givens before the font and segment markup.
      // Recheck both forms so a typo can never be hidden by normalization.
      const source = sourceText.get(task)!;
      if (reviewReasoningText(author, source).text !== item.content)
        throw new Error("출제 원문과 교정본 불일치");
      const solved = reviewReasoningText(
        author,
        solve(source, item.figureSpec ?? undefined),
      ).text;
      if (solved !== item.answer || solved !== task.answer)
        throw new Error("발문에서 다시 구한 정답과 일치하지 않습니다.");
      if (methodEvidence) {
        const proof = methodEvidence(
          item.content,
          item.figureSpec ?? undefined,
        );
        if (
          proof.length !== task.methods.length ||
          proof.some(
            (facts, i) =>
              !facts.length ||
              facts.some(
                (fact) =>
                  !fact.trim() ||
                  !task.methods[i].full.includes(fact) ||
                  !task.steps.some((step) => step.includes(fact)),
              ),
          )
        )
          throw new Error(
            "발문에서 다시 구한 중간값이 풀이 또는 채점 기준과 다릅니다.",
          );
      }
      const expected = draft(task);
      if (
        item.questionType !== expected.questionType ||
        item.difficulty !== expected.difficulty ||
        stableStringify(item.difficultyBasis) !==
          stableStringify(expected.difficultyBasis) ||
        item.solution !== expected.solution ||
        stableStringify(item.rubric) !== stableStringify(expected.rubric)
      )
        throw new Error("서술형 난도·해설 또는 채점 기준이 바뀌었습니다.");
      return {
        valid: true,
        checks: ["independent-solution", "native-rubric"],
        errors: [],
      };
    } catch (cause) {
      return {
        valid: false,
        checks: [],
        errors: [cause instanceof Error ? cause.message : "서술형 검산 오류"],
      };
    }
  }

  return {
    id,
    practiceGroup: "reasoning",
    ...(author.directSelectionOnly && {
      directSelectionOnly: true,
      recipeScopedVersion: true,
    }),
    version: `1-${sha256({ id, grade, section, title, difficulty, insight, cases, ...(prerequisites?.length && { prerequisites }) }).slice(0, 12)}`,
    title,
    course: grade,
    unitIds: [`${grade}|${section}`],
    unitSections: [section],
    source: "authored",
    ...(prerequisites?.length && {
      instructional: {
        conceptLinks: prerequisites.map((id) => ({ id, role: "prerequisite" })),
      },
    }),
    fulfills: [],
    formats: ["서술형"],
    difficulties: [difficulty],
    representation: withFigure ? "figure-required" : "text",
    figureKinds: [
      ...new Set(
        cases.flatMap((task) =>
          task.figureSpec ? [String(task.figureSpec.version)] : [],
        ),
      ),
    ],
    paramDomain: {
      kind: "finite",
      size: cases.length,
      enumerate: () => cases.map((task) => structuredClone(task.parameters)),
    },
    generate(seed, variant) {
      if (
        !Number.isSafeInteger(seed) ||
        !Number.isSafeInteger(variant) ||
        variant < 0
      )
        throw new Error("서술형 생성 번호 범위 오류");
      const n = cases.length;
      return draft(cases[((seed % n) + n + (variant % n)) % n]);
    },
    canonicalParams: (item) => structuredClone(item.parameters),
    verify,
  };
}
