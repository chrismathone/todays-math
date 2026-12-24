/**
 * 검토에서 «글자까지 그대로» 두기로 한 문항의 조건(HC20103 재검토 2026-12-24 — 첫째는 0798a635a 의 29문항, 둘째는
 * e95610609 의 97문항에서 고치지 않을 것, 셋째는 51a7e49b9 에서 묶음 R 의 두 유형을 뺀 전부, 넷째는 7d449f9dc 의
 * 117문항 전부).
 *
 * 공통수학2 의 유형은 `args` 없이 `more` 로만 고르므로(course.ts), 고정은 고르는 차례로 한다.
 * - 제 유형의 `each` 맨 앞에 고정한 조건을 둔다 — 같은 갈래 안에서 먼저 뽑힌다.
 * - 다른 유형은 고정한 조건의 «같은 수» 열쇠를 쓰지 않는다 — 앞 유형이 열쇠를 먼저 가져가 뒤 유형의 고정 문항이
 *   빠지는 일을 막는다(3-2 · 3-4 · 3-22 · 3-3 은 비와 방향의 열쇠를 나눠 쓴다).
 * 고정한 문항이 거름에 걸리면 빠진다 — 거름을 고칠 때는 `pins.test` 꼴로 다시 대어 본다(다시 그린 초안과 글을 견준다).
 */
import { echoes, lookAt, realWrong } from "../../more";
import { fitJosa, type HighSpec } from "../../spec";

/*
 * 번호는 둘째 재검토(e95610609 의 97문항)의 번호다 — 1 ~ 9 divide-in-plane · 10 ~ 19 divide-on-line ·
 * 20 ~ 29 endpoint · 30 ~ 37 fourth-vertex · 38 ~ 47 letters · 48 ~ 55 all-fourth-vertices · 56 ~ 65 axis-crossing ·
 * 66 ~ 75 ratio-of-point · 76 ~ 81 fourth-vertex-cases · 82 ~ 89 rhombus-rectangle · 90 ~ 97 parallelogram-constant.
 * 그림만 바뀐 문항(33 · 34 · 36 · 51 · 52 · 54 · 55 · 76 · 77 · 80)과 채점만 바뀐 문항(76 ~ 81)도 글을 지키려고 고정한다.
 */
