import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { z } from "zod";
import {
  TEXTBOOK_CHARACTERS,
  type TextbookCharacter,
  type TextbookCharacterId,
} from "../../characters";
import { parseStrictJson } from "../../strictJson";

const normalize = (text: string) =>
  text.replace(/\r\n?/g, "\n").normalize("NFC");
const text = z
  .string()
  .refine((value) => value.trim().length > 0)
  .transform(normalize);
const revision = z.int().positive();
const register = z.enum(["banmal", "haeyo"]);
const position = z.enum(["lead", "anywhere"]);
const phrase = z.strictObject({ text, at: position });
const ending = z.strictObject({
  suffix: text,
  sentenceType: z.enum(["question", "statement"]).optional(),
});
const endingLimit = z.strictObject({
  suffixes: z.array(text).min(1),
  maxPerTurn: z.int().positive(),
  maxPerSection: z.int().positive(),
});

const commonSchema = z.strictObject({
  schemaVersion: z.literal(1),
  revision,
  guidance: z.strictObject({
    skeleton: z.array(text).min(1),
    length: text,
    characters: text,
    checkQuestion: text,
    habits: text,
    habitPosition: text,
    endings: text,
    examples: text,
  }),
  rules: z.strictObject({
    length: z
      .strictObject({
        min: z.number().positive(),
        max: z.number().positive(),
        reviewMin: z.number().positive(),
        reviewMax: z.number().positive(),
      })
      .refine(
        ({ min, max, reviewMin, reviewMax }) =>
          min <= reviewMin &&
          reviewMin <= 1 &&
          1 <= reviewMax &&
          reviewMax <= max,
      ),
    forbiddenCharacters: z.array(
      text.refine((value) => [...value].length === 1),
    ),
    forbiddenWords: z.array(text),
    forbiddenMarkers: z.array(text),
    ellipsis: z.strictObject({ mark: z.literal("…"), variants: z.array(text) }),
    register: z.strictObject({
      student: z.literal("haeyo"),
      forbidFormal: z.literal(true),
    }),
    habitMax: z.literal(1),
    habitsPerSectionMax: z.int().nonnegative(),
  }),
});

const moves = z.strictObject({
  receive: text,
  ask: text,
  praise: text,
  correct: text,
});
const example = z.strictObject({
  sectionKey: text,
  turnId: text,
  purpose: text,
  skeleton: text,
  voiced: text,
});
const cardSchema = z.strictObject({
  id: text,
  revision,
  voiceGuidance: z.strictObject({
    summary: text,
    moves: z.union([
      moves.extend({ name: text }),
      moves.extend({ summarize: text }),
    ]),
    gradeNotes: text,
    reviewNotes: z.array(text),
    examples: z.tuple([example, example]),
  }),
  register,
  endings: z.strictObject({
    prefer: z.array(text),
    forbid: z.array(ending),
    limits: z.array(endingLimit),
  }),
  habits: z.array(
    phrase.extend({
      id: z.string().regex(/^[a-z][a-z0-9-]*$/),
      max: z.literal(1),
    }),
  ),
  habitsPerSectionMax: z.int().nonnegative().optional(),
  ellipsisMaxPerTurn: z.union([z.literal(0), z.literal(1)]),
  forbiddenPhrases: z.array(phrase),
});

export type DialoguePersona = z.infer<typeof cardSchema> & {
  character: TextbookCharacter;
};
export interface DialoguePersonas {
  readonly common: z.infer<typeof commonSchema>;
  readonly cards: ReadonlyMap<TextbookCharacterId, DialoguePersona>;
}

type PersonaSources = Readonly<Record<string, string | Uint8Array>>;
const commonFilename = "common.json";
const cardFilename = (id: TextbookCharacterId) => `${id}.json`;
const hasDuplicates = (values: string[]) =>
  new Set(values).size !== values.length;
const overlapsEnding = (a: string, b: string) => a.endsWith(b) || b.endsWith(a);

