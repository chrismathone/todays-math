import type { ArithmeticV2Definition } from "../../types";
import { listed, numberAnswer, q, times, type Q } from "./algebraShared";
import { thin } from "./calculusShared";
import {
  CAP,
  comp,
  CUP,
  roster,
  rowsOf,
  setAnswer,
  setIs,
  setName,
  uniq,
  view,
} from "./common2Shared";
import { range, once } from "./core";
import {
  choose,
  countWords,
  eventLines,
  factorial,
  fr,
  GE,
  is,
  it,
  ital,
  items,
  LE,
  NUM,
  Pr,
  sentence,
  tosses,
  unitOf,
  wordAnswer,
} from "./statisticsShared";
import { facts } from "./geometryShared";

const events = unitOf("시행과 사건");
const meaning = unitOf("확률의 뜻");
const addition = unitOf("확률의 덧셈정리와 여사건의 확률");
const conditional = unitOf("조건부확률");
const multiplication = unitOf("확률의 곱셈정리");
const independence = unitOf("사건의 독립과 종속");
const trials = unitOf("독립시행의 확률");

const cards = (n: number) =>
  `$1$부터 $${n}$까지의 자연수가 하나씩 적힌 $${n}$장의 카드 중에서 임의로 한 장을 뽑을 때,`;
const prime = (x: number) => x > 1 && range(2, x - 1).every((d) => x % d > 0);
/** 수의 조건 [종류, k]. 말과 판정이 한자리에 있다. */
const NUMBERS: readonly (readonly [
  (k: number) => string,
  (x: number, k: number) => boolean,
])[] = [
  [(k) => `${k}의 배수`, (x, k) => x % k === 0],
  [(k) => `${k}의 약수`, (x, k) => k % x === 0],
  [() => "소수", prime],
  [() => "홀수", (x) => x % 2 === 1],
  [() => "짝수", (x) => x % 2 === 0],
  [(k) => `${k} 이하의 수`, (x, k) => x <= k],
  [(k) => `${k}보다 큰 수`, (x, k) => x > k],
];
const wordsOf = ([kind, k]: readonly number[]) => NUMBERS[kind][0](k);
const holds = ([kind, k]: readonly number[], x: number) =>
  NUMBERS[kind][1](x, k);
const CONDITIONS: readonly number[][] = [
  ...range(3, 7).map((k) => [0, k]),
  ...[6, 8, 10, 12, 15, 16, 18, 20, 24].map((k) => [1, k]),
  [2, 0],
  [3, 0],
  [4, 0],
  ...range(3, 9).map((k) => [5, k]),
  ...range(4, 9).map((k) => [6, k]),
];
const among = (n: number, c: readonly number[]) =>
  range(1, n).filter((x) => holds(c, x));
/** 뜻이 있는 조건인가 — 하나도 없거나 모두이거나, 경계가 범위 밖이면 뺀다. */
const fits = (n: number, c: readonly number[]) => {
  const size = among(n, c).length;
  return size > 0 && size < n && (c[0] !== 1 || c[1] <= n);
};

// ───────────────────────── 시행과 사건 ─────────────────────────

const eventSet = events(
  "ps-event-as-set",
  "사건을 집합으로 나타내기",
  "표본공간에서 조건에 알맞은 원소를 모두 찾습니다.",
  () =>
    rowsOf([range(6, 20), range(0, CONDITIONS.length - 1)], ([n, i]) => {
      const c = CONDITIONS[i];
      return fits(n, c) && among(n, c).length <= 8 && thin(2, n, i);
    }),
  ([n, i]) =>
    view(
      `${cards(n)} 다음 수가 나오는 사건을 집합으로 나타내시오.`,
      (t) => sentence(wordsOf(CONDITIONS[i]), t),
      () => setAnswer(among(n, CONDITIONS[i])),
      (answer) => setIs(answer, range(1, n), (x) => holds(CONDITIONS[i], x)),
    ),
);
/** 1 ~ n 의 부분집합을 자리마다 0 · 1 로. */
const members = (bits: number) =>
  range(1, 12).filter((x) => (bits >> (x - 1)) & 1);
/** 겉보기에 고르게 흩어진 두 부분집합의 짝. */
const PAIRS = once(() =>
  range(0, 400)
    .map((i) => {
      const n = 6 + (i % 5);
      const a = range(1, n).filter(
        (x) => (x * 7 + i * 5 + ((i * x) % 11)) % 5 < 2,
      );
      const b = range(1, n).filter(
        (x) => (x * 5 + i * 3 + ((i * x) % 7)) % 7 < 3,
      );
      return [n, a, b] as const;
    })
    .filter(
      ([, a, b]) =>
        a.length > 1 &&
        b.length > 1 &&
        a.length < 6 &&
        b.length < 6 &&
        String(a) !== String(b),
    )
    .filter(
      (v, i, all) =>
        all.findIndex((x) => JSON.stringify(x) === JSON.stringify(v)) === i,
    ),
);
const OPERATIONS: readonly (readonly [
  (t: boolean) => string,
  (a: boolean, b: boolean) => boolean,
])[] = [
  [(t) => `${ital("A", t)}${CUP(t)}${ital("B", t)}`, (a, b) => a || b],
  [(t) => `${ital("A", t)}${CAP(t)}${ital("B", t)}`, (a, b) => a && b],
  [(t) => comp(ital("A", t), t), (a) => !a],
  [(t) => comp(ital("B", t), t), (_, b) => !b],
  [
    (t) => `${ital("A", t)}${CAP(t)}${comp(ital("B", t), t)}`,
    (a, b) => a && !b,
  ],
  [
    (t) => `${comp(ital("A", t), t)}${CAP(t)}${ital("B", t)}`,
    (a, b) => !a && b,
  ],
];
const eventOperations = events(
  "ps-event-operations",
  "합사건, 곱사건, 여사건 구하기",
  "합사건은 합집합, 곱사건은 교집합, 여사건은 여집합과 같은 방법으로 구합니다.",
  () =>
    rowsOf([range(0, 5), range(0, PAIRS().length - 1)], ([o, i]) => {
      const [n, a, b] = PAIRS()[i];
      const size = range(1, n).filter((x) =>
        OPERATIONS[o][1](a.includes(x), b.includes(x)),
      ).length;
      return size > 0 && size < n && thin(8, o, i);
    }),
  ([o, i]) => {
    const [n, a, b] = PAIRS()[i];
    return view(
      `표본공간 $${setName("S", roster(range(1, n), true), true)}$의 다음 두 사건 ${it("A")}, ${it("B")}에 대하여 사건 $${OPERATIONS[o][0](true)}$를 구하시오.`,
      (t) =>
        listed(
          [setName("A", roster(a, t), t), setName("B", roster(b, t), t)],
          t,
        ),
      () => {
        const [cup, cap] = [uniq([...a, ...b]), a.filter((x) => b.includes(x))];
        const less = (u: readonly number[], v: readonly number[]) =>
          u.filter((x) => !v.includes(x));
        return setAnswer(
          [
            cup,
            cap,
            less(range(1, n), a),
            less(range(1, n), b),
            less(a, cap),
            less(b, cap),
          ][o],
        );
      },
      (answer) =>
        setIs(answer, range(1, n), (x) =>
          OPERATIONS[o][1](a.includes(x), b.includes(x)),
        ),
    );
  },
);
const exclusiveCount = events(
  "ps-event-exclusive-count",
  "배반사건의 개수 구하기",
  "사건 A에 속하지 않는 원소로만 이루어진 부분집합의 개수를 구합니다.",
  () =>
    rowsOf([range(4, 9), range(1, 300)], ([n, bits]) => {
      const a = members(bits);
      return (
        bits < 2 ** n &&
        a.length > 0 &&
        a.length < n - 1 &&
        a.length < 5 &&
        thin(4, n, bits)
      );
    }),
  ([n, bits]) =>
    view(
      `표본공간 $${setName("S", roster(range(1, n), true), true)}$의 사건 중에서 다음 사건 ${it("A")}와 서로 배반인 사건의 개수를 구하시오.`,
      (t) => setName("A", roster(members(bits), t), t),
      () => numberAnswer(2 ** (n - members(bits).length)),
      (answer) =>
        is(answer, range(0, 2 ** n - 1).filter((v) => !(v & bits)).length),
    ),
);
const PAIR_NAMES = ["A와 B", "B와 C", "A와 C"];
const pairName = wordAnswer(...PAIR_NAMES);
const TRIPLES = once(() =>
  range(0, 900)
    .map((i) =>
      [3, 5, 7].map((k, j) =>
        range(1, 9).filter(
          (x) =>
            (x * k + i * (j + 2) + ((i * x) % (k + 4))) % 5 < 1 + ((i + j) % 2),
        ),
      ),
    )
    .filter(
      (s) =>
        s.every((v) => v.length > 1 && v.length < 5) &&
        [
          [0, 1],
          [1, 2],
          [0, 2],
        ].filter(([a, b]) => s[a].every((x) => !s[b].includes(x))).length === 1,
    )
    .filter(
      (v, i, all) =>
        all.findIndex((x) => JSON.stringify(x) === JSON.stringify(v)) === i,
    ),
);
const exclusivePair = events(
  "ps-event-exclusive-pair",
  "서로 배반인 두 사건 찾기",
  "곱사건이 공사건인 두 사건을 찾습니다.",
  () => range(0, Math.min(TRIPLES().length, 150) - 1).map((i) => [i]),
  ([i]) => {
    const s = TRIPLES()[i];
    return view(
      `다음 세 사건 ${it("A")}, ${it("B")}, ${it("C")} 중에서 서로 배반인 두 사건을 찾으시오.`,
      (t) =>
        listed(
          s.map((v, j) => setName("ABC"[j], roster(v, t), t)),
          t,
        ),
      () =>
        pairName.write(
          [
            [0, 1],
            [1, 2],
            [0, 2],
          ].findIndex(([a, b]) => s[a].every((x) => !s[b].includes(x))),
        ),
      (answer) => {
        const v = pairName.read(answer);
        if (!v) return false;
        const [a, b] = PAIR_NAMES[v[0]]
          .split("와 ")
          .map((x) => "ABC".indexOf(x));
        const c = 3 - a - b;
        const total = (...list: number[]) =>
          list.reduce((m, j) => m + s[j].length, 0);
        const union = (...list: number[]) =>
          new Set(list.flatMap((j) => s[j])).size;
        return (
          union(a, b) === total(a, b) &&
          union(a, c) < total(a, c) &&
          union(b, c) < total(b, c)
        );
      },
    );
  },
);

