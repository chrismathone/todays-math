import katex from "katex";
import remarkParse from "remark-parse";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import { unified } from "unified";
import { separateAdjacentMathSpans } from "@/lib/math/segments";
import { repeatingDigitsToDots } from "@/lib/math/textPreprocess";

export const escapeHtml = (text: string): string =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
interface MarkdownNode {
  type: string;
  value?: string;
  children?: MarkdownNode[];
  depth?: number;
  ordered?: boolean;
  start?: number;
  url?: string;
  alt?: string;
  lang?: string;
  position?: { start: { offset: number }; end: { offset: number } };
}
const parser = unified().use(remarkParse).use(remarkMath).use(remarkGfm);
/** 교재 렌더러가 읽는 마크다운 나무(GFM 포함) — 그림 자리가 마디를 가르는지 볼 때 쓴다(`slotCut.ts`). */
export const parseTextbookMarkdown = (markdown: string): unknown =>
  parser.parse(markdown);

/** 괄호 세 겹인 계산식은 괄호의 크기 차이를 지키면서 연산 기호에서 줄을 넘긴다. */
function breakNestedArithmetic(tex: string): string {
  const fences = /\\(left|right)(\\[{}]|[[\]()])/g;
  if (
    tex.match(fences)?.join(" ") !==
    "\\left[ \\left\\{ \\left( \\right) \\right\\} \\right]"
  )
    return tex;
  if (!/^[\da-zA-Z+\-=\s]+$/.test(tex.replace(fences, ""))) return tex;
  return tex.replace(fences, (_, side: string, fence: string) => {
    const size =
      fence === "(" || fence === ")"
        ? "big"
        : fence.startsWith("\\")
          ? "Big"
          : "bigg";
    return "\\" + size + side[0] + fence;
  });
}

/** `\left` · `\right` 가 같은 `{…}` 묶음 안에서 짝을 못 찾는가(`\leftarrow` 같은 명령은 세지 않는다). */
export function unpairedLeftRight(tex: string): boolean {
  const open: number[] = [0];
  for (let i = 0; i < tex.length; i++) {
    const command = /^\\(left|right)(?![a-zA-Z])/.exec(tex.slice(i, i + 7));
    if (command) {
      if (command[1] === "left") open[open.length - 1]++;
      else if (open[open.length - 1]-- === 0) return true;
      i += command[0].length - 1;
    } else if (tex[i] === "\\") i++;
    else if (tex[i] === "{") open.push(0);
    else if (tex[i] === "}" && open.length > 1 && open.pop() !== 0) return true;
  }
  return open.some((count) => count !== 0);
}

/**
 * KaTeX 가 거절한 수식만 은행 지면 · 화면이 그리는 꼴로 다시 읽는다 — 오늘 그려지는 수식의 바이트는 그대로다.
 * 한글 문서 변환이 남긴 `\mathrm{\left\{ }` 는 `\left` 를 KaTeX 가 먼저 닫는 묶음 안에 두어 멈췄다(10차 —
 * 운영 은행 풀이 2글). 껍질만 벗겨 크기 괄호로 그려 보고, 그래도 짝이 어긋나 거절되면 은행 전처리의 마지막
 * 안전망처럼 평범한 괄호로 둔다. 짝은 `\leftarrow` · `\rightarrow` 를 세지 않고 센다(은행 안전망은 센다).
 * 고친 수식도 거절되면 원래 수식의 오류를 던진다.
 */
function renderMath(tex: string, displayMode: boolean): string {
  try {
    return renderKatex(tex, displayMode);
  } catch (error) {
    if (!(error instanceof katex.ParseError)) throw error;
    const unwrapped = tex.replace(
      /\\mathrm\{\s*(\\(?:left|right)(?![a-zA-Z])\s*(?:\\[{}|]|\\[a-zA-Z]+|[()[\]|./<>]))\s*\}/g,
      "$1",
    );
    let refused: unknown = error;
    if (unwrapped !== tex)
      try {
        return renderKatex(unwrapped, displayMode);
      } catch (next) {
        refused = next;
      }
    if (refused instanceof katex.ParseError && unpairedLeftRight(unwrapped))
      try {
        return renderKatex(
          // `\left.` · `\right.` 의 `.` 은 보이지 않는 괄호다 — 명령과 함께 걷는다.
          unwrapped.replace(/\\(?:left|right)(?![a-zA-Z])(?:\s*\.)?/g, ""),
          displayMode,
        );
      } catch {
        // The formula's own error says where the manuscript is wrong.
      }
    throw error;
  }
}

