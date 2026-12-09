/**
 * 오늘 영어 «문제 추출» ④ 양식 구성 · 출력(2026-12-08 원장님 «수학과 동일한 프로그래스») — 영어판 작업실이 담는 문항.
 *
 * 수학은 크롭을 `studioProblem` 으로 시험지 문항으로 바꾼다. 영어는 그 위에 영어 칸(`englishExtract`)을 더한다.
 *  - 글 모드: ③ 에서 읽은 칸(문항 · 같이 쓰는 머리)을 싣는다. 영어 글은 `content` 에 넣지 않는다 — 수학 파서
 *    (`NativeProblem` · `parseProblemContent` · KaTeX)는 `$15` 를 수식으로 읽는다. 지면은 영어 렌더러가 그린다.
 *  - 그림 모드: 본문 조각만의 한 장(`croppedImage`). 같이 쓰는 머리는 크롭에 없다(원장님 2026-12-08 «문항 크롭에서 빼고
 *    한 번만») — 두 모드 다 머리를 싣고 ④ 가 묶음 위에 한 번 그린다. 머리는 읽었으면 글, 아니면 원본 머리 조각 그림.
 *  - 기본은 읽은 칸이 있으면 글, 도표 · 그림이 있는 문항(`figure != null`)은 그림 — 도표만 따로 잘라 둔 것이 없을 때.
 *    도표를 «내부 도형»으로 잘라 뒀으면(2026-12-08 수학 도형 경로) 글이 기본이고 지면에 그 도형을 싣는다(SVG 가 있으면
 *    SVG, 없으면 잘라 둔 원본 — 수학 규칙). 원장님이 고른 것(`modeManual`)이 이긴다.
 *  - 지금 조각을 다 읽지 않았으면(③ 의 «unread» · «다시 읽기 필요») 글을 고를 수 없고 그림으로 나간다 — 수학이 문자 인식
 *    전인 크롭을 원본 이미지로 내는 것과 같다(`studioProblem` — 글 모드여도 인식한 글이 없으면 그림). 옛 칸은 지금 조각과
 *    다른 글일 수 있어 싣지 않는다.
 * 담은 목록 · «담음» · «반영 전»은 수학 장부(`studioCart.ts`)에 영어 칸 비교를 더한다 — 머리를 고쳐도 문항 판 번호는 그대로라
 * (`studioEnglishHeadEdited`) 판 번호만 보면 옛 머리가 지면에 남는다.
 */
import type { EnglishExtractQuestionFields } from "@/contracts/englishExtract.contract";
import {
  studioCartState,
  type StudioCartRemoval,
  type StudioCartState,
} from "./studioCart";
import type {
  StudioEnglishHeadRead,
  StudioEnglishHeadSolution,
  StudioEnglishRegion,
} from "./studioEnglishExtract";
import { studioEnglishPartsSignature } from "./studioEnglishExtract";
import {
  studioEnglishCropReadState,
  studioEnglishPartImages,
  studioEnglishReadBundle,
  studioEnglishReadState,
} from "./studioEnglishRead";
import { studioProblem, type StudioCrop } from "./studioHelpers";
import type {
  StudioEnglishExtract,
  StudioEnglishExtractHead,
  StudioProblem,
} from "./types";

/**
 * ③ 에서 읽은 칸 — 문항 칸은 지금 조각을 다 읽은 문항만 있다(아니면 null). 머리는 늘 있다 — 지금 조각을 읽은 머리만
 * 글 칸(`fields`)이 있고, 쪽 영역(`pages`)을 받았으면 원본 머리 조각 그림(`images`)도 있다.
 */
export interface StudioEnglishRead {
  question: EnglishExtractQuestionFields | null;
  heads: StudioEnglishExtractHead[];
}

type Heads = Readonly<Record<string, StudioEnglishHeadRead>> | undefined;
type Pages = Readonly<Record<string, readonly StudioEnglishRegion[]>>;
type HeadSolutions =
  Readonly<Record<string, StudioEnglishHeadSolution>> | undefined;

/**
 * ③ 의 읽은 칸 — 문항 칸은 크롭의 `english.read`(읽기 상태 `studioEnglishCropReadState` 가 «read» 일 때만), 머리 칸은
 * 영어 작업의 `heads[머리 열쇠]`(그 머리의 지금 조각을 읽었을 때만). 머리 그림은 쪽 영역(`pages`)에서 꺼낸다.
 * 머리의 해석 · 어휘(③ 해설 — 영어 작업의 `headSolutions`)는 넘기면 머리마다 싣는다(만든 지문 `basis` 는 빼고).
 */
export function englishExtractReadOf(
  crop: StudioCrop,
  heads: Heads,
  pages?: Pages,
  headSolutions?: HeadSolutions,
): StudioEnglishRead {
  const english = crop.english;
  if (!english) return { question: null, heads: [] };
  const read =
    english.read && studioEnglishCropReadState(english, heads) === "read";
  return {
    question: read ? english.read!.fields : null,
    // 조각이 없는 머리 열쇠는 읽기 묶음에 없다(`studioEnglishReadBundle`) — 지면에도 그리지 않는다
    heads: studioEnglishReadBundle(english).heads.map((head) => {
      const entry = heads?.[head.key];
      return {
        key: head.key,
        fields:
          entry && studioEnglishReadState(entry, head.parts) === "read"
            ? entry.fields
            : null,
        source: studioEnglishPartsSignature(head.parts),
        ...headSolutionOf(headSolutions?.[head.key]),
        ...(pages
          ? {
              images: studioEnglishPartImages(head.parts, pages, "").filter(
                Boolean,
              ),
            }
          : {}),
      };
    }),
  };
}