export const PINS: Readonly<Record<string, readonly (readonly number[])[]>> = {
  // 1 ~ 9 전부. 보기가 점이라 정답의 자리가 «유형 안의 차례»로 정해진다(family.ts `answerAt`) — e95610609 이 고른 차례
  // 그대로 적는다(갈래가 «m>n · m<n» 으로 번갈아 뽑히므로 이 차례가 곧 문항의 차례다).
  "divide-in-plane": [
    [3, -5, 7, 7, 3, 1],
    [-3, -4, 5, 4, 1, 3],
    [-2, -2, 7, -8, 2, 1],
    [8, 7, -2, 2, 2, 3],
    [5, 6, -4, -6, 2, 1],
    [7, -2, -3, -7, 1, 4],
    [6, -5, -4, 5, 4, 1],
    [-8, 3, 4, -3, 1, 5],
    [8, -5, -4, 7, 5, 1],
  ],
  // 10 ~ 19 전부
  "divide-on-line": [
    [-7, 1, 1, 3],
    [2, -7, 2, 1],
    [-8, 6, 3, 4],
    [-7, 3, 3, 2],
    [8, -7, 1, 4],
    [8, -4, 5, 1],
    [-9, 5, 1, 6],
    [6, -8, 5, 2],
    [7, -9, 1, 7],
    [9, -7, 5, 3],
  ],
  // 20 ~ 29 전부
  "endpoint-from-division": [
    [-4, 4, 2, 1, 4, -4],
    [4, -4, 1, 1, 3, -3],
    [3, 5, 1, 2, 2, 2],
    [2, -5, 2, 1, 4, 3],
    [4, 3, 1, 1, 2, 2],
    [-6, 6, 1, 3, -4, 3],
    [3, -4, 3, 2, -3, 2],
    [3, -4, 1, 1, -2, -2],
    [6, -2, 1, 2, 4, -3],
    [-4, 2, 3, 1, -7, -4],
  ],
  // 30 ~ 37 에서 35 를 뺀 일곱(35 는 축의 수가 남의 점선에 더 가까워 바꾼다 · 33 · 34 · 36 은 그림만 바뀐다)
  "fourth-vertex": [
    [-3, -2, -3, -4, -6, -6, 1],
    [2, 2, 2, 5, 3, 5, 2],
    [-2, -4, -3, -6, -6, -4, 1],
    [2, 2, 4, 4, 6, 5, 0],
    [-3, -2, -5, -3, -4, -5, 2],
    [2, 3, 3, 4, 6, 3, 1],
    [3, 2, 5, 2, 4, 4, 0],
    // 셋째 재검토(51a7e49b9) 통과 — 35 를 갈아 넣은 것
    [-4, -2, -4, -5, -3, -6, 2],
  ],
  // 38 ~ 47 전부
  "letters-from-division": [
    [4, 8, -6, -7, 3, 2, 1],
    [-5, -8, 9, 6, 5, 2, 0],
    [-7, 3, 8, -2, 1, 4, 1],
    [-9, -7, 9, -4, 1, 2, 0],
    [-8, 9, 6, 2, 3, 4, 1],
    [5, -9, -7, 9, 1, 5, 0],
    [-7, -5, 7, 9, 4, 3, 1],
    [-9, 8, 9, -7, 1, 2, 0],
    [7, 9, -2, -9, 5, 4, 1],
    [-9, -4, 9, 2, 1, 5, 0],
  ],
  // 48 ~ 55 에서 53 을 뺀 일곱(53 은 35 와 같은 까닭 · 51 · 52 · 54 · 55 는 그림만 바뀐다)
  "all-fourth-vertices": [
    [2, -3, 4, -2, 6, 2, 1],
    [-3, -2, -6, 2, -2, 5, 0],
    [2, 2, 4, 2, 2, 3, 1],
    [-4, -2, -5, -5, -4, -4, 0],
    [3, 2, 3, 5, 6, 6, 0],
    [3, 2, 2, 4, 2, 5, 1],
    [2, 2, 3, -2, -2, -2, 0],
    // 셋째 재검토 통과 — 53 을 갈아 넣은 것
    [2, 3, 2, 4, 6, 4, 1],
  ],
  // 56 ~ 65 에서 56 · 58 · 61 · 62 · 63 · 65 를 뺀 넷(구하는 좌표의 차가 비의 합)
  "axis-crossing": [
    [5, -2, -4, 4, 1],
    [2, 6, 8, -3, 1],
    [4, -5, -8, 4, 0],
    [-3, 3, 2, -7, 0],
    // 셋째 재검토 통과 — 갈아 넣은 넷
    [5, 3, -7, -6, 1],
    [-2, 7, 6, -5, 0],
    [-2, 4, -8, -8, 1],
    [4, 4, -2, -8, 0],
  ],
  // 66 ~ 75 에서 71 · 72 · 75 를 뺀 일곱(같은 까닭)
  "ratio-of-point": [
    [-5, 8, 5, -7, 4, 1, 1],
    [4, 5, -3, -9, 2, 5, 0],
    [7, 6, -8, 9, 1, 2, 1],
    [8, 8, -4, -7, 1, 2, 0],
    [3, 7, 9, -8, 1, 2, 1],
    [-8, -9, 8, 3, 1, 3, 0],
    [-5, 6, 4, -9, 1, 2, 1],
    // 셋째 재검토 통과 — 갈아 넣은 셋
    [2, 9, 6, -7, 1, 3, 0],
    [-7, 8, 8, 3, 2, 3, 1],
    [-5, 9, 3, -7, 3, 5, 0],
  ],
  // 76 ~ 81 전부(76 · 77 · 80 은 그림, 여섯 모두 채점이 바뀐다 — 글은 그대로)
  "fourth-vertex-cases": [
    [-2, -4, 2, -5, 4, -3],
    [3, 2, 4, 4, 2, 3],
    [2, -3, 2, -5, 4, -3],
    [-2, 2, -3, -3, 2, -2],
    [-3, -2, -5, 3, -2, -2],
    [3, 2, 3, 3, 5, -2],
  ],
  // 82 ~ 89 에서 86 · 88 을 뺀 여섯(86 · 88 은 변 AB 가 축에 나란해 k 가 A 의 y좌표 그대로)
  "rhombus-rectangle": [
    [2, -1, -2, -4, 5, 3, 1],
    [-2, -2, 4, -4, -3, -5, 0],
    [2, -5, -5, -1, 1, 3, 1],
    [-1, 1, -4, 4, -3, -1, 0],
    [-5, -1, 2, 5, 4, 1, 1],
    [-2, 2, 3, -2, -6, 7, 1],
    // 셋째 재검토 통과 — 86 · 88 을 갈아 넣은 둘
    [-4, 6, 4, -6, -1, 8, 0],
    [-4, 5, -5, 4, 4, -3, 0],
  ],
  // 셋째 재검토(51a7e49b9 의 56 ~ 62) — 56 · 59 · 61 · 62 는 D 가 A 와 x좌표가 같아 바꾸고 남은 셋(해설은 바뀐다)
  "bisector-foot": [
    [5, 3, 9, 4, 3, -5],
    [-3, -2, -3, 3, 3, 6],
    [3, 4, 6, 4, 3, -2],
    // 넷째 재검토(7d449f9dc 의 117문항) 통과 — 갈아 넣은 다섯
    [4, -2, -4, -4, 3, 2],
    [-4, -3, 4, 3, -9, -3],
    [-3, 4, -7, 6, -4, 2],
    [2, 2, 2, -4, -6, 8],
    [-2, 2, 6, 8, -4, 2],
  ],
  // 셋째 재검토(87 ~ 94) — 89 는 D 가 A 와 y좌표가 같아 바꾸고 남은 일곱(해설은 바뀐다)
  "bisector-area": [
    [2, -3, -6, -3, -4, 5, 1],
    [5, 3, 5, 7, -3, -3, 0],
    [-3, 4, -2, 2, -7, 6, 0],
    [-2, 2, -6, 4, -5, -4, 1],
    [2, 2, 5, 4, 6, -4, 0],
    [4, -2, 3, -4, -2, -5, 1],
    [3, 4, 5, 4, 7, 7, 0],
    // 넷째 재검토 통과 — 89 를 갈아 넣은 것
    [-3, -2, -3, -3, -7, -5, 1],
  ],
  // 넷째 재검토 통과 — 3-11 여섯 전부
  "bisector-meet": [
    [4, -2, 7, -2, 7, 2],
    [-2, 2, -8, 2, -5, -2],
    [-3, 4, -7, 8, -10, 5],
    [2, -3, -6, 5, -5, -2],
    [2, 2, 10, 6, 5, -4],
    [-4, -3, -10, 3, -3, 4],
  ],
  // 다섯째 재검토(05a7310b1) 통과 — 3-27 · 3-28 여섯씩
  "bisector-length": [
    [-3, -2, -3, -6, -9, 6],
    [-3, 4, -6, 10, -7, 6],
    [2, 2, 7, 2, 8, 10],
    [2, -3, 6, -6, 5, -3],
    [4, -2, 7, -5, 5, 5],
    [3, 4, 9, -4, 3, 10],
  ],
  "bisector-parallelogram": [
    [2, -3, 6, -2, 8, 6],
    [5, 3, 10, 3, 7, 7],
    [-3, 4, 5, 8, 2, 2],
    [4, -2, 5, 6, -2, 2],
    [-3, -2, 5, 4, 5, 2],
    [2, 2, 7, 2, 3, 5],
  ],
  // 셋째 재검토 통과 — 여덟 전부(A, B 를 흩은 판)
  "parallelogram-constant": [
    [-4, 3, 4, -4, 1, 2],
    [-3, -2, -2, -6, 2, -1],
    [2, -3, 5, -1, 4, -1],
    [1, 4, 4, 5, -1, 3],
    [3, 3, -1, 2, 1, 6],
    [-5, -1, -1, -3, 1, 3],
    [4, 1, -3, 3, -2, 3],
    [-2, 2, 2, -4, -1, -3],
  ],
  // 총괄 확인(ca9511148) — 여덟 전부. 그림을 빼면서 그림 때문에 걸렀던 후보가 돌아오므로 고른 조건을 고정한다.
  "quadrant-range": [
    [3, -7, 7, 3, 1],
    [-5, -5, 2, 5, 3],
    [8, 5, -2, -4, 4],
    [2, 8, -3, 2, 1],
    [3, 7, -7, -2, 1],
    [-5, -3, 3, 7, 2],
    [-2, -4, 3, -8, 4],
    [8, 4, -3, -5, 3],
  ],
};