function renderKatex(tex: string, displayMode: boolean): string {
  if (
    /\\(?:href|url|includegraphics|html\w*|def|gdef|newcommand|renewcommand)\b/.test(
      tex,
    )
  )
    throw new Error("지원하지 않는 수식 명령입니다.");
  const html = katex.renderToString(
    repeatingDigitsToDots(displayMode ? tex : breakNestedArithmetic(tex)),
    {
      throwOnError: true,
      strict: false,
      // 원고의 HTML 명령은 위에서 거절하고, 순환소수 변환이 넣은 점만 허용한다.
      trust: (context) =>
        context.command === "\\htmlClass" && context.class === "repeat-dot",
      output: "html",
      displayMode,
      maxExpand: 1000,
      maxSize: 20,
    },
  );
  if (html.includes("katex-error") || /#cc0000/i.test(html))
    throw new Error("수식 렌더 실패");
  return `<span data-textbook-math>${html}</span>`;
}

const MATH_OPEN = "<span data-textbook-math>";
const KATEX_OPEN = '<span class="katex">';
const PIECE_OPEN = '<span class="katex-base">';
const NOWRAP_STYLE = "white-space:nowrap";

/** `from` 에 선 `<span …>` 의 짝인 `</span>` 끝 자리 — 겹친 span 을 센다. 짝이 없으면 -1 */
function spanEnd(html: string, from: number): number {
  const tags = /<span\b[^>]*>|<\/span>/g;
  tags.lastIndex = from;
  let depth = 0;
  for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
    depth += tag[0] === "</span>" ? -1 : 1;
    if (depth === 0) return tag.index + tag[0].length;
  }
  return -1;
}

/** `[start, end)` 안의 바로 아래 자식 `<span>` 들의 자리 */
function childSpans(
  html: string,
  start: number,
  end: number,
): { at: number; end: number }[] {
  const kids: { at: number; end: number }[] = [];
  for (let at = start; at < end;) {
    const next = html.indexOf("<span", at);
    if (next < 0 || next >= end) break;
    const close = spanEnd(html, next);
    if (close < 0 || close > end) break;
    kids.push({ at: next, end: close });
    at = close;
  }
  return kids;
}

/**
 * 인라인 수식 하나(`<span data-textbook-math>…</span>`)의 줄 끝을 수식에 붙인 HTML — 붙일 수 없는 꼴이면 null.
 * 조각이 하나면 `.katex` 에 nowrap 을 단다(구조를 안 바꾼다 — 해설의 분수 간격 CSS 가 조각을 `>` 로 찾는다).
 * 조각이 여럿이면 마지막 조각 하나만 nowrap 상자에 넣는다 — 앞 조각 사이의 줄바꿈 자리(`+` · `=` 뒤)는 그대로다.
 */
function pinMathEnd(math: string): string | null {
  if (!math.startsWith(MATH_OPEN + KATEX_OPEN)) return null;
  const katexAt = MATH_OPEN.length;
  const katexEnd = spanEnd(math, katexAt);
  const html = childSpans(
    math,
    katexAt + KATEX_OPEN.length,
    katexEnd - "</span>".length,
  );
  const htmlBox = html.length === 1 ? html[0]! : null;
  if (!htmlBox || !math.startsWith('<span class="katex-html"', htmlBox.at))
    return null;
  const openEnd = math.indexOf(">", htmlBox.at) + 1;
  const kids = childSpans(math, openEnd, htmlBox.end - "</span>".length);
  const last = kids.at(-1);
  if (!last || !math.startsWith(PIECE_OPEN, last.at)) return null;
  const pieces = kids.filter((k) => math.startsWith(PIECE_OPEN, k.at)).length;
  if (pieces === 1)
    return `${MATH_OPEN}<span class="katex" style="${NOWRAP_STYLE}">${math.slice(katexAt + KATEX_OPEN.length)}`;
  return `${math.slice(0, last.at)}<span style="${NOWRAP_STYLE}">${math.slice(last.at, last.end)}</span>${math.slice(last.end)}`;
}

