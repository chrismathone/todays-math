import type { ArithmeticV2Definition } from "../../types";
import {
  coprime,
  listed,
  lowest,
  q,
  surdValue,
  type Q,
  withRo,
} from "./algebraShared";
import { thin } from "./calculusShared";
import { rowsOf, view } from "./common2Shared";
import { nonzero, range, rational, namedAnswer, readNamed, once } from "./core";
import { typesOf } from "./expression";
import {
  answerOf,
  arrow,
  distance,
  dot,
  isOne,
  isWhole,
  lead,
  near,
  NUMBER,
  ONE,
  root,
  several,
  size,
  sorted,
  spotField,
  spotOf,
  sumOf,
  tuple,
  vec,
  whole,
  type Field,
} from "./geometryShared";
import { readDistinctRoots, rootsAnswer } from "./solutions";

const r = (n: number) => range(-n, n);
const v$ = (name: string) => `$${vec(name, true)}$`;
const A = v$("a");
const B = v$("b");
const m = (body: string) => `$\\mathrm{${body}}$`;
const ar$ = (name: string) => `$${arrow(name, true)}$`;

// ───────────────────────── 벡터의 연산 ─────────────────────────

const calc = typesOf("기하", "벡터", "벡터의 연산");
/** 정수 계수의 pa + qb + …  */
const mix = (c: readonly number[], t: boolean, names = "abc") =>
  sumOf(c.map((k, i) => [k, vec(names[i], t)] as const));
/** 분수 계수의 벡터식. 정규형: 문자마다 [분자, 분모]. */
const combination = (names: string, head = ""): Field => ({
  size: 2 * names.length,
  text(v, t) {
    let out = "";
    [...names].forEach((name, i) => {
      const [n, d] = [v[2 * i], v[2 * i + 1]];
      if (!n) return;
      const one = lead(whole(Math.abs(n), d), vec(name, t), t);
      out += out ? ` ${n < 0 ? "-" : "+"} ${one}` : `${n < 0 ? "-" : ""}${one}`;
    });
    return `${head && `${vec(head, t)}=`}${out || (t ? "\\vec{0}" : "0\u20d7")}`;
  },
  ok: (v) => v.every((n, i) => i % 2 === 1 || lowest(n, v[i + 1])),
  values: (v) => v.flatMap((n, i) => (i % 2 ? [] : [n / v[i + 1]])),
});
const TWO = answerOf(combination("ab"));
const THREE = answerOf(combination("abc"));
/** 벡터 자리에 넣어 보는 수. 유리수 계수의 일차식은 이 값들에서 같으면 같다. */
const TRIES = [
  [1, Math.SQRT2, Math.PI],
  [-0.7, 2.3, 1.9],
  [3.1, -1.3, 0.4],
];
const equalMix = (
  c: readonly number[] | null,
  truth: (x: readonly number[]) => number,
) => c !== null && TRIES.every((x) => near(dot(c, x), truth(x)));
/** k(pa + qb) */
const bracket = (k: number, body: string, first: boolean) =>
  first
    ? `${k === 1 ? "" : k === -1 ? "-" : k}(${body})`
    : ` ${k < 0 ? "-" : "+"} ${Math.abs(k) === 1 ? "" : Math.abs(k)}(${body})`;

