/**
 * 스캔 그림 다시 그리기의 **기계 문** — 사람 눈(그린 쪽 · 검수 쪽) 앞에서 거른다. 눈을 대신하지 않는다.
 *
 *   npx tsx scripts/qa/scan-redraw/gate.ts <묶음 폴더 | 시범 폴더> [문항 코드…]   → <폴더>/gate.jsonl + 표
 *
 * 그림마다 다섯을 본다(지시서 §5 · 엄한 판정 기준 §1):
 *   ① 엔진 재현  `f<n>.final.json` 을 strict 로 다시 그려 `f<n>.svg` 와 바이트가 같다 — 손으로 고친 SVG 는 못 지난다.
 *   ② 요청문 글  요청문의 label · text · headers · rows … 글이 지면 라벨에 다 있다(`$` · 빈칸을 걷고 견줌).
 *   ③ 조판 안 된 기호  조판하지 못해 글자로 찍힌 라벨에 `^ _ \ { } $` 가 남았다(첨자가 납작해지는 자리).
 *   ④ 굵은 글씨  MathJax 굵은 글리프 · `font-weight` 600 이상(초등 엔진 습관 — 원본은 보통 굵기).
 *   ⑤ 닿음  라벨 글자에서 «보이는 다른 잉크(선 · 다른 라벨)» · 그림 테두리까지의 틈이 `TOUCH_EM` 보다 좁다.
 *      화소로 잰다: 원래 렌더와 «그 라벨만 빨강» 렌더의 차이가 그 라벨의 글자다. 다른 잉크는 빨강 렌더에서 읽는다 —
 *      그래서 그 라벨의 halo 가 지운 자기 치수선은 잉크가 아니고(halo 폭이 곧 틈), 옅은 칠(#e6e6e6 바탕)도 아니다.
 *      모서리 이음 조각(`corner-join`)은 잉크로 세지 않는다(`withoutCornerJoins`).
 * 못 잡는 것: 치수 호가 부풀어 변을 떠남(기하) · 원본과 다른 꼴(점선 ↔ 실선 · 글자 크기) — 사람 눈의 일이다.
 *
 * **글로 옮김**(`f<n>.text.md` — 묶음 폴더의 `batch.json` 이 있을 때)은 그 글을 본문에 넣은 결과(`composeTextConversion`)를
 * **제품 렌더 경로**(`parseProblemContent` + `layoutQuotedBoxes` → `MarkdownRenderer`, 지면 · 미리보기가 같이 쓴다)로
 * HTML 까지 그려 본다(첫 묶음 검수 2026-12-17 — 세 장이 지면에서 깨졌다):
 *   ⑥ 날 표기  상자 표기(`<보기>` · `<상자>` · `</보기>` …)가 보이는 글자로 남았다.
 *   ⑦ 줄 합쳐짐  글 상자의 줄(제목 · 단위 · 수 줄 · ㄱ ~ ㄹ 줄)이 제 문단으로 서지 않고 다른 줄과 한 문단이 됐다.
 *
 * 읽기만 한다(DB · 공용 버킷 · `public/` 에 안 쓴다).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";

import { MarkdownRenderer } from "../../../src/components/math/MarkdownRenderer";
import { renderFigureSpec } from "../../../src/lib/figure/renderFigureSpec";
import { layoutQuotedBoxes } from "../../../src/lib/math/boxLayout";
import { parseProblemContent } from "../../../src/lib/problem/parseProblemContent";

import { fileSha256, readBatch, readJsonl, sha256Of } from "./batchFormat";
import { composeTextConversion, textBoxLines } from "./textConversion";

/**
 * 닿음의 문턱 둘 — 시범 129장(SVG 가 선 것)으로 맞췄다(보고서 2단계 절 «기계 문의 문턱»).
 *   · 어느 방향이든 `TOUCH_EM` 보다 좁으면 닿음 — 0 ~ 0.06em 은 눈으로 봐도 전부 선이 글자를 지나거나 붙었다.
 *   · **같은 줄(가로)** 의 틈이 `ROW_TOUCH_EM` 보다 좁아도 닿음 — 리드가 짚은 «2x−y»(0.119em, 오른쪽 변)가 여기다.
 *     세로로 0.12 ~ 0.14em 떨어진 것(수직선 눈금 숫자 · 꼭짓점 이름)은 엔진의 보통 간격이라 막지 않고 «가까움»으로만 적는다.
 */
