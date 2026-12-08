/**
 * 오늘 영어 «문제 추출»(2026-12-07 원장님 «시안이 왜 필요해. 수학하고 같은 디자인하면되잖아») — 수학 작업실
 * (`StudioView`)의 영어판이 쓰는 순수 함수와 쪽 인식 요청. 화면은 수학 그대로이고 다른 것은 셋이다.
 *  ⑴ 쪽 인식 — `POST /api/english/extract/page`(계약 `englishExtract.contract.ts`). 쪽마다 영역(문항 · 같이 쓰는 머리)을 받는다.
 *  ⑵ 묶기 — 살아 있는 쪽 차례대로, 인식이 끝난 쪽을 `assembleEnglishExam` 에 넣어 문항 하나 = 크롭 하나를 만든다.
 *  ⑶ 크롭 그림 — 그 문항의 본문 조각만 위에서 아래로 이어 붙인 한 장(조각 사이 흰 띠 24px · 폭은 가장 넓은 조각).
 *     같이 쓰는 머리([n~m] 발문 · 공통 지문)는 넣지 않는다 — 쪽 위 상자로 따로 두고 ③ 에서 한 번 읽고 ④ 에서 묶음 위에
 *     한 번 찍는다(원장님 2026-12-08 «[11~12] 같은 것 크롭하지 않게» → «문항 크롭에서 빼고 한 번만»). 수학 크롭처럼
 *     크롭 하나 = 문항 하나다. 이어 붙이는 함수는 시험대 `read.mts` 의 `stitch` 를 본떴다.
 * 수학 쪽 뿌리(`studio-ai` · `mathgen` …)는 이 파일을 부르지 않는다(영어 울타리). 영어 → 작업실 공용 부품은 된다.
 */
import {
  englishExtractPageRequestSchema,
  englishExtractPageResponseSchema,
  type EnglishExtractBox,
  type EnglishExtractExam,
  type EnglishExtractGroupFields,
  type EnglishExtractHeadSolution,
  type EnglishExtractPageRequest,
  type EnglishExtractPageResponse,
  type EnglishExtractPart,
  type EnglishExtractRegion,
} from "@/contracts/englishExtract.contract";
import {
  assembleEnglishExam,
  parseEnglishExtractLabel,
} from "@/lib/english/extract/assemble";
import { AI_IMAGE_BUDGET, fitAiImageDataUrl } from "./aiImageBudget";
import {
  studioEnglishCropFigures,
  type StudioEnglishRegionFigure,
} from "./studioEnglishFigures";
import { readAiJson } from "./aiResponse";
import {
  STUDIO_ENGLISH_LABEL_FORMAT_REASON,
  STUDIO_ENGLISH_LABEL_SIDE_REASON,
  STUDIO_ENGLISH_LABEL_TAKEN_REASON,
} from "./studioButtonReasons";
import { studioImageCanvas } from "./studioAiHelpers";
import type {
  StudioCrop,
  StudioEnglishCrop,
  StudioEnglishPart,
  StudioEnglishRead,
  StudioFigure,
  StudioRect,
} from "./studioHelpers";
import { studioPageKey } from "./studioPageOrder";
import type { SchoolLevel } from "./types";

export const ENGLISH_EXTRACT_PAGE_ENDPOINT = "/api/english/extract/page";
/** 조각 사이 흰 띠(px) — 시험대 · ③ 읽기와 같다. */
export const STUDIO_ENGLISH_STITCH_GAP = 24;

/**
 * 인식한 영역 하나 — 계약의 영역에 화면이 붙인 열쇠 · 잘라 둔 그림 · «고침» 표시를 더했다(세션에 그대로 남는다).
 * 계약의 도형 상자(`figures`)는 받을 때 잘라 둔 씨앗(`figureSeeds`)으로 바꿔 둔다 — 상자 칸은 남기지 않는다.
 */
export interface StudioEnglishRegion extends EnglishExtractRegion {
  /**
   * 화면이 처음 받을 때 붙인 열쇠 — 영역 열쇠 · 문항 열쇠 · 크롭 id 가 이것에서 나온다. 쪽 안 자리 번호로 만들면
   * 다시 인식 · 병합으로 자리가 밀릴 때 문항마다의 상태(유형 · 고른 문항)가 다른 문항으로 옮겨 간다(리드 검토 B).
   * 다시 인식하면 같은 자리의 옛 영역 열쇠를 잇는다(`studioEnglishMergePage`).
   */
  id: string;
  /** 그 영역만 잘라 둔 그림(PNG) — 쪽을 다시 그리지 않고 문항 그림을 다시 이어 붙이는 재료. */
  image: string;
  /** 원장님이 상자를 끌어 고쳤다 — 쪽을 다시 인식해도 지킨다(수학 «고친 크롭은 지킨다»). */
  edited?: boolean;
  /**
   * 원장님이 ③ 에서 문제 번호(`label`)를 고쳤다(2026-12-08 — `studioEnglishRenameWork`). 쪽을 다시 인식하면 같은 자리의 새 영역이
   * 이 이름을 잇는다(상자 · 그림은 새 인식을 따른다).
   */
  labelEdited?: boolean;
  /**
   * 쪽 인식이 이 문항 영역 안에서 찾은 도표 · 그림(2026-12-08) — 받을 때 쪽에서 잘라 id 를 붙여 둔다. 묶기가 그 문항의
   * «내부 도형»으로 옮긴다(`studioEnglishFigures.ts`). 다시 인식하면 새 씨앗(새 id)이 온다.
   */
  figureSeeds?: StudioEnglishRegionFigure[];
}