const simplify = calc(
  "geo-vector-simplify",
  "벡터의 덧셈, 뺄셈, 실수배",
  "문자식을 계산하듯이 괄호를 풀고 같은 벡터끼리 모읍니다.",
  () =>
    rowsOf(
      [range(1, 4), nonzero(4), nonzero(3), nonzero(4), nonzero(4), nonzero(3)],
      ([k, p, s, l, u, w]) =>
        (k > 1 || Math.abs(l) > 1) &&
        l !== 1 &&
        k * p + l * u !== 0 &&
        k * s + l * w !== 0 &&
        thin(8, k, p, s, l, u, w),
    ),
  ([k, p, s, l, u, w]) =>
    view(
      "식을 간단히 하시오.",
      (t) =>
        `${bracket(k, mix([p, s], t), true)}${bracket(l, mix([u, w], t), false)}`,
      () => TWO.write(k * p + l * u, 1, k * s + l * w, 1),
      (answer) =>
        equalMix(
          TWO.read(answer),
          ([a, b]) => k * (p * a + s * b) + l * (u * a + w * b),
        ),
    ),
);
const simplifyThree = calc(
  "geo-vector-simplify-three",
  "세 벡터로 이루어진 식의 계산",
  "문자식을 계산하듯이 괄호를 풀고 같은 벡터끼리 모읍니다.",
  () =>
    rowsOf(
      [
        range(2, 4),
        nonzero(2),
        nonzero(2),
        nonzero(2),
        [-1, -2, -3],
        nonzero(2),
        nonzero(2),
        nonzero(2),
      ],
      (v) => {
        const sums = [1, 2, 3].map((i) => v[0] * v[i] + v[4] * v[4 + i]);
        return sums.filter((x) => x).length > 1 && thin(12, ...v);
      },
    ),
  ([k, a1, b1, c1, l, a2, b2, c2]) => {
    const [x, y] = [
      [a1, b1, c1],
      [a2, b2, c2],
    ];
    return view(
      "식을 간단히 하시오.",
      (t) => `${bracket(k, mix(x, t), true)}${bracket(l, mix(y, t), false)}`,
      () => THREE.write(...x.flatMap((n, i) => [k * n + l * y[i], 1])),
      (answer) =>
        equalMix(THREE.read(answer), (n) => k * dot(x, n) + l * dot(y, n)),
    );
  },
);
const LETTERS = "ABCDE";
/** 정규형: 시작점과 끝점의 번호. */
const ARROW: Field = {
  size: 2,
  text: ([i, j], t) => arrow(`${LETTERS[i]}${LETTERS[j]}`, t),
  ok: ([i, j]) => [i, j].every((n) => n >= 0 && n < 5) && i !== j,
  values: (v) => [...v],
};
const ARROWS = answerOf(ARROW);
/** 점 네 개의 차례. */
const ORDERS = once(() =>
  rowsOf(
    [range(0, 3), range(0, 3), range(0, 3), range(0, 3)],
    (v) => new Set(v).size === 4,
  ),
);
const FLIPS = once(() => rowsOf([[0, 1], [0, 1], [0, 1], range(0, 5)]));
const TURN = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
const chain = calc(
  "geo-vector-chain",
  "시점과 종점으로 나타낸 벡터의 합과 차",
  "뺄셈은 시점과 종점을 바꾼 벡터의 덧셈으로 고친 다음, 종점과 시점이 같은 것끼리 잇습니다.",
  // [길의 차례, 뒤집기와 놓는 차례]
  () =>
    ORDERS().flatMap((o, i) =>
      FLIPS()
        .flatMap((f, j) => {
          const first = TURN[f[3]][0];
          return !f[first] && f.slice(0, 3).some((x) => x) && thin(2, i, j)
            ? [[i, j]]
            : [];
        })
        .filter(() => o.length === 4),
    ),
  ([i, j]) => {
    const o = ORDERS()[i];
    const f = FLIPS()[j];
    const steps = TURN[f[3]].map((k) => ({
      sign: f[k] ? -1 : 1,
      ends: f[k] ? [o[k + 1], o[k]] : [o[k], o[k + 1]],
    }));
    return view(
      `네 점 ${m("A")}, ${m("B")}, ${m("C")}, ${m("D")}에 대하여 다음을 하나의 벡터로 나타내시오.`,
      (t) =>
        steps
          .map(({ sign, ends }, n) => {
            const body = arrow(ends.map((e) => LETTERS[e]).join(""), t);
            return n ? ` ${sign < 0 ? "-" : "+"} ${body}` : body;
          })
          .join(""),
      () => ARROWS.write(o[0], o[3]),
      // 점마다 위치를 정해 놓고 더한다.
      (answer) => {
        const at = [0.31, 1.7, -2.23, 4.9, 7.7];
        const v = ARROWS.read(answer);
        return (
          v !== null &&
          near(
            at[v[1]] - at[v[0]],
            steps.reduce(
              (s, { sign, ends }) => s + sign * (at[ends[1]] - at[ends[0]]),
              0,
            ),
          )
        );
      },
    );
  },
);
const SOLVED = answerOf(combination("ab", "x"));
const solve = calc(
  "geo-vector-equation",
  "벡터를 포함한 등식 풀기",
  "일차방정식을 풀듯이 구하는 벡터만 한쪽에 남깁니다.",
  // p(x + ka + lb) = qx + ua + wb
  () =>
    rowsOf(
      [range(2, 5), [-2, -1, 1, 2, 3], nonzero(3), nonzero(3), r(4), r(4)],
      ([p, s, k, l, u, w]) => {
        const d = p - s;
        return (
          d !== 0 &&
          (u !== 0 || w !== 0) &&
          [u - p * k, w - p * l].every((n) => n % d === 0) &&
          (u - p * k !== 0 || w - p * l !== 0) &&
          thin(4, p, s, k, l, u, w)
        );
      },
    ),
  ([p, s, k, l, u, w]) =>
    view(
      `다음 등식을 만족시키는 벡터 ${v$("x")}를 ${A}, ${B}로 나타내시오.`,
      (t) =>
        `${p}(${sumOf([
          [1, vec("x", t)],
          [k, vec("a", t)],
          [l, vec("b", t)],
        ])})=${sumOf([
          [s, vec("x", t)],
          [u, vec("a", t)],
          [w, vec("b", t)],
        ])}`,
      () => SOLVED.write(...q(u - p * k, p - s), ...q(w - p * l, p - s)),
      (answer) => {
        const c = SOLVED.read(answer);
        return (
          c !== null &&
          TRIES.every(([a, b]) => {
            const x = c[0] * a + c[1] * b;
            return near(p * (x + k * a + l * b), s * x + u * a + w * b);
          })
        );
      },
    ),
);
const PAIR = answerOf(combination("ab", "x"), combination("ab", "y"));
const system = calc(
  "geo-vector-system",
  "두 벡터를 구하는 연립방정식",
  "연립일차방정식을 풀듯이 한 벡터를 없앱니다.",
  // x·p + y·s = a, x·u + y·w = b
  () =>
    rowsOf(
      [range(1, 3), nonzero(3), range(1, 3), nonzero(3)],
      ([p, s, u, w]) => {
        const d = p * w - s * u;
        return d !== 0 && Math.abs(d) <= 7;
      },
    ),
  ([p, s, u, w]) => {
    const d = p * w - s * u;
    return view(
      `다음 두 등식을 만족시키는 벡터 ${v$("x")}, ${v$("y")}를 ${A}, ${B}로 나타내시오.`,
      (t) =>
        listed(
          [
            `${mix([p, s], t, "xy")}=${vec("a", t)}`,
            `${mix([u, w], t, "xy")}=${vec("b", t)}`,
          ],
          t,
        ),
      () => PAIR.write(...q(w, d), ...q(-s, d), ...q(-u, d), ...q(p, d)),
      (answer) => {
        const c = PAIR.read(answer);
        return (
          c !== null &&
          TRIES.every(([a, b]) => {
            const [x, y] = [c[0] * a + c[1] * b, c[2] * a + c[3] * b];
            return near(p * x + s * y, a) && near(u * x + w * y, b);
          })
        );
      },
    );
  },
);
/** 계수에 문자가 든 일차식 (αk + β). */
const linear = (a: number, b: number, name: string) =>
  // −2k + 1 은 1 − 2k 로 적는다.
  sumOf(
    a < 0 && b > 0
      ? [
          [b, ""],
          [a, name],
        ]
      : [
          [a, name],
          [b, ""],
        ],
  );
