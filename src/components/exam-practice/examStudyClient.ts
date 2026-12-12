import type {
  ExamStudyCatalog,
  ExamStudyCourse,
  ExamStudyGenerateRequest,
  ExamStudyGeneration,
  ExamStudyItem,
} from "@/contracts/examStudy.contract";
import type { StudioProblem } from "@/components/unified/types";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { REASONING_REQUIREMENT_ID } from "@/lib/examStudy/families/reasoning/types";

async function read<T>(response: Response): Promise<T> {
  const value = await response.json().catch(() => null);
  if (!response.ok || !value?.data) {
    throw new Error(
      value?.error?.message ??
        "응답을 확인하지 못했습니다. 다시 시도해 주세요.",
    );
  }
  return value.data as T;
}

export async function loadStudyCatalog(
  course: ExamStudyCourse,
  signal?: AbortSignal,
) {
  return read<ExamStudyCatalog>(
    await fetch(`/api/exam/practice?course=${encodeURIComponent(course)}`, {
      credentials: "same-origin",
      cache: "no-store",
      signal,
    }),
  );
}

export async function generateStudy(
  recipe: ExamStudyGenerateRequest,
  signal?: AbortSignal,
) {
  return read<ExamStudyGeneration>(
    await fetch("/api/exam/practice", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(recipe),
    }),
  );
}

export async function recheckStudy(result: ExamStudyGeneration) {
  const current = await read<{ digest: string; deliveredCount: number }>(
    await fetch("/api/exam/practice/resolve", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipe: result.recipe,
        expectedDigest: result.digest,
      }),
    }),
  );
  if (
    current.digest !== result.digest ||
    current.deliveredCount !== result.questions.length
  )
    throw new Error("문항 구성이 바뀌었습니다. 다시 만든 뒤 출력해 주세요.");
}

/** Adoption is separate from preview, regeneration and output. The server
 * renders the selected problems again, never receives question text or answers. */
export async function adoptReasoningForReview(
  result: ExamStudyGeneration,
  itemIds: readonly string[],
) {
  const counts = await read<{ created: number; existing: number }>(
    await fetch("/api/problems/reasoning/adopt", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipe: result.recipe,
        expectedDigest: result.digest,
        itemIds,
      }),
    }),
  );
  if (
    !Number.isSafeInteger(counts.created) ||
    !Number.isSafeInteger(counts.existing) ||
    counts.created < 0 ||
    counts.existing < 0 ||
    counts.created + counts.existing !== itemIds.length
  )
    throw Error("문제은행에 담은 수를 확인할 수 없습니다. 다시 시도해 주세요.");
  return counts;
}

/** A generated item is a printable local item, never a database UUID or bank row. */
export function studyProblem(item: ExamStudyItem): StudioProblem {
  const solution =
    item.rubric && !item.solution.includes("채점 기준")
      ? serializeNativeSolution(item.solution, item.rubric)
      : item.solution;
  // A single written prompt receives the same dedicated answer space and
  // teacher-only rubric page as other structured descriptive sheets. Leave
  // legacy and multi-part layouts alone unless their exact spans are known.
  const rubric = item.rubric;
  const nativeDescriptive =
    item.questionType === "서술형" &&
    rubric?.revision === 2 &&
    rubric.criteria.every((c) => c.requirementId === REASONING_REQUIREMENT_ID)
      ? {
          rubric,
          requirements: [
            {
              requirementId: REASONING_REQUIREMENT_ID,
              text: item.content,
              criterionIds: rubric.criteria.map((c) => c.criterionId),
            },
          ],
          modelAnswer: item.solution,
        }
      : undefined;
  return {
    id: item.id,
    content: item.content,
    answer: item.answer,
    solution,
    ...(nativeDescriptive && { nativeDescriptive }),
    questionType:
      item.questionType === "객관식"
        ? "multiple-choice"
        : item.questionType === "서술형"
          ? "descriptive"
          : "short-answer",
    grade: item.course,
    chapter: item.unitSections[0] ?? "기출 대비 연습",
    section: item.unitSections.join(" · "),
    difficulty: item.difficulty,
    problemCode: item.title,
    figureUrls: [],
    figureSvg: item.figureSvg,
    figureDims: [],
    figureSourceMm: [],
    sourceLabel: "자작 기출 대비 연습",
  };
}
