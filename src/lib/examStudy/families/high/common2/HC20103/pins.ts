/**
 * 검토에서 «글자까지 그대로» 두기로 한 문항의 조건(HC20103 재검토 2026-12-24, 0798a635a 의 29문항).
 *
 * 공통수학2 의 유형은 `args` 없이 `more` 로만 고르므로(course.ts), 고정은 고르는 차례로 한다.
 * - 제 유형의 `each` 맨 앞에 고정한 조건을 둔다 — 같은 갈래 안에서 먼저 뽑힌다.
 * - 다른 유형은 고정한 조건의 «같은 수» 열쇠를 쓰지 않는다 — 앞 유형이 열쇠를 먼저 가져가 뒤 유형의 고정 문항이
 *   빠지는 일을 막는다(3-2 · 3-4 · 3-22 · 3-3 은 비와 방향의 열쇠를 나눠 쓴다).
 * 고정한 문항이 거름에 걸리면 빠진다 — 거름을 고칠 때는 `pins.test` 꼴로 다시 대어 본다(다시 그린 초안과 글을 견준다).
 */
import type { HighSpec } from "../../spec";

export const PINS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  // 검토 번호 2
  "divide-in-plane": [[5, 6, -4, -6, 2, 1]],
  // 14
  "divide-on-line": [[-7, 1, 1, 3]],
  // 20 ~ 29 에서 26 을 뺀 아홉
  "endpoint-from-division": [
    [-4, 4, 2, 1, 4, -4],
    [4, -4, 1, 1, 3, -3],
    [3, 5, 1, 2, 2, 2],
    [4, 3, 1, 1, 2, 2],
    [-6, 6, 1, 3, -4, 3],
    [2, -5, 2, 1, 4, 3],
    [3, -4, 1, 1, -2, -2],
    [6, -2, 1, 2, 4, -3],
    [3, -4, 3, 2, -3, 2],
  ],
  // 40 ~ 49 에서 44 를 뺀 아홉
  "axis-crossing": [
    [5, -2, -4, 4, 1],
    [4, -5, -2, -8, 0],
    [2, 6, 8, -3, 1],
    [4, -5, -8, 4, 0],
    [6, -3, 3, 6, 1],
    [6, -5, -8, 2, 0],
    [-2, -6, 2, 2, 1],
    [2, 6, -3, -4, 1],
    [-3, 3, 2, -7, 0],
  ],
  // 50 ~ 59 에서 53 을 뺀 아홉
  "ratio-of-point": [
    [-5, 8, 5, -7, 4, 1, 1],
    [4, 5, -3, -9, 2, 5, 0],
    [7, 6, -8, 9, 1, 2, 1],
    [8, 8, -4, -7, 1, 2, 0],
    [3, 7, 9, -8, 1, 2, 1],
    [-9, -4, 7, 4, 3, 5, 0],
    [-9, -7, -5, 9, 1, 3, 1],
    [-5, 6, 4, -9, 1, 2, 1],
    [-8, -9, 8, 3, 1, 3, 0],
  ],
};

/**
 * 고정한 조건을 `each` 의 몇째 뒤에 끼우는가(없으면 맨 앞). 보기가 점인 객관식은 정답의 자리가 «유형 안의 차례»로
 * 정해지므로(family.ts `answerAt`), 검토한 판과 같은 차례(3-2 의 검토 번호 2 는 다섯째)에 서도록 끼우는 자리를 맞췄다.
 * 앞 유형이나 거름을 바꾸면 차례가 바뀔 수 있다 — `pins.test` 꼴로 초안의 글을 견준다.
 */
export const PIN_AT: Readonly<Record<string, number>> = {
  "divide-in-plane": 17,
};

type Any = HighSpec;
const sameOf = (s: Any, a: readonly number[]): readonly string[] =>
  (
    s.more?.same as ((...x: readonly number[]) => readonly string[]) | undefined
  )?.(...a) ?? [];

/** 고정한 조건을 제 유형의 앞에 두고, 다른 유형에서는 그 열쇠를 뺀다. */
export function pinned<T extends Any>(
  specs: readonly T[],
  at: Readonly<Record<string, number>> = PIN_AT,
): T[] {
  const owner = new Map<string, string>();
  for (const s of specs)
    for (const a of PINS[s.key] ?? [])
      for (const k of sameOf(s, a)) owner.set(k, s.key);
  return specs.map((s) => {
    const more = s.more;
    if (!more) return s;
    const pins = PINS[s.key] ?? [];
    const mine = new Set(pins.map((p) => JSON.stringify(p)));
    const each = () => {
      const rest = [...more.each()].filter(
        (a) =>
          !mine.has(JSON.stringify(a)) &&
          sameOf(s, a as readonly number[]).every(
            (k) => (owner.get(k) ?? s.key) === s.key,
          ),
      );
      const n = at[s.key] ?? 0;
      return [
        ...rest.slice(0, n),
        ...pins.map((p) => [...p]),
        ...rest.slice(n),
      ];
    };
    return { ...s, more: { ...more, each } } as T;
  });
}
