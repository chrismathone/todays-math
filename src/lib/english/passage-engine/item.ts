/**
 * 지문 엔진의 원고 — 글 하나에 문항의 표시를 심어 둔다.
 *
 * 표시: `[[q.표|보이는 꼴|원문]]`, 글을 나누는 자리는 `[[q.cut]]`. q 는 글 안의 문항 번호다.
 * - 원문은 표시를 모두 «원문» 칸으로 되돌린 글이다. 따로 적지 않으니 둘이 어긋날 수 없다.
 * - 고른 문항의 표시만 드러내고 나머지는 원문으로 되돌린다. 어느 문항을 골라도 서로의 답이 새지 않는다.
 * - 글의 순서 이름 (A)(B)(C) · 배열할 낱말의 차례 · 정답 자리는 기계가 정한다.
 */
import { z } from "zod";
import { englishTokens } from "../text/words";
import type { QuestionSlot, UnitSlot } from "./plan";
import { seeded, shuffled } from "./random";
import { typeSpec, type PassageType } from "./types";

export const DISTRACTOR_KINDS = {
  narrow: "너무 좁다",
  broad: "너무 넓다",
  opposite: "반대로 말한다",
  absent: "글에 없다",
  borrowed: "낱말만 빌렸다",
  partial: "일부만 맞다",
  reversed: "앞뒤가 바뀌었다",
  rule: "규칙을 헷갈렸다",
  misplaced: "끼울 틈이 없다",
  fits: "맞는 내용이다(틀린 것을 고르는 문항)",
} as const;
export const CONDITION_KINDS = {
  words: "낱말 수",
  form: "어형 바꾸기",
  include: "지정 표현",
  initial: "첫 글자",
  no_extra: "낱말 추가 금지",
  from_text: "글에서 찾기",
  grammar: "문법",
  /** 문항 엔진(item-engine)만 쓴다 — 문장의 해석을 그대로 준다 */
  meaning: "우리말 뜻",
} as const;
const keys = <T extends object>(of: T) =>
  Object.keys(of) as [keyof T & string, ...(keyof T & string)[]];

const line = z.string().trim().min(1).max(600);
const OTHER_ANSWERS_MAX = 12;
export const LIMIT_WRITING =
  "조건 영작은 세 조건 안에서 쓸 낱말(관사·수 포함), 바꿀 어형과 시제, 전체 낱말 수를 구체적으로 정해 답의 가짓수를 줄이세요. 그래도 답이 많으면 더 짧은 절을 고르세요. 맞는 답을 빼지 마세요.";
const pairOf = (a: string, b: string) =>
  z.strictObject({ [a]: line, [b]: line });
export const questionDraftSchema = z.strictObject({
  q: z.number().int().min(1).max(8),
  /** 발문의 {X} */
  fill: line.nullable(),
  /** 정답 보기의 글. 표시가 보기이거나 빈칸이면 null */
  correct: line.nullable(),
  /** 오답 넷 — 글 보기면 `text`, 표시가 보기면 표시 번호 `n` */
  distractors: z
    .array(
      z.strictObject({
        n: z.number().int().min(1).max(5).nullable(),
        text: line.nullable(),
        kind: z.enum(keys(DISTRACTOR_KINDS)),
        why: line,
      }),
    )
    .max(4),
  refers: z.array(line).length(5).nullable(),
  summary: line.nullable(),
  open: z
    .strictObject({
      conditions: z
        .array(
          z.strictObject({ kind: z.enum(keys(CONDITION_KINDS)), text: line }),
        )
        .min(1)
        .max(6),
      answers: z.array(line).min(1).max(5),
      /** 답마다 더 받아 줄 꼴 */
      accepted: z
        .array(
          z
            .array(line)
            .max(
              OTHER_ANSWERS_MAX,
              `한 칸의 추가 인정 답이 ${OTHER_ANSWERS_MAX}개를 넘습니다. ${LIMIT_WRITING}`,
            ),
        )
        .max(5),
      criteria: z
        .array(
          z.strictObject({
            what: line,
            share: z.number().int().min(5).max(100),
          }),
        )
        .min(1)
        .max(5),
    })
    .nullable(),
  /** 근거 — 원문의 문장이나 구절 그대로 */
  evidence: z.array(line).min(1).max(4),
  explanation: z.string().trim().min(1).max(1200),
  level: z.number().int().min(1).max(5),
  levelReason: line,
  skills: z.array(z.string().trim().min(1).max(40)).min(1).max(4),
});
export const unitDraftSchema = z.strictObject({
  id: z.string(),
  texts: z
    .array(
      z.strictObject({
        label: z.enum(["A", "B"]).nullable(),
        marked: z.string().trim().min(1).max(6000),
      }),
    )
    .min(1)
    .max(2),
  chart: z.record(z.string(), z.unknown()).nullable(),
  /** 글 밑 주석 — 학생에게 보인다 */
  notes: z.array(pairOf("word", "ko")).max(3),
  /** 문장마다 원문과 해석 */
  translation: z.array(pairOf("en", "ko")).min(1).max(60),
  glossary: z.array(pairOf("word", "ko")).min(3).max(40),
  structures: z.array(pairOf("en", "ko")).min(1).max(5),
  keywords: z.array(z.string().trim().min(1).max(60)).min(1).max(8),
  /** 글이 사실로 말하는 것 — 검수가 되짚는다. 없으면 빈 배열 */
  claims: z.array(line).max(8),
  questions: z.array(questionDraftSchema).min(1).max(8),
});
export type QuestionDraft = z.infer<typeof questionDraftSchema>;
export type UnitDraft = z.infer<typeof unitDraftSchema>;