/** 만든 지문(`basis`)은 지면 칸에 싣지 않는다 */
function withoutBasis<T extends { basis: string }>(value: T): Omit<T, "basis"> {
  const copy: Partial<T> = { ...value };
  delete copy.basis;
  return copy as Omit<T, "basis">;
}

/** 머리 해석 — 있으면 싣는다 */
const headSolutionOf = (solution: StudioEnglishHeadSolution | undefined) =>
  solution ? { solution: withoutBasis(solution) } : {};

/** 이 문항이 나갈 방식과, 글을 고를 수 있는지(문항 칸 · 머리 칸이 다 있을 때만). */
export function studioEnglishOutputMode(
  crop: StudioCrop,
  read: StudioEnglishRead,
): { mode: "text" | "image"; canText: boolean } {
  const canText =
    read.question !== null && read.heads.every((head) => head.fields !== null);
  if (!canText || !read.question) return { mode: "image", canText: false };
  if (crop.modeManual) return { mode: crop.mode, canText };
  return {
    mode: read.question.figure && !crop.figures?.length ? "image" : "text",
    canText,
  };
}

/**
 * 시험지 문항에 실을 영어 칸 — 그림 모드면 문항 칸이 없다. 머리는 두 모드 다 싣는다(크롭 그림에 머리가 없다):
 * 읽은 머리는 글, 아니면 원본 머리 조각 그림.
 */
export function studioEnglishExtractFields(
  crop: StudioCrop,
  read: StudioEnglishRead,
): StudioEnglishExtract {
  const text =
    studioEnglishOutputMode(crop, read).mode === "text" && read.question;
  // 수학 `studioProblem` 과 같다 — 그린 도형은 SVG 그림(`image` 가 SVG 로 바뀐다), 못 그린 도형은 잘라 둔 원본
  const figures = text
    ? (crop.figures ?? []).map((figure) => figure.image)
    : [];
  // ③ 해설 — 정답은 크롭의 정답 칸 그대로, 만든 지문(`basis`)은 싣지 않는다. 그림 모드 문항도 싣는다(정답지는 글이다)
  const solution = crop.englishSolution
    ? { ...withoutBasis(crop.englishSolution), answer: crop.answer }
    : undefined;
  return {
    ...(figures.length ? { figures } : {}),
    mode: text ? "text" : "image",
    label: crop.english?.label ?? "",
    question: text ? read.question : null,
    heads: read.heads.map((head): StudioEnglishExtractHead => ({
      ...(head.fields
        ? { key: head.key, fields: head.fields }
        : {
            key: head.key,
            fields: null,
            images: head.images ?? [],
            source: head.source,
          }),
      ...(head.solution ? { solution: head.solution } : {}),
    })),
    ...(solution ? { solution } : {}),
  };
}

/** 영어판 작업실의 크롭 → 시험지 문항. 영어 글은 영어 칸에만 있다. */
export function studioEnglishExtractProblem(
  crop: StudioCrop,
  read: StudioEnglishRead,
): StudioProblem {
  const englishExtract = studioEnglishExtractFields(crop, read);
  return {
    ...studioProblem(crop),
    // 수학 파서가 영어 글을 읽지 않게 — 글 모드여도 content 는 비운다
    content: "",
    figureUrls: [],
    figureDims: [],
    figureSourceMm: [],
    croppedImage: englishExtract.mode === "text" ? undefined : crop.image,
    englishExtract,
  };
}

/** 큰 글자(그림 data URL)의 짧은 지문 — 길이와 FNV-1a 32비트. 견주기에만 쓴다. */
function textPrint(value: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${value.length}:${(hash >>> 0).toString(36)}`;
}

/**
 * 담은 판과 견주는 열쇠 — 그림 머리는 그림 글자(큰 data URL) 대신 조각 지문으로. 도형은 그림 글자의 지문으로 —
 * 다시 그리거나 고치거나 지우면 «반영 전»이다(2026-12-08). 해설 · 머리 해석도 견준다 — 머리 해석은 문항 판 번호를 안 올려
 * (영어 작업에 있다) 판 번호만 보면 옛 해석이 지면에 남는다. 문항 해설은 해설 작업이 끝나면 저절로 반영된다(수학과 같다).
 */
const extractKey = (value: StudioEnglishExtract | undefined) =>
  value
    ? JSON.stringify([
        value.mode,
        value.label,
        value.question,
        value.heads.map((head) => [
          head.key,
          head.fields ?? head.source ?? null,
          head.solution ?? null,
        ]),
        (value.figures ?? []).map(textPrint),
        value.solution ?? null,
      ])
    : "";

/**
 * 담은 목록에서 이 문항의 자리 — 수학 장부(`studioCartState`)에, 담은 판의 영어 칸이 지금 내보낼 칸과 다르면 «반영 전».
 * (머리를 고쳤거나 · 다시 읽어야 하게 됐거나 · 출력 방식을 바꿨다)
 */
export function studioEnglishCartState(
  crop: StudioCrop,
  read: StudioEnglishRead,
  picked: readonly StudioProblem[],
  removed: readonly StudioCartRemoval[],
): StudioCartState {
  const state = studioCartState(crop, [...picked], [...removed]);
  if (state !== "picked") return state;
  const entry = picked.find((problem) => problem.id === crop.id);
  return extractKey(entry?.englishExtract) ===
    extractKey(studioEnglishExtractFields(crop, read))
    ? "picked"
    : "stale";
}
