import "server-only";

/**
 * 고등 원작(객관식 · 단답형 · 서술형)의 채택 준비. 서버가 방금 생성한 문항만 문제은행 행으로 바꾼다.
 *
 * 어떤 HTTP 길도 부르지 않는다. 검수와 로컬 채택 시험이 쓰고, 운영 자격은
 * `LIVE_HIGH_ENGINE_ENTRIES`에 행마다 올려야 생긴다.
 */
import type {
  ExamStudyGeneration,
  ExamStudyItem,
} from "@/contracts/examStudy.contract";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { problemSchema } from "@/contracts/problem.contract";
import type { HighItemAdoptionRequest } from "@/contracts/reasoningAdoption.contract";
import { figurelessPointer } from "@/lib/engine/figurelessRow";
import { hasRealAnswer } from "@/lib/missingAnswer";
import { actualFormatDigest } from "@/lib/problem/actualFormat";
import { deadBackslashHits } from "@/lib/problem/latexIntegrity";
import type { CurriculumContentDomain } from "@/lib/problem/metadata/curriculum";
import { classifyFormat } from "@/lib/problem/provenance";
import { unsafeSvgReason } from "@/lib/textbook/unsafeSvgReason";
import { planChoiceFigures } from "@/lib/problem/choiceFigureIndex";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { svgDataUrl } from "@/lib/svgDataUrl";
import { verifyDraft } from "./evidence";
import { highFamilyKey, type HighItemFamily } from "./families/high/family";
import { svgFaults } from "./families/high/graph";
import { highLesson } from "./families/reasoning/high/curriculum";
import { highCourse } from "./families/reasoning/high/courses";
import { contentDigest, logicalKey, sha256, stableStringify } from "./identity";
import { examStudyItemMetadata } from "./problemMetadata";
import type { PendingAdoptionItem } from "./storePendingAdoption";

/** 공통수학1의 대단원을 문제은행의 네 내용 영역에 잇는다. 공식 대단원은 `courseArea`에 그대로 남긴다. */
const CONTENT_DOMAIN: Readonly<Record<string, CurriculumContentDomain>> = {
  다항식: "change_relation",
  "방정식과 부등식": "change_relation",
  "경우의 수": "data_possibility",
  행렬: "number",
};
const EXPECTED = {
  객관식: "multiple_choice",
  단답형: "short_answer",
  서술형: "descriptive",
} as const;

const bankText = problemSchema.pick({
  content: true,
  answer: true,
  solution: true,
});

/**
 * 그림이 있어야 하는 유형은 그림이 있고, 그 그림의 좌표를 다시 읽은 것이 조건과 맞을 때만 저장한다.
 * 그림이 없는 유형에는 그림이 붙지 않아야 한다.
 */
export function highFigureFault(
  item: Pick<
    ExamStudyItem,
    | "figureSpec"
    | "figureSvg"
    | "content"
    | "choiceFigureSpecs"
    | "figureUrls"
    | "choiceFigureIndex"
  >,
  family: Pick<HighItemFamily, "representation">,
): string | null {
  if (item.choiceFigureSpecs || item.figureUrls || item.choiceFigureIndex)
    return choiceFigureFault(item, family);
  const { figureSpec: spec, figureSvg: svg } = item;
  if (family.representation === "text")
    return spec !== null ||
      svg !== null ||
      figurelessPointer(false, item.content)
      ? "그림이 없는 유형입니다."
      : null;
  if (!spec || !svg) return "필수 그림이 없습니다.";
  if (Buffer.byteLength(svg, "utf8") > 512 * 1024 || unsafeSvgReason(svg))
    return "그림을 온전히 보관할 수 없습니다.";
  return svgFaults(spec, svg)[0] ?? null;
}

/** 보기 그림 문항 하나의 보기 그림 데이터 주소를 모두 더한 상한(총괄 2026-12-24 — 축의 수가 많은 점 그래프 다섯이 62 ~ 66KB). */
export const CHOICE_FIGURES_MAX_BYTES = 80 * 1024;
const SVG_URL_HEAD = "data:image/svg+xml;charset=utf-8,";

