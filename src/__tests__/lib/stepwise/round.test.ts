import { describe, expect, it } from "vitest";
import {
  ROUND_ROLES,
  buildRoundItem,
  masteredKinds,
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
  it("has five roles in the agreed order", () => {
    expect(ROUND_ROLES).toEqual(["full", "focused", "findError", "answer", "recheck"]);
  });

  it("builds the matching item type for each role", () => {
    const types = ROUND_ROLES.map((_, i) => buildRoundItem(0, i, 99, []).type);
    expect(types).toEqual(["guided", "guided", "findError", "answer", expect.stringMatching(/guided|why/)]);
  });

  it("first full item asks every step", () => {
    const item = buildRoundItem(0, 0, 5, []);
    if (item.type !== "guided") throw new Error("type");
    expect(item.steps.every((s) => !s.autoFilled)).toBe(true);
  });

  it("counts only first-try correct, non-auto-filled, non-revealed steps as mastered", () => {
    const records = [
      rec({ kind: "moveConst", picks: [0], answerIndex: 0 }),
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
    const records = [rec({ kind: "divide", picks: [0], answerIndex: 0 })];
    const item = buildRoundItem(0, 1, 7, records);
    if (item.type !== "guided") throw new Error("type");
    for (const s of item.steps) if (s.kind === "divide") expect(s.autoFilled).toBe(true);
  });

  it("recheck asks the weak kind when there is one, otherwise a why item", () => {
    const weak = [rec({ kind: "moveX", picks: [1, 2], answerIndex: 2, role: "focused" })];
    const item = buildRoundItem(0, 4, 11, weak);
    if (item.type !== "guided") throw new Error("expected guided");
    expect(item.steps.filter((s) => !s.autoFilled).map((s) => s.kind)).toEqual(["moveX"]);
    expect(buildRoundItem(0, 4, 11, []).type).toBe("why");
  });

  it("is deterministic and new rounds give new problems", () => {
    const a = JSON.stringify(buildRoundItem(1, 0, 3, []).problem);
    expect(JSON.stringify(buildRoundItem(1, 0, 3, []).problem)).toBe(a);
    expect(JSON.stringify(buildRoundItem(2, 0, 3, []).problem)).not.toBe(a);
  });
});