// ───────────────────────── 확률의 뜻 ─────────────────────────

const cardProbability = meaning(
  "ps-probability-of-number-card",
  "수학적 확률 구하기",
  "일어날 수 있는 모든 경우의 수에 대한 사건이 일어나는 경우의 수의 비율을 구합니다.",
  () =>
    rowsOf([range(8, 30), range(0, CONDITIONS.length - 1)], ([n, i]) => {
      return fits(n, CONDITIONS[i]) && thin(4, n, i);
    }),
  ([n, i]) =>
    view(
      `${cards(n)} 다음 수가 나올 확률을 구하시오.`,
      (t) => sentence(wordsOf(CONDITIONS[i]), t),
      () => numberAnswer(among(n, CONDITIONS[i]).length, n),
      (answer) => {
        const [kind, k] = CONDITIONS[i];
        const size = [
          Math.floor(n / k),
          range(1, Math.min(n, k)).filter((x) => Number.isInteger(k / x))
            .length,
          [2, 3, 5, 7, 11, 13, 17, 19, 23, 29].filter((p) => p <= n).length,
          Math.ceil(n / 2),
          Math.floor(n / 2),
          k,
          n - k,
        ][kind];
        return is(answer, size / n);
      },
    ),
);
/** 두 눈의 수의 조건 [종류, k]. */
const DICE: readonly (readonly [
  (k: number, t: boolean) => string,
  (a: number, b: number, k: number) => boolean,
])[] = [
  [(k) => `a + b=${k}`, (a, b, k) => a + b === k],
  [(k, t) => `a + b${LE(t)}${k}`, (a, b, k) => a + b <= k],
  [(k, t) => `a + b${GE(t)}${k}`, (a, b, k) => a + b >= k],
  [(k) => `a - b=${k}`, (a, b, k) => a - b === k],
  [(k) => `|a - b|=${k}`, (a, b, k) => Math.abs(a - b) === k],
  [(k) => `ab=${k}`, (a, b, k) => a * b === k],
  [(k, t) => `ab${LE(t)}${k}`, (a, b, k) => a * b <= k],
  [(k, t) => `ab${GE(t)}${k}`, (a, b, k) => a * b >= k],
  [(k) => `2a + b=${k}`, (a, b, k) => 2 * a + b === k],
  [(k) => `a + 2b=${k}`, (a, b, k) => a + 2 * b === k],
  [(_, t) => `a${GE(t)}b`, (a, b) => a >= b],
  [(k) => `a=${k}b`, (a, b, k) => a === k * b],
];
const GRID = once(() => rowsOf([range(1, 6), range(1, 6)]));
const diceProbability = meaning(
  "ps-probability-two-dice",
  "주사위를 두 번 던질 때의 확률",
  "순서쌍을 빠짐없이 세어 전체 경우의 수 36으로 나눕니다.",
  () =>
    rowsOf([range(0, 11), range(-3, 30)], ([kind, k]) => {
      const size = GRID().filter(([a, b]) => DICE[kind][1](a, b, k)).length;
      return (
        size > 0 &&
        size < 36 &&
        (kind < 3 || kind > 4 || (kind === 4 ? k > 0 : true)) &&
        (kind !== 6 || (k > 2 && k < 13)) &&
        (kind !== 7 || k > 11) &&
        (kind !== 10 || k === 0) &&
        (kind !== 11 || (k > 0 && k < 4)) &&
        ((kind !== 6 && kind !== 7) || k % 3 !== 1)
      );
    }),
  ([kind, k]) =>
    view(
      "한 개의 주사위를 두 번 던져 나오는 눈의 수를 차례로 $a$, $b$라 할 때, 다음을 만족시킬 확률을 구하시오.",
      (t) => DICE[kind][0](k, t),
      () =>
        numberAnswer(
          GRID().filter(([a, b]) => DICE[kind][1](a, b, k)).length,
          36,
        ),
      (answer) => {
        let size = 0;
        for (let a = 1; a <= 6; a++)
          for (let b = 1; b <= 6; b++) {
            const left = [
              a + b,
              a + b,
              a + b,
              a - b,
              Math.max(a, b) - Math.min(a, b),
              a * b,
              a * b,
              a * b,
              2 * a + b,
              a + 2 * b,
              a - b,
              a / b,
            ][kind];
            const at = [1, 6].includes(kind)
              ? left - k <= 0
              : [2, 7, 10].includes(kind)
                ? left - k >= 0
                : left - k === 0;
            if (at) size++;
          }
        return is(answer, size / 36);
      },
    ),
);
const BALLS = (w: number, b: number, t: boolean) =>
  items(
    [
      ["흰 공", w, "개"],
      ["검은 공", b, "개"],
    ],
    t,
  );