const FREE = `영벡터가 아닌 두 벡터 ${A}, ${B}가 서로 평행하지 않`;
const NAMES = ["m", "n"];
const equality = calc(
  "geo-vector-coefficients",
  "두 벡터가 서로 같을 때 실수 구하기",
  "평행하지 않은 두 벡터의 계수끼리 비교합니다.",
  // (p·m + s·n)a + (u·m + w·n)b = ca + db
  () =>
    rowsOf(
      [
        [1, 2, 3],
        [1, -1, 2, -2],
        [1, 2, 3],
        [1, -1, 2, -2],
        nonzero(4),
        nonzero(4),
      ],
      ([p, s, u, w, x, y]) => p * w - s * u !== 0 && thin(8, p, s, u, w, x, y),
    ),
  ([p, s, u, w, x, y]) => {
    const side = (a: number, b: number) =>
      sumOf([
        [a, "m"],
        [b, "n"],
      ]);
    const right = [p * x + s * y, u * x + w * y];
    return view(
      `${FREE}고 다음 등식이 성립할 때, 실수 $m$, $n$의 값을 구하시오.`,
      (t) =>
        `(${side(p, s)})${vec("a", t)} + (${side(u, w)})${vec("b", t)}=${
          right.some((n) => n) ? mix(right, t) : vec("0", t)
        }`,
      () => namedAnswer(NAMES, [rational(x), rational(y)]),
      (answer) => {
        const v = readNamed(answer, NAMES)?.map(
          ([n, d]) => Number(n) / Number(d),
        );
        return (
          !!v &&
          near(p * v[0] + s * v[1], right[0]) &&
          near(u * v[0] + w * v[1], right[1])
        );
      },
    );
  },
);
const parallel = calc(
  "geo-vector-parallel",
  "두 벡터가 평행할 때 실수 구하기",
  "한 벡터가 다른 벡터의 실수배입니다.",
  // pa + (αk + β)b 와 ua + wb
  () =>
    rowsOf(
      [nonzero(3), [1, 2, -1], r(3), nonzero(4), nonzero(6)],
      ([p, a, b, u, w]) =>
        (p * w - b * u) % (a * u) === 0 &&
        coprime(u, w) &&
        u !== p &&
        thin(2, p, a, b, u, w),
    ),
  ([p, a, b, u, w]) =>
    view(
      `${FREE}고 다음 두 벡터가 서로 평행할 때, 실수 $k$의 값을 구하시오.`,
      (t) => {
        const c = linear(a, b, "k");
        const body = vec("b", t);
        const left = mix([p], t);
        return listed(
          [
            b
              ? `${left} + (${c})${body}`
              : `${left} ${a < 0 ? "-" : "+"} ${linear(Math.abs(a), 0, "k")}${body}`,
            mix([u, w], t),
          ],
          t,
        );
      },
      () => ONE.write(whole((p * w - b * u) / (a * u))),
      (answer) => {
        const k = ONE.read(answer)?.[0];
        // 두 벡터의 a, b 의 계수의 비가 같다.
        return k !== undefined && near((a * k + b) / p, w / u);
      },
    ),
);
const collinear = calc(
  "geo-vector-collinear",
  "세 점이 한 직선 위에 있을 조건",
  "한 점에서 다른 두 점으로 가는 두 벡터가 서로 평행합니다.",
  // OA = a, OB = b, OC = (αk + β)a + (γk + δ)b
  () =>
    rowsOf([nonzero(3), r(4), r(3), r(4)], ([a, b, c, d]) => {
      const s = a + c;
      if (!s || (1 - b - d) % s) return false;
      const k = (1 - b - d) / s;
      return (
        (c !== 0 || d !== 0) &&
        k !== 0 &&
        // C 가 A 나 B 와 겹치지 않는다.
        a * k + b !== 0 &&
        c * k + d !== 0 &&
        thin(3, a, b, c, d)
      );
    }),
  ([a, b, c, d]) =>
    view(
      `영벡터가 아니고 서로 평행하지 않은 두 벡터 ${A}, ${B}에 대하여 $${arrow("OA", true)}=${vec("a", true)}$, $${arrow("OB", true)}=${vec("b", true)}$이다. 직선 ${m("AB")} 위의 점 ${m("C")}가 다음을 만족시킬 때, 실수 $k$의 값을 구하시오.`,
      (t) => {
        const part = (x: number, y: number, name: string, first: boolean) => {
          const body = vec(name, t);
          if (x && y)
            return `${first ? "" : " + "}(${linear(x, y, "k")})${body}`;
          const one = x
            ? linear(Math.abs(x), 0, "k")
            : Math.abs(y) === 1
              ? ""
              : String(Math.abs(y));
          const minus = (x || y) < 0;
          return `${first ? (minus ? "-" : "") : minus ? " - " : " + "}${one}${body}`;
        };
        return `${arrow("OC", t)}=${part(a, b, "a", true)}${part(c, d, "b", false)}`;
      },
      () => ONE.write(whole((1 - b - d) / (a + c))),
      (answer) => {
        const k = ONE.read(answer)?.[0];
        if (k === undefined) return false;
        // O 를 원점, a = (1, 0), b = (0, 1) 로 놓으면 직선 AB 는 x + y = 1 이다.
        return near(a * k + b + (c * k + d), 1);
      },
    ),
);
const difference = calc(
  "geo-vector-position-difference",
  "위치벡터로 두 점을 잇는 벡터 나타내기",
  "종점의 위치벡터에서 시점의 위치벡터를 뺍니다.",
  () =>
    rowsOf(
      [nonzero(4), nonzero(4), nonzero(4), nonzero(4)],
      ([a, b, c, d]) => (a !== c || b !== d) && thin(5, a, b, c, d),
    ),
  ([a, b, c, d]) =>
    view(
      `두 벡터 ${ar$("OA")}, ${ar$("OB")}가 다음과 같을 때, ${ar$("AB")}를 ${A}, ${B}로 나타내시오.`,
      (t) =>
        listed(
          [
            `${arrow("OA", t)}=${mix([a, b], t)}`,
            `${arrow("OB", t)}=${mix([c, d], t)}`,
          ],
          t,
        ),
      () => TWO.write(c - a, 1, d - b, 1),
      // OA + AB = OB
      (answer) => {
        const v = TWO.read(answer);
        return equalMix(v && [v[0] + a, v[1] + b], ([x, y]) => c * x + d * y);
      },
    ),
);
const divide = calc(
  "geo-vector-division",
  "내분점의 위치벡터",
  "m:n으로 내분하면 시점이 같은 두 벡터에 n, m을 각각 곱하여 더한 다음 m+n으로 나눕니다.",
  // [m, n, OA 의 배수, OB 의 배수]
  () =>
    rowsOf(
      [range(1, 5), range(1, 5), range(1, 4), range(1, 4)],
      ([p, s, x, y]) => coprime(p, s) && coprime(x, y),
    ),
  ([p, s, x, y]) =>
    view(
      `두 벡터 ${ar$("OA")}, ${ar$("OB")}가 다음과 같고 선분 ${m("AB")}${p === s ? "의 중점" : `를 $${p}:${s}$${withRo(s)} 내분하는 점`}을 ${m("P")}라 할 때, ${ar$("OP")}를 ${A}, ${B}로 나타내시오.`,
      (t) =>
        listed(
          [
            `${arrow("OA", t)}=${mix([x, 0], t)}`,
            `${arrow("OB", t)}=${mix([0, y], t)}`,
          ],
          t,
        ),
      () => TWO.write(...q(s * x, p + s), ...q(p * y, p + s)),
      // s·AP = p·PB
      (answer) => {
        const v = TWO.read(answer);
        return (
          v !== null &&
          TRIES.every(([a, b]) => {
            const o = v[0] * a + v[1] * b;
            return near(s * (o - x * a), p * (y * b - o));
          })
        );
      },
    ),
);
const HALF = Math.sqrt(3) / 2;
/** 한 변의 길이가 1 인 정다각형의 꼭짓점. */
const SHAPES: readonly (readonly [string, string, readonly number[][]])[] = [
  [
    "정삼각형",
    "ABC",
    [
      [0, 0],
      [1, 0],
      [0.5, HALF],
    ],
  ],
  [
    "정사각형",
    "ABCD",
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  ],
  [
    "정육각형",
    "ABCDEF",
    [
      [1, 0],
      [0.5, HALF],
      [-0.5, HALF],
      [-1, 0],
      [-0.5, -HALF],
      [0.5, -HALF],
    ],
  ],
];
const between = (i: number, a: number, b: number) =>
  SHAPES[i][2][b].map((x, k) => x - SHAPES[i][2][a][k]);
const shape = calc(
  "geo-vector-polygon-size",
  "정다각형에서 벡터의 합과 차의 크기",
  "평행이동하여 시점을 맞추거나 시점과 종점을 이어 하나의 벡터로 만듭니다.",
  // [도형, 한 변의 길이, 부호, 시점 · 종점 둘]
  () =>
    rowsOf(
      [
        [0, 1, 2],
        range(1, 6),
        [1, -1],
        range(0, 5),
        range(0, 5),
        range(0, 5),
        range(0, 5),
      ],
      ([i, k, s, a, b, c, d]) => {
        const n = SHAPES[i][1].length;
        if (Math.max(a, b, c, d) >= n || a === b || c === d) return false;
        if (a > c || (a === c && b >= d) || (a === d && b === c)) return false;
        const [u, w] = [between(i, a, b), between(i, c, d)];
        const sum = u.map((x, j) => x + s * w[j]);
        return dot(sum, sum) > 1e-9 && thin([1, 4, 24][i], i, k, s, a, b, c, d);
      },
    ),
  ([i, k, s, a, b, c, d]) => {
    const [name, letters] = SHAPES[i];
    const [u, w] = [between(i, a, b), between(i, c, d)];
    return view(
      `한 변의 길이가 $${k}$인 ${name} ${m(letters)}에서 다음 값을 구하시오.`,
      (t) =>
        size(
          `${arrow(letters[a] + letters[b], t)} ${s < 0 ? "-" : "+"} ${arrow(letters[c] + letters[d], t)}`,
          t,
        ),
      () => {
        const sum = u.map((x, j) => x + s * w[j]);
        return ONE.write(root(k * k * Math.round(dot(sum, sum))));
      },
      // 두 벡터의 크기와 이루는 각으로 잰다.
      (answer) => {
        const [x, y] = [Math.hypot(...u) * k, Math.hypot(...w) * k];
        const angle = Math.atan2(u[1], u[0]) - Math.atan2(w[1], w[0]);
        return isOne(
          answer,
          Math.sqrt(x * x + y * y + 2 * s * x * y * Math.cos(angle)),
        );
      },
    );
  },
);

