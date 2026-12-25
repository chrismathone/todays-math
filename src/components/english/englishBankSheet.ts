/**
 * 은행 시험지의 화면 쪽 셈 — 담은 문항의 차례를 바로잡고, «문제 추출» ④ 의 지면 칸(`StudioProblem.englishExtract`)으로 옮긴다.
 *
 * 🔴 같은 지문의 문항은 늘 한자리에 모은다. 떨어뜨려 두 번 그리면 한쪽 글이 다른 쪽 문항의 답을 보인다
 * (`reading-bank/paper.ts` 는 고른 문항의 표시만 드러낸다).
 */
import type { StudioProblem } from "@/components/unified/types";
import {
  bankFormatOf,
  bankSheetKey,
  type EnglishBankSheetFormat,
  type EnglishBankSheetItem,
  type EnglishBankSheetItems,
  type EnglishBankSheetTier,
  type EnglishBankSheetUnit,
} from "@/contracts/englishBankSheet.contract";
import { ENGLISH_ITEM_DIFFICULTY_LABELS } from "@/contracts/englishItem.contract";
import type { EnglishBankType } from "@/contracts/englishReadingBank.contract";
import { typeSpec } from "@/lib/english/passage-engine/types";
import { bankPaper } from "@/lib/english/reading-bank/paper";
import { svgDataUrl } from "@/lib/svgDataUrl";

import { englishExtractSheetProblems } from "./englishExtractSheet";

/** 담은 문항 하나 — 어느 지문의 몇 번인가와, 고른 때의 지문 */
export interface EnglishBankSheetQuestion extends EnglishBankSheetItem {
  source: EnglishBankSheetUnit;
}

/** 응답의 문항에 지문을 잇는다 — 같은 지문은 한 객체를 같이 쓴다 */
export function bankSheetQuestions({
  items,
  units,
}: Pick<EnglishBankSheetItems, "items" | "units">): EnglishBankSheetQuestion[] {
  const sources = new Map(
    units.map((one) => [`${one.id}:${one.version}`, one]),
  );
  return items.flatMap((item) => {
    const source = sources.get(`${item.unitId}:${item.version}`);
    return source ? [{ ...item, source }] : [];
  });
}

const unitKey = ({ unitId, version }: EnglishBankSheetQuestion) =>
  `${unitId}:${version}`;
const sizeOf = ({ source }: EnglishBankSheetQuestion) =>
  source.unit.slot.questions.length;
const isTogether = ({ source }: EnglishBankSheetQuestion) =>
  source.unit.slot.grouping === "together";
const allOf = (one: EnglishBankSheetQuestion): EnglishBankSheetQuestion[] =>
  one.source.unit.slot.questions.map(({ q }) => ({
    unitId: one.unitId,
    version: one.version,
    q,
    scopeId: one.scopeId,
    source: one.source,
  }));

/** 한 문항만 옮긴 것이면 그 문항의 새 자리와 방향 — 담거나 빼거나 여럿이 섞인 것이면 null */
function movedOne(
  before: readonly EnglishBankSheetQuestion[],
  next: readonly EnglishBankSheetQuestion[],
): { at: number; up: boolean } | null {
  if (before.length !== next.length) return null;
  const was = before.map(bankSheetKey);
  const now = next.map(bankSheetKey);
  let from = 0;
  while (from < was.length && was[from] === now[from]) from++;
  let to = was.length - 1;
  while (to > from && was[to] === now[to]) to--;
  if (from >= to) return null;
  const between = (list: string[], a: number, b: number) =>
    list.slice(a, b).join();
  if (
    was[to] === now[from] &&
    between(was, from, to) === between(now, from + 1, to + 1)
  )
    return { at: from, up: true };
  if (
    was[from] === now[to] &&
    between(was, from + 1, to + 1) === between(now, from, to)
  )
    return { at: to, up: false };
  return null;
}

/**
 * 바뀐 목록을 바로잡는다. 같은 지문은 첫 자리에 모아 번호 차례로 세우고, 그중 하나를 옮기면 지문이 통째로 옮겨 간다. 늘 같이 내는
 * 지문은 하나를 담으면 전부 담고, 하나를 빼면 전부 뺀다. 고칠 것이 없으면 받은 목록을 그대로 돌려준다.
 */
export function settleBankSheet(
  before: readonly EnglishBankSheetQuestion[],
  next: EnglishBankSheetQuestion[],
): EnglishBankSheetQuestion[] {
  const had = new Map<string, number>();
  for (const one of before)
    had.set(unitKey(one), (had.get(unitKey(one)) ?? 0) + 1);
  const groups = new Map<string, EnglishBankSheetQuestion[]>();
  for (const one of next)
    groups.set(unitKey(one), [...(groups.get(unitKey(one)) ?? []), one]);
  let order = [...groups.keys()];
  const move = movedOne(before, next);
  if (move) {
    const moved = unitKey(next[move.at]!);
    // 옮긴 문항이 지나온 쪽의 이웃 — 그 지문의 앞(위로)이나 뒤(아래로)에 선다
    const passed = unitKey(next[move.up ? move.at + 1 : move.at - 1]!);
    order = [...had.keys()];
    if (moved !== passed) {
      order = order.filter((key) => key !== moved);
      order.splice(order.indexOf(passed) + (move.up ? 0 : 1), 0, moved);
    }
  }
  const settled = order.flatMap((key) => {
    const rows = groups.get(key)!;
    const [first] = rows;
    if (isTogether(first!) && rows.length < sizeOf(first!))
      // 전부 있던 지문에서 모자라면 뺀 것이다
      return had.get(key) === sizeOf(first!) ? [] : allOf(first!);
    if (rows.some(({ whole }) => whole)) return allOf(first!);
    return [...rows]
      .sort((a, b) => a.q - b.q)
      .map((one) =>
        // 검토 화면은 범위로 문항을 묶는다 — 한 지문이 두 묶음으로 갈리지 않게
        one.scopeId === first!.scopeId
          ? one
          : { ...one, scopeId: first!.scopeId },
      );
  });
  const same = (list: readonly EnglishBankSheetQuestion[]) =>
    settled.length === list.length &&
    settled.every((one, i) => one === list[i]);
  return same(next)
    ? next
    : same(before)
      ? (before as EnglishBankSheetQuestion[])
      : settled;
}