const BAG = "다음 공이 들어 있는 주머니에서";
/** w + b 개에서 r 개를 고르는 모든 경우 가운데 흰 공의 수가 조건에 맞는 것의 비율. */
const drawn = (
  w: number,
  b: number,
  r: number,
  test: (white: number) => boolean,
) => {
  let all = 0;
  let good = 0;
  for (let v = 0; v < 2 ** (w + b); v++) {
    const picked = range(0, w + b - 1).filter((i) => (v >> i) & 1);
    if (picked.length !== r) continue;
    all++;
    if (test(picked.filter((i) => i < w).length)) good++;
  }
  return good / all;
};
const ballProbability = meaning(
  "ps-probability-balls",
  "공을 동시에 꺼낼 때의 확률",
  "조합을 이용하여 전체 경우의 수와 사건이 일어나는 경우의 수를 각각 구합니다.",
  // [흰 공, 검은 공, 꺼내는 수, 흰 공의 수]
  () =>
    rowsOf(
      [range(2, 6), range(2, 6), [2, 3, 4], range(0, 4)],
      ([w, b, r, k]) =>
        w + b <= 10 &&
        k <= r &&
        k <= w &&
        r - k <= b &&
        r < w + b - 1 &&
        thin(2, w, b, r, k),
    ),
  ([w, b, r, k]) =>
    view(
      `${BAG} 임의로 $${r}$개의 공을 동시에 꺼낼 때, ${
        k === 0
          ? "모두 검은 공이"
          : k === r
            ? "모두 흰 공이"
            : `흰 공 $${k}$개와 검은 공 $${r - k}$개가`
      } 나올 확률을 구하시오.`,
      (t) => BALLS(w, b, t),
      () => numberAnswer(choose(w, k) * choose(b, r - k), choose(w + b, r)),
      (answer) =>
        is(
          answer,
          drawn(w, b, r, (x) => x === k),
        ),
    ),
);
const LETTERS = "abcdefg";
const ROWS: Record<number, number[][]> = {};
/** 0 ~ n−1 을 늘어놓는 모든 순열. */
const orders = (n: number): number[][] =>
  (ROWS[n] ??= n
    ? orders(n - 1).flatMap((v) =>
        range(0, n - 1).map((i) => [...v.slice(0, i), n - 1, ...v.slice(i)]),
      )
    : [[]]);
const LINEUPS: readonly (readonly [
  (a: string, b: string) => string,
  (n: number) => Q,
  (i: number, j: number, n: number) => boolean,
])[] = [
  [
    (a, b) => `${a}와 ${b}가 이웃하게 놓일`,
    (n) => q(2 * factorial(n - 1), factorial(n)),
    (i, j) => Math.abs(i - j) === 1,
  ],
  [
    (a, b) => `${a}와 ${b}가 이웃하지 않게 놓일`,
    (n) => q(factorial(n) - 2 * factorial(n - 1), factorial(n)),
    (i, j) => Math.abs(i - j) > 1,
  ],
  [
    (a, b) => `${a}와 ${b}가 양 끝에 놓일`,
    (n) => q(2 * factorial(n - 2), factorial(n)),
    (i, j, n) => Math.abs(i - j) === n - 1,
  ],
  [
    (a, b) => `${a}가 맨 앞에, ${b}가 맨 뒤에 놓일`,
    (n) => q(factorial(n - 2), factorial(n)),
    (i, j, n) => i === 0 && j === n - 1,
  ],
];
const lineupProbability = meaning(
  "ps-probability-lineup",
  "일렬로 나열할 때의 확률",
  "순열을 이용하여 전체 경우의 수와 사건이 일어나는 경우의 수를 각각 구합니다.",
  () =>
    rowsOf(
      [range(0, 3), range(3, 7), range(0, 5), range(1, 6)],
      ([kind, n, i, j]) =>
        i < j &&
        j < n &&
        (n > 3 || kind !== 1) &&
        thin(n > 4 ? 3 : 1, kind, n, i, j),
    ),
  ([kind, n, i, j]) =>
    view(
      `다음 문자를 임의로 일렬로 나열할 때, ${LINEUPS[kind][0](`$${LETTERS[i]}$`, `$${LETTERS[j]}$`)} 확률을 구하시오.`,
      (t) => [...LETTERS.slice(0, n)].join(t ? ",\\ " : ", "),
      () => numberAnswer(...LINEUPS[kind][1](n)),
      (answer) => {
        const all = orders(n);
        return is(
          answer,
          all.filter((v) => LINEUPS[kind][2](v.indexOf(i), v.indexOf(j), n))
            .length / all.length,
        );
      },
    ),
);
const SAMPLES: readonly (readonly [string, string, string, string])[] = [
  [
    "어떤 윷짝을 여러 번 던진 결과가 다음과 같을 때, 이 윷짝의 평평한 면이 나올",
    "던진 횟수",
    "평평한 면이 나온 횟수",
    "번",
  ],
  [
    "어떤 농구 선수가 자유투를 던진 결과가 다음과 같을 때, 이 선수가 자유투에 성공할",
    "던진 횟수",
    "성공한 횟수",
    "번",
  ],
  [
    "어떤 공장에서 만든 제품을 검사한 결과가 다음과 같을 때, 이 공장에서 만든 제품이 불량품일",
    "검사한 제품",
    "불량품",
    "개",
  ],
];
const statistical = meaning(
  "ps-statistical-probability",
  "통계적 확률 구하기",
  "시행 횟수를 충분히 크게 하였을 때의 상대도수를 통계적 확률로 생각합니다.",
  () =>
    rowsOf(
      [[0, 1, 2], [200, 250, 300, 400, 500, 600, 800, 1000], range(1, 19)],
      ([kind, n, k]) =>
        (n * k) % 20 === 0 &&
        (kind === 2 ? k < 3 : k > 6 && k < 17) &&
        thin(kind === 2 ? 1 : 3, kind, n, k),
    ),
  ([kind, n, k]) => {
    const [ask, all, good, unit] = SAMPLES[kind];
    return view(
      `${ask} 통계적 확률을 구하시오.`,
      (t) =>
        items(
          [
            [all, n, unit],
            [good, (n * k) / 20, unit],
          ],
          t,
        ),
      () => numberAnswer(k, 20),
      (answer) => is(answer, (n * k) / 20 / n),
    );
  },
);

// ───────────────────────── 두 사건의 확률 ─────────────────────────

/** 사건: 이름과 (A 인가, B 인가)의 판정. */
const EVENT: readonly (readonly [
  (t: boolean) => string,
  (a: boolean, b: boolean) => boolean,
])[] = [
  [(t) => ital("A", t), (a) => a],
  [(t) => ital("B", t), (_, b) => b],
  OPERATIONS[1],
  OPERATIONS[0],
  OPERATIONS[2],
  OPERATIONS[3],
  [
    (t) => `${comp(ital("A", t), t)}${CAP(t)}${comp(ital("B", t), t)}`,
    (a, b) => !a && !b,
  ],
  [
    (t) => `${comp(ital("A", t), t)}${CUP(t)}${comp(ital("B", t), t)}`,
    (a, b) => !a || !b,
  ],
  OPERATIONS[4],
  OPERATIONS[5],
];
const [A, B, AB, AUB, AC, BC, ACBC, ACUBC, ABC, ACB] = range(0, 9);
/** 확률 하나: 사건, 또는 [사건, 조건]. */
type Quantity = number | readonly [number, number];
const label = (e: Quantity, t: boolean) =>
  Pr(
    typeof e === "number"
      ? EVENT[e][0](t)
      : `${EVENT[e[0]][0](t)}${t ? " \\mid " : "|"}${EVENT[e[1]][0](t)}`,
    t,
  );