/** 영어판의 묶기 재료 — 세션(`StudioSessionData.english`)에 담긴다. */
export interface StudioEnglishWork {
  /** 쪽 열쇠(`studioPageKey`)마다 인식한 영역. 인식이 끝난 쪽만 있다. */
  pages: Record<string, StudioEnglishRegion[]>;
  /** 지운 문항 · 머리의 열쇠(묶기의 key). 다시 묶어도 되살리지 않는다 — 그 쪽을 다시 인식하면 걷는다. */
  removed: string[];
  /**
   * ③ 에서 읽은 같이 쓰는 머리의 칸 — 머리 열쇠(묶기의 `group.key`)마다 한 벌, 그 머리를 쓰는 문항이 같이 본다.
   * 읽은 머리 조각 묶음의 지문을 같이 둔다 — ② 에서 머리 조각을 고치면 «다시 읽기 필요»(`studioEnglishRead.ts`).
   * 이 칸을 넣기 전에 저장한 작업에는 없다.
   */
  heads?: Record<string, StudioEnglishHeadRead>;
  /**
   * ③ 해설(2026-12-08) — 같이 쓰는 머리(공통 지문)의 해석 · 어휘. 머리 열쇠마다 한 벌, 지면에서는 묶음 첫 문항 앞에 한 번
   * 싣는다(장문 [n~m] 의 해석을 문항마다 되풀이하지 않는다). 만든 머리 글의 지문(`basis`)을 같이 둔다 — 머리 글을 고치면
   * «다시 생성 필요». 이 칸을 넣기 전에 저장한 작업에는 없다.
   */
  headSolutions?: Record<string, StudioEnglishHeadSolution>;
}
/** 같이 쓰는 머리 하나의 읽은 칸 */
export type StudioEnglishHeadRead =
  StudioEnglishRead<EnglishExtractGroupFields>;
/** 같이 쓰는 머리 하나의 해석 · 어휘 + 만든 머리 글의 지문(`studioEnglishHeadSolutionBasis`) */
export type StudioEnglishHeadSolution = EnglishExtractHeadSolution & {
  basis: string;
};
export const EMPTY_STUDIO_ENGLISH_WORK: StudioEnglishWork = {
  pages: {},
  removed: [],
};
/** 막 받은 영역 — 열쇠는 병합이 붙인다. */
export type StudioEnglishFreshRegion = Omit<StudioEnglishRegion, "id"> & {
  id?: string;
};

/**
 * 열쇠가 없는 영역(열쇠 칸을 넣기 전에 저장한 작업)에 자리 번호를 열쇠로 붙인다 — 그때의 열쇠
 * «쪽 열쇠 #자리»와 글자까지 같아, 지운 문항 표시 · 크롭 id 가 그대로 맞는다.
 */
export function studioEnglishWithIds(
  work: StudioEnglishWork,
): StudioEnglishWork {
  const missing = Object.values(work.pages).some((regions) =>
    regions.some((region) => !region.id),
  );
  if (!missing) return work;
  return {
    ...work,
    pages: Object.fromEntries(
      Object.entries(work.pages).map(([pageKey, regions]) => [
        pageKey,
        regions.map((region, index) => ({
          ...region,
          id: region.id || String(index),
        })),
      ]),
    ),
  };
}

export interface StudioEnglishQuestion {
  /** 크롭 id — 묶기의 열쇠에서 만든다(다시 묶어도 같은 문항은 같은 크롭). */
  id: string;
  key: string;
  label: string;
  groupKeys: string[];
  /** 이어 붙이는 차례의 조각과 그 조각의 잘라 둔 그림 · 그 영역의 도형 씨앗(본문 조각만). */
  parts: (StudioEnglishPart & {
    image: string;
    seeds?: StudioEnglishRegionFigure[];
  })[];
}

/** 영역 열쇠 «쪽 열쇠 #영역 열쇠» */
export const studioEnglishRegionKey = (pageKey: string, id: string) =>
  `${pageKey}#${id}`;

function regionAddress(key: string) {
  const split = key.lastIndexOf("#");
  return split < 0
    ? null
    : { pageKey: key.slice(0, split), id: key.slice(split + 1) };
}

/** 영역 열쇠로 그 영역을 찾는다 — 머리 이름표(from · to)를 읽을 때. */
export function studioEnglishRegionAt(
  pages: Readonly<Record<string, readonly StudioEnglishRegion[]>>,
  key: string,
): StudioEnglishRegion | undefined {
  const address = regionAddress(key);
  return address
    ? pages[address.pageKey]?.find((region) => region.id === address.id)
    : undefined;
}

/** 묶기의 열쇠(«쪽 열쇠 #영역 열쇠») → 화면 속성에 써도 되는 크롭 id */
export const studioEnglishCropId = (key: string) =>
  `english-${key.replace(/[^\w가-힣]+/g, "-")}`;

