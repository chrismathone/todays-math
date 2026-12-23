/**
 * 지문 과제 — 문항 얼리기. 과제를 내는 순간의 세트를 떠서 «얼린 문항 묶음»으로 만든다. 순수 함수다.
 *
 * 세트(`english_question_set`)는 고치면 덮어쓰고 지우면 사라진다. 그래서 과제는 세트를 가리키지 않고 이 묶음을 든다 —
 * 세트를 고쳐도 낸 과제의 문항 · 정답 · 채점은 그대로다. 세트에는 문항 id 가 없어 여기서 붙인다(`s1q3`).
 *
 * 묶음 차례는 학생용 종이와 같다(`bundle.ts` — 변형 묶음이 앞, 원 지문이 든 독해 묶음이 맨 뒤). 원 지문이 변형 문항의
 * 답을 보여 주기 때문에 화면도 이 차례로 낸다.
 */
import type { EnglishQuestion } from "@/contracts/english.contract";
import {
  ENGLISH_READING_SETS_MAX,
  ENGLISH_READING_SNAPSHOT_VERSION,
  englishReadingSnapshotSchema,
  type EnglishReadingKey,
  type EnglishReadingSnapshot,
} from "@/contracts/englishReading.contract";

import { planEnglishBundles } from "../bundle";
import { readingGradingOf, splitAcceptedAnswers } from "./grade";

/** 얼릴 세트 — 저장된 세트에서 읽은 것(저장할 때 검증기를 지났다) */
export interface ReadingSourceSet {
  id: string;
  revision: number;
  title: string;
  passage: string;
  questions: EnglishQuestion[];
}

/** 얼리지 못한 까닭 — 어느 세트(0부터)의 어느 문항(0부터, 세트 전체면 null) */
export interface ReadingFreezeIssue {
  set: number | null;
  question: number | null;
  message: string;
}

export type ReadingFreezeResult =
  | { ok: true; snapshot: EnglishReadingSnapshot }
  | { ok: false; issues: ReadingFreezeIssue[] };

function keyOf(question: EnglishQuestion): EnglishReadingKey | string {
  if (readingGradingOf(question.type) === "choice") {
    const choice = Number(question.answer.trim());
    if (
      !Number.isInteger(choice) ||
      choice < 1 ||
      choice > question.options.length
    )
      return "정답 번호가 보기 밖입니다.";
    return { kind: "choice", choice };
  }
  const accepted = splitAcceptedAnswers(question.answer);
  if (!accepted.length) return "인정 답이 비어 있습니다.";
  return { kind: "text", accepted };
}

export function freezeReadingSnapshot(
  sets: readonly ReadingSourceSet[],
): ReadingFreezeResult {
  if (!sets.length)
    return {
      ok: false,
      issues: [{ set: null, question: null, message: "담은 세트가 없습니다." }],
    };
  if (sets.length > ENGLISH_READING_SETS_MAX)
    return {
      ok: false,
      issues: [
        {
          set: null,
          question: null,
          message: `한 과제에는 세트를 ${ENGLISH_READING_SETS_MAX}개까지 담습니다.`,
        },
      ],
    };
  const issues: ReadingFreezeIssue[] = [];
  const frozen = sets.map((source, setIndex) => {
    const setId = `s${setIndex + 1}`;
    const idOf = (index: number) => `${setId}q${index + 1}`;
    const questions = source.questions.map((question, index) => {
      const key = keyOf(question);
      if (typeof key === "string")
        issues.push({ set: setIndex, question: index, message: key });
      return {
        id: idOf(index),
        number: index + 1,
        type: question.type,
        prompt: question.prompt,
        options: [...question.options],
        grading: readingGradingOf(question.type),
        key: typeof key === "string" ? null : key,
        explanation: question.explanation,
        evidence: question.evidence,
      };
    });
    const plan = planEnglishBundles({
      passage: source.passage,
      questions: source.questions,
    });
    return {
      id: setId,
      source: { setId: source.id, revision: source.revision },
      title: source.title,
      passage: source.passage,
      questions,
      bundles: plan.bundles.map((bundle) => ({
        no: bundle.no,
        kind: bundle.kind,
        questions: bundle.questions.map(idOf),
        passage: bundle.passage,
      })),
    };
  });
  if (issues.length) return { ok: false, issues };
  const parsed = englishReadingSnapshotSchema.safeParse({
    version: ENGLISH_READING_SNAPSHOT_VERSION,
    sets: frozen,
  });
  if (!parsed.success)
    return {
      ok: false,
      issues: parsed.error.issues.map((issue) => {
        const [head, setIndex, field, questionIndex] = issue.path;
        return {
          set:
            head === "sets" && typeof setIndex === "number" ? setIndex : null,
          question:
            field === "questions" && typeof questionIndex === "number"
              ? questionIndex
              : null,
          message: issue.message,
        };
      }),
    };
  return { ok: true, snapshot: parsed.data };
}
