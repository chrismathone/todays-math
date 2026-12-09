import { z } from "zod";
import { TEXTBOOK_CHARACTERS, type TextbookCharacterId } from "../characters";
import { renderTextbookLabel } from "../render/markdown";
import { parseStrictJson } from "../strictJson";
import type {
  DialoguePersona,
  DialoguePersonas,
} from "./personas/personas.node";
import type {
  ConceptScriptExpression,
  ConceptScriptPurpose,
  ConceptScriptRole,
} from "./types";
import {
  classifyEnding,
  inspectSpeech,
  phrasePositions,
  speechEndings,
} from "./voiceText";

const index = z.int().positive();
const role = z.enum([
  "teacher",
  "student1",
  "student2",
] satisfies ConceptScriptRole[]);
const nonempty = z.string().refine((value) => !!value.trim());
const skeletonSchema = z
  .array(
    z.strictObject({
      index,
      role,
      kind: z.enum(["speech", "board"]),
      purpose: z.enum([
        "opening",
        "explanation",
        "example",
        "misconception",
        "correction",
        "check-question",
        "check-answer",
      ] satisfies ConceptScriptPurpose[]),
      expression: z.enum([
        "neutral",
        "question",
        "thinking",
        "aha",
      ] satisfies ConceptScriptExpression[]),
      lessonTitle: nonempty,
      markdown: nonempty,
      lockedPhrases: z.array(nonempty).optional(),
    }),
  )
  .min(1);

// Keep every own key for the exact cast check, including __proto__ (which z.record strips).
const voiceMap = z.custom<Record<string, string>>(
  (value) =>
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((line) => typeof line === "string"),
  "말씨는 인물 ID를 키로 갖는 문자열 객체여야 합니다.",
);
const voicesSchema = z.object({
  // Only the turns are projected from the author's output.
  turns: z.array(z.strictObject({ index, role, voices: voiceMap })),
});

type Slot = z.infer<typeof role>;
type VoiceGroup = "teacher" | "student";
type SkeletonTurn = z.infer<typeof skeletonSchema>[number];
type Speech = ReturnType<typeof inspectSpeech>;
type Diagnostic = {
  code: string;
  message: string;
  index?: number;
  characterId?: TextbookCharacterId;
  slot?: Slot;
};
type Report = (code: string, message: string) => void;
type VoiceCheckSources = Readonly<
  Record<"skeleton" | VoiceGroup, string | Uint8Array>
>;
type VoiceCheckOptions = { characterId?: TextbookCharacterId };
type Rules = DialoguePersonas["common"]["rules"];
interface SlotCounts {
  card: DialoguePersona;
  slot: Slot;
  habits: Map<DialoguePersona["habits"][number], number>;
  endings: Map<DialoguePersona["endings"]["limits"][number], number>;
}

// 지은 and 민주 also function as ordinary words. Their full role names are unambiguous.
const names = TEXTBOOK_CHARACTERS.flatMap(({ name, role }) => {
  if (role === "student") return [name];
  const short = name.replace(/ 선생님$/, "");
  return ["지은", "민주"].includes(short) ? [name] : [name, short];
});
const explicitName = new RegExp(
  `(?<![\\p{L}\\p{M}\\p{N}])(${names.join("|")})(?:(?:에게서|에게|한테|이랑|이야|으로|부터|까지|께|야|아|이|가|는|은|를|을|와|과|도|의|로|랑|만))?(?![\\p{L}\\p{M}\\p{N}])`,
  "u",
);
export const findExplicitTextbookName = (text: string) =>
  explicitName.exec(text)?.[1];
const emoji = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;
const negation = /아니|않|없|못|안 /g;
const quantity = /모두|전부|뿐|하나|일부|만큼/g;
const count = (text: string, regex: RegExp) => (text.match(regex) ?? []).length;
const same = (a: string[], b: string[]) =>
  a.length === b.length && a.every((value, at) => value === b[at]);
const bump = <Key>(counts: Map<Key, number>, key: Key, amount: number) =>
  counts.set(key, (counts.get(key) ?? 0) + amount);
const roleGroup = (slot: Slot): VoiceGroup =>
  slot === "teacher" ? "teacher" : "student";
// 2: 뼈대를 거의 그대로 둔 말씨(unchanged-skeleton · ending-only)를 센다.
export const DIALOGUE_VOICE_CHECKER_VERSION = 2;