/** 계약의 상자(쪽 0~1000) ↔ 작업실의 영역(쪽 0~1) */
export function studioEnglishRect(box: EnglishExtractBox): StudioRect {
  const x = Math.min(1, Math.max(0, box.left / 1000));
  const y = Math.min(1, Math.max(0, box.top / 1000));
  return {
    x,
    y,
    width: Math.min(1 - x, box.width / 1000),
    height: Math.min(1 - y, box.height / 1000),
  };
}
export function studioEnglishBox(rect: StudioRect): EnglishExtractBox {
  return {
    left: rect.x * 1000,
    top: rect.y * 1000,
    width: rect.width * 1000,
    height: rect.height * 1000,
  };
}
const sameBox = (a: EnglishExtractBox, b: EnglishExtractBox) =>
  a.left === b.left &&
  a.top === b.top &&
  a.width === b.width &&
  a.height === b.height;

/**
 * 살아 있는 쪽 차례대로 묶는다 — 인식이 끝난 쪽이 이어지는 동안을 한 묶음으로. 아직 안 끝난(또는 실패한) 쪽을
 * 건너 «이어지는» 영역을 앞 쪽 문항에 붙이면 엉뚱한 번호가 선다. 그 자리는 묶음을 끊어 이름 없는 문항으로 두고,
 * 빈 쪽이 차면 다시 묶어 바로잡는다(쪽이 하나 끝날 때마다 다시 묶는다 — 수학처럼 진행을 따라가며 본다).
 */
export function studioEnglishExam(
  livePages: readonly { sourceId: string; page: number }[],
  pages: Readonly<Record<string, readonly StudioEnglishRegion[]>>,
): EnglishExtractExam {
  const runs: {
    pageKey: string;
    regions: readonly StudioEnglishRegion[];
  }[][] = [[]];
  for (const page of livePages) {
    const pageKey = studioPageKey(page);
    const regions = pages[pageKey];
    if (!regions) {
      if (runs.at(-1)!.length) runs.push([]);
      continue;
    }
    runs.at(-1)!.push({ pageKey, regions });
  }
  const exams = runs
    .filter((run) => run.length)
    .map((run) => {
      // 묶기의 열쇠는 «쪽 열쇠 #자리» — 화면은 자리가 아니라 영역 열쇠로 부른다
      const stable = new Map<string, string>(
        run.flatMap(({ pageKey, regions }) =>
          regions.map((region, index): [string, string] => [
            `${pageKey}#${index}`,
            studioEnglishRegionKey(pageKey, region.id),
          ]),
        ),
      );
      const keyOf = (key: string) => stable.get(key) ?? key;
      const exam = assembleEnglishExam(run);
      return {
        groups: exam.groups.map((group) => ({
          ...group,
          key: keyOf(group.key),
        })),
        questions: exam.questions.map((question) => ({
          ...question,
          key: keyOf(question.key),
          groupKeys: question.groupKeys.map(keyOf),
        })),
      };
    });
  return {
    groups: exams.flatMap((exam) => exam.groups),
    questions: exams.flatMap((exam) => exam.questions),
  };
}

/** 묶은 문항마다 조각(영역 열쇠 · 원본 · 쪽 · 영역 · 그림)을 찾는다. 지운 문항은 빼고 지운 머리는 뗀다. */
export function studioEnglishQuestions(
  exam: EnglishExtractExam,
  pages: Readonly<Record<string, readonly StudioEnglishRegion[]>>,
  removed: readonly string[],
): StudioEnglishQuestion[] {
  const gone = new Set(removed);
  const groups = new Map(
    exam.groups
      .filter((group) => !gone.has(group.key))
      .map((group) => [group.key, group]),
  );
  const locate = (
    part: EnglishExtractPart,
    group?: string,
  ): StudioEnglishQuestion["parts"][number] => {
    const regions = pages[part.pageKey] ?? [];
    const index = regions.findIndex((region) => sameBox(region.box, part.box));
    const [sourceId, page] = JSON.parse(part.pageKey) as [string, number];
    return {
      key: studioEnglishRegionKey(
        part.pageKey,
        regions[index]?.id ?? String(index),
      ),
      sourceId,
      page,
      rect: studioEnglishRect(part.box),
      role: part.role,
      ...(group ? { group } : {}),
      image: regions[index]?.image ?? "",
      ...(part.role === "own" && regions[index]?.figureSeeds?.length
        ? { seeds: regions[index].figureSeeds }
        : {}),
    };
  };
  return exam.questions
    .filter((question) => !gone.has(question.key))
    .map((question) => {
      const groupKeys = question.groupKeys.filter((key) => groups.has(key));
      return {
        id: studioEnglishCropId(question.key),
        key: question.key,
        label: question.label,
        groupKeys,
        parts: [
          ...groupKeys.flatMap((key) =>
            groups.get(key)!.parts.map((part) => locate(part, key)),
          ),
          ...question.parts.map((part) => locate(part)),
        ],
      };
    });
}

/** 받은 씨앗 칸 — 없으면 칸을 두지 않는다(옛 저장본과 같은 꼴) */
function withSeeds(
  english: StudioEnglishCrop,
  taken: readonly string[],
): StudioEnglishCrop {
  const rest: StudioEnglishCrop = { ...english };
  delete rest.figureSeeds;
  return taken.length ? { ...rest, figureSeeds: [...taken] } : rest;
}

