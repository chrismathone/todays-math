/**
 * 은행 지문 → 시험지의 칸. 순수 함수다(DB · 모델 · 화면 없음).
 *
 * 지면은 새로 짓지 않는다 — 영어 «문제 추출» ④ 의 지면(`EnglishExtractQuestion` · `EnglishExtractAnswer`)이 읽는 칸
 * (`englishExtract.contract.ts`)으로 옮길 뿐이다(원장님 2026-12-26 «영어에서 기출을 문제추출할때 이미 있잖아»).
 *
 * - 한 지문에서 한 문항만 내면 지문이 그 문항 안에 들고 발문은 «다음 글의 …», 표시는 ① ~ ⑤ 다.
 * - 여럿이면 «[1~3] 다음 글을 읽고 …» 머리에 지문 · 각주 · 해석 · 어휘가 한 번 놓인다(범위는 지면이 새 번호로 고친다).
 * - 🔴 고른 문항의 표시만 드러낸다(`showUnit`). 같은 지문을 두 자리에 따로 그리면 한쪽 글이 다른 쪽 답을 보인다 — 한 시험지에서
 *   같은 지문의 문항을 한자리에 모으는 일은 부르는 쪽(`englishBankSheet.ts`)이 한다.
 */
import type {
  EnglishExtractGroupFields,
  EnglishExtractHeadSolution,
  EnglishExtractQuestionFields,
  EnglishExtractSolution,
  EnglishExtractVocabulary,
} from "@/contracts/englishExtract.contract";

import { ENGLISH_CHOICE_MARKS } from "../options";
import {
  markName,
  originalsOf,
  showUnit,
  type ShownQuestion,
  type ShownSlot,
} from "../passage-engine/item";
import { typeSpec, type PassageType } from "../passage-engine/types";
import { englishTokens } from "../text/words";
import { bankPassageText, type ReadingBankUnit } from "./unit";

export interface BankPaperQuestion {
  q: number;
  type: PassageType;
  fields: EnglishExtractQuestionFields;
  solution: EnglishExtractSolution;
}
export interface BankPaper {
  /** 여러 문항이 같이 보는 지문 — 한 문항이면 null(지문이 그 문항에 든다) */
  head: {
    fields: EnglishExtractGroupFields;
    solution: EnglishExtractHeadSolution;
  } | null;
  /** 도표 그림(SVG 글 또는 그림 주소) */
  figure: string | null;
  questions: BankPaperQuestion[];
}

/** 해설지의 어휘 수 — «문제 추출»의 해설과 같은 상한(`extract/solutionPrompt.ts`) */
const WORDS_ALONE = 15;
const WORDS_HEAD = 20;
/** 답 줄 하나에 손글씨로 들어가는 글자 수(두 단 지면) */
const LINE_LETTERS = 40;
const SHORT_ANSWER = 14;
const BLANK = "_____";

const bare = (text: string) => englishTokens(text).join(" ");

/** 배운 낱말을 먼저 고르고, 적을 때는 글에 나온 차례로 */
function vocabularyOf(
  { draft, slot }: ReadingBankUnit,
  limit: number,
): EnglishExtractVocabulary[] {
  const noted = new Set(draft.notes.map(({ word }) => bare(word)));
  const target = new Set(
    [...slot.targetWords, ...slot.targetPhrases].map((word) => bare(word)),
  );
  const words = draft.glossary.filter(({ word }) => !noted.has(bare(word)));
  const chosen = new Set(
    [
      ...words.filter(({ word }) => target.has(bare(word))),
      ...words.filter(({ word }) => !target.has(bare(word))),
    ].slice(0, limit),
  );
  return words
    .filter((one) => chosen.has(one))
    .map(({ word, ko }) => ({
      term: word.slice(0, 120),
      meaning: ko.slice(0, 200),
    }));
}

/** 줄이 꼴인 글(대화 · 안내문 · 편지)은 줄을 살리고, 두 글이면 [A] [B] 를 단다 */
function translationOf({ draft, slot }: ReadingBankUnit): string {
  const lined = ["dialogue", "notice", "letter"].includes(slot.textType);
  const originals = originalsOf(draft);
  const parts = originals.map(() => "");
  let text = 0;
  let at = 0;
  for (const { en, ko } of draft.translation) {
    let found = originals[text]!.indexOf(en, at);
    if (found < 0 && text + 1 < originals.length) {
      const next = originals[text + 1]!.indexOf(en);
      if (next >= 0) {
        text += 1;
        at = 0;
        found = next;
      }
    }
    const broken =
      lined && found >= 0 && originals[text]!.slice(at, found).includes("\n");
    parts[text] += `${parts[text] ? (broken ? "\n" : " ") : ""}${ko}`;
    if (found >= 0) at = found + en.length;
  }
  return parts.length > 1
    ? parts
        .map((part, i) => `[${draft.texts[i]!.label ?? "AB"[i]}] ${part}`)
        .join("\n")
    : parts[0]!;
}

/** 답을 쓰는 줄 — 짧은 낱말 셋까지는 한 줄에, 긴 답은 두세 줄로 */
function answerLinesOf(
  labels: readonly string[],
  answers: readonly string[],
): string[] {
  if (labels.length > 1) {
    const cells = labels.map((label) => `${label} ${BLANK}`);
    return labels.length <= 3 &&
      answers.every(({ length }) => length <= SHORT_ANSWER)
      ? [cells.join(" ")]
      : cells;
  }
  const rows = Math.ceil((answers[0]?.length ?? 0) / LINE_LETTERS);
  return Array.from({ length: Math.min(3, Math.max(1, rows)) }, () => BLANK);
}

