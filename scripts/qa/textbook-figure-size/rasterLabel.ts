/**
 * **래스터 그림의 라벨 글자 높이(px)** — 연결 성분으로 어림한다.
 *
 * ① 무엇을 하나: 그림 파일을 회색조로 풀어 잉크 화소의 8-연결 성분을 찾고, «글자처럼 생긴» 성분의
 *    높이를 모아 **대문자 · 숫자 높이**에 해당하는 묶음의 높이를 돌려준다.
 * ② 왜 이렇게 하나: 교과서 그림의 라벨은 글자가 아니라 획이다(18 §5 «PDF 텍스트 레이어에서 그림 안 글자
 *    꺼내기» 실패). 픽셀에서 재는 수밖에 없다. 소문자(`cm` 의 c · m · x)는 대문자의 약 0.65배라 묶음이
 *    둘로 갈린다 — 가장 많은 묶음을 고르면 «5 cm» 가 많은 그림에서 소문자 높이를 고른다. 그래서
 *    «충분히 많은 묶음 가운데 가장 높은 것»을 고르되, 괄호처럼 드문 큰 글자는 수 문턱으로 거른다.
 *    눈금은 **엔진 SVG 를 같은 해상도로 그려 정답을 아는 표본**과 사람의 눈(접촉 시트)으로 맞췄다
 *    (`calibrate.ts` · `contact.ts`).
 * ③ 무엇을 안 바꾸나: 아무것도. 읽기만 한다.
 */
import sharp from "sharp";

export interface Component {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  area: number;
}

export interface RasterLabelResult {
  widthPx: number;
  heightPx: number;
  /** 고른 묶음의 높이(중앙값 · px). 글자를 못 찾으면 null. */
  capPx: number | null;
  /** 고른 묶음의 성분 수 */
  capCount: number;
  /** 글자 후보 성분 전체 수 */
  glyphs: number;
  /** 못 쟀을 때의 까닭 */
  reason: string | null;
  /** 고른 묶음의 성분(접촉 시트에 그린다) */
  chosen: Component[];
  candidates: Component[];
}

/** 잉크 문턱(0~255 회색). 앤티에일리어싱 가장자리의 반쯤에서 끊는다. */
export const INK_THRESHOLD = 150;
/** 원본 지면에서 글자로 볼 높이(mm). 소문자 높이(대문자 2.3mm 의 0.65배 ≈ 1.5mm)는 남기고 점선 조각은 뺀다. */
export const GLYPH_MIN_MM = 1.0;
export const GLYPH_MAX_MM = 6;

export async function decodeGray(
  input: Buffer | string,
): Promise<{ data: Uint8Array; width: number; height: number }> {
  const { data, info } = await sharp(input)
    .flatten({ background: "#ffffff" })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

export function components(
  gray: Uint8Array,
  width: number,
  height: number,
  threshold = INK_THRESHOLD,
): Component[] {
  const seen = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  const out: Component[] = [];
  for (let start = 0; start < width * height; start++) {
    if (seen[start] || gray[start]! >= threshold) continue;
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    let x0 = width,
      y0 = height,
      x1 = -1,
      y1 = -1,
      area = 0;
    while (top > 0) {
      const p = stack[--top]!;
      const x = p % width;
      const y = (p - x) / width;
      area++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          const q = yy * width + xx;
          if (seen[q] || gray[q]! >= threshold) continue;
          seen[q] = 1;
          stack[top++] = q;
        }
      }
    }
    out.push({ x0, y0, x1, y1, area });
  }
  return out;
}