/** 도형 목록이 같은가 — 묶기는 지킨 도형을 같은 객체로 돌려준다(`studioEnglishCropFigures`). */
const sameFigures = (
  a: readonly StudioFigure[] | undefined,
  b: readonly StudioFigure[],
) => (a ?? []).length === b.length && b.every((figure, i) => figure === a![i]);

/** 조각 묶음의 지문 — 조각 열쇠와 상자. 이어 붙인 그림이 어느 묶음으로 만든 것인지 적는 데도 쓴다. */
export const studioEnglishPartsSignature = (
  parts: readonly StudioEnglishPart[],
) => JSON.stringify(parts.map((part) => [part.key, part.rect]));
const partsSignature = studioEnglishPartsSignature;
const sameEnglish = (a: StudioEnglishCrop | undefined, b: StudioEnglishCrop) =>
  Boolean(
    a &&
    a.key === b.key &&
    a.label === b.label &&
    a.groupKeys.join("\n") === b.groupKeys.join("\n") &&
    partsSignature(a.parts) === partsSignature(b.parts),
  );
/** 크롭 그림을 이루는 조각 — 본문 조각만(머리는 크롭에 넣지 않는다). */
export const studioEnglishImageParts = <T extends StudioEnglishPart>(
  parts: readonly T[],
): T[] => parts.filter((part) => part.role === "own");
/** 크롭 그림의 지문 — 본문 조각 묶음(`english.imageParts` 와 견준다). */
export const studioEnglishImageSignature = (english: StudioEnglishCrop) =>
  partsSignature(studioEnglishImageParts(english.parts));
/** 이어 붙여야 하는 문항 — 본문 조각이 둘 이상(단 · 쪽을 넘는 문항) */
export const studioEnglishNeedsStitch = (english: StudioEnglishCrop) =>
  studioEnglishImageParts(english.parts).length > 1;

/**
 * 묶은 문항을 크롭으로 — 문항 하나 = 크롭 하나. 같은 문항 · 같은 조각이면 그 크롭을 그대로 둔다(이어 붙인 그림 유지).
 * 크롭 그림은 본문 조각만이다(`studioEnglishImageParts`). 본문 조각이 하나면 그 조각 그림, 둘 이상이면 이어 붙인 한 장.
 * 그림이 지금 본문 조각 묶음으로 만든 것이 아닌 크롭(`english.imageParts` 가 다르다 — 조각이 바뀌었거나, 이어 붙이기가
 * 실패했거나 끝나기 전에 닫혀 저장됐거나, 머리까지 이어 붙이던 때 저장됐다)은 바로잡는다 — 조각 하나면 그 조각 그림으로
 * 바로, 둘 이상이면 `stitch` 로 돌려준다(그림은 화면이 이어 붙여 넣는다 · 그때까지는 첫 본문 조각 그림).
 * 머리 조각만 바뀐 문항은 그림이 그대로다 — 검수는 푼다(보이는 머리가 바뀌었다).
 * 손으로 그린 문항(영어 칸에 열쇠가 없다)은 그대로 남긴다. 아무것도 안 바뀌면 같은 배열을 돌려준다.
 */
