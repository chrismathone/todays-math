import { escapeHtml } from "../render/markdown";

/**
 * 책등의 세로 글 — 미리보기와 PDF 가 이 함수 하나를 쓴다.
 *
 * 세운 글(한 글자씩 세움)에서 붙어 있는 영문 · 숫자 · 기호 묶음은 이렇게 둔다(원장님 지적 2026-12-21 «중2 의 2 위치»):
 * - 1자 — 1em 칸 하나의 가운데
 * - 2 ~ 3자 — 1em 칸 하나에 가로로 모으고 폭만 줄인다(높이는 한 글자)
 * - 4자 이상 — 한 칸에 넣으면 읽을 수 없을 만큼 줄어든다. 묶음째 눕혀 위 → 아래로 쓴다(`M2-1·B` · `2026`)
 * - 빈칸 — 세운 글의 빈칸은 한 글자만큼 벌어진다. 좁은 틈(0.3em) 하나로 바꾼다
 *
 * CSS `text-combine-upright: all` 은 쓰지 않는다 — 제품 조판기와 같은 Chromium 에서 앞뒤 글에 따라 숫자가 칸 가운데에서
 * 0.1 ~ 0.2em 옆으로 밀렸다(시안 `textbook-spine-hifi-20261221.html` «H1 확정판»의 견줌 그림). 1em 칸을 직접 짠다.
 */
export const UPRIGHT_CELL_MAX_CHARS = 3;

/** 붙어 있는 영문 · 숫자 · 기호 묶음 */
const GROUP = /[0-9A-Za-z\-./·:+%#&()]+/g;
/** 칸에 넣을 때 폭 — 이 안에 들도록 줄인다(em) */
const CELL_FIT_EM = 0.9;

/** Noto Sans KR 굵게의 글자 폭 어림(em) — 칸을 얼마나 줄일지 정하는 데만 쓴다 */
export function asciiWidthEm(ch: string): number {
  if (/[0-9]/.test(ch)) return 0.58;
  if (/[A-Z]/.test(ch)) return 0.66;
  if (/[a-z]/.test(ch)) return 0.54;
  if (ch === "·") return 0.28;
  if (ch === "-") return 0.36;
  if (ch === ".") return 0.26;
  return 0.5;
}

export type VerticalSegment =
  | { kind: "text"; text: string }
  | { kind: "cell"; text: string; scale: number }
  | { kind: "sideways"; text: string }
  | { kind: "gap" };

function pushPlain(out: VerticalSegment[], text: string) {
  for (const piece of text.split(/(\s+)/)) {
    if (!piece) continue;
    if (/^\s+$/.test(piece)) {
      if (out.at(-1)?.kind !== "gap") out.push({ kind: "gap" });
    } else out.push({ kind: "text", text: piece });
  }
}

/** 세운 글을 칸 · 눕힘 · 틈 · 글로 나눈다 */
export function segmentUprightText(text: string): VerticalSegment[] {
  const out: VerticalSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(GROUP)) {
    pushPlain(out, text.slice(last, match.index));
    const group = match[0];
    const chars = [...group];
    if (chars.length <= UPRIGHT_CELL_MAX_CHARS) {
      const width = chars.reduce((sum, ch) => sum + asciiWidthEm(ch), 0);
      const scale = Math.min(1, Number((CELL_FIT_EM / width).toFixed(3)));
      out.push({ kind: "cell", text: group, scale });
    } else out.push({ kind: "sideways", text: group });
    last = match.index + group.length;
  }
  pushPlain(out, text.slice(last));
  return out;
}

/** `.tb-bind-v` 안에 넣을 HTML — 원고 글은 늘 이스케이프한다 */
export function verticalTextHtml(
  text: string,
  direction: "sideways" | "upright",
): string {
  if (direction === "sideways") return escapeHtml(text);
  return segmentUprightText(text)
    .map((segment) => {
      switch (segment.kind) {
        case "text":
          return escapeHtml(segment.text);
        case "gap":
          return '<span class="tb-bind-gap"></span>';
        case "sideways":
          return `<span class="tb-bind-side">${escapeHtml(segment.text)}</span>`;
        case "cell":
          return `<span class="tb-bind-cell"><span${segment.scale < 1 ? ` style="transform:scaleX(${segment.scale})"` : ""}>${escapeHtml(segment.text)}</span></span>`;
      }
    })
    .join("");
}

/** 글줄의 세로 길이(em) 어림 — 책등 길이 안에 들도록 글자 크기를 정할 때 */
export function verticalLengthEm(
  text: string,
  direction: "sideways" | "upright",
): number {
  if (direction === "upright")
    return segmentUprightText(text).reduce((sum, segment) => {
      if (segment.kind === "gap") return sum + 0.3;
      if (segment.kind === "cell") return sum + 1;
      if (segment.kind === "sideways")
        return (
          sum + [...segment.text].reduce((s, ch) => s + asciiWidthEm(ch), 0)
        );
      return sum + [...segment.text].length;
    }, 0);
  return [...text].reduce(
    (sum, ch) =>
      sum +
      (/\s/.test(ch) ? 0.3 : /[\x21-\x7e·]/.test(ch) ? asciiWidthEm(ch) : 1),
    0,
  );
}
