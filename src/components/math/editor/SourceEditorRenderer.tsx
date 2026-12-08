/* Source: D:/mathg-gen/src/components/math/MarkdownRenderer.tsx. Editor-scoped adapter. */
import React from "react";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import rehypeRaw from "rehype-raw";
import {
  parseBoxHeader,
  SIDE_BY_SIDE_LABEL,
  type BoxColumns,
} from "@/lib/math/boxHeader";
import { layoutQuotedBoxes, type FigureRect } from "@/lib/math/boxLayout";
import { parseImageTitle, wrapBareConditionBoxes } from "./textPreprocess";
import { renderKatexSafe } from "./katexRender";
import { splitMathSegments } from "./mathSegments";
import { repairEditorSource } from "./sourceRepair";
import {
  groupFigureRows,
  assignBoxesByReadingOrder,
  type FigBox,
} from "./figureLayout";
import { SourceFigureSvg } from "./SourceFigureSvg";
import { remarkNegationEmphasis } from "../remarkNativeContent";

const REMARK_PLUGINS = [remarkGfm, remarkBreaks];
/** 발문 부정어의 굵은 밑줄 — 지면(`MarkdownRenderer`)과 같은 플러그인 · 같은 규칙(상자 · 보기 줄은 건너뛴다) */
const REMARK_PLUGINS_NEGATION = [...REMARK_PLUGINS, remarkNegationEmphasis];

/**
 * Korean math content renderer.
 *
 * Ported pattern-for-pattern from F:\mathlab\src\components\math\MathRenderer.tsx —
 * that component has been hardened against years of real workbook content
 * (모의평가, 학평, 수능, 내신). Specifically:
 *
 *  - **Pipeline**: remark-gfm → remark-math → remark-breaks → rehype-raw →
 *    rehype-katex (strict:false). Order matters: gfm before math so table
 *    pipes don't get treated as math delimiters; breaks last on the remark
 *    side so we honor single-line newlines from the model.
 *  - **`<보기>` cols grid**: blockquote whose first non-empty line contains
 *    `<보기>` or `<보기:cols=N>` is rendered as a bordered card. Items
 *    after the header are arranged in `cols`-many columns. With no marker,
 *    a single column is used (preserves legacy 다단계 계산식 blockquotes).
 *  - **`[그림N]` SVG injection**: if a `diagramSvgs` array is supplied, the
 *    markdown placeholders `[그림1]`, `[그림2]`, etc. are replaced with the
 *    actual SVG. `[그림]` (no number) consumes the list sequentially.
 *  - **`[한글 설명]` → placeholder pill**: bare bracketed Korean text becomes
 *    a dashed-border pill so the AI's diagram descriptions still convey
 *    intent even when no SVG is provided. Math intervals like `[-2, 4]`
 *    and 보기 markers `[ㄱ]` are excluded by the regex guards.
 *  - **Image `width` / `align`**: markdown image titles like
 *    `![alt](url "50% center")` are parsed by `parseImageTitle` (already
 *    in `textPreprocess.ts`) to set width and float/center alignment.
 *
 * The component used to live at root `components/MarkdownRenderer.tsx` and
 * only handled `\lim → \lim\limits`. This rewrite supersedes that — keep
 * the import path stable for legacy callers.
 */

export interface DiagramSvgItem {
  svg: string;
  /** Optional label rendered on hover; currently unused. */
  label?: string;
  align?: "left" | "center" | "right";
  size?: "small" | "medium" | "large" | "full";
  /** full-page bbox [yMin,xMin,yMax,xMax] (0–1000) — 위치 기반 행 배치(Stage 1c)용. */
  box?: [number, number, number, number];
}

/**
 * 5지선다 보기 grid layout (rows × cols). 명명 = 원본 시각 매핑:
 *   - "auto": maxLen 휴리스틱 (default — ≤25 chars → 2 cols, else 1)
 *   - "1x5":  1 행 × 5 열 (가로)
 *   - "2x3":  2 행 × 3 열 (3+2 split)
 *   - "3x2":  3 행 × 2 열 (2+2+1 split)
 *   - "5x1":  5 행 × 1 열 (세로)
 *
 * tall LaTeX (cases/matrix/aligned) 검출 시 layout 무관하게 5x1 강제 (cramped 회피).
 * Phase #7 사용자 보고 — OCRProblem.choicesLayout 에서 전달.
 */
export type ChoicesLayoutHint = "auto" | "1x5" | "2x3" | "3x2" | "5x1";

export interface MarkdownRendererProps {
  content: string;
  className?: string;
  /** Render as inline `<span>` rather than block `<div>` (for blank templates etc.). */
  inline?: boolean;
  /** SVG strings that will replace `[그림N]` placeholders in content. */
  diagramSvgs?: DiagramSvgItem[];
  /**
   * 사용자 결정 (2026-05-27): SVG 없는 [그림N] 자리를 *크롭 이미지* 로 대체.
   * 우선순위 — diagramSvgs[idx] 가 있으면 그것, 없으면 imageCrops[idx] 의 src 를
   * `<img>` 로 inline. 둘 다 없으면 [그림N] placeholder 그대로 유지.
   *
   * indexing 은 `[그림N]` 의 N (1-indexed) → 배열 idx (0-indexed) 변환.
   */
  imageCrops?: Array<{
    src: string;
    label?: string;
    /** full-page bbox [yMin,xMin,yMax,xMax] (0–1000) — 위치 기반 행 배치(Stage 1c)용. */
    box?: [number, number, number, number];
  }>;
  /**
   * Phase B — 모든 figure(크롭+inline svg)의 full-page box (reading order).
   * 주어지면 placeholder 에 *읽기 순서* 로 매칭(assignBoxesByReadingOrder) →
   * inline svg 도형도 위치 획득. OCRProblem.figures 에서 전달.
   */
  figures?: ReadonlyArray<{ box: [number, number, number, number] }>;
  /**
   * Phase #7: 원본 보기 배치 hint. OCR 모델이 인식한 grid 를 그대로 렌더.
   * 기본 "auto" — 옵션 길이 기반 자동 결정. tall LaTeX 검출 시 5x1 강제 override.
   */
  choicesLayout?: ChoicesLayoutHint;
  onFigureClick?: (index: number) => void;
  isFigureEditable?: (index: number) => boolean;
  /** Lossless math/figure metadata for the visual document editor. */
  editorTokens?: boolean;
  /**
   * 발문 부정어의 굵은 밑줄(원장님 2026-12-08 — 규칙은 `lib/promptNegation.ts`). **읽기 보기(`SourceEditorDisplay`)만 켠다** —
   * 고치는 칸(`SourceMathTextEditor`)은 이 렌더러의 DOM 으로 편집 문서를 세우므로(`prepareVisualDocument`) 켜면 굵은 글이
   * 저장 원문에 들어간다. 그래서 편집기 속성(`MathTextEditorProps`)에서는 뺐다.
   */
  emphasizeNegation?: boolean;
}

const SIZE_STYLE: Record<NonNullable<DiagramSvgItem["size"]>, string> = {
  small: "max-width:160px",
  medium: "max-width:280px",
  large: "max-width:400px",
  full: "width:100%",
};

/**
 * Detects whether a paragraph's children form a complete 5-option
 * multiple-choice row (markers ①②③④⑤ in order, each followed by some
 * content). If so, splits the React children at the markers and wraps each
 * option in `<span class="choice">…</span>` inside a grid container.
 *
 * **Adaptive layout** (mirrors mathlab's `resolveChoiceCols` rule —
 * mathlab never uses 5 columns; default is 2, drop to 1 when options run
 * long enough that 2-column wrapping looks cramped):
 *   - max option length ≤ 25  → 2 columns (3+2 layout — fits most short
 *     numeric and fraction-style options)
 *   - max > 25                → 1 column (long expressions like
 *     "$p = -1/2, q = \\sqrt{5}/2$")
 *
 * Why split at React-children level instead of pre-processing the string:
 * remark-math only sees markdown text, never the inside of raw HTML, so a
 * naive `<span>$1$</span>` would render `$1$` literally. By the time
 * children reach the `<p>` component, math nodes are already rendered
 * React elements — we just regroup them around the ①②③④⑤ characters
 * that appear in adjacent text nodes.
 *
 * Returns `null` when the paragraph doesn't match, letting the caller
 * fall back to the normal paragraph render.
 */