/**
 * 그리기 직전의 도표 — 나이대 라벨 «20s» 를 «20–29» 로 적는다. 그림 엔진의 조판은 홀로 선 소문자를 변수로 보고 s 만 기울인다
 * (수학 라벨에는 그것이 맞아 엔진은 두고 영어 쪽에서 적어 보낸다). `\mathrm` 으로 적어 보내면 엔진이 그 글자 수로 폭을 재어 그리지 못한다.
 * 굵은 글꼴에 없는 악센트(Café)는 뗀다 — 한 글자 때문에 제목이 통째로 가는 글꼴로 바뀐다.
 */
export function chartToDraw<T>(chart: T): T {
  const say = (value: unknown): unknown =>
    typeof value === "string"
      ? value
          .replace(/^(\d+)0s$/, "$10–$19")
          .replace(/[\u00c0-\u024f]/g, (letter) =>
            letter.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
          )
      : Array.isArray(value)
        ? value.map(say)
        : value && typeof value === "object"
          ? Object.fromEntries(
              Object.entries(value).map(([key, one]) => [key, say(one)]),
            )
          : value;
  return say(chart) as T;
}

/** 고쳐 쓴 답 — 바뀐 칸만 온다. 문항은 바뀐 것만 통째로 온다. */
export const unitPatchSchema = unitDraftSchema.partial().extend({
  questions: z.array(questionDraftSchema).max(8).optional(),
});
export function mergeDraft(
  before: UnitDraft,
  patch: z.infer<typeof unitPatchSchema>,
): UnitDraft {
  const changed = new Map(patch.questions?.map((one) => [one.q, one]));
  return unitDraftSchema.parse({
    ...before,
    ...patch,
    questions: before.questions.map((one) => changed.get(one.q) ?? one),
  });
}

/* ───────────── 표시 ───────────── */

/** 지면을 그리는 데 드는 배정의 칸 — 은행에 저장한 지문은 이것만 있으면 된다 */
export type ShownSlot = Pick<
  UnitSlot,
  "id" | "grouping" | "textType" | "questions"
>;

export interface Mark {
  q: number;
  key: string;
  shown: string;
  original: string;
}
export type Piece = string | Mark;
const TOKEN = /\[\[(\d+)\.([a-z0-9]+)(?:\|([^|[\]]*)\|([^|[\]]*))?\]\]/g;

export function piecesOf(marked: string): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  for (const match of marked.matchAll(TOKEN)) {
    if (match.index > at) out.push(marked.slice(at, match.index));
    out.push({
      q: Number(match[1]),
      key: match[2],
      shown: (match[3] ?? "").trim(),
      original: (match[4] ?? "").trim(),
    });
    at = match.index + match[0].length;
  }
  if (at < marked.length) out.push(marked.slice(at));
  return out;
}
/** 빈 표시가 남긴 겹친 빈칸을 줄인다. 줄바꿈은 둔다. */
export const tidy = (text: string) =>
  text
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/ +([.,;:!?])/g, "$1")
    .trim();