export const TOUCH_EM = 0.1;
export const ROW_TOUCH_EM = 0.15;
export const NEAR_EM = 0.15;
/** 화소 / 그림 단위 — 라벨 글꼴 16.8 단위면 1em ≈ 134 화소. */
const SCALE = 8;

// ── 라벨 찾기 ────────────────────────────────────────────────────────────────
// `svgLabels()`(공용)와 같은 두 꼴을 읽되, 자리를 칠하려면 **문자열 구간**이 필요해 여기서 따로 센다.
// 비어 있는 `<text … />`(표의 빈 칸)는 라벨이 아니다 — 닫는 꼴을 먼저 가른다.

export interface LabelSpan {
  text: string;
  fontSize: number;
  start: number;
  end: number;
  kind: "typeset" | "text";
}

function attr(tag: string, name: string): string | null {
  const m = new RegExp(`\\b${name}="([^"]*)"`).exec(tag);
  return m ? m[1]! : null;
}

const unescapeXml = (v: string) =>
  v
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

function groupEnd(svg: string, start: number): number {
  let depth = 0;
  let i = start;
  while (i < svg.length) {
    const open = svg.indexOf("<g", i);
    const close = svg.indexOf("</g>", i);
    if (close < 0) return svg.length;
    if (open >= 0 && open < close) {
      depth += 1;
      i = open + 2;
    } else {
      depth -= 1;
      i = close + 4;
      if (depth === 0) return i;
    }
  }
  return svg.length;
}

export function labelSpans(svg: string): LabelSpan[] {
  const out: LabelSpan[] = [];
  for (const m of svg.matchAll(/<g\s+data-label="([^"]*)"([^>]*)>/g)) {
    const start = m.index!;
    out.push({
      text: unescapeXml(m[1]!),
      fontSize: Number(attr(m[2]!, "data-fs") ?? 0),
      start,
      end: groupEnd(svg, start),
      kind: "typeset",
    });
  }
  for (const m of svg.matchAll(/<text\b([^>]*?)(\/?)>/g)) {
    if (m[2] === "/") continue;
    const start = m.index!;
    const close = svg.indexOf("</text>", start);
    if (close < 0) continue;
    const inner = svg.slice(start + m[0].length, close);
    const raw = attr(m[1]!, "data-mj");
    const text = unescapeXml(raw ?? inner.replace(/<[^>]+>/g, "")).trim();
    if (!text) continue;
    out.push({
      text,
      fontSize: Number(attr(m[1]!, "font-size") ?? 0),
      start,
      end: close + "</text>".length,
      kind: "text",
    });
  }
  return out;
}

// ── 글로 보는 셋 ─────────────────────────────────────────────────────────────

/** 수학 굵은 글리프 — 굵은 라틴 · 굵은 기울임 라틴 · 굵은 그리스 · 굵은 기울임 그리스 · 굵은 숫자(보통 기울임 1D434… 는 아니다). */
const BOLD_RANGES: Array<[number, number]> = [
  [0x1d400, 0x1d433],
  [0x1d468, 0x1d49b],
  [0x1d6a8, 0x1d6e1],
  [0x1d71c, 0x1d755],
  [0x1d7ce, 0x1d7d7],
];
const hasBoldGlyph = (body: string) =>
  [...body.matchAll(/data-c="([0-9A-Fa-f]+)"/g)].some((m) => {
    const c = parseInt(m[1]!, 16);
    return BOLD_RANGES.some(([lo, hi]) => c >= lo && c <= hi);
  });

export function boldLabels(svg: string): string[] {
  const out: string[] = [];
  for (const span of labelSpans(svg)) {
    const body = svg.slice(span.start, span.end);
    const weight = Number(
      attr(body.slice(0, body.indexOf(">") + 1), "font-weight") ?? 400,
    );
    if (
      (span.kind === "text" && weight >= 600) ||
      (span.kind === "typeset" && hasBoldGlyph(body))
    )
      out.push(span.text);
  }
  return out;
}