/** [A 만, 둘 다, B 만, 둘 다 아님] 의 무게에서 확률을. */
const CELLS = [
  [true, false],
  [true, true],
  [false, true],
  [false, false],
] as const;
const weight = (e: number, w: readonly number[]) =>
  CELLS.reduce((s, [a, b], i) => s + (EVENT[e][1](a, b) ? w[i] : 0), 0);
const measure = (e: Quantity, w: readonly number[]): Q => {
  if (typeof e === "number") return q(weight(e, w), total(w));
  const both = CELLS.reduce(
    (s, [a, b], i) =>
      s + (EVENT[e[0]][1](a, b) && EVENT[e[1]][1](a, b) ? w[i] : 0),
    0,
  );
  return q(both, weight(e[1], w));
};
const total = (w: readonly number[]) => w.reduce((s, k) => s + k, 0);
type Mode = readonly [readonly Quantity[], Quantity];
/** 0 = 그대로, 1 = 배반, 2 = 독립 */
type Bond = 0 | 1 | 2;
const bound = (bond: Bond, w: readonly number[]) =>
  bond === 0 ||
  (bond === 1 ? w[1] === 0 : w[1] * total(w) === (w[0] + w[1]) * (w[1] + w[2]));
const LEAD = [
  `두 사건 ${it("A")}, ${it("B")}에 대하여`,
  `서로 배반인 두 사건 ${it("A")}, ${it("B")}에 대하여`,
  `서로 독립인 두 사건 ${it("A")}, ${it("B")}에 대하여`,
];
const conditionLine = (
  list: readonly Quantity[],
  w: readonly number[],
  t: boolean,
) =>
  listed(
    list.map((e) => `${label(e, t)}=${fr(measure(e, w), t)}`),
    t,
  );
/** 주어진 확률로 다른 확률을 구하는 유형 하나. */
const relation = (
  make: ReturnType<typeof unitOf>,
  id: string,
  title: string,
  help: string,
  bond: Bond,
  modes: readonly Mode[],
  weights: readonly (readonly number[])[],
  every: number,
) => {
  const seen = new Set<string>();
  const rows = modes.flatMap(([list, asked], m) =>
    weights.flatMap((w) => {
      if (w.some((x) => x < 0) || !thin(every, m, ...w)) return [];
      const conditions = [...list, asked].filter((e) => typeof e !== "number");
      if (conditions.some((e) => !weight((e as readonly number[])[1], w)))
        return [];
      // 0 이나 1 이 되는 확률은 묻지도 주지도 않는다.
      if (
        [...list, asked].some((e) => {
          const v = measure(e, w);
          return v[0] === 0 || v[0] === v[1];
        })
      )
        return [];
      const key = `${m}|${conditionLine(list, w, false)}`;
      if (seen.has(key)) return [];
      seen.add(key);
      return [[m, ...w]];
    }),
  );
  return make(id, title, help, rows, ([m, ...w]) => {
    const [list, asked] = modes[m];
    const D = total(w);
    return view(
      `${LEAD[bond]} 다음이 성립할 때, $${label(asked, true)}$의 값을 구하시오.`,
      (t) => conditionLine(list, w, t),
      () => numberAnswer(...measure(asked, w)),
      (answer) => {
        // 조건을 모두 만족시키는 무게를 빠짐없이 찾아, 어느 것에서나 답이 같은지 본다.
        const wanted = list.map((e) => measure(e, w));
        let found = 0;
        for (let x = 0; x <= D; x++)
          for (let y = 0; x + y <= D; y++)
            for (let z = 0; x + y + z <= D; z++) {
              const v = [x, y, z, D - x - y - z];
              if (!bound(bond, v)) continue;
              const ok = list.every((e, i) => {
                const [n, d] = parts(e, v);
                return d > 0 && n * wanted[i][1] === wanted[i][0] * d;
              });
              if (!ok) continue;
              const [n, d] = parts(asked, v);
              if (!d || !is(answer, n / d)) return false;
              found++;
            }
        return found > 0;
      },
    );
  });
};
/** 검산하는 쪽: 확률의 분자와 분모를 넷의 무게로 곧바로. */
const parts = (e: Quantity, [x, y, z, o]: readonly number[]) => {
  const size = (k: number) =>
    [x + y, y + z, y, x + y + z, z + o, x + o, o, x + z + o, x, z][k];
  if (typeof e === "number") return [size(e), x + y + z + o];
  const [top, under] = e;
  const both =
    top === B
      ? under === A
        ? y
        : under === AC
          ? z
          : NaN
      : top === A
        ? under === B
          ? y
          : under === BC
            ? x
            : NaN
        : top === AC && under === B
          ? z
          : NaN;
  return [both, size(under)];
};
const quarters = (list: readonly number[]) =>
  list.flatMap((D) =>
    rowsOf(
      [range(0, D), range(0, D), range(0, D)],
      ([x, y, z]) => x + y + z <= D,
    ).map(([x, y, z]) => [x, y, z, D - x - y - z]),
  );
const GENERAL = once(() =>
  quarters([6, 8, 9, 10, 12]).filter((w) => w.every((x) => x > 0)),
);
const APART = once(() => quarters([6, 8, 9, 10, 12]).filter((w) => w[1] === 0));

const additionRule = relation(
  addition,
  "ps-addition-rule",
  "확률의 덧셈정리 이용하기",
  "합사건의 확률은 두 사건의 확률의 합에서 곱사건의 확률을 뺀 값입니다.",
  0,
  [
    [[A, B, AB], AUB],
    [[A, B, AUB], AB],
    [[A, AB, AUB], B],
  ],
  GENERAL(),
  7,
);
const additionExclusive = relation(
  addition,
  "ps-addition-rule-exclusive",
  "배반사건의 확률의 덧셈정리",
  "서로 배반인 두 사건의 합사건의 확률은 두 사건의 확률의 합과 같습니다.",
  1,
  [
    [[A, B], AUB],
    [[A, AUB], B],
    [[B, AUB], A],
    [[A, B], ACBC],
    [[AC, AUB], B],
  ],
  APART(),
  3,
);
const complement = relation(
  addition,
  "ps-complement-rule",
  "여사건의 확률 이용하기",
  "사건과 그 여사건의 확률의 합은 1입니다. 두 여사건의 곱사건과 합사건은 드모르간의 법칙으로 바꿉니다.",
  0,
  [
    [[AUB], ACBC],
    [[ACUBC], AB],
    [[A, AB], ABC],
    [[B, AB], ACB],
    [[B, AUB], ABC],
    [[AC, BC, AB], AUB],
    [[AC, ACB], ACBC],
    [[A, B, ACBC], AB],
  ],
  GENERAL(),
  11,
);
const RULES = once(() =>
  [1, 2, 3, 4, 5, 6, 7].flatMap((a) =>
    range(a + 1, 8).flatMap((b) => (a > 1 && b % a ? [[a, b]] : [])),
  ),
);
const additionCards = addition(
  "ps-addition-number-card",
  "두 배수 조건 중 적어도 하나를 만족시킬 확률",
  "각 배수의 개수의 합에서 공배수의 개수를 뺀 뒤 전체 개수로 나눕니다.",
  () =>
    rowsOf([range(12, 40), range(0, RULES().length - 1)], ([n, i]) => {
      const [, b] = RULES()[i];
      return 2 * b <= n && thin(2, n, i);
    }),
  ([n, i]) => {
    const [a, b] = RULES()[i];
    return view(
      `${cards(n)} 다음 수가 나올 확률을 구하시오.`,
      (t) => sentence(`${a}의 배수 또는 ${b}의 배수`, t),
      () => {
        const step = q(a, b)[1] * a;
        return numberAnswer(
          Math.floor(n / a) + Math.floor(n / b) - Math.floor(n / step),
          n,
        );
      },
      (answer) =>
        is(
          answer,
          range(1, n).filter((x) => x % a === 0 || x % b === 0).length / n,
        ),
    );
  },
);
const atLeastOne = addition(
  "ps-complement-at-least-one",
  "적어도 한 개가 나올 확률",
  "여사건은 하나도 나오지 않는 사건이므로 1에서 그 확률을 뺍니다.",
  // [흰 공, 검은 공, 꺼내는 수]
  () =>
    rowsOf(
      [range(2, 6), range(2, 6), [2, 3, 4], [0, 1]],
      ([w, b, r, black]) =>
        w + b <= 10 && r <= (black ? w : b) && thin(1, w, b, r),
    ),
  ([w, b, r, black]) =>
    view(
      `${BAG} 임의로 $${r}$개의 공을 동시에 꺼낼 때, ${black ? "검은" : "흰"} 공이 적어도 한 개 나올 확률을 구하시오.`,
      (t) => BALLS(w, b, t),
      () => {
        const all = choose(w + b, r);
        return numberAnswer(all - choose(black ? w : b, r), all);
      },
      (answer) =>
        is(
          answer,
          drawn(w, b, r, (x) => (black ? r - x : x) >= 1),
        ),
    ),
);

