/**
 * 오늘 영어 «문제 추출» ③ 해설(2026-12-08 원장님 «영어도 전체 해설 생성할 수 있게» · «일반적인 문제지의 지문 해설처럼»)
 * — 순수 함수와 해설 요청. 단추 · 대기열 · 진행 · 취소 · 다시 시도는 수학 «해설 생성»(`useStudioAi` 의 `solution` 작업)
 * 그대로이고, 영어판은 그 작업을 맡는 함수(`cropSolver`)만 넘긴다.
 *
 *  ⑴ 재료 — ③ 에서 읽은 칸(문항 + 붙은 머리). 지금 조각을 다 읽은 문항만 해설을 만든다(수학 «문제 내용이 있어야 해설»).
 *     그림은 도표 문항만(읽은 도표 설명이 있거나 «내부 도형»이 있다) — 본문 조각을 이어 붙인 한 장.
 *  ⑵ 보관 — 정답은 크롭의 `answer`, 나머지는 크롭의 `englishSolution`(맨 위 칸). 같이 쓰는 머리의 해석 · 어휘는 영어 작업의
 *     `headSolutions[머리 열쇠]` 에 한 벌(지면에서 묶음 첫 문항 앞에 한 번).
 *  ⑶ 지문 — 해설을 만든 읽은 글의 지문(`basis`)을 같이 둔다. 읽은 칸을 고치거나 다시 읽어 글이 바뀌면 «다시 생성 필요».
 *     해설은 지우지 않는다(다시 만들기 전까지 옛 해설이 보인다 — 읽기의 «다시 읽기 필요»와 같다).
 *  ⑷ 요청 — `POST /api/english/extract/solution`. 글만이면 수 KB 다. 그림이 붙으면 수학 크롭 그림과 같은 예산에 맞추고,
 *     그래도 413 이면 절반 예산으로 한 번 더(읽기와 같다).
 * 수학 쪽 뿌리는 이 파일을 부르지 않는다(영어 울타리).
 */
import {
  englishExtractSolutionRequestSchema,
  englishExtractSolutionResponseSchema,
  type EnglishExtractDistractor,
  type EnglishExtractGroupFields,
  type EnglishExtractHeadSolution,
  type EnglishExtractQuestionFields,
  type EnglishExtractSolution,
  type EnglishExtractSolutionRequest,
  type EnglishExtractSolutionResponse,
  type EnglishExtractVocabulary,
} from "@/contracts/englishExtract.contract";
import { englishChoiceMark } from "@/lib/english/extract/solutionParse";
import { AI_IMAGE_BUDGET, fitAiImageDataUrl } from "./aiImageBudget";
import { readAiJson } from "./aiResponse";
import type {
  StudioEnglishHeadRead,
  StudioEnglishHeadSolution,
  StudioEnglishWork,
} from "./studioEnglishExtract";
import {
  studioEnglishCropReadState,
  studioEnglishReadBundle,
} from "./studioEnglishRead";
import type { StudioCrop, StudioEnglishSolution } from "./studioHelpers";

export const ENGLISH_EXTRACT_SOLUTION_ENDPOINT =
  "/api/english/extract/solution";

type Heads = Readonly<Record<string, StudioEnglishHeadRead>> | undefined;

/** 해설의 재료 — 지금 조각을 다 읽은 문항 칸과 붙은 머리 칸(차례대로). 다 읽지 않았으면 null. */
export interface StudioEnglishSolutionInput {
  question: EnglishExtractQuestionFields;
  heads: { key: string; fields: EnglishExtractGroupFields }[];
}

export function studioEnglishSolutionInput(
  crop: StudioCrop,
  heads: Heads,
): StudioEnglishSolutionInput | null {
  const english = crop.english;
  if (!english?.read || studioEnglishCropReadState(english, heads) !== "read")
    return null;
  return {
    question: english.read.fields,
    heads: studioEnglishReadBundle(english).heads.map((head) => ({
      key: head.key,
      fields: heads![head.key]!.fields,
    })),
  };
}