/**
 * 고정한 조건을 `each` 의 몇째 뒤에 끼우는가(없으면 맨 앞). 보기가 점인 객관식은 정답의 자리가 «유형 안의 차례»로
 * 정해지므로(family.ts `answerAt`), 고정한 문항이 검토한 판과 같은 차례에 서도록 맞출 때 쓴다. 지금은 3-2 의 아홉을
 * 모두 그 차례대로 고정해 쓰지 않는다(첫 재검토 때는 하나만 고정해 열일곱째 뒤에 끼웠다).
 * 앞 유형이나 거름을 바꾸면 차례가 바뀔 수 있다 — 다시 그린 초안과 글을 견준다.
 */
export const PIN_AT: Readonly<Record<string, number>> = {};

type Any = HighSpec;
const sameOf = (s: Any, a: readonly number[]): readonly string[] =>
  (
    s.more?.same as ((...x: readonly number[]) => readonly string[]) | undefined
  )?.(...a) ?? [];

/** 고르기(more.ts)가 갈래에 넣기 전에 거르는 것을 지나는가: 풀이 함수가 던지지 않고, 정답이 발문에 그대로 있지 않고, 오답이 참이다 */
const lookOf = (
  s: Any,
  a: readonly number[],
): { branch: string; answer: string } | null => {
  const look = lookAt(s, a);
  if (!look || echoes(fitJosa(look.item.answer), look.stem)) return null;
  if (s.format === "객관식" && !realWrong(look.item)) return null;
  return { branch: look.item.branch, answer: look.answer };
};
const twinOf = (s: Any, a: readonly number[]): readonly string[] =>
  (
    s.more?.twin as ((...x: readonly number[]) => readonly string[]) | undefined
  )?.(...a) ?? [];

