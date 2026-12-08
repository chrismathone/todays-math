/**
 * 오늘 영어 «문제 추출»의 도형(2026-12-08 원장님 «수학의 도형 엔진을 빌려오면 … 도표같은건 그려낼수 있을텐데» ·
 * «필요한건 당겨써야지. 따로 만들필요 전혀 없지») — 수학 작업실의 «내부 도형»(`StudioFigure`)을 영어 문항에도 둔다.
 * 다시 그리기 · 편집 · 진행 띠 · 지면은 수학 부품 그대로이고, 여기 있는 것은 영어 문항의 모양 때문에 다른 것뿐이다.
 *
 * 영어 문항은 단 · 쪽을 넘는 조각(`english.parts`)의 묶음이고 크롭 그림은 본문 조각을 이어 붙인 한 장이다. 그래서 도형은
 * «어느 본문 조각 위»인지(`StudioFigure.part`)를 알고, `rect` 는 그 조각이 있는 쪽의 좌표(그 조각 안)다 — 수학 도형의
 * `rect` 가 크롭이 있는 쪽의 좌표(문제 영역 안)인 것과 같은 뜻이다.
 *
 * 규칙은 수학을 따른다(시험 `studioEnglishFigures.test.ts`).
 *  - 쪽 인식이 찾은 도형은 영역의 씨앗(`StudioEnglishRegion.figureSeeds`)으로 오고, 묶기가 그 문항의 도형으로 옮긴다
 *    (수학 쪽 인식이 문항마다 도형을 붙이는 것과 같다). 옮긴 씨앗은 `english.figureSeeds` 에 적어 지운 도형을 되살리지 않는다.
 *  - 쪽을 다시 인식하면 손대지 않은 찾은 도형(`detected` · SVG 없음)만 새 결과로 바뀐다. 손으로 그린 도형 · 다시 그린 도형 ·
 *    상자를 옮긴 도형은 지키고, 그 자리와 겹치는 새 도형은 버린다(수학 «고친 크롭은 지킨다» · `studioEnglishMergePage`).
 *  - 조각이 없어지거나 조각 밖으로 나간 도형은 버린다(수학 — 문제 영역 밖의 도형은 버린다). 조각 상자를 고치면 그 안으로
 *    자르고, 자리가 바뀐 도형은 다시 잘라 SVG 를 지운다(수학 `commitBox` 와 같다 — `studioEnglishClipFigures`).
 * 수학 쪽 뿌리(`studio-ai` · `mathgen` …)는 이 파일을 부르지 않는다(영어 울타리). 영어 → 작업실 공용 부품은 된다.
 */
import type {
  StudioCrop,
  StudioEnglishPart,
  StudioFigure,
  StudioRect,
} from "./studioHelpers";

/** 쪽 인식이 찾은 도형 하나 — 영역에 붙은 씨앗. `rect` 는 쪽 좌표(0~1), 그림은 그 자리를 쪽에서 잘라 둔 것이다. */
export interface StudioEnglishRegionFigure {
  id: string;
  rect: StudioRect;
  image: string;
}

/** 묶기가 넘기는 본문 조각 — 열쇠 · 상자 · 그 영역의 씨앗 */
export interface StudioEnglishFigurePart {
  key: string;
  rect: StudioRect;
  seeds?: readonly StudioEnglishRegionFigure[];
}

/** 겹치는 자리 — 없으면 null */
export function studioEnglishIntersect(
  a: StudioRect,
  b: StudioRect,
): StudioRect | null {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  if (!(right > x && bottom > y)) return null;
  // 통째로 안에 있으면 그대로 — 더하고 빼며 생기는 부동소수 찌꺼기로 «자리가 바뀌었다»가 되지 않게
  if (
    x === a.x &&
    y === a.y &&
    right === a.x + a.width &&
    bottom === a.y + a.height
  )
    return { ...a };
  return { x, y, width: right - x, height: bottom - y };
}

