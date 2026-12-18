/**
 * «글로 옮김» — 그림이 아니라 글 상자(<보기> ㄱ~ㄹ · 자료 상자)였던 스캔 그림을 **본문 글**로 바꾼다.
 *
 * 그린 쪽이 쓰는 글(`f<n>.text.md`)은 `<보기>` · `<조건>` · `<상자>` 머리 한 줄(머리 뒤에 제목을 붙여도 된다) · 줄마다 한 칸.
 * 머리 없이 항목 표지((1) · ① …)로 시작하는 줄만 늘어선 목록도 받는다 — 제목 · 테두리 없는 칸 묶음 `<나란히>` 로 넣는다.
 * 본문에는 그것을 **인용 상자**(`> <보기>` · 줄마다 `> `)로 바꿔 넣는다 — 편집기 · 인식이 쓰는 꼴이고, 제품 렌더러
 * (`layoutQuotedBoxes` · `parseProblemContent` → `MarkdownRenderer`)가 **줄 하나를 칸 하나로** 지킨다(`boxBlock.ts` `native`).
 * 맨 `<상자>` 를 본문에 그대로 붙이면 첫 묶음(2026-12-17)에서 세 장이 지면에서 깨졌다:
 *   · 상자 제목 · 단위 · 수 아홉 개가 한 줄로 합쳐짐(흐름 글 상자는 «항목»으로만 칸을 가른다)
 *   · «<상자> 가족 …» — 머리 뒤 «가»를 조사로 읽어 머리가 아니게 되고 «<상자>» 가 글자로 찍힘
 *   · 닫는 «</보기>» — 제품이 모르는 꼴이라 글자로 찍힘
 * 그래서 머리 뒤 제목은 제 줄로 내리고, 닫는 꼴은 걷고, 머리가 없거나 상자 안에 상자 표기가 있으면 받지 않는다.
 * 기계 문(`gate.ts` `gateTextConversion`)이 넣은 결과를 제품 렌더 경로로 그려 다시 본다. **본문이 바뀌므로 검수 대상**이다.
 *
 * 본문의 그림 자리는 두 꼴이다(조사본 3,560문항 실측 2026-12-17: `[그림]` 3,321 · `[그림:n]` 239).
 *   · `[그림]` — n 번째 표지가 n 번째 그림이다(`figurePlacement.ts`). 그 표지를 글로 바꾼다.
 *   · `[그림:k]` 자리 줄 — k 번 그림의 자리 줄을 글로 바꾸고, 남은 자리 번호를 당긴다(`renumberFigureSlots`).
 * 보기 그림(«① [그림]»)을 글로 옮기는 것은 받지 않는다 — 보기 줄의 꼴이 바뀌어 손으로 다룰 일이다.
 */
import {
  boxHeaderMarkdown,
  parseBoxHeader,
  SIDE_BY_SIDE_LABEL,
} from "../../../src/lib/math/boxHeader";
import { renumberFigureSlots } from "../../../src/lib/problem/figureSlots";

/** 상자 표기(여는 꼴 · 닫는 꼴) — 칸 글 안에 있으면 받지 않는다. */
const BOX_TAG = /<\/?\s*(보기|조건|상자|나열|나란히)[^<>\n]*>/;
/** 닫는 꼴 — 제품 렌더러는 모른다(글자로 찍힌다). 줄 끝에 붙은 것까지 걷는다. */
const CLOSING_TAG = /\s*<\/\s*(보기|조건|상자)\s*>\s*$/;

export type TextBox =
  | { ok: true; header: string; lines: string[]; headless?: true }
  | { ok: false; why: string };

/**
 * 머리 없는 줄 목록(2026-12-19 — 원본 J10604-A71 f1 은 상자 없이 «(1) … (　)» 네 줄).
 * 줄마다 항목 표지((1) · ① · ㄱ. · 1.)로 시작하는 줄이 둘 이상이면 받는다 — 표지 없는 맨 글
 * («줄넘기 기록 …»)은 머리를 빠뜨린 자료 상자일 수 있어 여전히 받지 않는다.
 * 본문에는 제품의 «칸 묶음» `<나란히>`(제목 · 테두리 없이 줄 하나가 칸 하나, `boxHeader.ts`)로 넣는다 —
 * 맨 줄을 붙이면 렌더러가 한 문단으로 잇는다.
 */
const HEADLESS_ITEM = /^(?:\(\d{1,2}\)|\d{1,2}[.)]|[①-⑳]|[ㄱ-ㅎ]\.)/;
const HEADLESS_HEADER = boxHeaderMarkdown(SIDE_BY_SIDE_LABEL, 1);
const isHeadlessList = (lines: readonly string[]) =>
  lines.length >= 2 && lines.every((line) => HEADLESS_ITEM.test(line));

