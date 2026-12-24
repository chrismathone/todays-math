/**
 * 다섯 과목 새 판의 한 변형을 두 형식의 행으로 편다. 검사(`check.ts`)와 명부(`build.ts`)가 같은 답을 내게 하는 한 곳이다.
 *
 * 형식마다 셋 가운데 하나다.
 *   이미 연 행   건너뛴다. 짝으로 새 객관식을 더할 때는 발문 · 답 · 해설 · 난도가 연 행과 같아야 한다.
 *   그대로       저장된 행이 새 판과 같다(객관식은 보기의 차례만 다르다). 저장된 행을 고치지 않고 연다.
 *   새 행        새 판의 행을 넣는다. 막힌 옛 행은 잠긴 채 남는다.
 */
import {
  asMultipleChoice,
  asShortAnswer,
} from "../../../../src/lib/engine/deriveFormats";
import { choiceSeed } from "../../../../src/lib/engine/expandEngine";
import { createRng } from "../../../../src/lib/elementary/rng";
import type { RevisedProblem } from "../../../../src/lib/high/gapRevision/common1";
import {
  FIVE_REVISION_BOOK,
  FIVE_SEED,
  type FiveBook,
  reviseFive,
} from "../../../../src/lib/high/gapRevision/five/shared";
import {
  highExternalId,
  highFamilyKey,
} from "../../../../src/lib/high/loadKey";

export type Kind = "객관식" | "단답형";
export type StoredForm = {
  open: boolean;
  difficulty: string;
  content: string;
  answer: string;
  solution: string;
};
export type Form = {
  kind: Kind;
  action: "그대로" | "새 행";
  externalId: string;
  /** 같은 변형 · 같은 형식의 막힌 옛 행 */
  oldExternalId: string | null;
  content: string;
  answer: string;
  solution: string;
};
export type VariantForms = {
  problem: RevisedProblem;
  typeKey: string;
  familyKey: string;
  /** 발문이 보기까지 품은 유형 */
  builtIn: boolean;
  forms: Form[];
  faults: string[];
};

export const stemOf = (s: string) => s.split("\n①")[0]!;
export const choicesOf = (s: string) =>
  s.split("\n").filter((l) => /^[①②③④⑤]/.test(l));
/** 같은 문항인가 — 발문이 같아도 보기 · 그림으로 갈리는 유형이 있다. */
export const faceOf = (p: {
  content: string;
  figureSpec?: unknown;
  builtIn: boolean;
}) =>
  (p.builtIn ? p.content : stemOf(p.content)) +
  (p.figureSpec ? JSON.stringify(p.figureSpec) : "");
const sameChoices = (a: string, b: string) => {
  const sorted = (s: string) =>
    choicesOf(s)
      .map((l) => l.slice(1).trim())
      .sort()
      .join("|");
  return sorted(a) === sorted(b);
};

/** 내지 않는 변형이면 `UnusableVariant` 를 던진다. */
export function formsOf(
  book: FiveBook,
  type: string,
  variant: number,
  stored: Partial<Record<Kind, StoredForm>>,
): VariantForms {
  const entry = book[type]!;
  const seed = entry.seed ?? FIVE_SEED;
  const p = reviseFive(book, type, variant);
  const typeKey = `${FIVE_REVISION_BOOK}|${p.unitSection}|${type}`;
  const familyKey = highFamilyKey(typeKey);
  const given = {
    content: p.content,
    answer: p.answer,
    solution: p.solution,
    familyKey,
    problemType: "활용",
    ...(p.distractors.length ? { distractors: p.distractors } : {}),
  };
  const builtIn = choicesOf(p.content).length === 5;
  const plain = asShortAnswer(given);
  const out: VariantForms = {
    problem: p,
    typeKey,
    familyKey,
    builtIn,
    forms: [],
    faults: [],
  };
  for (const kind of ["단답형", "객관식"] as const) {
    if (builtIn && kind === "단답형") continue;
    if (entry.shortOnly?.[variant] && kind === "객관식") continue;
    const old = stored[kind];
    if (old?.open) {
      if (kind === "단답형")
        for (const [label, a, b] of [
          ["발문", old.content, plain.content],
          ["답", old.answer, plain.answer],
          ["해설", old.solution, plain.solution],
          ["난도", old.difficulty, p.difficulty],
        ] as const)
          if (a !== b) out.faults.push(`이미 연 단답형과 ${label}이 다르다`);
      continue;
    }
    let f: { content: string; answer: string; solution: string };
    try {
      f =
        kind === "단답형"
          ? plain
          : builtIn
            ? given
            : asMultipleChoice(
                given,
                createRng(choiceSeed(familyKey, variant)),
              );
    } catch (e) {
      out.faults.push(`${kind}: ${(e as Error).message}`);
      continue;
    }
    const same =
      !!old &&
      !entry.target &&
      stemOf(old.content) === stemOf(f.content) &&
      sameChoices(old.content, f.content) &&
      old.solution === f.solution &&
      old.difficulty === p.difficulty &&
      (kind === "객관식" || old.answer === f.answer);
    const id = (key: string) =>
      highExternalId({ typeKey: key, seed, variant, questionType: kind });
    out.forms.push({
      kind,
      action: same ? "그대로" : "새 행",
      externalId: id(same ? p.firstKey : typeKey),
      oldExternalId: old ? id(p.firstKey) : null,
      content: same ? old.content : f.content,
      answer: same ? old.answer : f.answer,
      solution: f.solution,
    });
  }
  return out;
}