/**
 * 수식 바로 뒤의 문장부호 하나가 줄 머리로 떨어지지 않게 수식의 끝을 붙든다(조판기 v6 · 2026-12-17).
 *
 * KaTeX 의 조각(`.katex-base`)은 원자 인라인이라 Chrome 이 그 뒤에서 줄을 끊는다 — 좁은 칸에서 «$BD = 8\text{cm}$, …» 의
 * 쉼표가 다음 줄 머리에 섰다. 줄바꿈 금지 글자(U+2060)로는 안 막힌다(칸 판 12-17 실측). 마지막 조각을 감싼 상자가
 * nowrap 이면 막힌다 — 학습지의 `pinLastPiece`(`rehypeMathNowrap.ts`, D-164 ⑴)와 같은 방식이다.
 * 칸 판 작업본은 수식 전체와 부호를 nowrap 상자로 묶었는데, 그러면 수식 안 줄바꿈 자리도 막혀 칸보다 넓은 식이 칸 밖으로
 * 나간다(Chromium 실측 · `textbookMathPunctuation.integration.test.ts`). 그래서 끝만 붙든다.
 * 부호는 수식 밖 본문 글자 그대로다. 블록 수식 · 부호가 뒤따르지 않는 수식 · 이미 붙든 수식은 그대로 둔다.
 * 그린 HTML 위에서 하는 일이다 — 교재 문항 블록(`renderProblemHtml`)과 해설 별책(`solutions.ts`)의 조각이 부른다.
 */
export function bindMathPunctuation(html: string): string {
  let out = "";
  let at = 0;
  for (;;) {
    const start = html.indexOf(MATH_OPEN, at);
    if (start < 0) return out + html.slice(at);
    const end = spanEnd(html, start);
    if (end < 0) return out + html.slice(at);
    const math = html.slice(start, end);
    const pinned = /^[,.;:!?)\]]/.test(html.slice(end, end + 1))
      ? pinMathEnd(math)
      : null;
    out += html.slice(at, start) + (pinned ?? math);
    at = end;
  }
}

/** A plain-text label with mathematical notation; all non-math bytes stay escaped text. */
export function renderTextbookLabel(label: string): string {
  return renderRead(
    label,
    (root, text) => {
      const math: MarkdownNode[] = [];
      const visit = (node: MarkdownNode) => {
        if (node.type === "inlineMath" || node.type === "math") math.push(node);
        else node.children?.forEach(visit);
      };
      visit(root);
      let at = 0,
        html = "";
      for (const node of math) {
        const position = node.position!;
        html +=
          escapeHtml(text.slice(at, position.start.offset)) +
          renderMath(node.value ?? "", false);
        at = position.end.offset;
      }
      return html + escapeHtml(text.slice(at));
    },
    () => false,
  );
}

/** Keep paragraphs, formulas, tables and fenced code intact; long lists can cross pages. */
export function splitTextbookMarkdown(
  source: string,
  parseSource = source,
): string[] {
  const root = parser.parse(parseSource) as unknown as MarkdownNode;
  const parts: string[] = [];
  const slice = (node: MarkdownNode) =>
    source.slice(node.position!.start.offset, node.position!.end.offset);
  for (const node of root.children ?? []) {
    if (node.type !== "list" || (node.children?.length ?? 0) <= 4) {
      parts.push(slice(node));
      continue;
    }
    const items = node.children!;
    for (let at = 0; at < items.length; at += 4) {
      let part = source.slice(
        items[at].position!.start.offset,
        items[Math.min(at + 3, items.length - 1)].position!.end.offset,
      );
      // Markdown commonly uses "1." for every item; preserve its rendered numbering.
      if (node.ordered)
        part = part.replace(
          /^(\s*)\d+([.)]\s)/,
          `$1${(node.start ?? 1) + at}$2`,
        );
      parts.push(part);
    }
  }
  return parts.length ? parts : [source];
}

