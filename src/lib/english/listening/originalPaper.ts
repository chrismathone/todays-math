/**
 * 원본 연습 세트(D-166) — 문제지 한 문항 상자(`listeningPdfQuestionBoxes`)에서 보기의 꼴과 발문 그림의 자리를 가린다.
 *
 * 24회차 문제지(480문항)를 재 보니 보기의 꼴은 넷이다(2026-12-11):
 * - **글 보기** — 번호와 글이 한 조각(412문항). 두 줄로 흐르기도 하고 «시각 …… 장소» 처럼 점선 줄이 있다.
 * - **그림 보기** — 번호만 한 줄이고 그 아래에 그림 다섯(번호가 그림 위). 그림을 보기마다 나눠 자른다.
 * - **그림 한 장 + 소리 보기** — 번호만 한 줄이 상자 바닥(그림 장면에 맞는 대화 고르기)이거나
 *   발문 바로 아래(«어색한 대화»). 보기는 들려주는 대화라 글이 없다 — 번호만 둔다.
 * - **표 안의 번호** — 번호만 다섯 줄(표를 보며 고르기). 표 전체를 발문 그림으로, 보기는 번호만.
 * 발문 그림은 «후보 자리»만 낸다 — 글자가 아닌 잉크(테두리 · 사진 · 선)가 있어야 그림이다(`nonTextInkBox`).
 *
 * 좌표는 pdfjs 의 쪽 좌표(pt · 위에서 아래)다. 글 조각의 `y` 는 글줄 바닥선이다.
 * 순수 함수만 둔다 — 그리기 · 자르기는 `scripts/listening-practice/build-original-sets.mts`.
 */
