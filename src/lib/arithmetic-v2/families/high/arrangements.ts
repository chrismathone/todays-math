import type { ArithmeticV2Definition } from "../../types";
import { coprime, listed, numberAnswer, poly } from "./algebraShared";
import { power, thin } from "./calculusShared";
import { roster, rowsOf, setName, view } from "./common2Shared";
import {
  agreesEverywhere,
  collect,
  nonzero,
  polyAnswer,
  range,
  rational,
  readPolyAnswer,
  term,
} from "./core";
import { spotOf, sumOf } from "./geometryShared";
import {
  C,
  choose,
  countWords,
  factorial,
  H,
  is,
  it,
  LE,
  NUM,
  P,
  PASCAL,
  permutations,
  PI,
  unitOf,
} from "./statisticsShared";

const repeat = unitOf("중복순열");
const same = unitOf("같은 것이 있는 순열");
const multi = unitOf("중복조합");
const theorem = unitOf("이항정리");
const nature = unitOf("이항계수의 성질");

const VALUE = "값을 구하시오.";
const TIMES = (t: boolean) => (t ? " \\times " : "×");
const plainList = (v: readonly (number | string)[], t: boolean) =>
  v.join(t ? ",\\ " : ", ");

// ───────────────────────── 중복순열 ─────────────────────────

const repeatValue = repeat(
  "ps-repeat-permutation-value",
  "중복순열의 수 계산",
  "서로 다른 n개에서 r개를 택하는 중복순열의 수는 n을 r번 곱한 값입니다.",
  () =>
    rowsOf([range(2, 12), range(1, 8)], ([n, r]) => {
      const v = n ** r;
      return v <= 10000 && (r > 1 || n % 4 === 0);
    }),
  ([n, r]) =>
    view(
      VALUE,
      (t) => PI(n, r, t),
      () => numberAnswer(n ** r),
      (answer) =>
        is(
          answer,
          countWords(n, r, () => true),
        ),
    ),
);
const repeatEquation = repeat(
  "ps-repeat-permutation-equation",
  "중복순열의 수를 알 때 전체 개수나 뽑는 개수 구하기",
  "중복순열의 수를 거듭제곱으로 나타내어 밑이나 지수를 비교합니다.",
  // [0, n, r]: n 을 구함 · [1, n, r]: r 을 구함
  () =>
    rowsOf(
      [[0, 1], range(2, 15), range(2, 8)],
      ([mode, n, r]) => n ** r <= 5000 && (mode === 0 || n < 11),
    ),
  ([mode, n, r]) =>
    view(
      `다음 등식을 만족시키는 자연수 $${mode ? "r" : "n"}$의 값을 구하시오.`,
      (t) => `${mode ? PI(n, "r", t) : PI("n", r, t)}=${n ** r}`,
      () => numberAnswer(mode ? r : n),
      (answer) => {
        const right = n ** r;
        const works = range(1, 40).filter(
          (x) => (mode ? n ** x : x ** r) === right,
        );
        return works.length === 1 && is(answer, works[0]);
      },
    ),
);
const repeatMixed = repeat(
  "ps-repeat-permutation-mixed",
  "중복순열과 순열, 조합의 혼합 계산",
  "각각의 값을 구한 뒤 더하거나 빼거나 곱합니다.",
  // [연산(0 +, 1 −, 2 ×), 뒤의 종류(0 P, 1 C), n, r, m, s]
  () =>
    rowsOf(
      [range(0, 2), [0, 1], range(2, 7), range(2, 5), range(4, 8), [2, 3]],
      ([o, k, n, r, m, s]) => {
        const [a, b] = [n ** r, k ? choose(m, s) : permutations(m, s)];
        return (
          a <= 1300 &&
          (o === 0 || (o === 1 ? a > b : a * b <= 3000)) &&
          thin(4, o, k, n, r, m, s)
        );
      },
    ),
  ([o, k, n, r, m, s]) =>
    view(
      "계산하시오.",
      (t) =>
        `${PI(n, r, t)}${o === 2 ? TIMES(t) : o ? " - " : " + "}${(k ? C : P)(m, s, t)}`,
      () => {
        const [a, b] = [n ** r, k ? choose(m, s) : permutations(m, s)];
        return numberAnswer(o === 2 ? a * b : o ? a - b : a + b);
      },
      (answer) => {
        const a = countWords(n, r, () => true);
        const b = PASCAL[m][s] * (k ? 1 : factorial(s));
        return is(answer, o === 2 ? a * b : o ? a - b : a + b);
      },
    ),
);
const PARITY = ["자연수", "홀수", "짝수"];
const repeatDigits = repeat(
  "ps-repeat-permutation-digits",
  "중복을 허용하여 만드는 자연수의 개수",
  "맨 앞자리에는 0이 올 수 없음에 주의하여 자리마다 올 수 있는 숫자의 개수를 곱합니다.",
  // [종류, 자릿수, 숫자…]
  () =>
    [3, 4, 5].flatMap((size) =>
      rowsOf(
        [
          range(0, 2),
          [3, 4],
          ...Array.from({ length: size }, () => range(0, 7)),
        ],
        ([kind, len, ...d]) =>
          d.every((x, i) => !i || x > d[i - 1]) &&
          (kind === 0 || d.some((x) => x % 2 === kind % 2)) &&
          (d[0] === 0 || thin(3, len, ...d)) &&
          thin(2, kind, len, ...d),
      ),
    ),
  ([kind, len, ...d]) =>
    view(
      `다음 숫자 중에서 중복을 허용하여 만들 수 있는 ${NUM[len]} 자리 ${PARITY[kind]}의 개수를 구하시오.`,
      (t) => plainList(d, t),
      () =>
        numberAnswer(
          d.filter((x) => x).length *
            d.length ** (len - 2) *
            (kind ? d.filter((x) => x % 2 === kind % 2).length : d.length),
        ),
      (answer) => {
        let n = 0;
        for (let x = 10 ** (len - 1); x < 10 ** len; x++)
          if (
            (!kind || x % 2 === kind % 2) &&
            [...String(x)].every((c) => d.includes(Number(c)))
          )
            n++;
        return is(answer, n);
      },
    ),
);
const mapSets = (m: number, n: number, t: boolean) =>
  listed(
    [
      setName("X", roster(range(1, m), t), t),
      setName("Y", roster(range(1, n), t), t),
    ],
    t,
  );