/** 그린 쪽의 글 상자 → 머리(`<보기>` …)와 칸 줄들. 머리 뒤에 붙은 제목은 첫 칸 줄이 된다. */
export function textBoxLines(text: string): TextBox {
  const raw = text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.replace(CLOSING_TAG, "").trim())
    .filter(Boolean);
  const first = raw[0];
  if (!first) return { ok: false, why: "글이 비었다" };
  const header = parseBoxHeader(first);
  if (!header && isHeadlessList(raw)) {
    const nestedItem = raw.find(
      (line) => BOX_TAG.test(line) || line.startsWith(">"),
    );
    if (nestedItem)
      return {
        ok: false,
        why: `상자 안에 상자 · 인용 표기가 있다: ${nestedItem}`,
      };
    return { ok: true, header: HEADLESS_HEADER, lines: raw, headless: true };
  }
  if (!header || !["보기", "조건", "상자"].includes(header.label))
    return {
      ok: false,
      why: "글 상자 머리(<보기> · <조건> · <상자>)가 첫 줄에 없다",
    };
  const title = first.slice(header.length).trim();
  const lines = [...(title ? [title] : []), ...raw.slice(1)];
  if (!lines.length) return { ok: false, why: "상자 안 글이 없다" };
  const nested = lines.find(
    (line) => BOX_TAG.test(line) || line.startsWith(">"),
  );
  if (nested)
    return { ok: false, why: `상자 안에 상자 · 인용 표기가 있다: ${nested}` };
  return { ok: true, header: first.slice(0, header.length), lines };
}

/** 글 상자 → 본문에 넣을 인용 상자. */
export function textBoxMarkdown(
  text: string,
): { ok: true; markdown: string } | { ok: false; why: string } {
  const box = textBoxLines(text);
  if (!box.ok) return box;
  return {
    ok: true,
    markdown: [`> ${box.header}`, ...box.lines.map((line) => `> ${line}`)].join(
      "\n",
    ),
  };
}

export interface TextConversion {
  ok: true;
  content: string;
  /** 남는 그림의 옛 번호(0부터) — 그림 칸 넷을 이 차례로 거른다 */
  keep: number[];
  choiceFigureIndex: number[];
}

export type TextConversionResult = TextConversion | { ok: false; why: string };

const BARE = "[그림]";
const SLOT_LINE = /^\s*\[그림:(\d+)\]\s*$/;

export function composeTextConversion(
  content: string,
  figureCount: number,
  choiceFigureIndex: readonly number[],
  texts: ReadonlyMap<number, string>,
): TextConversionResult {
  if (texts.size === 0)
    return {
      ok: true,
      content,
      keep: range(figureCount),
      choiceFigureIndex: [...choiceFigureIndex],
    };
  for (const n of texts.keys()) {
    if (!(n >= 0 && n < figureCount))
      return { ok: false, why: `그림 번호가 범위 밖이다: f${n}` };
    if ((choiceFigureIndex[n] ?? 0) !== 0)
      return { ok: false, why: `보기 그림을 글로 옮김 — 손으로 다룬다: f${n}` };
  }
  const hasSlots = /\[그림:\d+\]/.test(content);
  const hasBare = content.includes(BARE);
  if (hasSlots && hasBare)
    return {
      ok: false,
      why: "본문에 [그림] 과 [그림:n] 이 섞였다 — 손으로 다룬다",
    };
  const blocks = new Map<number, string>();
  for (const [n, text] of texts) {
    const box = textBoxMarkdown(text);
    if (!box.ok) return { ok: false, why: `f${n}: ${box.why}` };
    blocks.set(n, box.markdown);
  }
  const block = (n: number) => blocks.get(n)!;

  let next: string;
  if (hasSlots) {
    const lines = content.split("\n");
    const replaced = new Set<number>();
    const out = lines.map((line, i) => {
      const m = SLOT_LINE.exec(line.replace(/\r$/, ""));
      if (!m) return line;
      const n = Number(m[1]) - 1;
      if (!texts.has(n)) return line;
      replaced.add(n);
      // 인용 상자 바로 뒤 줄은 상자에 붙는다(마크다운 «게으른 이어짐») — 빈 줄로 끊는다
      const next = lines[i + 1];
      return block(n) + (next !== undefined && next.trim() !== "" ? "\n" : "");
    });
    if (replaced.size !== texts.size)
      return { ok: false, why: "옮길 그림의 자리 줄을 본문에서 못 찾았다" };
    const keep = range(figureCount).filter((n) => !texts.has(n));
    next = renumberFigureSlots(out.join("\n"), (bank) => {
      const at = keep.indexOf(bank - 1);
      return at < 0 ? null : at + 1;
    });
  } else {
    const parts = content.split(BARE);
    if (parts.length - 1 !== figureCount)
      return { ok: false, why: "[그림] 표지 수가 그림 수와 다르다" };
    next = parts[0]!;
    for (let n = 0; n < figureCount; n += 1) {
      if (texts.has(n)) {
        // 표지가 줄 가운데에 있으면 글 상자를 제 줄로 세운다
        const before = next.endsWith("\n") || next === "" ? "" : "\n";
        const rest = parts[n + 1]!;
        // 인용 상자 바로 뒤 줄은 상자에 붙는다(마크다운 «게으른 이어짐») — 뒤에 글이 있으면 빈 줄로 끊는다
        const after =
          rest.trim() === "" || /^[ \t]*\n[ \t]*\n/.test(rest)
            ? ""
            : rest.startsWith("\n")
              ? "\n"
              : "\n\n";
        next += before + block(n) + after;
      } else next += BARE;
      next += parts[n + 1]!;
    }
  }
  const keep = range(figureCount).filter((n) => !texts.has(n));
  return {
    ok: true,
    content: next,
    keep,
    choiceFigureIndex:
      choiceFigureIndex.length === figureCount
        ? keep.map((n) => choiceFigureIndex[n]!)
        : [], // 짝이 온전하지 않았으면 «모른다»(빈 배열) 그대로
  };
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