/**
 * 한 인물 · 한 소단원 · 한 형식에서 뼈대와 글자째 같은 말씨 줄의 비율 문턱.
 * 2026-12-08 실측(줄 = 그 인물이 그 형식에서 맡은 발화, 같음 = 공백 · NFC 정규화 뒤 일치):
 * - 원장님 확정 견본 중1 01-01 대화(커밋 7734cdfba, 20명 340줄): 같은 줄 2줄 —
 *   한 인물 최대 1/18 = 5.6%. 끝만 바꾼 줄까지 합치면 최대 7/18 = 38.9%(teacher-f3).
 * - 되돌린 Gemini 묶음(커밋 636585b09 의 중1 01-01 강의 ~ 중3 02-03, 인물×형식 780칸):
 *   같은 줄 비율 20% 초과 554칸(71%) · 10% 초과 624칸(80%) · 끝만 바꾼 줄을 합친
 *   비율 45% 초과 718칸(92%). 중3 02-01 대화는 300줄 가운데 219줄이 뼈대와 같았다.
 * 견본의 최대(5.6%)와 넉넉히 떨어진 20% 초과를 막힘, 10% 초과를 신호로 둔다.
 * 끝맺음만 바꾼 줄은 견본에도 있는 정상 고침이라 막지 않고, 같은 줄과 합쳐
 * 45% 초과일 때 신호만 낸다(견본 최대 38.9%).
 */
export const UNCHANGED_SKELETON_RULE = {
  blockAbove: 0.2,
  signalAbove: 0.1,
  endingOnlySignalAbove: 0.45,
  // 줄이 적으면 한 줄로 비율이 크게 뛴다. 4줄 이하에서는 막지 않고 신호만 낸다.
  minLinesToBlock: 5,
} as const;

/** Whitespace-insensitive NFC form used to tell a voice line from its skeleton line. */
export const sameAsSkeleton = (base: string, voiced: string) =>
  squash(base) === squash(voiced);
const squash = (text: string) =>
  text.normalize("NFC").replace(/\s+/gu, " ").trim();