/** 이 문항의 지문에 딸린, 아직 담지 않은 문항 — 함께 담을 수 있는 지문만 */
export function bankSheetSiblings(
  items: readonly EnglishBankSheetQuestion[],
  item: EnglishBankSheetQuestion,
): EnglishBankSheetQuestion[] {
  if (item.source.unit.slot.grouping !== "pool") return [];
  const placed = new Set(items.map(bankSheetKey));
  return allOf(item).filter((one) => !placed.has(bankSheetKey(one)));
}

/** 저장본에 남기는 것 — 지문의 글은 싣지 않는다. 판은 고치지 않으므로 이름만으로 고른 때의 글이 다시 선다 */
export const bankSheetSaved = (
  items: readonly EnglishBankSheetQuestion[],
): EnglishBankSheetItem[] =>
  items.map(({ unitId, version, q, scopeId }) => ({
    unitId,
    version,
    q,
    scopeId,
  }));

const QUESTION_TYPE = {
  객관식: "multiple-choice",
  단답형: "short-answer",
  서술형: "descriptive",
} as const satisfies Record<
  EnglishBankSheetFormat,
  NonNullable<StudioProblem["questionType"]>
>;

export interface BankQuestionFacts {
  type: EnglishBankType;
  tier: EnglishBankSheetTier;
  format: EnglishBankSheetFormat;
  code: string;
}
export function bankQuestionFacts({
  source,
  q,
}: EnglishBankSheetQuestion): BankQuestionFacts {
  const one = source.unit.slot.questions.find((row) => row.q === q)!;
  const type = typeSpec(one.type).ko as EnglishBankType;
  return {
    type,
    tier: ENGLISH_ITEM_DIFFICULTY_LABELS[one.level],
    format: bankFormatOf(type),
    code: source.codes[q] ?? "",
  };
}

/** 지문과 고른 문항이 같으면 같은 객체를 돌려준다 — 지면은 객체가 바뀌면 쪽을 다시 잰다 */
const drawn = new WeakMap<
  EnglishBankSheetUnit,
  Map<string, Map<number, StudioProblem>>
>();
function problemsOf(
  source: EnglishBankSheetUnit,
  picked: readonly number[],
): Map<number, StudioProblem> {
  const cache =
    drawn.get(source) ?? new Map<string, Map<number, StudioProblem>>();
  drawn.set(source, cache);
  const key = picked.join();
  const kept = cache.get(key);
  if (kept) return kept;
  const { slot } = source.unit;
  const paper = bankPaper(source.unit, picked);
  const heads = paper.head
    ? [
        {
          key: `bank:${source.id}:${source.version}`,
          fields: paper.head.fields,
          solution: paper.head.solution,
        },
      ]
    : [];
  const made = new Map(
    paper.questions.map(({ q, fields, solution }) => {
      const { type, tier, format, code } = bankQuestionFacts({
        unitId: source.id,
        version: source.version,
        q,
        scopeId: "",
        source,
      });
      const problem: StudioProblem = {
        id: bankSheetKey({ unitId: source.id, version: source.version, q }),
        // 영어 글은 여기 넣지 않는다 — 수학 글 해석을 타지 않게(추출 문항과 같다)
        content: "",
        answer: solution.answer,
        solution: "",
        questionType: QUESTION_TYPE[format],
        grade: slot.grade,
        // 문항 머리에 찍히는 갈래(수학의 유형명 자리) — 지문의 한국어 제목은 답을 알려 주므로 싣지 않는다
        chapter: type,
        section: "",
        difficulty: tier,
        problemCode: code,
        figureUrls: [],
        figureSvg: null,
        figureDims: [],
        figureSourceMm: [],
        englishExtract: {
          mode: "text",
          label: "",
          question: fields,
          heads,
          solution,
          ...(paper.figure
            ? {
                figures: [
                  /^\s*<(\?xml|svg)/.test(paper.figure)
                    ? svgDataUrl(paper.figure)
                    : paper.figure,
                ],
              }
            : {}),
        },
      };
      return [q, problem] as const;
    }),
  );
  cache.set(key, made);
  return made;
}

/** 담은 문항 → 지면의 문항. 같은 지문의 문항이 몇 개 담겼는지에 따라 지문의 자리가 정해진다 */
export function bankSheetProblems(
  items: readonly EnglishBankSheetQuestion[],
): StudioProblem[] {
  const picked = new Map<string, number[]>();
  for (const one of items)
    picked.set(unitKey(one), [...(picked.get(unitKey(one)) ?? []), one.q]);
  return items.map((one) =>
    problemsOf(
      one.source,
      [...picked.get(unitKey(one))!].sort((a, b) => a - b),
    ).get(one.q)!,
  );
}

/** 담기 전의 후보를 담았을 때의 모습으로 — 장문은 그 지문의 문항 전부 */
export const bankPreviewProblems = (
  item: EnglishBankSheetQuestion,
): StudioProblem[] =>
  englishExtractSheetProblems(
    bankSheetProblems(item.whole || isTogether(item) ? allOf(item) : [item]),
  );