// ───────────────────────── 벡터의 성분 ─────────────────────────

const part = typesOf("기하", "벡터", "벡터의 성분");
const KIND = ["", "", "평면", "공간"];
const ID = ["", "", "", "-space"];
const equal = (name: string, v: readonly (number | string)[], t: boolean) =>
  `${vec(name, t)}=${tuple(v, t)}`;
const twoVectors = (
  a: readonly (number | string)[],
  b: readonly (number | string)[],
  t: boolean,
) => listed([equal("a", a, t), equal("b", b, t)], t);
/** 성분 벡터 둘. 0 인 성분은 하나까지, 서로 평행하지 않다. */
const vectorPairs = (n: number, reach: number, every: number) => {
  const axes = Array.from({ length: 2 * n }, () => r(reach));
  return rowsOf(axes, (v) => {
    if (!thin(every, ...v)) return false;
    const [a, b] = [v.slice(0, n), v.slice(n)];
    return (
      [a, b].every((x) => x.filter((c) => !c).length < n - 1) &&
      dot(a, a) * dot(b, b) !== dot(a, b) ** 2
    );
  });
};
const PAIRS = once(() => [[], [], vectorPairs(2, 4, 3), vectorPairs(3, 3, 90)]);
const FIELD = once(() => [2, 3].map((n) => answerOf(spotField(n))));
const component = (n: number) => FIELD()[n - 2];

const combine = (n: number) =>
  part(
    `geo-component-combine${ID[n]}`,
    `${KIND[n]}벡터의 성분에 의한 연산`,
    "같은 자리의 성분끼리 계산합니다.",
    () =>
      rowsOf([nonzero(3), nonzero(3)]).flatMap(([k, l], i) =>
        PAIRS()
          [n].filter(
            (v) => (k !== 1 || l !== 1) && thin(n === 2 ? 40 : 45, i, ...v),
          )
          .map((v) => [k, l, ...v]),
      ),
    ([k, l, ...v]) => {
      const [a, b] = [v.slice(0, n), v.slice(n)];
      return view(
        `두 벡터 ${A}, ${B}가 다음과 같을 때, $${mix([k, l], true)}$를 성분으로 나타내시오.`,
        (t) => twoVectors(a, b, t),
        () => component(n).write(...a.map((x, i) => whole(k * x + l * b[i]))),
        (answer) => {
          const c = component(n).read(answer);
          return (
            c !== null && c.every((x, i) => near((x - k * a[i]) / l, b[i]))
          );
        },
      );
    },
  );
const magnitude = (n: number) =>
  part(
    `geo-component-size${ID[n]}`,
    `성분으로 주어진 ${KIND[n]}벡터의 크기`,
    "각 성분의 제곱을 더한 값의 양의 제곱근입니다.",
    // m = 1 이면 두 벡터의 합 · 차의 크기
    () => [
      ...rowsOf(
        Array.from({ length: n }, () => nonzero(n === 2 ? 12 : 7)),
        (v) => thin(isWhole(dot(v, v)) ? 1 : n === 2 ? 8 : 30, ...v),
      ).map((v) => [0, 1, ...v, ...v.map(() => 0)]),
      ...[1, -1].flatMap((s) =>
        PAIRS()
          [n].filter((v) => thin(n === 2 ? 20 : 10, s, ...v))
          .map((v) => [1, s, ...v]),
      ),
    ],
    ([mode, s, ...v]) => {
      const [a, b] = [v.slice(0, n), v.slice(n)];
      const sum = a.map((x, i) => x + s * b[i]);
      return view(
        mode
          ? `두 벡터 ${A}, ${B}가 다음과 같을 때, $${size(mix([1, s], true), true)}$의 값을 구하시오.`
          : "다음 벡터의 크기를 구하시오.",
        (t) => (mode ? twoVectors(a, b, t) : equal("a", a, t)),
        () => ONE.write(root(dot(sum, sum))),
        (answer) =>
          isOne(answer, Math.sqrt(dot(a, a) + 2 * s * dot(a, b) + dot(b, b))),
      );
    },
  );
const joinField = (n: number): Field => {
  const spot = spotField(n);
  return {
    size: 4 * n + 4,
    text: (v, t) =>
      listedAnswer(
        [
          `${arrow("AB", t)}=${spot.text(v.slice(0, 4 * n), t)}`,
          `${size(arrow("AB", t), t)}=${NUMBER.text(v.slice(4 * n), t)}`,
        ],
        t,
      ),
    ok: (v) => spot.ok(v.slice(0, 4 * n)) && NUMBER.ok(v.slice(4 * n)),
    values: (v) => [
      ...spot.values(v.slice(0, 4 * n)),
      surdValue(v.slice(4 * n)),
    ],
  };
};
const listedAnswer = (parts: readonly string[], t: boolean) =>
  parts.map((p) => (t ? `{${p}}` : p)).join(t ? ",\\ \\allowbreak " : ", ");
const JOINED = once(() => [2, 3].map((n) => answerOf(joinField(n))));
const join = (n: number) =>
  part(
    `geo-component-points${ID[n]}`,
    `두 점을 잇는 ${KIND[n]}벡터의 성분과 크기`,
    "종점의 좌표에서 시점의 좌표를 빼어 성분을 구한 다음, 각 성분의 제곱의 합으로 크기를 구합니다.",
    () =>
      PAIRS()[n].filter((v) => {
        const w = v.slice(0, n).map((x, i) => v[n + i] - x);
        return (
          w.every((x) => x) &&
          thin(isWhole(dot(w, w)) ? 1 : n === 2 ? 6 : 5, ...v)
        );
      }),
    (v) => {
      const [a, b] = [v.slice(0, n), v.slice(n)];
      const w = a.map((x, i) => b[i] - x);
      return view(
        `다음 두 점에 대하여 ${ar$("AB")}의 성분과 크기를 구하시오.`,
        (t) => listed([spotOf("A", a, t), spotOf("B", b, t)], t),
        () => JOINED()[n - 2].write(...w.map((x) => whole(x)), root(dot(w, w))),
        (answer) => {
          const c = JOINED()[n - 2].read(answer);
          return (
            c !== null &&
            a.every((x, i) => near(x + c[i], b[i])) &&
            near(c[n], distance(a, b))
          );
        },
      );
    },
  );
const unit = (n: number) =>
  part(
    `geo-component-unit${ID[n]}`,
    `방향과 크기가 주어진 ${KIND[n]}벡터의 성분`,
    "벡터를 그 크기로 나눈 단위벡터에 구하는 크기를 곱합니다. 방향이 반대이면 부호를 바꿉니다.",
    // [구하는 크기, 방향, 벡터]: 벡터의 크기가 정수
    () =>
      rowsOf(
        [
          range(1, 6),
          [1, -1],
          ...Array.from({ length: n }, () => r(n === 2 ? 12 : 7)),
        ],
        ([k, s, ...v]) => {
          const w = dot(v, v);
          return (
            w > 1 &&
            isWhole(w) &&
            v.filter((x) => !x).length < n - 1 &&
            k * k !== w &&
            thin(n === 2 ? 1 : 2, k, s, ...v)
          );
        },
      ),
    ([k, s, ...v]) =>
      view(
        `다음 벡터와 방향이 ${s > 0 ? "같고" : "반대이고"} 크기가 $${k}$인 벡터를 성분으로 나타내시오.`,
        (t) => equal("a", v, t),
        () =>
          component(n).write(
            ...v.map((x) => whole(s * k * x, Math.sqrt(dot(v, v)))),
          ),
        // 크기가 k 이고, 코시-슈바르츠의 등호가 성립한다.
        (answer) => {
          const c = component(n).read(answer);
          return (
            c !== null &&
            near(Math.hypot(...c), k) &&
            near(dot(c, v), s * k * Math.hypot(...v))
          );
        },
      ),
  );
