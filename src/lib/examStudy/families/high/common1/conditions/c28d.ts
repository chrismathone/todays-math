/** HC10228 이차부등식의 해의 조건 — 심화중. 조건을 두 번 바꾸어 읽는 문항: 순서쌍 세기, 해에서 계수를 읽은 뒤 다시 세우는 조건, 최솟값. */
import { E, Q, eq, minus, n, need, put, rat, res, scale, solve, times, val } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  Qn,
  qTex,
  endsOf,
  kRegion,
  readIneq,
  regionText,
  shapeOf,
  touchX,
  tri,
  vertex,
  xSet,
  zerosOf,
  type Coefs,
  type Rel,
} from "./check";
import { DISCRIMINANT, MINIMUM, SOLVE_QUAD, VERTEX, polyText } from "./c28a";
import { P, coV, discOf, factorK, ft, groupTerm, kroots, linK, pick, polyT, pquad, rangeT, sqT, type Co } from "./kit";

const abs = Math.abs;
/** 이차항의 계수가 1이고 두 근이 p, q 인 이차식을 x=p, x=q 를 넣은 식에서 다시 구한 계수 a, b (x^2+ax+b) */
function monicFrom(p: string, q: string): [Q, Q] {
  const at = (x: string) => E(`(${x})^2+a(${x})+b`);
  const [a, b] = solve([at(p), at(q)], ["a", "b"]);
  return [a, b];
}

/** 상수항을 c0 으로 잘못 정리했을 때 (m+S)^2 < 4c0 (또는 ≤) 인 정수 m 의 합. 없으면 NaN */
function badConst(c0: number, S: number, strict: boolean) {
  let s = 0;
  let count = 0;
  for (let m = -200; m <= 200; m++) {
    const d = (m + S) ** 2 - 4 * c0;
    if (strict ? d < 0 : d <= 0) {
      s += m;
      count++;
    }
  }
  return count ? s : NaN;
}

/* ── 심화중 1: 순서쌍 세기 ── */

/** 일차항의 계수 2m, 부등호가 등호를 포함하는가 */
const PAIRS: readonly (readonly [m: number, strict: boolean])[] = [
  [1, true],
  [2, true],
  [3, false],
  // 일차항의 계수가 a 하나(홀수 배): D/4 를 못 쓰고, a 가 홀수이면 a^2/4 가 자연수가 아니다.
  [0.5, false],
];
const pairsPoly = (m: number) => `x^2${m > 0 ? "+" : "-"}${abs(2 * m) === 1 ? "" : abs(2 * m)}ax+b`;
/** b > c a^2 (또는 b ≥ c a^2) 인 정수 a, N 이하의 자연수 b 의 순서쌍의 개수. aFrom 보다 작은 a 는 세지 않는다. */
const pairsCount = (c: number, strict: boolean, N: number, aFrom = -1e9) => {
  let s = 0;
  for (let a = -N; a <= N; a++) {
    if (a < aFrom) continue;
    for (let b = 1; b <= N; b++) if (strict ? b > c * a * a : b >= c * a * a) s++;
  }
  return s;
};

/** 이차항의 계수가 문자인 꼴: 두 자연수의 곱이 (h^2 보다) 커야 하므로 전체에서 곱이 작은 쌍을 뺀다. */
const LETTER_H = 4;
const LETTER_POLY = `ax^2+${2 * LETTER_H}x+b`;
/** N 이하의 두 자연수 a, b 가운데 ab 가 limit 이하(below 이면 미만)인 순서쌍의 개수. capB 가 거짓이면 b ≤ N 을 잊고 센다. */
const smallProducts = (N: number, limit: number, below = false, capB = true) => {
  let s = 0;
  for (let a = 1; a <= N; a++) {
    const most = below ? Math.ceil(limit / a) - 1 : Math.floor(limit / a);
    s += Math.max(0, capB ? Math.min(N, most) : most);
  }
  return s;
};
function letterPairs(N: number, under: number) {
  const h2 = LETTER_H * LETTER_H;
  const all = N * N;
  const small = smallProducts(N, h2);
  const v = all - small;
  const counts = Array.from({ length: N }, (_, i) => Math.min(N, Math.floor(h2 / (i + 1))));
  need(counts.every((c) => c > 0), "곱이 작은 쌍이 없는 a 가 있습니다.");
  // 개수가 같은 a 는 묶어 적는다.
  const groups: [number[], number][] = [];
  counts.forEach((c, i) => {
    const last = groups.at(-1);
    if (last && last[1] === c) last[0].push(i + 1);
    else groups.push([[i + 1], c]);
  });
  const listed = groups
    .map(([as, c]) => (as.length === 1 ? `$a=${as[0]}$이면 $${c}$개` : `$a=${as.join(", ")}$이면 각각 $${c}$개`))
    .join(", ");
  const wrongs: [number, string][] = [
    [all - smallProducts(N, h2, true), `판별식이 $0$인 경우까지 넣어 $ab\\ge ${h2}$인 순서쌍을 세었다.`],
    [all - smallProducts(N, (2 * LETTER_H) ** 2), `$\\dfrac{D}{4}$를 세우면서 일차항의 계수 $${2 * LETTER_H}$를 반으로 나누지 않아 $ab>${(2 * LETTER_H) ** 2}$로 놓았다.`],
    [small, `$ab\\le ${h2}$인 순서쌍의 개수를 센 뒤 전체에서 빼지 않았다.`],
    [smallProducts(N, h2, true), `판별식의 조건을 거꾸로 세워 $ab<${h2}$인 순서쌍을 세었다.`],
    [all - smallProducts(N, h2, false, false), `$ab\\le ${h2}$인 순서쌍을 셀 때 $b\\le ${N}$을 잊고 $a=1$이면 $${h2}$개로 세었다.`],
  ].map(([w, why]) => [w === v || w === 0 ? NaN : (w as number), why as string]);
  return {
    branch: "이차항의 계수가 문자, 전체에서 뺌",
    form: PAIRS.length,
    slots: [N],
    answer: `$${v}$`,
    steps: [
      `$a$는 자연수이므로 이차항의 계수가 양수이고, 모든 실수 $x$에 대하여 성립하려면 이차방정식의 판별식 $D$가 $D<0$이어야 한다. $\\dfrac{D}{4}=${h2}-ab<0$이므로 $ab>${h2}$이다.`,
      `순서쌍 $(a, b)$는 모두 $${N}\\times ${N}=${all}$개이므로, 이 가운데 $ab\\le ${h2}$인 것을 빼면 된다.`,
      `$ab\\le ${h2}$인 순서쌍은 ${listed}로 모두 $${small}$개이다.`,
      `따라서 순서쌍 $(a, b)$의 개수는 $${all}-${small}=${v}$이다.`,
    ],
    wrong: pick(v, wrongs, under),
  };
}