/** 같은 자리 — 작은 쪽의 절반 넘게 겹친다(영역 병합 `studioEnglishMergePage` 와 같은 잣대). */
function sameSpot(a: StudioRect, b: StudioRect) {
  const overlap = studioEnglishIntersect(a, b);
  return (
    Boolean(overlap) &&
    (overlap!.width * overlap!.height) /
      Math.min(a.width * a.height, b.width * b.height) >
      0.5
  );
}

const sameRect = (a: StudioRect, b: StudioRect) =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

/**
 * 묶기의 도형 — 지금 본문 조각과 그 씨앗으로 이 문항의 도형을 정한다(위 규칙). 지킨 도형은 같은 객체로 돌려준다
 * (묶기가 «바뀌지 않았다»를 객체로 가린다). `taken` 은 지금 영역에 있는 씨앗 가운데 이 문항이 받은 것(또는 지킨 도형 자리라
 * 버린 것)의 id 다.
 */
export function studioEnglishCropFigures(
  existing: readonly StudioFigure[] | undefined,
  taken: readonly string[] | undefined,
  parts: readonly StudioEnglishFigurePart[],
): { figures: StudioFigure[]; taken: string[] } {
  const byKey = new Map(parts.map((part) => [part.key, part]));
  const kept = (existing ?? []).filter((figure) => {
    // 조각 열쇠가 없는 도형(이 칸을 넣기 전) — 어느 조각의 것인지 몰라 그대로 둔다
    if (!figure.part) return true;
    const part = byKey.get(figure.part);
    if (!part) return false;
    // 다시 인식이 바꾼 자리 — 손대지 않은 찾은 도형은 새 결과로 바뀐다
    if (
      figure.detected &&
      !figure.svg &&
      !(part.seeds ?? []).some((seed) => seed.id === figure.id)
    )
      return false;
    return Boolean(studioEnglishIntersect(figure.rect, part.rect));
  });
  const had = new Set(taken ?? []);
  const keptIds = new Set(kept.map((figure) => figure.id));
  const added: StudioFigure[] = [];
  const nowTaken: string[] = [];
  for (const part of parts)
    for (const seed of part.seeds ?? []) {
      nowTaken.push(seed.id);
      if (had.has(seed.id) || keptIds.has(seed.id)) continue;
      if (!studioEnglishIntersect(seed.rect, part.rect)) continue;
      if (
        kept.some(
          (figure) =>
            figure.part === part.key && sameSpot(figure.rect, seed.rect),
        )
      )
        continue;
      added.push({
        id: seed.id,
        part: part.key,
        rect: seed.rect,
        image: seed.image,
        detected: true,
      });
    }
  return { figures: [...kept, ...added], taken: nowTaken };
}

/** 이 도형이 놓인 본문 조각 — 조각 열쇠가 없으면 첫 본문 조각 */
export function studioEnglishFigurePart(
  crop: StudioCrop,
  figure: StudioFigure,
): StudioEnglishPart | undefined {
  const own = (crop.english?.parts ?? []).filter((part) => part.role === "own");
  return figure.part ? own.find((part) => part.key === figure.part) : own[0];
}

/** 한 쪽 위의 도형 상자 — 제 조각이 이 쪽에 있는 도형만. 상자의 울타리(`bounds`)는 그 조각이다. */
export function studioEnglishPageFigures(
  crops: readonly StudioCrop[],
  sourceId: string,
  page: number,
) {
  return crops.flatMap((crop) =>
    crop.english
      ? (crop.figures ?? []).flatMap((figure, index) => {
          const part = studioEnglishFigurePart(crop, figure);
          return part && part.sourceId === sourceId && part.page === page
            ? [{ crop, figure, index, part, bounds: part.rect }]
            : [];
        })
      : [],
  );
}

/**
 * 도형을 더할 본문 조각 — 이 쪽에 있는 이 문항의 본문 조각 가운데 누른 자리를 담은 것(머리 조각에는 도형을 두지 않는다).
 * 자리 없이 부르면(키보드로 영역 지정) 이 쪽의 첫 본문 조각.
 */