export const originalOf = (marked: string) =>
  tidy(
    piecesOf(marked)
      .map((piece) => (typeof piece === "string" ? piece : piece.original))
      .join(""),
  );
export const originalsOf = (draft: Pick<UnitDraft, "texts">) =>
  draft.texts.map(({ marked }) => originalOf(marked));
export const marksOf = (draft: Pick<UnitDraft, "texts">, q: number): Mark[] =>
  draft.texts
    .flatMap(({ marked }) => piecesOf(marked))
    .filter(
      (piece): piece is Mark => typeof piece !== "string" && piece.q === q,
    );

/** 표시가 드러나는 꼴 */
const ONE_MARK: Partial<Record<PassageType, readonly string[]>> = {
  implication: ["u"],
  definition: ["u"],
  blank: ["b"],
  dialogue_blank: ["b"],
  write_condition: ["k"],
  word_order: ["o"],
  word_form: ["w1", "w2", "w3"],
  order: ["cut", "cut", "cut"],
};
const FIVE = ["1", "2", "3", "4", "5"] as const;
export const marksWanted = (type: PassageType): readonly string[] =>
  typeSpec(type).shape === "mark" ? FIVE : (ONE_MARK[type] ?? []);
/** 문장이 통째로 표시인 유형 — 밑줄을 긋지 않고 번호만 앞에 단다. */
const WHOLE_SENTENCE: readonly PassageType[] = ["irrelevant", "chart"];

/* ───────────── 정답 ───────────── */

/** 글의 순서 다섯 — 정답 자리마다 바른 차례 */
export const ORDERS = ["ACB", "BAC", "BCA", "CAB", "CBA"] as const;
/** 장문은 주어진 글이 (A)라 한 자씩 민다. */
export const orderLabels = (answer: number, long: boolean): string[] =>
  [...ORDERS[answer - 1]].map((label) =>
    long ? String.fromCharCode(label.charCodeAt(0) + 1) : label,
  );
const sentenceOdd: readonly PassageType[] = [
  "grammar",
  "vocabulary",
  "chart",
  "dialogue_odd",
];

/** 글을 나눈 문항이 있으면, 화면에 놓이는 토막의 차례(원문 토막 번호). 첫 토막은 늘 앞. */
export function partOrder(slot: ShownSlot): number[] | null {
  const order = slot.questions.find(({ type }) => type === "order");
  if (!order) return null;
  const labels = orderLabels(order.answer, slot.grouping !== "single");
  return [
    0,
    ...labels
      .map((label, i) => ({ label, part: i + 1 }))
      .sort((a, b) => a.label.localeCompare(b.label))
      .map(({ part }) => part),
  ];
}

/** 표시 다섯이 화면에 놓이는 차례 — 토막이 섞이면 표시의 차례도 바뀐다. */
function shownMarks(slot: ShownSlot, draft: UnitDraft, q: number): Mark[] {
  const parts = partOrder(slot);
  if (!parts) return marksOf(draft, q);
  const split: Mark[][] = [[]];
  for (const piece of piecesOf(draft.texts[0].marked)) {
    if (typeof piece === "string") continue;
    if (piece.key === "cut") split.push([]);
    else if (piece.q === q) split.at(-1)!.push(piece);
  }
  return parts.flatMap((part) => split[part] ?? []);
}

/** 표시가 보기인 문항에서 정답인 표시 — 하나로 정해지지 않으면 null */
export function oddMark(
  slot: QuestionSlot,
  marks: Mark[],
  refers: string[] | null,
): Mark | null {
  let odd: Mark[] = [];
  if (sentenceOdd.includes(slot.type))
    odd = marks.filter(({ shown, original }) => shown !== original);
  else if (slot.type === "irrelevant")
    odd = marks.filter(({ original }) => !original);
  else if (slot.type === "insertion")
    odd = marks.filter(({ original }) => original);
  else if (slot.type === "reference" && refers) {
    const count = (name: string) => refers.filter((r) => r === name).length;
    if (new Set(refers).size === 2)
      odd = marks.filter(({ key }) => count(refers[Number(key) - 1]) === 1);
  }
  return odd.length === 1 ? odd[0] : null;
}