export const c28d: readonly HighSpec[] = [
  /* ── 심화중 ── */
  spec({
    key: "integer-pairs-for-all-real",
    format: "객관식",
    difficulty: "심화중",
    title: "모든 실수에서 성립하는 이차부등식의 두 계수의 정수 순서쌍의 개수",
    ability: "problem_solving",
    plan: "판별식으로 두 계수 사이의 부등식을 세우고, 정수 a의 값마다 b의 개수를 세어 더한다.",
    why: "판별식의 조건을 두 문자 사이의 관계로 읽은 뒤, 한 문자의 값마다 나머지 문자의 개수를 세는 두 단계가 필요하다.",
    concepts: [1],
    pre: [DISCRIMINANT],
    prompt: [
      ...PAIRS.map(
        ([m, strict]) =>
          `정수 $a$와 $@$ 이하의 자연수 $b$에 대하여, 모든 실수 $x$에 대하여 이차부등식 $${pairsPoly(m)}${strict ? ">" : "\\ge "}0$이 성립하도록 하는 순서쌍 $(a, b)$의 개수는?`,
      ),
      `$@$ 이하의 두 자연수 $a$, $b$에 대하여, 모든 실수 $x$에 대하여 이차부등식 $${LETTER_POLY}>0$이 성립하도록 하는 순서쌍 $(a, b)$의 개수는?`,
    ],
    args: [
      [0, 10, 1],
      [PAIRS.length, 10, 3],
      [1, 20, 0],
      [2, 20, 2],
      [3, 17, 4],
    ] as [form: number, N: number, under: number][],
    make(form: number, N: number, under: number) {
      if (form === PAIRS.length) return letterPairs(N, under);
      const [m, strict] = PAIRS[form];
      const c = m * m;
      // 일차항의 계수가 홀수이면 D/4 를 쓰지 않고, a^2/4 가 자연수가 아닌 a 가 생긴다.
      const odd = !Number.isInteger(m);
      const v = pairsCount(c, strict, N);
      let top = 0;
      while (strict ? c * (top + 1) ** 2 < N : c * (top + 1) ** 2 <= N) top++;
      // b 는 자연수이므로 a=0 이면 등호가 있어도 b=1 부터 센다.
      const per = (a: number) =>
        a === 0 ? N : strict ? N - Math.floor(c * a * a) : N - Math.ceil(c * a * a) + 1;
      const rows = Array.from({ length: top + 1 }, (_, a) => a);
      need(rows.reduce((s, a) => s + (a ? 2 : 1) * per(a), 0) === v, "해설에 적은 개수의 합이 정답과 다릅니다.");
      const from = (a: number) => (Number.isInteger(c * a * a) ? "" : `$b\\ge ${ft(c * a * a)}$에서 $b\\ge ${Math.ceil(c * a * a)}$이므로 `);
      const listed = rows
        .map((a) => (a ? `$a=\\pm ${a}$이면 ${odd ? from(a) : ""}$${per(a)}\\times 2=${2 * per(a)}$개` : `$a=0$이면 $${per(0)}$개`))
        .join(", ");
      const rel = strict ? "<" : "\\le ";
      const ca = c === 1 ? "a^2" : odd ? `\\dfrac{a^2}{${1 / c}}` : `${c}a^2`;
      /** a^2/4 가 자연수가 아닐 때 b 를 그 정수 부분부터 센 개수 */
      const floorCount = rows.reduce((s, a) => s + (a ? 2 : 1) * (a ? N - Math.max(1, Math.floor(c * a * a)) + 1 : N), 0);
      const wrongs: [number, string][] = [
        [pairsCount(c, !strict, N), strict ? `판별식이 $0$인 경우까지 넣어 $b\\ge ${ca}$으로 세었다.` : `판별식이 $0$인 경우를 빼고 $b>${ca}$으로 세었다.`],
        [pairsCount(c, strict, N, 0), `$${ca}${rel}${N}$을 만족시키는 정수 $a$를 $a\\ge 0$에서만 세었다.`],
        [pairsCount(c, strict, N, 1) * 2, `$a=\\pm 1$부터 세고 $a=0$일 때의 $${N}$개를 빠뜨렸다.`],
        ...((odd
          ? [
              [pairsCount(1, strict, N), `일차항의 계수가 홀수인데 $\\dfrac{D}{4}=a^2-b$로 놓아 $b${strict ? ">" : "\\ge "}a^2$으로 세었다.`],
              [floorCount, `$a$가 홀수일 때 $b\\ge ${ca}$인 $b$를 $${ca}$의 정수 부분부터 세었다.`],
            ]
          : [
              [pairsCount(abs(m), strict, N), `$\\dfrac{D}{4}$를 세울 때 $(${abs(m)}a)^2$을 $${abs(m)}a^2$으로 계산하였다.`],
              [pairsCount(4 * c, strict, N), `$D=${4 * c}a^2-4b$를 $4$로 나누지 않고 $${4 * c}a^2${rel}b$로 놓았다.`],
            ]) as [number, string][]),
        [pairsCount(c, strict, N, 1), `정수 $a$를 자연수로만 보아 $a\\ge 1$인 경우만 세었다.`],
        [(2 * top + 1) * N, `$${ca}${rel}${N}$에서 정수 $a$의 범위만 구하고, 그 $a$마다 $b$를 $${N}$개씩 세었다.`],
        [2 * top + 1, `정수 $a$가 $${-top}$부터 $${top}$까지 $${2 * top + 1}$개인 것만 구하고 $a$마다 $b$의 개수를 세지 않았다.`],
        [v + per(0), "$a=0$인 경우도 $a=\\pm 0$으로 보아 두 번 세었다."],
        [strict ? NaN : v + 1, "$a=0$일 때 $b\\ge 0$에서 자연수가 아닌 $b=0$까지 세었다."],
      ].map(([w, why]) => [w === v || w === 0 ? NaN : (w as number), why as string]);
      return {
        branch: odd ? "일차항의 계수가 홀수, 등호 포함" : strict ? "0보다 크다, 등호 없음" : "0 이상, 등호 포함",
        form,
        slots: [N],
        answer: `$${v}$`,
        steps: [
          odd
            ? `모든 실수 $x$에 대하여 성립하려면 이차방정식의 판별식 $D$가 $D${rel}0$이어야 한다. $D=a^2-${1 / c}b${rel}0$이므로 $b${strict ? ">" : "\\ge "}${ca}$이다.`
            : `모든 실수 $x$에 대하여 성립하려면 이차방정식의 판별식 $D$가 $D${rel}0$이어야 한다. $\\dfrac{D}{4}=${ca}-b${rel}0$이므로 $b${strict ? ">" : "\\ge "}${ca}$이다.`,
          `$b\\le ${N}$이므로 $${ca}${rel}${N}$${odd ? `, 곧 $a^2${rel}${N / c}$` : ""}이어야 하고, 정수 $a$는 $${-top}$부터 $${top}$까지이다.`,
          `${odd ? `$a$가 홀수이면 $${ca}$이 자연수가 아니므로 $b$는 그보다 큰 가장 작은 자연수부터 센다. ` : ""}$a$의 값마다 $b$의 개수를 세면 ${listed}이다.`,
          `따라서 순서쌍 $(a, b)$의 개수는 $${v}$이다.`,
        ],
        wrong: pick(v, wrongs, under),
      };
    },
    check([N], form) {
      if (form === PAIRS.length) {
        const { f, rel } = readIneq(`${LETTER_POLY}>0`);
        let count = 0;
        for (let a = 1; a <= Number(N); a++)
          for (let b = 1; b <= Number(N); b++) {
            const [A, B, C] = tri(put(put(f, "a", a), "b", b)).map(val);
            if (shapeOf([A, B, C], rel) === "all") count++;
          }
        return res(n(count));
      }
      const [m, strict] = PAIRS[form];
      const { f, rel } = readIneq(`${pairsPoly(m)}${strict ? ">" : "\\ge "}0`);
      const top = Number(N);
      let count = 0;
      for (let a = -top; a <= top; a++)
        for (let b = 1; b <= top; b++) {
          const g = put(put(f, "a", a), "b", b);
          const [A, B, C] = tri(g).map(val);
          if (shapeOf([A, B, C], rel) === "all") count++;
        }
      return res(n(count));
    },
  }),
  spec({
    key: "above-line-slope-sum-from-solution-set",
    format: "객관식",
    difficulty: "심화중",
    title: "해가 주어진 이차부등식의 이차함수가 직선보다 늘 위에 있을 정수 기울기의 합",
    ability: "reasoning",
    plan: "주어진 해로 이차함수의 식을 정하고, 직선과의 차가 모든 실수에서 0 이상일 조건을 판별식으로 세워 기울기의 범위를 구한다.",
    why: "해에서 이차함수의 식을 먼저 정한 뒤, 두 식의 차를 새 이차부등식으로 보아 판별식의 조건을 세우는 두 단계가 필요하다.",
    concepts: [3, 1],
    pre: [SOLVE_QUAD, DISCRIMINANT],
    prompt: [
      "이차항의 계수가 $1$인 이차함수 $f(x)$에 대하여 이차부등식 $f(x)<0$의 해가 $@<x<@$이다. 모든 실수 $x$에 대하여 부등식 $f(x)\\ge @$이 성립하도록 하는 모든 정수 $m$의 값의 합은?",
      "이차항의 계수가 $1$인 이차함수 $f(x)$에 대하여 이차부등식 $f(x)<0$의 해가 $@<x<@$이다. 모든 실수 $x$에 대하여 부등식 $f(x)>@$이 성립하도록 하는 모든 정수 $m$의 값의 합은?",
    ],
    args: [
      [0, -2, 4, -17, 1],
      [1, 1, 3, -1, 0],
      // 직선과의 차의 상수항(t^2)이 같으면 m 을 옮겨 같은 문항이 되므로, t 를 문항마다 다르게 둔다.
      [0, -3, 1, -28, 3],
      [1, 2, 5, 9, 2],
      [0, -4, -1, -12, 4],
    ] as [form: number, p: number, q: number, nn: number, under: number][],
    make(form: number, p: number, q: number, nn: number, under: number) {
      const strict = form === 1;
      const S = p + q;
      const Pq = p * q;
      const t = Math.sqrt(Pq - nn);
      need(Number.isInteger(t) && t > 0, "범위의 끝이 정수가 아닙니다.");
      const [lo, hi] = [-S - 2 * t, -S + 2 * t];
      const cnt = 4 * t + (strict ? -1 : 1);
      const v = cnt * -S;
      need(S !== 0, "합이 늘 0입니다.");
      const line = polyT([1, nn]).replace("x", "mx");
      const g = `x^2${groupTerm(-1, `m${S >= 0 ? "+" : "-"}${abs(S)}`, "x")}${polyT([Pq - nn]).startsWith("-") ? "" : "+"}${Pq - nn}`;
      const fx = polyT([1, -S, Pq]);
      const wrongs: [number, string][] = [
        [cnt * S, `$f(x)$의 일차항의 계수의 부호를 바꾸어 범위의 가운데를 $${S}$로 보았다.`],
        [(2 * t + (strict ? -1 : 1)) * -S, "판별식 $D$를 세울 때 상수항에 $4$를 곱하지 않았다."],
        [cnt, "정수 $m$의 값의 합 대신 개수를 구하였다."],
        [lo + hi, "정수 $m$의 값을 모두 더하지 않고 범위의 두 끝만 더하였다."],
        [2 * v, `정수 $m$의 값의 합을 처음 값과 끝 값의 합에 개수를 곱하여 구하면서 $2$로 나누지 않았다.`],
        [
          (8 * t * t + (strict ? -1 : 1)) * -S,
          `$(m${S >= 0 ? "+" : "-"}${abs(S)})^2${strict ? "<" : "\\le "}${4 * t * t}$에서 제곱근을 구하지 않고 $-${4 * t * t}${strict ? "<" : "\\le "}m${S >= 0 ? "+" : "-"}${abs(S)}${strict ? "<" : "\\le "}${4 * t * t}$로 보았다.`,
        ],
        [badConst(Pq + nn, S, strict),`$f(x)-(${line})$의 상수항을 $${Pq}+${nn < 0 ? `(${nn})` : nn}=${Pq + nn}$로 잘못 정리하였다.`],
      ];
      return {
        branch: strict ? "0보다 크다, 끝을 뺌" : "0 이상, 끝을 넣음",
        form,
        slots: [p, q, line],
        answer: `$${v}$`,
        steps: [
          `$f(x)<0$의 해가 $${p}<x<${q}$이고 이차항의 계수가 $1$이므로 $f(x)=${pairX(p, q)}=${fx}$이다.`,
          `$f(x)-(${line})=${g}$이므로, 모든 실수 $x$에 대하여 이 식이 ${strict ? "$0$보다 크려면" : "$0$ 이상이려면"} 이차방정식의 판별식 $D$가 $D${strict ? "<" : "\\le "}0$이어야 한다.`,
          `$D=(m${S >= 0 ? "+" : "-"}${abs(S)})^2-${4 * (Pq - nn)}${strict ? "<" : "\\le "}0$에서 $(m${S >= 0 ? "+" : "-"}${abs(S)})^2${strict ? "<" : "\\le "}${t * t * 4}$이므로 $${rangeT([lo, !strict], [hi, !strict], "m")}$이다.`,
          `정수 $m$은 $${strict ? lo + 1 : lo}$부터 $${strict ? hi - 1 : hi}$까지 $${cnt}$개이고, 가운데 값이 $${-S}$이므로 그 합은 $${cnt}\\times ${-S < 0 ? `(${-S})` : -S}=${v}$이다.`,
        ],
        wrong: pick(v, wrongs, under),
      };
    },
    check([p, q, line], form) {
      const [a, b] = monicFrom(String(p), String(q));
      const f = E(`x^2+(${polyText(rat(a))})x+(${polyText(rat(b))})`);
      need(regionText(xSet(`${polyText(f)}<0`), "x") === `$${p}<x<${q}$`, "주어진 해와 다릅니다.");
      const rel: Rel = form ? ">" : "\\ge";
      let sum = 0;
      const ms: number[] = [];
      for (let m = -80; m <= 80; m++) {
        const g = minus(f, put(E(String(line)), "m", m));
        const [A, B, C] = tri(g).map(val);
        if (shapeOf([A, B, C], rel) === "all") {
          sum += m;
          ms.push(m);
        }
      }
      need(ms.length > 0 && ms[0] > -80 && ms[ms.length - 1] < 80, "범위가 끝없이 넓습니다.");
      const [A, B, C] = tri(minus(f, E(String(line))));
      const D = minus(times(B, B), times(scale(A, 4), C));
      return res(n(sum), [f, D]);
    },
  }),
  spec({
    key: "minimum-of-linear-expression-under-all-real",
    format: "단답형",
    difficulty: "심화중",
    title: "모든 실수에서 성립하는 이차부등식의 두 계수로 만든 식의 최솟값",
    ability: "problem_solving",
    plan: "판별식으로 b가 a의 이차식 이상이라는 조건을 얻고, 주어진 식을 a의 이차식으로 줄여 꼭짓점에서 최솟값을 찾는다.",
    why: "판별식의 조건으로 한 문자를 줄이고, 남은 문자의 이차식의 최솟값을 다시 구해야 한다.",
    concepts: [1],
    pre: [DISCRIMINANT, MINIMUM],
    prompt: [
      "모든 실수 $x$에 대하여 이차부등식 $x^2-2ax+b\\ge 0$이 성립하도록 하는 두 실수 $a$, $b$에 대하여 $@$의 최솟값을 구하시오.",
      "이차부등식 $x^2+4ax+b<0$의 해가 없도록 하는 두 실수 $a$, $b$에 대하여 $@$의 최솟값을 구하시오.",
    ],
    args: [
      [0, 1, 6, 0],
      [1, 1, -8, 3],
      [0, 2, -4, 0],
      [1, 1, -16, 9],
      [0, 4, -12, 4],
    ] as [form: number, cb: number, ca: number, c0: number][],
    make(form: number, cb: number, ca: number, c0: number) {
      const s = form ? 4 : 1;
      const expr = `${cb === 1 ? "" : cb}b${ca > 0 ? "+" : "-"}${abs(ca)}a${c0 ? (c0 > 0 ? `+${c0}` : `${c0}`) : ""}`;
      const A2 = cb * s;
      const a0 = -ca / (2 * A2);
      const v = A2 * a0 * a0 + ca * a0 + c0;
      const b0 = s * a0 * a0;
      need(Number.isInteger(v), "최솟값이 정수가 아닙니다.");
      const g = P.v("a").times(P.v("a")).times(A2).plus(P.v("a").times(ca)).plus(c0);
      const sq = `${A2 === 1 ? "" : A2}${sqT(a0, "a")}`;
      return {
        branch: form ? "해가 없음을 바꾸어 읽음" : "모든 실수에서 성립",
        form,
        slots: [expr],
        answer: `$${ft(v)}$`,
        steps: [
          form
            ? `해가 없으려면 모든 실수 $x$에 대하여 $x^2+4ax+b\\ge 0$이어야 하므로 판별식 $D$가 $D\\le 0$이어야 한다. $\\dfrac{D}{4}=4a^2-b\\le 0$에서 $b\\ge 4a^2$이다.`
            : "모든 실수 $x$에 대하여 성립하려면 판별식 $D$가 $D\\le 0$이어야 한다. $\\dfrac{D}{4}=a^2-b\\le 0$에서 $b\\ge a^2$이다.",
          `$b$의 계수가 양수이므로 $${expr}\\ge ${g.tex}$이고, 등호는 $b=${s === 1 ? "" : s}a^2$일 때 성립한다.`,
          `$${g.tex}=${sq}${v < 0 ? "" : "+"}${ft(v)}$이므로 $a=${ft(a0)}$일 때 가장 작다.`,
          `따라서 $a=${ft(a0)}$, $b=${ft(b0)}$일 때 최솟값은 $${ft(v)}$이다.`,
        ],
      };
    },
    check([expr], form) {
      const text = form ? "x^2+4ax+b\\ge 0" : "x^2-2ax+b\\ge 0";
      const { f } = readIneq(text);
      const [, B, C] = tri(f);
      // b 가 가장 작은 경계: 판별식이 0인 b
      const b0 = minus(C, minus(C, times(times(B, B), n(1, 4))));
      const e = E(String(expr));
      const cb = val(put(put(e, "a", 0), "b", 1)).sub(val(put(put(e, "a", 0), "b", 0)));
      need(cb.cmp(Qn(0)) > 0, "b의 계수가 양수가 아닙니다.");
      const g = put(e, "b", b0);
      const [A2, A1, A0] = tri(g, "a").map(val);
      const [a0, m] = vertex([A2, A1, A0] as Coefs);
      return res(rat(m), [eq("a", a0), eq("b", val(put(b0, "a", rat(a0))))]);
    },
  }),
  spec({
    key: "solution-set-then-all-real-integer-bound",
    format: "단답형",
    difficulty: "심화중",
    title: "해에서 읽은 계수로 만든 이차부등식이 모든 실수에서 성립할 정수 k의 끝값",
    ability: "understanding",
    plan: "주어진 해로 두 계수를 정하고, 그 계수로 만든 새 이차부등식이 모든 실수에서 성립할 조건을 이차항의 계수의 부호와 판별식으로 세운다.",
    why: "해에서 계수를 읽고, 새 부등식의 이차항의 계수의 부호를 확인한 뒤 판별식으로 범위를 정하는 두 단계가 필요하다.",
    concepts: [3, 1],
    pre: [SOLVE_QUAD, DISCRIMINANT],
    prompt: [
      "이차부등식 $x^2+ax+b<0$의 해가 $@<x<@$일 때, 모든 실수 $x$에 대하여 이차부등식 $bx^2+ax+k>0$이 성립하도록 하는 정수 $k$의 최솟값을 구하시오. (단, $a$, $b$는 상수이다.)",
      "이차부등식 $x^2+ax+b<0$의 해가 $@<x<@$일 때, 모든 실수 $x$에 대하여 이차부등식 $ax^2+bx+k<0$이 성립하도록 하는 정수 $k$의 최댓값을 구하시오. (단, $a$, $b$는 상수이다.)",
    ],
    args: [
      [0, 1, 4],
      [1, 2, 3],
      [0, -6, -1],
      [1, -2, 7],
      [0, 1, 16],
    ] as [form: number, p: number, q: number][],
    make(form: number, p: number, q: number) {
      const [a, b] = [-(p + q), p * q];
      const up = form === 0;
      const [lead, mid] = up ? [b, a] : [a, b];
      need(up ? lead > 0 : lead < 0, "이차항의 계수의 부호가 맞지 않습니다.");
      const bound = (mid * mid) / (4 * lead);
      const v = up ? Math.floor(bound + 1e-9) + 1 : Math.ceil(bound - 1e-9) - 1;
      const neat = up ? `${bx(b)}x^2${a > 0 ? "+" : "-"}${abs(a) === 1 ? "" : abs(a)}x+k` : `${bx(a)}x^2${b > 0 ? "+" : "-"}${abs(b) === 1 ? "" : abs(b)}x+k`;
      return {
        branch: up ? "아래로 볼록, 최솟값" : "위로 볼록, 최댓값",
        form,
        slots: [p, q],
        answer: `$${v}$`,
        steps: [
          `해가 $${p}<x<${q}$이므로 $x^2+ax+b=${pairX(p, q)}=${polyT([1, a, b])}$이고 $a=${a}$, $b=${b}$이다.`,
          `새 부등식은 $${neat}${up ? ">" : "<"}0$이고 이차항의 계수 $${lead}$가 ${up ? "양수" : "음수"}이므로, 모든 실수 $x$에 대하여 성립하려면 판별식 $D$가 $D<0$이어야 한다.`,
          `$D=${mid < 0 ? `(${mid})` : mid}^2-4\\times ${lead < 0 ? `(${lead})` : lead}\\times k=${polyT([-4 * lead, mid * mid], "k")}<0$에서 $k${up ? ">" : "<"}${qTex(Qn(mid * mid, 4 * lead))}$이다.`,
          `따라서 정수 $k$의 ${up ? "최솟값" : "최댓값"}은 $${v}$이다.`,
        ],
      };
    },
    check([p, q], form) {
      const [a, b] = monicFrom(String(p), String(q));
      const [A, B] = form ? [a, b] : [b, a];
      const text = `${polyText(rat(A))}x^2+(${polyText(rat(B))})x+k${form ? "<" : ">"}0`;
      const ps = kRegion(text, (s) => s === "all", true);
      need(ps.length === 1, "범위가 한 조각이 아닙니다.");
      const end = form ? ps[0].hi! : ps[0].lo!;
      const e = Number(end.n) / Number(end.d);
      const v = form ? Math.ceil(e - 1e-9) - 1 : Math.floor(e + 1e-9) + 1;
      return res(n(v), [rat(a), rat(b), rat(end)]);
    },
  }),
  spec({
    key: "two-zero-leading-cases-range-written",
    format: "서술형",
    difficulty: "심화중",
    title: "이차항의 계수가 두 k에서 0이 되는 부등식이 모든 실수에서 성립할 k의 범위",
    ability: "reasoning",
    plan: "이차항의 계수가 0이 되는 두 k를 따로 판단하고, 나머지 k에서는 이차항의 계수의 부호와 판별식을 함께 세워 범위를 합친다.",
    why: "이차항의 계수가 0이 되는 k가 둘이고 그때의 판단이 서로 달라, 경우를 나누어 판단한 뒤 범위를 합쳐야 한다.",
    concepts: [1],
    pre: [DISCRIMINANT, SOLVE_QUAD],
    prompt: "$x$에 대한 부등식 $@>0$이 $x$의 값에 관계없이 항상 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    args: [
      [1, -1],
      [2, -3],
      [-1, 2],
      [3, -1],
      [-2, -1],
    ] as [m: number, nn: number][],
    make(m: number, nn: number) {
      const K = P.v("k");
      const A = K.minus(m).times(K.minus(nn));
      const lin = linK(1, -m);
      const f = `(${A.tex})x^2${groupTerm(2, lin, "x")}+1`;
      const slope = 2 * (nn - m);
      const root = -1 / slope;
      const d4 = K.minus(m).times(K.minus(m)).minus(A);
      const up = nn < m;
      const ans = up ? `$k\\ge ${m}$` : `$k\\le ${m}$`;
      const keep = up ? `k>${m}` : `k<${m}`;
      return {
        branch: up ? "다른 0인 k가 작음, k가 큰 쪽" : "다른 0인 k가 큼, k가 작은 쪽",
        slots: [f],
        answer: ans,
        steps: [
          `이차항의 계수 $${A.tex}$가 $0$이 되는 $k=${m}$, $k=${nn}$인 경우를 따로 살핀다.`,
          [
            `$k=${m}$이면 좌변은 $1$이므로 부등식은 모든 실수 $x$에 대하여 성립한다. $k=${nn}$이면 부등식은 $${polyT([slope, 1])}>0$이 되어 $x${slope > 0 ? "\\le " : "\\ge "}${ft(root)}$인 $x$에서 성립하지 않는다. 곧 $k=${m}$은 조건에 맞고 $k=${nn}$은 맞지 않는다.`,
            "이차항의 계수가 $0$이 되는 두 경우를 찾았으나 각각 부등식이 성립하는지 판단하지 못했다.",
            `$k=${nn}$일 때의 일차부등식에 $x=${ft(root + (slope > 0 ? -1 : 1))}$를 넣어 성립하지 않음을 보여도 된다.`,
            `$k=${m}$, $k=${nn}$을 모두 이차부등식이 아니라는 까닭으로 빼었다.`,
          ],
          [
            `$k\\ne ${m}$, $k\\ne ${nn}$이면 이차항의 계수가 양수이고 판별식 $D$가 $D<0$이어야 한다. $\\dfrac{D}{4}=${sqT(m, "k")}-(${A.tex})=${d4.tex}<0$이다.`,
            "이차항의 계수가 양수여야 함은 밝혔으나 판별식에 대한 조건을 세우지 못했다.",
            `좌변을 완전제곱식으로 고쳐 꼭짓점의 $y$좌표가 양수일 조건으로 세워도 된다.`,
            "판별식의 조건을 $D>0$으로 거꾸로 세웠다.",
          ],
          [
            `$${d4.tex}<0$에서 $${keep}$이고, 이 범위에서 $${A.tex}=(${lin})(${linK(1, -nn)})>0$이므로 이차항의 계수도 양수이다. 곧 $${keep}$이다.`,
            "판별식의 조건은 풀었으나 이차항의 계수가 양수인지 확인하지 못했다.",
            `판별식의 조건에서 $${A.tex}>${sqT(m, "k")}\\ge 0$이므로 이차항의 계수가 양수라고 해도 된다. 값을 넣어 확인하면 그 범위에서 계수가 $0$이 아님도 밝힌다.`,
            `$${A.tex}>0$의 범위만 답으로 하였다.`,
          ],
          `이 범위에 조건에 맞는 $k=${m}$를 합하면 구하는 범위는 ${ans}이다.`,
        ],
      };
    },
    check([f]) {
      const text = `${f}>0`;
      const ps = kRegion(text, (s) => s === "all", false);
      const { f: g } = readIneq(text);
      const [A, B, C] = tri(g);
      const zs = zerosOf(A).exact;
      const roots = zs
        .map((z) => {
          const b = val(put(B, "k", rat(z)));
          return b.eq(Qn(0)) ? null : val(put(C, "k", rat(z))).neg().div(b);
        })
        .filter((r): r is Q => r !== null);
      const d4 = minus(times(times(B, B), n(1, 4)), times(A, C));
      return res(regionText(ps), roots.map(rat), [d4], endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "single-solution-three-cases-written",
    format: "서술형",
    difficulty: "심화중",
    title: "이차항의 계수가 문자인 부등식의 해가 오직 하나일 때의 해",
    ability: "problem_solving",
    plan: "이차항의 계수가 0인 경우를 먼저 판단하고, 판별식이 0인 k 두 개 가운데 그래프의 볼록한 방향이 맞는 것을 골라 해를 구한다.",
    why: "이차항의 계수가 0인 경우와 판별식이 0인 두 k를 모두 판단해야 하고, 그 가운데 하나만 해가 하나뿐이 된다.",
    concepts: [2],
    pre: [DISCRIMINANT, VERTEX],
    prompt: [
      "$x$에 대한 부등식 $@\\le 0$의 해가 오직 하나일 때, 그 해를 구하고 그 과정을 서술하시오.",
      "$x$에 대한 부등식 $@\\ge 0$의 해가 오직 하나일 때, 그 해를 구하고 그 과정을 서술하시오.",
    ],
    // 다섯째 값은 상수항의 k의 계수(없으면 2). 이차항의 계수를 t 로 놓은 판별식의 꼴이 문항마다,
    // 그리고 letter-leading-single-solution-value 의 다섯 문항과도 다르다.
    args: [
      [0, 1, 5, 1, 5],
      [1, -2, 0, -6, 5],
      [0, -2, 4, 1, 4],
      [1, -3, 3, 17, 3],
      [0, -2, -6, 3],
    ] as [form: number, u: number, v: number, w: number, g?: number][],
    make(form: number, u: number, v: number, w: number, g = 2) {
      const [A, B, C]: Co[] = [[1, 1, u], [-2, 1, v], [1, g, w]];
      const up = form === 0;
      need(v !== u, "이차항의 계수가 0일 때 일차식이 아닙니다.");
      const d = discOf(A, B, C);
      const rs = kroots(d.poly);
      need(rs.length === 2 && rs.every((r) => Number.isInteger(r) && r !== -u), "판별식이 0인 k가 맞지 않습니다.");
      const good = rs.filter((r) => (up ? coV(A, r) > 0 : coV(A, r) < 0));
      need(good.length === 1, "해가 하나뿐인 k가 하나가 아닙니다.");
      const k = good[0];
      const bad = rs.find((r) => r !== k)!;
      const at = (r: number) => [coV(A, r), coV(B, r), coV(C, r)] as const;
      const [ga, gb] = at(k);
      const [ba, bb] = at(bad);
      const h = -gb / (2 * ga);
      const hb = -bb / (2 * ba);
      need(h !== 0 && hb !== 0, "접하는 점이 알맞지 않습니다.");
      const [s0, c0] = [coV(B, -u), coV(C, -u)];
      const root = -c0 / s0;
      const rel = up ? "\\le " : "\\ge ";
      const f = pquad(A, B, C);
      const lead = (a: number) => (a === 1 ? "" : a === -1 ? "-" : `${a}`);
      const solves = up ? s0 > 0 : s0 < 0;
      return {
        branch: up ? "작거나 같다, 아래로 볼록인 k" : "크거나 같다, 위로 볼록인 k",
        form,
        slots: [f],
        answer: `$x=${ft(h)}$`,
        steps: [
          `이차항의 계수 $${linK(1, u)}$가 $0$인 경우와 아닌 경우로 나눈다.`,
          [
            `$k=${-u}$이면 $${polyT([s0, c0])}${rel}0$, 곧 $x${solves ? "\\le " : "\\ge "}${ft(root)}$이어서 해가 무수히 많으므로 맞지 않는다.`,
            "이차항의 계수가 $0$인 경우를 살폈으나 해의 개수를 판단하지 못했다.",
            `$k=${-u}$일 때 $x=${ft(root + (solves ? -1 : 1))}$, $x=${ft(root + (solves ? -2 : 2))}$에서 모두 성립함을 보여도 된다.`,
            `$k=${-u}$을 이차부등식이 아니라는 까닭만으로 뺐다(답은 같아도 이 기준만 깎는다).`,
          ],
          `$k\\ne ${-u}$이면 해가 오직 하나이려면 그래프가 $x$축에 접해야 하므로 판별식 $D$가 $D=0$이어야 한다.`,
          [
            `$${d.name}=${d.chain}=0$, 곧 $${factorK(d.poly)}=0$이므로 $k=${rs[0]}$ 또는 $k=${rs[1]}$이다.`,
            "접해야 함은 밝혔으나 판별식으로 $k$의 값을 구하지 못했다.",
            "좌변을 완전제곱식으로 고쳐 꼭짓점의 $y$좌표가 $0$일 조건으로 구해도 된다.",
            "해가 하나뿐일 조건을 판별식이 음수일 때로 보았다.",
          ],
          [
            `$k=${bad}$이면 좌변이 $${lead(ba)}${sqT(hb)}$이어서 모든 실수 $x$에서, $k=${k}$이면 $${lead(ga)}${sqT(h)}$이어서 $x=${ft(h)}$에서만 성립한다.`,
            "판별식이 $0$인 두 $k$를 구했으나 맞는 것을 가리지 못했다.",
            `이차항의 계수의 부호로 그래프가 ${up ? "아래로" : "위로"} 볼록한 $k=${k}$를 먼저 골라도 된다.`,
            `$k=${bad}$일 때도 해가 하나뿐이라고 보아 $x=${ft(hb)}$도 답에 넣었다.`,
          ],
          `따라서 구하는 해는 $x=${ft(h)}$이다.`,
        ],
      };
    },
    check([f], form) {
      const text = `${f}${form ? "\\ge " : "\\le "}0`;
      const ps = kRegion(text, (s) => s === "one", false);
      need(ps.length === 1 && ps[0].lo !== null && ps[0].hi !== null && ps[0].lo.eq(ps[0].hi), "k가 하나로 정해지지 않습니다.");
      const k = ps[0].lo!;
      const g = put(readIneq(text).f, "k", rat(k));
      const { f: whole } = readIneq(text);
      const [A, B, C] = tri(whole);
      const z = zerosOf(A).exact[0];
      const root = val(put(C, "k", rat(z))).neg().div(val(put(B, "k", rat(z))));
      const d4 = minus(times(times(B, B), n(1, 4)), times(A, C));
      const others = zerosOf(d4).exact.filter((r) => !r.eq(k));
      return res(
        regionText(xSet(`${polyText(g)}${form ? "\\ge " : "\\le "}0`), "x"),
        [rat(root)],
        [d4, ...zerosOf(d4).exact.map(rat)],
        [eq("x", touchX(text, k)), ...others.map(rat)],
      );
    },
  }),
];

/** 이차항의 계수의 글: 1 → "", -1 → "-" */
function bx(c: number) {
  return c === 1 ? "" : c === -1 ? "-" : `${c}`;
}
/** (x-p)(x-q) */
function pairX(p: number, q: number) {
  const one = (r: number) => (r ? `(x${r > 0 ? "-" : "+"}${abs(r)})` : "x");
  return `${one(p)}${one(q)}`;
}
void [scale, Q, kroots];