const measureSlotLength = (slot: React.ReactNode[]): number => {
  // KaTeX-rendered React elements have no easily-recoverable raw LaTeX, so
  // we approximate: text contributes its character count, every math/element
  // contributes a fixed weight that roughly matches typical fraction width.
  // The threshold values are calibrated against this weight, not against
  // measured pixels — close enough for layout selection.
  const MATH_WEIGHT = 6;
  let len = 0;
  for (const node of slot) {
    if (typeof node === "string") {
      len += node.replace(/\s+/g, " ").trim().length;
    } else if (React.isValidElement(node)) {
      len += MATH_WEIGHT;
    }
  }
  return len;
};

/**
 * Detect whether a slot contains a "tall" KaTeX block (cases / matrix /
 * aligned / array). prerenderAllKatex marks such placeholders with
 * `data-katex-tall="1"`, components.span propagates it to the rendered span.
 * Here we scan slot nodes for that flag — if any choice option contains a
 * tall block, the whole row must drop to 1-column layout (otherwise two
 * cases blocks side by side get cramped, and ① markers fall to vertical
 * center). CLAUDE.md §2-18.
 */
const slotHasTallContent = (slot: React.ReactNode[]): boolean => {
  for (const node of slot) {
    if (!React.isValidElement(node)) continue;
    const props = node.props as Record<string, unknown> | undefined;
    if (props && props["data-katex-tall"] === "1") return true;
  }
  return false;
};

/**
 * Phase #7: explicit layout hint → grid column count + className suffix.
 * tall LaTeX 시 무관하게 1-col (5x1) 으로 override. auto 는 maxLen 기반.
 */
const resolveChoiceGrid = (
  layout: ChoicesLayoutHint,
  anyTall: boolean,
  maxLen: number,
): { cols: 1 | 2 | 3 | 5; layoutClass: string } => {
  // tall content 검출 시 무조건 1열 (5x1) — cases blocks 가 가로로 압축되면 cramped
  if (anyTall) return { cols: 1, layoutClass: "layout-5x1 has-tall" };
  switch (layout) {
    case "1x5":
      return { cols: 5, layoutClass: "layout-1x5" };
    case "2x3":
      return { cols: 3, layoutClass: "layout-2x3" };
    case "3x2":
      return { cols: 2, layoutClass: "layout-3x2" };
    case "5x1":
      return { cols: 1, layoutClass: "layout-5x1" };
    case "auto":
    default:
      // 기존 자동 휴리스틱 — maxLen 25 기준
      return maxLen > 25
        ? { cols: 1, layoutClass: "layout-auto-1" }
        : { cols: 2, layoutClass: "layout-auto-2" };
  }
};

const renderChoiceRowOrNull = (
  children: React.ReactNode,
  layout: ChoicesLayoutHint = "auto",
): React.ReactNode | null => {
  const markers = ["①", "②", "③", "④", "⑤"] as const;
  type Marker = (typeof markers)[number];
  const isMarker = (s: string): s is Marker =>
    (markers as readonly string[]).includes(s);

  const slots: React.ReactNode[][] = [[], [], [], [], []];
  const leading: React.ReactNode[] = [];
  let currentSlot = -1;
  let seenAllInOrder = false;
  let inheritedKey = 0;

  const flat = React.Children.toArray(children);
  for (const child of flat) {
    if (typeof child === "string") {
      // Split this string into markers and intervening text fragments.
      const parts = child.split(/([①②③④⑤])/).filter((p) => p !== "");
      for (const part of parts) {
        if (isMarker(part)) {
          const idx = markers.indexOf(part);
          // Must arrive in strict order ① → ② → ③ → ④ → ⑤.
          if (idx !== currentSlot + 1) return null;
          currentSlot = idx;
          if (currentSlot === 4) seenAllInOrder = true;
        } else if (currentSlot >= 0) {
          // Text fragment after the current marker — drop leading whitespace
          // since the marker already prints itself with a non-breaking space.
          const trimmed = currentSlot >= 0 ? part.replace(/^\s+/, "") : part;
          if (trimmed.length > 0) slots[currentSlot].push(trimmed);
        } else if (part.trim()) leading.push(part);
      }
    } else if (currentSlot >= 0) {
      // Non-text child (KaTeX math, image, etc.) — append to current slot,
      // assigning a unique key so React doesn't warn about duplicates.
      const node = React.isValidElement(child)
        ? React.cloneElement(child as React.ReactElement, {
            key: `c-${inheritedKey++}`,
          })
        : child;
      slots[currentSlot].push(node);
    } else {
      leading.push(child);
    }
  }
  if (!seenAllInOrder) return null;

  // Phase #7: layout hint 우선 적용. tall content 시 무관하게 5x1.
  // Phase #2 (cases harness) 와 통합 — tall 검출은 동일 함수.
  const maxLen = Math.max(...slots.map(measureSlotLength));
  const anyTall = slots.some(slotHasTallContent);
  const { cols, layoutClass } = resolveChoiceGrid(layout, anyTall, maxLen);

  return (
    <>
      {leading.length > 0 && <p>{leading}</p>}
      <div className={`choice-row cols-${cols} ${layoutClass}`}>
        {slots.map((s, i) => (
          <span key={i} className="choice">
            <span className="choice-marker">{markers[i]}</span>
            {/* 내용은 한 상자 — 안 싸면 글·수식·글이 각각 격자 칸이 되어 수식에서 줄이 끊긴다(2026-09-18). */}
            <span className="choice-body">{s}</span>
          </span>
        ))}
      </div>
    </>
  );
};

/**
 * Defensive normalization for inline `<svg>` blocks the model emits as part
 * of the OCR output. Two concerns:
 *
 *   1. **Math typography**: SVG `<text>` cannot host KaTeX, so we make sure
 *      every text element renders in italic Times — the same visual cue
 *      KaTeX uses for variables. If the model already declared a font we
 *      respect it; if not, we inject sensible defaults.
 *
 *   2. **Oversized "point" dots**: occasionally the model emits
 *      `<circle r="6">` for an axis-tick dot, which then dwarfs the 13-px
 *      label. We cap `r` at 4 to keep dots proportional. Larger circles
 *      that are clearly the figure itself (e.g. a full geometry circle)
 *      have `cx`/`cy` farther from any text — but those usually use
 *      `stroke="…" fill="none"` rather than the small filled dot pattern,
 *      so we only clamp when fill is set (or omitted, which defaults to
 *      black-fill).
 *
 * The CSS global rule (`svg text { paint-order: stroke; stroke: white; … }`)
 * provides the third layer of defense — even if a label sits on top of a
 * line, the white outline keeps it legible.
 */
/**
 * Pre-render KaTeX inside raw HTML blocks (most importantly <table>) before
 * react-markdown sees the content.
 *
 * Why this is needed: remark-math only walks the markdown AST — math
 * delimiters that appear INSIDE a raw HTML block (e.g. <td>$y = \frac{1}{2}
 * (x+1)^2$</td>) are never visited by the AST walk, so rehype-katex never
 * processes them and they end up displayed verbatim ("$y = \frac{1}{2}…")
 * in the final DOM. This is the failure mode behind 22번's table where the
 * formula cell shows raw LaTeX with dollar signs.
 *
 * The fix is to render those `$...$` snippets to HTML ourselves via
 * katex.renderToString, then leave the resulting <span class="katex">…</span>
 * in place. rehype-raw passes that HTML through untouched.
 */