// ───────────────────────── 조건부확률 ─────────────────────────

const conditionalValue = relation(
  conditional,
  "ps-conditional-value",
  "확률의 값을 이용하여 조건부확률 구하기",
  "조건이 되는 사건의 확률을 분모로, 곱사건의 확률을 분자로 놓습니다.",
  0,
  [
    [
      [A, AB],
      [B, A],
    ],
    [
      [B, AB],
      [A, B],
    ],
    [
      [A, B, AUB],
      [B, A],
    ],
    [
      [A, B, AUB],
      [A, B],
    ],
    [
      [AC, ACB],
      [B, AC],
    ],
  ],
  GENERAL(),
  9,
);
const conditionalSets = conditional(
  "ps-conditional-sets",
  "집합으로 주어진 사건의 조건부확률 구하기",
  "조건이 되는 사건의 원소 중에서 다른 사건에도 속하는 원소의 비율을 구합니다.",
  () =>
    rowsOf([[0, 1], range(0, PAIRS().length - 1)], ([swap, i]) => {
      const [, a, b] = PAIRS()[i];
      const both = a.filter((x) => b.includes(x)).length;
      return both > 0 && both < (swap ? b : a).length && thin(2, swap, i);
    }),
  ([swap, i]) => {
    const [n, a, b] = PAIRS()[i];
    const both = a.filter((x) => b.includes(x)).length;
    return view(
      `표본공간 $${setName("S", roster(range(1, n), true), true)}$의 각 근원사건이 일어날 가능성이 모두 같을 때, 다음 두 사건 ${it("A")}, ${it("B")}에 대하여 $${label(swap ? [A, B] : [B, A], true)}$의 값을 구하시오.`,
      (t) =>
        listed(
          [setName("A", roster(a, t), t), setName("B", roster(b, t), t)],
          t,
        ),
      () => numberAnswer(both, (swap ? b : a).length),
      (answer) => {
        const given = range(1, n).filter((x) => (swap ? b : a).includes(x));
        const hit = given.filter((x) => (swap ? a : b).includes(x));
        return is(answer, hit.length / n / (given.length / n));
      },
    );
  },
);
const conditionalCards = conditional(
  "ps-conditional-number-card",
  "뽑은 수의 조건부확률 구하기",
  "조건에 맞는 수만 모아 그중에서 다른 조건에도 맞는 수의 비율을 구합니다.",
  () =>
    rowsOf(
      [
        range(10, 30),
        range(0, CONDITIONS.length - 1),
        range(0, CONDITIONS.length - 1),
      ],
      ([n, i, j]) => {
        const [c, d] = [CONDITIONS[i], CONDITIONS[j]];
        if (c[0] === d[0] || !fits(n, c) || !fits(n, d) || !thin(70, n, i, j))
          return false;
        const given = among(n, c);
        const both = given.filter((x) => holds(d, x)).length;
        return given.length > 2 && both > 0 && both < given.length;
      },
    ),
  ([n, i, j]) => {
    const [c, d] = [CONDITIONS[i], CONDITIONS[j]];
    return view(
      `${cards(n)} 다음 수가 나오는 두 사건 ${it("A")}, ${it("B")}에 대하여 $${label([B, A], true)}$의 값을 구하시오.`,
      (t) =>
        eventLines(
          [
            ["A", wordsOf(c)],
            ["B", wordsOf(d)],
          ],
          t,
        ),
      () =>
        numberAnswer(
          among(n, c).filter((x) => holds(d, x)).length,
          among(n, c).length,
        ),
      (answer) => {
        const share = (test: (x: number) => boolean) =>
          range(1, n).reduce((s, x) => s + (test(x) ? 1 / n : 0), 0);
        return is(
          answer,
          share((x) => holds(c, x) && holds(d, x)) / share((x) => holds(c, x)),
        );
      },
    );
  },
);
const ROW_NAMES = ["남학생", "여학생"];
const COLUMN_NAMES = ["찬성", "반대"];
const table = ([a, b, c, d]: readonly number[], t: boolean) =>
  t
    ? `\\begin{array}{c|cc|c}&\\text{찬성}&\\text{반대}&\\text{합계}\\\\\\hline\\text{남학생}&${a}&${b}&${a + b}\\\\\\text{여학생}&${c}&${d}&${c + d}\\\\\\hline\\text{합계}&${a + c}&${b + d}&${a + b + c + d}\\end{array}`
    : `남학생: 찬성 ${a}, 반대 ${b} / 여학생: 찬성 ${c}, 반대 ${d}`;
const conditionalTable = conditional(
  "ps-conditional-table",
  "표에서 조건부확률 구하기",
  "조건에 맞는 행이나 열의 합계를 분모로 놓습니다.",
  // [묻는 것(0 ~ 3 = 성별을 알 때, 4 ~ 7 = 의견을 알 때), 네 칸]
  () =>
    rowsOf(
      [range(0, 7), range(4, 18), range(4, 18), range(4, 18), range(4, 18)],
      ([ask, a, b, c, d]) =>
        [24, 25, 28, 30, 32, 35, 36].includes(a + b + c + d) &&
        new Set([a, b, c, d]).size === 4 &&
        thin(260, ask, a, b, c, d),
    ),
  ([ask, ...v]) => {
    const [i, j] = [(ask >> 1) & 1, ask & 1];
    const byRow = ask < 4;
    const cell = v[2 * i + j];
    return view(
      `다음은 어느 학급 학생들의 찬반 의견을 조사하여 나타낸 표이다. 이 학급에서 임의로 택한 한 명이 ${
        byRow
          ? `${ROW_NAMES[i]}일 때, 이 학생이 ${COLUMN_NAMES[j]}하였을 `
          : `${COLUMN_NAMES[j]}한 학생일 때, 이 학생이 ${ROW_NAMES[i]}일 `
      }확률을 구하시오.`,
      (t) => table(v, t),
      () =>
        numberAnswer(cell, byRow ? v[2 * i] + v[2 * i + 1] : v[j] + v[2 + j]),
      (answer) => {
        // 학생을 한 명씩 늘어놓고 센다.
        const people = v.flatMap((k, at) =>
          Array.from({ length: k }, () => [at >> 1, at % 2]),
        );
        const known = people.filter((p) => (byRow ? p[0] === i : p[1] === j));
        return is(
          answer,
          known.filter((p) => p[0] === i && p[1] === j).length / known.length,
        );
      },
    );
  },
);