/** 보이는 글만 — 모델 경고 · 배점은 해설의 재료가 아니다 */
const questionText = (fields: EnglishExtractQuestionFields) => ({
  prompt: fields.prompt,
  given: fields.given,
  passage: fields.passage,
  notes: fields.notes,
  options: fields.options,
  optionHeader: fields.optionHeader,
  figure: fields.figure,
  // 〈보기〉·〈조건〉 · 답 줄(2026-12-08) — 비었으면 칸을 안 쓴다(JSON 에서 빠진다): 이 칸이 없던 때 만든 해설의 지문이 그대로 맞는다
  boxes: fields.boxes?.length ? fields.boxes : undefined,
  answerLines: fields.answerLines?.length ? fields.answerLines : undefined,
});
const headText = (fields: EnglishExtractGroupFields) => ({
  instruction: fields.instruction,
  passage: fields.passage,
  notes: fields.notes,
});

/** 해설을 만든 읽은 글의 지문 — 문항 + 붙은 머리 */
export const studioEnglishSolutionBasis = (input: StudioEnglishSolutionInput) =>
  JSON.stringify([
    questionText(input.question),
    input.heads.map((head) => headText(head.fields)),
  ]);

/** 머리 해석을 만든 머리 글의 지문 */
export const studioEnglishHeadSolutionBasis = (
  fields: EnglishExtractGroupFields,
) => JSON.stringify(headText(fields));

export type StudioEnglishSolutionState = "none" | "stale" | "done";

/** 문항 해설의 상태 — 없음 · 읽은 글이 바뀜(다시 생성 필요) · 지금 글로 만듦 */
export function studioEnglishSolutionState(
  crop: StudioCrop,
  heads: Heads,
): StudioEnglishSolutionState {
  if (!crop.englishSolution) return "none";
  const input = studioEnglishSolutionInput(crop, heads);
  return input &&
    studioEnglishSolutionBasis(input) === crop.englishSolution.basis
    ? "done"
    : "stale";
}

/** 머리 해석의 상태 */
export function studioEnglishHeadSolutionState(
  solution: StudioEnglishHeadSolution | undefined,
  fields: EnglishExtractGroupFields | undefined,
): StudioEnglishSolutionState {
  if (!solution) return "none";
  return fields && studioEnglishHeadSolutionBasis(fields) === solution.basis
    ? "done"
    : "stale";
}

/**
 * «전체 해설 생성» · «해설 없는 N개 생성»이 만들 문항(목록 차례) — 수학과 같다: 해설이 없고 · 검수 완료가 아니고 ·
 * 내용이 있는(지금 조각을 다 읽은) 문항. 해설이 «다시 생성 필요»인 문항은 카드의 «해설 다시 생성»으로 만든다.
 */
export function studioEnglishSolutionTargets(
  crops: readonly StudioCrop[],
  heads: Heads,
): StudioCrop[] {
  return crops.filter(
    (crop) =>
      Boolean(crop.english) &&
      !crop.reviewed &&
      !crop.englishSolution &&
      studioEnglishSolutionInput(crop, heads) !== null,
  );
}

/** 해설이 있는가(«해설 없는 N개» · 자동 반영) — 수학의 `crop.solution.trim()` 자리 */
export const studioEnglishSolved = (crop: StudioCrop) =>
  Boolean(crop.englishSolution);

/** 도표 문항인가 — 그림을 같이 보낸다(읽은 글에는 도표의 수치가 없다) */
export const studioEnglishSolutionNeedsImage = (
  crop: StudioCrop,
  input: StudioEnglishSolutionInput,
) => Boolean(input.question.figure?.trim()) || Boolean(crop.figures?.length);

/** 문항 해설 요청 — 학년 · 원본 이름은 계약의 길이로 */
export function studioEnglishQuestionSolutionRequest(
  crop: StudioCrop,
  input: StudioEnglishSolutionInput,
  imageDataUrl?: string,
): EnglishExtractSolutionRequest {
  return {
    kind: "question",
    label: (crop.english?.label ?? "").trim().slice(0, 20),
    grade: (crop.grade ?? "").slice(0, 10),
    sourceName: crop.sourceLabel ? crop.sourceLabel.slice(0, 255) : null,
    question: input.question,
    heads: input.heads.map((head) => head.fields),
    ...(imageDataUrl ? { imageDataUrl } : {}),
  };
}

