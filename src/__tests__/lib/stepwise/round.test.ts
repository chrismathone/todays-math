import { describe, expect, it } from "vitest";
import {
  ROUND_ROLES,
  buildRoundItem,
  conceptStatus,
  masteredKinds,
  recordTags,
  weakKinds,
  type QuestionRecord,
} from "@/lib/stepwise/round";

const rec = (p: Partial<QuestionRecord>): QuestionRecord => ({
  round: 0,
  itemIndex: 0,
  role: "full",
  kind: "moveConst",
  picks: [],
  answerIndex: 0,
  revealed: false,
  autoFilled: false,
  ...p,
});

describe("round flow", () => {
  it("has eight roles in the agreed order", () => {
    expect(ROUND_ROLES).toEqual([
      "conceptSolution",
      "full",
      "conceptEquality",
      "focused",
      "findError",
      "conceptDistribute",
      "answer",
      "recheck",
    ]);
  });

  it("builds the matching item type for each role", () => {
    const types = ROUND_ROLES.map((_, i) => buildRoundItem(0, i, 99, []).type);
    expect(types).toEqual([
      "concept",
      "guided",
      "concept",
      "guided",
      "findError",
      "concept",
      "answer",
      "why",
    ]);
  });

  it("first full item asks every step", () => {
    const item = buildRoundItem(0, 1, 5, []);
    if (item.type !== "guided") throw new Error("type");
    expect(item.steps.every((s) => !s.autoFilled)).toBe(true);
  });

  it("counts only first-try correct, non-auto-filled, non-revealed steps as mastered — twice in a row", () => {
    const records = [
      rec({ kind: "moveConst", picks: [0], answerIndex: 0 }),
      rec({ kind: "moveConst", picks: [1], answerIndex: 1, itemIndex: 1 }),
      rec({ kind: "divide", picks: [1, 0], answerIndex: 0 }),
      rec({ kind: "distribute", picks: [], revealed: true }),
      rec({ kind: "combine", picks: [2], answerIndex: 2, autoFilled: true }),
    ];
    expect([...masteredKinds(records)]).toEqual(["moveConst"]);
    expect([...weakKinds(records)].sort()).toEqual(["distribute", "divide"]);
  });

  it("a later first-try success clears an earlier weakness", () => {
    const records = [
      rec({ kind: "divide", picks: [1, 0], answerIndex: 0 }),
      rec({ kind: "divide", picks: [3], answerIndex: 3, itemIndex: 1 }),
    ];
    expect(weakKinds(records).has("divide")).toBe(false);
  });

  it("the focused item auto-fills mastered kinds from earlier records", () => {
    const once = [rec({ kind: "divide", picks: [0], answerIndex: 0 })];
    expect(masteredKinds(once).has("divide")).toBe(false);
    const records = [
      ...once,
      rec({ kind: "divide", picks: [2], answerIndex: 2, itemIndex: 1 }),
    ];
    const item = buildRoundItem(0, 3, 7, records);
    if (item.type !== "guided") throw new Error("type");
    for (const s of item.steps)
      if (s.kind === "divide") expect(s.autoFilled).toBe(true);
  });

  it("recheck asks the weak kind when there is one, otherwise a why item", () => {
    const weak = [
      rec({ kind: "moveX", picks: [1, 2], answerIndex: 2, role: "focused" }),
    ];
    const item = buildRoundItem(0, 7, 11, weak);
    if (item.type !== "guided") throw new Error("expected guided");
    expect(item.steps.filter((s) => !s.autoFilled).map((s) => s.kind)).toEqual([
      "moveX",
    ]);
    expect(buildRoundItem(0, 7, 11, []).type).toBe("why");
  });

  it("a concept is confirmed only by first-try success on a ground form and an applying form", () => {
    const ground = rec({
      role: "conceptSolution",
      kind: undefined,
      form: "substitute",
      concept: "solution",
      picks: [2],
      answerIndex: 2,
    });
    const apply = rec({
      role: "answer",
      kind: undefined,
      form: "answer",
      concept: "solution",
      picks: [1],
      answerIndex: 1,
    });
    const applyLate = { ...apply, picks: [0, 1] };
    expect(conceptStatus([ground]).solution).toEqual({
      ground: true,
      apply: false,
    });
    expect(conceptStatus([ground, applyLate]).solution).toEqual({
      ground: true,
      apply: false,
    });
    expect(conceptStatus([ground, apply]).solution).toEqual({
      ground: true,
      apply: true,
    });
    // 한쪽만 확인했으면 다시 확인은 다른 꼴로
    expect(buildRoundItem(0, 7, 11, [ground]).type).toBe("answer");
  });

  it("tags records with form and concept", () => {
    const g = buildRoundItem(0, 1, 5, []);
    expect(recordTags(g, "moveConst")).toEqual({
      form: "step",
      concept: "equality",
    });
    expect(recordTags(g, "combine")).toEqual({
      form: "step",
      concept: undefined,
    });
    expect(recordTags(buildRoundItem(0, 0, 5, []))).toEqual({
      form: "substitute",
      concept: "solution",
    });
  });

  it("is deterministic and new rounds give new problems", () => {
    const a = JSON.stringify(buildRoundItem(1, 1, 3, []));
    expect(JSON.stringify(buildRoundItem(1, 1, 3, []))).toBe(a);
    expect(JSON.stringify(buildRoundItem(2, 1, 3, []))).not.toBe(a);
  });
});