// ───────────────────────── 확률의 곱셈정리 ─────────────────────────

const multiplicationRule = relation(
  multiplication,
  "ps-multiplication-rule",
  "확률의 곱셈정리 이용하기",
  "곱사건의 확률은 한 사건의 확률과 그 사건이 일어났을 때의 조건부확률의 곱입니다.",
  0,
  [
    [[A, [B, A]], AB],
    [[B, [A, B]], AB],
    [[AB, [B, A]], A],
    [
      [A, B, [B, A]],
      [A, B],
    ],
    [[A, B, [B, A]], AUB],
  ],
  GENERAL(),
  11,
);
const totalProbability = relation(
  multiplication,
  "ps-total-probability",
  "두 경우로 나누어 확률 구하기",
  "사건 A가 일어나는 경우와 일어나지 않는 경우로 나누어 곱셈정리를 이용합니다.",
  0,
  [
    [[A, [B, A], [B, AC]], B],
    [
      [A, [B, A], [B, AC]],
      [A, B],
    ],
  ],
  quarters([10, 12, 16, 18, 20]).filter(
    (w) => w.every((x) => x > 0) && w[1] * w[3] !== w[0] * w[2],
  ),
  28,
);
const COLORS = ["검은 공", "흰 공"];
const ORDER = ["첫 번째", "두 번째", "세 번째"];
/** 한 개씩 차례로 꺼내기 [흰, 검은, 차례(1 = 흰) …] */
const DRAWS = once(() =>
  [2, 3].flatMap((size) =>
    rowsOf(
      [range(2, 7), range(2, 7), ...Array.from({ length: size }, () => [0, 1])],
      ([w, b, ...s]) => {
        const white = s.filter((x) => x).length;
        return (
          w + b <= 10 &&
          white <= w &&
          size - white <= b &&
          thin(size === 2 ? 1 : 3, w, b, ...s)
        );
      },
    ),
  ),
);
const drawType = (back: boolean) =>
  (back ? independence : multiplication)(
    back ? "ps-draws-with-replacement" : "ps-draws-without-replacement",
    back
      ? "꺼낸 공을 다시 넣을 때의 확률"
      : "꺼낸 공을 다시 넣지 않을 때의 확률",
    back
      ? "매번 주머니의 상태가 같으므로 각 시행의 확률을 그대로 곱합니다."
      : "앞에서 꺼낸 공만큼 주머니의 공이 줄어든 상태에서 다음 확률을 구하여 곱합니다.",
    DRAWS(),
    ([w, b, ...s]) => {
      const every = s.every((x) => x === s[0]);
      return view(
        `${BAG} 임의로 공을 한 개씩 ${NUM[s.length]} 번 꺼낼 때, ${
          every
            ? `모두 ${COLORS[s[0]]}이`
            : `${s.map((x, i) => `${ORDER[i]}에 ${COLORS[x]}`).join(", ")}이`
        } 나올 확률을 구하시오. (단, 꺼낸 공은 다시 ${back ? "넣는다" : "넣지 않는다"}.)`,
        (t) => BALLS(w, b, t),
        () => {
          const left = [b, w];
          const v = s.reduce<Q>(
            (p, x) => {
              const next = times(p, q(left[x], left[0] + left[1]));
              if (!back) left[x]--;
              return next;
            },
            [1, 1],
          );
          return numberAnswer(...v);
        },
        (answer) => {
          // 공마다 번호를 붙여 꺼내는 순서를 모두 늘어놓는다.
          const n = w + b;
          let all = 0;
          const good = countWords(n, s.length, (v) => {
            if (!back && new Set(v).size < v.length) return false;
            all++;
            return v.every((x, i) => (x < w ? 1 : 0) === s[i]);
          });
          return is(answer, good / all);
        },
      );
    },
  );
const drawsWithout = drawType(false);
const drawsWith = drawType(true);
const LOTS: readonly (readonly [
  string,
  (n: number, k: number) => Q,
  (a: boolean, b: boolean) => boolean,
])[] = [
  [
    "갑과 을이 모두 당첨 제비를 뽑을",
    (n, k) => q(k * (k - 1), n * (n - 1)),
    (a, b) => a && b,
  ],
  [
    "갑은 당첨 제비를 뽑고 을은 뽑지 못할",
    (n, k) => q(k * (n - k), n * (n - 1)),
    (a, b) => a && !b,
  ],
  ["을이 당첨 제비를 뽑을", (n, k) => q(k, n), (_, b) => b],
  [
    "갑과 을 중에서 한 명만 당첨 제비를 뽑을",
    (n, k) => q(2 * k * (n - k), n * (n - 1)),
    (a, b) => a !== b,
  ],
  [
    "갑과 을 중에서 적어도 한 명이 당첨 제비를 뽑을",
    (n, k) => q(n * (n - 1) - (n - k) * (n - k - 1), n * (n - 1)),
    (a, b) => a || b,
  ],
];
const lots = multiplication(
  "ps-drawing-lots",
  "차례로 제비를 뽑을 때의 확률",
  "먼저 뽑은 사람의 결과에 따라 경우를 나누고 곱셈정리를 이용합니다.",
  () =>
    rowsOf(
      [range(0, 4), range(5, 15), range(2, 5)],
      ([m, n, k]) => n - k > 2 && thin(1, m, n, k),
    ),
  ([m, n, k]) =>
    view(
      `당첨 제비가 들어 있는 다음 제비 중에서 갑과 을이 이 순서대로 임의로 한 개씩 뽑을 때, ${LOTS[m][0]} 확률을 구하시오. (단, 뽑은 제비는 다시 넣지 않는다.)`,
      (t) =>
        items(
          [
            ["전체 제비", n, "개"],
            ["당첨 제비", k, "개"],
          ],
          t,
        ),
      () => numberAnswer(...LOTS[m][1](n, k)),
      (answer) => {
        let good = 0;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++)
            if (i !== j && LOTS[m][2](i < k, j < k)) good++;
        return is(answer, good / (n * (n - 1)));
      },
    ),
);

// ───────────────────────── 사건의 독립과 종속 ─────────────────────────

