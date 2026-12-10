/**
 * 원본 연습 세트(D-166) 다리 — 회차 하나의 맞춤 결과(`scripts/listening-practice/align-round.mts` 의 questions.json)
 * · 정답(answer.pdf) · 문제지 보기(question.pdf — `originalPaper.ts`) · 번역을 계약(`listeningPracticeSetSchema`)의
 * 원본(`kind: "original"`) 세트로 옮긴다.
 *
 * - 사람이 볼 것(`review`)은 세트에 넣기 전에 목록으로 낸다 — 맞춤 `review` · `unaligned` 문장, 넓힐 자리가 없는 짧은
 *   구간, 앞 문장과 6초 넘게 떨어진 문장, 빠진 번역 · 정답, 정답 표끼리 어긋남, 문제지에서 못 읽은 보기 · 못 나눈 그림, 유형을 못 가린 문항.
 *   목록에 오른 문장도 세트에는 둔다(계약을 지나면). 계약을 못 지나는 세트는 `parsed: false` 와 까닭(`issues`)을 낸다.
 * - 자동으로 고치는 것(`fixes`)은 셋뿐이다 — 번호 안내(«Number One.»)의 화자를 안내(`N`)로, 200ms 보다 짧은 구간을
 *   이웃 문장과 안 겹치게 200ms 로 넓히기(넓힐 자리가 모자라면 고치지 않고 목록에), 발문을 마지막 «시오.» 까지로
 *   (대본의 마지막 문항 발문 뒤에 맺음 안내가 붙어 온다).
 * - ID 는 회차 · 문항 이름에서 정해진다(다시 만들어도 같다). 음원 ID(`audio.assetId`)는 음원 sha256 에서 정해진
 *   자리표다 — 은행에 음원을 들일 때 실제 자산 ID 로 바꾼다.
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
  notes: OriginalPaperNote[];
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
  /** `{문항 번호}:{문장 번호}` → 한국어. 묶음 지문은 앞 문항 번호로. */
  translations: Record<string, string>;
}
export type OriginalReviewReason =
  | "sentence_review"
  | "sentence_unaligned"
  | "short_span"
  | "long_gap"
  | "missing_translation"
  | "missing_answer"
  | "answer_mismatch"
  | "missing_paper"
  | "no_sentences"
  | "type_unknown"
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
  /** 사람이 찾기 쉽게 — 이 목록은 저장소 밖에만 쓴다. */
  en?: string;
}
export interface OriginalFixEntry {
  number: number;
  /** 문장 고침일 때 문장 번호. */
  index?: number;
  fix: "narrator_label" | "widened_span" | "trimmed_prompt";
}
export interface OriginalSetResult {
  set: Record<string, unknown>;
  parsed: boolean;
  issues: Array<{ path: string; message: string }>;
  review: OriginalReviewEntry[];
  fixes: OriginalFixEntry[];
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
 * 문항 안 문장 사이 틈의 상한 — 24회차 대화 안의 틈은 거의 다 2초 아래(5,677곳)이고, 6초를 넘는 20곳은 거의 다 문항의
 * 마지막 문장이 답 쓰는 쉼 뒤의 지어낸 전사(«Thank you.» 같은 것)에 붙은 자리였다(2026-12-11). 자리를 짐작해 옮기지
 * 않고 사람 확인 목록에 낸다.
 */
const LONG_GAP_MS = 6_000;
/** 발문 끝 — 대본의 마지막 문항 발문에는 맺음 안내(«… 마치겠습니다.»)가 붙어 온다. */
const PROMPT_END = "시오.";
const NARRATOR = /^Number (?:One|Two|Three|Four|Five)\.?$/i;
const LABELS = ["①", "②", "③", "④", "⑤"];

export function buildOriginalPracticeSet(
  input: OriginalRoundInput,
): OriginalSetResult {
  const review: OriginalReviewEntry[] = [];
  const fixes: OriginalFixEntry[] = [];
  const base = `${input.grade}:${input.year}-${input.round}`;
  const assetId = originalPracticeUuid(`audio:${input.audioSha256}`);

  const items = input.questions
    .toSorted((a, b) => a.number - b.number)
    .map((question) => {
      const number = question.number;
      const keyNumber = question.shared?.from ?? number;
      const sentences = question.sentences.map((sentence, index) => ({
        ...sentence,
        index,
      }));
      if (!sentences.length) review.push({ number, reason: "no_sentences" });

      sentences.forEach((sentence, index) => {
        if (NARRATOR.test(sentence.en.trim()) && sentence.speaker !== "N") {
          sentence.speaker = "N";
          fixes.push({ number, index, fix: "narrator_label" });
        }
      });
      sentences.forEach((sentence, index) => {
        const length = sentence.endMs - sentence.startMs;
        if (length >= LISTENING_MIN_SENTENCE_MS) return;
        const previousEnd = index > 0 ? sentences[index - 1].endMs : 0;
        const nextStart =
          index + 1 < sentences.length
            ? sentences[index + 1].startMs
            : input.durationMs;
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
      sentences.forEach((sentence, index) => {
        const gapMs =
          index > 0 ? sentence.startMs - sentences[index - 1].endMs : 0;
        if (gapMs > LONG_GAP_MS)
          review.push({
            number,
            index,
            reason: "long_gap",
            gapMs,
            startMs: sentence.startMs,
            endMs: sentence.endMs,
            en: sentence.en,
          });
      });
      sentences.forEach((sentence, index) => {
        if (sentence.status === "aligned") return;
        review.push({
          number,
          index,
          reason:
            sentence.status === "review"
              ? "sentence_review"
              : "sentence_unaligned",
          startMs: sentence.startMs,
          endMs: sentence.endMs,
          matchedTokens: sentence.matchedTokens,
          totalTokens: sentence.totalTokens,
          en: sentence.en,
        });
      });
      const ko = sentences.map((sentence, index) => {
        const value = input.translations[`${keyNumber}:${index}`]?.trim();
        if (!value)
          review.push({
            number,
            index,
            reason: "missing_translation",
            en: sentence.en,
          });
        return value ?? "";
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
      const stemKo = (
        end < 0
          ? question.promptKo
          : question.promptKo.slice(0, end + PROMPT_END.length)
      ).trim();
      if (stemKo !== question.promptKo.trim())
        fixes.push({ number, fix: "trimmed_prompt" });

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
          startMs: Math.min(...sentences.map((s) => s.startMs)),
          endMs: Math.max(...sentences.map((s) => s.endMs)),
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
    });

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
    fixes,
  };
}