export function studioEnglishCrops(
  previous: readonly StudioCrop[],
  questions: readonly StudioEnglishQuestion[],
  source: (sourceId: string) => {
    name: string;
    grade: string;
    level: SchoolLevel;
  },
): { crops: StudioCrop[]; stitch: StudioCrop[] } {
  const byId = new Map(previous.map((crop) => [crop.id, crop]));
  const stitch: StudioCrop[] = [];
  const derived = questions.map((question): StudioCrop => {
    const english: StudioEnglishCrop = {
      key: question.key,
      label: question.label,
      groupKeys: question.groupKeys,
      // 조각 그림은 쪽 영역에 한 번만 둔다 — 크롭에는 이어 붙인 한 장만
      parts: question.parts.map((part) => ({
        key: part.key,
        sourceId: part.sourceId,
        page: part.page,
        rect: part.rect,
        role: part.role,
        ...(part.group ? { group: part.group } : {}),
      })),
    };
    const signature = partsSignature(english.parts);
    const imageSignature = studioEnglishImageSignature(english);
    const stitchNeeded = studioEnglishNeedsStitch(english);
    const own = studioEnglishImageParts(question.parts)[0] ?? question.parts[0];
    // 그림이 지금 본문 조각으로 만든 것인가 — 조각 하나짜리는 처음 받은 그 조각 그림(지문 없음)도 맞다
    const imageCurrent = (crop: StudioCrop) =>
      crop.english?.imageParts === imageSignature ||
      (!stitchNeeded &&
        crop.english?.imageParts === undefined &&
        Boolean(crop.english) &&
        partsSignature(studioEnglishImageParts(crop.english!.parts)) ===
          imageSignature);
    const existing = byId.get(question.id);
    // 도형 — 본문 조각과 그 씨앗으로(`studioEnglishFigures.ts`). 바뀌면 검수를 풀고 판을 올린다(수학: 도형이 바뀐 고침)
    const placed = studioEnglishCropFigures(
      existing?.figures,
      existing?.english?.figureSeeds,
      question.parts
        .filter((part) => part.role === "own")
        .map((part) => ({ key: part.key, rect: part.rect, seeds: part.seeds })),
    );
    const figuresChanged = !sameFigures(existing?.figures, placed.figures);
    const seedsChanged =
      (existing?.english?.figureSeeds ?? []).join("\n") !==
      placed.taken.join("\n");
    const withFigures = (crop: StudioCrop, bump: boolean): StudioCrop =>
      !figuresChanged && !seedsChanged
        ? crop
        : {
            ...crop,
            ...(figuresChanged ? { figures: placed.figures } : {}),
            english: withSeeds(crop.english!, placed.taken),
            ...(figuresChanged && bump
              ? { reviewed: false, revision: (crop.revision ?? 0) + 1 }
              : {}),
          };
    if (existing && sameEnglish(existing.english, english)) {
      if (imageCurrent(existing)) return withFigures(existing, true);
      if (stitchNeeded) {
        const next = withFigures(existing, true);
        stitch.push(next);
        return next;
      }
      // 머리까지 이어 붙이던 때 저장된 조각 하나짜리 — 본문 조각 그림으로 돌린다(검수 · 읽은 칸은 그대로)
      return withFigures(
        {
          ...existing,
          image: own.image || existing.image,
          english: { ...existing.english!, imageParts: imageSignature },
        },
        true,
      );
    }
    const partsChanged =
      !existing?.english ||
      partsSignature(existing.english.parts) !== signature;
    // 이름(번호)이 바뀌면 지면 번호 줄 · ④ 순서 줄이 바뀐다 — 수학 번호 고치기처럼 판을 올리고 검수를 푼다(④ «반영 전»)
    const labelChanged = Boolean(
      existing?.english && existing.english.label !== english.label,
    );
    // 본문 조각이 그대로이고 그림도 맞으면 그림 · 그 지문을 그대로 둔다(이름만 바뀌었거나 머리만 바뀐 문항)
    const keepImage = Boolean(existing && imageCurrent(existing));
    if (keepImage || !stitchNeeded) english.imageParts = imageSignature;
    // 읽은 칸은 늘 잇는다 — 조각이 바뀌었으면 읽은 지문이 달라 «다시 읽기 필요»로 보인다(지우지 않는다)
    if (existing?.english?.read) english.read = existing.english.read;
    if (placed.taken.length) english.figureSeeds = placed.taken;
    const meta = source(own.sourceId);
    const crop: StudioCrop = existing
      ? {
          ...existing,
          sourceId: own.sourceId,
          page: own.page,
          rect: own.rect,
          english,
          image: keepImage ? existing.image : own.image || existing.image,
          ...(figuresChanged ? { figures: placed.figures } : {}),
          ...(partsChanged || figuresChanged || labelChanged
            ? {
                reviewed: false,
                revision: (existing.revision ?? 0) + 1,
              }
            : {}),
        }
      : {
          id: question.id,
          sourceId: own.sourceId,
          sourceLabel: meta.name,
          page: own.page,
          rect: own.rect,
          image: own.image,
          content: "",
          answer: "",
          solution: "",
          grade: meta.grade,
          level: meta.level,
          mode: "image",
          english,
          ...(placed.figures.length ? { figures: placed.figures } : {}),
        };
    if (stitchNeeded && !keepImage) stitch.push(crop);
    return crop;
  });
  const derivedIds = new Set(derived.map((crop) => crop.id));
  const kept = previous.filter(
    (crop) => !crop.english?.key && !derivedIds.has(crop.id),
  );
  const crops = [...derived, ...kept];
  const unchanged =
    crops.length === previous.length &&
    crops.every((crop, index) => crop === previous[index]);
  return { crops: unchanged ? (previous as StudioCrop[]) : crops, stitch };
}

/** 겹침 — 같은 단의 영역은 서로 겹치지 않으므로, 작은 쪽의 절반 넘게 겹치면 같은 자리다. */
function sameSpot(a: StudioRect, b: StudioRect) {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  if (width <= 0 || height <= 0) return false;
  return (
    (width * height) / Math.min(a.width * a.height, b.width * b.height) > 0.5
  );
}

/**
 * 쪽을 (다시) 인식한 결과를 넣는다 — 수학 규칙 «고친 크롭은 지킨다»: 원장님이 고친 영역과 손으로 그린 영역
 * (`fixed`)은 그대로 두고, 그 자리와 겹치는 새 영역은 버린다. 고치지 않은 옛 영역은 새 영역으로 바뀐다 —
 * 같은 자리의 새 영역은 옛 영역의 열쇠를 잇고(그 문항의 크롭 · 상태가 그대로 남는다), 새 자리는 새 열쇠를 받는다.
 */