const repeatFunctions = repeat(
  "ps-repeat-permutation-functions",
  "중복순열로 함수의 개수 구하기",
  "정의역의 원소마다 공역의 원소를 하나씩 중복을 허용하여 대응시킵니다.",
  // [X 의 크기, Y 의 크기, 정해진 자리(0 = 없음), 그 값]
  () =>
    rowsOf(
      [range(2, 6), range(2, 7), range(0, 3), range(1, 7)],
      ([m, n, at, c]) =>
        n ** m <= 3200 &&
        (at === 0
          ? c === 1
          : at <= m && c <= n && m > 2 && thin(3, m, n, at, c)),
    ),
  ([m, n, at, c]) =>
    view(
      `다음 두 집합 ${it("X")}, ${it("Y")}에 대하여 ${it("X")}에서 ${it("Y")}로의 함수 $f$${at ? ` 중에서 $f(${at})=${c}$인 것` : ""}의 개수를 구하시오.`,
      (t) => mapSets(m, n, t),
      () => numberAnswer(n ** (at ? m - 1 : m)),
      (answer) =>
        is(
          answer,
          countWords(n, m, (v) => !at || v[at - 1] === c - 1),
        ),
    ),
);

// ───────────────────────── 같은 것이 있는 순열 ─────────────────────────

const LETTERS = "abcdefg";
/** 마지막에 놓은 것을 하나씩 빼며 센다. */
const arranged = (c: readonly number[]): number =>
  c.every((k) => !k)
    ? 1
    : c.reduce(
        (sum, k, i) =>
          k ? sum + arranged(c.map((x, j) => (j === i ? x - 1 : x))) : sum,
        0,
      );
const spelled = (c: readonly number[], names: readonly (string | number)[]) =>
  c.flatMap((k, i) => Array<string | number>(k).fill(names[i]));
const total = (c: readonly number[]) => c.reduce((s, k) => s + k, 0);
const quotient = (c: readonly number[]) =>
  c.reduce((v, k) => v / factorial(k), factorial(total(c)));
const letterRows = [2, 3, 4].flatMap((k) =>
  rowsOf(
    Array.from({ length: k }, () => range(1, 5)),
    (c) =>
      total(c) >= 4 &&
      total(c) <= 8 &&
      c.some((x) => x > 1) &&
      quotient(c) <= 1700,
  ),
);
const multisetLetters = same(
  "ps-multiset-letters",
  "같은 것이 있는 문자를 일렬로 나열하기",
  "전체 개수의 계승을 같은 것의 개수의 계승으로 각각 나눕니다.",
  letterRows,
  (c) =>
    view(
      "다음 문자를 모두 일렬로 나열하는 경우의 수를 구하시오.",
      (t) => plainList(spelled(c, [...LETTERS]), t),
      () => numberAnswer(quotient(c)),
      (answer) => is(answer, arranged(c)),
    ),
);
const multisetDigits = same(
  "ps-multiset-digits",
  "같은 숫자가 있을 때 만들 수 있는 자연수의 개수",
  "전체 경우의 수에서 맨 앞자리가 0인 경우의 수를 뺍니다.",
  // [0 의 개수, 다른 숫자의 개수 셋, 첫 숫자]
  () =>
    rowsOf(
      [range(1, 3), range(1, 4), range(1, 3), range(0, 2), range(1, 5)],
      ([z, a, b, c, s]) => {
        const n = z + a + b + c;
        return n >= 4 && n <= 7 && z * a * b > 1 && thin(3, z, a, b, c, s);
      },
    ),
  ([z, a, b, c, s]) => {
    const counts = [z, a, b, c];
    const digits = [0, s, s + 1, s + 3];
    return view(
      `다음 숫자를 모두 사용하여 만들 수 있는 ${NUM[total(counts)]} 자리 자연수의 개수를 구하시오.`,
      (t) => plainList(spelled(counts, digits), t),
      () => numberAnswer(quotient(counts) - quotient([z - 1, a, b, c])),
      (answer) =>
        is(
          answer,
          [1, 2, 3].reduce(
            (sum, i) =>
              counts[i]
                ? sum + arranged(counts.map((x, j) => (j === i ? x - 1 : x)))
                : sum,
            0,
          ),
        ),
    );
  },
);
const fixedOrder = same(
  "ps-multiset-fixed-order",
  "순서가 정해진 문자가 있는 순열",
  "순서가 정해진 문자를 모두 같은 문자로 생각하여 나열합니다.",
  // [문자의 개수, 순서가 정해진 문자의 자리 …]
  () =>
    [2, 3].flatMap((k) =>
      rowsOf(
        [range(4, 7), ...Array.from({ length: k }, () => range(0, 6))],
        ([n, ...at]) =>
          new Set(at).size === k &&
          at.every((x) => x < n) &&
          thin(k === 2 ? 1 : 4, n, ...at),
      ),
    ),
  ([n, ...at]) => {
    const k = at.length;
    const names = at.map((i) => `$${LETTERS[i]}$`);
    // 정해진 문자는 차례대로만 놓는다: [놓은 정해진 문자, 놓은 나머지]
    const place = (i: number, j: number): number =>
      i === k && j === n - k
        ? 1
        : (i < k ? place(i + 1, j) : 0) +
          (j < n - k ? (n - k - j) * place(i, j + 1) : 0);
    return view(
      `다음 문자를 모두 일렬로 나열할 때, ${
        k === 2
          ? `${names[0]}가 ${names[1]}보다 앞에 오는`
          : `${names.join(", ")}가 이 순서대로 놓이는`
      } 경우의 수를 구하시오.`,
      (t) => plainList([...LETTERS.slice(0, n)], t),
      () => numberAnswer(factorial(n) / factorial(k)),
      (answer) => is(answer, place(0, 0)),
    );
  },
);
/** 한 칸씩 오른쪽 · 위로 가는 길의 수를 더해 가며 센다. */
const paths = (dx: number, dy: number): number =>
  dx && dy ? paths(dx - 1, dy) + paths(dx, dy - 1) : 1;
