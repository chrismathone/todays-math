import { describe, expect, it } from "vitest";
import {
  solveQuestionSelection,
  type QuestionSelectionCandidate,
} from "@/lib/problem/questionSelectionSolver";

const c = (
  id: string,
  familyId: string,
  format: QuestionSelectionCandidate["format"],
  difficulty = "기본",
  unitId = "u",
  questionId = id,
): QuestionSelectionCandidate => ({
  id,
  questionId,
  familyId,
  unitId,
  difficulty,
  format,
});
describe("full-pool actual question solver", () => {
  it("finds the feasible alternative before declaring format insufficiency", () => {
    const rows = [
      c("a", "a", "short_answer"),
      c("b", "b", "short_answer"),
      c("c", "c", "descriptive"),
    ];
    const r = solveQuestionSelection({
      candidates: rows,
      count: 2,
      formats: { 단답형: 1, 서술형: 1 },
      random: () => 0.99,
    });
    expect(r.status).toBe("complete");
    expect(r.selected.map((r) => r.id)).toContain("c");
  });
  it("backtracks across family tiers instead of greedily spending the only hard family", () => {
    const r = solveQuestionSelection({
      candidates: [
        c("a1", "a", "short_answer"),
        c("a2", "a", "short_answer", "응용"),
        c("b", "b", "short_answer"),
      ],
      count: 2,
      difficulty: { 기본: 1, 응용: 1 },
      random: () => 0.99,
    });
    expect(r.status).toBe("complete");
    expect(r.selected.map((r) => r.id).sort()).toEqual(["a2", "b"]);
  });
  it("never selects two representations when family restriction is off", () => {
    const r = solveQuestionSelection({
      candidates: [
        c("sa", "f", "short_answer", "기본", "u", "q"),
        c("mc", "f", "multiple_choice", "기본", "u", "q"),
      ],
      count: 2,
      distinctFamilies: false,
    });
    expect(r.status).toBe("insufficient");
    expect(r.witness.reason).toContain("capacity");
  });
  it("never borrows a different same-family question for a format slot", () => {
    const r = solveQuestionSelection({
      candidates: [
        c("sa", "f", "short_answer"),
        c("mc", "f", "multiple_choice"),
      ],
      count: 2,
      formats: { 단답형: 1, 객관식: 1 },
    });
    expect(r.status).toBe("insufficient");
  });
  it("keeps both family options for a question shared across families", () => {
    const result = solveQuestionSelection({
      candidates: [
        c("choice-a", "a", "multiple_choice", "기본", "u", "choice"),
        c("choice-b", "b", "multiple_choice", "기본", "u", "choice"),
        c("written-a1", "a", "descriptive"),
        c("written-a2", "a", "descriptive"),
        c("written-c", "c", "descriptive", "기본", "u", "written-shared"),
        c("written-d", "d", "descriptive", "기본", "u", "written-shared"),
      ],
      count: 3,
      formats: { 객관식: 1, 서술형: 2 },
      random: () => 0.99,
    });
    expect(result.status).toBe("complete");
    expect(result.selected.map((row) => row.id)).toContain("choice-b");
    expect(new Set(result.selected.map((row) => row.familyId)).size).toBe(3);
    expect(new Set(result.selected.map((row) => row.questionId)).size).toBe(3);
  });
  it("jointly enforces units, formats and tiers over the full pool", () => {
    const rows = [
      c("a", "f1", "short_answer", "기본", "u1"),
      c("b", "f1", "descriptive", "응용", "u1"),
      c("c", "f2", "short_answer", "기본", "u2"),
      c("d", "f3", "descriptive", "응용", "u2"),
    ];
    const r = solveQuestionSelection({
      candidates: rows,
      allocations: [
        { unitId: "u1", count: 1 },
        { unitId: "u2", count: 1 },
      ],
      difficulty: { 기본: 1, 응용: 1 },
      formats: { 단답형: 1, 서술형: 1 },
    });
    expect(r.status).toBe("complete");
    expect(new Set(r.selected.map((r) => r.unitId)).size).toBe(2);
  });
  it("completes a mixed worksheet when the greedy prefix spends too many lower tiers on choices", () => {
    const supply = [
      { difficulty: "기본", choices: 9, written: 3 },
      { difficulty: "응용", choices: 25, written: 3 },
      { difficulty: "심화하", choices: 10, written: 5 },
      { difficulty: "심화중", choices: 3, written: 26 },
      { difficulty: "심화상", choices: 4, written: 29 },
    ];
    const candidates = supply.flatMap(({ difficulty, choices, written }) =>
      Array.from({ length: choices + written }, (_, i) => {
        const id = `${difficulty}-${i}`;
        return c(
          id,
          `family-${id}`,
          i < choices ? "multiple_choice" : "descriptive",
          difficulty,
        );
      }),
    );
    const difficulty = { 기본: 8, 응용: 10, 심화하: 6, 심화중: 4, 심화상: 2 };
    const input = {
      candidates,
      count: 30,
      difficulty,
      formats: { 객관식: 18, 서술형: 12, 단답형: 0 },
      random: () => 1, // Keep the choice-first candidate order.
    };
    const prefix = solveQuestionSelection({ ...input, maxNodes: 0 });
    expect(prefix).toMatchObject({
      status: "search_limit",
      witness: { selected: 29, visitedNodes: 0 },
    });

    const result = solveQuestionSelection(input);
    expect(result.status).toBe("complete");
    expect(result.selected).toHaveLength(30);
    expect(
      result.selected.filter((r) => r.format === "multiple_choice"),
    ).toHaveLength(18);
    expect(
      result.selected.filter((r) => r.format === "descriptive"),
    ).toHaveLength(12);
    for (const [tier, count] of Object.entries(difficulty)) {
      expect(result.selected.filter((r) => r.difficulty === tier)).toHaveLength(
        count,
      );
    }
    expect(new Set(result.selected.map((r) => r.familyId)).size).toBe(30);
    expect(new Set(result.selected.map((r) => r.questionId)).size).toBe(30);

    // The tiers can supply at most 3 + 3 + 5 + 4 + 2 written questions.
    const impossible = solveQuestionSelection({
      ...input,
      formats: { 객관식: 12, 서술형: 18, 단답형: 0 },
      maxNodes: 1,
    });
    expect(impossible).toMatchObject({
      status: "insufficient",
      witness: { visitedNodes: 1, reason: "capacity:format:서술형:17<18" },
    });
  });
  it("distinguishes a bounded search from proven insufficiency", () => {
    const r = solveQuestionSelection({
      candidates: [
        c("a1", "a", "short_answer"),
        c("a2", "a", "short_answer", "응용"),
        c("b", "b", "short_answer"),
      ],
      count: 2,
      difficulty: { 기본: 1, 응용: 1 },
      random: () => 0.99,
      maxNodes: 0,
    });
    expect(r.status).toBe("search_limit");
  });
  it("zero excludes a format while omitted formats share remaining demand", () => {
    const r = solveQuestionSelection({
      candidates: [c("a", "a", "short_answer"), c("b", "b", "multiple_choice")],
      count: 1,
      formats: { 단답형: 0 },
    });
    expect(r.status).toBe("complete");
    expect(r.selected[0].format).toBe("multiple_choice");
  });
});
