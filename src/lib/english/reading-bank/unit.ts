/**
 * 지문 문항 은행 — 저장하는 지문 한 단위와, 고른 문항만 드러낸 꼴. 순수 함수다(DB · 모델 없음).
 * 설계: docs/planning/english-reading-bank-metadata-20261224.md §2.5
 *
 * 지문이 뿌리다. 글 하나에 모든 문항의 표시를 심어 두고(`passage-engine/item.ts`), 고른 문항의 표시만 드러낸다 — 어느 문항을 골라도
 * 다른 문항의 답이 글에 남지 않는다. 과제를 얼리는 길(`reading/freeze.ts`)과 고르기 창의 미리보기가 같은 함수를 쓴다.
 *
 * 🔴 정답은 여기서만 정한다. 고른 문항이 달라지면 표시의 차례가 달라질 수 있어, 저장한 번호를 그대로 옮기지 않는다.
 */
import { z } from "zod";

import { englishItemThemeSchema } from "@/contracts/englishItem.contract";
import type { EnglishBankType } from "@/contracts/englishReadingBank.contract";
import type {
  EnglishReadingGrading,
  EnglishReadingKey,
} from "@/contracts/englishReading.contract";

import {
  answerOf,
  originalsOf,
  showUnit,
  tidy,
  unitDraftSchema,
  type ShownQuestion,
  type ShownText,
} from "../passage-engine/item";
import {
  isOpen,
  PASSAGE_GRADES,
  PASSAGE_LEVELS,
  PASSAGE_TYPES,
  typeSpec,
  type PassageType,
} from "../passage-engine/types";
import { notesToShow } from "./notes";

export const READING_BANK_ENGINES = ["passage", "item"] as const;

const slotSchema = z.strictObject({
  /** 만든 쪽의 이름 — «고1-5-07» · «고1-5-07-order» */
  id: z.string().min(1).max(80),
  grade: z.enum(PASSAGE_GRADES),
  /** `single` 한 문항 · `together` 늘 같이 낸다 · `pool` 골라서 낸다 */
  grouping: z.enum(["single", "together", "pool"]),
  textType: z.enum([
    "expository",
    "letter",
    "narrative",
    "notice",
    "chart",
    "dialogue",
  ]),
  /** 논설의 분야 — 그 밖의 글은 null */
  field: z.string().max(30).nullable(),
  theme: englishItemThemeSchema,
  /** 이 글로 익힐 낱말 · 숙어(글에 쓰인 것만) · 문법 */
  targetWords: z.array(z.string().max(60)).max(40),
  targetPhrases: z.array(z.string().max(80)).max(20),
  grammarTopic: z.string().max(80),
  questions: z
    .array(
      z.strictObject({
        q: z.number().int().min(1).max(8),
        type: z.enum(
          Object.keys(PASSAGE_TYPES) as [PassageType, ...PassageType[]],
        ),
        level: z.enum(PASSAGE_LEVELS),
        /** 만들 때 정한 정답 자리. 서술형은 0 */
        answer: z.number().int().min(0).max(5),
      }),
    )
    .min(1)
    .max(8),
});

export const readingBankUnitSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    /** 글까지 AI 가 쓴 것(`passage`) · 그 글로 코드가 만든 것(`item`) */
    engine: z.enum(READING_BANK_ENGINES),
    /** 고르기 창과 교사 화면의 이름 — 무엇에 관한 글인가. 학생에게는 보이지 않는다 */
    title: z.string().trim().min(1).max(160),
    slot: slotSchema,
    draft: unitDraftSchema,
    /** 도표 그림(SVG) — 실을 때 그려 둔다. 도표가 아니면 null */
    figure: z.string().min(1).max(200_000).nullable(),
  })
  .superRefine(({ slot, draft, figure }, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });
    if (slot.id !== draft.id)
      issue(["draft", "id"], "배정과 원고의 이름이 다릅니다.");
    const asked = slot.questions.map(({ q }) => q);
    const written = draft.questions.map(({ q }) => q);
    if (
      new Set(asked).size !== asked.length ||
      [...asked].sort().join() !== [...written].sort().join()
    ) {
      issue(["draft", "questions"], "배정과 원고의 문항이 다릅니다.");
      return;
    }
    if ((slot.grouping === "single") !== (asked.length === 1))
      issue(["slot", "grouping"], "묶는 법과 문항 수가 어긋납니다.");
    if ((draft.chart !== null) !== (figure !== null))
      issue(["figure"], "도표와 그림이 어긋납니다.");
    for (const { q, type } of slot.questions) {
      const open = draft.questions.find((one) => one.q === q)!.open;
      if (isOpen(type) !== (open !== null))
        issue(["draft", "questions"], `${q}번 — 답하는 꼴이 어긋납니다.`);
      else if (!open && answerOf(slot, draft, q) < 1)
        issue(["draft", "questions"], `${q}번 — 정답이 정해지지 않습니다.`);
    }
  });
export type ReadingBankUnit = z.infer<typeof readingBankUnitSchema>;

/** 고른 문항 하나 — 얼린 문항에 그대로 들어가는 칸 */
export interface BankQuestionView {
  q: number;
  type: EnglishBankType;
  prompt: string;
  options: string[];
  grading: EnglishReadingGrading;
  key: EnglishReadingKey;
  explanation: string;
  evidence: string;
}
export interface BankUnitView {
  /** 고른 문항의 표시가 든 글 — 밑줄은 `<u>` · 나눈 토막은 이름을 앞에 단다. 낱말 뜻은 글 밑에(`notes.ts`) */
  passage: string;
  figure: string | null;
  questions: BankQuestionView[];
}

