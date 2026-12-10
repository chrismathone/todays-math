/**
 * 원본 연습 세트(D-166) 다리 — 회차 하나의 맞춤 결과(`scripts/listening-practice/align-round.mts` 의 questions.json)
 * · 정답(answer.pdf) · 문제지 보기(question.pdf — `originalPaper.ts`) · 번역 · 고침(overrides)을 계약
 * (`listeningPracticeSetSchema`)의 원본(`kind: "original"`) 세트로 옮긴다.
 *
 * - 사람이 볼 것(`review`)은 세트에 넣기 전에 목록으로 낸다 — 맞춤 `review` · `unaligned` 문장, 넓힐 자리가 없는 짧은
 *   구간, 앞 문장과 6초 넘게 떨어진 문장, 빠진 · 영어가 바뀐 · 안 쓴 번역, 빠진 정답 · 문항, 정답 표끼리 어긋남,
 *   문제지에서 못 읽은 보기 · 못 나눈 그림 · 없는 그림, 문제지와 다른 발문, 유형을 못 가린 문항, 못 맞댄 고침,
 *   문항 가장자리 문장이 제 낱말 소리 밖을 품음(`edge_lead_in` · `edge_tail_out` · `edge_word_missing` — `originalEdges.ts`).
 *   목록이 빈 세트만 `set.json` 이다(`originalSetFileName` — 아니면 `set.pending.json` · 계약 실패는 `set.invalid.json`).
 * - 고침(`overrides` — 저장소 밖 `work/overrides/{학년-연도-회}.json`)은 문장 시각 · 화자와 발문을 사람 · 도구가 고친
 *   것이다. 고칠 때의 영어 문장(발문) sha256 에 묶인다 — 다시 만들어도 남고, 대본 읽기가 바뀌면 «못 맞댐»으로 운다.
 *   고친 문장의 확인 까닭은 «고침으로 닫힘»(`closed`)으로 낸다.
 * - 자동으로 고치는 것(`fixes`)은 넷이다 — 번호 안내(«Number One.»)의 화자를 안내(`N`)로, 200ms 보다 짧은 구간을
 *   이웃 문장과 안 겹치게 200ms 로 넓히기(앞뒤 문항의 문장도 이웃이다 · 넓힐 자리가 모자라면 고치지 않고 목록에),
 *   발문을 마지막 «시오.» 까지로(대본의 마지막 문항 발문 뒤에 맺음 안내가 붙어 온다), 문항 첫 문장의 시작 · 끝 문장의 끝을
 *   그 문장 낱말 소리에 맞춰 자르기(`quiet` 가 있을 때 · `trimmed_start` · `trimmed_end` — 문장 다시 듣기에 한국어 번호 ·
 *   발문 읽기 · 답 쓰는 쉼이 들지 않게. 문항 음원 구간은 자르기 전 그대로). 고침을 먹은 것도 `fixes` 에 적는다.
 * - ID 는 회차 · 문항 이름에서 정해진다(다시 만들어도 같다). 음원 ID(`audio.assetId`)는 음원 sha256 에서 정해진
 *   자리표다 — 은행에 음원을 들이는 도구(listen-store 갈래)가 실제 자산 ID 로 바꾼다.
 */
import { createHash } from "node:crypto";
import { LISTENING_SOURCE_APPROVAL_D166 } from "@/contracts/englishListeningSource.contract";
import type { ListeningQuestionMetadata } from "@/contracts/englishListeningMetadata.contract";
import {
  listeningPracticeSetSchema,
  type ListeningPracticeChoice,
  type ListeningPracticeGrade,
  type ListeningPracticeImageRef,
} from "@/contracts/listeningPractice.contract";
import {
  edgeFlags,
  trimEdgeEnd,
  trimEdgeStart,
  type QuietSpan,
} from "./originalEdges";
import { LISTENING_MIN_SENTENCE_MS } from "./sentenceAlign";

type QuestionType = ListeningQuestionMetadata["questionType"];