/** Do not split hidden answers at their internal paragraph breaks. */
export function splitRecallMarkdown(source: string): string[] {
  const masked = source.replace(
    /\[\[([\s\S]*?)\]\]|\{\{([\s\S]*?)\}\}/g,
    (marker) => "a".repeat(marker.length),
  );
  const parts: string[] = [];
  for (const part of splitTextbookMarkdown(source, masked)) {
    // The sentence prompt and its writing space belong together.
    if (part.trimStart().startsWith("{{") && parts.length)
      parts[parts.length - 1] += `\n\n${part}`;
    else parts.push(part);
  }
  return parts;
}

/**
 * 붙은 두 수식 `$A$$B$` 를 remark-math 는 수식 하나 «A$$B» 로 읽고 KaTeX 는 수식 모드의 `$` 를 거절한다
 * (채움 · 발행이 그 글에서 멈췄다 — 10차). 은행 지면 · 화면은 두 수식 사이를 한 칸 띄워 그린다
 * (`canonicalizeMathSpans`). 그렇게 읽혀 거절된 수식의 자리 안에서만 같은 자리를 띄운 글을 돌려준다 — 다시
 * 읽을 것이 없으면 `undefined`. 수식 밖의 글(코드 · 표)과 그려지는 수식은 한 바이트도 바꾸지 않는다.
 */
export function rereadAdjacentMath(
  markdown: string,
  root = parser.parse(markdown) as unknown as MarkdownNode,
  displayOf: (node: MarkdownNode) => boolean = (node) => node.type === "math",
): string | undefined {
  let reread = "",
    at = 0;
  const visit = (node: MarkdownNode) => {
    if (node.type !== "inlineMath" && node.type !== "math") {
      node.children?.forEach(visit);
      return;
    }
    if (!(node.value ?? "").includes("$")) return;
    try {
      renderMath(node.value ?? "", displayOf(node));
      return;
    } catch {
      const { start, end } = node.position!;
      reread +=
        markdown.slice(at, start.offset) +
        separateAdjacentMathSpans(markdown.slice(start.offset, end.offset));
      at = end.offset;
    }
  };
  visit(root);
  reread += markdown.slice(at);
  return reread === markdown ? undefined : reread;
}

/**
 * 교재가 읽는 마크다운 나무로 그린다. 원래 나무를 먼저 그리고, 던질 때만 붙은 수식을 띄워 다시 읽는다 —
 * 오늘 그려지는 글의 바이트는 구조로 바뀌지 않는다. 다시 읽은 글도 던지면 원래 글의 오류를 던진다.
 */
function renderRead(
  markdown: string,
  render: (root: MarkdownNode, markdown: string) => string,
  displayOf?: (node: MarkdownNode) => boolean,
): string {
  const root = parser.parse(markdown) as unknown as MarkdownNode;
  try {
    return render(root, markdown);
  } catch (error) {
    const reread = rereadAdjacentMath(markdown, root, displayOf);
    if (reread === undefined) throw error;
    try {
      return render(parser.parse(reread) as unknown as MarkdownNode, reread);
    } catch {
      throw error;
    }
  }
}