const CIRCLED = ["①", "②", "③", "④", "⑤"];
const LETTERS = ["(a)", "(b)", "(c)", "(d)", "(e)"];
/** 표시 다섯의 이름 — 여러 문항이 한 글을 볼 때 어휘 · 지칭은 (a) ~ (e) 로 적어 어법의 ① ~ ⑤ 와 가른다. */
const markNames = (slot: ShownSlot, type: PassageType) =>
  slot.grouping !== "single" && (type === "reference" || type === "vocabulary")
    ? LETTERS
    : CIRCLED;
/** 쓰는 이가 붙인 표시 번호 → 지면의 이름 */
export function markName(
  slot: ShownSlot,
  draft: UnitDraft,
  q: number,
  n: number,
): string {
  const at = shownMarks(slot, draft, q).findIndex(
    ({ key }) => key === String(n),
  );
  const { type } = slot.questions.find((one) => one.q === q)!;
  return markNames(slot, type)[at] ?? "";
}

/** 화면에 보이는 정답 번호. 서술형은 0 */
export function answerOf(slot: ShownSlot, draft: UnitDraft, q: number): number {
  const question = slot.questions.find((one) => one.q === q)!;
  if (typeSpec(question.type).shape !== "mark") return question.answer;
  const marks = shownMarks(slot, draft, q);
  const refers = draft.questions.find((one) => one.q === q)!.refers;
  const odd = oddMark(question, marks, refers);
  return odd ? marks.indexOf(odd) + 1 : 0;
}

/* ───────────── 화면에 놓을 꼴 ───────────── */

export type Span =
  | { kind: "text"; text: string }
  | { kind: "under"; label: string; text: string }
  | { kind: "point"; label: string }
  | { kind: "blank"; label: string };
export interface ShownText {
  /** 두 글이면 A · B, 나눈 글이면 «주어진 글» · (A) … */
  label: string | null;
  spans: Span[];
}
export interface ShownQuestion {
  q: number;
  type: PassageType;
  stem: string;
  /** 주어진 문장 · 요약문 · 배열할 낱말 · 조건 */
  box: string[];
  choices: string[];
  /** 글 속 표시가 보기인 문항 — 그 이름 다섯 */
  marks: string[];
  /** 답을 쓰는 자리의 이름 — «(B)» «(D)». 이름 없이 하나뿐이면 빈 배열 */
  labels: string[];
  /** 서술형의 조건 — 자리 이름을 `labels` 에 맞춘 것 */
  conditions: string[];
  answer: number;
  answerText: string;
}
export interface ShownUnit {
  texts: ShownText[];
  questions: ShownQuestion[];
}

const BLANKS = ["(A)", "(B)", "(C)", "(D)", "(E)", "(F)", "(G)", "(H)"];

/** 배열할 낱말 — 답의 차례가 드러나지 않게 섞고, 첫 낱말의 대문자는 내린다. */
export function scrambled(id: string, phrase: string): string[] {
  const words = phrase
    .replace(/[.,;:!?]+(?=\s|$)/g, "")
    .split(/\s+/)
    .filter(Boolean);
  const seed = [...id].reduce((n, c) => (n * 131 + c.charCodeAt(0)) >>> 0, 7);
  for (let turn = 0; ; turn++) {
    const out = shuffled(words, seeded(seed + turn));
    if (words.length < 3 || out.some((word, i) => word !== words[i]))
      return out;
  }
}

export function choicesOf(
  slot: ShownSlot,
  draft: UnitDraft,
  q: number,
): string[] {
  const question = slot.questions.find((one) => one.q === q)!;
  const written = draft.questions.find((one) => one.q === q)!;
  const { shape } = typeSpec(question.type);
  if (shape === "open") return [];
  if (shape === "order")
    return [1, 2, 3, 4, 5].map((n) =>
      orderLabels(n, slot.grouping !== "single")
        .map((label) => `(${label})`)
        .join(" - "),
    );
  if (shape === "mark") return [];
  const correct =
    written.correct ??
    marksOf(draft, q).find(({ key }) => key === "b")?.original;
  const out = written.distractors.map(({ text }) => text ?? "");
  out.splice(question.answer - 1, 0, correct ?? "");
  return out;
}