const slotPattern = /\{s[12](?:\|[^}]*)?\}/gu;
function sentenceWords(markdown: string) {
  // Math, bold terms and name slots are pinned by other rules, so only the prose is compared.
  const prose = squash(
    markdown
      .replace(/\$[^$]*\$/gu, " ")
      .replace(/\*\*[^*]*\*\*/gu, " ")
      .replace(slotPattern, " "),
  );
  return prose
    .split(/(?<=[.?!？！。…])\s+/u)
    .map((sentence) =>
      sentence
        .split(" ")
        .map((word) => word.replace(/[.,?!？！。…,，:;'"‘’“”]+$/u, ""))
        .filter(Boolean),
    )
    .filter((words) => words.length);
}

/**
 * A line that keeps every word of the skeleton but the last word of each sentence:
 * the ending was swapped, the sentence was not rewritten.
 */
export function endingOnlyChange(base: string, voiced: string) {
  if (sameAsSkeleton(base, voiced)) return false;
  const a = sentenceWords(base);
  const b = sentenceWords(voiced);
  return (
    a.length > 0 &&
    a.length === b.length &&
    a.every(
      (words, at) =>
        words.length === b[at].length &&
        words.slice(0, -1).every((word, i) => word === b[at][i]),
    )
  );
}

function checkLength(
  base: string,
  voiced: string,
  { min, max, reviewMin, reviewMax }: Rules["length"],
  issue: Report,
  signal: Report,
) {
  // Count NFC code points, including the spaces left by removed math and slots.
  const baseline = [...base].length;
  const length = [...voiced].length;
  if (baseline === 0) {
    if (length)
      signal("length", "뼈대에 구어가 없어 길이 비율을 계산할 수 없습니다.");
    return;
  }
  const ratio = length / baseline;
  if (ratio < min || ratio > max)
    issue("length", `길이 ${ratio.toFixed(2)}배 (${min}~${max}배 밖)`);
  else if (ratio < reviewMin || ratio > reviewMax)
    signal(
      "length",
      `길이 ${ratio.toFixed(2)}배 (${reviewMin}~${reviewMax}배 밖)`,
    );
}

function checkEndings(
  visible: string,
  counts: SlotCounts,
  rules: Rules,
  issue: Report,
  signal: Report,
) {
  const { card } = counts;
  const sentences = speechEndings(visible);
  for (const { body, sentenceType } of sentences) {
    const register = classifyEnding(body);
    if (register === "formal" && rules.register.forbidFormal)
      issue("formal-register", `합쇼체 종결 «${body}»`);
    else if (register === "ambiguous")
      signal("register", `높임을 확인할 끝맺음 «${body}»`);
    else if (register !== card.register)
      issue("register", `인물의 높임과 다른 끝맺음 «${body}»`);

    const forbidden = card.endings.forbid.find(
      ({ suffix, sentenceType: only }) =>
        body.endsWith(suffix) && (!only || only === sentenceType),
    );
    if (forbidden) issue("forbidden-ending", `금지 종결 «${forbidden.suffix}»`);
  }
  for (const limit of card.endings.limits) {
    const uses = sentences.filter(({ body }) =>
      limit.suffixes.some((suffix) => body.endsWith(suffix)),
    ).length;
    if (uses > limit.maxPerTurn)
      issue(
        "ending-turn-limit",
        `종결 «${limit.suffixes.join("·")}» 대사당 ${uses}회`,
      );
    if (uses) bump(counts.endings, limit, uses);
  }
}

function checkPhrases(visible: string, counts: SlotCounts, issue: Report) {
  const body = visible.trimStart();
  const { card } = counts;
  for (const phrase of card.forbiddenPhrases) {
    if (
      phrasePositions(body, phrase.text).some(
        (start) => phrase.at === "anywhere" || start === 0,
      )
    ) {
      issue("forbidden-phrase", `금지 문구 «${phrase.text}»`);
    }
  }

  // If two registered phrases overlap, attribute the span to the longest one once.
  const matches = card.habits.flatMap((habit) =>
    phrasePositions(body, habit.text).map((start) => ({
      habit,
      start,
      end: start + habit.text.length,
    })),
  );
  matches.sort(
    (a, b) => b.habit.text.length - a.habit.text.length || a.start - b.start,
  );
  const accepted: typeof matches = [];
  for (const match of matches) {
    const { start, end, habit } = match;
    if (accepted.some((other) => start < other.end && other.start < end))
      continue;
    accepted.push(match);
    if (habit.at === "lead" && start !== 0)
      issue("habit-position", `발화 첫머리에만 쓰는 버릇 «${habit.text}»`);
    bump(counts.habits, habit, 1);
  }
}

function checkSpeech(
  text: string,
  turn: SkeletonTurn,
  base: Speech,
  counts: SlotCounts,
  rules: Rules,
  invalidMath: (tokens: string[]) => string | undefined,
  issue: Report,
  signal: Report,
) {
  const line = inspectSpeech(text);
  if (line.unpairedMath)
    issue("math-delimiter", "짝이 맞지 않거나 수식으로 렌더되지 않는 $");
  if (!same(line.math, base.math))
    issue("math", "수식의 원문·개수·순서가 뼈대와 다릅니다.");
  const badMath = invalidMath(line.math);
  if (badMath) issue("math-render", `렌더할 수 없는 수식 «${badMath}»`);
  if (!same(line.bold, base.bold))
    issue("bold", "굵은 용어가 뼈대와 다릅니다.");
  if (!same(line.slots, base.slots))
    issue("name-slot", "이름 자리 또는 순서가 뼈대와 다릅니다.");
  if (!same(line.numbers, base.numbers))
    issue("outside-number", "수식 밖 숫자가 뼈대와 다릅니다.");
  if (
    line.unsupportedMarkup ||
    rules.forbiddenMarkers.some((marker) =>
      line.outsideMath.includes(marker),
    ) ||
    /[{}]/.test(line.visible)
  ) {
    issue("markup", "허용되지 않은 마크업, 빈칸 표시 또는 중괄호");
  }
  for (const phrase of turn.lockedPhrases ?? []) {
    if (
      !text.includes(phrase) ||
      text.split(phrase).length !== turn.markdown.split(phrase).length
    ) {
      issue("locked-phrase", `뼈대에서 보존하기로 한 구절 «${phrase}»`);
    }
  }
  if (
    rules.forbiddenCharacters.some((character) =>
      line.prose.includes(character),
    ) ||
    emoji.test(line.prose)
  ) {
    issue("forbidden-character", "느낌표·물결표·이모지·초성 웃음 등 금지 글자");
  }
  const forbiddenWord = rules.forbiddenWords.find(
    (word) => phrasePositions(line.visible, word).length,
  );
  if (forbiddenWord) issue("forbidden-word", `금지 낱말 «${forbiddenWord}»`);
  if (rules.ellipsis.variants.some((variant) => line.prose.includes(variant)))
    issue("ellipsis-form", `말줄임표는 «${rules.ellipsis.mark}»로 표기합니다.`);
  const dots = line.prose.split(rules.ellipsis.mark).length - 1;
  if (dots > counts.card.ellipsisMaxPerTurn)
    issue("ellipsis-limit", `말줄임표 대사당 ${dots}회`);
  const name = findExplicitTextbookName(line.visible);
  if (name)
    issue(
      "explicit-name",
      `이름 직접 표기 «${name}», 뼈대의 {s1}/{s2} 자리를 사용합니다.`,
    );

  checkLength(base.prose, line.prose, rules.length, issue, signal);
  checkEndings(line.visible, counts, rules, issue, signal);
  checkPhrases(line.visible, counts, issue);
  if (count(line.prose, negation) !== count(base.prose, negation))
    signal("negation", "부정 낱말 수가 뼈대와 다릅니다.");
  if (count(line.prose, quantity) !== count(base.prose, quantity))
    signal("quantity", "한정 낱말 수가 뼈대와 다릅니다.");
}

function checkSectionCounts(
  counts: Iterable<SlotCounts>,
  rules: Rules,
  issues: Diagnostic[],
  signals: Diagnostic[],
) {
  const studentTotals = new Map<DialoguePersona, number>();
  for (const { card, slot, habits, endings } of counts) {
    const at = { characterId: card.character.id, slot };
    let habitTotal = 0;
    for (const [habit, uses] of habits) {
      habitTotal += uses;
      if (uses > habit.max)
        issues.push({
          ...at,
          code: "habit-limit",
          message: `같은 버릇 «${habit.text}» ${uses}회`,
        });
    }
    if (habitTotal > (card.habitsPerSectionMax ?? rules.habitsPerSectionMax)) {
      issues.push({
        ...at,
        code: "habit-total",
        message: `자리의 버릇 합계 ${habitTotal}회`,
      });
    }
    if (slot !== "teacher") bump(studentTotals, card, habitTotal);
    for (const [limit, uses] of endings) {
      if (uses > limit.maxPerSection)
        issues.push({
          ...at,
          code: "ending-section-limit",
          message: `종결 «${limit.suffixes.join("·")}» 소단원당 ${uses}회`,
        });
    }
  }
  for (const [card, uses] of studentTotals) {
    if (uses > (card.habitsPerSectionMax ?? rules.habitsPerSectionMax))
      signals.push({
        characterId: card.character.id,
        code: "combined-habits",
        message: `학생 두 자리를 합친 버릇 ${uses}회`,
      });
  }
}

function checkCopies(
  copies: Map<
    TextbookCharacterId,
    { lines: number; same: number[]; ending: number[] }
  >,
  issues: Diagnostic[],
  signals: Diagnostic[],
) {
  const rule = UNCHANGED_SKELETON_RULE;
  const percent = (part: number, whole: number) =>
    `${Math.round((part / whole) * 100)}%`;
  for (const [characterId, { lines, same, ending }] of copies) {
    const ratio = same.length / lines;
    const where = same.length ? ` (대사 ${same.join(", ")})` : "";
    const message = `뼈대와 글자째 같은 말씨 ${same.length}/${lines}줄 ${percent(same.length, lines)}${where} — 말씨는 인물마다 새로 씁니다.`;
    if (ratio > rule.blockAbove && lines >= rule.minLinesToBlock)
      issues.push({ characterId, code: "unchanged-skeleton", message });
    else if (ratio > rule.signalAbove)
      signals.push({ characterId, code: "unchanged-skeleton", message });
    const near = same.length + ending.length;
    if (near / lines > rule.endingOnlySignalAbove)
      signals.push({
        characterId,
        code: "ending-only",
        message: `뼈대와 같거나 끝맺음만 바꾼 말씨 ${near}/${lines}줄 ${percent(near, lines)} (끝만 바꿈 ${ending.length}줄)`,
      });
  }
}

/** Check both role voice sets for one section against its skeleton and approved cards. */
export function checkDialogueVoices(
  sources: VoiceCheckSources,
  personas: DialoguePersonas,
  { characterId }: VoiceCheckOptions = {},
) {
  const issues: Diagnostic[] = [];
  const signals: Diagnostic[] = [];
  const result = {
    checkerVersion: DIALOGUE_VOICE_CHECKER_VERSION,
    issues,
    signals,
    checkedLines: 0,
  };
  function parse<Schema extends z.ZodType>(
    part: keyof VoiceCheckSources,
    schema: Schema,
  ): z.infer<Schema> | undefined {
    try {
      return schema.parse(parseStrictJson(sources[part]));
    } catch (error) {
      issues.push({
        code: "input",
        message: `${part} · ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }
  const skeleton = parse("skeleton", skeletonSchema);
  const teacher = parse("teacher", voicesSchema);
  const student = parse("student", voicesSchema);
  if (!skeleton || !teacher || !student) return result;

  const byIndex = new Map(skeleton.map((turn) => [turn.index, turn]));
  if (byIndex.size !== skeleton.length) {
    issues.push({
      code: "duplicate-skeleton-turn",
      message: "뼈대에 중복된 대사 번호가 있습니다.",
    });
    return result;
  }
  const baseSpeech = new Map(
    skeleton
      .filter(({ kind }) => kind === "speech")
      .map(({ index, markdown }) => [index, inspectSpeech(markdown)]),
  );
  const counts = new Map<string, SlotCounts>();
  const mathValidity = new Map<string, boolean>();
  function invalidMath(tokens: string[]) {
    return tokens.find((token) => {
      if (!mathValidity.has(token)) {
        try {
          mathValidity.set(
            token,
            renderTextbookLabel(token).includes("data-textbook-math"),
          );
        } catch {
          mathValidity.set(token, false);
        }
      }
      return !mathValidity.get(token);
    });
  }

  const copies = new Map<
    TextbookCharacterId,
    { lines: number; same: number[]; ending: number[] }
  >();
  for (const group of ["teacher", "student"] as const) {
    const data = group === "teacher" ? teacher : student;
    const characters = TEXTBOOK_CHARACTERS.filter(
      ({ id, role }) => role === group && (!characterId || id === characterId),
    );
    const ids = new Set<string>(characters.map(({ id }) => id));
    const seen = new Set<number>();
    for (const turn of data.turns) {
      const index = turn.index;
      const issue = (code: string, message: string) =>
        issues.push({ code, message: `${group} · ${message}`, index });
      if (seen.has(index)) {
        issue("duplicate-turn", "같은 대사가 두 번 있습니다.");
        continue;
      }
      seen.add(index);
      const base = byIndex.get(index);
      const speech = baseSpeech.get(index);
      if (!base) issue("unknown-turn", "뼈대에 없는 대사입니다.");
      else if (!speech) issue("board-voice", "판서에는 말씨가 없어야 합니다.");
      else if (turn.role !== base.role || roleGroup(base.role) !== group)
        issue("turn-role", `뼈대의 화자는 ${base.role}입니다.`);
      else {
        for (const id of Object.keys(turn.voices)) {
          if (!ids.has(id))
            issue("voice-role", `이 역할에는 없는 인물입니다. ${id}`);
        }
        for (const { id } of characters) {
          const at = { characterId: id, slot: base.role, index };
          const lineIssue = (code: string, message: string) =>
            issues.push({ ...at, code, message });
          const lineSignal = (code: string, message: string) =>
            signals.push({ ...at, code, message });
          const text = turn.voices[id];
          if (!Object.hasOwn(turn.voices, id))
            lineIssue("missing-voice", "인물의 말씨가 없습니다.");
          else if (!text.trim()) lineIssue("empty-voice", "빈 말씨입니다.");
          else {
            const key = `${id}:${base.role}`;
            const slot = counts.get(key) ?? {
              card: personas.cards.get(id)!,
              slot: base.role,
              habits: new Map(),
              endings: new Map(),
            };
            counts.set(key, slot);
            result.checkedLines++;
            checkSpeech(
              text,
              base,
              speech,
              slot,
              personas.common.rules,
              invalidMath,
              lineIssue,
              lineSignal,
            );
            const kept = copies.get(id) ?? { lines: 0, same: [], ending: [] };
            copies.set(id, kept);
            kept.lines++;
            if (sameAsSkeleton(base.markdown, text)) kept.same.push(index);
            else if (endingOnlyChange(base.markdown, text))
              kept.ending.push(index);
          }
        }
      }
    }
    for (const turn of skeleton) {
      if (
        turn.kind === "speech" &&
        characters.length > 0 &&
        roleGroup(turn.role) === group &&
        !seen.has(turn.index)
      ) {
        issues.push({
          code: "missing-turn",
          message: `${group} · 대사의 말씨판이 없습니다.`,
          index: turn.index,
          slot: turn.role,
        });
      }
    }
  }
  checkSectionCounts(counts.values(), personas.common.rules, issues, signals);
  checkCopies(copies, issues, signals);
  return result;
}