/** 성분 가운데 하나를 k 로. */
const withLetter = (v: readonly number[], at: number, name = "k") =>
  v.map((x, i) => (i === at ? name : x));
const parallelPart = (n: number) =>
  part(
    `geo-component-parallel${ID[n]}`,
    `평행한 두 ${KIND[n]}벡터의 성분 구하기`,
    "한 벡터가 다른 벡터의 실수배임을 이용하여 성분끼리 비교합니다.",
    // [모르는 자리, 배수, 벡터 a]: b = 배수 · a 에서 한 성분이 k (공간은 k, l)
    () =>
      rowsOf(
        [
          range(0, n - 1),
          [2, 3, -1, -2, -3],
          ...Array.from({ length: n }, () => nonzero(n === 2 ? 6 : 4)),
        ],
        (v) => coprime(...v.slice(2)) && thin(n === 2 ? 1 : 3, ...v),
      ),
    ([i, k, ...a]) => {
      const b = a.map((x) => k * x);
      // 공간에서는 b 의 두 성분을 모른다. k 가 l 보다 앞에 온다.
      const [at, next] =
        n === 2
          ? [i, i]
          : [
              [0, 1],
              [1, 2],
              [0, 2],
            ][i];
      const names = n === 2 ? ["k"] : ["k", "l"];
      const shown = withLetter(b, at).map((x, place) =>
        n === 3 && place === next ? "l" : x,
      );
      return view(
        `다음 두 벡터가 서로 평행할 때, 실수 ${n === 2 ? "$k$" : "$k$, $l$"}의 값을 구하시오.`,
        (t) => twoVectors(a, shown, t),
        () =>
          n === 2
            ? ONE.write(whole(b[at]))
            : namedAnswer(names, [rational(b[at]), rational(b[next])]),
        (answer) => {
          const v =
            n === 2
              ? ONE.read(answer)
              : (readNamed(answer, names)?.map(
                  ([x, y]) => Number(x) / Number(y),
                ) ?? null);
          if (!v) return false;
          const c = shown.map((x) =>
            typeof x === "number" ? x : v[names.indexOf(x)],
          );
          return near(dot(a, a) * dot(c, c), dot(a, c) ** 2);
        },
      );
    },
  );
const express = part(
  "geo-component-express",
  "한 벡터를 다른 두 벡터로 나타내기",
  "두 벡터에 곱하는 실수를 문자로 놓고 성분끼리 비교합니다.",
  () =>
    rowsOf([nonzero(4), nonzero(4)]).flatMap(([x, y], i) =>
      PAIRS()[2]
        .filter((v) => v.every((n) => n) && thin(50, i, ...v))
        .map((v) => [x, y, ...v]),
    ),
  ([x, y, ...v]) => {
    const [a, b] = [v.slice(0, 2), v.slice(2)];
    const c = a.map((n, i) => x * n + y * b[i]);
    return view(
      `세 벡터 ${A}, ${B}, ${v$("c")}가 다음과 같을 때, ${v$("c")}를 ${A}, ${B}로 나타내시오.`,
      (t) => listed([equal("a", a, t), equal("b", b, t), equal("c", c, t)], t),
      () => TWO.write(x, 1, y, 1),
      (answer) => {
        const s = TWO.read(answer);
        return (
          s !== null && c.every((n, i) => near(s[0] * a[i] + s[1] * b[i], n))
        );
      },
    );
  },
);
const sizeUnknown = (n: number) =>
  part(
    `geo-component-size-unknown${ID[n]}`,
    `크기가 주어진 ${KIND[n]}벡터의 성분 구하기`,
    "크기의 제곱으로 이차방정식을 세웁니다.",
    // [k 의 자리, 더하는 수, 나머지 성분, 크기의 제곱]
    () =>
      rowsOf(
        [
          range(0, n - 1),
          r(3),
          ...Array.from({ length: n - 1 }, () => nonzero(5)),
          n === 2
            ? [5, 10, 13, 25, 100, 169, 17, 20, 34, 41]
            : [9, 14, 25, 36, 49, 81, 21, 27],
        ],
        (v) => {
          const w = v.at(-1)! - dot(v.slice(2, -1), v.slice(2, -1));
          return w > 0 && isWhole(w) && thin(n === 2 ? 1 : 2, ...v);
        },
      ),
    ([i, h, ...rest]) => {
      const w = rest.at(-1)!;
      const others = rest.slice(0, -1);
      const s = Math.sqrt(w - dot(others, others));
      const made = (x: number | string) => {
        const v: (number | string)[] = [...others];
        v.splice(i, 0, x);
        return v;
      };
      return view(
        `다음 벡터의 크기가 $${NUMBER.text(root(w), true)}$일 때, 실수 $k$의 값을 모두 구하시오.`,
        (t) => equal("a", made(linear(1, h, "k")), t),
        () =>
          rootsAnswer(
            [
              [-h - s, 0, 1, 1],
              [-h + s, 0, 1, 1],
            ],
            "k",
          ),
        (answer) => {
          const v = readDistinctRoots(answer, "k");
          return (
            v?.length === 2 &&
            v.every(
              ([x, y, , d]) =>
                y === 0 &&
                near(Math.hypot(...(made(x / d + h) as number[])) ** 2, w),
            )
          );
        },
      );
    },
  );
const smallest = (n: number) =>
  part(
    `geo-component-minimum${ID[n]}`,
    `${KIND[n]}벡터의 크기의 최솟값`,
    "크기의 제곱을 k에 대한 이차식으로 나타내어 최솟값을 구한 다음, 양의 제곱근을 구합니다.",
    () =>
      PAIRS()[n].filter((v) => {
        const [a, b] = [v.slice(0, n), v.slice(n)];
        const w = dot(b, b);
        const c = dot(a, b);
        // 최소가 되는 실수가 정수인 것만.
        return c !== 0 && c % w === 0 && thin(1, ...v);
      }),
    (v) => {
      const [a, b] = [v.slice(0, n), v.slice(n)];
      const [p, c, w] = [dot(a, a), dot(a, b), dot(b, b)];
      return view(
        `두 벡터 ${A}, ${B}가 다음과 같을 때, 실수 $k$에 대하여 $${size(`${vec("a", true)} + k${vec("b", true)}`, true)}$의 최솟값을 구하시오.`,
        (t) => twoVectors(a, b, t),
        () => ONE.write(root(p * w - c * c, w)),
        // 정수 k 마다 크기를 재어 가장 작은 것.
        (answer) =>
          isOne(
            answer,
            Math.min(
              ...r(60).map((k) => Math.hypot(...a.map((x, i) => x + k * b[i]))),
            ),
          ),
      );
    },
  );

