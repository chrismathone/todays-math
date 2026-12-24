/**
 * 지문 은행에서 담은 문항의 셈 — 지문으로 묶기 · 담을 수 있는가 · 찾기 조건. 순수 함수다.
 * 과제를 내는 서버가 같은 것을 다시 본다(`reading/service.ts` · `reading/freeze.ts`). 여기서는 담기 전에 알려 줄 뿐이다.
 */
import {
  ENGLISH_ITEM_DIFFICULTY_LABELS,
  ENGLISH_ITEM_THEMES,
  ENGLISH_PICKED_ITEMS_MAX,
  type EnglishItemQuery,
  type EnglishItemRow,
} from "@/contracts/englishItem.contract";
import {
  ENGLISH_BANK_TYPES,
  ENGLISH_READING_UNITS_MAX,
} from "@/contracts/englishReadingBank.contract";
import { ENGLISH_GRADES } from "@/contracts/english.contract";

import { itemKey } from "../listening/practice-teacher/itemsModel";

const pairs = <K extends string>(labels: Record<K, string>) =>
  Object.entries(labels) as [K, string][];
export const BANK_FACETS = [
  ["grades", "학년", 3, ENGLISH_GRADES.map((g) => [g, g] as const)],
  ["difficulties", "난이도", 3, pairs(ENGLISH_ITEM_DIFFICULTY_LABELS)],
  ["types", "유형", 2, ENGLISH_BANK_TYPES.map((t) => [t, t] as const)],
  ["themes", "소재", 1, pairs(ENGLISH_ITEM_THEMES)],
] as const satisfies readonly (readonly [
  string,
  string,
  1 | 2 | 3,
  readonly (readonly [string, string])[],
])[];
export type BankFacetKey = (typeof BANK_FACETS)[number][0];

export interface BankFilters {
  q: string;
  unused: boolean;
  grades: string[];
  difficulties: string[];
  types: string[];
  themes: string[];
}
export const NO_BANK_FILTERS: BankFilters = {
  q: "",
  unused: false,
  grades: [],
  difficulties: [],
  types: [],
  themes: [],
};

/** 화면의 조건 → 찾기 계약. 빈 칸은 싣지 않는다 */
export function bankQuery(filters: BankFilters): EnglishItemQuery {
  const q = filters.q.trim();
  return {
    skill: "reading",
    // 지금은 은행의 지문만 문항으로 담는다 — 문제 보관함의 세트는 «세트 고르기»로 낸다
    origins: ["bank"],
    ...(q ? { q } : {}),
    ...(filters.unused ? { unused: true } : {}),
    ...Object.fromEntries(
      BANK_FACETS.flatMap(([key]) =>
        filters[key].length ? [[key, filters[key]]] : [],
      ),
    ),
  };
}

const bankOf = (row: EnglishItemRow) =>
  row.metadata.skill === "reading" ? row.metadata.bank : undefined;
const passageKeyOf = (row: EnglishItemRow) =>
  row.metadata.skill === "reading" ? row.metadata.passage.key : "";
/** 늘 같이 내는 지문의 문항인가 — 하나만 뽑으면 물음이 서지 않는다 */
export const givenTogether = (row: EnglishItemRow) =>
  bankOf(row)?.grouping === "together";

/** 유형 이름 — 겹치는 것은 한 번만 */
export const typesText = (types: readonly string[]) =>
  [...new Set(types)].join(" · ");

export interface PickedUnit {
  setId: string;
  title: string;
  grade: string;
  /** 지문의 번호 차례 — 과제에서도 이 차례로 푼다 */
  rows: EnglishItemRow[];
}
/** 담은 문항을 지문으로 묶는다 — 지문의 차례는 담은 차례 */
export function pickedUnits(picks: readonly EnglishItemRow[]): PickedUnit[] {
  const units = new Map<string, PickedUnit>();
  for (const row of picks) {
    const { setId } = row.ref;
    const unit = units.get(setId) ?? {
      setId,
      title: row.setTitle,
      grade: row.grade,
      rows: [],
    };
    unit.rows.push(row);
    units.set(setId, unit);
  }
  for (const { rows } of units.values())
    rows.sort((a, b) => a.number - b.number);
  return [...units.values()];
}

/** 한 지문의 문항을 더 담는다 — 담을 수 없으면 까닭과 함께 그대로 돌려준다 */
export function addBankPicks(
  picks: readonly EnglishItemRow[],
  rows: readonly EnglishItemRow[],
): { picks: EnglishItemRow[]; problem: string } {
  const have = new Set(picks.map(itemKey));
  const fresh = rows.filter((row) => !have.has(itemKey(row)));
  const [first] = fresh;
  const refuse = (problem: string) => ({ picks: [...picks], problem });
  if (!first) return refuse("");
  const twin = picks.find(
    (row) =>
      row.ref.setId !== first.ref.setId &&
      passageKeyOf(row) === passageKeyOf(first),
  );
  // 같은 글의 두 벌은 서로 답을 보여 준다(순서 문항의 답이 다른 문항의 글에 있다)
  if (twin)
    return refuse(
      `같은 글로 만든 문항이 이미 담겨 있습니다(${twin.type}). 한 과제에는 한 벌만 담습니다.`,
    );
  const next = [...picks, ...fresh];
  if (next.length > ENGLISH_PICKED_ITEMS_MAX)
    return refuse(
      `한 과제에 ${ENGLISH_PICKED_ITEMS_MAX}문항까지 담을 수 있습니다.`,
    );
  if (pickedUnits(next).length > ENGLISH_READING_UNITS_MAX)
    return refuse(
      `한 과제에 지문은 ${ENGLISH_READING_UNITS_MAX}편까지 담을 수 있습니다.`,
    );
  return { picks: next, problem: "" };
}