const MOVES =
  "좌표평면에서 $x$축의 양의 방향 또는 $y$축의 양의 방향으로 $1$만큼씩 이동할 때, 다음";
const A = "점 $\\mathrm{A}$에서";
const gridPaths = same(
  "ps-grid-paths",
  "한 칸씩 이동하는 경로의 수",
  "두 방향의 이동을 각각 같은 문자로 생각하여 일렬로 나열합니다.",
  () =>
    rowsOf(
      [range(-2, 2), range(-2, 2), range(2, 7), range(2, 6)],
      ([, , dx, dy]) => dx + dy <= 10,
      // 옮기기만 한 같은 문항이 겹치지 않게 이동량마다 출발점을 둘만 둔다.
    ).filter(([x, y, dx, dy]) =>
      [0, 1].some(
        (k) =>
          x === ((dx + 2 * dy + 3 * k) % 5) - 2 &&
          y === ((2 * dx + dy + k) % 5) - 2,
      ),
    ),
  ([x, y, dx, dy]) =>
    view(
      `${MOVES} ${A} 점 $\\mathrm{B}$까지 가는 경우의 수를 구하시오.`,
      (t) =>
        listed([spotOf("A", [x, y], t), spotOf("B", [x + dx, y + dy], t)], t),
      () => numberAnswer(choose(dx + dy, dx)),
      (answer) => is(answer, paths(dx, dy)),
    ),
);
const gridVia = same(
  "ps-grid-paths-via-point",
  "한 점을 지나거나 지나지 않는 경로의 수",
  "지나는 점까지의 경로의 수와 그 점부터의 경로의 수를 곱합니다. 지나지 않는 경로의 수는 전체에서 뺍니다.",
  // [A 에서 P 까지 가로 · 세로, P 에서 B 까지 가로 · 세로, 지나지 않는가]
  () =>
    rowsOf(
      [range(1, 4), range(1, 4), range(1, 4), range(1, 4), [0, 1]],
      ([a, b, c, d, not]) =>
        a + b + c + d <= 9 && a + b + c + d >= 5 && thin(2, a, b, c, d, not),
    ),
  ([a, b, c, d, not]) =>
    view(
      `${MOVES} ${A} 점 $\\mathrm{P}$를 ${not ? "지나지 않고" : "지나"} 점 $\\mathrm{B}$까지 가는 경우의 수를 구하시오.`,
      (t) =>
        listed(
          [
            spotOf("A", [0, 0], t),
            spotOf("P", [a, b], t),
            spotOf("B", [a + c, b + d], t),
          ],
          t,
        ),
      () => {
        const via = choose(a + b, a) * choose(c + d, c);
        return numberAnswer(not ? choose(a + b + c + d, a + c) - via : via);
      },
      (answer) => {
        // 한 칸씩 가면서 P 를 지났는지 함께 적는다.
        const walk = (x: number, y: number, met: boolean): number => {
          const now = met || (x === a && y === b);
          if (x === a + c && y === b + d) return now === !not ? 1 : 0;
          return (
            (x < a + c ? walk(x + 1, y, now) : 0) +
            (y < b + d ? walk(x, y + 1, now) : 0)
          );
        };
        return is(answer, walk(0, 0, false));
      },
    ),
);

// ───────────────────────── 중복조합 ─────────────────────────

const chosen = (n: number, r: number) => choose(n + r - 1, r);
/** n 종류에서 r 개: 마지막 종류를 택한 개수로 나누어 더한다. */
const chosenAgain = (n: number, r: number): number =>
  n === 1
    ? 1
    : range(0, r).reduce((sum, k) => sum + chosenAgain(n - 1, r - k), 0);
