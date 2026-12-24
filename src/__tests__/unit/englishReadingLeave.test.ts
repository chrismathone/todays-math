// @vitest-environment node
/**
 * 지문 과제 — 푸는 도중에 나간 기록(`readingFlowPresence`). 원장님 2026-12-24 «막 끄고 나가면 안되니까» · «기록에 남길 수 있도록».
 *
 * 나간 때와 돌아온 때는 서버 시계로 적는다. 학생에게 억울한 기록이 남지 않는 것이 규칙의 절반이다 — 새로 고침은 세지 않고,
 * «돌아옴» 신호를 잃어도 답이 오면 돌아온 것으로 본다.
 */
import { describe, expect, it } from "vitest";

import {
  ENGLISH_READING_DEFAULT_RULES,
  ENGLISH_READING_LEAVES_MAX,
  englishReadingAttemptStateSchema,
  type EnglishReadingLeave,
} from "@/contracts/englishReading.contract";
import { freezeReadingSnapshot } from "@/lib/english/reading/freeze";
import {
  readingFlowPresence,
  readingFlowSave,
  readingFlowStart,
  readingFlowSubmit,
  type ReadingFlowAttempt,
  type ReadingFlowTask,
} from "@/lib/english/reading/studentFlow";

import { readingSourceSet } from "../helpers/englishReadingFixture";

const frozen = freezeReadingSnapshot([readingSourceSet(1)]);
if (!frozen.ok) throw new Error("얼리기 실패");
const TASK: ReadingFlowTask = {
  title: "개구리 과제",
  snapshot: frozen.snapshot,
  rules: ENGLISH_READING_DEFAULT_RULES,
  end_date: "2026-12-30",
  released_at: null,
  extra_attempts: 0,
};
const T0 = Date.parse("2026-12-23T01:00:00.000Z");
const at = (seconds: number) => new Date(T0 + seconds * 1000);
const iso = (seconds: number) => at(seconds).toISOString();

const next = readingFlowStart(TASK, [], { attempt: 1 }, at(0), () => 0);
if (next.open) throw new Error("이미 푸는 중");
const opened = (leaves?: EnglishReadingLeave[]): ReadingFlowAttempt => ({
  ordinal: 1,
  revision: 1,
  state: { ...next.state, ...(leaves ? { leaves } : {}) },
  grade: null,
  started_at: iso(0),
});
type Event = "exit" | "away" | "back";
/** 신호를 차례로 보낸 뒤 남은 기록 */
function run(signals: [Event, number][], start = opened()) {
  let attempt = start;
  for (const [event, seconds] of signals) {
    const result = readingFlowPresence(
      [attempt],
      { attempt: 1, event },
      at(seconds),
    );
    if (result) attempt = { ...attempt, state: result.state };
  }
  return attempt;
}

describe("지문 과제 — 푸는 도중에 나간 기록", () => {
  it("칸이 없던 때 시작한 차수도 읽힌다", () => {
    expect(englishReadingAttemptStateSchema.parse(next.state)).toEqual(
      next.state,
    );
    expect("leaves" in next.state).toBe(false);
  });

  it("나간 때와 돌아온 때를 적는다 — «나가기» 단추와 그 밖의 벗어남을 가른다", () => {
    const attempt = run([
      ["exit", 10],
      ["back", 70],
      ["away", 100],
      ["back", 130],
    ]);
    expect(attempt.state.leaves).toEqual([
      { at: iso(10), back: iso(70), via: "exit" },
      { at: iso(100), back: iso(130), via: "away" },
    ]);
    expect(englishReadingAttemptStateSchema.parse(attempt.state)).toEqual(
      attempt.state,
    );
  });

  it("한 번 나가며 온 신호 여럿은 한 번이다 — 어느 차례로 와도 «나가기»로 남는다", () => {
    for (const signals of [
      ["exit", "away", "away"],
      ["away", "exit", "away"],
    ] as const)
      expect(run(signals.map((event) => [event, 10])).state.leaves).toEqual([
        { at: iso(10), back: null, via: "exit" },
      ]);
  });

  it("잠깐 벗어난 것(새로 고침 · 알림)은 세지 않는다 — 단추로 나간 것은 바로 돌아와도 남는다", () => {
    expect(
      run([
        ["away", 10],
        ["back", 14],
      ]).state.leaves,
    ).toEqual([]);
    expect(
      run([
        ["exit", 10],
        ["back", 14],
      ]).state.leaves,
    ).toHaveLength(1);
  });

  it("나가지 않은 «돌아옴» · 다른 차수 · 제출한 차수의 신호는 말없이 버린다", () => {
    expect(
      readingFlowPresence([opened()], { attempt: 1, event: "back" }, at(5)),
    ).toBeNull();
    expect(
      readingFlowPresence([opened()], { attempt: 2, event: "away" }, at(5)),
    ).toBeNull();
    expect(
      readingFlowPresence([], { attempt: 1, event: "away" }, at(5)),
    ).toBeNull();
    const attempt = { ...opened(), state: { ...next.state, step: 1 } };
    const { state, grade } = readingFlowSubmit(
      TASK,
      [attempt],
      { attempt: 1, revision: 1, answers: {} },
      at(60),
    );
    expect(
      readingFlowPresence(
        [{ ...attempt, state, grade }],
        { attempt: 1, event: "away" },
        at(61),
      ),
    ).toBeNull();
  });

  it("상한을 넘으면 더 적지 않는다", () => {
    const full = Array.from(
      { length: ENGLISH_READING_LEAVES_MAX },
      (_, n): EnglishReadingLeave => ({
        at: iso(n * 10),
        back: iso(n * 10 + 6),
        via: "away",
      }),
    );
    expect(
      readingFlowPresence(
        [opened(full)],
        { attempt: 1, event: "away" },
        at(5000),
      ),
    ).toBeNull();
  });

  it("«돌아옴»을 잃어도 답이 저장되거나 제출되면 돌아온 것이다 — 나가며 보낸 마지막 저장은 아니다", () => {
    const away = run([["away", 10]]);
    const save = (seconds: number) =>
      readingFlowSave(
        TASK,
        [away],
        { attempt: 1, revision: 1, answers: { s1q1: "4" }, advance: false },
        at(seconds),
      ).state;
    // 화면이 가려지는 순간의 저장 — 신호와 거의 같이 온다
    expect(save(11).leaves).toEqual([{ at: iso(10), back: null, via: "away" }]);
    expect(save(40).leaves).toEqual([
      { at: iso(10), back: iso(40), via: "away" },
    ]);
    const last = { ...away, state: { ...away.state, step: 1 } };
    expect(
      readingFlowSubmit(
        TASK,
        [last],
        { attempt: 1, revision: 1, answers: {} },
        at(50),
      ).state.leaves,
    ).toEqual([{ at: iso(10), back: iso(50), via: "away" }]);
  });
});