export interface OriginalAlignedSentence {
  index: number;
  speaker: string;
  en: string;
  startMs: number;
  endMs: number;
  status: "aligned" | "review" | "unaligned";
  usableSpan?: boolean;
  matchedTokens?: number;
  totalTokens?: number;
  /** 문장 첫 · 끝 낱말 자체의 전사 시각(`sentenceAlign.ts`) — 문항 가장자리 자르기 · 가드(`originalEdges.ts`). */
  firstWordMs?: number;
  lastWordMs?: number;
  /** 고침을 먹은 문장(`applySentenceOverrides`) — 세트로는 나가지 않는다. */
  override?: { by: string; at: string };
}
export interface OriginalAlignedQuestion {
  number: number;
  promptKo: string;
  shared: { from: number; to: number } | null;
  sentences: OriginalAlignedSentence[];
}
/** 문제지가 낸 사람 확인 까닭. */
export type OriginalPaperNote =
  "choices_unreadable" | "picture_split_failed" | "figure_missing";
export interface OriginalPaperQuestion {
  choices: ListeningPracticeChoice[];
  stemImage?: ListeningPracticeImageRef;
  /** 보기가 그림이다 — 유형 가리기에 쓴다. */
  pictureChoices?: boolean;
  /** 문제지 상자의 발문 줄(보기 앞까지) — 있으면 대본 발문과 공백을 빼고 견준다. */
  prompt?: string;
  notes: OriginalPaperNote[];
}
/** 문장 고침 — 묶음 지문은 앞 문항 번호로(두 문항 모두에 먹는다). 시각 · 화자 가운데 준 것만 바꾼다. */
export interface OriginalSentenceOverride {
  number: number;
  index: number;
  /** 고칠 때의 영어 문장 sha256(`textSha256`) — 다르면 먹지 않고 «못 맞댐». */
  enSha256: string;
  startMs?: number;
  endMs?: number;
  speaker?: string;
  /** 고친 사람 · 도구(`relocate-flagged`). */
  by: string;
  /** 고친 날(YYYY-MM-DD). */
  at: string;
  note?: string;
  /** 도구가 옮기기 전 구간. */
  from?: { startMs: number; endMs: number };
  /** 도구가 새 전사에서 찾은 문장 첫 · 끝 낱말 시각 — 시각을 바꾼 고침은 맞춤의 낱말 시각 대신 이것을 쓴다(없으면 버린다). */
  firstWordMs?: number;
  lastWordMs?: number;
}
/** 발문 고침 — 대본에서 읽은 발문(«시오.» 까지)의 sha256 에 묶인다. */
export interface OriginalStemOverride {
  number: number;
  stemSha256: string;
  stemKo: string;
  by: string;
  at: string;
  note?: string;
}
export interface OriginalOverrides {
  sentences?: OriginalSentenceOverride[];
  stems?: OriginalStemOverride[];
}
/** 번역 한 칸 — 번역할 때의 영어 문장 sha256 이 같이 있어야 쓴다(`seal-translations.mts`). */
export interface OriginalTranslation {
  ko: string;
  enSha256: string;
}
export interface OriginalRoundInput {
  grade: ListeningPracticeGrade;
  year: 2025 | 2026;
  round: 1 | 2;
  audioSha256: string;
  durationMs: number;
  questions: OriginalAlignedQuestion[];
  /** answer.pdf 의 정답(1부터). */
  answers: Record<number, number>;
  /** 내려받을 때 적어 둔 정답 표(1부터) — 있으면 answer.pdf 와 견준다. */
  answerKey?: Record<number, number>;
  paper: Record<number, OriginalPaperQuestion>;
  /** `{문항 번호}:{문장 번호}` → 번역. 묶음 지문은 앞 문항 번호로. */
  translations: Record<string, OriginalTranslation>;
  overrides?: OriginalOverrides;
  /** 회차 음원의 쉼(`silencedetect`) — 있으면 문항 가장자리 문장을 그 문장 소리에 맞춰 자른다(`originalEdges.ts`). */
  quiet?: QuietSpan[];
}
export type OriginalReviewReason =
  | "sentence_review"
  | "sentence_unaligned"
  | "short_span"
  | "long_gap"
  | "missing_translation"
  | "translation_stale"
  | "translation_unused"
  | "missing_answer"
  | "answer_mismatch"
  | "missing_paper"
  | "missing_question"
  | "no_sentences"
  | "type_unknown"
  | "stem_mismatch"
  | "override_unmatched"
  | "edge_lead_in"
  | "edge_tail_out"
  | "edge_word_missing"
  | OriginalPaperNote;