export function parseDialoguePersonas(
  sources: PersonaSources,
): DialoguePersonas {
  const expectedFiles = new Set([
    commonFilename,
    ...TEXTBOOK_CHARACTERS.map(({ id }) => cardFilename(id)),
  ]);
  const missing = [...expectedFiles].filter(
    (file) => !Object.hasOwn(sources, file),
  );
  const extra = Object.keys(sources).filter((file) => !expectedFiles.has(file));
  if (
    TEXTBOOK_CHARACTERS.length !== 20 ||
    expectedFiles.size !== 21 ||
    missing.length ||
    extra.length
  ) {
    throw new Error(
      `인물 카드 파일 목록이 올바르지 않습니다. 누락 [${missing.join(", ")}], 추가 [${extra.join(", ")}]`,
    );
  }

  function parseFile<Schema extends z.ZodType>(
    file: string,
    schema: Schema,
  ): z.infer<Schema> {
    try {
      return schema.parse(parseStrictJson(sources[file]));
    } catch (cause) {
      throw new Error(
        `${file} · ${cause instanceof Error ? cause.message : String(cause)}`,
        { cause },
      );
    }
  }

  const common = parseFile(commonFilename, commonSchema);
  const cards = new Map<TextbookCharacterId, DialoguePersona>();
  for (const character of TEXTBOOK_CHARACTERS) {
    const file = cardFilename(character.id);
    const card = parseFile(file, cardSchema);
    const teacher = character.role === "teacher";
    if (
      card.id !== character.id ||
      "name" in card.voiceGuidance.moves !== teacher ||
      (!teacher && card.register !== common.rules.register.student)
    ) {
      throw new Error(
        `${file} · 인물 ID, 역할 또는 학생 높임이 목록과 맞지 않습니다.`,
      );
    }
    const { examples } = card.voiceGuidance;
    if (
      hasDuplicates(
        examples.map(({ sectionKey, turnId }) =>
          JSON.stringify([sectionKey, turnId]),
        ),
      ) ||
      (teacher && !examples.some(({ purpose }) => purpose === "correction"))
    ) {
      throw new Error(
        `${file} · 서로 다른 고정 예시 두 개가 필요하며 교사 예시에는 교정이 포함되어야 합니다.`,
      );
    }
    if (
      hasDuplicates(card.habits.map(({ id }) => id)) ||
      hasDuplicates(card.habits.map(({ text }) => text)) ||
      (card.habitsPerSectionMax ?? common.rules.habitsPerSectionMax) >
        common.rules.habitsPerSectionMax
    ) {
      throw new Error(
        `${file} · 버릇 목록 또는 소단원 상한이 올바르지 않습니다.`,
      );
    }
    const { limits, forbid } = card.endings;
    const limitedSuffixes = limits.flatMap(({ suffixes }) => suffixes);
    if (
      hasDuplicates(limitedSuffixes) ||
      limits.some(
        ({ maxPerTurn, maxPerSection }) => maxPerTurn > maxPerSection,
      ) ||
      limitedSuffixes.some((suffix) =>
        forbid.some((rule) => overlapsEnding(suffix, rule.suffix)),
      )
    ) {
      throw new Error(
        `${file} · 종결 금지와 상한이 겹치거나 종결 상한이 올바르지 않습니다.`,
      );
    }
    cards.set(character.id, { ...card, character });
  }
  return { common, cards };
}

/** Read raw JSON so duplicate keys are visible before validation. For the authoring CLI. */
export function readDialoguePersonas(
  directory = new URL("./", import.meta.url),
): DialoguePersonas {
  return parseDialoguePersonas(
    Object.fromEntries(
      readdirSync(directory)
        .filter((file) => file.endsWith(".json"))
        .map((file) => [file, readFileSync(new URL(file, directory))]),
    ),
  );
}

const registerNames = { banmal: "해체", haeyo: "해요체" };
const times = (count: number) =>
  ["0회", "한 번", "두 번"][count] ?? `${count}번`;
const location = (at: z.infer<typeof position>) =>
  at === "lead" ? "발화 첫머리" : "발화 위치 제한 없음";
const quote = (value: string) => `‘${value}’`;
const sort = <T>(items: readonly T[], key: (item: T) => string) =>
  [...items].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
const output = (lines: string[]) =>
  `${normalize(lines.join("\n")).trimEnd()}\n`;

function commonLines({
  guidance,
  rules,
  schemaVersion,
  revision,
}: DialoguePersonas["common"]): string[] {
  const { length, habitsPerSectionMax, habitMax } = rules;
  return [
    `# 공통 규칙 (규격 ${schemaVersion}, 공통 편집판 ${revision})`,
    "",
    ...guidance.skeleton.map((line) => `- ${line}`),
    `- ${guidance.length} 뼈대와 같은 방식으로 세어 ${length.min}~${length.max}배를 지킵니다. ${length.reviewMin}~${length.reviewMax}배를 벗어나면 다시 읽어 봅니다.`,
    `- ${guidance.characters}`,
    `- 금지 글자 ${[...rules.forbiddenCharacters].sort().map(quote).join(" · ")} / 금지 낱말 ${[...rules.forbiddenWords].sort().map(quote).join(" · ")} / 빈칸 표시 ${[...rules.forbiddenMarkers].sort().map(quote).join(" · ")}`,
    `- 학생은 ${registerNames[rules.register.student]}로, 교사는 카드의 높임으로 말합니다. 합쇼체는 쓰지 않습니다.`,
    `- ${guidance.checkQuestion}`,
    `- ${guidance.habits} 등록된 버릇은 같은 사람이 같은 소단원에서 각각 ${times(habitMax)}, 모두 합쳐 ${times(habitsPerSectionMax)}까지 쓸 수 있습니다. ${guidance.habitPosition}`,
    `- ${guidance.endings}`,
    `- ${guidance.examples}`,
  ];
}