/**
 * 보기마다 그림인 객관식(`choiceFigureSpecs`). 발문 그림은 없고, 보기 그림 다섯이 보기 차례대로 데이터 주소로 있으며
 * 짝은 보기 번호(1 ~ 5)이고, 지면이 그림을 번호 칸 안에 넣는 꼴(`planChoiceFigures`)이어야 한다. 그림마다 저장 직전의
 * 그림 검사(`svgFaults`)를 지나야 한다.
 */
function choiceFigureFault(
  item: Pick<
    ExamStudyItem,
    | "figureSpec"
    | "figureSvg"
    | "content"
    | "choiceFigureSpecs"
    | "figureUrls"
    | "choiceFigureIndex"
  >,
  family: Pick<HighItemFamily, "representation">,
): string | null {
  const specs = item.choiceFigureSpecs ?? [];
  const urls = item.figureUrls ?? [];
  const index = item.choiceFigureIndex ?? [];
  if (
    family.representation !== "text" ||
    item.figureSpec !== null ||
    item.figureSvg !== null ||
    specs.length !== 5 ||
    urls.length !== 5 ||
    stableStringify(index) !== stableStringify([1, 2, 3, 4, 5]) ||
    !planChoiceFigures(5, index, parseProblemContent(item.content).choices)
  )
    return "보기 그림과 보기 번호의 짝이 맞지 않습니다.";
  const bytes = urls.reduce((n, u) => n + Buffer.byteLength(u, "utf8"), 0);
  if (bytes > CHOICE_FIGURES_MAX_BYTES)
    return `보기 그림이 너무 큽니다(${bytes}바이트).`;
  for (const [i, url] of urls.entries()) {
    const svg = url.startsWith(SVG_URL_HEAD)
      ? decodeURIComponent(url.slice(SVG_URL_HEAD.length))
      : "";
    if (!svg || svgDataUrl(svg) !== url || unsafeSvgReason(svg))
      return "보기 그림을 온전히 보관할 수 없습니다.";
    const fault = svgFaults(specs[i], svg)[0];
    if (fault) return `${i + 1}번 보기 그림: ${fault}`;
  }
  return null;
}