/** 고른 문항만 드러낸 지면. `picked` 가 없으면 모두. */
export function showUnit(
  whole: ShownSlot,
  draft: UnitDraft,
  picked: readonly number[] = whole.questions.map(({ q }) => q),
): ShownUnit {
  const chosen = whole.questions.filter(({ q }) => picked.includes(q));
  // 표시의 차례는 고른 문항만으로 정한다 — 고르지 않은 순서 문항이 글을 나눈 것처럼 번호가 섞이지 않게
  const slot = { ...whole, questions: chosen };
  const typeOf = new Map(chosen.map(({ q, type }) => [q, type]));
  const single = slot.grouping === "single";
  // 빈칸 · 밑줄 우리말의 이름은 고른 문항 안에서 다시 매긴다 — 이름이 비면 «빠진 문항»이 보인다.
  const named = draft.texts
    .flatMap(({ marked }) => piecesOf(marked))
    .filter(
      (piece): piece is Mark =>
        typeof piece !== "string" &&
        typeOf.has(piece.q) &&
        /^(?:b|k|o|w\d)$/.test(piece.key),
    );
  const nameOf = (mark: Mark) =>
    named.length > 1
      ? BLANKS[
          named.findIndex(({ q, key }) => q === mark.q && key === mark.key)
        ]
      : "";
  // 요약문의 빈칸은 글 속 이름의 다음 차례다 — 원고는 늘 (A) (B) 라서 글에도 이름이 있으면 한 묶음에 (A) 가 둘이 된다
  const taken = named.length > 1 ? named.length : 0;
  const renamed = (type: PassageType, text: string) =>
    type === "summary_writing"
      ? text.replace(
          /\(([AB])\)/g,
          (_, name) => BLANKS[taken + (name === "A" ? 0 : 1)],
        )
      : text;
  const spansOf = (pieces: Piece[], order: Map<number, Mark[]>): Span[] =>
    pieces.flatMap((piece): Span[] => {
      if (typeof piece === "string") return [{ kind: "text", text: piece }];
      const type = typeOf.get(piece.q);
      if (!type) return [{ kind: "text", text: piece.original }];
      if (typeSpec(type).shape === "mark") {
        const at = order
          .get(piece.q)!
          .findIndex(({ key }) => key === piece.key);
        const label = markNames(slot, type)[at];
        if (type === "insertion") return [{ kind: "point", label }];
        if (WHOLE_SENTENCE.includes(type))
          return [
            { kind: "point", label },
            { kind: "text", text: ` ${piece.shown}` },
          ];
        return [{ kind: "under", label, text: piece.shown }];
      }
      if (piece.key === "u")
        return [{ kind: "under", label: "", text: piece.shown }];
      if (piece.key === "b" || piece.key === "o")
        return [{ kind: "blank", label: nameOf(piece) }];
      return [{ kind: "under", label: nameOf(piece), text: piece.shown }];
    });
  const order = new Map(
    chosen.map(({ q }) => [q, shownMarks(slot, draft, q)] as const),
  );
  const parts = chosen.some(({ type }) => type === "order")
    ? partOrder(slot)
    : null;
  // 순서 · 삽입은 문단이 바뀌는 자리가 답을 알려 준다 — 실제 시험지처럼 이어 보인다. 편지의 줄 바꿈은 꼴이라 둔다
  const joined =
    slot.textType !== "letter" &&
    chosen.some(({ type }) => type === "order" || type === "insertion");
  const seen = (marked: string) =>
    piecesOf(marked).map((piece) =>
      joined && typeof piece === "string"
        ? piece.replace(/\s*\n\s*\n\s*/g, " ")
        : piece,
    );
  let texts: ShownText[];
  if (parts) {
    const split: Piece[][] = [[]];
    for (const piece of seen(draft.texts[0].marked))
      if (typeof piece !== "string" && piece.key === "cut") split.push([]);
      else split.at(-1)!.push(piece);
    texts = parts.map((part, i) => ({
      label: single ? (i ? BLANKS[i - 1] : "주어진 글") : BLANKS[i],
      spans: spansOf(split[part] ?? [], order),
    }));
  } else
    texts = draft.texts.map(({ label, marked }) => ({
      label,
      spans: spansOf(
        seen(marked).filter(
          (piece) => typeof piece === "string" || piece.key !== "cut",
        ),
        order,
      ),
    }));
  return {
    texts: texts.map(({ label, spans }) => ({ label, spans: trimmed(spans) })),
    questions: chosen.map((question) => {
      const written = draft.questions.find(({ q }) => q === question.q)!;
      const { stem, inUnit } = typeSpec(question.type);
      const marks = marksOf(draft, question.q);
      const answer = answerOf(slot, draft, question.q);
      const choices = choicesOf(slot, draft, question.q);
      const box: string[] = [];
      if (question.type === "insertion")
        box.push(marks.find(({ original }) => original)?.original ?? "");
      const conditions = (written.open?.conditions ?? []).map(({ text }) =>
        renamed(question.type, text),
      );
      if (written.summary) box.push(renamed(question.type, written.summary));
      if (question.type === "word_order")
        box.push(
          `<보기> ${scrambled(`${slot.id}-${question.q}`, marks[0]?.original ?? "").join(" / ")}`,
        );
      if (written.open) box.push(`<조건> ${conditions.join(" · ")}`);
      const labels =
        question.type === "summary_writing"
          ? BLANKS.slice(taken, taken + 2)
          : marks.map(nameOf).filter(Boolean);
      const names =
        typeSpec(question.type).shape === "mark"
          ? markNames(slot, question.type)
          : [];
      return {
        q: question.q,
        type: question.type,
        // 여러 문항 지문의 문항은 {X} 를 적지 않은 것이 있다 — 하나만 골라 내도 빈자리를 남기지 않는다
        stem: renamed(
          question.type,
          single && (written.fill || !stem.includes("{X}"))
            ? stem
            : (inUnit ?? stem),
        )
          .replace("{X}", written.fill ?? "")
          .replace("{L}", labels.length ? ` ${labels.join(" · ")}` : "")
          .replace(
            "밑줄 친 부분 중",
            single ? "밑줄 친 부분 중" : `밑줄 친 ${names[0]} ~ ${names[4]} 중`,
          ),
        box,
        choices,
        marks: names,
        labels,
        conditions,
        answer,
        answerText: written.open
          ? written.open.answers.join(" / ")
          : (choices[answer - 1] ?? ""),
      };
    }),
  };
}
/** 글의 앞뒤 빈칸을 떼고, 빈 토막을 버린다. */
function trimmed(spans: Span[]): Span[] {
  const out = spans.filter((span) => span.kind !== "text" || span.text);
  const first = out[0];
  if (first?.kind === "text")
    out[0] = { kind: "text", text: first.text.replace(/^\s+/, "") };
  const last = out.at(-1);
  if (last?.kind === "text")
    out[out.length - 1] = { kind: "text", text: last.text.replace(/\s+$/, "") };
  return out;
}