const multiValue = multi(
  "ps-repeat-combination-value",
  "중복조합의 수 계산",
  "서로 다른 n개에서 r개를 택하는 중복조합의 수는 n+r-1개에서 r개를 택하는 조합의 수와 같습니다.",
  () =>
    rowsOf(
      [range(2, 10), range(2, 10)],
      ([n, r]) => chosen(n, r) <= 800 && (n > 2 || r % 3 === 0),
    ),
  ([n, r]) =>
    view(
      VALUE,
      (t) => H(n, r, t),
      () => numberAnswer(chosen(n, r)),
      (answer) => is(answer, chosenAgain(n, r)),
    ),
);
const multiEquation = multi(
  "ps-repeat-combination-equation",
  "중복조합의 수를 알 때 전체 개수나 뽑는 개수 구하기",
  "중복조합의 수를 조합의 수로 바꾸어 나타냅니다.",
  // [0, n, r] nHr = 값, n · [1, n, r] nHr = 값, r · [2, n, r] nHr = mCr, n
  () => [
    ...rowsOf([[0], range(3, 14), [2, 3]], ([, n, r]) => chosen(n, r) <= 600),
    ...rowsOf([[1], [3, 4], range(2, 12)], ([, n, r]) => chosen(n, r) <= 500),
    ...rowsOf([[2], range(3, 9), range(2, 6)]),
  ],
  ([mode, n, r]) =>
    view(
      `다음 등식을 만족시키는 자연수 $${mode === 1 ? "r" : "n"}$의 값을 구하시오.`,
      (t) =>
        mode === 2
          ? `${H("n", r, t)}=${C(n + r - 1, r, t)}`
          : `${mode ? H(n, "r", t) : H("n", r, t)}=${chosen(n, r)}`,
      () => numberAnswer(mode === 1 ? r : n),
      (answer) => {
        const right = mode === 2 ? PASCAL[n + r - 1][r] : chosenAgain(n, r);
        const works = range(1, 16).filter(
          (x) =>
            PASCAL[mode === 1 ? n + x - 1 : x + r - 1][mode === 1 ? x : r] ===
            right,
        );
        return works.length === 1 && is(answer, works[0]);
      },
    ),
);
const SETS = ["abcde", "xyzw", "pqrs"];
const multiChoose = multi(
  "ps-repeat-combination-choose",
  "중복을 허용하여 택하는 경우의 수",
  "순서를 생각하지 않고 중복을 허용하여 택하므로 중복조합의 수입니다.",
  // [문자의 묶음, 문자의 개수, 택하는 개수]
  () =>
    rowsOf(
      [range(0, 2), range(2, 5), range(2, 12)],
      // 문자만 다른 같은 문항이 겹치지 않게 (개수, 택하는 수)마다 묶음을 하나만 쓴다.
      ([s, n, r]) => s === (n > 4 ? 0 : (n + r) % 3) && chosen(n, r) <= 800,
    ),
  ([s, n, r]) =>
    view(
      `다음 문자 중에서 중복을 허용하여 $${r}$개를 택하는 경우의 수를 구하시오.`,
      (t) => plainList([...SETS[s].slice(0, n)], t),
      () => numberAnswer(chosen(n, r)),
      (answer) => is(answer, chosenAgain(n, r)),
    ),
);
const UNKNOWN = ["x", "y", "z", "w"];
const triple = (k: number) => `$(${UNKNOWN.slice(0, k).join(",\\ ")})$`;
const named = (k: number) =>
  UNKNOWN.slice(0, k)
    .map((x) => `$${x}$`)
    .join(", ");
/** 합이 n(이하)이고 문자마다 하한이 있는 정수의 묶음을 모두 센다. */
const solutions = (
  lows: readonly number[],
  n: number,
  upTo: boolean,
): number =>
  lows.length === 0
    ? n === 0 || (upTo && n > 0)
      ? 1
      : 0
    : range(lows[0], n).reduce(
        (sum, x) => sum + solutions(lows.slice(1), n - x, upTo),
        0,
      );
const EQUATIONS = (kind: number) =>
  rowsOf(
    [[2, 3, 4], range(3, 14), [0, 1]],
    ([k, n, upTo]) =>
      n >= k + 1 &&
      chosen(k + upTo, n) <= 500 &&
      (k > 2 || n % 3 === 0) &&
      thin(2, kind, k, n, upTo),
  );
const equationText = (k: number, n: number, upTo: number, t: boolean) =>
  `${UNKNOWN.slice(0, k).join(" + ")}${upTo ? LE(t) : "="}${n}`;
const equationType = (positive: boolean) =>
  multi(
    positive ? "ps-equation-positive" : "ps-equation-nonnegative",
    positive
      ? "방정식과 부등식의 자연수인 해의 개수"
      : "방정식과 부등식의 음이 아닌 정수인 해의 개수",
    positive
      ? "문자마다 1씩 먼저 나누어 준 뒤 남은 수로 중복조합을 이용합니다."
      : "서로 다른 문자에서 중복을 허용하여 합만큼 택하는 중복조합의 수와 같습니다. 부등식은 남는 수를 새 문자로 놓습니다.",
    () => EQUATIONS(positive ? 1 : 0),
    ([k, n, upTo]) =>
      view(
        `다음 ${upTo ? "부등식" : "방정식"}을 만족시키는 ${positive ? "자연수" : "음이 아닌 정수"} ${named(k)}의 순서쌍 ${triple(k)}의 개수를 구하시오.`,
        (t) => equationText(k, n, upTo, t),
        () => numberAnswer(chosen(k + upTo, positive ? n - k : n)),
        (answer) =>
          is(
            answer,
            solutions(Array<number>(k).fill(positive ? 1 : 0), n, upTo === 1),
          ),
      ),
  );
