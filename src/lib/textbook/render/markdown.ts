import katex from "katex";
import remarkParse from "remark-parse";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import { unified } from "unified";
import { separateAdjacentMathSpans } from "@/lib/math/segments";
import {
  dropUnbalancedLeftRight,
  repeatingDigitsToDots,
} from "@/lib/math/textPreprocess";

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

/**
 * KaTeX 가 거절한 수식만 은행 지면 · 화면이 그리는 꼴로 다시 읽는다 — 오늘 그려지는 수식의 바이트는 그대로다.
 * 한글 문서 변환이 남긴 `\mathrm{\left\{ }` 는 `\left` 를 KaTeX 가 먼저 닫는 묶음 안에 두어 멈췄다(10차 —
 * 운영 은행 풀이 2글). 껍질만 벗기고, 그래도 짝이 어긋나면 은행 전처리의 마지막 안전망처럼 평범한 괄호로 둔다.
 * 은행 안전망은 `\leftarrow` 도 `\left` 로 세므로 거절된 수식에만 쓴다.
 */
function bankLeftRight(tex: string): string {
  return dropUnbalancedLeftRight(
    tex.replace(
      /\\mathrm\{\s*(\\(?:left|right)(?![a-zA-Z])\s*(?:\\[{}|]|\\[a-zA-Z]+|[()[\]|./<>]))\s*\}/g,
      "$1",
    ),
  );
}

function renderMath(tex: string, displayMode: boolean): string {
  try {
    return renderKatex(tex, displayMode);
  } catch (error) {
    const repaired = bankLeftRight(tex);
    if (repaired === tex || !(error instanceof katex.ParseError)) throw error;
    return renderKatex(repaired, displayMode);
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

/** A plain-text label with mathematical notation; all non-math bytes stay escaped text. */
export function renderTextbookLabel(label: string): string {
  const root = parser.parse(label) as unknown as MarkdownNode;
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
      escapeHtml(label.slice(at, position.start.offset)) +
      renderMath(node.value ?? "", false);
    at = position.end.offset;
  }
  return html + escapeHtml(label.slice(at));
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

/** remark-math 가 `$` 를 품은 수식으로 읽었는가 — KaTeX 는 수식 모드의 `$` 를 받지 않는다. */
const mathHoldsDollar = (node: MarkdownNode): boolean =>
  node.type === "inlineMath" || node.type === "math"
    ? (node.value ?? "").includes("$")
    : (node.children ?? []).some(mathHoldsDollar);

/**
 * 교재가 읽는 마크다운 나무. 붙은 두 수식 `$A$$B$` 는 remark-math 가 수식 하나 «A$$B» 로 읽어 KaTeX 가
 * 던진다(채움 · 발행이 그 글에서 멈췄다 — 10차). 은행 지면 · 화면은 두 수식 사이를 한 칸 띄워
 * 그린다(`canonicalizeMathSpans`) — 그렇게 읽힌 글만 같은 자리를 띄워 다시 읽는다. 오늘 그려지는 글은
 * 그대로 읽으므로 그 바이트는 바뀌지 않는다.
 */
function parseRenderedMarkdown(markdown: string): MarkdownNode {
  const root = parser.parse(markdown) as unknown as MarkdownNode;
  return mathHoldsDollar(root)
    ? (parser.parse(
        separateAdjacentMathSpans(markdown),
      ) as unknown as MarkdownNode)
    : root;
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
  return render(parseRenderedMarkdown(markdown));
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
