/**
 * 판 · 실전 줄 → 계산의 입력. 저장되는 판마다의 결과를 정하는 배선이라 계산 파일과 같이 규칙 지문에 든다(2차 검토 2F2 · 3차
 * 3F2 — `listeningPracticeSignalsRulesVersion.test.ts` · 지문은 결과 캐시의 열쇠다). 🔴 답 · 정답 · 안 고름은 서버 판 · 실전
 * 상태에서(검토 F1 ~ F3). 🔴 문항 문맥(유형 · 번호 · 정답 · 문장)은 **판을 연 세트 판**에서(지금 판이 아니다 — 3차 3F2).
 */
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { settleExam } from "../exam";
import type { ExamSignalInput } from "./examSignals";
import type { RunSignalInput, SignalItemContext } from "./runSignals";
import type { SignalExamRow, SignalRunRow } from "./heads";
import type { SignalPacketRow } from "./timeline";

/** 세트 판 하나를 읽는 길(세트 id · 판 번호) — 못 읽으면 null */
export type SetAtVersion = (
  setId: string,
  version: number,
) => Promise<ListeningPracticeSet | null>;

/** 문항 판의 문맥 — 그 판을 연 세트 판(`set_version`)의 그 문항. 세트 판을 못 읽었거나 문항이 없으면 null */
export async function runItemOf(
  row: SignalRunRow,
  setAt: SetAtVersion,
): Promise<SignalItemContext | null> {
  const set = await setAt(row.set_id, row.set_version);
  const i = set?.items.find((x) => x.itemId === row.item_id);
  return i
    ? {
        itemId: i.itemId,
        number: i.number,
        type: i.type,
        answer: i.answer,
        sentences: i.sentences.map((s) => ({
          index: s.index,
          speaker: s.speaker,
          en: s.en,
        })),
      }
    : null;
}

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