/** 머리 해석 요청 — 이 머리를 쓰는 문항의 읽은 칸을 같이(정답 차례 · «(→ 바른 말)» 로 옮기려면 풀어 봐야 한다) */
export function studioEnglishHeadSolutionRequest(
  crops: readonly StudioCrop[],
  key: string,
  label: string,
  fields: EnglishExtractGroupFields,
): EnglishExtractSolutionRequest {
  const users = crops.filter(
    (crop) => crop.english?.groupKeys.includes(key) && crop.english.read,
  );
  return {
    kind: "group",
    label: label.slice(0, 40),
    grade: (users[0]?.grade ?? "").slice(0, 10),
    sourceName: users[0]?.sourceLabel
      ? users[0].sourceLabel.slice(0, 255)
      : null,
    head: fields,
    questions: users.slice(0, 10).map((crop) => ({
      label: crop.english!.label.trim().slice(0, 20),
      fields: crop.english!.read!.fields,
    })),
  };
}

/**
 * 받은 해설을 넣는 고침 — 넣을 때의 문항에 정답 · 해설만. 버리는(null) 것은 둘: 해설을 만드는 사이 읽은 글이 바뀌었다
 * («다시 생성 필요»로 남는다) · 해설 칸을 손으로 고쳤다(덮지 않는다 — 읽기 `studioEnglishReadPatch` 와 같은 규칙).
 */
export const studioEnglishSolutionPatch =
  (
    start: StudioCrop,
    basis: string,
    solution: EnglishExtractSolution,
    heads: () => Heads,
  ) =>
  (current: StudioCrop): Partial<StudioCrop> | null => {
    const input = studioEnglishSolutionInput(current, heads());
    if (
      !input ||
      studioEnglishSolutionBasis(input) !== basis ||
      current.englishSolution !== start.englishSolution ||
      current.answer !== start.answer
    )
      return null;
    const { answer, ...rest } = solution;
    return { answer, englishSolution: { ...rest, basis } };
  };

/** 머리 해석을 넣는다 */
export function studioEnglishSaveHeadSolution(
  work: StudioEnglishWork,
  key: string,
  solution: EnglishExtractHeadSolution,
  basis: string,
): StudioEnglishWork {
  return {
    ...work,
    headSolutions: { ...work.headSolutions, [key]: { ...solution, basis } },
  };
}

// ─── 고치기 칸 ────────────────────────────────────────────────────────────────
/** 오답 풀이 · 어휘는 줄마다 하나(«② 까닭» · «foothold 발판, 기반» — 시험지 각주와 같은 꼴) */
export interface StudioEnglishSolutionDraft {
  answer: string;
  translation: string;
  explanation: string;
  distractors: string;
  vocabulary: string;
}
export interface StudioEnglishHeadSolutionDraft {
  translation: string;
  vocabulary: string;
}

const linesOf = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

export const studioEnglishVocabularyLines = (
  vocabulary: readonly EnglishExtractVocabulary[],
) => vocabulary.map((item) => `${item.term} ${item.meaning}`.trim()).join("\n");

/** «take part in 참가하다» — 첫 한글 앞이 낱말, 그 뒤가 뜻. 한글이 없으면 줄 전체가 낱말이다. */
export function studioEnglishVocabularyFromLines(
  text: string,
): EnglishExtractVocabulary[] {
  return linesOf(text)
    .map((line) => {
      const at = line.search(/[가-힣]/);
      return at > 0
        ? {
            term: line.slice(0, at).trim().slice(0, 120),
            meaning: line.slice(at).trim().slice(0, 200),
          }
        : { term: line.slice(0, 120), meaning: "" };
    })
    .filter((item) => item.term)
    .slice(0, 40);
}

export const studioEnglishDistractorLines = (
  distractors: readonly EnglishExtractDistractor[],
) => distractors.map((item) => `${item.mark} ${item.reason}`.trim()).join("\n");