export interface PaperText {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface PaperRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface PaperBox extends PaperRect {
  number: number;
}
export type PaperChoicePlan =
  | { kind: "text"; texts: string[] }
  | { kind: "pictures"; region: PaperRect; centers: number[] }
  | { kind: "labels"; why: "spoken" | "table" | "unreadable" };
export interface PaperQuestionPlan {
  number: number;
  choices: PaperChoicePlan;
  /** 발문 그림 후보 — 글자가 아닌 잉크가 있을 때만 그림이다. */
  figure: PaperRect | null;
}

export const CHOICE_GLYPHS = ["①", "②", "③", "④", "⑤"] as const;
const GLYPH = /[①②③④⑤]/;
/** 그림 보기로 볼 번호 줄 아래 자리의 최소 높이(pt). */
const PICTURE_MIN_HEIGHT = 25;
/** 발문 그림 후보의 최소 높이(pt) — 이보다 낮으면 후보를 내지 않는다. */
const FIGURE_MIN_HEIGHT = 10;

const textTop = (t: PaperText) => t.y - t.height;
const textBottom = (t: PaperText) => t.y + t.height * 0.25;

interface Line {
  items: PaperText[];
  text: string;
  top: number;
  bottom: number;
}

function lines(items: readonly PaperText[]): Line[] {
  const sorted = items
    .filter((item) => item.str.trim())
    .toSorted((a, b) => a.y - b.y || a.x - b.x);
  const groups: PaperText[][] = [];
  for (const item of sorted) {
    const last = groups[groups.length - 1];
    if (last && Math.abs(last[0].y - item.y) < 3) last.push(item);
    else groups.push([item]);
  }
  return groups.map((group) => {
    const row = group.toSorted((a, b) => a.x - b.x);
    return {
      items: row,
      text: row.map((item) => item.str.trim()).join(" "),
      top: Math.min(...row.map(textTop)),
      bottom: Math.max(...row.map(textBottom)),
    };
  });
}

const tidy = (value: string) =>
  value
    .replace(/\s*(?:[.·]{3,}|[…‥]+)\s*/g, " … ")
    .replace(/\s+/g, " ")
    .trim();

function rect(box: PaperBox, top: number, bottom: number): PaperRect | null {
  return bottom - top >= FIGURE_MIN_HEIGHT
    ? { x: box.x, y: top, width: box.width, height: bottom - top }
    : null;
}

/** 상자 안 글 조각으로 보기의 꼴과 발문 그림 후보를 가린다. */
export function planPaperQuestion(
  box: PaperBox,
  items: readonly PaperText[],
): PaperQuestionPlan {
  const inside = items.filter(
    (item) =>
      item.x >= box.x &&
      item.x < box.x + box.width &&
      item.y >= box.y &&
      item.y < box.y + box.height + 2,
  );
  const rows = lines(inside);
  const boxBottom = box.y + box.height;
  const firstChoice = rows.findIndex((row) => GLYPH.test(row.text.charAt(0)));
  const promptRows = rows.slice(0, firstChoice < 0 ? rows.length : firstChoice);
  const promptEnd =
    promptRows.findLast((row) => row.text.includes("시오")) ??
    promptRows[0] ??
    rows[0];
  const figureTop = (promptEnd?.bottom ?? box.y) + 1;
  const unreadable = (): PaperQuestionPlan => ({
    number: box.number,
    choices: { kind: "labels", why: "unreadable" },
    figure: rect(box, figureTop, boxBottom),
  });
  if (firstChoice < 0) return unreadable();

  const choiceRows = rows.slice(firstChoice);
  const choiceText = choiceRows.map((row) => row.text).join(" ");
  const positions: number[] = [];
  for (const glyph of CHOICE_GLYPHS) {
    const at = choiceText.indexOf(glyph, (positions.at(-1) ?? -1) + 1);
    if (at < 0) return unreadable();
    positions.push(at);
  }
  const markers = CHOICE_GLYPHS.map((glyph) =>
    choiceRows
      .flatMap((row) => row.items)
      .find((item) => item.str.includes(glyph)),
  );
  if (markers.some((marker) => !marker)) return unreadable();
  const markerItems = markers as PaperText[];
  const allBare = markerItems.every(
    (m, k) => m.str.trim() === CHOICE_GLYPHS[k],
  );

  if (allBare) {
    const oneRow = markerItems.every(
      (m) => Math.abs(m.y - markerItems[0].y) < 3,
    );
    if (!oneRow)
      return {
        number: box.number,
        choices: { kind: "labels", why: "table" },
        figure: rect(box, figureTop, boxBottom),
      };
    const rowTop = Math.min(...markerItems.map(textTop));
    const rowBottom = Math.max(...markerItems.map(textBottom));
    if (boxBottom - (rowBottom + 1) >= PICTURE_MIN_HEIGHT)
      return {
        number: box.number,
        choices: {
          kind: "pictures",
          region: {
            x: box.x,
            y: rowBottom + 1,
            width: box.width,
            height: boxBottom - (rowBottom + 1),
          },
          centers: markerItems.map((m) => m.x + m.width / 2),
        },
        figure: null,
      };
    return {
      number: box.number,
      choices: { kind: "labels", why: "spoken" },
      figure: rect(box, figureTop, rowTop - 1),
    };
  }

  const texts = positions.map((at, k) =>
    tidy(choiceText.slice(at + 1, positions[k + 1] ?? choiceText.length)),
  );
  if (texts.some((value) => !value)) return unreadable();
  return {
    number: box.number,
    choices: { kind: "text", texts },
    figure: rect(box, figureTop, choiceRows[0].top - 1),
  };
}

/**
 * 그림 보기를 나눌 x 자리(열 번호). 이웃한 번호 가운데 사이에서, 그 둘의 한가운데에 가장 가까운 빈 열 묶음의
 * 가운데를 자른다. 빈 열이 없으면(그림이 붙어 있으면) null.
 */
export function findPictureCuts(
  ink: readonly boolean[],
  centers: readonly number[],
): number[] | null {
  const cuts: number[] = [];
  for (let k = 0; k + 1 < centers.length; k += 1) {
    const low = Math.ceil(centers[k]);
    const high = Math.floor(centers[k + 1]);
    const middle = (centers[k] + centers[k + 1]) / 2;
    let best: { cut: number; distance: number } | null = null;
    for (let x = low; x <= high; x += 1) {
      if (ink[x]) continue;
      let end = x;
      while (end + 1 <= high && !ink[end + 1]) end += 1;
      const distance =
        middle < x ? x - middle : middle > end ? middle - end : 0;
      if (!best || distance < best.distance)
        best = { cut: Math.round((x + end) / 2), distance };
      x = end;
    }
    if (!best) return null;
    cuts.push(best.cut);
  }
  return cuts;
}

/** 회색조(0 검정 ~ 255 흰색)에서 `threshold` 보다 어두운 점 전부를 감싼 상자. 없으면 null. */
export function inkBox(
  gray: Uint8Array,
  width: number,
  height: number,
  threshold = 200,
): PaperRect | null {
  return inkBounds(gray, width, height, threshold, () => false)?.box ?? null;
}

/**
 * 글자 상자 밖의 잉크만 감싼 상자 — 발문 그림이 있는지. 높이가 `minHeight` 이상이고 점이 `minPixels` 이상일 때만.
 * 답 줄의 가로선 하나처럼 낮은 잉크는 그림이 아니다.
 */
export function nonTextInkBox(
  gray: Uint8Array,
  width: number,
  height: number,
  textRects: readonly PaperRect[],
  {
    threshold = 200,
    minHeight,
    minPixels,
  }: { threshold?: number; minHeight: number; minPixels: number },
): PaperRect | null {
  const covered = (x: number, y: number) =>
    textRects.some(
      (r) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height,
    );
  const found = inkBounds(gray, width, height, threshold, covered);
  return found && found.box.height >= minHeight && found.count >= minPixels
    ? found.box
    : null;
}

function inkBounds(
  gray: Uint8Array,
  width: number,
  height: number,
  threshold: number,
  skip: (x: number, y: number) => boolean,
) {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  let count = 0;
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      if (gray[y * width + x] >= threshold || skip(x, y)) continue;
      count += 1;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  return right < 0
    ? null
    : {
        count,
        box: {
          x: left,
          y: top,
          width: right - left + 1,
          height: bottom - top + 1,
        },
      };
}
