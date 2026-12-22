/**
 * 문장마다 시각이 없는 문항(직접 녹음 · 파일) — 문장 다시 듣기와 받아쓰기를 할 수 없다(원장님 2026-12-22). 시각을 지어내지 않고,
 * 음원을 처음부터 끝까지 통째로 다시 듣고 다시 푼다.
 *
 * 과제의 문제풀이 단계는 과제마다 하나인데 담은 문항에는 두 가지가 섞인다. 그래서 과제의 단계는 그대로 두고 **판을 열 때** 그 문항의
 * 단계만 여기서 바꿔 적는다. 상태 기계(`flow.ts`)는 그대로다 — 다시 듣기의 «문장»이 음원 하나일 뿐이다.
 */
import {
  PRACTICE_BLOCKS_MAX,
  PRACTICE_DEFAULT_STEPS,
  practiceStepIssues,
  settingsForSteps,
  type PracticeBlock,
  type PracticeFlowSteps,
} from "@/contracts/listeningPracticeSteps.contract";
import type { ItemFlowPolicy, ItemShape } from "./flow";

export const isWholeListen = (item: { sentences: readonly unknown[] }) =>
  item.sentences.length === 0;

/**
 * 받아쓰기 칸을 뺀 단계.
 *  - 받아쓰기를 «다시 볼 것»으로 삼던 다시 풀기 앞에는 다시 듣기를 넣는다(없으면 볼 것 없이 같은 문제를 또 푼다).
 *  - 다시 풀기가 하나도 없던 단계(기본 틀)는 받아쓰기 자리에 «다시 듣기 → 맞힐 때까지 다시 풀기»를 넣는다 — 틀리고 그냥 넘어가지 않게.
 */
export function wholeListenSteps(steps: PracticeFlowSteps): PracticeFlowSteps {
  const relisten = (id: string, who: PracticeBlock["who"]): PracticeBlock => ({
    id,
    kind: "relisten",
    who,
    text: "en",
    advance: "manual",
  });
  const first = steps.blocks.findIndex(({ kind }) => kind === "dictation");
  if (first < 0) return steps;
  const blocks: PracticeBlock[] = [];
  /** 앞에서 뺀 받아쓰기 칸 — 그 번호를 새 다시 듣기가 물려받는다 */
  let dropped = "";
  for (const block of steps.blocks) {
    if (block.kind === "dictation") {
      dropped = block.id;
      continue;
    }
    if (block.kind === "retry" && practiceStepIssues([...blocks, block]).length)
      blocks.push(relisten(dropped, block.who));
    blocks.push(block);
  }
  if (!blocks.some(({ kind }) => kind === "retry")) {
    const used = new Set(steps.blocks.map(({ id }) => id));
    let id = "retry-whole";
    while (used.has(id)) id += "-";
    // 앞에 다시 듣기 · 해설이 있어도 받아쓰기가 있던 자리에서 한 번 더 듣는다. 칸 수의 상한을 넘으면 다시 듣기까지만
    blocks.splice(
      first,
      0,
      ...[
        relisten(dropped, "wrong"),
        { id, kind: "retry", who: "wrong", until: "correct" } as const,
      ].slice(0, PRACTICE_BLOCKS_MAX - blocks.length),
    );
  }
  return { ...steps, blocks };
}

/** 이 문항의 판이 따를 정책 — 단계가 없는 과제(받아쓰기 범위만 있는 옛 꼴)도 같은 차례가 된다 */
export function wholeListenPolicy(policy: ItemFlowPolicy): ItemFlowPolicy {
  const steps = wholeListenSteps(
    policy.steps ??
      (policy.dictationScope === "none"
        ? { ...PRACTICE_DEFAULT_STEPS, blocks: [] }
        : PRACTICE_DEFAULT_STEPS),
  );
  return { ...settingsForSteps(policy, steps), steps };
}

/** 판에 적는 문항의 꼴 — 시각이 없으면 다시 들을 것은 음원 하나다 */
export function itemShape(item: {
  answer: number;
  choices: readonly unknown[];
  audio: { startMs: number; endMs: number };
  sentences: readonly { startMs: number; endMs: number }[];
}): ItemShape {
  const parts = isWholeListen(item) ? [item.audio] : item.sentences;
  return {
    sentenceCount: parts.length,
    choiceCount: item.choices.length,
    answer: item.answer,
    audioMs: item.audio.endMs - item.audio.startMs,
    sentenceMs: parts.map((x) => x.endMs - x.startMs),
  };
}
