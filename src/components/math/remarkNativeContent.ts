import type { Root, RootContent, Text } from "mdast";

import { negationSpans } from "@/lib/promptNegation";

/** Only prose containers can be empty; math, breaks, rules, cells and media carry intent. */
function isEmptyQuoteContent(node: RootContent): boolean {
  if (node.type === "text") return node.value.trim() === "";
  if (
    node.type === "blockquote" ||
    node.type === "paragraph" ||
    node.type === "emphasis" ||
    node.type === "strong"
  )
    return node.children.every((child) => isEmptyQuoteContent(child));
  return false;
}

/** Empty OCR quotes also reach the legacy saved-Markdown path. */
export function remarkEmptyBlockquotes() {
  return (tree: Root) => {
    const visit = (parent: { children: RootContent[] }) => {
      parent.children = parent.children.filter((node) => {
        if ("children" in node) visit(node as { children: RootContent[] });
        // OCR can emit a bare `>`; reparsing a serialized condition box can also
        // leave one before the rebuilt box. Do not give that empty AST a border.
        // Never infer emptiness from rendered text: an answer rule, phantom math,
        // blank table cell or image can be meaningful without visible words.
        return node.type !== "blockquote" || !isEmptyQuoteContent(node);
      });
    };
    visit(tree);
  };
}

/**
 * 보기 줄 — 줄 첫머리의 ①~⑳. 검수 카드의 읽기 보기 · `MathText` 는 보기를 발문과 같은 문단으로 받는다
 * («옳지 않은 것은?\n① …»). 그 줄부터 문단 끝까지는 보기다.
 */
const CHOICE_AT_START = /^[^\S\n]*[①-⑳]/;
const CHOICE_AFTER_NEWLINE = /\n[^\S\n]*[①-⑳]/;

/** 글 마디 하나를 부정어 자리에서 갈라 그 자리만 굵은 밑줄(`strong.underline`)로 */
function splitNegation(node: Text): RootContent[] {
  const spans = negationSpans(node.value);
  if (!spans.length) return [node];
  const result: RootContent[] = [];
  let start = 0;
  for (const span of spans) {
    if (span.start > start)
      result.push({ type: "text", value: node.value.slice(start, span.start) });
    result.push({
      type: "strong",
      children: [
        {
          type: "text",
          value: node.value.slice(span.start, span.end),
        } satisfies Text,
      ],
      data: { hProperties: { className: ["underline"] } },
    });
    start = span.end;
  }
  if (start < node.value.length)
    result.push({ type: "text", value: node.value.slice(start) });
  return result;
}

/**
 * 상자(〈보기〉 · 〈조건〉 · 나란히)와 보기 줄은 발문이 아니다 — 서술 «ㄱ. …같지 않은 것은 둘이다» · 보기 «④ 0이 아닌 것은
 * 하나뿐이다»를 굵게 하지 않는다. 보기 줄은 문단 안에서 줄 첫머리(문단 처음 · 줄바꿈 뒤)의 ①~⑳ 부터 문단 끝까지다.
 * 부정어가 없으면 마디를 가르지 않는다 — 마크업이 오늘 그대로다.
 */
function emphasizeNegationIn(parent: { children: RootContent[] }) {
  let choices = false;
  let lineStart = true;
  parent.children = parent.children.flatMap((node): RootContent[] => {
    if (choices || node.type === "blockquote") return [node];
    if (node.type === "break") {
      lineStart = true;
      return [node];
    }
    if (node.type !== "text") {
      lineStart = false;
      if ("children" in node)
        emphasizeNegationIn(node as { children: RootContent[] });
      return [node];
    }
    const value = node.value;
    const cut =
      lineStart && CHOICE_AT_START.test(value)
        ? 0
        : (CHOICE_AFTER_NEWLINE.exec(value)?.index ?? -1);
    lineStart = value.endsWith("\n");
    if (cut < 0) return splitNegation(node);
    choices = true;
    const head = value.slice(0, cut);
    if (!negationSpans(head).length) return [node];
    return [
      ...splitNegation({ type: "text", value: head }),
      { type: "text", value: value.slice(cut) },
    ];
  });
}

/**
 * 발문 부정어의 굵은 밑줄(원장님 2026-12-08 «수학이든, 영어든, 어떤 문제라도 부정적인, «않는» 같은 경우 볼드 밑줄»).
 * 어느 낱말을 언제 굵게 하나는 `lib/promptNegation.ts` 한 곳이다 — 영어 발문(`EnglishUnderlineText`)도 같은 함수를 부른다.
 * 이 플러그인은 **발문을 그리는 렌더러만** 단다(`ProblemContent` · `NativeProblem` · 검수 카드의 읽기 보기) — 정답 · 해설 ·
 * 보기를 따로 그리는 `MathText` 는 안 단다. 지면 DOM 이 곧 인쇄 · PDF · HWPX 라 `strong`(굵기) + `underline` 이 그대로 간다.
 */
export function remarkNegationEmphasis() {
  return (tree: Root) => emphasizeNegationIn(tree);
}

/** Native OCR figure anchors and negation emphasis only. */
export function remarkNativeContent(options: {
  figureCount: number;
  emphasizeNegation: boolean;
}) {
  return (tree: Root) => {
    const visit = (parent: { children: RootContent[] }) => {
      parent.children = parent.children.flatMap((node): RootContent[] => {
        if (node.type !== "text") {
          if ("children" in node) visit(node as { children: RootContent[] });
          return [node];
        }
        const result: RootContent[] = [];
        let start = 0;
        for (const match of node.value.matchAll(/\[그림\s*(\d+)\]/g)) {
          const figure = Number(match[1]);
          if (figure < 1 || figure > options.figureCount) continue;
          if (match.index > start)
            result.push({
              type: "text",
              value: node.value.slice(start, match.index),
            });
          result.push({
            type: "image",
            url: `#mathgen-figure-${figure}`,
            alt: `문항 그림 ${figure}`,
          });
          start = match.index + match[0].length;
        }
        if (start === 0) return [node];
        if (start < node.value.length)
          result.push({ type: "text", value: node.value.slice(start) });
        return result;
      });
    };
    visit(tree);
    if (options.emphasizeNegation) emphasizeNegationIn(tree);
  };
}
