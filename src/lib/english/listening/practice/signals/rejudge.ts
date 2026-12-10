/**
 * 정답만 고친 판의 다시 판정을 신호의 맞음에 들인다(연습 갈래 B6 · 리드 2026-12-11 «들인다»). 교사가 같은 학생을 리포트(한 번에
 * 맞힘)와 신호(첫 답 · 실전 물음 · 취약 유형)로 볼 때 맞음이 갈리면 안 된다.
 *
 * 🔴 판정은 리포트가 쓰는 함수 `rejudgeFirstAnswer`(`../report.ts` — 학생이 본 것 · 들은 것이 다 같고 그림 바이트 sha256 까지
 * 같을 때만 지금 정답으로 다시 본다)를 그대로 부른다 — 따로 짓지 않는다.
 *
 * 저장된 판마다의 결과(`english_listening_practice_signal_result`)는 «판을 연 때의 정답»으로 낸 값 그대로 두고, 읽을 때 이 함수로
 * 덧씌운다 — 세트 판이 올라도 저장된 결과가 썩지 않는다(결과의 서명에 세트의 지금 판을 넣지 않아도 된다).
 * 판의 풀기 모두(첫 답 · 둘째 답 · 마지막 답)와 실전의 물음 모두에 같은 판정을 쓴다 — 한 판 안에서 정답이 둘로 갈리지 않게.
 */
import { rejudgeFirstAnswer, type QuestionFace } from "../report";
import type { ExamSignals } from "./examSignals";
import type { RunSignals } from "./runSignals";

/** 한 문항의 겉 둘 — 답을 고른 판(판 · 실전을 연 세트 판)의 것 · 지금 판의 것. 모르면 비운다(판정 그대로) */
export interface AnswerFaces {
  answeredOn: QuestionFace | undefined;
  current: QuestionFace | undefined;
}

const judge = (
  stored: boolean | null,
  choice: number | null,
  faces: AnswerFaces,
) =>
  stored === null || choice === null
    ? stored
    : rejudgeFirstAnswer(stored, choice, faces.answeredOn, faces.current);

/** 문항 판 하나 — 풀기마다의 맞음 · 첫 맞음 · 마지막 맞음 */
export function rejudgeRun<R extends RunSignals>(
  run: R,
  faces: AnswerFaces,
): R {
  let changed = false;
  const tries = run.tries.map((x) => {
    const correct = judge(x.correct, x.answer, faces);
    if (correct === x.correct) return x;
    changed = true;
    return { ...x, correct };
  });
  if (!changed) return run;
  const last = tries.filter((x) => x.answer !== null).at(-1) ?? null;
  return {
    ...run,
    tries,
    firstCorrect: tries.find((x) => x.try === 1)?.correct ?? null,
    lastCorrect: last?.correct ?? null,
  };
}

/** 실전 하나 — 물음마다의 맞음(물음마다 겉이 다르다) */
export function rejudgeExam<E extends ExamSignals>(
  exam: E,
  facesOf: (itemId: string) => AnswerFaces,
): E {
  let changed = false;
  const steps = exam.steps.map((step) => {
    let stepChanged = false;
    const items = step.items.map((item) => {
      const correct = judge(item.correct, item.choice, facesOf(item.itemId));
      if (correct === item.correct) return item;
      stepChanged = true;
      return { ...item, correct };
    });
    if (!stepChanged) return step;
    changed = true;
    return { ...step, items };
  });
  return changed ? { ...exam, steps } : exam;
}
