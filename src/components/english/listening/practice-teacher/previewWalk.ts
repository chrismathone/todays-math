/**
 * 문제풀이 단계 편집의 «학생 화면 미리보기»(원장님 2026-12-22) — 고른 칸까지 빨리 감은 판을 짓는다.
 *
 * 🔴 가짜 화면 · 가짜 판을 짓지 않는다. 메모리 원천(`createLocalPracticeSource` — 서버와 같은 순수 함수)에 **틀린 학생이 보내는 사건
 *    그대로**를 차례대로 넣어 그 칸까지 간다(시간 문은 원천의 시계를 밀어 넘긴다). 그래서 서버가 못 넘기는 차례는 여기서도 못 넘긴다.
 *    학생 기록은 적지 않는다 — 세트는 교사 미리 듣기로 읽는다.
 */
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import {
  settingsForSteps,
  type PracticeFlowSteps,
} from "@/contracts/listeningPracticeSteps.contract";
import type { SessionSpec } from "@/components/learn/english-listening/practice/PracticeItemFlow";
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import type { PracticeRunEvent } from "@/components/learn/english-listening/practice/types";
import type { PracticeCatalog } from "@/lib/english/listening/practice/catalog";
import { createLocalPracticeSource } from "@/lib/english/listening/practiceLocalSource";

/** 미리보기가 설 자리 — 듣기 · 문제 / 칸의 id / 문항 끝 */
export type StepPreviewAt = "listen" | "end" | { block: string };

const HOMEWORK_ID = "step-preview";
const DATE = "2026-01-01";
/** 칸 상한(12)에 다시 풀기의 되풀이를 더해도 넉넉한 걸음 수 */
const MAX_WALK = 40;

/** 보일 문항 — 보기가 글이고 문장이 너무 많지 않은 첫 문항(없으면 첫 문항) */
export function previewItem(set: Pick<ListeningPracticeSet, "items">) {
  return (
    set.items.find(
      (item) =>
        item.choices.every((choice) => choice.kind === "text") &&
        item.sentences.length <= 8,
    ) ?? set.items[0]!
  );
}

export interface PreparedStepPreview {
  source: PracticeSource;
  spec: SessionSpec;
}

export async function prepareStepPreview(input: {
  catalog: PracticeCatalog;
  setId: string;
  steps: PracticeFlowSteps;
  passMark: number;
  at: StepPreviewAt;
  setAudioUrl: (setId: string, assetId: string) => string;
  imageUrl: (setId: string, setVersion: number, key: string) => string;
}): Promise<PreparedStepPreview> {
  const { catalog, setId, steps, at } = input;
  const set = await catalog.get(setId);
  if (!set) throw new Error("미리 볼 회차를 찾지 못했습니다.");
  const item = previewItem(set);
  const wrong = item.answer === 1 ? 2 : 1;
  let skew = 0;
  const source = createLocalPracticeSource({
    catalog,
    homework: {
      homeworkId: HOMEWORK_ID,
      date: DATE,
      setId,
      itemIds: [item.itemId],
      policy: {
        ...settingsForSteps(
          {
            dictationScope: "wrongOnly" as "none" | "all" | "wrongOnly",
            dictationForm: "basic" as "basic" | "advanced",
            retryBelowPass: true,
          },
          steps,
        ),
        passMark: input.passMark,
        steps,
      },
    },
    setAudioUrl: input.setAudioUrl,
    imageUrl: input.imageUrl,
    now: () => new Date(Date.now() + skew),
  });
  let view = await source.startRun({
    setId,
    itemId: item.itemId,
    homeworkId: HOMEWORK_ID,
    homeworkDate: DATE,
  });
  const send = async (event: PracticeRunEvent) => {
    view = await source.runEvent(view.runId, view.revision, event);
  };
  if (at !== "listen") {
    skew += item.audio.endMs - item.audio.startMs;
    if (steps.listen === "after") await send({ type: "listened" });
    await send({ type: "answer", choice: wrong });
    const target = at === "end" ? null : at.block;
    for (let step = 0; step < MAX_WALK && view.phase !== "done"; step++) {
      const block = view.steps?.block;
      if (!block || block.id === target) break;
      if (block.kind === "relisten")
        for (const [sentence, time] of item.sentences.entries()) {
          skew += time.endMs - time.startMs;
          await send({ type: "heard", sentence });
        }
      if (block.kind === "retry")
        await send({
          type: "answer",
          // «한 번»은 또 틀리는 길(남은 칸이 다 보인다) · «맞힐 때까지»는 맞혀야 지나간다
          choice: block.until === "correct" ? item.answer : wrong,
        });
      else if (block.kind === "dictation")
        await send({
          type: "dictation",
          form: block.form,
          sentences: (view.dictation?.sheet ?? []).map(
            ({ index, answers }) => ({ index, answers }),
          ),
        });
      else await send({ type: "next" });
    }
  }
  return {
    source,
    spec: {
      mode: "homework",
      title: "과제 미리보기",
      items: [
        { setId, itemId: item.itemId, number: item.number, type: item.type },
      ],
      homeworkId: HOMEWORK_ID,
      homeworkDate: DATE,
    },
  };
}
