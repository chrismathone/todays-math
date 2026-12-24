/**
 * 공통수학2 · 대수 · 미적분1 · 확률과 통계 · 기하 보강 유형의 **새 판** — 공통 틀.
 *
 * 2026-12-24 검수에서 막힌 1,743행을 대신할 문항을 낸다. 규칙은 공통수학1의 새 판(`../common1.ts`)과 같다.
 *
 *  - 저장된 행과 처음 판의 생성기(`gap/` · `gap2/`)는 고치지 않는다. 이미 연 1,607행의 재현이 깨진다.
 *  - 오답은 이름 붙은 실수 하나마다 그 실수로 나오는 값이다. 정답의 수를 흔들지 않는다.
 *  - 풀이가 겹치는 발문은 한쪽을 버리고(`drop`), 같은 생성기의 다른 변형으로 채운다(`extra`).
 */
import type { Difficulty } from "@/contracts/difficulty";
import { generateHighGapProblem } from "../../gap";
import { HIGH_GAP_BOOK } from "../../gap/shared";
import { finishHighProblem } from "../../generate";
import type { HighProblem } from "../../types";
import {
  fourMistakes,
  type RevisedProblem,
  UnusableVariant,
  type Wrong,
} from "../common1";

export { fact, read, UnusableVariant, type Wrong } from "../common1";

export const FIVE_REVISION_BOOK = "high-gap-r2-20261224";
/** 처음 판을 적재한 씨앗 — 새 판도 이 씨앗만 쓴다. */
export const FIVE_SEED = 20261222;

export type Wrongs = readonly (readonly [value: Wrong, why: string])[];
export type FivePatch = {
  /** 수만 바꾼 것을 한 갈래로 묶는 이름 */
  branch: string;
  /**
   * 오답의 후보 — 앞에서부터 정답 · 서로와 겹치지 않는 넷을 쓴다.
   * `"first"` 는 처음 판이 직접 지은 오답 넷을 그대로 쓴다. `"built-in"` 은 발문이 보기까지 품은 유형이다.
   */
  mistakes: Wrongs | "first" | "built-in";
  content?: string;
  answer?: string;
  solution?: string;
  difficulty?: Difficulty;
  figureSpec?: Record<string, unknown> | null;
};
export type FiveRevision = {
  /** 처음 판의 차시 */
  section: string;
  /** 옮길 차시 — 없으면 그대로 */
  target?: string;
  /** 처음 판을 다른 씨앗으로 적재한 유형(AL-101) — 없으면 `FIVE_SEED` */
  seed?: number;
  patch: (first: HighProblem, variant: number) => FivePatch;
  /** 내지 않는 변형과 까닭. 옛 행은 잠긴 채 남는다. */
  drop?: Readonly<Record<number, string>>;
  /** 단답형만 내는 변형과 까닭 — 찍거나 잘못 풀어도 맞는 답이라 보기를 주면 안 되는 것 */
  shortOnly?: Readonly<Record<number, string>>;
  /** 버린 자리를 채우는 변형 번호(100 이상) */
  extra?: readonly number[];
};
export type FiveBook = Readonly<Record<string, FiveRevision>>;

/** 새 판 한 문항. 내지 않는 변형이면 `UnusableVariant` 를 던진다. */
export function reviseFive(
  book: FiveBook,
  id: string,
  variant: number,
): RevisedProblem {
  const entry = book[id];
  if (!entry) throw new Error(`새 판이 없는 유형입니다: ${id}`);
  const why = entry.drop?.[variant];
  if (why) throw new UnusableVariant(why);
  if (variant >= 100 && !entry.extra?.includes(variant))
    throw new Error(`${id}: 적어 두지 않은 변형입니다 v${variant}`);
  const firstKey = `${HIGH_GAP_BOOK}|${entry.section}|${id}`;
  const first = generateHighGapProblem(
    firstKey,
    entry.seed ?? FIVE_SEED,
    variant,
  );
  const { mistakes, branch, ...fixed } = entry.patch(first, variant);
  const base = { ...first, ...fixed };
  const four =
    typeof mistakes === "string"
      ? []
      : fourMistakes(base.answer, mistakes, `${id} v${variant}`);
  const distractors =
    mistakes === "built-in"
      ? undefined
      : mistakes === "first"
        ? first.distractors
        : four.map((m) => m.value);
  if (mistakes === "first" && !distractors)
    throw new Error(`${id} v${variant}: 처음 판이 지은 오답이 없다`);
  const target = entry.target ?? entry.section;
  const p = finishHighProblem(
    {
      ...base,
      unitSection: target,
      rpmMinor: target,
      rpmBook: FIVE_REVISION_BOOK,
      distractors,
    },
    `고등 다섯 과목 새 판 ${id} v${variant}`,
  );
  return {
    ...p,
    distractors: p.distractors ?? [],
    mistakes: four,
    firstKey,
    branch,
  };
}