export interface OriginalReviewEntry {
  number: number;
  index?: number;
  reason: OriginalReviewReason;
  startMs?: number;
  endMs?: number;
  matchedTokens?: number;
  totalTokens?: number;
  /** `long_gap` — 앞 문장 끝에서 이 문장 시작까지. */
  gapMs?: number;
  /** `edge_lead_in` · `edge_tail_out` — 첫 낱말 소리 시작 · 끝 낱말 소리 끝. */
  wordMs?: number;
  /** `edge_word_missing` — 문항 첫 문장의 시작 쪽 · 끝 문장의 끝 쪽. */
  side?: "start" | "end";
  /** 사람이 찾기 쉽게 — 이 목록은 저장소 밖에만 쓴다. */
  en?: string;
}
/** 고침으로 닫힌 확인 까닭. */
export interface OriginalClosedEntry {
  number: number;
  index?: number;
  reason: OriginalReviewReason;
  by: string;
  at: string;
}
export interface OriginalFixEntry {
  number: number;
  /** 문장 고침일 때 문장 번호. */
  index?: number;
  fix:
    | "narrator_label"
    | "widened_span"
    | "trimmed_prompt"
    | "override"
    | "trimmed_start"
    | "trimmed_end";
  /** `override` — 고친 사람 · 도구. */
  by?: string;
}
export interface OriginalSetResult {
  set: Record<string, unknown>;
  parsed: boolean;
  issues: Array<{ path: string; message: string }>;
  review: OriginalReviewEntry[];
  closed: OriginalClosedEntry[];
  fixes: OriginalFixEntry[];
}

/** 영어 문장 · 발문의 지문 — 번역 · 고침을 그 글에 묶는다. */
export function textSha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

/** 확인 목록이 빈 세트만 `set.json` — 들이는 쪽이 `set.json` 만 읽어도 확인 전 문항이 안 섞인다. */
export function originalSetFileName(
  result: Pick<OriginalSetResult, "parsed" | "review">,
): "set.json" | "set.pending.json" | "set.invalid.json" {
  if (!result.parsed) return "set.invalid.json";
  return result.review.length ? "set.pending.json" : "set.json";
}