// ───────────────────────── 벡터의 내적 ─────────────────────────

const inner = typesOf("기하", "벡터", "벡터의 내적");
const product = (t: boolean, x = vec("a", t), y = vec("b", t)) =>
  `${x}${t ? " \\cdot " : "·"}${y}`;
const DEGREES = [30, 45, 60, 90, 120, 135, 150, 0, 180];
/** 코사인을 (k√r)/2 로: [k, r]. */
const COS = [
  [1, 3],
  [1, 2],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 2],
  [-1, 3],
  [2, 1],
  [-2, 1],
];
const cos = (i: number) => Math.cos((DEGREES[i] * Math.PI) / 180);
const degree = (d: number, t: boolean) => (t ? `${d}^{\\circ}` : `${d}°`);
/** 크기 k√s. */
const SIZES = [
  [1, 1],
  [2, 1],
  [3, 1],
  [4, 1],
  [5, 1],
  [6, 1],
  [1, 2],
  [1, 3],
  [2, 2],
  [2, 3],
];
const sizeOf = (i: number) => root(SIZES[i][0] ** 2 * SIZES[i][1]);
const sizeText = (body: string, value: readonly number[], t: boolean) =>
  `${size(body, t)}=${NUMBER.text(value, t)}`;
const byAngle = inner(
  "geo-dot-angle",
  "두 벡터의 크기와 이루는 각으로 내적 구하기",
  "두 벡터의 크기의 곱에 이루는 각의 코사인 값을 곱합니다.",
  () =>
    rowsOf([range(0, 9), range(0, 9), range(0, 6)], ([i, j, k]) => {
      const w = SIZES[i][1] * SIZES[j][1] * COS[k][1];
      // 근호가 남는 것은 줄인다.
      return thin(k === 3 ? 8 : isWhole(w) ? 1 : 6, i, j, k);
    }),
  ([i, j, k]) =>
    view(
      `두 벡터 ${A}, ${B}가 이루는 각의 크기가 $${degree(DEGREES[k], true)}$이고 다음이 성립할 때, $${product(true)}$의 값을 구하시오.`,
      (t) =>
        listed(
          [
            sizeText(vec("a", t), sizeOf(i), t),
            sizeText(vec("b", t), sizeOf(j), t),
          ],
          t,
        ),
      () => {
        const w =
          (SIZES[i][0] * SIZES[j][0] * COS[k][0]) ** 2 *
          SIZES[i][1] *
          SIZES[j][1] *
          COS[k][1];
        const v = root(w, 4);
        return ONE.write(
          COS[k][0] < 0 ? [-v[0] || 0, -v[1] || 0, v[2], v[3]] : v,
        );
      },
      (answer) =>
        isOne(answer, surdValue(sizeOf(i)) * surdValue(sizeOf(j)) * cos(k)),
    ),
);
const byParts = (n: number) =>
  inner(
    `geo-dot-components${ID[n]}`,
    `성분으로 ${KIND[n]}벡터의 내적 구하기`,
    "같은 자리의 성분끼리 곱하여 더합니다.",
    () => PAIRS()[n].filter((v) => thin(n === 2 ? 2 : 1, ...v)),
    (v) => {
      const [a, b] = [v.slice(0, n), v.slice(n)];
      return view(
        `두 벡터 ${A}, ${B}가 다음과 같을 때, $${product(true)}$의 값을 구하시오.`,
        (t) => twoVectors(a, b, t),
        () => ONE.write(whole(dot(a, b))),
        // |a+b|² − |a−b|² = 4a·b
        (answer) => {
          const s = a.map((x, i) => x + b[i]);
          const d = a.map((x, i) => x - b[i]);
          return isOne(answer, (dot(s, s) - dot(d, d)) / 4);
        },
      );
    },
  );
const ANGLE = answerOf({
  size: 1,
  text: ([d], t) => degree(d, t),
  ok: ([d]) => d >= 0 && d <= 180,
  values: (v) => [...v],
});
/** 이루는 각이 이름 있는 각이면 그 번호. */
const angleOf = (a: readonly number[], b: readonly number[]) => {
  const c = dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
  return DEGREES.findIndex((_, i) => near(cos(i), c, 1e-9));
};
const wide = (n: number) =>
  rowsOf(
    Array.from({ length: 2 * n }, () => r(n === 2 ? 6 : 2)),
    (v) => {
      const [a, b] = [v.slice(0, n), v.slice(n)];
      if (!dot(a, a) || !dot(b, b)) return false;
      const i = angleOf(a, b);
      return i >= 0 && i < 7 && thin(i === 3 ? 60 : n === 2 ? 9 : 4, ...v);
    },
  );
/** 성분에 √3 이 있는 평면벡터 [자리 표지, x, y]: 1 이면 x, 2 면 y 가 √3 의 배수. */
const ROOTED = [
  ...rowsOf([[1, 2], nonzero(3), nonzero(3)]),
  ...nonzero(4).flatMap((k) => [
    [0, k, 0],
    [0, 0, k],
  ]),
];
const real = ([mask, ...v]: readonly number[]) =>
  v.map((x, i) => ((mask >> i) & 1 ? x * Math.sqrt(3) : x));
const written = ([mask, ...v]: readonly number[], t: boolean) =>
  v.map((x, i) => {
    if (!((mask >> i) & 1)) return x;
    const k = Math.abs(x) === 1 ? "" : Math.abs(x);
    return `${x < 0 ? "-" : ""}${k}${t ? "\\sqrt{3}" : "√3"}`;
  });
const rooted = ROOTED.flatMap((a) =>
  ROOTED.filter((b) => {
    const i = angleOf(real(a), real(b));
    return (
      a[0] + b[0] > 0 && i >= 0 && i < 7 && thin(i === 3 ? 6 : 3, ...a, ...b)
    );
  }).map((b) => [...a, ...b]),
);
const findAngle = (n: number) =>
  inner(
    `geo-dot-find-angle${ID[n]}`,
    `두 ${KIND[n]}벡터가 이루는 각의 크기`,
    "내적을 두 벡터의 크기의 곱으로 나누면 이루는 각의 코사인 값입니다.",
    () => [
      ...wide(n).map((v) => [0, ...v.slice(0, n), 0, ...v.slice(n)]),
      ...(n === 2 ? rooted : []),
    ],
    (v) => {
      const [p, q] = [v.slice(0, n + 1), v.slice(n + 1)];
      const [a, b] = [real(p), real(q)];
      return view(
        "다음 두 벡터가 이루는 각의 크기를 구하시오.",
        (t) => twoVectors(written(p, t), written(q, t), t),
        () => ANGLE.write(DEGREES[angleOf(a, b)]),
        // 코사인법칙: |a−b|² = |a|² + |b|² − 2|a||b|cosθ
        (answer) => {
          const d = ANGLE.read(answer)?.[0];
          return (
            d !== undefined &&
            near(
              distance(a, b) ** 2,
              dot(a, a) +
                dot(b, b) -
                2 *
                  Math.sqrt(dot(a, a) * dot(b, b)) *
                  Math.cos((d * Math.PI) / 180),
              1e-6,
            )
          );
        },
      );
    },
  );