/** «② 까닭» · «2 까닭» — 줄머리의 번호를 원문자로. 번호가 없는 줄은 번호 없이 둔다. */
export function studioEnglishDistractorsFromLines(
  text: string,
): EnglishExtractDistractor[] {
  return linesOf(text)
    .map((line) => {
      const match = /^([(（]?(?:[①-⑩]|10|[1-9])[)）]?)(?:\s*번)?\s+(.*)$/.exec(
        line,
      );
      return match
        ? {
            mark: englishChoiceMark(match[1]!),
            reason: match[2]!.trim().slice(0, 500),
          }
        : { mark: "", reason: line.slice(0, 500) };
    })
    .slice(0, 10);
}

export const studioEnglishSolutionDraft = (
  answer: string,
  solution: StudioEnglishSolution | undefined,
): StudioEnglishSolutionDraft => ({
  answer,
  translation: solution?.translation ?? "",
  explanation: solution?.explanation ?? "",
  distractors: studioEnglishDistractorLines(solution?.distractors ?? []),
  vocabulary: studioEnglishVocabularyLines(solution?.vocabulary ?? []),
});

/**
 * 고친 칸 → 정답 · 해설. 손으로 고친 해설은 지금 읽은 글을 본 것으로 적는다(`basis` — 원장님이 읽은 글과 해설을 같이 봤다).
 * 근거 · 유형 · 경고는 만든 그대로 둔다.
 */
export function studioEnglishSolutionFromDraft(
  draft: StudioEnglishSolutionDraft,
  previous: StudioEnglishSolution | undefined,
  basis: string,
): Pick<StudioCrop, "answer" | "englishSolution"> {
  return {
    answer: draft.answer.trim(),
    englishSolution: {
      kind: previous?.kind ?? "",
      evidence: previous?.evidence ?? [],
      warnings: previous?.warnings ?? [],
      translation: draft.translation.trim(),
      explanation: draft.explanation.trim(),
      distractors: studioEnglishDistractorsFromLines(draft.distractors),
      vocabulary: studioEnglishVocabularyFromLines(draft.vocabulary),
      basis,
    },
  };
}

export const studioEnglishHeadSolutionDraft = (
  solution: EnglishExtractHeadSolution | undefined,
): StudioEnglishHeadSolutionDraft => ({
  translation: solution?.translation ?? "",
  vocabulary: studioEnglishVocabularyLines(solution?.vocabulary ?? []),
});

export const studioEnglishHeadSolutionFromDraft = (
  draft: StudioEnglishHeadSolutionDraft,
  previous: EnglishExtractHeadSolution | undefined,
): EnglishExtractHeadSolution => ({
  translation: draft.translation.trim(),
  vocabulary: studioEnglishVocabularyFromLines(draft.vocabulary),
  warnings: previous?.warnings ?? [],
});

// ─── 해설 요청 ────────────────────────────────────────────────────────────────
/**
 * 머리 해석 또는 문항 해설 하나 — 계약 꼴로 보내고 계약대로 읽는다. 실패는 서버 문구 그대로(`readAiJson`),
 * 계약과 다른 답 · 다른 kind 는 실패.
 */
export async function requestStudioEnglishSolution(
  request: EnglishExtractSolutionRequest,
  signal: AbortSignal,
): Promise<EnglishExtractSolutionResponse> {
  const original =
    request.kind === "question" ? request.imageDataUrl : undefined;
  let image = original
    ? await fitAiImageDataUrl(original, AI_IMAGE_BUDGET, signal)
    : undefined;
  const send = () =>
    fetch(ENGLISH_EXTRACT_SOLUTION_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        englishExtractSolutionRequestSchema.parse(
          image && request.kind === "question"
            ? { ...request, imageDataUrl: image.dataUrl }
            : request,
        ),
      ),
      signal,
    });
  let response = await send();
  if (response.status === 413 && original && image) {
    image = await fitAiImageDataUrl(
      original,
      Math.floor(image.dataUrl.length / 2),
      signal,
    );
    response = await send();
  }
  const body = englishExtractSolutionResponseSchema.safeParse(
    await readAiJson(response),
  );
  if (!body.success || body.data.kind !== request.kind)
    throw new Error("해설 결과를 확인하지 못했습니다. 다시 시도해 주세요.");
  return body.data;
}
