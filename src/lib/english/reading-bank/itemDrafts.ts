/**
 * 은행 지문 → 문항 표(`english_item`)의 초안. 문항마다 한 줄이고 지문의 값은 줄마다 베낀다. 순수 함수다.
 *
 * 재는 칸은 다른 원본과 같은 함수로 잰다(`items/draft.ts` · `text/measure.ts`) — 같은 이름의 값이 원본마다 다른 뜻이 되지 않게.
 * 유형 · 난이도 · 소재 · 단원은 짓기 전에 정한 값이라 `generated` 로 적는다(분류가 덮지 않는다).
 */
import {
  englishItemMetadataSchema,
  type EnglishItemMetadata,
} from "@/contracts/englishItem.contract";
import {
  bankItemId,
  type EnglishBankType,
} from "@/contracts/englishReadingBank.contract";

import {
  abilityOf,
  choiceKindOf,
  NEGATIVE_STEM,
  overlaps,
  type EnglishItemSetDraft,
} from "../items/draft";
import { originalsOf } from "../passage-engine/item";
import { PASSAGE_FIELDS, type PassageField } from "../passage-engine/fields";
import { topicOf, typeSpec, type PassageType } from "../passage-engine/types";
import {
  readingGrade,
  sentencesOf,
  textShape,
  vocabularyOf,
  wordCount,
} from "../text/measure";
import { readingContentSha256, readingPassageSha256 } from "./ids";
import type { StoredReadingUnit } from "./store";
import { bankUnitView } from "./unit";

const squash = (text: string) => text.replace(/\s+/g, " ").trim();
const share = (value: number) => Math.round(value * 1000) / 1000;

const ANSWER_FORMAT: Partial<
  Record<PassageType, EnglishItemMetadata["answer"]["format"]>
> = {
  write_condition: "sentence",
  word_form: "short",
  summary_writing: "short",
  word_order: "word_order",
};
/** 보기가 글의 내용을 다시 말하는 유형 — 여기서만 낱말 겹침이 뜻을 가진다 */
const PARAPHRASED: readonly PassageType[] = [
  "topic",
  "title",
  "implication",
  "blank",
];

export function readingUnitItemDrafts(
  stored: StoredReadingUnit,
): EnglishItemSetDraft {
  const { unit } = stored;
  const { slot, draft } = unit;
  const texts = originalsOf(draft);
  const words = squash(texts.join("\n"));
  const passage = {
    key: readingPassageSha256(unit),
    questionCount: slot.questions.length,
    textType: slot.textType,
    organization: null,
    abstractness: null,
    paragraphs: texts
      .join("\n")
      .split(/\n+/)
      .filter((line) => line.trim()).length,
    readingGrade: readingGrade(texts),
    ...textShape(texts),
    vocabulary: vocabularyOf(texts),
    grammar: [],
    text: "new" as const,
  };
  return {
    store: "reading_unit",
    setId: stored.id,
    version: stored.version,
    ownerId: null,
    branchId: null,
    national: false,
    skill: "reading",
    grade: slot.grade,
    title: unit.title,
    family: null,
    familyOrder: 0,
    durationMs: null,
    updatedAt: stored.updatedAt,
    dropped: [],
    items: slot.questions.map(({ q, type, level }, index) => {
      // 늘 같이 내는 지문은 같이 낸 모습으로 — 발문이 글 속 이름을 부른다
      const view = bankUnitView(
        unit,
        slot.grouping === "together" ? slot.questions.map((one) => one.q) : [q],
      );
      const shown = view.questions.find((one) => one.q === q)!;
      const written = draft.questions.find((one) => one.q === q)!;
      const spec = typeSpec(type);
      const stem = shown.prompt.split("\n\n")[0]!;
      const answer = shown.key.kind === "choice" ? shown.key.choice : null;
      const accepted = shown.key.kind === "text" ? shown.key.accepted : [];
      const evidence = squash(written.evidence[0]!);
      const at = words.indexOf(evidence);
      const field = slot.field
        ? PASSAGE_FIELDS[slot.field as PassageField]?.[0]
        : undefined;
      return {
        itemId: bankItemId(q),
        number: q,
        type: spec.ko as EnglishBankType,
        difficulty: level,
        theme: slot.theme,
        origin: "bank",
        prompt: stem,
        assignable: true,
        blockedReason: null,
        metadata: englishItemMetadataSchema.parse({
          schemaVersion: 1,
          skill: "reading",
          ability: abilityOf(spec.ko as EnglishBankType),
          standards: [],
          answer: {
            format: ANSWER_FORMAT[type] ?? "choice",
            choiceCount: shown.options.length || null,
            choiceKind: choiceKindOf(shown.options),
            position: answer,
            negativeStem: NEGATIVE_STEM.test(stem),
          },
          topics: field ? [field] : [],
          keywords: draft.keywords,
          source: {
            label: "지문 문항 은행",
            provider: null,
            school: null,
            textbook: null,
            year: null,
            round: null,
            month: null,
            number: null,
            parentCode: null,
          },
          generation: {
            model: null,
            promptVersion: null,
            mode: "bank",
            generatedAt: null,
          },
          provenance: Object.fromEntries(
            [
              "type",
              "difficulty",
              "theme",
              "topics",
              "keywords",
              "passage.textType",
              "passage.text",
              "bank",
            ].map((name) => [name, "generated"]),
          ),
          passage: { ...passage, questionIndex: index + 1 },
          question: {
            path: {
              explicitness: null,
              evidenceAt:
                at < 0
                  ? null
                  : share((at + evidence.length / 2) / words.length),
              evidenceSentences: written.evidence.reduce(
                (sum, line) => sum + sentencesOf(line).length,
                0,
              ),
              ...(PARAPHRASED.includes(type)
                ? overlaps(shown.options, answer, texts)
                : { answerOverlap: null, distractorOverlap: null }),
            },
            grammarTargets: [],
            vocabularyTargets: [],
            blankUnit:
              type === "blank"
                ? shown.options.every((option) => wordCount(option) === 1)
                  ? "word"
                  : "phrase"
                : type === "dialogue_blank"
                  ? "sentence"
                  : null,
            open: written.open && {
              conditions: written.open.conditions.length,
              wordsGiven:
                type === "word_order" ||
                written.open.conditions.some(({ kind }) => kind === "include"),
              answerWords: wordCount(written.open.answers.join(" ")),
            },
          },
          bank: {
            engine: unit.engine,
            grouping: slot.grouping,
            field: field ?? null,
            area: spec.area,
            subtype: spec.subtype,
            thinking: spec.thinking,
            topic: topicOf(slot.grade, type, slot.grammarTopic),
            level: written.level,
            skills: written.skills,
            words: slot.targetWords,
            phrases: slot.targetPhrases,
            grammar: slot.grammarTopic,
          },
        }),
        contentSha256: readingContentSha256({
          passage: words,
          type,
          prompt: shown.prompt,
          options: shown.options,
          answer,
          accepted,
        }),
        text: {
          material: view.passage.replace(/<\/?u>/g, ""),
          question: shown.prompt,
          options: shown.options,
          answer: answer ? String(answer) : (accepted[0] ?? ""),
        },
      };
    }),
  };
}