export function untypesetMarks(svg: string): string[] {
  return labelSpans(svg)
    .filter((span) => span.kind === "text" && /[\\^_{}$]/.test(span.text))
    .map((span) => span.text);
}

const TEXT_KEYS = new Set([
  "label",
  "text",
  "title",
  "caption",
  "xLabel",
  "yLabel",
  "xTitle",
  "yTitle",
  "unit",
]);
const LIST_KEYS = new Set(["headers", "rows", "labels", "cells"]);

/** 요청문에서 «지면에 글자로 나가야 하는» 글을 모은다. */
export function requestTexts(request: unknown): string[] {
  const out: string[] = [];
  const walk = (value: unknown, key: string | null, inList: boolean) => {
    if (typeof value === "string") {
      if ((key && TEXT_KEYS.has(key)) || inList) out.push(value);
      return;
    }
    if (Array.isArray(value)) {
      for (const v of value)
        walk(v, key, inList || (key !== null && LIST_KEYS.has(key)));
      return;
    }
    if (value && typeof value === "object") {
      // 입체 measures 의 label 은 글이 아니라 값 자리("on" | "leader") — 글은 text 에 있다.
      const o = value as Record<string, unknown>;
      const labelIsMode =
        typeof o.text === "string" && (o.label === "on" || o.label === "leader");
      for (const [k, v] of Object.entries(o)) {
        if (labelIsMode && k === "label") continue;
        walk(v, k, false);
      }
    }
  };
  walk(request, null, false);
  return out;
}

const norm = (text: string) =>
  text.replace(/\\[,;:! ]/g, "").replace(/[$\s{}]/g, "");

export function missingRequestTexts(request: unknown, svg: string): string[] {
  const have = labelSpans(svg).map((span) => norm(span.text));
  const joined = have.join("");
  const missing: string[] = [];
  for (const text of requestTexts(request)) {
    const want = norm(text);
    if (!want) continue;
    if (!have.includes(want) && !joined.includes(want)) missing.push(text);
  }
  return missing;
}

// ── 화소로 재는 하나 ─────────────────────────────────────────────────────────

const isQuiet = (v: string) =>
  /^(none|#fff|#ffffff|white|transparent)$/i.test(v.trim());

function paintRed(segment: string, kind: LabelSpan["kind"]): string {
  let out = segment
    .replace(/\bfill="([^"]*)"/g, (m, v: string) =>
      isQuiet(v) ? m : 'fill="#ff0000"',
    )
    .replace(/\bstroke="([^"]*)"/g, (m, v: string) =>
      isQuiet(v) ? m : 'stroke="#ff0000"',
    );
  if (kind === "text" && !/^<text\b[^>]*\bfill=/.test(out))
    out = out.replace(/^<text\b/, '<text fill="#ff0000"');
  return out;
}

async function rgb(
  svg: string,
): Promise<{ data: Buffer; width: number; height: number }> {
  const { data, info } = await sharp(Buffer.from(svg), { density: 72 * SCALE })
    .flatten({ background: "#ffffff" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** 1차원 제곱 거리 변환(Felzenszwalb) — 칸 안 화소에서 가장 가까운 «켜진» 화소까지. */
function edt1d(
  f: Float64Array,
  n: number,
  d: Float64Array,
  v: Int32Array,
  z: Float64Array,
) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q += 1) {
    if (f[q] === Infinity) continue;
    if (f[v[k]!] === Infinity) {
      v[k] = q;
      continue;
    }
    let s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    while (s <= z[k]!) {
      k -= 1;
      s = (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) / (2 * q - 2 * v[k]!);
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q += 1) {
    while (z[k + 1]! < q) k += 1;
    const dq = q - v[k]!;
    d[q] = f[v[k]!] === Infinity ? Infinity : dq * dq + f[v[k]!]!;
  }
}

function distanceTo(mask: Uint8Array, w: number, h: number): Float64Array {
  const grid = new Float64Array(w * h);
  for (let i = 0; i < w * h; i += 1) grid[i] = mask[i] ? 0 : Infinity;
  const n = Math.max(w, h);
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < w; x += 1) {
    for (let y = 0; y < h; y += 1) f[y] = grid[y * w + x]!;
    edt1d(f, h, d, v, z);
    for (let y = 0; y < h; y += 1) grid[y * w + x] = d[y]!;
  }
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) f[x] = grid[y * w + x]!;
    edt1d(f, w, d, v, z);
    for (let x = 0; x < w; x += 1) grid[y * w + x] = d[x]!;
  }
  return grid;
}

