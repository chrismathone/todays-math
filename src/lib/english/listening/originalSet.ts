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
  edgeStart,
  HEAD_GAP_GUARD_MS,
  headGapFlag,
  inQuiet,
  innerStart,
  orphanChunks,
  trimEdgeEnd,
  type QuietSpan,
} from "./originalEdges";
import type { ChunkKind } from "./originalSound";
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
  /** 문장 안 이웃 짝 전사 낱말 사이의 가장 긴 틈(`sentenceAlign.ts`) — 3초 넘으면 `word_gap`. */
  wordGapMs?: number;
  /**
   * 고침을 먹은 문장(`applySentenceOverrides`) — 세트로는 나가지 않는다. `timed` 는 시각을 준 고침(사람 · 새 근거가 자리를
   * 정했다 — 시각 확인 까닭을 닫고 시각 가드를 끈다). 화자만 고친 것은 `false`(2차 검토 2S1).
   */
  override?: { by: string; at: string; timed: boolean };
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
const HEARD_REASONS = [
  "sentence_review",
  "orphan_speech",
  "audio_start_sound",
  "edge_start_sound",
  "word_gap",
  "edge_word_missing",
  "head_gap",
  "head_late_gap",
  "edge_tail_out",
  "edge_lead_in",
  "span_quiet",
  "long_gap",
  "sentence_unaligned",
  "audio_korean",
] as const;
export interface OriginalHeard {
  number: number;
  index?: number;
  reason: (typeof HEARD_REASONS)[number];
  startMs: number;
  endMs?: number;
  audioSha256: string;
  enSha256?: string;
  by: string;
  at: string;
  note: string;
}
export interface OriginalOverrides {
  heard?: OriginalHeard[];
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
  /**
   * 맞춤이 쓴 전사 낱말 — 있으면 쉼 없는 가장자리의 작은 여유를 이웃 전사 낱말까지로 묶고(3차 검토 3S1), 문항 음원 안의
   * 한글 전사 낱말을 찾는다(`audio_korean`).
   */
  words?: ReadonlyArray<{ text: string; startMs: number; endMs: number }>;
  /**
   * 회차 음원의 소리 — 있으면 문항 음원 안 «문장 밖 덩이»(`orphanChunks`) 가운데 말소리 꼴(`originalSound.ts` `chunkKind`)을
   * 확인 목록에 낸다(`orphan_speech` — 리드 결정 2026-12-11: 원고에 없는 말이 섞였을 수 있어 사람이 듣기 전에는 싣지 않는다).
   * `loudAt(ms)` 는 그 자리 10ms 칸의 크기(dB), `kindOf` 는 그 구간 소리의 꼴이다. 도구가 음원을 풀어 준다.
   */
  sound?: {
    loudAt: (ms: number) => number;
    kindOf: (startMs: number, endMs: number) => ChunkKind;
  };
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
  | "edge_start_sound"
  | "audio_start_sound"
  | "head_gap"
  | "head_late_gap"
  | "word_gap"
  | "span_quiet"
  | "audio_korean"
  | "orphan_speech"
  | "audio_overlap"
  | "choice_order"
  | OriginalPaperNote;
export interface OriginalReviewEntry {
  number: number;
  index?: number;
  reason: OriginalReviewReason;
  startMs?: number;
  endMs?: number;
  matchedTokens?: number;
  totalTokens?: number;
  /**
   * `long_gap` — 앞 문장 끝에서 이 문장 시작까지 · `word_gap` — 문장 안 이웃 짝 낱말 사이의 가장 긴 틈 · `head_gap` ·
   * `head_late_gap` — 첫 소리 덩이 뒤 쉼의 길이.
   */
  gapMs?: number;
  /** `span_quiet` — 문장 구간 가운데 쉼의 몫(소수 셋째 자리)과 구간 안 소리 길이 · `orphan_speech` — 덩이 안 −30dB 넘는 소리 길이. */
  quietShare?: number;
  soundMs?: number;
  /** `audio_korean` — 문항 음원 안 한글 전사 낱말 수(`startMs` ~ `endMs` 는 첫 · 끝 한글 낱말). */
  koreanWords?: number;
  /** `audio_overlap` — 겹친 앞 문항 번호와 겹친 길이. */
  withNumber?: number;
  overlapMs?: number;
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
    | "trimmed_end"
    | "head_prompt"
    | "head_late"
    | "audio_head"
    | "inner_late";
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
    // 시각을 고친 문장은 긴 틈을 다시 내지 않는다 — 사람 · 새 근거가 그 자리를 정했다.
    if (gapMs > LONG_GAP_MS && !sentence.override?.timed)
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
 * 문장 고침을 맞춤 결과에 먹인다(입력은 바꾸지 않는다). 영어 sha256 이 같은 고침만 먹는다. 못 먹은 고침은 `override_unmatched`.
 * - 시각을 준 고침: 그 문장을 `aligned` · 쓸 수 있는 구간으로 올리고, 고치기 전 그 문장의 확인 까닭은 `closed`.
 * - 화자만 준 고침: 화자만 바꾼다 — 맞춤 상태 · 시각 · 낱말 시각은 그대로, 확인 까닭도 그대로 연다(2차 검토 2S1 — 남은 문장을
 *   귀로 고칠 때 화자만 고친 줄 하나가 그 문장의 시각 검수를 지우던 것).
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
        const timed = o.startMs !== undefined || o.endMs !== undefined;
        if (!timed)
          return {
            ...sentence,
            speaker: o.speaker ?? sentence.speaker,
            override: { by: o.by, at: o.at, timed: false },
          };
        for (const flag of before.filter((f) => f.index === index))
          closed.push({
            number: question.number,
            index,
            reason: flag.reason,
            by: o.by,
            at: o.at,
          });
        // 시각을 바꾼 고침이면 맞춤의 낱말 시각 · 낱말 틈은 옛 자리의 것이다 — 고침이 준 낱말 시각만 쓴다.
        const { firstWordMs, lastWordMs, wordGapMs, ...rest } = sentence;
        void firstWordMs;
        void lastWordMs;
        void wordGapMs;
        return {
          ...rest,
          ...(o.firstWordMs !== undefined
            ? { firstWordMs: o.firstWordMs }
            : {}),
          ...(o.lastWordMs !== undefined ? { lastWordMs: o.lastWordMs } : {}),
          startMs: o.startMs ?? sentence.startMs,
          endMs: o.endMs ?? sentence.endMs,
          speaker: o.speaker ?? sentence.speaker,
          status: "aligned" as const,
          usableSpan: true,
          override: { by: o.by, at: o.at, timed: true },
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
/** 문장 안 이웃 짝 전사 낱말 사이가 이만큼 벌어지면 짝 하나가 엉뚱한 자리에 붙었다(3차 검토 3F1 — 24회차 26곳 모두 결함). */
export const WORD_GAP_MS = 3_000;
/**
 * 문장 구간 가운데 쉼이 이만큼이면 문장 다시 듣기가 쉼만 튼다(3차 검토 3F1). 검토는 0.9 를 냈는데, 쉼 없는 가장자리의 작은
 * 여유(3S1 · 0.12초)가 한 낱말 문장(고3 2026-1 19 · 20번 첫 문장)에 앞 소리를 조금 품게 해 0.896 이 됐다. 24회차 세트 구간
 * 6,090 을 재면 1.000 · 1.000 · 0.896 다음이 0.727 이라 0.85 에 둔다(2026-12-11). 전사 낱말 자리로 재 보니 자르기가 이미 쉼 뒤
 * 소리 머리로 옮긴 문장 다섯이 거짓으로 울어 버렸다.
 */
export const SPAN_QUIET_SHARE = 0.85;
/**
 * 몫으로는 한 낱말 문장을 못 본다 — 구간이 짧으면 낱말 꼬리 0.16초만 품어도 몫이 0.68 이다(4차 검토 4S1 · 중1 2025-1 14번 일곱째).
 * 구간 안 소리가 이보다 짧고 구간 가장자리가 소리 덩이를 자르면(시작 · 끝이 쉼 밖) 운다. 가장자리가 다 쉼 안이면 덩이 하나를
 * 통째로 품은 한 낱말 문장이라 울지 않는다 — 24회차(7차 판)에서 몫 0.85 아래이고 소리 0.3초 아래인 세트 구간 여섯 가운데 덩이를
 * 자른 넷(0.16 ~ 0.29초)은 모두 낱말 꼬리 · 머리만 품었고, 통째로 품은 둘(0.22 · 0.24초 덩이)은 멀쩡한 한 음절 낱말이었다
 * (2026-12-11 · 5차 검토 5S2 가 «열하나 · 일곱» 을 바로잡음). 가장자리 하나만 잘라도 운다(5S1).
 */
export const SPAN_SOUND_MIN_MS = 300;
const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF]/;

/** 구간 가운데 쉼과 겹치는 몫. */
function quietShareOf(
  span: { startMs: number; endMs: number },
  quiet: readonly QuietSpan[],
): number {
  const length = span.endMs - span.startMs;
  if (length <= 0) return 0;
  const covered = quiet.reduce(
    (sum, q) =>
      sum +
      Math.max(
        0,
        Math.min(q.endMs, span.endMs) - Math.max(q.startMs, span.startMs),
      ),
    0,
  );
  return covered / length;
}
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
  const asr = input.words ?? [];
  // 쉼 없는 가장자리의 작은 여유를 묶는 이웃 전사 낱말 — 첫 낱말 앞(끝 낱말 뒤)에서 시작한 낱말 가운데 가장 늦게 끝나는
  // (가장 일찍 시작하는) 것. 전사 낱말을 모르면 묶지 않는다.
  const outsideBefore = (firstWordMs: number) => {
    const ends = asr.filter((w) => w.startMs < firstWordMs).map((w) => w.endMs);
    return ends.length ? Math.max(...ends) : undefined;
  };
  const outsideAfter = (lastWordMs: number) => {
    const starts = asr
      .filter((w) => w.endMs > lastWordMs)
      .map((w) => w.startMs);
    return starts.length ? Math.min(...starts) : undefined;
  };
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
      let hull = sentences.length
        ? {
            startMs: Math.min(...sentences.map((s) => s.startMs)),
            endMs: Math.max(...sentences.map((s) => s.endMs)),
          }
        : null;
      const trimmed: OriginalFixEntry[] = [];
      let lateGapMs: number | undefined;
      const first = sentences[0];
      const last = sentences[sentences.length - 1];
      if (input.quiet && first?.firstWordMs !== undefined) {
        // 첫 소리는 파형으로 정한다(4차 검토 4F1) — A꼴(안내 끝에 찍힌 첫 낱말)은 시작을 안내 뒤 쉼 안으로 옮기고 문항 음원도
        // 따라가며, B꼴(짧은 덩이 뒤쪽에 늦게 찍힌 첫 낱말)은 시작을 덩이 머리 앞으로 당긴다.
        const second = sentences[1];
        const head = edgeStart(
          { ...first, firstWordMs: first.firstWordMs },
          input.quiet,
          {
            outsideMs: outsideBefore(first.firstWordMs),
            words: input.words,
            next: second && {
              startMs: second.startMs,
              endMs: second.endMs,
              firstWordMs:
                second.status === "unaligned" || second.override?.timed
                  ? undefined
                  : second.firstWordMs,
            },
          },
        );
        if (head.kind === "late") lateGapMs = head.gapMs;
        if (head.startMs !== first.startMs || head.endMs !== first.endMs) {
          first.startMs = head.startMs;
          first.endMs = head.endMs;
          if (head.kind === "prompt" && hull)
            hull = { startMs: head.startMs, endMs: hull.endMs };
          trimmed.push({
            number: question.number,
            index: 0,
            fix:
              head.kind === "prompt"
                ? "head_prompt"
                : head.kind === "late"
                  ? "head_late"
                  : "trimmed_start",
          });
          // A꼴 — 맞춤의 «첫 낱말 − 0.25초»가 첫 소리 덩이 꼬리에 떨어진 둘째 문장의 시작도 같은 경계로.
          if (second && head.nextStartMs !== undefined) {
            second.startMs = head.nextStartMs;
            trimmed.push({
              number: question.number,
              index: 1,
              fix: "head_prompt",
            });
          }
        }
      }
      // 문항 안 문장 경계 — 늦게 찍힌 첫 낱말 때문에 경계가 소리 덩이 안에 떨어졌으면 덩이 머리 앞 쉼으로 당긴다(5차 검토 5F2).
      // 앞 문장 끝도 같이 — 그 쉼 안이라 앞 문장은 잃는 소리가 없다. 시각을 고친 문장(이 문장 · 앞 문장)은 건드리지 않는다.
      // A꼴이 함께 옮긴 둘째 문장은 시작이 쉼 안이라 `innerStart` 가 스스로 `null` 이다.
      if (input.quiet && input.words)
        for (let k = 1; k < sentences.length; k++) {
          const sentence = sentences[k];
          const previous = sentences[k - 1];
          if (
            sentence.status === "unaligned" ||
            sentence.override?.timed ||
            previous.override?.timed ||
            sentence.firstWordMs === undefined
          )
            continue;
          const startMs = innerStart(
            {
              startMs: sentence.startMs,
              endMs: sentence.endMs,
              firstWordMs: sentence.firstWordMs,
            },
            input.quiet,
            {
              words: input.words,
              floorMs: previous.startMs + LISTENING_MIN_SENTENCE_MS,
            },
          );
          if (startMs === null) continue;
          previous.endMs = Math.min(previous.endMs, startMs);
          sentence.startMs = startMs;
          trimmed.push({
            number: question.number,
            index: k,
            fix: "inner_late",
          });
        }
      if (input.quiet && last?.lastWordMs !== undefined) {
        const endMs = trimEdgeEnd(
          last.startMs,
          last.endMs,
          last.lastWordMs,
          input.quiet,
          outsideAfter(last.lastWordMs),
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
        lateGapMs,
      };
    });