type Written = ReadingBankUnit["draft"]["questions"][number];

/** 모범 답과 글자가 다른데도 맞는 답 — 채점하는 사람이 볼 것 셋까지 */
function acceptedNote(
  open: NonNullable<Written["open"]>,
  labels: readonly string[],
): string {
  const others = open.answers.flatMap((answer, i) => {
    const seen = new Set([bare(answer)]);
    return (open.accepted[i] ?? [])
      .filter((one) => !seen.has(bare(one)) && seen.add(bare(one)))
      .map((one) => (labels.length > 1 ? `${labels[i]} ${one}` : one));
  });
  return others.length
    ? ` 다음도 맞는 답으로 본다: ${others.slice(0, 3).join(" / ")}${others.length > 3 ? " 등" : ""}`
    : "";
}

/** 오답 풀이 — 지면에 놓인 보기 차례로 */
function distractorsOf(
  slot: ShownSlot,
  unit: ReadingBankUnit,
  shown: ShownQuestion,
  written: Written,
): EnglishExtractSolution["distractors"] {
  return written.distractors
    .map(({ n, why }, i) => ({
      at:
        n !== null
          ? shown.marks.indexOf(markName(slot, unit.draft, shown.q, n))
          : i < shown.answer - 1
            ? i
            : i + 1,
      why,
    }))
    .sort((a, b) => a.at - b.at)
    .map(({ at, why }) => ({
      mark: ENGLISH_CHOICE_MARKS[at] ?? "",
      reason: why.slice(0, 500),
    }));
}

/** 지문이 이 문항 안에 놓일 때의 발문 — «윗글»이 가리킬 글이 위에 없다 */
const standAlone = (stem: string) =>
  stem.replace(/^윗글/, "다음 글").replace(/^두 글의/, "다음 두 글의");

/** 고른 문항의 시험지 칸 — 늘 같이 내는 지문은 전부 */
export function bankPaper(
  unit: ReadingBankUnit,
  picked: readonly number[],
): BankPaper {
  const { draft } = unit;
  const questions =
    unit.slot.grouping === "together"
      ? unit.slot.questions
      : unit.slot.questions.filter(({ q }) => picked.includes(q));
  const alone = questions.length === 1;
  const slot: ShownSlot = {
    ...unit.slot,
    grouping: alone ? "single" : unit.slot.grouping,
    questions,
  };
  const shown = showUnit(slot, draft);
  const gaps = shown.questions.some(({ type }) => type === "insertion");
  // 순서 문항 하나면 첫 토막이 «주어진 글» 상자다
  const lead = shown.texts[0]?.label === "주어진 글" ? shown.texts[0] : null;
  const passage = shown.texts
    .filter((text) => text !== lead)
    .map((text) => bankPassageText(text, gaps))
    .join("\n\n");
  const notes = draft.notes.map(
    ({ word, ko }, i) => `${"*".repeat(i + 1)}${word} ${ko}`,
  );
  return {
    head: alone
      ? null
      : {
          fields: {
            instruction: `[1~${questions.length}] 다음 ${draft.texts.length > 1 ? "두 " : ""}글을 읽고, 물음에 답하시오.`,
            passage,
            notes,
            warnings: [],
          },
          solution: {
            translation: translationOf(unit),
            vocabulary: vocabularyOf(unit, WORDS_HEAD),
            warnings: [],
          },
        },
    figure: unit.figure,
    questions: shown.questions.map((question): BankPaperQuestion => {
      const written = draft.questions.find(({ q }) => q === question.q)!;
      const { open } = written;
      const pair = typeSpec(question.type).shape === "pair";
      const words = question.box.find((text) => text.startsWith("<보기> "));
      const given =
        question.type === "insertion" || written.summary
          ? question.box[0]!
          : "";
      const letters = question.marks[0] === "(a)";
      return {
        q: question.q,
        type: question.type,
        fields: {
          prompt: alone ? standAlone(question.stem) : question.stem,
          points: null,
          given:
            given ||
            (alone && lead
              ? bankPassageText({ ...lead, label: null }, false)
              : ""),
          passage: alone ? passage : "",
          notes: alone ? notes : [],
          options: pair
            ? question.choices.map((one) => one.replace(/\s*…+\s*/, " … "))
            : letters
              ? [...question.marks]
              : question.choices,
          optionHeader: pair ? ["(A)", "(B)"] : null,
          figure: null,
          ...(open
            ? {
                boxes: [
                  ...(words
                    ? [{ label: "보기", text: words.slice("<보기> ".length) }]
                    : []),
                  {
                    label: "조건",
                    text: question.conditions
                      .map((one, i) =>
                        question.conditions.length > 1
                          ? `${i + 1}. ${one}`
                          : one,
                      )
                      .join("\n"),
                  },
                ],
                answerLines: answerLinesOf(question.labels, open.answers),
              }
            : {}),
          warnings: [],
        },
        solution: {
          answer: open
            ? question.labels.length > 1
              ? open.answers
                  .map((one, i) => `${question.labels[i]} ${one}`)
                  .join(", ")
              : open.answers[0]!
            : ENGLISH_CHOICE_MARKS[question.answer - 1]!,
          kind: typeSpec(question.type).ko,
          translation: alone ? translationOf(unit) : "",
          explanation:
            written.explanation +
            (open ? acceptedNote(open, question.labels) : ""),
          evidence: written.evidence.slice(0, 3),
          distractors: distractorsOf(slot, unit, question, written),
          vocabulary: alone ? vocabularyOf(unit, WORDS_ALONE) : [],
          warnings: [],
        },
      };
    }),
  };
}
