/**
 * 단계 편집의 미리보기(`previewWalk.ts`) — 틀린 학생이 지나는 칸이면 어디든 그 칸에 서 있는 판을 돌려준다.
 * 판은 서버와 같은 순수 함수가 넘긴 것이라, 여기서 못 닿으면 학생도 못 닿는 칸이다.
 */
import { describe, expect, it } from "vitest";
import {
  PRACTICE_BUILTIN_TEMPLATES,
  practicePath,
  type PracticeBlock,
  type PracticeFlowSteps,
} from "@/contracts/listeningPracticeSteps.contract";
import {
  prepareStepPreview,
  type StepPreviewAt,
} from "@/components/english/listening/practice-teacher/previewWalk";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import { SET } from "../helpers/listeningPracticeFixture";

const catalog = memoryPracticeCatalog([SET]);
async function standAt(steps: PracticeFlowSteps, at: StepPreviewAt) {
  const { source, spec } = await prepareStepPreview({
    catalog,
    setId: SET.setId,
    steps,
    passMark: 70,
    at,
    setAudioUrl: () => "/a.mp3",
    imageUrl: () => "/i.png",
  });
  const item = spec.items[0]!;
  // 화면이 여는 그대로 — 이미 연 판이 돌아온다
  return source.startRun({
    setId: item.setId,
    itemId: item.itemId,
    homeworkId: spec.homeworkId,
    homeworkDate: spec.homeworkDate,
  });
}
const relisten = (id: string, text: "none" | "en" | "enKo"): PracticeBlock => ({
  id,
  kind: "relisten",
  who: "all",
  text,
  advance: "auto",
});
const LONG: PracticeFlowSteps = {
  v: 1,
  listen: "after",
  blocks: [
    { id: "a", kind: "notice", who: "wrong" },
    relisten("b", "none"),
    { id: "c", kind: "retry", who: "wrong", until: "once" },
    relisten("d", "enKo"),
    { id: "e", kind: "retry", who: "all", until: "correct" },
    {
      id: "f",
      kind: "dictation",
      who: "wrong",
      form: "advanced",
      until: "pass",
      ko: false,
    },
    {
      id: "g",
      kind: "dictation",
      who: "all",
      form: "basic",
      until: "correct",
      ko: true,
    },
    { id: "h", kind: "explain", who: "all" },
  ],
};

describe("미리보기의 빨리 감기", () => {
  for (const [name, steps] of [
    ...PRACTICE_BUILTIN_TEMPLATES.map((t) => [t.name, t.steps] as const),
    ["긴 구성", LONG] as const,
  ])
    it(`${name} — 틀린 학생이 지나는 모든 칸에 선다`, async () => {
      for (const at of practicePath(steps, "wrong")) {
        const block = steps.blocks[at]!;
        const view = await standAt(steps, { block: block.id });
        expect(view.steps?.block?.id).toBe(block.id);
        expect(view.phase).not.toBe("done");
      }
      expect((await standAt(steps, "listen")).phase).toBe("listen");
      expect((await standAt(steps, "end")).phase).toBe("done");
    });
});