  const items = prepared.map(
    ({ question, key: keyNumber, sentences, hull, trimmed, lateGapMs }) => {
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
      const flags = edgeFlags(sentences, input.quiet, input.words);
      // 고친 뒤에도 첫 문장 시작이 쉼 없는 소리 안이면 — 학생이 앞 소리 꼬리를 듣거나 첫 낱말 머리가 잘린다(4차 검토 4F1).
      // 가장자리 가드가 이미 운 첫 문장은 겹쳐 내지 않는다.
      const head = sentences[0];
      const headWatched =
        input.quiet !== undefined &&
        head !== undefined &&
        head.status !== "unaligned" &&
        !head.override?.timed;
      if (
        headWatched &&
        head.firstWordMs !== undefined &&
        !flags.some((f) => f.index === 0 && f.reason !== "edge_tail_out") &&
        !inQuiet(head.startMs, input.quiet ?? [])
      )
        review.push({
          number,
          index: 0,
          reason: "edge_start_sound",
          startMs: head.startMs,
          endMs: head.endMs,
          en: head.en,
        });
      // 쉼 안에서 고른 첫 소리가 안내 마지막 마디일 수 있다 — 시작이 쉼 안이라 위 가드가 못 본다(5차 검토 5F1 · 5S3).
      if (
        headWatched &&
        lateGapMs !== undefined &&
        lateGapMs > HEAD_GAP_GUARD_MS
      )
        review.push({
          number,
          index: 0,
          reason: "head_late_gap",
          gapMs: lateGapMs,
          startMs: head.startMs,
          endMs: head.endMs,
          en: head.en,
        });
      const gap =
        headWatched && input.quiet
          ? headGapFlag(head, input.quiet, input.words)
          : null;
      if (gap)
        review.push({
          number,
          index: 0,
          reason: "head_gap",
          gapMs: gap.gapMs,
          startMs: head.startMs,
          endMs: head.endMs,
          en: head.en,
        });
      for (const flag of flags) {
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
      // 낱말 시각 자체가 틀린 것 — 자르기와 가장자리 가드는 같은 전사 시각을 써서 함께 속는다(3차 검토 3F1).
      sentences.forEach((sentence, index) => {
        if (sentence.status === "unaligned") return;
        const where = {
          startMs: sentence.startMs,
          endMs: sentence.endMs,
          en: sentence.en,
        };
        // 시각을 고친 문장은 `applySentenceOverrides` 가 낱말 틈을 버렸다(옛 자리의 것).
        if ((sentence.wordGapMs ?? 0) >= WORD_GAP_MS)
          review.push({
            number,
            index,
            reason: "word_gap",
            gapMs: sentence.wordGapMs,
            ...where,
          });
        if (input.quiet) {
          const share = quietShareOf(sentence, input.quiet);
          const soundMs = Math.round(
            (sentence.endMs - sentence.startMs) * (1 - share),
          );
          const cuts =
            !inQuiet(sentence.startMs, input.quiet) ||
            !inQuiet(sentence.endMs, input.quiet);
          if (
            share >= SPAN_QUIET_SHARE ||
            (soundMs < SPAN_SOUND_MIN_MS && cuts)
          )
            review.push({
              number,
              index,
              reason: "span_quiet",
              quietShare: Math.round(share * 1000) / 1000,
              soundMs,
              ...where,
            });
        }
      });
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
      // 그림 보기 k 의 그림은 `…-c{k+1}.png` 다 — 도구 줄에서 차례가 뒤집히면 여기서 운다(2차 검토 2S3).
      if (
        choices.some(
          (choice, k) =>
            choice.kind === "image" &&
            !choice.image.key.endsWith(`-c${k + 1}.png`),
        )
      )
        review.push({ number, reason: "choice_order" });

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

      const audio = {
        assetId,
        startMs: Math.min(
          hull?.startMs ?? Infinity,
          ...sentences.map((s) => s.startMs),
        ),
        endMs: Math.max(
          hull?.endMs ?? -Infinity,
          ...sentences.map((s) => s.endMs),
        ),
      };
      // 문항 음원 시작(자르기 전 맞춤 구간)이 쉼 앞 소리 안이고 첫 문장 시작이 그 뒤 쉼 안이면 — 앞 안내의 꼬리다. 문항 음원도
      // 첫 문장 시작에서 연다(4차 검토 4F1 — 안내 꼬리 0). 첫 소리는 그 쉼 끝이라 그 앞 소리는 이 문항 낱말이 아니다.
      if (
        headWatched &&
        audio.startMs < head.startMs &&
        !inQuiet(audio.startMs, input.quiet ?? []) &&
        inQuiet(head.startMs, input.quiet ?? [])
      ) {
        audio.startMs = head.startMs;
        fixes.push({ number, fix: "audio_head" });
      }
      // 문항 음원 시작이 쉼 없는 소리 안 — 첫 문장 시작과 다를 때만(같으면 위 가드가 본다 · 4차 검토 4F1).
      if (
        headWatched &&
        audio.startMs !== head.startMs &&
        !inQuiet(audio.startMs, input.quiet ?? [])
      )
        review.push({
          number,
          reason: "audio_start_sound",
          startMs: audio.startMs,
        });
      // 문항 음원 안의 한글 전사 낱말 — 한국어 번호 · 발문 읽기가 문항 음원에 들었다(3차 검토 3F1 b).
      const korean = asr.filter((w) => {
        const middle = (w.startMs + w.endMs) / 2;
        return (
          HANGUL.test(w.text) &&
          middle >= audio.startMs &&
          middle <= audio.endMs
        );
      });
      if (korean.length)
        review.push({
          number,
          reason: "audio_korean",
          koreanWords: korean.length,
          startMs: Math.min(...korean.map((w) => w.startMs)),
          endMs: Math.max(...korean.map((w) => w.endMs)),
        });
      // 문항 음원 안 문장 밖 덩이 가운데 말소리 꼴 — 원고에 없는 말일 수 있다(리드 결정 · 6차 검토 6S3 뒤). 신호음 · 잡음은 장면 소리라 두지 않는다.
      if (input.quiet && input.sound)
        for (const chunk of orphanChunks(
          audio,
          sentences,
          input.quiet,
          input.sound.loudAt,
        ))
          if (input.sound.kindOf(chunk.startMs, chunk.endMs) === "speech")
            review.push({
              number,
              reason: "orphan_speech",
              startMs: chunk.startMs,
              endMs: chunk.endMs,
              soundMs: chunk.loudMs,
            });

      return {
        itemId: originalPracticeUuid(`${base}:item:${number}`),
        number,
        type,
        stemKo,
        ...(paper?.stemImage ? { stemImage: paper.stemImage } : {}),
        choices,
        ...(answer !== undefined ? { answer } : {}),
        audio,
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

  // 문항 음원이 다른 문항과 겹친다 — 계약은 문항 안 차례만 본다. 사람 고침이 낼 수 있다(2차 검토 2S2). 묶음 지문의 두 문항은
  // 같은 음원이라 뺀다.
  const spans = items
    .map((item, k) => ({
      ...item.audio,
      number: item.number,
      key: prepared[k].key,
    }))
    .toSorted((a, b) => a.startMs - b.startMs || a.number - b.number);
  spans.forEach((span, k) => {
    for (const earlier of spans.slice(0, k))
      if (earlier.key !== span.key && earlier.endMs > span.startMs)
        review.push({
          number: span.number,
          reason: "audio_overlap",
          withNumber: earlier.number,
          overlapMs: Math.min(earlier.endMs, span.endMs) - span.startMs,
        });
  });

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

  // 청취 기록은 구간을 바꾸지 않는다. 같은 경고 하나만 닫고 오래된 기록은 알린다.
  for (const h of input.overrides?.heard ?? []) {
    const i = review.findIndex(
      (r) =>
        HEARD_REASONS.includes(h.reason) &&
        h.audioSha256 === input.audioSha256 &&
        h.by &&
        h.at &&
        h.note &&
        r.number === h.number &&
        r.reason === h.reason &&
        r.index === h.index &&
        r.startMs !== undefined &&
        r.startMs === h.startMs &&
        r.endMs === h.endMs &&
        h.enSha256 === (r.en === undefined ? undefined : textSha256(r.en)),
    );
    if (i < 0) review.push({ number: h.number, reason: "override_unmatched" });
    else {
      review.splice(i, 1);
      closed.push({ ...h });
    }
  }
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