/** 정답 없이 글자로만 적은 지면 — 푸는 이에게 준다. */
export function plainSheet(shown: ShownUnit): string {
  // ( ① ) 는 문장을 넣을 자리다. 무관한 문장까지 그렇게 적으면 번호가 앞 문장의 것인지 뒤 문장의 것인지 갈린다
  const gaps = shown.questions.some(({ type }) => type === "insertion");
  const spanText = (span: Span) =>
    span.kind === "text"
      ? span.text
      : span.kind === "under"
        ? `${span.label}<u>${span.text}</u>`
        : span.kind === "point"
          ? gaps
            ? ` ( ${span.label} ) `
            : ` ${span.label} `
          : `${span.label}__________`;
  return [
    ...shown.texts.map(
      ({ label, spans }) =>
        `${label ? `[${label.replace(/[()]/g, "")}] ` : ""}${tidy(spans.map(spanText).join(""))}`,
    ),
    ...shown.questions.flatMap(({ q, stem, box, choices, marks }) => [
      "",
      `문항 ${q}. ${stem}`,
      ...box.map((text) => `  ${text}`),
      ...choices.map((choice, i) => `  ${CIRCLED[i]} ${choice}`),
      ...(marks.length
        ? [`  (보기는 글 속 ${marks.join(" ")} — 차례로 1 ~ 5)`]
        : []),
    ]),
  ].join("\n");
}

/* ───────────── 서술형 채점 ───────────── */

const bare = (text: string) => englishTokens(text).join(" ");
/** 푼 사람의 답이 정답이나 인정 답과 같은가 — 대소문자 · 부호는 보지 않는다. */
export function openMatches(
  written: QuestionDraft,
  answers: string[],
): boolean {
  const { open } = written;
  if (!open || answers.length !== open.answers.length) return false;
  return open.answers.every((answer, i) =>
    [answer, ...(open.accepted[i] ?? [])].some(
      (one) => bare(one) === bare(answers[i]),
    ),
  );
}
