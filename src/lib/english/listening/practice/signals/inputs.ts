/**
 * 판 · 실전 줄 → 계산의 입력. 저장되는 판마다의 결과를 정하는 배선이라 계산 파일과 같이 규칙 판 지문에 든다(2차 검토 2F2 —
 * `listeningPracticeSignalsRulesVersion.test.ts`). 🔴 답 · 정답 · 안 고름은 서버 판 · 실전 상태에서(검토 F1 ~ F3).
 */
import { settleExam } from "../exam";
import type { ExamSignalInput } from "./examSignals";
import type { RunSignalInput, SignalItemContext } from "./runSignals";
import type { SignalExamRow, SignalRunRow } from "./heads";
import type { SignalPacketRow } from "./timeline";

/** 문항 판 하나 — 세트 판을 못 읽었으면(`item` null) 저장하지 않는다(세트가 돌아오면 바로 제 값 · 검토 S2) */
export function runInputOf(
  row: SignalRunRow,
  item: SignalItemContext | null,
  rows: SignalPacketRow[],
): { input: RunSignalInput; cacheable: boolean } {
  return {
    input: {
      runId: row.id,
      itemId: row.item_id,
      finished: row.finished_at !== null,
      dictationForm: row.dictation_form,
      item,
      state: {
        answers: (row.answers ?? []).map(Number),
        key: Number(row.answer_key),
        carried: row.carried,
      },
      rows,
    },
    cacheable: item !== null,
  };
}

/** 실전 하나 — 시각으로 끝난 실전은 메모리에서 닫아 본다. 안 끝난 실전은 시각이 걸음을 넘기면(판 번호 없이) 답이 바뀐다 — 끝난 것만 저장 */
export function examInputOf(
  row: SignalExamRow,
  rows: SignalPacketRow[],
  at: string,
): { input: ExamSignalInput; cacheable: boolean } {
  const state = settleExam(row.state, at);
  return {
    input: {
      examId: row.id,
      finished: state.finishedAt !== null,
      timeUp: state.finishedAt ? state.timeUp === true : null,
      steps: state.steps.map((step) =>
        step.items.map((i) => ({
          itemId: state.items[i]!.itemId,
          type: state.items[i]!.type,
          answer: state.items[i]!.answer,
          choice: state.entries[i]!.choice,
          timedOut: state.entries[i]!.timedOut,
        })),
      ),
      rows,
    },
    cacheable: state.finishedAt !== null,
  };
}