export function prepareHighItem(
  item: ExamStudyItem,
  family: HighItemFamily,
  generation: Pick<ExamStudyGeneration, "engineVersion" | "manifestVersion">,
): PendingAdoptionItem {
  const proof = verifyDraft(family, item);
  const parameters = family.canonicalParams(item);
  const format = family.formats[0];
  if (
    !proof.valid ||
    !proof.checks.includes("independent-solution") ||
    (format === "서술형") !== (item.rubric !== undefined) ||
    (format === "서술형" && !proof.checks.includes("native-rubric")) ||
    item.course !== family.course ||
    item.familyId !== family.id ||
    item.familyVersion !== family.version ||
    item.questionType !== format ||
    highFigureFault(item, family) !== null ||
    !hasRealAnswer(item.answer) ||
    item.contentDigest !== contentDigest(item) ||
    item.logicalKey !== logicalKey(family, parameters)
  )
    throw new Error("문항 검산에 실패했습니다.");
  const text = {
    content: item.content,
    answer: item.answer,
    solution: item.rubric
      ? serializeNativeSolution(item.solution, item.rubric)
      : item.solution,
  };
  if (
    !bankText.safeParse(text).success ||
    Object.values(text).some(
      (value) =>
        value.includes("\0") ||
        /\[그림:\d+\]/.test(value) ||
        deadBackslashHits(value).length,
    )
  )
    throw new Error("본문, 정답 또는 해설을 그대로 보관할 수 없습니다.");
  // 확장 판의 유형은 원래 유형과 같은 묶음 열쇠를 쓴다. 한 시험지에 같은 구조가 두 번 나오지 않는다.
  const familyKey = highFamilyKey(family.high.base ?? family.id, format);
  const fields = {
    ...text,
    familyKey,
    questionType: format,
    problemType: format === "서술형" ? ("서술형" as const) : ("활용" as const),
  };
  const actualFormat = classifyFormat(fields);
  if (actualFormat !== EXPECTED[format])
    throw new Error(`${format} 문항으로 읽히지 않습니다.`);
  const formatDigest = actualFormatDigest(fields);

  const lesson = highLesson(family.high.lesson);
  const area = lesson.chapter.replace(/^\d+\.\s*/, "");
  const contentDomain = (
    lesson.course === "공통수학1"
      ? CONTENT_DOMAIN
      : highCourse(lesson.course).domains
  )[area] as CurriculumContentDomain | undefined;
  const note = family.high.notes.get(stableStringify(parameters));
  if (!contentDomain || !note) throw new Error("문항 정보가 없습니다.");
  const metadata = examStudyItemMetadata(family, item, {
    engineVersion: generation.engineVersion,
    manifestVersion: generation.manifestVersion,
    checks: proof.checks,
  });
  // 공개한 뒤 글을 고친 문항은 고친 글의 지문을 더해 옛 행과 다른 새 행이 된다(`families/high/family.ts`의 얼린 판).
  // 고치지 않은 문항의 외부 ID는 처음과 같다.
  const revision = family.high.revisions?.get(stableStringify(parameters));
  const externalId = `${format === "서술형" ? "reasoning" : "high"}:${sha256(
    revision ? [family.id, parameters, { revision }] : [family.id, parameters],
  )}`;
  return {
    unit: {
      grade: lesson.course,
      chapter: lesson.chapter,
      section: lesson.section,
    },
    externalId,
    ...fields,
    difficulty: item.difficulty,
    figureSvg: item.figureSvg,
    // 보기마다 그림인 문항만(`highFigureFault` 가 짝을 보았다). 없는 문항에는 두 칸이 없다.
    ...(item.figureUrls && {
      figureUrls: item.figureUrls,
      choiceFigureIndex: item.choiceFigureIndex!,
    }),
    actualFormat,
    actualFormatDigest: formatDigest,
    metadata: {
      ...metadata,
      contentDomain,
      details: {
        ...metadata.details,
        achievementStandards: family.high.standards,
        ...(lesson.extension && { standardsExtension: lesson.extension }),
        courseArea: area,
        solutionStrategy: family.instructional!.abilityEvidence,
        solutionBranch: note.branch,
        ...(note.distractors.length && { distractorMarks: note.distractors }),
        approvalKey: sha256([
          externalId,
          familyKey,
          family.version,
          item.contentDigest,
          formatDigest,
        ]),
      },
    },
  };
}

/** 요청에는 고른 문항의 번호만 있고, 본문과 승인 상태는 받지 않는다. */
export function prepareHighAdoption(
  families: readonly HighItemFamily[],
  { recipe, expectedDigest, itemIds }: HighItemAdoptionRequest,
  current: ExamStudyGeneration,
): PendingAdoptionItem[] {
  const { questions } = current;
  if (
    current.digest !== expectedDigest ||
    current.status !== "complete" ||
    current.profileId !== null ||
    current.schoolEvidence !== null ||
    current.deliveredCount !== recipe.count ||
    questions.length !== recipe.count ||
    new Set(questions.map((q) => q.id)).size !== questions.length
  )
    throw new Error("생성 결과가 달라졌습니다.");
  return itemIds.map((id) => {
    const item = questions.find((q) => q.id === id);
    const family = item && families.find((f) => f.id === item.familyId);
    if (
      !item ||
      !family ||
      !recipe.familyIds.includes(family.id) ||
      family.course !== recipe.course ||
      !family.formats.includes(recipe.format)
    )
      throw new Error("고른 문항이 없습니다.");
    return prepareHighItem(item, family, current);
  });
}