export function assembleDialoguePersona(
  personas: DialoguePersonas,
  id: TextbookCharacterId,
) {
  const card = personas.cards.get(id);
  if (!card) throw new Error(`등록되지 않은 인물입니다. ${id}`);
  const { character, voiceGuidance, endings, habits, forbiddenPhrases } = card;
  const { moves, summary, reviewNotes, gradeNotes, examples } = voiceGuidance;
  const { rules } = personas.common;
  const forbidEndings = sort(
    endings.forbid,
    ({ suffix, sentenceType }) => `${suffix}:${sentenceType ?? ""}`,
  ).map(
    ({ suffix, sentenceType }) =>
      quote(suffix) +
      (sentenceType === "question"
        ? "(물음)"
        : sentenceType === "statement"
          ? "(평서)"
          : ""),
  );
  const ellipsis =
    card.ellipsisMaxPerTurn === 0
      ? "쓰지 않습니다."
      : `${quote(rules.ellipsis.mark)}를 대사당 ${times(card.ellipsisMaxPerTurn)}까지 씁니다.`;
  const habitMax = card.habitsPerSectionMax ?? rules.habitsPerSectionMax;
  const cardMarkdown = output([
    `# ${character.name} (${character.id}, 카드 편집판 ${card.revision})`,
    `- 역할 ${character.role === "teacher" ? "교사" : "학생"} · 높임 ${registerNames[card.register]}`,
    "",
    "## 말씨 요약",
    summary,
    `- 받기 · ${moves.receive}`,
    `- 묻기 · ${moves.ask}`,
    `- 칭찬 · ${moves.praise}`,
    `- 교정 · ${moves.correct}`,
    "name" in moves ? `- 명명 · ${moves.name}` : `- 정리 · ${moves.summarize}`,
    ...reviewNotes.map((note) => `- 읽어 볼 점 · ${note}`),
    "",
    "## 종결 · 버릇 · 말줄임표 · 금지",
    `- 선호 종결 · ${[...endings.prefer].sort().join(" · ")}`,
    `- 금지 종결 · ${forbidEndings.join(" · ") || "없음"}`,
    ...sort(endings.limits, ({ suffixes }) =>
      [...suffixes].sort().join(" "),
    ).map(
      (limit) =>
        `- ${[...limit.suffixes].sort().map(quote).join("와 ")}로 끝나는 문장은 ${limit.suffixes.length === 2 ? "두 어미를 합쳐 " : ""}대사당 ${times(limit.maxPerTurn)}, 소단원당 ${times(limit.maxPerSection)}까지만 씁니다.`,
    ),
    `- 등록 버릇 · 소단원당 합계 ${times(habitMax)}까지${habits.length ? "" : " (등록 표현 없음)"}`,
    ...sort(habits, ({ id }) => id).map(
      (habit) =>
        `  - ${quote(habit.text)} · ${location(habit.at)} · 소단원당 ${times(habit.max)}까지`,
    ),
    `- 말줄임표 · ${ellipsis} ${[...rules.ellipsis.variants].sort().map(quote).join("와 ")} 표기는 쓰지 않습니다.`,
    ...sort(forbiddenPhrases, ({ text, at }) => `${text}:${at}`).map(
      (phrase) =>
        `- 금지 문구 · ${quote(phrase.text)} (${location(phrase.at)})`,
    ),
    "",
    "## 학년 메모",
    gradeNotes,
    "",
    "## 고정 예시",
    ...examples.flatMap(({ purpose, skeleton, voiced }, index) => [
      `### ${index + 1}. ${purpose}`,
      `- 뼈대 · ${skeleton}`,
      `- 말씨 · ${voiced}`,
    ]),
  ]);
  const prompt = output([...commonLines(personas.common), "", cardMarkdown]);
  const promptSha256 = createHash("sha256")
    .update(prompt, "utf8")
    .digest("hex");
  return { prompt, promptSha256, cardMarkdown };
}