// 붉은 글씨(katex-error) 절대 금지 렌더는 공유 모듈 `renderKatexSafe` 로 통일.
// MarkdownRenderer 와 KaTeXInline 이 *같은* 안전망(1차 정리 → 실패 시 공격적
// 재시도 → 그래도 실패면 빨강 대신 중립 .math-raw 폴백)을 쓴다 — 렌더 경로가
// 분기돼 한쪽만 빨갛게 뜨는 multi-path 함정(§2-17) 을 구조적으로 차단.
const renderKatex = renderKatexSafe;

/**
 * Pre-render EVERY `$...$` and `$$...$$` in the input to HTML, store the
 * KaTeX output in a Map, and leave behind a placeholder span/div.
 *
 * Why this exists (independent of the prior table-only version):
 * KaTeX implements √, ‖, large parens etc. as inline `<svg><path/></svg>`
 * elements. When that SVG passes through react-markdown's normal pipeline
 * (remark-math → rehype-katex → React), React's `createElement('svg')`
 * gets called WITHOUT a parent SVG namespace context, so the resulting
 * DOM node is HTML-namespaced — the `<path>` inside renders invisibly,
 * leaving sqrt glyphs as empty boxes (the "5 sits in the slot but √
 * doesn't appear" bug the user reported).
 *
 * Doing the KaTeX render here, BEFORE react-markdown sees the content,
 * lets us route the entire KaTeX HTML through our existing Stage-0
 * dangerouslySetInnerHTML escape hatch. The browser parses the SVG itself
 * and gets the namespace right.
 *
 * Returns the rewritten string AND the map of placeholder-id → HTML so the
 * caller can hand it to the components renderer.
 */
/**
 * Tall (multi-row) LaTeX environments. When a `$...$` contains one of these,
 * the rendered output extends *vertically beyond a normal text line*, so the
 * surrounding layout needs special handling — most notably the 5-option
 * 보기 grid needs to (a) drop to 1-column layout and (b) align ① markers to
 * the TOP of the tall block instead of baseline (which would put ① in the
 * vertical middle of the cases). CLAUDE.md §2-18 — 사용자 보고: "보기번호
 * 와 문항이 따로 노는것 같네 ... 실제 문제처럼 보기번호 우측에 연립방정식으로."
 */
const TALL_LATEX_RE =
  /\\begin\{(cases|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|Bmatrix|aligned|gathered|array|split)\}/;

const prerenderAllKatex = (
  text: string,
): {
  content: string;
  katexMap: Map<string, string>;
  texMap: Map<string, string>;
} => {
  const map = new Map<string, string>();
  const texMap = new Map<string, string>();
  let nextId = 0;
  const reserve = (
    tex: string,
    kind: "inline" | "block",
    tall: boolean,
  ): string => {
    const id = String(nextId++);
    texMap.set(id, tex);
    map.set(
      id,
      // editorTokens is also used by the read-only OCR card. Metadata does not
      // replace semantics; prepareVisualDocument removes this markup on import.
      renderKatex(tex, kind === "block", "htmlAndMathml"),
    );
    const tallAttr = tall ? ' data-katex-tall="1"' : "";
    return kind === "block"
      ? `\n\n<div data-katex-id="${id}"${tallAttr}></div>\n\n`
      : `<span data-katex-id="${id}"${tallAttr}></span>`;
  };
  // Block math first ($$...$$). Use a tight non-greedy match so we don't
  // accidentally swallow multiple paragraphs.
  const out = splitMathSegments(text)
    .map((segment) =>
      segment.kind === "text"
        ? segment.value
        : reserve(
            segment.value,
            segment.kind,
            TALL_LATEX_RE.test(segment.value),
          ),
    )
    .join("");
  return { content: out, katexMap: map, texMap };
};

/**
 * Phase #10: SVG <text> content 분석 후 font-style 자동 결정.
 * 본문 KaTeX 의 uprightGeometryLabels (textPreprocess.ts) 와 *완전 일관*:
 *  - 점 라벨 (단일 또는 다중 대문자 + 옵션 prime: A, ABCD, A', P'') → 직립
 *  - 점 라벨 + 숫자 첨자 (P1, A2, X3) → 직립
 *  - 순수 숫자·상수 (-3, 1/2, 0.5, π, °) → 직립
 *  - 변수 / 다중 문자 변수 표현 / 혼합 (x, sin, 5y) → italic (default)
 *
 * 사용자 보고 (2026-05-27 재): "여전히 문제 내의 글자와 그림으로 표현된
 * 글자가 폰트가 달라. 폰트 일치화 작업할것."
 *
 * **본문 KaTeX 와의 정합성 검증 (2026-05-27 검토)**:
 *   본문 PURE_LABEL_REGEX = /^\s*([A-Z][A-Z']*)\s*$/
 *   본문은 `$ABCD$` 같은 다중 대문자도 `\mathrm{ABCD}` 로 직립 wrap.
 *   따라서 SVG POINT_LABEL_RE 도 단일이 아니라 다중 대문자 매치해야 함.
 *   (이전 정규식은 단일 대문자만 매치 → 본문 ABCD 직립 vs SVG ABCD italic
 *   불일치 발생.)
 */
// 단일/다중 대문자 + 옵션 prime + 옵션 1자리 숫자 첨자 (P1, A2).
// 본문 uprightGeometryLabels 의 PURE_LABEL_REGEX 와 동일 패턴.
const POINT_LABEL_RE = /^[A-Z][A-Z'′]*[0-9]?$/;
// 정수, 음수, 소수, 분수 표기, π·°·√·± 같은 상수 기호.
const PURE_NUMERIC_RE = /^-?\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?$|^[π°√±∞∅]$/;

const defaultFontStyleForText = (textContent: string): "normal" | "italic" => {
  const t = textContent.trim();
  if (!t) return "italic";
  if (POINT_LABEL_RE.test(t)) return "normal"; // 점 라벨 = 직립
  if (PURE_NUMERIC_RE.test(t)) return "normal"; // 순수 숫자·상수 = 직립
  return "italic"; // 변수 / 다중 문자 / 혼합 = italic
};

const normalizeInlineSvgs = (html: string): string => {
  // Pass A — <text> element 마다 font-family / font-style default 주입.
  // 사용자 보고 (2026-05-27): 도형 안 점 라벨이 italic 인데 본문은 직립 →
  // 시각 불일치. content 분석해 점/숫자 = normal, 변수 = italic 으로 분기.
  // 모델이 직접 명시한 font-style/font-family 는 *그대로 존중* (override X).
  // 🔴 속성뿐 아니라 `style="font-style: …"` 도 «명시»다 — 편집기·재작도가 저장한 그림은 모양을 style 에
  // 적는다(`prepareFigureSvg`). 속성만 보던 때는 그걸 못 보고 «50°»·«3 cm» 에 italic 을 달아, 편집 화면에선
  // 곧은 글자가 보기 화면에서만 기울었다(원장님 2026-09-22 «자꾸 기울어진 폰트가 왜 자꾸 나오는거지?»).
  let out = html.replace(
    /<text(\s[^>]*)?>([\s\S]*?)<\/text>/g,
    (_match, attrs: string | undefined, content: string) => {
      let a = attrs ?? "";
      if (!/\bfont-family\s*[=:]/i.test(a)) {
        a += ' font-family="Times New Roman, serif"';
      }
      if (!/\bfont-style\s*[=:]/i.test(a)) {
        // text content 의 내부 markup (예: <tspan>) 제거 후 분석
        const plainText = content.replace(/<[^>]+>/g, "");
        const style = defaultFontStyleForText(plainText);
        a += ` font-style="${style}"`;
      }
      return `<text${a}>${content}</text>`;
    },
  );

  // Pass B — clamp small-dot radii so labels aren't overwhelmed.
  out = out.replace(
    /<circle\b([^>]*?)\br\s*=\s*"(\d+(?:\.\d+)?)"/g,
    (m, pre: string, rStr: string) => {
      const r = parseFloat(rStr);
      // Heuristic: a small filled dot has r < 10 and no `fill="none"`. We
      // only clamp those (so geometry-defining circles like inscribed circles
      // pass through untouched).
      if (r > 4 && r < 10 && !/fill\s*=\s*"none"/i.test(pre)) {
        return m.replace(/\br\s*=\s*"\d+(?:\.\d+)?"/, 'r="3.5"');
      }
      return m;
    },
  );

  // Pass C — ensure every <svg> root carries `shape-rendering="geometricPrecision"`.
  // Browsers default to `auto`, which can favour speed over smooth curves;
  // forcing geometricPrecision keeps Bézier paths crisp at any zoom level.
  // Per AI Studio's diagnosis, this is one of the cheap wins for diagram quality.
  // Also inject explicit width/height from the viewBox if the model emitted
  // a viewBox-only <svg>. Without intrinsic dimensions the browser collapses
  // the SVG to 0×0 (the SVG is in the DOM but renders invisibly) — this is
  // the failure mode that made figures appear missing even after the
  // namespace fix landed.
  out = out.replace(/<svg(\s[^>]*)?>/g, (_, rawAttrs: string | undefined) => {
    let a = rawAttrs ?? "";
    if (!/\bshape-rendering\s*=/i.test(a))
      a += ' shape-rendering="geometricPrecision"';
    const hasWidth = /\bwidth\s*=/i.test(a);
    const hasHeight = /\bheight\s*=/i.test(a);
    if (!hasWidth && !hasHeight) {
      const vb = a.match(/\bviewBox\s*=\s*"([^"]+)"/i);
      if (vb) {
        const parts = vb[1].split(/\s+/).map((n) => parseFloat(n));
        if (
          parts.length === 4 &&
          Number.isFinite(parts[2]) &&
          Number.isFinite(parts[3])
        ) {
          a += ` width="${parts[2]}" height="${parts[3]}"`;
        }
      }
    }
    return `<svg${a}>`;
  });

  // 🔴 옛 Pass D «폐곡선 자동 닫기»(이식해 온 원본의 2026-05-27 보정)는 걷었다 — 원장님 2026-09-19
  //    «편집 모드에서는 안 보이는데 검수 모드에서는 보이는 이유가 뭘까?». 끝이 하나씩 남은 두 점이 있으면
  //    선을 **지어서** 그었다: 평행사변형에 각의 이등분선 AE·FC 만 있으면 E·F 가 그 두 점이라 데이터에 없는
  //    F–E 가 검수 카드에만 나타났고, 도형 편집기·저장 그림·시험지에는 없었다. 이 저장소의 SVG 는 엔진이나
  //    편집기가 짓는다 — 빠진 변은 그림 데이터에서 고치고(편집기·«요청대로 고치기»), 화면은 데이터 그대로
  //    그린다(`figureRoundtripInventory.test.tsx`).

  return out;
};