const findCosine = (n: number) =>
  inner(
    `geo-dot-cosine${ID[n]}`,
    `두 ${KIND[n]}벡터가 이루는 각의 코사인 값`,
    "내적을 두 벡터의 크기의 곱으로 나눕니다.",
    () =>
      PAIRS()[n].filter((v) => {
        const [a, b] = [v.slice(0, n), v.slice(n)];
        const w = dot(a, a) * dot(b, b);
        if (!dot(a, b) || angleOf(a, b) >= 0) return false;
        const plain = isWhole(dot(a, a)) || isWhole(dot(b, b));
        return isWhole(w) || ((plain || w <= 60) && thin(3, ...v));
      }),
    (v) => {
      const [a, b] = [v.slice(0, n), v.slice(n)];
      const [c, w] = [dot(a, b), dot(a, a) * dot(b, b)];
      return view(
        `다음 두 벡터가 이루는 각의 크기를 $\\theta$라 할 때, $\\cos\\theta$의 값을 구하시오.`,
        (t) => twoVectors(a, b, t),
        () => {
          const s = root(c * c, w);
          return ONE.write(c < 0 ? [-s[0] || 0, -s[1] || 0, s[2], s[3]] : s);
        },
        (answer) =>
          isOne(
            answer,
            (dot(a, a) + dot(b, b) - distance(a, b) ** 2) /
              (2 * Math.hypot(...a) * Math.hypot(...b)),
          ),
      );
    },
  );
const normal = (n: number) =>
  inner(
    `geo-dot-perpendicular${ID[n]}`,
    `수직인 두 ${KIND[n]}벡터의 성분 구하기`,
    "수직인 두 벡터의 내적은 0입니다.",
    // [모르는 자리, a, b]: b 의 한 성분이 k
    () =>
      PAIRS()[n].flatMap((v) => {
        const [a, b] = [v.slice(0, n), v.slice(n)];
        return dot(a, b) === 0 && a.every((x) => x)
          ? range(0, n - 1).map((i) => [i, ...v])
          : [];
      }),
    ([i, ...v]) => {
      const [a, b] = [v.slice(0, n), v.slice(n)];
      const shown = withLetter(b, i);
      return view(
        "다음 두 벡터가 서로 수직일 때, 실수 $k$의 값을 구하시오.",
        (t) => twoVectors(a, shown, t),
        () => ONE.write(whole(b[i])),
        // 피타고라스 정리: |a−b|² = |a|² + |b|²
        (answer) => {
          const k = ONE.read(answer)?.[0];
          if (k === undefined) return false;
          const c = shown.map((x) => (typeof x === "number" ? x : k));
          return near(distance(a, c) ** 2, dot(a, a) + dot(c, c));
        },
      );
    },
  );
/** 크기 p, s 와 내적 c 로 만든 |ka + lb|². */
const mixed = (k: number, l: number, p: number, s: number, c: number) =>
  k * k * p * p + 2 * k * l * c + l * l * s * s;