/** 독립인 두 사건의 무게: 확률 i/m 과 j/n. */
const FREE = once(() =>
  rowsOf(
    [range(2, 6), range(1, 5), range(2, 6), range(1, 5)],
    ([m, i, n, j]) => i < m && j < n && q(i, m)[1] === m && q(j, n)[1] === n,
  ).map(([m, i, n, j]) => [i * (n - j), i * j, (m - i) * j, (m - i) * (n - j)]),
);
const independentValue = relation(
  independence,
  "ps-independent-value",
  "독립인 두 사건의 확률 구하기",
  "독립인 두 사건의 곱사건의 확률은 두 확률의 곱입니다. 한 사건과 다른 사건의 여사건도 서로 독립입니다.",
  2,
  [
    [[A, B], AB],
    [[A, B], AUB],
    [[A, B], ABC],
    [[A, B], ACB],
    [[A, B], ACBC],
    [[AC, B], AB],
  ],
  FREE(),
  4,
);
const independentFind = relation(
  independence,
  "ps-independent-find",
  "독립인 두 사건에서 한 사건의 확률 구하기",
  "구하는 확률을 문자로 놓고 독립의 조건으로 방정식을 세웁니다.",
  2,
  [
    [[A, AB], B],
    [[A, AUB], B],
    [[B, ABC], A],
    [[B, AUB], A],
    [[A, ACB], B],
  ],
  FREE(),
  3,
);
const BOND = wordAnswer("독립", "종속");
/** 카드 n 장의 두 사건 [n, 조건, 조건]. 독립과 종속을 비슷한 수로 둔다. */
const BONDS = (() => {
  const all = rowsOf(
    [
      [6, 8, 10, 12],
      range(0, CONDITIONS.length - 1),
      range(0, CONDITIONS.length - 1),
    ],
    ([n, i, j]) => {
      if (i >= j || !fits(n, CONDITIONS[i]) || !fits(n, CONDITIONS[j]))
        return false;
      const [a, b] = [among(n, CONDITIONS[i]), among(n, CONDITIONS[j])];
      return a.length > 1 && b.length > 1 && a.some((x) => b.includes(x));
    },
  );
  const seen = new Set<string>();
  const once = all.filter(([n, i, j]) => {
    const key = `${n}|${among(n, CONDITIONS[i])}|${among(n, CONDITIONS[j])}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const free = ([n, i, j]: number[]) => {
    const [a, b] = [among(n, CONDITIONS[i]), among(n, CONDITIONS[j])];
    return a.filter((x) => b.includes(x)).length * n === a.length * b.length;
  };
  const yes = once.filter(free);
  const no = once.filter((v) => !free(v));
  const step = no.length / yes.length;
  return yes.flatMap((v, i) => [v, no[Math.floor(i * step)]]);
})();
const decideSets = independence(
  "ps-independence-decide-sets",
  "집합으로 주어진 사건의 독립과 종속 판정하기",
  "곱사건의 확률이 두 사건의 확률의 곱과 같은지 확인합니다.",
  BONDS,
  ([n, i, j]) => {
    const [a, b] = [among(n, CONDITIONS[i]), among(n, CONDITIONS[j])];
    return view(
      `표본공간 $${setName("S", roster(range(1, n), true), true)}$의 각 근원사건이 일어날 가능성이 모두 같을 때, 다음 두 사건 ${it("A")}, ${it("B")}가 서로 독립인지 종속인지 말하시오.`,
      (t) =>
        listed(
          [setName("A", roster(a, t), t), setName("B", roster(b, t), t)],
          t,
        ),
      () =>
        BOND.write(
          a.filter((x) => b.includes(x)).length * n === a.length * b.length
            ? 0
            : 1,
        ),
      (answer) => {
        // 한 사건이 일어나도 다른 사건의 확률이 그대로인가.
        const v = BOND.read(answer);
        const under = a.filter((x) => b.includes(x)).length / a.length;
        return v !== null && Math.abs(under - b.length / n) < 1e-9 === !v[0];
      },
    );
  },
);
/** [공통분모 m·n 의 무게…, 곱사건 대신 합사건을 주는가] */
const DECIDE = once(() =>
  FREE().flatMap((w, i) =>
    [0, 1].flatMap((cup) =>
      thin(3, i, cup)
        ? [
            [cup, ...w],
            // 곱사건을 한 눈금 옮겨 종속으로.
            ...(w[0] > 1 && w[2] > 1
              ? [[cup, w[0] - 1, w[1] + 1, w[2] - 1, w[3] + 1]]
              : [[cup, w[0] + 1, w[1] - 1, w[2] + 1, w[3] - 1]].filter((v) =>
                  v.slice(1).every((x) => x > 0),
                )),
          ]
        : [],
    ),
  ),
);
const decideValues = independence(
  "ps-independence-decide-values",
  "확률의 값으로 독립과 종속 판정하기",
  "곱사건의 확률을 구하여 두 확률의 곱과 비교합니다.",
  () =>
    DECIDE().filter((v, i) => {
      const line = (x: number[]) =>
        `${x[0]}|${conditionLine([A, B, x[0] ? AUB : AB], x.slice(1), false)}`;
      return DECIDE().findIndex((x) => line(x) === line(v)) === i;
    }),
  ([cup, ...w]) =>
    view(
      `두 사건 ${it("A")}, ${it("B")}에 대하여 다음이 성립할 때, ${it("A")}, ${it("B")}가 서로 독립인지 종속인지 말하시오.`,
      (t) => conditionLine([A, B, cup ? AUB : AB], w, t),
      () => BOND.write(bound(2, w) ? 0 : 1),
      (answer) => {
        const v = BOND.read(answer);
        const D = total(w);
        const [a, b] = [(w[0] + w[1]) / D, (w[1] + w[2]) / D];
        const both = cup ? a + b - (w[0] + w[1] + w[2]) / D : w[1] / D;
        return v !== null && Math.abs(both - a * b) < 1e-9 === !v[0];
      },
    ),
);
const PEOPLE: readonly (readonly [
  string,
  (a: Q, b: Q) => Q,
  (a: boolean, b: boolean) => boolean,
])[] = [
  ["두 사람이 모두 맞힐", (a, b) => times(a, b), (a, b) => a && b],
  [
    "두 사람 중에서 적어도 한 명이 맞힐",
    (a, b) => q(a[1] * b[1] - (a[1] - a[0]) * (b[1] - b[0]), a[1] * b[1]),
    (a, b) => a || b,
  ],
  [
    "갑만 맞힐",
    (a, b) => q(a[0] * (b[1] - b[0]), a[1] * b[1]),
    (a, b) => a && !b,
  ],
  [
    "두 사람 중에서 한 명만 맞힐",
    (a, b) => q(a[0] * (b[1] - b[0]) + (a[1] - a[0]) * b[0], a[1] * b[1]),
    (a, b) => a !== b,
  ],
  [
    "두 사람이 모두 맞히지 못할",
    (a, b) => q((a[1] - a[0]) * (b[1] - b[0]), a[1] * b[1]),
    (a, b) => !a && !b,
  ],
];
const people = independence(
  "ps-independent-two-people",
  "두 사람이 각각 맞힐 확률이 주어진 경우",
  "맞힐 확률과 맞히지 못할 확률 중에서 경우에 알맞은 것을 곱합니다.",
  () =>
    rowsOf(
      [range(0, 4), range(2, 6), range(1, 5), range(2, 6), range(1, 5)],
      ([mode, m, i, n, j]) =>
        i < m &&
        j < n &&
        q(i, m)[1] === m &&
        q(j, n)[1] === n &&
        (m !== n || i !== j) &&
        thin(4, mode, m, i, n, j),
    ),
  ([mode, m, i, n, j]) =>
    view(
      `어떤 문제를 갑과 을이 맞힐 확률이 각각 다음과 같을 때, 이 문제를 ${PEOPLE[mode][0]} 확률을 구하시오. (단, 두 사람이 문제를 맞히는 사건은 서로 독립이다.)`,
      (t) =>
        facts(
          [
            ["갑", fr(q(i, m), t)],
            ["을", fr(q(j, n), t)],
          ],
          t,
        ),
      () => numberAnswer(...PEOPLE[mode][1]([i, m], [j, n])),
      (answer) => {
        let good = 0;
        for (let x = 0; x < m; x++)
          for (let y = 0; y < n; y++) if (PEOPLE[mode][2](x < i, y < j)) good++;
        return is(answer, good / (m * n));
      },
    ),
);

// ───────────────────────── 독립시행 ─────────────────────────

const REPEATED: readonly (readonly [string, string, string, Q])[] = [
  ["한 개의 동전을", "번 던질 때,", "앞면이", [1, 2]],
  ["한 개의 주사위를", "번 던질 때,", "6의 눈이", [1, 6]],
  ["한 개의 주사위를", "번 던질 때,", "3의 배수의 눈이", [1, 3]],
  ["한 개의 주사위를", "번 던질 때,", "짝수의 눈이", [1, 2]],
  ["한 개의 주사위를", "번 던질 때,", "4 이하의 눈이", [2, 3]],
  ["한 개의 주사위를", "번 던질 때,", "1이 아닌 눈이", [5, 6]],
  [
    "자유투 성공률이 $\\frac{3}{4}$인 선수가 자유투를",
    "번 던질 때,",
    "",
    [3, 4],
  ],
  [
    "자유투 성공률이 $\\frac{4}{5}$인 선수가 자유투를",
    "번 던질 때,",
    "",
    [4, 5],
  ],
];
const single = (n: number, r: number, [a, b]: Q): Q =>
  q(choose(n, r) * a ** r * (b - a) ** (n - r), b ** n);
const repeated = trials(
  "ps-repeated-trials",
  "동전, 주사위, 자유투를 여러 번 던질 때의 확률",
  "한 번의 시행에서 일어날 확률을 구한 뒤 독립시행의 확률을 이용합니다.",
  () =>
    rowsOf(
      [range(0, 7), range(3, 8), range(1, 7)],
      ([kind, n, r]) => r < n && REPEATED[kind][3][1] ** n <= 50000 && r <= n,
    ),
  ([kind, n, r]) => {
    const [who, when, what, p] = REPEATED[kind];
    return view(
      `${who} $${n}$${when} 다음 확률을 구하시오.${kind > 5 ? " (단, 각 시행은 서로 독립이다.)" : ""}`,
      (t) =>
        sentence(
          `${what} ${r}번 ${kind > 5 ? "성공할" : "나올"} 확률`.trim(),
          t,
        ),
      () => numberAnswer(...single(n, r, p)),
      (answer) => is(answer, tosses(n, p[0] / p[1])[r]),
    );
  },
);
const trialValue = trials(
  "ps-independent-trials-value",
  "독립시행의 확률 계산",
  "조합의 수에 일어날 확률과 일어나지 않을 확률의 거듭제곱을 곱합니다.",
  // [p 의 분모, 분자, n, r]
  () =>
    rowsOf(
      [range(2, 5), range(1, 4), range(3, 8), range(1, 7)],
      ([b, a, n, r]) =>
        a < b && q(a, b)[1] === b && r < n && b ** n <= 20000 && b ** n > 10,
    ),
  ([b, a, n, r]) =>
    view(
      `한 번의 시행에서 사건 ${it("A")}가 일어날 확률이 $p$인 독립시행을 $n$번 반복한다. 다음과 같을 때, 사건 ${it("A")}가 $r$번 일어날 확률을 구하시오.`,
      (t) => listed([`p=${fr([a, b], t)}`, `n=${n}`, `r=${r}`], t),
      () => numberAnswer(...single(n, r, [a, b])),
      (answer) => {
        // 결과가 b 가지로 같은 시행으로 보고 경우를 센다. 많으면 한 번씩 쌓는다.
        const share =
          b ** n <= 5000
            ? countWords(b, n, (v) => v.filter((x) => x < a).length === r) /
              b ** n
            : tosses(n, a / b)[r];
        return is(answer, share);
      },
    ),
);
const SPANS: readonly (readonly [
  (r: number) => string,
  (x: number, r: number) => boolean,
])[] = [
  [() => "적어도 한 번", (x) => x >= 1],
  [(r) => `$${r}$번 이상`, (x, r) => x >= r],
  [(r) => `$${r}$번 이하로`, (x, r) => x <= r],
];
const trialRange = trials(
  "ps-independent-trials-range",
  "독립시행에서 횟수의 범위가 주어진 사건의 확률",
  "알맞은 횟수의 확률을 모두 더하거나 여사건의 확률을 이용합니다.",
  () =>
    rowsOf(
      [range(0, 2), range(2, 5), range(1, 4), range(3, 6), range(1, 5)],
      ([kind, b, a, n, r]) =>
        a < b &&
        q(a, b)[1] === b &&
        b ** n <= 5000 &&
        (kind === 0
          ? r === 1
          : kind === 1
            ? r > 1 && r < n && r >= n - 2
            : r < 3 && r < n - 1),
    ),
  ([kind, b, a, n, r]) =>
    view(
      `한 번의 시행에서 사건 ${it("A")}가 일어날 확률이 $p$인 독립시행을 $n$번 반복한다. 다음과 같을 때, 사건 ${it("A")}가 ${SPANS[kind][0](r)} 일어날 확률을 구하시오.`,
      (t) => listed([`p=${fr([a, b], t)}`, `n=${n}`], t),
      () => {
        const at = range(0, n).filter((x) => SPANS[kind][1](x, r));
        const top = at.reduce(
          (s, x) => s + choose(n, x) * a ** x * (b - a) ** (n - x),
          0,
        );
        return numberAnswer(top, b ** n);
      },
      (answer) =>
        is(
          answer,
          countWords(b, n, (v) =>
            SPANS[kind][1](v.filter((x) => x < a).length, r),
          ) /
            b ** n,
        ),
    ),
);
const walk = trials(
  "ps-independent-trials-moving-point",
  "수직선 위를 움직이는 점의 위치에 대한 확률",
  "앞면이 나온 횟수를 문자로 놓고 점의 좌표를 식으로 나타내어 횟수를 먼저 구합니다.",
  // [앞면의 이동, 뒷면의 이동, 던지는 횟수, 앞면의 횟수]
  () =>
    rowsOf(
      [range(1, 4), [-3, -2, -1], range(3, 8), range(0, 8)],
      // 모두 앞면이거나 모두 뒷면인 시시한 경우는 뺀다.
      ([a, b, n, r]) => r > 0 && r < n && thin(n > 5 ? 3 : 1, a, b, n, r),
    ),
  ([a, b, n, r]) => {
    const to = a * r + b * (n - r);
    return view(
      `수직선의 원점에 있는 점 $\\mathrm{P}$가 한 개의 동전을 한 번 던질 때마다 나온 면에 따라 다음 수만큼 이동한다. 동전을 $${n}$번 던질 때, 점 $\\mathrm{P}$의 좌표가 $${to}$일 확률을 구하시오.`,
      (t) =>
        facts(
          [
            ["앞면", `+${a}`],
            ["뒷면", String(b)],
          ],
          t,
        ),
      () => numberAnswer(choose(n, r), 2 ** n),
      (answer) =>
        is(
          answer,
          countWords(
            2,
            n,
            (v) => v.reduce((x, k) => x + (k ? a : b), 0) === to,
          ) /
            2 ** n,
        ),
    );
  },
);

export const HIGH_PROBABILITY_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  eventSet,
  eventOperations,
  exclusiveCount,
  exclusivePair,
  cardProbability,
  diceProbability,
  ballProbability,
  lineupProbability,
  statistical,
  additionRule,
  additionExclusive,
  complement,
  additionCards,
  atLeastOne,
  conditionalValue,
  conditionalSets,
  conditionalCards,
  conditionalTable,
  multiplicationRule,
  totalProbability,
  drawsWithout,
  lots,
  independentValue,
  independentFind,
  decideSets,
  decideValues,
  drawsWith,
  people,
  repeated,
  trialValue,
  trialRange,
  walk,
];