/**
 * Drop the first `count` characters of leading text (a box header marker), descending
 * into a wrapping paragraph — a header alone in its paragraph arrives as one `<p>`.
 */
const dropLeadingText = (
  nodes: React.ReactNode[],
  count: number,
): React.ReactNode[] => {
  let left = count;
  const drop = (list: React.ReactNode[]): React.ReactNode[] => {
    const out: React.ReactNode[] = [];
    for (const node of list) {
      if (left > 0 && typeof node === "string") {
        const kept = node.slice(left);
        left = Math.max(0, left - node.length);
        if (kept.trim()) out.push(kept);
        continue;
      }
      if (left > 0 && React.isValidElement(node)) {
        const props = node.props as { children?: React.ReactNode };
        if (props.children !== undefined) {
          const children = drop(React.Children.toArray(props.children));
          left = 0;
          if (children.length > 0) out.push(...children);
          continue;
        }
      }
      left = 0;
      out.push(node);
    }
    return out;
  };
  return drop(nodes);
};

/** `[yMin,xMin,yMax,xMax]`(0–1000) 그림 자리 → 쪽 비율 rect. */
const boxRect = (box: FigBox | undefined): FigureRect | undefined =>
  box
    ? {
        x: box[1] / 1000,
        y: box[0] / 1000,
        width: (box[3] - box[1]) / 1000,
        height: (box[2] - box[0]) / 1000,
      }
    : undefined;