const equationNonnegative = equationType(false);
const equationPositive = equationType(true);
const equationBounds = multi(
  "ps-equation-lower-bounds",
  "문자마다 범위가 다른 방정식의 정수인 해의 개수",
  "문자마다 가장 작은 값을 먼저 빼어 음이 아닌 정수인 해의 개수로 바꿉니다.",
  // [합, x · y · z 의 하한]
  () =>
    rowsOf(
      [range(5, 14), range(-1, 3), range(-1, 3), range(-1, 3)],
      ([n, ...low]) => {
        const rest = n - total(low);
        return (
          rest >= 2 && rest <= 9 && new Set(low).size > 1 && thin(5, n, ...low)
        );
      },
    ),
  ([n, ...low]) =>
    view(
      `다음을 모두 만족시키는 정수 ${named(3)}의 순서쌍 ${triple(3)}의 개수를 구하시오.`,
      (t) =>
        listed(
          [
            equationText(3, n, 0, t),
            ...low.map((a, i) => `${UNKNOWN[i]}${t ? " \\ge " : "≥"}${a}`),
          ],
          t,
        ),
      () => numberAnswer(chosen(3, n - total(low))),
      (answer) => {
        let count = 0;
        for (let x = low[0]; x <= n + 9; x++)
          for (let y = low[1]; y <= n + 9; y++)
            if (n - x - y >= low[2]) count++;
        return is(answer, count);
      },
    ),
);
const SUMS = [
  ["a", "b"],
  ["x", "y"],
  ["a", "b", "c"],
  ["x", "y", "z"],
  ["a", "b", "c", "d"],
  ["x", "y", "z", "w"],
];
const expansionTerms = multi(
  "ps-expansion-term-count",
  "전개식에서 서로 다른 항의 개수",
  "서로 다른 문자에서 중복을 허용하여 차수만큼 택하는 중복조합의 수와 같습니다. 서로 다른 문자의 식을 곱하면 항의 개수도 곱합니다.",
  // [앞의 식, 차수, 뒤의 식(-1 = 없음), 차수]
  () =>
    rowsOf(
      [range(0, 5), range(2, 9), [-1, 0, 1, 2, 3], range(1, 4)],
      ([p, m, s, n]) =>
        s < 0
          ? n === 1 && chosen(SUMS[p].length, m) <= 220
          : p !== s &&
            p < 4 &&
            SUMS[p][0] !== SUMS[s][0] &&
            m <= 5 &&
            n > 1 &&
            chosen(SUMS[p].length, m) * chosen(SUMS[s].length, n) <= 200 &&
            thin(3, p, m, s, n),
    ),
  ([p, m, s, n]) =>
    view(
      "다음 식을 전개할 때 생기는 서로 다른 항의 개수를 구하시오.",
      (t) =>
        `${power(`(${SUMS[p].join(" + ")})`, m, t)}${s < 0 ? "" : power(`(${SUMS[s].join(" + ")})`, n, t)}`,
      () =>
        numberAnswer(
          chosen(SUMS[p].length, m) * (s < 0 ? 1 : chosen(SUMS[s].length, n)),
        ),
      (answer) => {
        const kinds = (k: number, d: number) =>
          solutions(Array<number>(k).fill(0), d, false);
        return is(
          answer,
          kinds(SUMS[p].length, m) * (s < 0 ? 1 : kinds(SUMS[s].length, n)),
        );
      },
    ),
);
const monotone = multi(
  "ps-repeat-combination-functions",
  "함숫값의 크기 순서가 정해진 함수의 개수",
  "공역에서 중복을 허용하여 택한 수를 작은 것부터 차례로 대응시키면 됩니다.",
  // [X 의 크기, 순서가 정해진 원소의 개수, Y 의 크기]
  () =>
    rowsOf(
      [range(3, 5), range(2, 5), range(2, 7)],
      ([m, k, n]) =>
        k <= m && n ** m <= 3200 && chosen(n, k) * n ** (m - k) <= 900,
    ),
  ([m, k, n]) =>
    view(
      `집합 $${setName("X", roster(range(1, m), true), true)}$에서 집합 $${setName("Y", roster(range(1, n), true), true)}$로의 함수 $f$ 중에서 다음을 만족시키는 것의 개수를 구하시오.`,
      (t) =>
        range(1, k)
          .map((i) => `f(${i})`)
          .join(LE(t)),
      () => numberAnswer(chosen(n, k) * n ** (m - k)),
      (answer) =>
        is(
          answer,
          countWords(n, m, (v) =>
            range(1, k - 1).every((i) => v[i - 1] <= v[i]),
          ),
        ),
    ),
);

// ───────────────────────── 이항정리 ─────────────────────────

/** (ax + b) 를 한 번씩 곱해 계수를 쌓는다. 낮은 차수부터. */
const raised = (a: number, b: number, n: number) => {
  let c = [1];
  for (let i = 0; i < n; i++)
    c = [...c, 0].map((v, k) => v * b + (k ? c[k - 1] * a : 0));
  return c;
};
const twoTerms = (a: number, b: number, letter: string) =>
  sumOf([
    [a, "x"],
    [b, letter],
  ]);
