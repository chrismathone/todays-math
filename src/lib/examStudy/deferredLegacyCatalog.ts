import type { ExamStudyFamily } from "@/contracts/examStudy.contract";

export type LegacyRegistration = Pick<
  ExamStudyFamily,
  "formats" | "representation" | "figureKinds"
>;

// The first sample of these specific legacy generators constructs an entire
// search pool. Their actual registration outputs (seed 20261018, variant 0)
// are checked against every factory in examStudyDeferredCatalog.test.ts.
// Never infer eligibility from a grade, form suffix or naming convention.
const textWithChoice = new Set([
  "legacy:elem:초3|2-1-4|11",
  "legacy:elem:초3|2-2-3|12",
  "legacy:elem:초5|1-1-2|11",
  "legacy:elem:초5|1-1-3|11",
  "legacy:elem:초5|1-1-3|12",
  "legacy:elem:초5|1-5-4|12",
  "legacy:elem:초5|2-4-1|12",
  "legacy:elem:초5|2-4-2|12",
  "legacy:elem:초5|2-4-3|12",
  "legacy:elem:초5|2-4-4|12",
  "legacy:elem:초5|2-4-5|12",
  "legacy:elem:초5|2-4-6|12",
  "legacy:elem:초6|1-1-1|11",
  "legacy:elem:초6|1-1-3|12",
  "legacy:elem:초6|1-2-1|11",
  "legacy:elem:초6|1-3-3|12",
  "legacy:elem:초6|1-3-4|12",
  "legacy:elem:초6|1-4-3|11",
  "legacy:elem:초6|1-4-5|11",
  "legacy:elem:초6|1-4-6|11",
  "legacy:elem:초6|1-6-1|11",
  "legacy:elem:초6|1-6-3|11",
  "legacy:elem:초6|2-2-1|12",
  "legacy:elem:초6|2-2-2|12",
  "legacy:elem:초6|2-2-3|12",
  "legacy:elem:초6|2-4-5|12",
  "legacy:elem:초6|2-5-2|12",
  "legacy:elem:초6|2-5-4|11",
  "legacy:mid:3-1|무리수와 실수|56W",
  "legacy:mid:3-2|상자그림과 산점도|57W",
  "legacy:mid:3-2|삼각비|131X",
  "legacy:mid:3-2|원주각|132X",
  "legacy:mid:3-2|삼각비의 활용|144X",
]);
const tableWithChoice = new Set([
  "legacy:elem:초5|1-3-1|11",
  "legacy:elem:초5|1-3-2|11",
  "legacy:elem:초5|1-3-2|12",
]);
const shortOnly = new Set(["legacy:elem:초6|1-2-4|11"]);

export const deferredLegacyIds: readonly string[] = [
  ...textWithChoice,
  ...tableWithChoice,
  ...shortOnly,
];

export function deferredLegacyRegistration(
  id: string,
): LegacyRegistration | undefined {
  const table = tableWithChoice.has(id);
  const short = shortOnly.has(id);
  if (!table && !short && !textWithChoice.has(id)) return;
  return {
    formats: short ? ["단답형"] : ["단답형", "객관식"],
    representation: table ? "figure-required" : "figure-optional",
    figureKinds: table ? ["table"] : [],
  };
}

// Even a stale declaration cannot bypass a failed probe. Only a successful
// match is memoized, for this one immutable generator definition.
export function confirmLegacyRegistration(
  id: string,
  expected: LegacyRegistration,
  probe: () => LegacyRegistration | undefined,
) {
  let passed = false;
  return () => {
    if (passed) return;
    const live = probe();
    if (
      !live ||
      live.representation !== expected.representation ||
      JSON.stringify(live.formats) !== JSON.stringify(expected.formats) ||
      JSON.stringify(live.figureKinds) !== JSON.stringify(expected.figureKinds)
    ) {
      throw new Error(`등록 문형의 지원 형식과 실제 출력이 다릅니다. ${id}`);
    }
    passed = true;
  };
}