/** Keep native text/HTML copying identical to the visual-only renderer. */
const preserveVisualMathCopy = (root: HTMLElement | null) => {
  if (!root) return;
  let restorePending: (() => void) | undefined;
  const copy = (event: ClipboardEvent) => {
    if (event.defaultPrevented) return;
    restorePending?.();
    const selection = root.ownerDocument.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    if (!range.intersectsNode(root)) return;
    // user-select:none alone still puts empty MathML wrappers into Chromium's
    // text/html clipboard and changes plain-text whitespace. Detach only the
    // selected semantic trees until the native copy default action finishes.
    const removed = [...root.querySelectorAll(".katex-mathml")]
      .filter((node) => range.intersectsNode(node))
      .map((node) => {
        const marker = root.ownerDocument.createComment("");
        node.replaceWith(marker);
        return { node, marker };
      });
    if (!removed.length) return;
    const restore = () => {
      clearTimeout(timer);
      for (const { node, marker } of removed) marker.replaceWith(node);
      restorePending = undefined;
    };
    const timer = setTimeout(restore, 0);
    restorePending = restore;
  };
  // Copy can target document.body when selection is in a read-only card.
  root.ownerDocument.addEventListener("copy", copy);
  return () => {
    root.ownerDocument.removeEventListener("copy", copy);
    restorePending?.();
  };
};

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content: source,
  className = "",
  inline,
  diagramSvgs,
  imageCrops,
  figures,
  choicesLayout = "auto",
  onFigureClick,
  isFigureEditable,
  editorTokens,
  emphasizeNegation = false,
}) => {
  // Stage −1 (트랙 46): 〈보기〉 배치 — 지면과 **같은 규칙**(`layoutQuotedBoxes`)으로 열 수와 칸을 정한다.
  // 적힌 `<보기:cols=N>` → 칸마다 그림 하나인 상자는 원본 그림 자리 → 1열. 여러 열이면 머리를 정본으로
  // 적고 칸마다 문단으로 나눠 온다. `[그림N]` 이 그림으로 바뀌기 **전에** 봐야 칸의 그림 번호가 보인다.
  // 편집기도 이 렌더러의 DOM 으로 문서를 세우므로(`prepareVisualDocument`) 같은 열 수로 열린다.
  const content = layoutQuotedBoxes(source, {
    figureRect: (index) =>
      boxRect(
        figures?.[index]?.box ??
          imageCrops?.[index]?.box ??
          diagramSvgs?.[index]?.box,
      ),
  });
  // Stage 0: inline <svg>…</svg> extraction.
  //
  // Why this exists: when raw SVG ships through react-markdown + rehype-raw,
  // React turns each <svg>/<text>/<circle>/<line>/<path> child into an HTML
  // element via createElement('text'), which inherits the HTML namespace
  // ("The tag <text> is unrecognized in this browser") and rejects kebab-case
  // SVG attributes ("Invalid DOM property `font-family`"). Result: the
  // diagram either doesn't render at all or renders in the wrong namespace
  // with the wrong attribute names. AI Studio sidesteps this by using
  // dangerouslySetInnerHTML — the browser parses the SVG itself and gets
  // the namespace right.
  //
  // We do the same: pull every <svg>…</svg> block out of the markdown
  // before rehype-raw ever sees it, store the normalized SVG string in a
  // Map, and leave behind a unique placeholder <div data-svg-id="…">. The
  // ReactMarkdown components map below intercepts those placeholder divs
  // and renders them via dangerouslySetInnerHTML so the browser parses the
  // SVG natively and gets the namespace right.
  const svgPlaceholders = new Map<string, string>();
  const originalSvgs = new Map<string, string>();
  const svgFigureIndices = new Map<string, number>();
  const figureAction = (index: number | undefined) =>
    index === undefined
      ? {}
      : {
          "data-figure-index": index,
          ...(onFigureClick && isFigureEditable?.(index) !== false
            ? {
                role: "button",
                tabIndex: 0,
                title: `그림 ${index + 1} 편집`,
                "aria-label": `그림 ${index + 1} 편집${diagramSvgs?.[index]?.label || imageCrops?.[index]?.label ? `: ${diagramSvgs?.[index]?.label || imageCrops?.[index]?.label}` : ""}`,
                onClick: () => onFigureClick(index),
                onKeyDown: (event: React.KeyboardEvent) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onFigureClick(index);
                  }
                },
              }
            : {}),
        };
  // Stage 1c(위치 기반 행 배치)용 — placeholder key → full-page box.
  // key = svg 의 data-svg-id (Stage 1) 또는 "img-<idx>" (Stage 1b). box 없으면
  // 미기록 → 행에 편입 안 됨(세로 스택 유지).
  const figureBoxes = new Map<string, FigBox | undefined>();
  let nextPlaceholderId = 0;
  const svgExtractedContent = content.replace(
    /<svg\b[\s\S]*?<\/svg>/gi,
    (match) => {
      const id = String(nextPlaceholderId++);
      originalSvgs.set(id, match);
      svgPlaceholders.set(id, normalizeInlineSvgs(match));
      return `\n\n<div data-svg-id="${id}"></div>\n\n`;
    },
  );

  // Stage 1: SVG placeholder substitution. Must run BEFORE preprocessMathText
  // so the LaTeX inside the SVG isn't mangled.
  let svgReplacedContent = svgExtractedContent;
  if (diagramSvgs && diagramSvgs.length > 0) {
    let nextIdx = 0;
    const replaceSvg = (
      _fullMatch: string,
      svg: string,
      input: string,
      offset: number,
      idx?: number,
    ) => {
      const dIdx = idx ?? nextIdx++;
      const item = diagramSvgs[dIdx];
      if (!item?.svg) return _fullMatch;
      const align = item.align;
      const alignClass =
        align === "center"
          ? " diagram-align-center"
          : align === "right"
            ? " diagram-align-right"
            : align === "left"
              ? " diagram-align-left"
              : "";
      const sizeStyle = SIZE_STYLE[item.size ?? "full"] ?? SIZE_STYLE.full;

      // [그림N] SVGs use the same placeholder mechanism as the inline
      // <svg> extraction above — store the SVG string in the map and emit a
      // data-svg-id placeholder div. The components.div renderer below
      // injects via dangerouslySetInnerHTML, which gets the SVG namespace
      // right; otherwise the raw SVG would hit the same "<text> is
      // unrecognized in this browser" trap.
      const phId = String(nextPlaceholderId++);
      svgFigureIndices.set(phId, dIdx);
      svgPlaceholders.set(phId, normalizeInlineSvgs(svg));
      figureBoxes.set(phId, figures?.[dIdx]?.box ?? item.box);

      // If the placeholder sits inside a `>` blockquote line, render as
      // inline span instead of a block div (keeps the SVG inside the box).
      const before = input.substring(0, offset);
      const lastNewline = before.lastIndexOf("\n");
      const currentLine = before.substring(lastNewline + 1);
      const inBlockquote = currentLine.trimStart().startsWith(">");
      if (inBlockquote || /[①②③④⑤]|\|/.test(currentLine)) {
        return `<span data-svg-id="${phId}" data-svg-inline="bq${alignClass ? " " + alignClass.trim() : ""}"></span>`;
      }
      return `\n\n<div data-svg-id="${phId}" data-svg-classes="diagram-svg-inline${alignClass}" data-svg-style="${sizeStyle}"></div>\n\n`;
    };

    svgReplacedContent = svgReplacedContent.replace(
      /\[그림(\d+)\]/g,
      (match, numStr, offset, input) => {
        const idx = parseInt(numStr) - 1;
        if (idx >= 0 && idx < diagramSvgs.length) {
          return replaceSvg(match, diagramSvgs[idx].svg, input, offset, idx);
        }
        return match;
      },
    );
    svgReplacedContent = svgReplacedContent.replace(
      /\[그림\](?!\d)/g,
      (match, offset, input) => {
        if (nextIdx < diagramSvgs.length) {
          const svg = diagramSvgs[nextIdx].svg;
          return replaceSvg(match, svg, input, offset, nextIdx++);
        }
        return match;
      },
    );
  }

  // Stage 1b: 사용자 결정 (2026-05-27) — SVG 가 채우지 못한 [그림N] 을 *크롭 이미지* 로 대체.
  // 본문에 `[그림1]` 텍스트 잔류 + 별도 하단 이미지 = 사용자가 redundant 라고 보고.
  // → SVG 우선, image fallback. 둘 다 없으면 placeholder 그대로.
  const inlinedImageIndices = new Set<number>();
  if (imageCrops && imageCrops.length > 0) {
    svgReplacedContent = svgReplacedContent.replace(
      /\[그림(\d+)\]/g,
      (match, numStr, offset, input) => {
        const idx = parseInt(numStr) - 1;
        if (idx < 0 || idx >= imageCrops.length) return match;
        const im = imageCrops[idx];
        if (!im?.src) return match;
        inlinedImageIndices.add(idx);
        figureBoxes.set(`img-${idx}`, figures?.[idx]?.box ?? im.box);
        // alt 텍스트 escape
        const altRaw = im.label ?? `도형 ${idx + 1}`;
        const alt = altRaw.replace(/"/g, "&quot;");
        // 스타일은 .diagram-inline-img CSS 클래스로 (globals.css). 인라인 style 을
        // 두면 Stage 1c figure-row 의 flex override 가 불가능해서 클래스로 이전.
        // data-fig-key 로 figureBoxes 와 매칭.
        const tag = `<img src="${im.src}" alt="${alt}" class="diagram-inline-img" data-fig-key="img-${idx}" />`;
        const line = input.slice(
          input.lastIndexOf("\n", offset - 1) + 1,
          offset,
        );
        return /[①②③④⑤]|^\s*>/.test(line) ? tag : `\n\n${tag}\n\n`;
      },
    );
  }

  // Phase B: 모델 figures[] (reading order) 를 placeholder 에 읽기순서 매칭 →
  // inline svg 도형(마커·box 없던 것)도 위치 획득. figureBoxes(Phase A 크롭 box)를
  // figures[] 권위값으로 덮어씀. figures 없으면 Phase A 크롭 box 만으로 동작.
  if (figures && figures.length > 0) {
    const indexed = new Set([
      ...svgFigureIndices.values(),
      ...inlinedImageIndices,
    ]);
    assignBoxesByReadingOrder(
      svgReplacedContent,
      figures.filter((_figure, index) => !indexed.has(index)) as ReadonlyArray<{
        box: FigBox;
      }>,
      figureBoxes,
    );
  }

  // Stage 1c (Phase A): 위치 기반 행 배치. 인접한 figure placeholder 들의 full-page
  // box(figureBoxes)가 좌우로 나란하면 `<div data-figure-row>` 로 묶어 flex 행 렌더.
  // box 없으면 no-op(세로 스택 유지) — 회귀 0. (preprocessMathText 이전에 실행해야
  // wrapper div 안 $…$ 오염 없음.)
  svgReplacedContent = groupFigureRows(svgReplacedContent, figureBoxes);

  // Stage 1.5: defensive SVG normalization — inject italic Times defaults
  // on <text> elements that didn't declare a font, and clamp oversized
  // point-dot radii so labels stay readable. Combined with the global CSS
  // outline rule (`svg text { paint-order: stroke … }`) this gives three
  // independent layers of protection against text/line overlap and
  // sans-serif math typography.
  svgReplacedContent = normalizeInlineSvgs(svgReplacedContent);

  // Stage 1.9: `<조건>` / `<보기>` 평문 블록을 blockquote 로 묶어 *한 박스* 로
  // 렌더되게. 모델이 `>` 인용부호 없이 흘린 경우에도 테두리 박스 보장 (사용자
  // 보고 2026-06-04). 렌더 시점 처리라 기존 시험지도 다시 열면 적용된다.
  // KaTeXInline(commentary)은 preprocessMathText 만 호출하고 이 단계를 안 거치므로
  // commentary 에 `> ` literal 이 새는 일 없음 (조건 박스는 문제 영역 전용).
  svgReplacedContent = wrapBareConditionBoxes(svgReplacedContent);

  // Stage 2: 문서 단위 복구 — 입구 후보정 한 함수를 **수식 밖에만** 건다(`repairEditorSource`).
  // Editable tokens must retain the stored formula (including empty fraction fields and
  // explicit math styles); the visible math is normalized per token at KaTeX render time.
  // 전에는 편집 토큰이면 여기를 통째로 건너뛰어 작업실 편집 칸·본문 읽기 칸에서만
  // `\displaystyle $$…` 가 샜고, 토큰이 없으면 규칙이 다른 옛 사본을 불렀다(2026-09-26 — 한 벌로).
  svgReplacedContent = repairEditorSource(svgReplacedContent);

  // Stage 2.5: pre-render EVERY `$...$` / `$$...$$` to HTML and stash in a Map.
  //
  // Why: KaTeX implements √, ‖, large parens, ∑, ∫ etc. as inline
  // `<svg viewBox="…"><path d="…"/></svg>`. When that SVG passes through
  // remark-math → rehype-katex → React, `createElement('svg')` runs WITHOUT
  // an SVG-namespace parent, so the resulting node ends up HTML-namespaced
  // and the inner `<path>` paints nothing — leaving sqrt as an empty slot
  // (the "5 is offset to the right but √ doesn't appear" bug).
  //
  // By rendering KaTeX to HTML strings here and routing them through the
  // same data-id placeholder mechanism we use for diagram SVGs (Stage 0),
  // the browser parses the resulting SVG itself via innerHTML, which keeps
  // the namespace intact.
  const katexResult = prerenderAllKatex(svgReplacedContent);
  svgReplacedContent = katexResult.content;
  const katexPlaceholders = katexResult.katexMap;

  // Stage 3 (사용자 보고 2026-06-02, CLAUDE.md §18-3): `[한글]` → 대시드 박스
  // 변환을 *INCLUDE-list* 로 전환.
  //
  // 기존엔 exclude-list (정답/풀이/단계/경우/동작명사 …) 로 "이것들만 빼고 전부
  // 박스" 였는데, 새 동작명사("적용" 등)가 나올 때마다 풀이 단계 라벨이 대시드
  // 박스로 새어나가는 whack-a-mole 이었다 (사용자가 "삼각형 조건 적용" 이 박스로
  // 렌더된 것을 보고 — "적용" 이 suffix 목록에 없었음).
  //
  // → *명시적 도형 캡션* (도형/그래프/좌표평면/수직선/표/다이어그램 으로 시작하는
  //   noun 캡션) 만 박스화한다. 풀이의 단계·동작·개념 라벨(`[삼각형 조건 적용]`,
  //   `[절댓값 분해]`, `[1단계: …]`, `[정답]`), 수학 구간(`[-2, 4]`), 보기
  //   마커(`[ㄱ]`) 는 *전부* 일반 텍스트로 보존. (`[그림N]` 은 Stage 1 에서 이미
  //   SVG/이미지로 처리됨 → 여기 도달 안 함.)
  const FIGURE_CAPTION_RE =
    /^(?:도형|그래프|좌표평면|좌표|수직선|벤\s*다이어그램|다이어그램|표)\b/;
  // 도형 키워드로 시작해도 동작명사로 *끝나면* 캡션이 아니라 단계 라벨
  // (`[그래프 분석]`, `[도형 그리기]`) → 박스 X.
  const ACTION_LABEL_SUFFIX =
    /(적용|분석|분해|변환|계산|정리|비교|검토|확인|증명|결론|검증|전개|치환|대입|소거|이항|약분|통분|구하기|그리기|풀이|해석|관찰|이용)$/;
  const processedContent = svgReplacedContent.replace(
    /(?<!!)\[([가-힣\s\d/,×÷+\-a-zA-Z]+)\](?!\()/g,
    (match, desc: string) => {
      const trimmed = desc.trim();
      const compact = trimmed.replace(/\s+/g, "");
      // 명시적 도형 캡션 + 동작 라벨 아님 → 대시드 박스 (드문 케이스).
      if (
        FIGURE_CAPTION_RE.test(trimmed) &&
        !ACTION_LABEL_SUFFIX.test(compact)
      ) {
        return `<span class="diagram-placeholder">${desc}</span>`;
      }
      // 그 외 모두 일반 텍스트로 보존 (단계/동작/개념 라벨, 수학 구간, 보기 마커).
      return match;
    },
  );

  // Stage 4 (multiple-choice grid) is implemented at the React `<p>`
  // component level — see `renderChoiceRowOrNull` below. We can't do this
  // at the string level because remark-math runs only on markdown text,
  // not on the inside of raw HTML blocks, so any pre-emitted
  // `<span>$1$</span>` would render `$1$` literally instead of as KaTeX.

  const Tag = inline ? "span" : "div";
  const wrapperClass = inline
    ? className
    : `prose prose-slate max-w-none prose-p:my-2 prose-headings:my-3 ${className}`;

  return (
    <Tag className={wrapperClass} ref={preserveVisualMathCopy}>
      <ReactMarkdown
        remarkPlugins={
          emphasizeNegation ? REMARK_PLUGINS_NEGATION : REMARK_PLUGINS
        }
        rehypePlugins={[rehypeRaw]}
        // react-markdown 의 기본 urlTransform 은 보안상 `data:` URI 를 *제거* →
        // src="" 가 됨. 우리 크롭 이미지(작품·도형)는 cropPageImageData 가 만든
        // `data:image/...` dataURL 이라 [그림N] inline 치환(Stage 1b) 시 통째로
        // 사라져 img 컴포넌트가 `[alt]` fallback span 만 렌더 (사용자 보고
        // 2026-06-03: "고흐의 의자" 작품이 텍스트 라벨로만 보임). 우리가 직접
        // 생성한 data:image/ 만 허용, 그 외 URL 은 기본 sanitize 유지 (XSS 방어).
        urlTransform={(url) =>
          url.startsWith("data:image/") ? url : defaultUrlTransform(url)
        }
        components={{
          // Intercept placeholder divs/spans emitted by Stage 0/1 (SVG) and
          // Stage 2.5 (KaTeX) and inject their HTML via dangerouslySetInnerHTML
          // — browsers parse the SVG natively, which is the only way to get
          // the SVG namespace right for nested <text>/<circle>/<path>/etc
          // inside react-markdown. KaTeX uses inline <svg><path/></svg> for
          // √, large parens, etc., so it suffers from the same namespace bug
          // and gets the same treatment.
          div: ({ node, children, ...props }) => {
            const dataset = node?.properties as
              Record<string, unknown> | undefined;
            // Stage 1c: 위치 기반 행 컨테이너 — 자식(svg div / img)을 flex 로 좌우 배치.
            const figRow =
              (dataset?.dataFigureRow as string | undefined) ??
              ((props as Record<string, unknown>)["data-figure-row"] as
                string | undefined);
            if (figRow) {
              return <div className="figure-row">{children}</div>;
            }
            const svgId =
              (dataset?.dataSvgId as string | undefined) ??
              ((props as Record<string, unknown>)["data-svg-id"] as
                string | undefined);
            if (typeof svgId === "string" && svgPlaceholders.has(svgId)) {
              const classes =
                (dataset?.dataSvgClasses as string | undefined) ??
                "diagram-svg-inline";
              const styleStr =
                (dataset?.dataSvgStyle as string | undefined) ?? "";
              // 방어선 — Stage 0 의 normalizeInlineSvgs 가 어떤 이유로
              // width/height 주입에 실패한 케이스 (모델이 emit 한 SVG opener
              // 가 우리 정규식 가정과 미세하게 어긋났을 때) 를 대비해 여기서
              // 한 번 더 확인 + 주입. viewBox 만 있고 width/height 없으면
              // viewBox 값을 그대로 attribute 으로 박는다.
              let svgHtml = svgPlaceholders.get(svgId)!;
              if (
                svgHtml.startsWith("<svg") &&
                !/<svg[^>]*\bwidth\s*=/i.test(svgHtml)
              ) {
                const vb = svgHtml.match(/<svg[^>]*\bviewBox\s*=\s*"([^"]+)"/i);
                if (vb) {
                  const parts = vb[1].split(/\s+/).map((n) => parseFloat(n));
                  if (
                    parts.length === 4 &&
                    Number.isFinite(parts[2]) &&
                    Number.isFinite(parts[3]) &&
                    parts[2] > 0 &&
                    parts[3] > 0
                  ) {
                    svgHtml = svgHtml.replace(
                      /<svg(\s[^>]*)?>/,
                      `<svg$1 width="${parts[2]}" height="${parts[3]}">`,
                    );
                  }
                }
              }
              const baseStyle: Record<string, unknown> = styleStr
                ? Object.fromEntries(
                    styleStr
                      .split(";")
                      .map((s) => s.split(":").map((p) => p.trim()))
                      .filter(([k, v]) => k && v)
                      .map(([k, v]) => [
                        k!.replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
                        v,
                      ]),
                  )
                : {};
              // Stage 1c figure-row 멤버면 flex share 적용 (box 폭 비례).
              const flexGrow = dataset?.dataFlexgrow as string | undefined;
              const style: Record<string, unknown> = flexGrow
                ? {
                    ...baseStyle,
                    flexGrow: Number(flexGrow),
                    flexShrink: 1,
                    flexBasis: 0,
                    minWidth: 0,
                  }
                : baseStyle;
              return (
                <div
                  data-source-figure-layout
                  className={classes}
                  style={
                    Object.keys(style).length
                      ? (style as React.CSSProperties)
                      : undefined
                  }
                >
                  <SourceFigureSvg
                    source={svgHtml}
                    {...figureAction(svgFigureIndices.get(svgId))}
                    data-editor-svg={
                      editorTokens
                        ? encodeURIComponent(
                            originalSvgs.get(svgId) ??
                              diagramSvgs?.[svgFigureIndices.get(svgId)!]
                                ?.svg ??
                              svgHtml,
                          )
                        : undefined
                    }
                  />
                </div>
              );
            }
            const katexId =
              (dataset?.dataKatexId as string | undefined) ??
              ((props as Record<string, unknown>)["data-katex-id"] as
                string | undefined);
            if (typeof katexId === "string" && katexPlaceholders.has(katexId)) {
              return (
                <div
                  className="katex-block-wrap"
                  data-math-tex={
                    editorTokens
                      ? encodeURIComponent(katexResult.texMap.get(katexId)!)
                      : undefined
                  }
                  data-math-display={editorTokens ? "true" : undefined}
                  dangerouslySetInnerHTML={{
                    __html: katexPlaceholders.get(katexId)!,
                  }}
                />
              );
            }
            return <div {...props}>{children}</div>;
          },
          span: ({ node, children, ...props }) => {
            const dataset = node?.properties as
              Record<string, unknown> | undefined;
            const svgId =
              (dataset?.dataSvgId as string | undefined) ??
              ((props as Record<string, unknown>)["data-svg-id"] as
                string | undefined);
            if (typeof svgId === "string" && svgPlaceholders.has(svgId)) {
              const inlineKind =
                (dataset?.dataSvgInline as string | undefined) ?? "";
              const cls = inlineKind.startsWith("bq")
                ? `diagram-svg-inline-bq${inlineKind.length > 2 ? " " + inlineKind.slice(3) : ""}`
                : "diagram-svg-inline";
              return (
                <span data-source-figure-layout className={cls}>
                  <SourceFigureSvg
                    source={svgPlaceholders.get(svgId)!}
                    {...figureAction(svgFigureIndices.get(svgId))}
                    data-editor-svg={
                      editorTokens
                        ? encodeURIComponent(
                            originalSvgs.get(svgId) ??
                              diagramSvgs?.[svgFigureIndices.get(svgId)!]
                                ?.svg ??
                              svgPlaceholders.get(svgId)!,
                          )
                        : undefined
                    }
                  />
                </span>
              );
            }
            const katexId =
              (dataset?.dataKatexId as string | undefined) ??
              ((props as Record<string, unknown>)["data-katex-id"] as
                string | undefined);
            if (typeof katexId === "string" && katexPlaceholders.has(katexId)) {
              // tall flag (cases/matrix/aligned 등) 를 React prop 으로 propagate
              // — renderChoiceRowOrNull 이 1열 강제 판단에 사용. CLAUDE.md §2-18.
              const tallFlag =
                (dataset?.dataKatexTall as string | undefined) ??
                ((props as Record<string, unknown>)["data-katex-tall"] as
                  string | undefined);
              return (
                <span
                  className="katex-inline-wrap"
                  data-math-tex={
                    editorTokens
                      ? encodeURIComponent(katexResult.texMap.get(katexId)!)
                      : undefined
                  }
                  data-katex-tall={tallFlag === "1" ? "1" : undefined}
                  dangerouslySetInnerHTML={{
                    __html: katexPlaceholders.get(katexId)!,
                  }}
                />
              );
            }
            return <span {...props}>{children}</span>;
          },
          p: inline
            ? ({ children }) => <span>{children}</span>
            : ({ children, ...props }) => {
                // If the only child is an image, render as block div so the
                // image gets natural margin instead of being squeezed inline.
                const childArray = React.Children.toArray(children);
                const hasOnlyImage =
                  childArray.length === 1 &&
                  React.isValidElement(childArray[0]) &&
                  (childArray[0] as React.ReactElement<{ src?: string }>).props
                    ?.src;
                if (hasOnlyImage) {
                  return <div className="my-2">{children}</div>;
                }
                // 5-option multiple-choice row → flex grid (see helper).
                // Phase #7: choicesLayout hint 전달 — OCR 모델이 인식한 grid 우선.
                const choiceRow = renderChoiceRowOrNull(
                  children,
                  choicesLayout,
                );
                if (choiceRow) return <div className="my-2">{choiceRow}</div>;
                return (
                  <p
                    className="text-inherit mb-2 last:mb-0"
                    style={{ lineHeight: "1.8" }}
                    {...props}
                  >
                    {children}
                  </p>
                );
              },
          blockquote: ({ children }) => {
            // Recursive text extraction — needed because the line-splitting
            // logic below has to inspect rendered text for `<보기:cols=N>`
            // markers that survived the markdown→react conversion.
            const extractText = (node: React.ReactNode): string => {
              if (typeof node === "string") return node;
              if (typeof node === "number") return String(node);
              if (React.isValidElement(node)) {
                const props = node.props as Record<string, unknown>;
                if (
                  props["data-math-tex"] ||
                  props["data-editor-svg"] ||
                  props["data-figure-index"] !== undefined
                )
                  return "\uFFFC";
                const properties = (
                  props.node as
                    { properties?: Record<string, unknown> } | undefined
                )?.properties;
                if (
                  properties?.dataKatexId !== undefined ||
                  properties?.dataSvgId !== undefined
                )
                  return "\uFFFC";
                if (props.children) {
                  return React.Children.toArray(
                    props.children as React.ReactNode,
                  )
                    .map(extractText)
                    .join("");
                }
              }
              return "";
            };

            const lines: { nodes: React.ReactNode[]; text: string }[] = [];
            const splitByBr = (inner: React.ReactNode): boolean => {
              let hasBr = false;
              let current: React.ReactNode[] = [];
              React.Children.forEach(inner, (c) => {
                if (React.isValidElement(c) && c.type === "br") {
                  hasBr = true;
                  if (current.length > 0) {
                    lines.push({
                      nodes: [...current],
                      text: current.map(extractText).join(""),
                    });
                  }
                  current = [];
                } else {
                  current.push(c);
                }
              });
              if (hasBr && current.length > 0) {
                lines.push({
                  nodes: [...current],
                  text: current.map(extractText).join(""),
                });
              }
              return hasBr;
            };
            const flattenP = (child: React.ReactNode) => {
              if (!React.isValidElement(child)) {
                if (child != null)
                  lines.push({ nodes: [child], text: String(child) });
                return;
              }
              const props = child.props as Record<string, unknown>;
              if (props.children) {
                if (!splitByBr(props.children as React.ReactNode)) {
                  lines.push({ nodes: [child], text: extractText(child) });
                }
              } else {
                lines.push({ nodes: [child], text: extractText(child) });
              }
            };
            React.Children.forEach(children, flattenP);

            // Separate the `<보기>`/`<조건>` header line from item lines. The column
            // count is the one written in the header — `layoutQuotedBoxes` (Stage −1)
            // has already resolved it the same way the paper does and put every cell
            // on its own line (트랙 46). Canonical `<보기:cols=N>`, old `<보기2>`.
            const header: React.ReactNode[][] = [];
            const items: React.ReactNode[][] = [];
            let boxCols: BoxColumns = 1;
            // «나란히» 칸 묶음(`<나란히:cols=N>`, 원장님 2026-09-22) — 제목·테두리 없이 칸만. 칸 규칙은 상자와 같다.
            let side = false;
            for (const line of lines) {
              const text = line.text.trim();
              if (!text) continue;
              const parsed =
                header.length === 0 && items.length === 0 && !side
                  ? parseBoxHeader(text)
                  : null;
              if (parsed?.label === SIDE_BY_SIDE_LABEL) {
                side = true;
                boxCols = parsed.cols ?? 1;
                // 머리는 그리지 않는다. 같은 줄에 글이 붙어 왔으면 그것이 첫 칸이다(지면과 같다).
                const rest = dropLeadingText(
                  line.nodes,
                  line.text.indexOf("<") + parsed.length,
                );
                if (rest.map(extractText).join("").trim()) items.push(rest);
              } else if (parsed?.label === "보기" || parsed?.label === "조건") {
                boxCols = parsed.cols ?? 1;
                // The marker (and its `:cols=N`) is never shown — only the label.
                header.push([
                  <strong key="hdr">&lt;{parsed.label}&gt;</strong>,
                  ...dropLeadingText(
                    line.nodes,
                    line.text.indexOf("<") + parsed.length,
                  ),
                ]);
              } else if (!side && items.length === 0 && text.includes("보기")) {
                header.push(line.nodes);
              } else {
                items.push(line.nodes);
              }
            }
            // Only switch to grid if there's an explicit `<보기>` marker —
            // a plain blockquote (계산식 등) should stay single-column.
            const effectiveCols = boxCols;

            // Tailwind 가 읽도록 열 수마다 글자 그대로 적는다.
            const colsClass =
              effectiveCols === 4
                ? "grid-cols-4"
                : effectiveCols === 3
                  ? "grid-cols-3"
                  : effectiveCols === 2
                    ? "grid-cols-2"
                    : "grid-cols-1";
            // 글 칸은 기준선 맞춤, 그림 칸은 위쪽 — 지면과 같다(트랙 51).
            const gridClass =
              items.length >= 2
                ? `grid ${colsClass} items-baseline gap-x-6 gap-y-1`
                : "";
            const cells =
              items.length > 0 ? (
                <div data-box-cells className={`min-w-0 ${gridClass}`}>
                  {items.map((item, i) => (
                    <div
                      key={`i-${i}`}
                      className="min-w-0 break-words has-[img]:self-start has-[[data-figure-index]]:self-start"
                    >
                      {item}
                    </div>
                  ))}
                </div>
              ) : null;

            if (side)
              return items.length > 0 ? (
                // 테두리·배경·안쪽 여백·제목 없이 칸만 — 지면 `SIDE_CARD_CLASS` 와 같은 모양이다.
                <div
                  data-condition-box={effectiveCols}
                  data-side-by-side=""
                  className="my-2 w-full max-w-full overflow-hidden text-text not-italic [&_.katex-display]:overflow-x-auto"
                >
                  {cells}
                </div>
              ) : null;

            if (![...header, ...items].length) return null;
            if (
              items.every((item) =>
                item
                  .map(extractText)
                  .join("")
                  .trim()
                  .match(/^<(?:조건|보기)(?::cols=[123]|[123])?>$/),
              ) &&
              !header.length
            )
              return null;

            return (
              // 오버플로우 강력 보정 (사용자 보고 2026-06-02: <조건> 내용이 박스 밖으로
              // 나옴). grid 아이템 기본 min-width:auto 가 긴 줄·넓은 수식을 못 줄여
              // 박스를 밀어내는 함정 → min-w-0 + break-words 로 줄바꿈 강제. 넓은
              // display 수식은 가로 스크롤로 박스 안에 가둠 ([&_.katex-display]).
              <div
                data-condition-box={effectiveCols}
                className="border border-line-strong px-5 py-3 my-3 rounded-r2 bg-surface2 text-text not-italic w-fit max-w-full overflow-hidden [&_.katex-display]:overflow-x-auto"
              >
                {header.map((h, i) => (
                  <div key={`h-${i}`} className="min-w-0 break-words">
                    {h}
                  </div>
                ))}
                {cells}
              </div>
            );
          },
          img: ({ node, src: rawSrc, alt, title, className }) => {
            const figKey = (
              node?.properties as Record<string, unknown> | undefined
            )?.dataFigKey;
            const figureIndex =
              typeof figKey === "string" && /^img-\d+$/.test(figKey)
                ? Number(figKey.slice(4))
                : undefined;
            const action = figureAction(figureIndex);
            const src = typeof rawSrc === "string" ? rawSrc : "";
            if (!src) {
              return (
                <span className="text-muted text-sm">[{alt || "이미지"}]</span>
              );
            }
            // Stage 1c figure-row 멤버 — 중앙 정렬 span 없이 *직접 flex item* 으로
            // (box 폭 비례 flex share 적용). 그 외 경로는 기존 동작 그대로.
            const flexGrow = (
              node?.properties as Record<string, unknown> | undefined
            )?.dataFlexgrow as string | undefined;
            if (flexGrow) {
              return (
                <img
                  {...action}
                  src={src}
                  alt={alt || ""}
                  className="rounded-sm"
                  style={{
                    flexGrow: Number(flexGrow),
                    flexShrink: 1,
                    flexBasis: 0,
                    minWidth: 0,
                    maxWidth: "100%",
                    height: "auto",
                  }}
                />
              );
            }
            const { width, align } = parseImageTitle(title ?? undefined);
            const style: React.CSSProperties = {};
            const isFigureCrop = className?.includes("diagram-inline-img");
            if (width) style.width = width;
            if (!width) style.maxWidth = "100%";
            if (isFigureCrop && !width) {
              style.width = "min(320px, 100%)";
              style.height = "auto";
              style.maxHeight = 360;
              style.objectFit = "contain";
            }

            if (align === "left") {
              return (
                <img
                  src={src}
                  alt={alt || ""}
                  style={style}
                  {...action}
                  className="float-left mr-4 mb-2 rounded-sm"
                />
              );
            }
            if (align === "right") {
              return (
                <img
                  src={src}
                  alt={alt || ""}
                  style={style}
                  {...action}
                  className="float-right ml-4 mb-2 rounded-sm"
                />
              );
            }
            return (
              <span className="flex justify-center my-2">
                <img
                  {...action}
                  src={src}
                  alt={alt || ""}
                  style={style}
                  className="rounded-sm"
                />
              </span>
            );
          },
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </Tag>
  );
};

export default MarkdownRenderer;