/** 같은 글인가를 가르는 열쇠 — 표시를 모두 원문으로 되돌린 글 */
export const bankPassageKey = (unit: Pick<ReadingBankUnit, "draft">) =>
  originalsOf(unit.draft).join("\n").replace(/\s+/g, " ").trim();

/**
 * 낼 수 있게 고른 것인가 — 아니면 까닭. 늘 같이 내는 지문은 하나만 뽑으면 물음이 서지 않는다(나눈 토막의 차례를 앞 문항이 묻는다).
 */
export function bankPickProblem(
  unit: ReadingBankUnit,
  picked: readonly number[],
): string | null {
  const { grouping, questions } = unit.slot;
  if (!picked.length) return "고른 문항이 없습니다.";
  if (picked.some((q) => !questions.some((one) => one.q === q)))
    return "이 지문에 없는 문항입니다.";
  if (grouping === "together" && picked.length !== questions.length)
    return `이 지문의 문항 ${questions.length}개는 늘 같이 냅니다.`;
  return null;
}

const DIGIT = /^[①-⑤]$/;
/** 표시의 이름 — 밑줄 문항은 번호가 밑줄 앞에, 넣을 자리는 괄호 안에 */
export function bankPassageText(text: ShownText, insertion: boolean): string {
  const body = tidy(
    text.spans
      .map((span) =>
        span.kind === "text"
          ? span.text
          : span.kind === "under"
            ? `${span.label}<u>${span.text}</u>`
            : span.kind === "blank"
              ? `${span.label}__________`
              : insertion && DIGIT.test(span.label)
                ? ` ( ${span.label} ) `
                : ` ${span.label} `,
      )
      .join(""),
  );
  if (!text.label) return body;
  return text.label.startsWith("(")
    ? `${text.label} ${body}`
    : `[${text.label}]\n${body}`;
}

/** 발문 아래에 딸린 것 — 주어진 문장 · 요약문 · <보기> · <조건> */
function promptOf(question: ShownQuestion): string {
  const box = question.box.map((text) =>
    text.startsWith("<조건>")
      ? ["<조건>", ...question.conditions.map((one) => `- ${one}`)].join("\n")
      : text.replace(/^<보기> /, "<보기>\n"),
  );
  return [question.stem, ...box].join("\n\n");
}

/** 답이 여러 칸이면 칸 이름을 붙여 한 줄로 — 지면에 보이는 이름 그대로 */
const joined = (answers: readonly string[], labels: readonly string[]) =>
  answers
    .map(
      (answer, i) =>
        `${labels[i] ?? `(${String.fromCharCode(65 + i)})`} ${answer}`,
    )
    .join(" / ");

/** 열쇠에 담는 인정 답의 수(계약의 상한) */
const ACCEPTED_MAX = 12;
/** 칸마다의 정답과 다른 답을 엮은 것 — 첫째가 정답이고, 다른 답이 적게 든 것부터 상한까지 */
function combined(
  answers: readonly string[],
  others: readonly (readonly string[])[],
): string[][] {
  let rows: { row: string[]; swapped: number }[] = [{ row: [], swapped: 0 }];
  answers.forEach((answer, i) => {
    rows = rows.flatMap(({ row, swapped }) =>
      [...new Set([answer, ...(others[i] ?? [])])].map((one) => ({
        row: [...row, one],
        swapped: swapped + Number(one !== answer),
      })),
    );
    // 칸이 많아도 부풀지 않게 — 적게 바꾼 것부터 남긴다
    rows = rows.sort((a, b) => a.swapped - b.swapped).slice(0, ACCEPTED_MAX);
  });
  return rows.map(({ row }) => row);
}

function keyOf(
  type: PassageType,
  shown: ShownQuestion,
  open: ReadingBankUnit["draft"]["questions"][number]["open"],
): { grading: EnglishReadingGrading; key: EnglishReadingKey } {
  if (!open)
    return {
      grading: "choice",
      key: { kind: "choice", choice: shown.answer },
    };
  if (open.answers.length > 1)
    return {
      grading: "exactOrJudge",
      key: {
        kind: "text",
        accepted: combined(open.answers, open.accepted).map((answers) =>
          joined(answers, shown.labels),
        ),
      },
    };
  return {
    // 낱말을 다 준 배열은 글자로 갈린다. 조건 영작은 다른 옳은 문장이 있을 수 있어 다르면 선생님이 가린다
    grading: type === "word_order" ? "exact" : "exactOrJudge",
    key: {
      kind: "text",
      accepted: [
        ...new Set([open.answers[0]!, ...(open.accepted[0] ?? [])]),
      ].slice(0, ACCEPTED_MAX),
    },
  };
}

/** 고른 문항만 드러낸 지문과 문항 — `picked` 는 `bankPickProblem` 을 지난 것 */
export function bankUnitView(
  unit: ReadingBankUnit,
  picked: readonly number[],
): BankUnitView {
  const { slot, draft } = unit;
  const shown = showUnit(slot, draft, picked);
  const insertion = shown.questions.some(({ type }) => type === "insertion");
  const notes = notesToShow(unit, shown)
    .map(({ word, ko }, i) => `${"*".repeat(i + 1)} ${word}: ${ko}`)
    .join("   ");
  return {
    passage: [
      ...shown.texts.map((text) => bankPassageText(text, insertion)),
      notes,
    ]
      .filter(Boolean)
      .join("\n\n"),
    figure: unit.figure,
    questions: shown.questions.map((question) => {
      const written = draft.questions.find(({ q }) => q === question.q)!;
      return {
        q: question.q,
        type: typeSpec(question.type).ko as EnglishBankType,
        prompt: promptOf(question),
        options: question.marks.length ? question.marks : question.choices,
        ...keyOf(question.type, question, written.open),
        explanation: written.explanation,
        evidence: written.evidence.join("\n"),
      };
    }),
  };
}
