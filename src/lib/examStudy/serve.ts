import "server-only";
import {
  EXAM_STUDY_LIMITS,
  type ExamStudyDraft,
  type ExamStudyFamily,
  type ExamStudyGenerateRequest,
} from "@/contracts/examStudy.contract";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { generateExamStudy } from "./generate";
import { isDotGrid, matchesDotGrid } from "./pointGrid";
import { matchesStatisticsFigure } from "./statisticsFigure";

const MAX_RENDER_MS = 20_000;
const MAX_RENDER_BYTES = 2 * 1024 * 1024;

/** Per-request render budget. Required figures never silently lose dimensions or disappear. */
export async function generate(
  request: Request,
  recipe: ExamStudyGenerateRequest,
  /** 공개 목록에 없는 고등 등록부를 같은 길로 검수할 때만 준다. */
  families?: readonly ExamStudyFamily[],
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
  const render = async (
    figureSpec: NonNullable<ExamStudyDraft["figureSpec"]>,
  ) => {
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
      const result = await renderFigureSpec(figureSpec, {
        strict: true,
        signal: controller.signal,
      });
      if (
        !result.ok ||
        result.droppedDimensions?.length ||
        (isDotGrid(figureSpec) && !matchesDotGrid(figureSpec, result.svg)) ||
        (figureSpec.version === 2 &&
          figureSpec.kind === "scatterPlot" &&
          !matchesStatisticsFigure(figureSpec, result.svg))
      )
        return {
          ok: false as const,
          reason: "필요한 그림을 완성하지 못해 해당 문항을 제외했습니다.",
        };
      return { ok: true as const, figureSvg: result.svg };
    } finally {
      release();
    }
  };
  // Several independently generated questions can share a schematic. Reuse
  // its validated SVG within this request while counting every delivered copy.
  const figures = new Map<string, ReturnType<typeof render>>();
  const prepare = async ({ figureSpec }: ExamStudyDraft) => {
    if (!figureSpec) return { ok: true as const, figureSvg: null };
    if (controller.signal.aborted)
      return { ok: false as const, reason: "그림 생성 시간이 초과되었습니다." };
    const key = JSON.stringify(figureSpec);
    let pending = figures.get(key);
    if (!pending) {
      pending = render(figureSpec);
      figures.set(key, pending);
    }
    try {
      const result = await pending;
      if (!result.ok) {
        if (figures.get(key) === pending) figures.delete(key);
        return result;
      }
      const size = Buffer.byteLength(result.figureSvg, "utf8");
      if (bytes + size > MAX_RENDER_BYTES) {
        if (figures.get(key) === pending) figures.delete(key);
        return {
          ok: false as const,
          reason:
            "그림 용량 한도에 도달했습니다. 문항 수를 줄여 다시 만들어 주세요.",
        };
      }
      bytes += size;
      return result;
    } catch (error) {
      if (figures.get(key) === pending) figures.delete(key);
      throw error;
    }
  };
  try {
    return await generateExamStudy(recipe, {
      prepare,
      ...(families && { families }),
    });
  } finally {
    clearTimeout(timer);
    request.signal.removeEventListener("abort", cancel);
  }
}