/**
 * 고정한 조건을 제 유형의 앞에 두고, 다른 유형에서는 그 열쇠를 뺀다.
 *
 * 객관식은 고르기(more.ts `pickMore`)가 갈래의 앞 여섯 가운데 «정답 번호가 덜 쓰인 것»을 고른다. 보기가 수인 유형(정답의
 * 번호가 조건마다 다르다)에서는 고정하지 않은 조건이 고정한 조건을 앞질러 갈래를 채우면 고정한 문항이 빠진다(둘째 재검토의
 * 48). 그래서 객관식에서는 고정하지 않은 조건을 «갈래마다 남은 자리»만큼만 남긴다 — 갈래의 상한(전체의 반)에서 그 갈래의
 * 고정한 수를 뺀 만큼, 모두 합쳐 `count` 에서 고정한 수를 뺀 만큼. 남기는 것은 거름(test · audit)을 지나고 풀이 함수가
 * 던지지 않는 것을 앞에서부터다. 단답형 · 서술형은 갈래의 맨 앞부터 고르므로 그대로 둔다.
 */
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
      let rest = [...more.each()].filter(
        (a) =>
          !mine.has(JSON.stringify(a)) &&
          sameOf(s, a as readonly number[]).every(
            (k) => (owner.get(k) ?? s.key) === s.key,
          ),
      );
      if (s.format === "객관식" && pins.length) {
        // 고르기의 상한(more.ts): 갈래는 전체의 반, 같은 정답은 전체의 3분의 1, 같은 «쌍둥이» 열쇠는 하나.
        const half = Math.floor(more.count / 2);
        const cap = Math.max(1, Math.floor(more.count / 3));
        const room = new Map<string, number>();
        const answers = new Map<string, number>();
        const twins = new Set<string>();
        const take = (
          a: readonly number[],
          l: { branch: string; answer: string },
        ) => {
          room.set(l.branch, (room.get(l.branch) ?? half) - 1);
          answers.set(l.answer, (answers.get(l.answer) ?? 0) + 1);
          for (const t of twinOf(s, a)) twins.add(t);
        };
        for (const p of pins) {
          const l = lookOf(s, p);
          if (l) take(p, l);
        }
        let left = more.count - pins.length;
        const test = more.test as ((...x: unknown[]) => unknown) | undefined;
        const audit = more.audit as ((...x: unknown[]) => unknown) | undefined;
        rest = rest.filter((a) => {
          if (left <= 0) return false;
          const x = a as readonly number[];
          if (test?.(...x) || audit?.(...x)) return false;
          const l = lookOf(s, x);
          if (
            !l ||
            (room.get(l.branch) ?? half) <= 0 ||
            (answers.get(l.answer) ?? 0) >= cap ||
            twinOf(s, x).some((t) => twins.has(t))
          )
            return false;
          take(x, l);
          left--;
          return true;
        });
      }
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