export interface Clearance {
  text: string;
  /** 다른 잉크(선 · 다른 라벨)까지의 틈(em). 둘레 1.5em 안에 없으면 Infinity */
  inkEm: number;
  /** 같은 화소 줄 안에서 잰 가로 틈(em) — 글자 옆에 붙은 선 · 라벨 */
  rowEm: number;
  /** 그림 테두리까지의 틈(em) */
  edgeEm: number;
  /** 그 라벨의 글자 화소 수 — 0 이면 글자가 지면에 안 찍혔다 */
  pixels: number;
}

/**
 * 모서리 이음 조각(엔진 `data-figure-role="corner-join"` — 같은 색 실선 변이 만나는 꼭짓점의 틈을 메우는 칠)을 걷는다.
 * 닿음은 이것을 빼고 잰다(2026-12-18 리드 결정): 엔진의 라벨 자리 고르기도 이음을 모른 채 변의 선으로 자리를 잡으므로,
 * 기계 문도 같은 잣대로 잰다. 이음을 넣고 재면 꼭짓점 이름 248장이 «닿음»으로 갈려 이미 받은 자리가 다 풀린다.
 * 변 자체 · 다른 라벨 · 테두리는 그대로 잰다.
 */
export function withoutCornerJoins(svg: string): string {
  return svg.replace(
    /\n?[ \t]*<path\b[^<>]*\bdata-figure-role="corner-join"[^<>]*\/>/g,
    "",
  );
}

export async function labelClearances(input: string): Promise<Clearance[]> {
  const svg = withoutCornerJoins(input);
  const spans = labelSpans(svg);
  if (spans.length === 0) return [];
  const base = await rgb(svg);
  const { width: W, height: H } = base;
  const out: Clearance[] = [];
  for (const span of spans) {
    const red = await rgb(
      svg.slice(0, span.start) +
        paintRed(svg.slice(span.start, span.end), span.kind) +
        svg.slice(span.end),
    );
    const emPx = (span.fontSize || 16.8) * SCALE;
    // 그 라벨의 글자: 빨강 렌더에서 붉고, 원래 렌더보다 R 이 60 넘게 높다
    let x0 = W,
      y0 = H,
      x1 = -1,
      y1 = -1,
      pixels = 0;
    let edge = Infinity;
    const isLabel = new Uint8Array(W * H);
    for (let y = 0; y < H; y += 1)
      for (let x = 0; x < W; x += 1) {
        const i = y * W + x;
        const r = red.data[i * 3]!,
          g = red.data[i * 3 + 1]!,
          b = red.data[i * 3 + 2]!;
        if (r - base.data[i * 3]! > 60 && r - Math.max(g, b) > 60) {
          isLabel[i] = 1;
          pixels += 1;
          if (x < x0) x0 = x;
          if (y < y0) y0 = y;
          if (x > x1) x1 = x;
          if (y > y1) y1 = y;
          edge = Math.min(edge, x, y, W - 1 - x, H - 1 - y);
        }
      }
    if (pixels === 0) {
      out.push({
        text: span.text,
        inkEm: NaN,
        rowEm: NaN,
        edgeEm: NaN,
        pixels: 0,
      });
      continue;
    }
    const margin = Math.ceil(1.5 * emPx);
    const wx0 = Math.max(0, x0 - margin),
      wy0 = Math.max(0, y0 - margin);
    const wx1 = Math.min(W - 1, x1 + margin),
      wy1 = Math.min(H - 1, y1 + margin);
    const w = wx1 - wx0 + 1,
      h = wy1 - wy0 + 1;
    const local = new Uint8Array(w * h);
    for (let y = 0; y < h; y += 1)
      for (let x = 0; x < w; x += 1)
        local[y * w + x] = isLabel[(y + wy0) * W + (x + wx0)]!;
    const dist = distanceTo(local, w, h);
    let best = Infinity;
    let rowBest = Infinity;
    for (let y = 0; y < h; y += 1) {
      let lastLabel = -Infinity;
      let lastInk = -Infinity;
      for (let x = 0; x < w; x += 1) {
        const i = (y + wy0) * W + (x + wx0);
        if (isLabel[i]) {
          rowBest = Math.min(rowBest, x - lastInk - 1);
          lastLabel = x;
          continue;
        }
        const r = red.data[i * 3]!,
          g = red.data[i * 3 + 1]!,
          b = red.data[i * 3 + 2]!;
        if (0.299 * r + 0.587 * g + 0.114 * b < 140) {
          best = Math.min(best, dist[y * w + x]!);
          rowBest = Math.min(rowBest, x - lastLabel - 1);
          lastInk = x;
        }
      }
    }
    out.push({
      text: span.text,
      inkEm: best === Infinity ? Infinity : (Math.sqrt(best) - 1) / emPx,
      rowEm: rowBest === Infinity ? Infinity : rowBest / emPx,
      edgeEm: edge / emPx,
      pixels,
    });
  }
  return out;
}