export function studioEnglishMergePage(
  previous: readonly StudioEnglishRegion[] | undefined,
  next: readonly StudioEnglishFreshRegion[],
  fixed: readonly StudioRect[],
  newId: () => string = () => crypto.randomUUID(),
): StudioEnglishRegion[] {
  const old = previous ?? [];
  const kept = old.filter((region) => region.edited);
  const taken = [
    ...kept.map((region) => studioEnglishRect(region.box)),
    ...fixed,
  ];
  const used = new Set(kept.map((region) => region.id));
  const replaced = old.filter((region) => !region.edited);
  return [
    ...kept,
    ...next
      .filter(
        (region) =>
          !taken.some((rect) => sameSpot(rect, studioEnglishRect(region.box))),
      )
      .map((region): StudioEnglishRegion => {
        const rect = studioEnglishRect(region.box);
        const same = replaced.find(
          (item) =>
            !used.has(item.id) && sameSpot(studioEnglishRect(item.box), rect),
        );
        const id = same?.id ?? newId();
        used.add(id);
        // ③ 에서 고친 번호는 잇는다 — 다시 인식은 상자 · 글을 새로 받지만 원장님이 고친 이름은 지킨다
        return same?.labelEdited
          ? { ...region, id, label: same.label, labelEdited: true }
          : { ...region, id };
      }),
  ];
}

/** 조각 상자를 끌어 고쳤다 — 그 영역의 상자 · 그림을 바꾸고 «고침»을 단다. */
export function studioEnglishMoveRegion(
  work: StudioEnglishWork,
  key: string,
  rect: StudioRect,
  image: string,
): StudioEnglishWork {
  const address = regionAddress(key);
  const regions = address && work.pages[address.pageKey];
  if (!address || !regions?.some((region) => region.id === address.id))
    return work;
  return {
    ...work,
    pages: {
      ...work.pages,
      [address.pageKey]: regions.map((region) =>
        region.id === address.id
          ? { ...region, box: studioEnglishBox(rect), image, edited: true }
          : region,
      ),
    },
  };
}

/** 쪽을 다시 인식하면 그 쪽에서 지운 문항 · 머리 표시는 걷는다 — 수학처럼 다시 인식은 그 쪽을 새로 받는다. */
export const studioEnglishForgetRemoved = (
  removed: readonly string[],
  pageKey: string,
) => removed.filter((key) => regionAddress(key)?.pageKey !== pageKey);

/** 머리 이름표 — «[3~4]» · 범위가 안 인쇄된 ※ 안내는 «[서술형 1~]». */
export function studioEnglishGroupLabel(
  from: string | null,
  to: string | null,
) {
  const start = parseEnglishExtractLabel(from);
  const end = parseEnglishExtractLabel(to);
  if (start && end && start.section === end.section)
    return `[${start.section ? `${start.section} ` : ""}${start.n}~${end.n}]`;
  return `[${from ?? ""}~${to ?? ""}]`;
}

/** 문항 이름 — 인쇄된 이름, 모르면 «번호 없음». */
export const studioEnglishLabel = (english: StudioEnglishCrop) =>
  english.label || "번호 없음";

/**
 * 화면의 문제 이름 — 수학과 같은 꼴(원장님 2026-12-08 «모든 과정을 시험지만 다르고 일치하게»). 인쇄된 번호가 수이면
 * «문제 3»(목록 · 편집 제목은 수학처럼 두 자리 «문제 03»), «서술형 1» 같은 이름은 인쇄된 그대로, 없으면 «번호 없음».
 */
export const studioEnglishTitle = (english: StudioEnglishCrop, pad = false) =>
  /^\d+$/.test(english.label)
    ? `문제 ${pad ? english.label.padStart(2, "0") : english.label}`
    : studioEnglishLabel(english);

/**
 * ③ 문제 번호 칸에 적은 글 → 문항 이름. «3» · «03» → "3", «서술형1» → "서술형 1", 빈칸 → ""(번호 없음). 다른 꼴은 null.
 * 이름은 묶기(`assembleEnglishExam`)가 머리 범위를 배정하는 열쇠라 그 꼴(`parseEnglishExtractLabel`)만 받는다.
 */
export function studioEnglishLabelInput(raw: string): string | null {
  if (!raw.trim()) return "";
  const parsed = parseEnglishExtractLabel(raw);
  if (!parsed || parsed.n < 1 || parsed.n > 999) return null;
  return `${parsed.section ? "서술형 " : ""}${parsed.n}`;
}

/**
 * 묶기가 만든 문항의 이름을 고친다 — 그 문항 첫 영역(문항 열쇠 = 영역 열쇠)의 `label` 에 적고 «고침»을 단다. 다시 묶으면 크롭
 * `english.label` · 머리 배정이 따라온다. 손으로 그린 문항(열쇠가 영역이 아니다)이면 그대로 돌려준다 — 그 이름은 크롭에 둔다.
 */
export function studioEnglishRenameWork(
  work: StudioEnglishWork,
  key: string,
  label: string,
): StudioEnglishWork {
  const address = regionAddress(key);
  const regions = address && work.pages[address.pageKey];
  if (!address || !regions?.some((region) => region.id === address.id))
    return work;
  return {
    ...work,
    pages: {
      ...work.pages,
      [address.pageKey]: regions.map((region) =>
        region.id === address.id
          ? { ...region, label, labelEdited: true }
          : region,
      ),
    },
  };
}