const sizeByDot = inner(
  "geo-dot-size-of-combination",
  "내적으로 벡터의 합과 차의 크기 구하기",
  "크기의 제곱을 내적으로 전개합니다.",
  // [k, l, |a|, |b|, a·b]
  () =>
    rowsOf(
      [range(1, 3), nonzero(3), range(1, 5), range(1, 5), nonzero(12)],
      ([k, l, p, s, c]) => {
        const w = mixed(k, l, p, s, c);
        return (
          coprime(k, l) &&
          Math.abs(c) < p * s &&
          w > 0 &&
          (isWhole(w) || (w <= 150 && thin(5, k, l, p, s, c)))
        );
      },
    ),
  ([k, l, p, s, c]) =>
    view(
      `두 벡터 ${A}, ${B}에 대하여 다음이 성립할 때, $${size(mix([k, l], true), true)}$의 값을 구하시오.`,
      (t) =>
        listed(
          [
            sizeText(vec("a", t), whole(p), t),
            sizeText(vec("b", t), whole(s), t),
            `${product(t)}=${c}`,
          ],
          t,
        ),
      () => ONE.write(root(mixed(k, l, p, s, c))),
      // a 를 x축에 놓고 b 의 성분을 구해 잰다.
      (answer) => {
        const b = [c / p, Math.sqrt(s * s - (c / p) ** 2)];
        return isOne(answer, Math.hypot(k * p + l * b[0], l * b[1]));
      },
    ),
);
const sizeByAngle = inner(
  "geo-dot-size-by-angle",
  "이루는 각으로 벡터의 합과 차의 크기 구하기",
  "내적을 먼저 구한 다음 크기의 제곱을 전개합니다.",
  // [k, l, 크기 번호 둘, 각]: 내적이 정수
  () =>
    rowsOf(
      [range(1, 3), nonzero(3), range(0, 9), range(0, 9), [0, 1, 2, 4, 5, 6]],
      ([k, l, i, j, n]) => {
        const c = surdValue(sizeOf(i)) * surdValue(sizeOf(j)) * cos(n);
        if (!near(c, Math.round(c)) || !coprime(k, l)) return false;
        const w = mixed(k, l, surdValue(sizeOf(i)), surdValue(sizeOf(j)), c);
        return (
          w > 1e-9 &&
          (isWhole(Math.round(w)) || (w <= 150 && thin(3, k, l, i, j, n)))
        );
      },
    ),
  ([k, l, i, j, n]) =>
    view(
      `두 벡터 ${A}, ${B}가 이루는 각의 크기가 $${degree(DEGREES[n], true)}$이고 다음이 성립할 때, $${size(mix([k, l], true), true)}$의 값을 구하시오.`,
      (t) =>
        listed(
          [
            sizeText(vec("a", t), sizeOf(i), t),
            sizeText(vec("b", t), sizeOf(j), t),
          ],
          t,
        ),
      () => {
        const [p, s] = [i, j].map((x) => surdValue(sizeOf(x)));
        return ONE.write(root(Math.round(mixed(k, l, p, s, p * s * cos(n)))));
      },
      (answer) => {
        const [p, s] = [i, j].map((x) => surdValue(sizeOf(x)));
        const h = (DEGREES[n] * Math.PI) / 180;
        return isOne(
          answer,
          Math.hypot(k * p + l * s * Math.cos(h), l * s * Math.sin(h)),
        );
      },
    ),
);
const dotBySize = inner(
  "geo-dot-from-sizes",
  "벡터의 크기로 내적 구하기",
  "합이나 차의 크기의 제곱을 내적으로 전개합니다.",
  // [부호, |a|, |b|, |a±b|²]
  () =>
    rowsOf(
      [[1, -1], range(1, 7), range(1, 7), range(1, 169)],
      ([s, p, u, w]) => {
        const c = (s * (w - p * p - u * u)) / 2;
        return (
          Number.isInteger(c) &&
          Math.abs(c) < p * u &&
          thin(isWhole(w) ? 1 : 14, s, p, u, w)
        );
      },
    ),
  ([s, p, u, w]) =>
    view(
      `두 벡터 ${A}, ${B}에 대하여 다음이 성립할 때, $${product(true)}$의 값을 구하시오.`,
      (t) =>
        listed(
          [
            sizeText(vec("a", t), whole(p), t),
            sizeText(vec("b", t), whole(u), t),
            sizeText(mix([1, s], t), root(w), t),
          ],
          t,
        ),
      () => ONE.write(whole((s * (w - p * p - u * u)) / 2)),
      (answer) => {
        const c = ONE.read(answer)?.[0];
        if (c === undefined || Math.abs(c) > p * u) return false;
        const b = [c / p, Math.sqrt(u * u - (c / p) ** 2)];
        return near(Math.hypot(p + s * b[0], s * b[1]) ** 2, w);
      },
    ),
);
const expand = inner(
  "geo-dot-expand",
  "두 벡터의 합과 차의 내적 계산",
  "다항식을 전개하듯이 내적을 전개합니다.",
  // (ka + lb)·(ua + wb), [|a|, |b|, a·b]
  () =>
    rowsOf(
      [
        range(1, 3),
        nonzero(3),
        range(1, 3),
        nonzero(3),
        range(1, 4),
        range(1, 4),
        r(6),
      ],
      (v) =>
        Math.abs(v[6]) < v[4] * v[5] &&
        (v[0] !== v[2] || v[1] !== v[3]) &&
        thin(14, ...v),
    ),
  ([k, l, u, w, p, s, c]) =>
    view(
      `두 벡터 ${A}, ${B}에 대하여 다음이 성립할 때, $${product(true, `{(${mix([k, l], true)})}`, `{(${mix([u, w], true)})}`)}$의 값을 구하시오.`,
      (t) =>
        listed(
          [
            sizeText(vec("a", t), whole(p), t),
            sizeText(vec("b", t), whole(s), t),
            `${product(t)}=${c}`,
          ],
          t,
        ),
      () =>
        ONE.write(whole(k * u * p * p + (k * w + l * u) * c + l * w * s * s)),
      (answer) => {
        const b = [c / p, Math.sqrt(s * s - (c / p) ** 2)];
        const at = (x: number, y: number) => [x * p + y * b[0], y * b[1]];
        return isOne(answer, dot(at(k, l), at(u, w)));
      },
    ),
);
const normalMix = inner(
  "geo-dot-perpendicular-combination",
  "수직 조건으로 실수 구하기",
  "두 벡터의 내적이 0이라는 식을 전개합니다.",
  // (a + kb) ⊥ (ua + wb), [|a|, |b|, a·b]
  () =>
    rowsOf(
      [range(1, 3), nonzero(3), range(1, 5), range(1, 5), r(10)],
      ([u, w, p, s, c]) => {
        const d = u * c + w * s * s;
        const n = -(u * p * p + w * c);
        return (
          Math.abs(c) < p * s &&
          coprime(u, w) &&
          d !== 0 &&
          n !== 0 &&
          (2 * n) % d === 0
        );
      },
    ),
  ([u, w, p, s, c]) => {
    const k$ = `${vec("a", true)} + k${vec("b", true)}`;
    return view(
      `다음을 만족시키는 두 벡터 ${A}, ${B}에 대하여 $${k$}$와 $${mix([u, w], true)}$가 서로 수직일 때, 실수 $k$의 값을 구하시오.`,
      (t) =>
        listed(
          [
            sizeText(vec("a", t), whole(p), t),
            sizeText(vec("b", t), whole(s), t),
            `${product(t)}=${c}`,
          ],
          t,
        ),
      () => ONE.write(whole(-(u * p * p + w * c), u * c + w * s * s)),
      (answer) => {
        const k = ONE.read(answer)?.[0];
        if (k === undefined) return false;
        const b = [c / p, Math.sqrt(s * s - (c / p) ** 2)];
        return near(
          (p + k * b[0]) * (u * p + w * b[0]) + k * b[1] * w * b[1],
          0,
          1e-6,
        );
      },
    );
  },
);
const VECTORS = answerOf(several(2, spotField(2)));
const normalSize = inner(
  "geo-dot-perpendicular-size",
  "한 벡터에 수직이고 크기가 주어진 벡터",
  "성분을 문자로 놓고 내적이 0이라는 식과 크기의 식을 연립합니다.",
  // [벡터, 구하는 크기의 제곱]: 배수가 분수까지
  () =>
    rowsOf([nonzero(8), nonzero(8), range(1, 12)], ([x, y, k]) => {
      const w = x * x + y * y;
      if (isWhole(w)) return k <= 10 && k % 5 === 0;
      return coprime(x, y) && k <= 3 && w <= 41;
    }),
  ([x, y, k]) => {
    // 크기가 정수인 벡터는 크기 k, 아니면 원래 크기의 k 배.
    const w = x * x + y * y;
    const s: Q = isWhole(w) ? q(k, Math.sqrt(w)) : [k, 1];
    const [n, d] = s;
    return view(
      `다음 벡터에 수직이고 크기가 $${NUMBER.text(root(w * n * n, d * d), true)}$인 벡터를 모두 성분으로 나타내시오.`,
      (t) => equal("a", [x, y], t),
      () =>
        VECTORS.write(
          ...sorted([
            [whole(y * n, d), whole(-x * n, d)],
            [whole(-y * n, d), whole(x * n, d)],
          ]),
        ),
      (answer) => {
        const v = VECTORS.read(answer);
        return (
          v !== null &&
          [v.slice(0, 2), v.slice(2)].every(
            (c) =>
              near(dot(c, [x, y]), 0) && near(dot(c, c) * d * d, w * n * n),
          )
        );
      },
    );
  },
);
const triangle = inner(
  "geo-dot-triangle-area",
  "내적으로 삼각형의 넓이 구하기",
  "두 변을 나타내는 벡터의 크기와 내적으로 끼인각의 사인 값을 구합니다.",
  // 좌표공간의 세 점: A 와 두 변의 벡터
  () =>
    PAIRS()[3].flatMap((v, i) => {
      const [a, b] = [v.slice(0, 3), v.slice(3)];
      const w = dot(a, a) * dot(b, b) - dot(a, b) ** 2;
      if (!isWhole(w) && (w > 150 || !thin(4, ...v))) return [];
      return [[(i % 5) - 2, (i % 3) - 1, (i % 7) - 3, ...v]];
    }),
  (v) => {
    const [o, a, b] = [v.slice(0, 3), v.slice(3, 6), v.slice(6)];
    const spots = [o, o.map((x, i) => x + a[i]), o.map((x, i) => x + b[i])];
    return view(
      `다음 세 점을 꼭짓점으로 하는 삼각형 ${m("ABC")}의 넓이를 구하시오.`,
      (t) =>
        listed(
          spots.map((p, i) => spotOf("ABC"[i], p, t)),
          t,
        ),
      () => ONE.write(root(dot(a, a) * dot(b, b) - dot(a, b) ** 2, 4)),
      // 헤론의 공식.
      (answer) => {
        const [x, y, z] = [
          distance(spots[0], spots[1]),
          distance(spots[1], spots[2]),
          distance(spots[2], spots[0]),
        ];
        const s = (x + y + z) / 2;
        return isOne(answer, Math.sqrt(s * (s - x) * (s - y) * (s - z)));
      },
    );
  },
);

export const HIGH_VECTOR_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  simplify,
  simplifyThree,
  chain,
  solve,
  system,
  equality,
  parallel,
  difference,
  divide,
  collinear,
  shape,
  combine(2),
  combine(3),
  magnitude(2),
  magnitude(3),
  join(2),
  join(3),
  unit(2),
  unit(3),
  parallelPart(2),
  parallelPart(3),
  express,
  sizeUnknown(2),
  sizeUnknown(3),
  smallest(2),
  smallest(3),
  byAngle,
  byParts(2),
  byParts(3),
  findAngle(2),
  findAngle(3),
  findCosine(2),
  findCosine(3),
  normal(2),
  normal(3),
  sizeByDot,
  sizeByAngle,
  dotBySize,
  expand,
  normalMix,
  normalSize,
  triangle,
];