const expand = theorem(
  "ps-binomial-expand",
  "이항정리를 이용한 식의 전개",
  "이항계수를 차례로 구하여 항마다 곱합니다.",
  // [문자가 둘인가, a, b, n]
  () =>
    rowsOf(
      [[0, 1], range(1, 3), nonzero(3), [4, 5, 6]],
      ([two, a, b, n]) =>
        coprime(a, b) &&
        (n < 6 || (a === 1 && Math.abs(b) < 3)) &&
        (n < 5 || a * Math.abs(b) < 5) &&
        (two === 0 || a * Math.abs(b) < 5),
    ),
  ([two, a, b, n]) =>
    view(
      "다음 식을 전개하시오.",
      (t) => power(`(${twoTerms(a, b, two ? "y" : "")})`, n, t),
      () =>
        polyAnswer(
          collect(
            range(0, n).map((k) =>
              term(n - k, two ? k : 0, 0, choose(n, k) * a ** (n - k) * b ** k),
            ),
          ),
        ),
      (answer) => {
        const p = readPolyAnswer(answer);
        return (
          p !== null &&
          agreesEverywhere(
            ([x, y]) => rational((a * x + b * (two ? y : 1)) ** n),
            p,
            two ? 2 : 1,
            n,
          )
        );
      },
    ),
);
const xPower = (e: number) =>
  e === 0
    ? "상수항"
    : `$${e === 1 ? "x" : e > 0 ? `x^{${e}}` : `\\frac{1}{x${e < -1 ? `^{${-e}}` : ""}}`}$의 계수`;
const coefficient = theorem(
  "ps-binomial-coefficient",
  "전개식에서 특정한 항의 계수 구하기",
  "일반항에서 문자의 차수가 구하는 항과 같은 항을 찾습니다.",
  () =>
    rowsOf(
      [range(1, 3), nonzero(3), range(4, 9), range(1, 8)],
      ([a, b, n, k]) => {
        const v = choose(n, k) * a ** k * Math.abs(b) ** (n - k);
        return (
          k < n &&
          a * Math.abs(b) > 1 - (n > 6 ? 1 : 0) &&
          coprime(a, b) &&
          v <= 3000
        );
      },
    ).filter((v) => thin(2, ...v)),
  ([a, b, n, k]) =>
    view(
      `다음 식의 전개식에서 ${xPower(k)}를 구하시오.`,
      (t) => power(`(${poly([a, b], t)})`, n, t),
      () => numberAnswer(choose(n, k) * a ** k * b ** (n - k)),
      (answer) => is(answer, raised(a, b, n)[k]),
    ),
);
const pairPower = (i: number, j: number) =>
  `${i === 1 ? "x" : `x^{${i}}`}${j === 1 ? "y" : `y^{${j}}`}`;
const coefficientPair = theorem(
  "ps-binomial-coefficient-two-variables",
  "문자가 두 개인 전개식에서 계수 구하기",
  "일반항에서 두 문자의 차수가 각각 구하는 항과 같은 항을 찾습니다.",
  () =>
    rowsOf(
      [range(1, 3), nonzero(3), range(4, 8), range(1, 7)],
      ([a, b, n, k]) => {
        const v = choose(n, k) * a ** k * Math.abs(b) ** (n - k);
        return k < n && a * Math.abs(b) > 1 && coprime(a, b) && v <= 3000;
      },
    ).filter((v) => thin(2, 5, ...v)),
  ([a, b, n, k]) =>
    view(
      `다음 식의 전개식에서 $${pairPower(k, n - k)}$의 계수를 구하시오.`,
      (t) => power(`(${twoTerms(a, b, "y")})`, n, t),
      () => numberAnswer(choose(n, k) * a ** k * b ** (n - k)),
      (answer) => is(answer, raised(a, b, n)[k]),
    ),
);
const laurent = theorem(
  "ps-binomial-coefficient-with-reciprocal",
  "분모에 문자가 있는 전개식에서 계수 구하기",
  "일반항에서 문자의 지수를 식으로 나타내어 구하는 항의 지수와 비교합니다.",
  // [a, p, b, q, n, i]: (a x^p + b/x^q)^n 에서 앞의 항을 i 번
  () =>
    rowsOf(
      [range(1, 3), [1, 2], nonzero(3), [1, 2], range(4, 8), range(1, 7)],
      ([a, p, b, s, n, i]) => {
        const v = choose(n, i) * a ** i * Math.abs(b) ** (n - i);
        const e = p * i - s * (n - i);
        return (
          i < n &&
          coprime(a, b) &&
          v <= 1500 &&
          Math.abs(e) <= 9 &&
          thin(e === 0 ? 1 : 7, a, p, b, s, n, i)
        );
      },
    ),
  ([a, p, b, s, n, i]) => {
    const e = p * i - s * (n - i);
    return view(
      `다음 식의 전개식에서 ${xPower(e)}${e ? "를" : "을"} 구하시오.`,
      (t) => {
        const up = p === 1 ? "x" : power("x", p, t);
        const down = s === 1 ? "x" : power("x", s, t);
        const first = `${a === 1 ? "" : a}${up}`;
        const second = t
          ? `\\frac{${Math.abs(b)}}{${down}}`
          : `${Math.abs(b)}/${down}`;
        const body = `${first} ${b < 0 ? "-" : "+"} ${second}`;
        return power(t ? `\\left(${body}\\right)` : `(${body})`, n, t);
      },
      () => numberAnswer(choose(n, i) * a ** i * b ** (n - i)),
      (answer) => {
        // 한 번씩 곱하며 차수마다 계수를 모은다.
        let sums = new Map([[0, 1]]);
        for (let k = 0; k < n; k++) {
          const next = new Map<number, number>();
          for (const [d, c] of sums)
            for (const [step, w] of [
              [p, a],
              [-s, b],
            ])
              next.set(d + step, (next.get(d + step) ?? 0) + c * w);
          sums = next;
        }
        return is(answer, sums.get(e) ?? 0);
      },
    );
  },
);
const findConstant = theorem(
  "ps-binomial-find-constant",
  "전개식의 계수로 상수 구하기",
  "일반항으로 나타낸 계수를 주어진 값과 비교하여 방정식을 풉니다.",
  // [문자의 자리(0 = x+a, 1 = ax+1), a, n, k]
  () =>
    rowsOf(
      [[0, 1], range(1, 5), range(4, 8), range(1, 7)],
      ([side, a, n, k]) => {
        const e = side ? k : n - k;
        return k < n && e <= 4 && a > 1 && choose(n, k) * a ** e <= 2500;
      },
    ),
  ([side, a, n, k]) => {
    const e = side ? k : n - k;
    return view(
      `다음 식의 전개식에서 ${xPower(k)}가 $${choose(n, k) * a ** e}$일 때, 양수 $a$의 값을 구하시오.`,
      (t) => power(side ? "(ax + 1)" : "(x + a)", n, t),
      () => numberAnswer(a),
      (answer) => {
        const right = PASCAL[n][k] * a ** e;
        const works = range(1, 48).filter((x) => {
          const v = x / 4;
          return (
            Math.abs(raised(side ? v : 1, side ? 1 : v, n)[k] - right) < 1e-6
          );
        });
        return works.length === 1 && is(answer, works[0] / 4);
      },
    );
  },
);
const productCoefficient = theorem(
  "ps-binomial-product-coefficient",
  "두 식의 곱의 전개식에서 계수 구하기",
  "두 전개식에서 차수의 합이 구하는 차수가 되는 항끼리 곱하여 더합니다.",
  // (x + a)^m (x + b)^n 의 x^k
  () =>
    rowsOf(
      [nonzero(3), [2, 3, 4, 5], nonzero(3), [2, 3, 4, 5], [1, 2, 3, 4, 5, 6]],
      ([a, m, b, n, k]) =>
        a > b &&
        m + n <= 7 &&
        k < m + n &&
        (k <= 2 || k >= m + n - 2) &&
        thin(4, a, m, b, n, k),
    ),
  ([a, m, b, n, k]) =>
    view(
      `다음 식의 전개식에서 ${xPower(k)}를 구하시오.`,
      (t) =>
        `${power(`(${poly([1, a], t)})`, m, t)}${power(`(${poly([1, b], t)})`, n, t)}`,
      () =>
        numberAnswer(
          range(Math.max(0, k - n), Math.min(m, k)).reduce(
            (sum, i) =>
              sum +
              choose(m, i) * a ** (m - i) * choose(n, k - i) * b ** (n - k + i),
            0,
          ),
        ),
      (answer) => {
        const [f, g] = [raised(1, a, m), raised(1, b, n)];
        return is(
          answer,
          f.reduce((sum, c, i) => sum + c * (g[k - i] ?? 0), 0),
        );
      },
    ),
);

