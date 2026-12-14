import { describe, expect, it } from "vitest";
import { advanceItem, startItem } from "@/lib/english/listening/practice/flow";
import { hangulToKeys } from "@/components/learn/english-listening/practice/dictationInput";

/** 수정안(원장님 2026-12-14) — 틀리면 문장 다시 듣기 없이 곧장 받아쓰기 · 기본형만. 없으면 지금 흐름 그대로 */
const item = {
  sentenceCount: 3,
  choiceCount: 5,
  answer: 2,
  audioMs: 6000,
  sentenceMs: [2000, 2000, 2000],
};
const policy = {
  dictationScope: "all" as const,
  dictationForm: "advanced" as const,
  passMark: 70,
  retryBelowPass: false,
};
const T0 = "2026-12-14T00:00:00.000Z";
const T1 = "2026-12-14T00:00:10.000Z";

function answerWrong(revised: boolean) {
  let state = startItem(item, { ...policy, revised }, T0);
  const listened = advanceItem(state, { type: "listened" }, T1);
  if (!listened.ok) throw new Error(listened.message);
  state = listened.state;
  const answered = advanceItem(state, { type: "answer", choice: 1 }, T1);
  if (!answered.ok) throw new Error(answered.message);
  return answered.state;
}

describe("수정안 흐름", () => {
  it("틀리면 곧장 받아쓰기 · 틀린 횟수 1 · 받아쓰기는 기본형", () => {
    const state = answerWrong(true);
    expect(state.phase).toBe("dictation");
    expect(state.practice).toBeNull();
    expect(state.wrongCount).toBe(1);
    expect(state.firstTryCorrect).toBe(false);
    expect(state.dictation.form).toBe("basic");
  });

  it("듣는 도중에도 답한다 · 맞히면 받아쓰기 없이 끝", () => {
    const state = startItem(item, { ...policy, revised: true }, T0);
    const right = advanceItem(state, { type: "answer", choice: 2 }, T0);
    expect(right.ok && right.state.phase).toBe("done");
    const wrong = advanceItem(state, { type: "answer", choice: 1 }, T0);
    expect(wrong.ok && wrong.state.phase).toBe("dictation");
  });

  it("수정안이 아니면 듣는 도중의 답은 거절", () => {
    const state = startItem(item, policy, T0);
    expect(advanceItem(state, { type: "answer", choice: 2 }, T0).ok).toBe(
      false,
    );
  });

  it("한글 자판으로 친 글자는 같은 자리의 영문 키로", () => {
    // weekend · hikers · morning — 두벌식 자판이 조합한 그대로
    expect(hangulToKeys("ㅈㄷ다둥")).toBe("weekend");
    expect(hangulToKeys("ㅗㅑㅏㄷㄱㄴ")).toBe("hikers");
    expect(hangulToKeys("ㅡㅐ구ㅑㅜㅎ")).toBe("morning");
    expect(hangulToKeys("ㅘ ㄺ abc")).toBe("hk fr abc");
  });

  it("수정안이 아니면 지금처럼 문장 다시 듣기 · 고른 형 그대로", () => {
    const state = answerWrong(false);
    expect(state.phase).toBe("practice");
    expect(state.dictation.form).toBe("advanced");
  });

  it("실전의 틀린 문항을 잇는 판은 수정안이면 받아쓰기부터", () => {
    const state = startItem(item, { ...policy, revised: true }, T0, {
      examId: "e1",
    });
    expect(state.phase).toBe("dictation");
    expect(state.wrongCount).toBe(1);
    expect(state.fromExam).toBe("e1");
    expect(state.policy.revised).toBe(true);
  });
});
