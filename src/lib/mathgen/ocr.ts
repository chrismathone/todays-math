import { z } from "zod";
import { normalizeMathgenText } from "@/lib/math/normalizeMathgenText";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { blocksToMarkdown } from "./blocksToMarkdown";
import type { MathgenProblemData } from "./contracts";

const text = z.string().max(60000);
export const ContentBlockSchema = z.object({
  type: z.enum(["text", "equation", "equation_block", "table"]),
  value: text,
  rows: z.array(z.array(text).max(100)).max(100).default([]),
});
const blocks = z.array(ContentBlockSchema).max(1000);
const ChoiceSchema = z.object({
  number: z.number().int().min(1).max(20),
  contents: blocks,
});
const choices = z.array(ChoiceSchema).max(20);
const positiveScore = z.number().nonnegative().max(1000).optional();
const SubQuestionSchema = z.object({
  number: z.number().int().positive().max(1000),
  contents: blocks,
  choices: choices.optional(),
  score: positiveScore,
  printedScore: z.string().max(30).optional(),
  labelType: z.string().max(100).optional(),
});
const layout = z.enum(["auto", "1x5", "2x3", "3x2", "5x1"]);
export const MathgenProblemDataSchema = z.object({
  contentEdited: z.boolean().optional(),
  /** 인쇄된 문제 번호 — 모델이 번호를 못 읽으면 없다(원장님 2026-12-13 «14번 인식») */
  number: z.number().int().positive().max(10000).optional(),
  blocks,
  choiceGroups: choices,
  subQuestions: z.array(SubQuestionSchema).max(100),
  score: positiveScore,
  printedScore: z.string().max(30).optional(),
  labelType: z.string().max(100).optional(),
  topic: z.string().max(1000).optional(),
  confidence: z.enum(["high", "medium", "low"]),
  choicesLayout: layout,
  bodyMissing: z.boolean(),
  choicesMissing: z.boolean(),
});
/**
 * 그림 자리 — 정본은 `box: [yMin, xMin, yMax, xMax]`. 문항 크롭 지시문의 그림 규칙(`FIGURES`)이 쪽 인식과 같은
 * `bbox: {left, top, width, height}` 꼴을 보여 주어, 모델이 그 꼴로 내면 응답 전체가 버려졌다(원장님 2026-12-13
 * 경명여고 공수1 기말 4번 · 6번 — 본문 · 보기를 다 읽고도 두 번 거절). 그 꼴도 같은 자리로 받는다.
 */
const bboxAsBox = (value: unknown) => {
  if (!value || typeof value !== "object") return value;
  const item = value as Record<string, unknown>;
  const b = item.bbox as Record<string, unknown> | undefined;
  if (item.box !== undefined || !b || typeof b !== "object") return value;
  const [left, top, width, height] = [b.left, b.top, b.width, b.height];
  if (![left, top, width, height].every((n) => typeof n === "number"))
    return value;
  const { bbox: _bbox, ...rest } = item;
  void _bbox;
  return {
    ...rest,
    box: [
      top as number,
      left as number,
      (top as number) + (height as number),
      (left as number) + (width as number),
    ],
  };
};
const NativeBoxSchema = z.preprocess(
  bboxAsBox,
  z.object({
    box: z.tuple([z.number(), z.number(), z.number(), z.number()]),
    label: z.string().max(1000).optional(),
    kind: z.string().max(30).optional(),
  }),
);
export const NativeOcrItemSchema = z.object({
  answer: text.optional(),
  // 번호가 크롭 밖으로 잘렸거나 흐리면 모델은 0 을 낸다 — 응답 전체를 버리지 않고 «번호 모름»으로 받는다.
  // 2026-12-13 14번: 본문 · 보기를 다 읽고도 number 0 하나로 네 번 거절됐다.
  number: z.preprocess(
    (v) => (v === 0 || v === null ? undefined : v),
    z.number().int().positive().max(10000).optional(),
  ),
  contents: blocks,
  choices: choices.default([]),
  subQuestions: z.array(SubQuestionSchema).max(100).default([]),
  score: positiveScore,
  printedScore: z.string().max(30).optional(),
  labelType: z.string().max(100).optional(),
  topic: z.string().max(1000).optional(),
  confidence: z.enum(["high", "medium", "low"]).default("low"),
  choicesLayout: layout.default("auto"),
  images: z.array(NativeBoxSchema).max(30).default([]),
  figures: z.array(NativeBoxSchema).max(30).default([]),
});
export type NativeOcrItem = z.infer<typeof NativeOcrItemSchema>;