export function studioEnglishPartAt(
  crop: StudioCrop,
  sourceId: string,
  page: number,
  point?: { x: number; y: number },
): StudioEnglishPart | undefined {
  const here = (crop.english?.parts ?? []).filter(
    (part) =>
      part.role === "own" && part.sourceId === sourceId && part.page === page,
  );
  if (!point) return here[0];
  return here.find(
    ({ rect }) =>
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height,
  );
}

/**
 * 조각 상자 · 도형 상자를 고쳤다 — 그 조각(`partKey`)의 도형을 새 울타리(`bounds`) 안으로 자른다. 수학 `commitBox` 와 같다:
 * 울타리 밖 · 8px 미만은 버리고, 자리가 바뀐 도형은 쪽에서 다시 잘라(`cut`) SVG · 원본 · 스펙 · 검토를 지운다. `moved` 는
 * 원장님이 옮긴 도형 하나 — 손댄 도형이 되어 다시 인식이 바꾸지 않는다(`detected` 를 지운다). 다른 조각의 도형은 그대로.
 */
export function studioEnglishClipFigures(
  figures: readonly StudioFigure[],
  partKey: string,
  bounds: StudioRect,
  size: (rect: StudioRect) => { width: number; height: number },
  cut: (rect: StudioRect) => string,
  moved?: { id: string; rect: StudioRect },
): StudioFigure[] {
  return figures.flatMap((figure) => {
    if (figure.part !== partKey) return [figure];
    const mine = moved?.id === figure.id;
    const bounded = studioEnglishIntersect(
      mine ? moved!.rect : figure.rect,
      bounds,
    );
    if (!bounded) return [];
    const pixels = size(bounded);
    if (pixels.width < 8 || pixels.height < 8) return [];
    if (sameRect(bounded, figure.rect)) return [figure];
    // 다시 그린 결과(svg · 원본 · 명세 · 엔진 · 검수)는 옛 자리의 것이라 버린다 — ③ 이 새 자리를 다시 그린다
    const rest: StudioFigure = { ...figure };
    delete rest.svg;
    delete rest.originalImage;
    delete rest.spec;
    delete rest.engine;
    delete rest.figureReview;
    delete rest.detected;
    const detected = figure.detected;
    return [
      {
        ...rest,
        rect: bounded,
        image: cut(bounded),
        ...(detected && !mine ? { detected } : {}),
      },
    ];
  });
}

/**
 * 영어 문항 도형의 다시 그리기 지시(③ 자동 · `useStudioFigureAi`) — 수학 지시와 같은 꼴에 «수학 도형» 대신 도표 · 그래프 ·
 * 그림을 적었다. 서버 · 엔진의 지시문은 그대로이고 이것은 요청의 `content`(참고 데이터)다. 붙이는 문항 글은 읽은 칸의
 * 도표 설명과 발문뿐이다 — 보기 문장(틀린 진술이 섞인다)은 넣지 않는다. 아직 안 읽은 문항은 지시만 간다.
 */
export const STUDIO_ENGLISH_FIGURE_INSTRUCTION =
  "인쇄된 도표 · 그래프 · 그림을 도형 엔진으로 정확히 다시 그리세요. 손글씨와 채점 표시는 제외하고 원본의 제목, 축과 눈금, 막대의 방향(세로 · 가로 — 이름이 길어도 바꾸지 않습니다), 막대 · 선 · 점의 값, 범례와 영어 라벨을 글자 그대로 보존하세요. 사진이나 삽화처럼 다시 그리기가 부적절하면 추측하지 말고 실패 이유를 반환하세요. 문항 글은 참고 데이터입니다: ";

export function studioEnglishFigureInstruction(crop: StudioCrop): string {
  const fields = crop.english?.read?.fields;
  return (
    STUDIO_ENGLISH_FIGURE_INSTRUCTION +
    [fields?.figure, fields?.prompt]
      .map((value) => value?.trim())
      .filter(Boolean)
      .join("\n")
  );
}