// ───────────────────────── 이항계수의 성질 ─────────────────────────

const DOTS = (t: boolean) => (t ? "\\cdots" : "⋯");
/** 앞의 셋과 마지막 하나만 적은 합. 좁은 단에서는 ⋯ 앞에서 줄이 바뀐다. */
const longSum = (
  parts: readonly string[],
  last: string,
  t: boolean,
  signs: readonly string[] = ["+", "+", "+", "+"],
) =>
  `${parts.map((p, i) => `${i ? ` ${signs[i - 1]} ` : ""}${p}`).join("")} ${signs[parts.length - 1]} ${t ? "\\allowbreak " : ""}${DOTS(t)} ${signs[signs.length - 1]} ${last}`;
/** 이항계수의 합 [방식, n]: 0 전부, 1 부호가 번갈아, 2 홀수 번째, 3 짝수 번째, 4 첫 항을 뺌, 5 양 끝을 뺌. */
const indexes = (mode: number, n: number) =>
  range(0, n).filter((k) =>
    mode === 2
      ? k % 2 === 1
      : mode === 3
        ? k % 2 === 0
        : mode === 4
          ? k > 0
          : mode === 5
            ? k > 0 && k < n
            : true,
  );
const coefficientSum = nature(
  "ps-binomial-coefficient-sum",
  "이항계수의 합",
  "이항정리의 두 문자에 1과 1, 또는 1과 -1을 대입한 식을 이용합니다.",
  () =>
    rowsOf(
      [range(0, 5), range(6, 13)],
      ([mode, n]) => mode !== 1 || n % 3 === 0,
    ),
  ([mode, n]) => {
    const at = indexes(mode, n);
    return view(
      "다음 식의 값을 구하시오.",
      (t) =>
        at.length > 4
          ? longSum(
              at.slice(0, 3).map((k) => C(n, k, t)),
              C(n, at.at(-1)!, t),
              t,
              mode === 1 ? ["-", "+", "-", n % 2 ? "-" : "+"] : undefined,
            )
          : at.map((k) => C(n, k, t)).join(" + "),
      () =>
        numberAnswer(
          [2 ** n, 0, 2 ** (n - 1), 2 ** (n - 1), 2 ** n - 1, 2 ** n - 2][mode],
        ),
      (answer) =>
        is(
          answer,
          at.reduce(
            (sum, k) => sum + PASCAL[n][k] * (mode === 1 && k % 2 ? -1 : 1),
            0,
          ),
        ),
    );
  },
);
const coefficientSumEquation = nature(
  "ps-binomial-coefficient-sum-equation",
  "이항계수의 합으로 자연수 구하기",
  "이항계수의 합을 2의 거듭제곱으로 나타내어 지수를 비교합니다.",
  // [방식(0 전부, 4 첫 항을 뺌, 5 양 끝을 뺌), n]
  () => rowsOf([[0, 4, 5], range(4, 12)]),
  ([mode, n]) => {
    const first = mode ? 1 : 0;
    return view(
      "다음 등식을 만족시키는 자연수 $n$의 값을 구하시오.",
      (t) =>
        `${longSum(
          range(first, first + 2).map((k) => C("n", k, t)),
          C("n", mode === 5 ? "n-1" : "n", t),
          t,
        )}=${2 ** n - (mode === 0 ? 0 : mode - 3)}`,
      () => numberAnswer(n),
      (answer) => {
        const sum = (x: number) =>
          indexes(mode, x).reduce((s, k) => s + PASCAL[x][k], 0);
        const works = range(1, 20).filter((x) => sum(x) === sum(n));
        return works.length === 1 && is(answer, works[0]);
      },
    );
  },
);
const powerSum = nature(
  "ps-binomial-coefficient-power-sum",
  "거듭제곱이 곱해진 이항계수의 합",
  "이항정리에 알맞은 수를 대입하여 하나의 거듭제곱으로 나타냅니다.",
  // Σ nCk aᵏ (부호 s)
  () =>
    rowsOf(
      [range(2, 9), range(5, 9), [1, -1]],
      ([a, n, s]) => Math.abs(1 + s * a) ** n <= 10000 && (s > 0 || a > 2),
    ),
  ([a, n, s]) =>
    view(
      "다음 식의 값을 구하시오.",
      (t) =>
        longSum(
          [
            C(n, 0, t),
            `${C(n, 1, t)}${TIMES(t)}${a}`,
            `${C(n, 2, t)}${TIMES(t)}${power(String(a), 2, t)}`,
          ],
          `${C(n, n, t)}${TIMES(t)}${power(String(a), n, t)}`,
          t,
          s > 0 ? undefined : ["-", "+", "-", n % 2 ? "-" : "+"],
        ),
      () => numberAnswer((1 + s * a) ** n),
      (answer) =>
        is(
          answer,
          range(0, n).reduce((sum, k) => sum + PASCAL[n][k] * (s * a) ** k, 0),
        ),
    ),
);
const halfSum = nature(
  "ps-binomial-coefficient-half-sum",
  "이항계수의 대칭성을 이용한 합",
  "양 끝에서 같은 거리에 있는 이항계수가 서로 같음을 이용합니다.",
  // [n, 뒤쪽 절반인가, 가운데를 넣는가]
  () =>
    rowsOf(
      [range(7, 14), [0, 1], [0, 1]],
      ([n, , middle]) => n % 2 === 0 || middle === 0,
    ),
  ([n, back, middle]) => {
    // 짝수면 가운데 항을 넣거나 빼고, 홀수면 꼭 절반이다.
    const size = n % 2 ? (n + 1) / 2 : n / 2 + middle;
    const at = back ? range(n - size + 1, n) : range(0, size - 1);
    return view(
      "다음 식의 값을 구하시오.",
      (t) =>
        at.length > 4
          ? longSum(
              at.slice(0, 3).map((k) => C(n, k, t)),
              C(n, at.at(-1)!, t),
              t,
            )
          : at.map((k) => C(n, k, t)).join(" + "),
      () =>
        numberAnswer(
          n % 2
            ? 2 ** (n - 1)
            : (2 ** n + (middle ? 1 : -1) * choose(n, n / 2)) / 2,
        ),
      (answer) =>
        is(
          answer,
          at.reduce((sum, k) => sum + PASCAL[n][k], 0),
        ),
    );
  },
);
const stick = nature(
  "ps-binomial-coefficient-diagonal-sum",
  "이항계수를 대각선 방향으로 더하기",
  "파스칼의 삼각형에서 이웃한 두 이항계수의 합이 아래 줄의 이항계수가 됨을 되풀이하여 이용합니다.",
  // [방식(0 = 아래 수가 같음, 1 = 아래 수도 커짐), 시작, 끝]
  () => [
    ...rowsOf(
      [[0], range(2, 5), range(6, 14)],
      ([, r, n]) => n - r >= 5 && choose(n + 1, r + 1) <= 1500,
    ),
    ...rowsOf(
      [[1], range(2, 6), range(5, 9)],
      ([, m, k]) => choose(m + k + 1, k) <= 1500,
    ),
  ],
  ([mode, a, b]) => {
    const at = mode
      ? range(0, b).map((k) => [a + k, k])
      : range(a, b).map((n) => [n, a]);
    return view(
      "다음 식의 값을 구하시오.",
      (t) =>
        longSum(
          at.slice(0, 3).map(([n, r]) => C(n, r, t)),
          C(at.at(-1)![0], at.at(-1)![1], t),
          t,
        ),
      () => numberAnswer(mode ? choose(a + b + 1, b) : choose(b + 1, a + 1)),
      (answer) =>
        is(
          answer,
          at.reduce((sum, [n, r]) => sum + PASCAL[n][r], 0),
        ),
    );
  },
);

export const HIGH_ARRANGEMENT_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  repeatValue,
  repeatEquation,
  repeatMixed,
  repeatDigits,
  repeatFunctions,
  multisetLetters,
  multisetDigits,
  fixedOrder,
  gridPaths,
  gridVia,
  multiValue,
  multiEquation,
  multiChoose,
  equationNonnegative,
  equationPositive,
  equationBounds,
  expansionTerms,
  monotone,
  expand,
  coefficient,
  coefficientPair,
  laurent,
  findConstant,
  productCoefficient,
  coefficientSum,
  coefficientSumEquation,
  powerSum,
  halfSum,
  stick,
];
