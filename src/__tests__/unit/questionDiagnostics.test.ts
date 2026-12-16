import { describe, expect, it } from "vitest";
import type { GradedAnswer } from "@/lib/testResults/gradeAnswers";
import {
  captureQuestionFacts,
  snapshotQuestionDiagnostics,
} from "@/lib/testResults/questionDiagnostics";

const bank = {
  id: "af1e8df3-0ddf-457e-99e6-4fc166fc4563",
  problemCode: "J10302-A02-001",
  unitId: "97443d75-bda8-49de-9798-a79ae93f7fb0",
  unit: { grade: "중1", chapter: "3. 방정식", section: "일차식의 뜻Ⅰ" },
  difficulty: "심화하",
  content: "문항",
  answer: "정답",
  solution: "해설",
  questionType: "서술형",
  figureUrls: [],
  figureSvg: null,
  metadata: {
    contentDomain: "change_relation",
    abilityDomain: "reasoning",
    typeKey: "linear-repair",
  },
};

const partial: GradedAnswer = {
  problemId: bank.id,
  unitId: bank.unitId,
  sequence: 99,
  selectedChoice: null,
  essayScore: 50,
  isCorrect: false,
  pointsEarned: 16.67,
  maxPoints: 100 / 3,
  difficulty: "심화하",
};

describe("question diagnostics at grading", () => {
  it("freezes the real item order, checked teaching tags and partial points without answers", () => {
    const facts = captureQuestionFacts(4, bank, bank);
    const snapshot = snapshotQuestionDiagnostics([facts], [partial]);
    expect(snapshot).toEqual([
      {
        problemId: bank.id,
        problemCode: bank.problemCode,
        unit: bank.unit,
        sequence: 4,
        difficulty: "심화하",
        contentDomain: "change_relation",
        abilityDomain: "reasoning",
        typeKey: "linear-repair",
        correct: false,
        earnedPoints: 16.67,
        maxPoints: 33.33,
      },
    ]);
  });

  it("does not attach current teaching tags to a different frozen problem", () => {
    const frozen = {
      ...bank,
      content: "고정 문항",
      unit: { ...bank.unit, id: bank.unitId },
    };
    const facts = captureQuestionFacts(4, bank, frozen);
    expect(facts).toMatchObject({
      unit: bank.unit,
      contentDomain: "change_relation",
      abilityDomain: null,
      typeKey: null,
    });
    expect(facts?.unit).not.toHaveProperty("id");
  });

  it("keeps a historical report absent when matching facts are incomplete", () => {
    expect(snapshotQuestionDiagnostics([null], [partial])).toBeUndefined();
    expect(
      snapshotQuestionDiagnostics([captureQuestionFacts(0, bank, bank)], []),
    ).toBeUndefined();
  });
});
