/**
 * 문항 한 줄의 값 합치기 — 잰 초안 위에 AI 분류를, 그 위에 교사가 고친 칸을 얹는다. 순수 함수다.
 *
 * 다시 재거나 다시 분류해도 이 함수만 다시 돌리면 되므로 교사가 고친 칸은 늘 남는다. 분류는 글이 그대로일 때만 얹는다
 * (`content_sha256` — `store.ts`). 원본이나 만들기가 이미 준 칸(`source` · `generated`)은 분류가 덮지 않는다.
 */
import { z } from "zod";
import {
  ENGLISH_ITEM_THEMES,
  englishItemGrammarSchema,
  englishItemMetadataSchema,
  englishItemPatchSchema,
  englishItemThemeSchema,
  englishListeningMetadataSchema,
  englishReadingMetadataSchema,
  type EnglishItemMetadata,
  type EnglishItemPatch,
  type EnglishItemRow,
} from "@/contracts/englishItem.contract";
import { abilityOf, type EnglishItemDraft } from "./draft";

const passage = englishReadingMetadataSchema.shape.passage.shape;
const reading = englishReadingMetadataSchema.shape.question.shape;
const script = englishListeningMetadataSchema.shape.script.shape;
const listening = englishListeningMetadataSchema.shape.question.shape;
const common = {
  theme: englishItemThemeSchema.nullable(),
  topics: englishListeningMetadataSchema.shape.topics,
  keywords: englishListeningMetadataSchema.shape.keywords,
  explicitness: listening.path.shape.explicitness,
  grammar: z.array(englishItemGrammarSchema).max(18),
};
/** 읽어야 아는 칸 — 모르면 null(목록은 빈 채). 성취기준은 없다: AI 에게 묻지 않는다 */
export const englishItemClassificationSchema = z.discriminatedUnion("skill", [
  z.strictObject({
    skill: z.literal("reading"),
    ...common,
    textType: passage.textType,
    organization: passage.organization,
    abstractness: passage.abstractness,
    grammarTargets: reading.grammarTargets,
    blankUnit: reading.blankUnit,
  }),
  z.strictObject({
    skill: z.literal("listening"),
    ...common,
    format: script.format,
    register: script.register,
    situation: script.situation,
    relationship: script.relationship,
    changesMind: script.changesMind,
    functions: script.functions,
    calculationSteps: listening.calculationSteps,
  }),
]);
export type EnglishItemClassification = z.infer<
  typeof englishItemClassificationSchema
>;

export interface ComposedEnglishItem {
  type: EnglishItemRow["type"];
  difficulty: EnglishItemRow["difficulty"];
  theme: EnglishItemRow["theme"];
  metadata: EnglishItemMetadata;
}

const empty = (value: unknown) =>
  value === null ||
  value === undefined ||
  (Array.isArray(value) && value.length === 0);

/** `provenance` 의 칸 이름은 메타데이터 안의 자리다(«script.situation») — 줄에 따로 있는 칸은 이름 그대로(«theme» · «difficulty») */
export function composeEnglishItem(
  draft: Pick<EnglishItemDraft, "type" | "difficulty" | "theme" | "metadata">,
  classified: EnglishItemClassification | null,
  edits: EnglishItemPatch | Record<string, never>,
): ComposedEnglishItem {
  const metadata = structuredClone(draft.metadata);
  const { provenance } = metadata;
  const row = {
    type: draft.type,
    difficulty: draft.difficulty,
    theme: draft.theme ?? (null as EnglishItemRow["theme"]),
  };
  const ai = <T extends object, K extends keyof T & string>(
    target: T,
    key: K,
    value: T[K],
    name: string,
  ) => {
    if (empty(value) || (provenance[name] ?? "measured") !== "measured") return;
    target[key] = value;
    provenance[name] = "ai";
  };
  if (classified && classified.skill === metadata.skill) {
    ai(row, "theme", classified.theme, "theme");
    ai(metadata, "topics", classified.topics, "topics");
    ai(metadata, "keywords", classified.keywords, "keywords");
    ai(
      metadata.question.path,
      "explicitness",
      classified.explicitness,
      "question.path.explicitness",
    );
  }
  if (classified?.skill === "reading" && metadata.skill === "reading") {
    for (const key of ["textType", "organization", "abstractness"] as const)
      ai(metadata.passage, key, classified[key] as never, `passage.${key}`);
    ai(metadata.passage, "grammar", classified.grammar, "passage.grammar");
    ai(
      metadata.question,
      "grammarTargets",
      classified.grammarTargets,
      "question.grammarTargets",
    );
    // 보기의 꼴로 이미 안 빈칸은 그대로 둔다
    if (metadata.question.blankUnit === null)
      ai(
        metadata.question,
        "blankUnit",
        classified.blankUnit,
        "question.blankUnit",
      );
  }
  if (classified?.skill === "listening" && metadata.skill === "listening") {
    for (const key of [
      "format",
      "register",
      "situation",
      "relationship",
      "changesMind",
      "functions",
      "grammar",
    ] as const)
      ai(metadata.script, key, classified[key] as never, `script.${key}`);
    ai(
      metadata.question,
      "calculationSteps",
      classified.calculationSteps,
      "question.calculationSteps",
    );
  }

  if (edits.type !== undefined) {
    row.type = edits.type;
    metadata.ability = abilityOf(edits.type);
  }
  if (edits.difficulty !== undefined) row.difficulty = edits.difficulty;
  if (edits.theme !== undefined) row.theme = edits.theme;
  if (edits.ability !== undefined) metadata.ability = edits.ability;
  if (edits.topics !== undefined) metadata.topics = edits.topics;
  if (edits.keywords !== undefined) metadata.keywords = edits.keywords;
  if (edits.standards !== undefined) metadata.standards = edits.standards;
  for (const key of Object.keys(edits)) provenance[key] = "teacher";
  return { ...row, metadata: englishItemMetadataSchema.parse(metadata) };
}

/** 저장된 칸 읽기 — 계약이 바뀌어 안 맞는 옛 값은 없는 것으로 본다(줄 전체를 못 읽게 만들지 않는다) */
export const readClassification = (value: unknown) =>
  englishItemClassificationSchema.safeParse(value).data ?? null;
export const readEdits = (
  value: unknown,
): EnglishItemPatch | Record<string, never> =>
  englishItemPatchSchema.safeParse(value).data ?? {};

/** 찾기 글 — 코드 · 발문 · 묶음 이름 · 소재 · 주제어 · 어려운 낱말. 대본과 정답은 넣지 않는다 */
export function searchTextOf(row: {
  code: string;
  prompt: string;
  setTitle: string;
  theme: EnglishItemRow["theme"];
  metadata: EnglishItemMetadata;
}): string {
  const { metadata } = row;
  const vocabulary =
    metadata.skill === "reading"
      ? metadata.passage.vocabulary
      : metadata.script.vocabulary;
  return [
    row.code,
    row.setTitle,
    row.prompt,
    row.theme ? ENGLISH_ITEM_THEMES[row.theme] : "",
    metadata.source.school ?? "",
    ...metadata.topics,
    ...metadata.keywords,
    ...vocabulary.hardWords,
  ]
    .join("\n")
    .toLowerCase();
}