/** 원장님 2026-12-04 «16번» — 영역이 «④»에서 끝나 «⑤»가 잘린 크롭의 경고(보기 수 경고 대신 하나만). */
export const CHOICES_TAIL_CUT_WARNING =
  "마지막 보기가 잘렸을 수 있습니다 — 영역을 넓혀 다시 인식해 주세요.";

/** 보기가 ①부터 차례로 다섯 개 미만 — 크롭 아래가 잘렸을 때의 모양. */
export function choicesTailCut(
  choices: {
    number: number;
    contents: { value: string; rows: string[][] }[];
  }[],
): boolean {
  return (
    choices.length > 0 &&
    choices.length < 5 &&
    choices.every(
      (c, i) =>
        c.number === i + 1 &&
        c.contents.some((b) => b.value.trim() || b.rows.length),
    )
  );
}

/** Preserve explicit completeness signals without guessing types from verbs. */
export function normalizeNativeOcr(item: NativeOcrItem): {
  ocr: MathgenProblemData;
  content: string;
  warnings: string[];
} {
  const content = normalizeMathgenText(
    blocksToMarkdown(item.contents, item.choices, item.subQuestions),
  );
  const body = blocksToMarkdown(item.contents, [], item.subQuestions).trim();
  const bodyMissing = !body || /본문\s*(?:추출|인식)\s*실패/.test(body);
  const choicesMissing =
    item.choices.length > 0 &&
    (item.choices.length !== 5 ||
      item.choices.some(
        (c, i) =>
          c.number !== i + 1 ||
          !c.contents.some((b) => b.value.trim() || b.rows.length),
      ));
  const ocr: MathgenProblemData = {
    number: item.number,
    blocks: item.contents,
    choiceGroups: item.choices,
    subQuestions: item.subQuestions,
    ...(item.score ? { score: item.score } : {}),
    ...(item.printedScore ? { printedScore: item.printedScore } : {}),
    ...(item.labelType?.trim() ? { labelType: item.labelType.trim() } : {}),
    ...(item.topic?.trim() ? { topic: item.topic.trim() } : {}),
    confidence: item.confidence,
    choicesLayout: item.choicesLayout,
    bodyMissing,
    choicesMissing,
  };
  return {
    ocr,
    content,
    warnings: [
      ...(bodyMissing
        ? ["문제 본문 누락이 의심됩니다. 원본을 확인하고 다시 인식해 주세요."]
        : []),
      ...(choicesMissing
        ? [
            choicesTailCut(item.choices)
              ? CHOICES_TAIL_CUT_WARNING
              : `인식된 객관식 보기는 ${item.choices.length}개입니다. 보기의 번호·내용 또는 원본 전체 개수를 확인할 수 없어 완전성을 보류합니다. 원본을 확인해 주세요.`,
          ]
        : []),
      ...(item.confidence !== "high"
        ? ["인식이 불확실한 문자·수식이 있습니다. 원본을 확인해 주세요."]
        : []),
    ],
  };
}

export function nativeFromMetadata(ocr: MathgenProblemData): NativeOcrItem {
  return {
    ...ocr,
    contents: ocr.blocks,
    choices: ocr.choiceGroups,
    images: [],
    figures: [],
  };
}

/**
 * 구조 없이 글로만 온 인식(옛 봉투)의 유형 — `nativeQuestionType` 과 같은 근거만 쓴다:
 * 끝에 ①~⑤ 보기 다섯이 있고 단답형·서술형·서답형·주관식 표기가 없을 때만 객관식. 그 밖은 짐작하지 않는다.
 */
export function legacyQuestionType(content: string) {
  if (/단답형|서술형|논술형|서답형|주관식/.test(content)) return undefined;
  return parseProblemContent(content).choices.length === 5
    ? ("multiple-choice" as const)
    : undefined;
}

export function nativeQuestionType(ocr: MathgenProblemData) {
  if (/단답형/.test(ocr.labelType ?? "")) return "short-answer" as const;
  if (/서술형|논술형/.test(ocr.labelType ?? "")) return "descriptive" as const;
  if (ocr.choiceGroups.length && !/서답형|주관식/.test(ocr.labelType ?? ""))
    return "multiple-choice" as const;
  return undefined;
}
