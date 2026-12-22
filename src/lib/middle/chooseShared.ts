/**
 * 기출 «고르는 형식» 보강(2026-12-22) 공용 틀 — `m1Choose` · `m2Choose` · `m3Choose` 만 쓴다.
 *
 * 학교 시험에는 자주 나오는데 자체 문항에 없던 형식 둘을 짓는다.
 *   `oneOf` — 보기 다섯 가운데 옳은(또는 옳지 않은) 것 하나
 *   `box`   — `<보기>` ㄱ·ㄴ·ㄷ … 에서 옳은 것만을 있는 대로 고르기
 * 참거짓은 글을 지을 때 같은 수로 정한다(`Maker` 가 달라는 참값으로 짓고, 못 지으면 `null`).
 * RPM · 기출의 글과 수를 옮긴 것이 아니다. 유형 번호의 `M1-002` 는 보강 목록의 유형 번호다.
 */
import type { Rng } from "../elementary/types";
import { CHOICE_MARKS } from "../problem/choiceCountRule";
import { attempt, pickDistinct, shuffle } from "./m1Shared";
import type { MidProblem, TypeEntry } from "./types";

export const CHOOSE_BOOK = "choose-20261222";

export type Body = Pick<
  MidProblem,
  "content" | "answer" | "solution" | "facts"
> &
  Partial<Pick<MidProblem, "distractors" | "figureSpec">>;

/** 보기 하나 — 글 · 참거짓 · 해설 한 줄. */
export type Statement = { t: string; ok: boolean; why: string };
/** 달라는 참거짓으로 보기 하나를 짓는다. 지을 수 없으면 `null`. */
export type Maker = (rng: Rng, ok: boolean) => Statement | null;

export const M = (v: string | number): string => `$${v}$`;

export function chooseDef(
  grade: string,
  unitSection: string,
  id: string,
  title: string,
  difficulty: MidProblem["difficulty"],
  make: (rng: Rng) => Body,
): TypeEntry {
  const meta = {
    grade,
    unitSection,
    rpmBook: CHOOSE_BOOK,
    rpmMinor: unitSection,
    rpmType: id,
    rpmTitle: title,
  };
  return {
    key: `${CHOOSE_BOOK}|${unitSection}|${id}`,
    ...meta,
    handler: (rng) => ({ ...meta, difficulty, figureSpec: null, ...make(rng) }),
  };
}

/** 한 주제(같은 사실)의 참 · 거짓 글 — 한 문항에는 주제마다 하나만 든다. */
export function topic(
  trues: readonly (readonly [string, string])[],
  falses: readonly (readonly [string, string])[],
): Maker {
  return (rng, ok) => {
    const list = ok ? trues : falses;
    if (list.length === 0) return null;
    const [t, why] = list[Math.floor(rng() * list.length)]!;
    return { t, ok, why };
  };
}

function build(
  rng: Rng,
  makers: readonly Maker[],
  flags: readonly boolean[],
): Statement[] {
  return attempt(400, () => {
    const out: Statement[] = [];
    let i = 0;
    for (const maker of shuffle(rng, makers)) {
      const s = maker(rng, flags[i]!);
      if (!s) continue;
      if (s.ok !== flags[i]) throw new Error(`참거짓이 어긋났다: ${s.t}`);
      out.push(s);
      i += 1;
      if (i === flags.length) break;
    }
    if (i < flags.length || new Set(out.map((s) => s.t)).size < out.length) {
      return null;
    }
    return shuffle(rng, out);
  });
}

/** 보기 다섯 가운데 참거짓이 `want` 인 것 하나를 고른다. */
export function oneOf(
  rng: Rng,
  stem: string,
  makers: readonly Maker[],
  want: boolean,
  facts: Record<string, number> = {},
): Body {
  const five = build(rng, makers, [want, !want, !want, !want, !want]);
  const at = five.findIndex((s) => s.ok === want);
  return {
    content: [stem, ...five.map((s, i) => `${CHOICE_MARKS[i]} ${s.t}`)].join(
      "\n",
    ),
    answer: CHOICE_MARKS[at]!,
    solution: five.map((s, i) => `${CHOICE_MARKS[i]} ${s.why}`).join("\n"),
    facts: { at: at + 1, want: Number(want), ...facts },
  };
}

const JAMO = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ"] as const;

/**
 * 조합 보기 다섯 — 정답과 크기가 비슷한 다른 조합 넷. 짧은 것부터 가나다순.
 * 정답이 앉을 자리를 먼저 고르고 그 앞뒤를 채운다(그냥 뽑으면 정답이 ③ · ④ 에 몰린다).
 */
function combos(rng: Rng, n: number, truth: number): number[] {
  const size = (m: number) => JAMO.filter((_, i) => (m >> i) & 1).length;
  const letters = (m: number) => JAMO.filter((_, i) => (m >> i) & 1).join("");
  const order = (a: number, b: number) =>
    size(a) - size(b) || (letters(a) < letters(b) ? -1 : 1);
  const near = Array.from({ length: (1 << n) - 1 }, (_, i) => i + 1).filter(
    (m) => m !== truth && Math.abs(size(m) - size(truth)) <= 1,
  );
  const before = near.filter((m) => order(m, truth) < 0);
  const after = near.filter((m) => order(m, truth) > 0);
  const slots = [0, 1, 2, 3, 4].filter(
    (k) => k <= before.length && 4 - k <= after.length,
  );
  const k = slots[Math.floor(rng() * slots.length)]!;
  // 어느 기호도 다섯 선지에 모두 들거나 모두 빠지지 않는다 — 그러면 판단할 것이 없어진다.
  return attempt(400, () => {
    const five = [
      ...pickDistinct(rng, before, k),
      truth,
      ...pickDistinct(rng, after, 4 - k),
    ].sort(order);
    const uses = JAMO.slice(0, n).map(
      (_, i) => five.filter((m) => (m >> i) & 1).length,
    );
    return uses.every((u) => u > 0 && u < 5) ? five : null;
  });
}

/** `<보기>` 에서 옳은 것만을 있는 대로 고른다 — 보기 `n` 개 가운데 참이 둘 또는 셋. */
export function box(
  rng: Rng,
  stem: string,
  makers: readonly Maker[],
  n: 4 | 5,
  facts: Record<string, number> = {},
): Body {
  const trues = rng() < 0.5 ? 2 : 3;
  const list = build(
    rng,
    makers,
    Array.from({ length: n }, (_, i) => i < trues),
  );
  const truth = list.reduce((m, s, i) => (s.ok ? m | (1 << i) : m), 0);
  const five = combos(rng, n, truth);
  const names = (m: number) => JAMO.filter((_, i) => (m >> i) & 1).join(", ");
  return {
    content: [
      stem,
      "<보기>",
      ...list.map((s, i) => `${JAMO[i]}. ${s.t}`),
      ...five.map((m, i) => `${CHOICE_MARKS[i]} ${names(m)}`),
    ].join("\n"),
    answer: CHOICE_MARKS[five.indexOf(truth)]!,
    solution: [
      ...list.map((s, i) => `${JAMO[i]}. ${s.why}`),
      `따라서 알맞은 것은 ${names(truth)}이다.`,
    ].join("\n"),
    facts: { truth, n, ...facts },
  };
}
