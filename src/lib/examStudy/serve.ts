import "server-only";
import {
  EXAM_STUDY_LIMITS,
  type ExamStudyDraft,
  type ExamStudyGenerateRequest,
} from "@/contracts/examStudy.contract";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { M1_PRIME_POWER_MCQ } from "./families/multipleChoice/m1PrimePowers";
import { generateExamStudy } from "./generate";
import { isDotGrid, matchesDotGrid } from "./pointGrid";
import { loadStudyFamilies } from "./runtime";

const MAX_RENDER_MS = 20_000;
const MAX_RENDER_BYTES = 2 * 1024 * 1024;
const directPrimePowerIds = new Set(M1_PRIME_POWER_MCQ.map(({ id }) => id));

/** Per-request render budget. Required figures never silently lose dimensions or disappear. */
export async function generate(
  request: Request,
  recipe: ExamStudyGenerateRequest,
) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (request.signal.aborted) cancel();
  request.signal.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, MAX_RENDER_MS);
  let renders = 0;
  let bytes = 0;
  let active = 0;
  const queue: (() => void)[] = [];
  const release = () => {
    const next = queue.shift();
    if (next) next();
    else active -= 1;
  };
  const prepare = async (item: ExamStudyDraft) => {
    if (!item.figureSpec) return { ok: true as const, figureSvg: null };
    if (
      controller.signal.aborted ||
      renders >=
        EXAM_STUDY_LIMITS.maxQuestions *
          (EXAM_STUDY_LIMITS.maxRenderRetries + 1)
    )
      return {
        ok: false as const,
        reason:
          "그림 생성 한도에 도달했습니다. 문항 수를 줄여 다시 만들어 주세요.",
      };
    if (active < EXAM_STUDY_LIMITS.maxConcurrentRenders) active += 1;
    else {
      await new Promise<void>((resolve) => queue.push(resolve));
    }
    try {
      if (
        controller.signal.aborted ||
        renders >=
          EXAM_STUDY_LIMITS.maxQuestions *
            (EXAM_STUDY_LIMITS.maxRenderRetries + 1)
      )
        return {
          ok: false as const,
          reason: "그림 생성 시간이 초과되었습니다.",
        };
      renders += 1;
      const result = await renderFigureSpec(item.figureSpec, {
        strict: true,
        signal: controller.signal,
      });
      if (
        !result.ok ||
        result.droppedDimensions?.length ||
        (isDotGrid(item.figureSpec) &&
          !matchesDotGrid(item.figureSpec, result.svg))
      )
        return {
          ok: false as const,
          reason: "필요한 그림을 완성하지 못해 해당 문항을 제외했습니다.",
        };
      const size = Buffer.byteLength(result.svg, "utf8");
      if (bytes + size > MAX_RENDER_BYTES)
        return {
          ok: false as const,
          reason:
            "그림 용량 한도에 도달했습니다. 문항 수를 줄여 다시 만들어 주세요.",
        };
      bytes += size;
      return { ok: true as const, figureSvg: result.svg };
    } finally {
      release();
    }
  };
  try {
    // Old grade-wide recipes omitted family IDs. These new strategies are
    // offered by the direct picker and must not enter that old replay pool.
    const families =
      recipe.course === "중1" && !recipe.familyIds
        ? (await loadStudyFamilies()).filter(
            ({ id }) => !directPrimePowerIds.has(id),
          )
        : undefined;
    return await generateExamStudy(recipe, {
      prepare,
      ...(families && { families }),
    });
  } finally {
    clearTimeout(timer);
    request.signal.removeEventListener("abort", cancel);
  }
}