/**
 * ③ 에서 문제 번호를 이렇게 고쳐도 되나 — 안 되면 그 까닭(꺼진 «저장»의 `title`), 되면 null.
 *  - 꼴이 아니면 꼴부터(`studioEnglishLabelInput`).
 *  - 같은 번호(묶은 문항 · 손으로 그린 문항)는 받지 않는다 — 바로 앞 문항과 같은 번호면 묶기가 두 문항을 한 문항으로 붙인다.
 *  - 묶은 문항은 고친 작업으로 다시 묶어 보고, 다른 문항의 이름 · 머리가 하나라도 바뀌면 받지 않는다(머리 범위는 이름으로
 *    배정된다 — 객관식 뒤 «1»은 서술형 칸을 연다 · `assembleEnglishExam` 의 `sectionLabel`). 이 문항이 범위 안 머리를 받는 것은 된다.
 */
export function studioEnglishRenameReason(
  work: StudioEnglishWork,
  livePages: readonly { sourceId: string; page: number }[],
  crops: readonly StudioCrop[],
  cropId: string,
  raw: string,
): string | null {
  const label = studioEnglishLabelInput(raw);
  if (label === null) return STUDIO_ENGLISH_LABEL_FORMAT_REASON;
  const crop = crops.find((item) => item.id === cropId);
  if (!crop?.english || crop.english.label === label) return null;
  const manualLabels = crops
    .filter((item) => item.id !== cropId && item.english && !item.english.key)
    .map((item) => item.english!.label);
  const key = crop.english.key;
  if (!key) {
    const taken = crops.some(
      (item) => item.id !== cropId && item.english?.label === label,
    );
    return label && taken ? STUDIO_ENGLISH_LABEL_TAKEN_REASON : null;
  }
  // 화면이 크롭을 묶는 길 그대로(지운 문항 · 지운 머리를 뺀다 — StudioView `deriveEnglish`)
  const questionsOf = (pages: StudioEnglishWork["pages"]) =>
    studioEnglishQuestions(
      studioEnglishExam(livePages, pages),
      pages,
      work.removed,
    );
  const before = questionsOf(work.pages);
  const after = questionsOf(studioEnglishRenameWork(work, key, label).pages);
  const self = after.find((question) => question.key === key);
  const named = self?.label ?? label;
  if (
    named &&
    (manualLabels.includes(named) ||
      after.some(
        (question) => question.key !== key && question.label === named,
      ))
  )
    return STUDIO_ENGLISH_LABEL_TAKEN_REASON;
  const changed =
    !self ||
    after.length !== before.length ||
    before.some((question) => {
      if (question.key === key) return false;
      const next = after.find((item) => item.key === question.key);
      return (
        !next ||
        next.label !== question.label ||
        next.groupKeys.join("\n") !== question.groupKeys.join("\n")
      );
    });
  return changed ? STUDIO_ENGLISH_LABEL_SIDE_REASON : null;
}

/** 영어판 쪽 위 상자 하나 — 문항의 본문 조각, 또는 같이 쓰는 머리 조각(한 번만 그린다). */
export interface StudioEnglishBox {
  id: string;
  cropId: string;
  part: StudioEnglishPart;
  label: string;
  /** 손으로 그린 문항 — 영역이 크롭 자신이다. */
  manual: boolean;
}

/**
 * 한 쪽 위의 상자 — 그 쪽에 있는 문항 조각 전부, 같이 쓰는 머리는 한 번만. 머리 이름표는 그 머리(`part.group` —
 * 머리의 첫 영역)의 범위로 부른다: 다음 단으로 이어지는 머리 조각은 제 영역에 범위가 없다(리드 검토 C).
 */
export function studioEnglishPageBoxes(
  crops: readonly StudioCrop[],
  pages: Readonly<Record<string, readonly StudioEnglishRegion[]>>,
  sourceId: string,
  page: number,
): StudioEnglishBox[] {
  const boxes: StudioEnglishBox[] = [];
  const heads = new Set<string>();
  for (const crop of crops) {
    if (!crop.english) continue;
    for (const part of crop.english.parts) {
      if (part.sourceId !== sourceId || part.page !== page) continue;
      if (part.role === "group") {
        if (heads.has(part.key)) continue;
        heads.add(part.key);
        const head = studioEnglishRegionAt(pages, part.group ?? part.key);
        boxes.push({
          id: `group~${part.key}`,
          cropId: crop.id,
          part,
          label: studioEnglishGroupLabel(head?.from ?? null, head?.to ?? null),
          manual: false,
        });
      } else
        boxes.push({
          id: `${crop.id}~${part.key}`,
          cropId: crop.id,
          part,
          label: studioEnglishLabel(crop.english),
          manual: !crop.english.key,
        });
    }
  }
  return boxes;
}

/** 이어 붙이는 자리 — 조각마다 위 좌표, 폭은 가장 넓은 조각, 조각 사이 흰 띠. */
export function studioEnglishStitchLayout(
  sizes: readonly { width: number; height: number }[],
  gap = STUDIO_ENGLISH_STITCH_GAP,
) {
  let height = 0;
  const tops = sizes.map((size, index) => {
    const top = height;
    height += size.height + (index < sizes.length - 1 ? gap : 0);
    return top;
  });
  return {
    width: Math.max(0, ...sizes.map((size) => size.width)),
    height,
    tops,
  };
}