// ── 글로 옮김 — 제품 렌더 경로로 그려 본다 ──────────────────────────────────────

const LITERAL_BOX_TAG = /<\/?\s*(보기|조건|상자|나열|나란히)[^<>\n]*>/g;
/** 견줄 때의 글 — 마크다운 escape(`1\.`) · 빈칸(전각 포함)만 걷는다. */
const plain = (text: string) =>
  text
    .replace(/\\(?=[!-/:-@[-`{-~])/g, "")
    .replace(/[\s\u3000]+/g, " ")
    .trim();

/** 지면에 보이는 글 — 제품 렌더러로 그려 태그를 걷는다. */
function visibleText(markdown: string): string {
  return renderToStaticMarkup(
    createElement(MarkdownRenderer, { content: markdown }),
  )
    .replace(/<annotation\b[\s\S]*?<\/annotation>/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");
}

const tagsOf = (visible: string): string[] =>
  [...visible.matchAll(LITERAL_BOX_TAG)].map((m) => m[0]);

/**
 * 본문 하나를 지면처럼 그려 ⑥ 날 표기 · ⑦ 줄 합쳐짐을 센다.
 * `boxLines` — 제 문단으로 서야 하는 글 상자의 줄(`textBoxLines`).
 */
export function textBoxRenderFlags(
  content: string,
  boxLines: readonly string[],
  original?: string,
): { literal: string[]; merged: string[] } {
  const markdown = parseProblemContent(layoutQuotedBoxes(content)).question;
  // 날 표기는 «상자에서 새로 샌 것»만 센다 — 발문의 «다음을 <보기>에서 고르시오»처럼 원래 본문에
  // 보이던 표기는 그 수만큼 뺀다(b0005 J10503-A62 가 이것으로 거짓 걸림, 12-18).
  const expected = new Map<string, number>();
  if (original !== undefined)
    for (const tag of tagsOf(
      visibleText(parseProblemContent(layoutQuotedBoxes(original)).question),
    ))
      expected.set(tag, (expected.get(tag) ?? 0) + 1);
  const literal: string[] = [];
  for (const tag of tagsOf(visibleText(markdown))) {
    const left = expected.get(tag) ?? 0;
    if (left > 0) expected.set(tag, left - 1);
    else if (!literal.includes(tag)) literal.push(tag);
  }
  // 문단 = 빈 줄(인용 안의 빈 `>` 줄 포함)로 갈린 덩어리. 렌더러는 문단 안의 줄바꿈을 빈칸으로 잇는다.
  const paragraphs = new Set(
    markdown.split(/\n[ \t]*>?[ \t]*\n/).map((block) =>
      plain(
        block
          .split("\n")
          .map((line) => line.replace(/^[ \t]*>[ \t]?/, ""))
          .join(" "),
      ),
    ),
  );
  const merged = boxLines.filter((line) => !paragraphs.has(plain(line)));
  return { literal, merged };
}

/** 글로 옮김 한 문항 — 본문에 넣고 ⑥ ⑦ 을 본다. 넣지 못하면 그 까닭이 곧 걸림이다. */
export function gateTextConversion(
  content: string,
  figureCount: number,
  choiceFigureIndex: readonly number[],
  texts: ReadonlyMap<number, string>,
): { flags: string[]; literal: string[]; merged: string[] } {
  const converted = composeTextConversion(
    content,
    figureCount,
    choiceFigureIndex,
    texts,
  );
  if (!converted.ok)
    return {
      flags: [`글로 옮김을 본문에 못 넣는다: ${converted.why}`],
      literal: [],
      merged: [],
    };
  const lines = [...texts.values()].flatMap((text) => {
    const box = textBoxLines(text);
    return box.ok ? box.lines : [];
  });
  const { literal, merged } = textBoxRenderFlags(
    converted.content,
    lines,
    content,
  );
  const flags: string[] = [];
  if (literal.length) flags.push("글로 옮김: 날 표기가 글자로");
  if (merged.length) flags.push("글로 옮김: 줄이 합쳐짐");
  return { flags, literal, merged };
}

// ── 한 장 · 한 폴더 ──────────────────────────────────────────────────────────

export interface GateResult {
  code: string;
  n: number;
  sha256: string | null;
  /** 막는 까닭(하나라도 있으면 «기계 문 걸림») */
  flags: string[];
  touching: Array<{
    text: string;
    what: "잉크" | "같은 줄" | "테두리";
    em: number;
  }>;
  /** 막지 않는다 — 틈이 TOUCH_EM ~ NEAR_EM 인 라벨(눈으로 보라) */
  near: Array<{ text: string; em: number }>;
  bold: string[];
  untypeset: string[];
  missing: string[];
  /** 글로 옮김 — 보이는 글자로 남은 상자 표기 */
  literal?: string[];
  /** 글로 옮김 — 제 문단으로 서지 않은 상자 줄 */
  merged?: string[];
}

export async function gateFigure(
  dir: string,
  code: string,
  n: number,
): Promise<GateResult> {
  const base = path.join(dir, "items", code);
  const svgFile = path.join(base, `f${n}.svg`);
  const finalFile = path.join(base, `f${n}.final.json`);
  const requestFile = path.join(base, `f${n}.json`);
  const errFile = path.join(base, `f${n}.error.txt`);
  const result: GateResult = {
    code,
    n,
    sha256: null,
    flags: [],
    touching: [],
    near: [],
    bold: [],
    untypeset: [],
    missing: [],
  };
  if (
    !existsSync(svgFile) ||
    (existsSync(errFile) && readFileSync(errFile, "utf8").trim())
  ) {
    result.flags.push("strict 렌더 실패");
    return result;
  }
  const svg = readFileSync(svgFile, "utf8");
  result.sha256 = sha256Of(svg);
  if (!existsSync(finalFile)) result.flags.push("엔진 재현: final.json 없음");
  else {
    const again = await renderFigureSpec(
      JSON.parse(readFileSync(finalFile, "utf8")),
      { strict: true },
    );
    if (!again.ok) result.flags.push("엔진 재현: strict 거절");
    else if (sha256Of(again.svg) !== result.sha256)
      result.flags.push("엔진 재현: 바이트가 다르다");
  }
  if (existsSync(requestFile)) {
    result.missing = missingRequestTexts(
      JSON.parse(readFileSync(requestFile, "utf8")),
      svg,
    );
    if (result.missing.length) result.flags.push("요청문 글이 지면에 없다");
  }
  result.untypeset = untypesetMarks(svg);
  if (result.untypeset.length) result.flags.push("조판 안 된 기호");
  result.bold = boldLabels(svg);
  if (result.bold.length) result.flags.push("굵은 글씨");
  for (const c of await labelClearances(svg)) {
    if (c.pixels === 0) {
      result.flags.push("글자가 안 찍힌 라벨");
      continue;
    }
    if (c.inkEm < TOUCH_EM)
      result.touching.push({ text: c.text, what: "잉크", em: round(c.inkEm) });
    else if (c.rowEm < ROW_TOUCH_EM)
      result.touching.push({
        text: c.text,
        what: "같은 줄",
        em: round(c.rowEm),
      });
    else if (c.inkEm < NEAR_EM)
      result.near.push({ text: c.text, em: round(c.inkEm) });
    if (c.edgeEm < TOUCH_EM)
      result.touching.push({
        text: c.text,
        what: "테두리",
        em: round(c.edgeEm),
      });
  }
  if (result.touching.some((t) => t.what !== "테두리"))
    result.flags.push("라벨이 선 · 라벨에 닿음");
  if (result.touching.some((t) => t.what === "테두리"))
    result.flags.push("라벨이 테두리에 닿음");
  return result;
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/**
 * gate.jsonl 을 다시 쓸 줄 — 이번에 돌린 코드의 줄만 새 줄로 바꾸고, 나머지 코드의 줄은 그대로 둔다.
 * 일부 코드만 돌려도 파일을 통째로 덮으면 다른 문항의 «걸림 없음» 줄이 사라져, 싣는 도구 · 판정 도구가 그 문항을
 * «기계 문 없음»으로 읽는다(재작도 4 검수 — gate.ts 가 gate.jsonl 을 통째로 덮었다).
 */
export function mergeGateLines(
  existing: readonly GateResult[],
  fresh: readonly GateResult[],
  codes: readonly string[],
): GateResult[] {
  const rerun = new Set(codes);
  return [...existing.filter((line) => !rerun.has(line.code)), ...fresh];
}

async function main() {
  const [dir, ...only] = process.argv.slice(2);
  if (!dir) throw new Error("사용: gate.ts <묶음 폴더> [문항 코드…]");
  const codes = only.length
    ? only
    : readdirSync(path.join(dir, "items")).sort();
  const lines: GateResult[] = [];
  for (const code of codes) {
    const files = readdirSync(path.join(dir, "items", code)).filter((f) =>
      /^f\d+\.json$/.test(f),
    );
    for (const file of files.sort()) {
      const n = Number(/^f(\d+)\.json$/.exec(file)![1]);
      const r = await gateFigure(dir, code, n);
      lines.push(r);
      console.log(
        `${r.flags.length ? "✗" : "✓"} ${code} f${n}${r.flags.length ? "  " + r.flags.join(" · ") : ""}`,
      );
    }
  }
  // 글로 옮김 — 묶음 폴더(batch.json)만. 문항마다 글 상자를 다 넣은 본문을 한 번 그린다.
  if (existsSync(path.join(dir, "batch.json"))) {
    for (const item of readBatch(dir).items) {
      if (!codes.includes(item.problemCode)) continue;
      const base = path.join(dir, "items", item.problemCode);
      const texts = new Map<number, string>();
      for (let n = 0; n < item.figureUrls.length; n += 1) {
        const file = path.join(base, `f${n}.text.md`);
        if (existsSync(file)) texts.set(n, readFileSync(file, "utf8"));
      }
      if (!texts.size) continue;
      const r = gateTextConversion(
        item.content,
        item.figureUrls.length,
        item.choiceFigureIndex,
        texts,
      );
      for (const n of texts.keys()) {
        lines.push({
          code: item.problemCode,
          n,
          sha256: fileSha256(path.join(base, `f${n}.text.md`)),
          flags: r.flags,
          touching: [],
          near: [],
          bold: [],
          untypeset: [],
          missing: [],
          literal: r.literal,
          merged: r.merged,
        });
        console.log(
          `${r.flags.length ? "✗" : "✓"} ${item.problemCode} f${n} (글로 옮김)${r.flags.length ? "  " + r.flags.join(" · ") : ""}`,
        );
      }
    }
  }
  const gateFile = path.join(dir, "gate.jsonl");
  const kept = mergeGateLines(readJsonl<GateResult>(gateFile), lines, codes);
  writeFileSync(gateFile, kept.map((l) => JSON.stringify(l)).join("\n") + "\n");
  console.log(
    `gate.jsonl — 이번에 돌린 ${codes.length}문항의 줄만 바꿈(남은 줄 ${kept.length - lines.length})`,
  );
  const tally = new Map<string, number>();
  for (const l of lines)
    for (const f of new Set(l.flags)) tally.set(f, (tally.get(f) ?? 0) + 1);
  console.log(
    `\n그림 ${lines.length} · 걸림 ${lines.filter((l) => l.flags.length).length}`,
  );
  for (const [f, c] of [...tally].sort((a, b) => b[1] - a[1]))
    console.log(`  ${c}  ${f}`);
}

if (process.argv[1] && /scan-redraw[\\/]gate\.ts$/.test(process.argv[1]))
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