/** A shared semantic Markdown renderer with no raw HTML, URL fetches or user-trusted KaTeX commands. */
export function renderTextbookMarkdown(markdown: string): string {
  const render = (node: MarkdownNode): string => {
    const body = () => (node.children ?? []).map(render).join("");
    switch (node.type) {
      case "root":
        return body();
      case "text":
        return escapeHtml(node.value ?? "").replace(/\n/g, "<br>");
      case "html":
        return escapeHtml(node.value ?? "");
      case "paragraph":
        return `<p>${body()}</p>`;
      case "heading": {
        const level = Math.min(6, Math.max(1, node.depth ?? 2));
        return `<h${level}>${body()}</h${level}>`;
      }
      case "strong":
        return `<strong>${body()}</strong>`;
      case "emphasis":
        return `<em>${body()}</em>`;
      case "delete":
        return `<del>${body()}</del>`;
      case "blockquote":
        return `<blockquote>${body()}</blockquote>`;
      case "list":
        return node.ordered
          ? `<ol start="${node.start ?? 1}">${body()}</ol>`
          : `<ul>${body()}</ul>`;
      case "listItem":
        return `<li>${body()}</li>`;
      case "break":
        return "<br>";
      case "thematicBreak":
        return "<hr>";
      case "inlineCode":
        return `<code>${escapeHtml(node.value ?? "")}</code>`;
      case "code":
        return `<pre><code>${escapeHtml(node.value ?? "")}</code></pre>`;
      case "link":
        return body();
      case "image":
        throw new Error(
          "Markdown 이미지는 고정 이미지 블록·자산으로 옮겨 주세요.",
        );
      case "definition":
        return "";
      case "table":
        return `<table><tbody>${body()}</tbody></table>`;
      case "tableRow":
        return `<tr>${body()}</tr>`;
      case "tableCell":
        return `<td>${body()}</td>`;
      case "math":
      case "inlineMath":
        return renderMath(node.value ?? "", node.type === "math");
      default:
        throw new Error(`지원하지 않는 Markdown 요소: ${node.type}`);
    }
  };
  return renderRead(markdown, render);
}

export type RecallPiece =
  | { kind: "text"; markdown: string }
  | { kind: "blank"; scope: "keyword" | "sentence"; teacherAnswer?: string };
/** Explicit legacy marker adapter. Hidden answer text is removed before a student render model exists. */
export function recallPieces(
  source: string,
  phase: "study" | "keywords" | "sentences",
  includeTeacherAnswer = false,
): RecallPiece[] {
  const pieces: RecallPiece[] = [];
  let at = 0;
  const mathEnd = (index: number): number => {
    if (source[index] !== "$" || source[index - 1] === "\\") return index;
    const delimiter = source.startsWith("$$", index) ? "$$" : "$";
    let end = source.indexOf(delimiter, index + delimiter.length);
    while (end >= 0 && source[end - 1] === "\\")
      end = source.indexOf(delimiter, end + delimiter.length);
    return end < 0 ? index : end + delimiter.length;
  };
  for (let index = 0; index < source.length;) {
    const afterMath = mathEnd(index);
    if (afterMath > index) {
      index = afterMath;
      continue;
    }
    const opening = source.slice(index, index + 2);
    if (opening === "]]" || opening === "}}")
      throw new Error("짝이 맞지 않는 백지 표기입니다.");
    if (opening !== "[[" && opening !== "{{") {
      index++;
      continue;
    }
    const keyword = opening === "[[";
    const closing = keyword ? "]]" : "}}";
    let end = index + 2;
    for (; end < source.length;) {
      const afterInnerMath = mathEnd(end);
      if (afterInnerMath > end) {
        end = afterInnerMath;
        continue;
      }
      if (source.startsWith(closing, end)) break;
      if (/^(?:\[\[|\{\{|\]\]|\}\})/.test(source.slice(end)))
        throw new Error("짝이 맞지 않는 백지 표기입니다.");
      end++;
    }
    if (end >= source.length)
      throw new Error("짝이 맞지 않는 백지 표기입니다.");
    if (index > at)
      pieces.push({ kind: "text", markdown: source.slice(at, index) });
    const hidden = phase === "sentences" || (phase === "keywords" && keyword);
    pieces.push(
      hidden
        ? {
            kind: "blank",
            scope: keyword ? "keyword" : "sentence",
            ...(includeTeacherAnswer
              ? { teacherAnswer: source.slice(index + 2, end) }
              : {}),
          }
        : { kind: "text", markdown: source.slice(index + 2, end) },
    );
    at = end + 2;
    index = at;
  }
  if (at < source.length)
    pieces.push({ kind: "text", markdown: source.slice(at) });
  if (phase !== "study" && !pieces.some((p) => p.kind === "blank"))
    throw new Error("빈칸 단계에 숨길 핵심어·문장 표기를 입력하세요.");
  return pieces;
}
