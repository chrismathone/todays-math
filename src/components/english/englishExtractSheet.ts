/**
 * 영어 «문제 추출» ④ — 담은 문항을 지면 차례대로 놓고, 문항마다 그 앞에 그릴 같이 쓰는 머리(`drawHeads`)를 정한다.
 * 규칙은 `planEnglishExtractHeads`(머리는 잇달아 붙은 묶음마다 한 번 · 범위는 지면 번호 · 그림 모드는 묶음을 끊는다).
 * 지면 번호는 지면 차례 + 1 이다(수학 ④ 와 같다 — `WorksheetPrint`).
 */
import { planEnglishExtractHeads } from "@/lib/english/extract/sheet";
import type { StudioProblem } from "@/components/unified/types";

export function englishExtractSheetProblems(
  problems: readonly StudioProblem[],
): StudioProblem[] {
  const plan = planEnglishExtractHeads(
    problems.map((problem) => ({
      // 영어 추출 문항이 아니면 머리 묶음을 끊는다
      mode: problem.englishExtract?.mode ?? "image",
      heads: problem.englishExtract?.heads ?? [],
    })),
  );
  return problems.map((problem, index) =>
    problem.englishExtract
      ? {
          ...problem,
          englishExtract: { ...problem.englishExtract, drawHeads: plan[index] },
        }
      : problem,
  );
}