/** 흰 바탕에 조각을 왼쪽에 맞춰 위에서 아래로 그린 한 장(PNG). */
export function drawStudioEnglishStitch(
  pieces: readonly HTMLCanvasElement[],
): string {
  if (!pieces.length) throw new Error("문제 이미지를 만들 수 없습니다.");
  const layout = studioEnglishStitchLayout(pieces);
  const canvas = document.createElement("canvas");
  canvas.width = layout.width;
  canvas.height = layout.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("문제 이미지를 만들 수 없습니다.");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, layout.width, layout.height);
  pieces.forEach((piece, index) =>
    context.drawImage(piece, 0, layout.tops[index]),
  );
  return canvas.toDataURL("image/png");
}

/** 잘라 둔 조각 그림들을 읽어 이어 붙인다. */
export async function studioEnglishStitch(
  images: readonly string[],
  signal?: AbortSignal,
): Promise<string> {
  const pieces = await Promise.all(
    images.map((image) => studioImageCanvas(image, signal)),
  );
  return drawStudioEnglishStitch(pieces);
}

/**
 * 쪽 하나를 인식한다 — 수학 쪽 인식과 같은 쪽 그림을 보내고 계약대로 읽는다. 운영 본문 상한(413)은 수학과 같은
 * 예산으로 줄여 보낸다(`aiImageBudget.ts`). 모델 답을 고치는 일(JSON 복구)은 서버가 영어용으로 한다.
 */
export async function requestStudioEnglishPage(
  request: EnglishExtractPageRequest,
  signal: AbortSignal,
): Promise<EnglishExtractPageResponse> {
  let image = await fitAiImageDataUrl(
    request.imageDataUrl,
    AI_IMAGE_BUDGET,
    signal,
  );
  const send = () =>
    fetch(ENGLISH_EXTRACT_PAGE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        englishExtractPageRequestSchema.parse({
          ...request,
          imageDataUrl: image.dataUrl,
        }),
      ),
      signal,
    });
  let response = await send();
  if (response.status === 413) {
    // 예산 안인데도 잘렸다 — 실제 천장이 더 낮다. 절반 예산으로 한 번만 더 보낸다(수학과 같다).
    image = await fitAiImageDataUrl(
      request.imageDataUrl,
      Math.floor(image.dataUrl.length / 2),
      signal,
    );
    response = await send();
  }
  const body = englishExtractPageResponseSchema.safeParse(
    await readAiJson(response),
  );
  if (!body.success)
    throw new Error("쪽 인식 결과를 확인하지 못했습니다. 다시 시도해 주세요.");
  return body.data;
}

/**
 * 머리로 읽혔는데 글이 문항 번호 줄로 시작한다 — «서술형1. 다음 글을 …» · «5. 다음 글을 …». 그러면 그 이름(«서술형 1» · «5»),
 * 아니면 null. [n~m] 범위 · ※ 안내 · <서술형> 같은 머리는 번호 뒤에 마침표가 오지 않는다.
 * 2026-12-08 경명여고 1-1 기말: 쪽 인식이 «서술형1.» 번호 발문 + 지문을 머리로, 1) 2) 3) 답 줄을 문항으로 내 «같이 쓰는 머리
 * [서술형 1~]»가 뒤 서술형 모두에 붙었다. 쪽 지시문이 1차로 막고(`pagePrompt.ts`), 이것이 ③ 에서 한 번 더 막는다.
 */
export function studioEnglishHeadIsQuestion(
  instruction: string,
): string | null {
  const match = /^\s*(서술형)?\s*(\d{1,2})\s*[.．]\s*\S/.exec(instruction);
  return match ? `${match[1] ? "서술형 " : ""}${Number(match[2])}` : null;
}

/**
 * 머리 영역(머리 열쇠 = 그 머리의 첫 영역 열쇠)을 문항 영역으로 되돌린다 — 이름은 읽은 번호. 다시 묶으면 바로 뒤의 같은 번호
 * 영역(답 줄만 잘린 조각)이 이 문항에 붙고(`assembleEnglishExam` — 같은 번호가 잇달면 한 문항), 다른 문항에서 머리가 떨어진다.
 * 그 머리의 읽은 칸 · 해석은 버린다(이제 머리가 아니다). 영역이 없으면 그대로 돌려준다.
 */
export function studioEnglishHeadAsQuestion(
  work: StudioEnglishWork,
  key: string,
  label: string,
): StudioEnglishWork {
  const split = key.lastIndexOf("#");
  if (split < 0) return work;
  const pageKey = key.slice(0, split);
  const id = key.slice(split + 1);
  const regions = work.pages[pageKey];
  if (!regions?.some((region) => region.id === id && region.kind === "group"))
    return work;
  const without = <T>(record: Record<string, T> | undefined) => {
    if (!record) return undefined;
    const rest = { ...record };
    delete rest[key];
    return rest;
  };
  return {
    ...work,
    pages: {
      ...work.pages,
      [pageKey]: regions.map((region) =>
        region.id === id
          ? { ...region, kind: "question", label, from: null, to: null }
          : region,
      ),
    },
    ...(work.heads ? { heads: without(work.heads) } : {}),
    ...(work.headSolutions
      ? { headSolutions: without(work.headSolutions) }
      : {}),
  };
}