/** 글자처럼 생긴 성분인가 — 크기 · 비율 · 잉크 밀도로만 본다(내용을 읽지 않는다). */
export function isGlyphLike(
  c: Component,
  width: number,
  height: number,
  pxPerMm?: number,
) {
  const w = c.x1 - c.x0 + 1;
  const h = c.y1 - c.y0 + 1;
  if (h < 6) return false;
  // 해상도를 알면 종이 위 크기로 거른다 — 점선 조각(0.5mm 남짓) · 큰 기호(6mm 넘게)는 글자가 아니다
  if (
    pxPerMm !== undefined &&
    (h < GLYPH_MIN_MM * pxPerMm || h > GLYPH_MAX_MM * pxPerMm)
  )
    return false;
  if (h > 0.4 * height || w > 0.4 * width) return false;
  const aspect = w / h;
  if (aspect < 0.12 || aspect > 1.6) return false;
  const density = c.area / (w * h);
  // 채운 점(원 π/4 ≈ 0.785) · 칠한 칸은 빼고, 대각선 한 획(밀도가 낮다)도 뺀다
  if (density < 0.1 || density > 0.72) return false;
  return true;
}

/** 높이 묶음 — 묶음 첫 값의 ±tolerance 안을 한 묶음으로. */
export function clusterHeights(
  heights: readonly number[],
  tolerance = 0.2,
): { height: number; members: number[] }[] {
  const sorted = [...heights].sort((a, b) => a - b);
  const clusters: { height: number; members: number[] }[] = [];
  for (const h of sorted) {
    const last = clusters[clusters.length - 1];
    if (last && h <= last.members[0]! * (1 + tolerance)) last.members.push(h);
    else clusters.push({ height: h, members: [h] });
  }
  for (const c of clusters)
    c.height = c.members[Math.floor((c.members.length - 1) / 2)]!;
  return clusters;
}

/**
 * 대문자 · 숫자 높이 묶음 고르기.
 * - 가장 큰 묶음 수의 `minShare` 이상인 묶음만 후보(드문 괄호 · 화살표 머리 · 동그라미를 거른다).
 * - 후보 가운데 **가장 높은 것**. 단, 바로 아래 후보보다 1.8배 넘게 높으면 글자가 아니라고 본다
 *   (대문자 ÷ 소문자 ≈ 1.5 · 글자 ÷ 눈금 점 › 2).
 */
export function pickCapCluster(
  clusters: { height: number; members: number[] }[],
  minShare = 0.34,
): { height: number; members: number[] } | null {
  if (clusters.length === 0) return null;
  const maxCount = Math.max(...clusters.map((c) => c.members.length));
  const floor = Math.max(maxCount * minShare, maxCount >= 2 ? 2 : 1);
  const qualified = clusters.filter((c) => c.members.length >= floor);
  if (qualified.length === 0) return null;
  for (let i = qualified.length - 1; i >= 0; i--) {
    const below = qualified[i - 1];
    if (!below || qualified[i]!.height <= below.height * 1.8)
      return qualified[i]!;
  }
  return qualified[0]!;
}

export async function measureRasterLabel(
  input: Buffer | string,
  /** 원본 지면 폭(mm) — 알면 글자 크기 거름을 종이 위 mm 로 건다 */
  sourceMm?: number,
  threshold = INK_THRESHOLD,
): Promise<RasterLabelResult> {
  const { data, width, height } = await decodeGray(input);
  const pxPerMm = sourceMm ? width / sourceMm : undefined;
  const all = components(data, width, height, threshold);
  const candidates = all.filter((c) => isGlyphLike(c, width, height, pxPerMm));
  const base = {
    widthPx: width,
    heightPx: height,
    glyphs: candidates.length,
    candidates,
  };
  if (candidates.length === 0)
    return {
      ...base,
      capPx: null,
      capCount: 0,
      reason: "글자 후보 없음",
      chosen: [],
    };
  const heights = candidates.map((c) => c.y1 - c.y0 + 1);
  const chosen = pickCapCluster(clusterHeights(heights));
  if (!chosen)
    return {
      ...base,
      capPx: null,
      capCount: 0,
      reason: "묶음 못 고름",
      chosen: [],
    };
  const lo = chosen.members[0]!;
  const hi = chosen.members[chosen.members.length - 1]!;
  return {
    ...base,
    capPx: chosen.height,
    capCount: chosen.members.length,
    reason: null,
    chosen: candidates.filter((c) => {
      const h = c.y1 - c.y0 + 1;
      return h >= lo && h <= hi;
    }),
  };
}
