import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { ScanVerdictMarks } from "@/components/concept-blank/scan/ScanVerdictMarks";
import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";

type Grade = ScanSubmissionView["grades"][number];
const grade = (
  targetId: string,
  questionId: string,
  label: Grade["label"],
  slotIds = [`${targetId}.slot`],
): Grade => ({
  id: `00000000-0000-4000-8000-${targetId.padStart(12, "0")}`,
  targetId,
  page: 1,
  questionId,
  slotIds,
  unit: "문항",
  label,
  reason: "까닭",
  directlyEntered: false,
  origin: "model",
  modelRowMissing: false,
  manualReview: false,
  sequence: 1,
  at: "2026-12-04T00:00:00.000Z",
});
const box = (x: number, y: number) => [
  { x, y },
  { x: x + 150, y },
  { x: x + 150, y: y + 20 },
  { x, y: y + 20 },
];
const drawn = (...args: Parameters<typeof ScanVerdictMarks>) => {
  const { container } = render(
    <svg>
      <ScanVerdictMarks {...args[0]} />
    </svg>,
  );
  return [...container.querySelectorAll("[data-verdict]")].map((g) => ({
    label: g.getAttribute("data-verdict"),
    at: g
      .firstElementChild!.getAttribute("transform")!
      .match(/translate\(([\d.]+) ([\d.]+)\)/)!
      .slice(1)
      .map(Number),
  }));
};

describe("○ · △ · × written on the question like a red pencil (원장님 2026-12-04)", () => {
  it("writes one mark on the printed question number", () => {
    const marks = drawn({
      grades: [grade("1", "q1", "correct")],
      slots: new Map([["1.slot", box(30, 60)]]),
      spots: [{ page: 1, questionId: "q1", x: 12, y: 44, width: 8, height: 5 }],
    });
    expect(marks).toEqual([{ label: "correct", at: [16, 46.5] }]);
  });

  it("marks a question still to be checked with a grey question mark and words, not a blank (문 10)", () => {
    const { container } = render(
      <svg>
        <ScanVerdictMarks
          grades={[grade("10", "q10", "review")]}
          slots={new Map([["10.slot", box(30, 60)]])}
          spots={[
            { page: 1, questionId: "q10", x: 12, y: 44, width: 8, height: 5 },
          ]}
        />
      </svg>,
    );
    expect(container.querySelector('[data-verdict="review"]')).not.toBeNull();
    expect(container).toHaveTextContent("확인 필요");
  });

  it("puts a small mark by each blank when one question's verdicts differ", () => {
    const marks = drawn({
      grades: [grade("a", "q1", "correct"), grade("b", "q1", "incorrect")],
      slots: new Map([
        ["a.slot", box(30, 60)],
        ["b.slot", box(30, 90)],
      ]),
      spots: [{ page: 1, questionId: "q1", x: 12, y: 44, width: 8, height: 5 }],
    });
    expect(marks).toEqual([
      { label: "correct", at: [24, 59] },
      { label: "incorrect", at: [24, 89] },
    ]);
  });

  it("falls back beside the first answer box on sheets printed before numbers were measured", () => {
    const marks = drawn({
      grades: [grade("1", "q1", "partial")],
      slots: new Map([["1.slot", box(30, 60)]]),
      spots: [],
    });
    expect(marks).toEqual([{ label: "partial", at: [24, 59] }]);
  });

  it("draws the same mark each time the answer is opened", () => {
    const args = {
      grades: [grade("1", "q1", "incorrect")],
      slots: new Map([["1.slot", box(30, 60)]]),
      spots: [{ page: 1, questionId: "q1", x: 12, y: 44, width: 8, height: 5 }],
    };
    const shape = () =>
      render(
        <svg>
          <ScanVerdictMarks {...args} />
        </svg>,
      )
        .container.querySelector("[data-verdict] path")!
        .getAttribute("d");
    expect(shape()).toBe(shape());
  });
});