/** 이름에서 정해지는 UUID(sha256 · 판 8 · RFC 4122 변형). */
export function originalPracticeUuid(name: string): string {
  const hex = createHash("sha256")
    .update(`d166-original-practice:${name}`)
    .digest("hex");
  const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const TYPE_RULES: ReadonlyArray<readonly [RegExp, QuestionType]> = [
  [/그림의 상황|표를 보면서|표에서|빈칸/, "visual"],
  [/응답으로|이어질 .*말로|할 말로|어색한/, "reply"],
  [/의도|의미하는 바/, "inference"],
  [/목적/, "purpose"],
  [/주제|무엇에 관한|말의 내용으로/, "gist"],
  [/의견|주장/, "opinion"],
  [/관계/, "relationship"],
  [/장소|곳을/, "location"],
  [/심정/, "emotion"],
  [/금액|거스름돈|시각|날짜|요일/, "number"],
  [
    /언급되지 않은|언급하지 않은|일치하지 않는|아닌 것|부탁한|할 일|한 일|이유|제안한|직업|장래 희망|가져올|방법|구입할|주문할|구매할|선택할|대여할|날씨|가리키는|무엇인지|디자인한/,
    "detail",
  ],
];

/** 전국 영어듣기능력평가 발문으로 유형을 가린다. 그림 보기면 `visual`. 못 가리면 `unknown`. */
export function classifyNationalListeningType(
  promptKo: string,
  { pictureChoices = false }: { pictureChoices?: boolean },
): QuestionType {
  if (pictureChoices) return "visual";
  return (
    TYPE_RULES.find(([pattern]) => pattern.test(promptKo))?.[1] ?? "unknown"
  );
}

/**
 * 문항 안 문장 사이 틈의 상한 — 24회차 대화 안의 틈은 거의 다 2초 아래(5,677곳)이고, 6초를 넘는 20곳 가운데 16곳은
 * 문항의 마지막 문장이 답 쓰는 쉼 뒤의 지어낸 전사(«Thank you.» 같은 것)에 붙은 자리였다(2026-12-11). 자리를 짐작해
 * 옮기지 않고 사람 확인 목록에 낸다 — 새 근거로 옮기는 것은 `originalRelocate.ts`.
 */
export const LONG_GAP_MS = 6_000;

export type SentenceAlignFlag =
  "long_gap" | "sentence_review" | "sentence_unaligned";

/**
 * 문장마다 맞춤에서 온 사람 확인 까닭 — 앞 문장과 6초 넘게 떨어짐(고침을 먹은 문장은 빼고) · 맞춤 상태가
 * `aligned` 가 아님. 다리와 옮기기 도구(`originalRelocate.ts` · `relocate-flagged.mts`)가 같은 판정을 쓴다.
 */
export function sentenceAlignFlags(
  sentences: ReadonlyArray<
    Pick<OriginalAlignedSentence, "startMs" | "endMs" | "status" | "override">
  >,
): Array<{ index: number; reason: SentenceAlignFlag; gapMs?: number }> {
  return sentences.flatMap((sentence, index) => {
    const flags: Array<{
      index: number;
      reason: SentenceAlignFlag;
      gapMs?: number;
    }> = [];
    const gapMs = index > 0 ? sentence.startMs - sentences[index - 1].endMs : 0;
    // 고친 문장은 긴 틈을 다시 내지 않는다 — 사람 · 새 근거가 그 자리를 정했다.
    if (gapMs > LONG_GAP_MS && !sentence.override)
      flags.push({ index, reason: "long_gap", gapMs });
    if (sentence.status !== "aligned")
      flags.push({
        index,
        reason:
          sentence.status === "review"
            ? "sentence_review"
            : "sentence_unaligned",
      });
    return flags;
  });
}

/**
 * 문장 고침을 맞춤 결과에 먹인다(입력은 바꾸지 않는다). 영어 sha256 이 같은 고침만 먹고, 먹은 문장은 `aligned` · 쓸 수
 * 있는 구간 · `override` 표지를 단다. 고치기 전 그 문장의 확인 까닭은 `closed`, 못 먹은 고침은 `override_unmatched`.
 */
export function applySentenceOverrides<Q extends OriginalAlignedQuestion>(
  questions: readonly Q[],
  overrides: readonly OriginalSentenceOverride[] = [],
): {
  questions: Q[];
  closed: OriginalClosedEntry[];
  unmatched: OriginalReviewEntry[];
} {
  const closed: OriginalClosedEntry[] = [];
  const used = new Set<OriginalSentenceOverride>();
  const next = questions.map((question) => {
    const key = question.shared?.from ?? question.number;
    const mine = overrides.filter((o) => o.number === key);
    if (!mine.length) return question;
    const before = sentenceAlignFlags(question.sentences);
    return {
      ...question,
      sentences: question.sentences.map((sentence, index) => {
        const o = mine.find(
          (x) => x.index === index && x.enSha256 === textSha256(sentence.en),
        );
        if (!o) return sentence;
        used.add(o);
        for (const flag of before.filter((f) => f.index === index))
          closed.push({
            number: question.number,
            index,
            reason: flag.reason,
            by: o.by,
            at: o.at,
          });
        // 시각을 바꾼 고침이면 맞춤의 낱말 시각은 옛 자리의 것이다 — 고침이 준 것만 쓴다.
        const moved = o.startMs !== undefined || o.endMs !== undefined;
        const { firstWordMs, lastWordMs, ...rest } = sentence;
        const words = moved
          ? { firstWordMs: o.firstWordMs, lastWordMs: o.lastWordMs }
          : { firstWordMs, lastWordMs };
        return {
          ...rest,
          ...(words.firstWordMs !== undefined
            ? { firstWordMs: words.firstWordMs }
            : {}),
          ...(words.lastWordMs !== undefined
            ? { lastWordMs: words.lastWordMs }
            : {}),
          startMs: o.startMs ?? sentence.startMs,
          endMs: o.endMs ?? sentence.endMs,
          speaker: o.speaker ?? sentence.speaker,
          status: "aligned" as const,
          usableSpan: true,
          override: { by: o.by, at: o.at },
        };
      }),
    };
  });
  const unmatched = overrides
    .filter((o) => !used.has(o))
    .map((o): OriginalReviewEntry => ({
      number: o.number,
      index: o.index,
      reason: "override_unmatched",
    }));
  return { questions: next, closed, unmatched };
}

/** 발문이 그림 · 표 · 빈칸 · <보기> 를 가리키는가 — 그러면 발문 그림이나 그림 보기가 있어야 한다. */
export function stemNeedsFigure(stemKo: string): boolean {
  return /(?<![가-힣])(?:그림|도표|표)(?=[을를이가에의와과으로\s]|$)|빈칸|[<〈]\s*보기\s*[>〉]/.test(
    stemKo,
  );
}

const PAPER_GROUP = /^[【[]\s*(\d+)\s*[-~–]\s*(\d+)\s*[】\]]/;
/**
 * 대본 발문과 견줄 문제지 발문 — 제 상자에 지시(«…시오»)가 없으면 그 번호를 덮는 묶음 머리(«【a-b】…»)의 발문.
 * 둘 다 없으면 견주지 않는다(undefined).
 */
function paperStemText(
  paper: Record<number, OriginalPaperQuestion>,
  number: number,
): string | undefined {
  const own = paper[number]?.prompt;
  if (own === undefined) return undefined;
  if (own.includes("시오")) return own;
  return Object.values(paper)
    .map((other) => other.prompt ?? "")
    .find((prompt) => {
      const group = PAPER_GROUP.exec(prompt);
      return (
        group !== null &&
        Number(group[1]) <= number &&
        number <= Number(group[2]) &&
        prompt.includes("시오")
      );
    });
}

/** 발문 끝 — 대본의 마지막 문항 발문에는 맺음 안내(«… 마치겠습니다.»)가 붙어 온다. */
const PROMPT_END = "시오.";
const NARRATOR = /^Number (?:One|Two|Three|Four|Five)\.?$/i;
const LABELS = ["①", "②", "③", "④", "⑤"];
const compact = (value: string) => value.replace(/\s+/g, "");

export function buildOriginalPracticeSet(
  input: OriginalRoundInput,
): OriginalSetResult {
  const review: OriginalReviewEntry[] = [];
  const fixes: OriginalFixEntry[] = [];
  const base = `${input.grade}:${input.year}-${input.round}`;
  const assetId = originalPracticeUuid(`audio:${input.audioSha256}`);
  const overridden = applySentenceOverrides(
    input.questions,
    input.overrides?.sentences,
  );
  const closed = [...overridden.closed];
  review.push(...overridden.unmatched);
  const usedKeys = new Set<string>();
  const usedStems = new Set<OriginalStemOverride>();

  // 짧은 구간을 넓힐 때 앞뒤 문항의 문장도 이웃이다 — 앞 문항부터 차례로 넓히므로 앞 문항이 넓힌 끝을 뒤 문항이 본다.
  // 문항 가장자리 문장은 그 문장 소리에 맞춰 자른다(`originalEdges.ts`) — 문항 음원 구간은 자르기 전 그대로 둔다
  // (듣기 단계에서 통째로 트는 것).
  const prepared = overridden.questions
    .toSorted((a, b) => a.number - b.number)
    .map((question) => {
      const sentences = question.sentences.map((sentence, index) => ({
        ...sentence,
        index,
      }));
      const hull = sentences.length
        ? {
            startMs: Math.min(...sentences.map((s) => s.startMs)),
            endMs: Math.max(...sentences.map((s) => s.endMs)),
          }
        : null;
      const trimmed: OriginalFixEntry[] = [];
      const first = sentences[0];
      const last = sentences[sentences.length - 1];
      if (input.quiet && first?.firstWordMs !== undefined) {
        const startMs = trimEdgeStart(
          first.startMs,
          first.endMs,
          first.firstWordMs,
          input.quiet,
        );
        if (startMs !== first.startMs) {
          first.startMs = startMs;
          trimmed.push({
            number: question.number,
            index: 0,
            fix: "trimmed_start",
          });
        }
      }
      if (input.quiet && last?.lastWordMs !== undefined) {
        const endMs = trimEdgeEnd(
          last.startMs,
          last.endMs,
          last.lastWordMs,
          input.quiet,
        );
        if (endMs !== last.endMs) {
          last.endMs = endMs;
          trimmed.push({
            number: question.number,
            index: sentences.length - 1,
            fix: "trimmed_end",
          });
        }
      }
      return {
        question,
        key: question.shared?.from ?? question.number,
        sentences,
        hull,
        trimmed,
      };
    });

  const items = prepared.map(
    ({ question, key: keyNumber, sentences, hull, trimmed }) => {
      const number = question.number;
      fixes.push(...trimmed);
      if (!sentences.length) review.push({ number, reason: "no_sentences" });
      const others = prepared
        .filter((p) => p.key !== keyNumber)
        .flatMap((p) => p.sentences);

      sentences.forEach((sentence, index) => {
        if (NARRATOR.test(sentence.en.trim()) && sentence.speaker !== "N") {
          sentence.speaker = "N";
          fixes.push({ number, index, fix: "narrator_label" });
        }
        if (sentence.override)
          fixes.push({
            number,
            index,
            fix: "override",
            by: sentence.override.by,
          });
      });
      sentences.forEach((sentence, index) => {
        const length = sentence.endMs - sentence.startMs;
        if (length >= LISTENING_MIN_SENTENCE_MS) return;
        const previousEnd = Math.max(
          index > 0 ? sentences[index - 1].endMs : 0,
          ...others
            .filter((o) => o.endMs <= sentence.startMs)
            .map((o) => o.endMs),
        );
        const nextStart = Math.min(
          index + 1 < sentences.length
            ? sentences[index + 1].startMs
            : input.durationMs,
          ...others
            .filter((o) => o.startMs >= sentence.endMs)
            .map((o) => o.startMs),
        );
        const need = LISTENING_MIN_SENTENCE_MS - length;
        const after = Math.max(0, nextStart - sentence.endMs);
        const before = Math.max(0, sentence.startMs - previousEnd);
        if (after + before >= need) {
          const later = Math.min(after, need);
          sentence.endMs += later;
          sentence.startMs -= need - later;
          fixes.push({ number, index, fix: "widened_span" });
        } else
          review.push({
            number,
            index,
            reason: "short_span",
            startMs: sentence.startMs,
            endMs: sentence.endMs,
            en: sentence.en,
          });
      });
      for (const flag of sentenceAlignFlags(sentences)) {
        const sentence = sentences[flag.index];
        review.push({
          number,
          index: flag.index,
          reason: flag.reason,
          ...(flag.reason === "long_gap"
            ? { gapMs: flag.gapMs }
            : {
                matchedTokens: sentence.matchedTokens,
                totalTokens: sentence.totalTokens,
              }),
          startMs: sentence.startMs,
          endMs: sentence.endMs,
          en: sentence.en,
        });
      }
      for (const flag of edgeFlags(sentences, input.quiet)) {
        const sentence = sentences[flag.index];
        review.push({
          number,
          index: flag.index,
          reason: flag.reason,
          ...("wordMs" in flag ? { wordMs: flag.wordMs } : { side: flag.side }),
          startMs: sentence.startMs,
          endMs: sentence.endMs,
          en: sentence.en,
        });
      }
      const ko = sentences.map((sentence, index) => {
        const key = `${keyNumber}:${index}`;
        usedKeys.add(key);
        const entry = input.translations[key];
        const value = entry?.ko?.trim();
        if (!value) {
          review.push({
            number,
            index,
            reason: "missing_translation",
            en: sentence.en,
          });
          return "";
        }
        // 번역할 때의 영어와 다르면 쓰지 않는다 — 한 칸 밀린 번역이 소리 없이 붙는다.
        if (entry.enSha256 !== textSha256(sentence.en)) {
          review.push({
            number,
            index,
            reason: "translation_stale",
            en: sentence.en,
          });
          return "";
        }
        return value;
      });

      const answer = input.answers[number];
      if (answer === undefined)
        review.push({ number, reason: "missing_answer" });
      const keyed = input.answerKey?.[number];
      if (answer !== undefined && keyed !== undefined && keyed !== answer)
        review.push({ number, reason: "answer_mismatch" });

      const paper = input.paper[number];
      if (!paper) review.push({ number, reason: "missing_paper" });
      for (const note of paper?.notes ?? [])
        review.push({ number, reason: note });
      const choices: ListeningPracticeChoice[] =
        paper?.choices ?? LABELS.map((text) => ({ kind: "text", text }));

      const type = classifyNationalListeningType(question.promptKo, {
        pictureChoices: paper?.pictureChoices,
      });
      if (type === "unknown") review.push({ number, reason: "type_unknown" });
      const end = question.promptKo.lastIndexOf(PROMPT_END);
      let stemKo = (
        end < 0
          ? question.promptKo
          : question.promptKo.slice(0, end + PROMPT_END.length)
      ).trim();
      if (stemKo !== question.promptKo.trim())
        fixes.push({ number, fix: "trimmed_prompt" });
      const paperStem = paperStemText(input.paper, number);
      const stemMismatch =
        paperStem !== undefined &&
        !compact(paperStem).includes(compact(stemKo));
      const stemOverride = input.overrides?.stems?.find(
        (o) => o.number === number && o.stemSha256 === textSha256(stemKo),
      );
      if (stemOverride) {
        usedStems.add(stemOverride);
        if (stemMismatch)
          closed.push({
            number,
            reason: "stem_mismatch",
            by: stemOverride.by,
            at: stemOverride.at,
          });
        stemKo = stemOverride.stemKo;
        fixes.push({ number, fix: "override", by: stemOverride.by });
      } else if (stemMismatch) review.push({ number, reason: "stem_mismatch" });
      if (
        paper &&
        stemNeedsFigure(stemKo) &&
        !paper.stemImage &&
        !paper.pictureChoices &&
        !paper.notes.includes("figure_missing")
      )
        review.push({ number, reason: "figure_missing" });

      return {
        itemId: originalPracticeUuid(`${base}:item:${number}`),
        number,
        type,
        stemKo,
        ...(paper?.stemImage ? { stemImage: paper.stemImage } : {}),
        choices,
        ...(answer !== undefined ? { answer } : {}),
        audio: {
          assetId,
          startMs: Math.min(
            hull?.startMs ?? Infinity,
            ...sentences.map((s) => s.startMs),
          ),
          endMs: Math.max(
            hull?.endMs ?? -Infinity,
            ...sentences.map((s) => s.endMs),
          ),
        },
        sentences: sentences.map((sentence, index) => ({
          index,
          speaker: sentence.speaker,
          en: sentence.en,
          ko: ko[index],
          startMs: sentence.startMs,
          endMs: sentence.endMs,
        })),
      };
    },
  );

  for (const key of Object.keys(input.translations).filter(
    (k) => !usedKeys.has(k),
  )) {
    const [number, index] = key.split(":").map(Number);
    review.push({ number, index, reason: "translation_unused" });
  }
  for (const o of input.overrides?.stems ?? [])
    if (!usedStems.has(o))
      review.push({ number: o.number, reason: "override_unmatched" });
  // 정답 · 문제지 · 정답 표가 아는 번호인데 맞춤 결과에 없는 문항 — 대본 읽기가 문항을 놓쳤다.
  const have = new Set(input.questions.map((q) => q.number));
  for (const number of [
    ...new Set(
      [
        ...Object.keys(input.answers),
        ...Object.keys(input.paper),
        ...Object.keys(input.answerKey ?? {}),
      ].map(Number),
    ),
  ]
    .filter((n) => !have.has(n))
    .sort((a, b) => a - b))
    review.push({ number, reason: "missing_question" });

  const set = {
    setId: originalPracticeUuid(`${base}:set`),
    grade: input.grade,
    year: input.year,
    round: input.round,
    kind: "original",
    approval: LISTENING_SOURCE_APPROVAL_D166,
    items,
  };
  const parsed = listeningPracticeSetSchema.safeParse(set);
  return {
    set,
    parsed: parsed.success,
    issues: parsed.success
      ? []
      : parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
    review,
    closed,
    fixes,
  };
}
