/**
 * HC10301 경우의 수 — 기본 · 응용.
 *
 * 합의 법칙, 곱의 법칙, 수형도, 빠짐없이 세기만 쓴다. 순열의 수와 조합의 수의 기호와 공식은 쓰지 않는다
 * (그것은 HC10302, HC10303부터이다). 곱의 법칙으로 자연스럽게 세는 것(자리마다 같은 숫자를 다시 써도 되는
 * 수, 사람마다 하나씩 고르는 것)은 쓴다.
 */
import { eq, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  count,
  fresh,
  int,
  naturals,
  need,
  range,
  readTowns,
  tuples,
} from "./check";
import {
  placed,
  prodT,
  row,
  rows,
  sumT,
  timesT,
  townFigure,
  type At,
  type Town,
} from "./kit";
import {
  ADD_OR_TIMES,
  AND_RULE,
  CASE,
  DIVISORS,
  FACTORIZE,
  HOW,
  LINEAR,
  MULTIPLE,
  OR_RULE,
  OVERLAP,
} from "./names";

const DICE = range(1, 6);
const pairs = tuples([DICE, DICE]);
/** 소인수분해 `2^{3}\times 3^{2}\times 5` */
const powT = (f: readonly (readonly [number, number])[]) =>
  f.map(([p, e]) => (e === 1 ? `${p}` : `${p}^{${e}}`)).join("\\times ");
const factorize = (v: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= v; p++) {
    let e = 0;
    while (v % p === 0) {
      v /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (v > 1) out.push([v, 1]);
  return out;
};
const divisorsOf = (v: number) => naturals(v, (d) => v % d === 0);

export const k01a: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "dice-sum-multiple-or-difference",
    format: "객관식",
    difficulty: "기본",
    title: "합이 배수이거나 차가 정해진 두 주사위의 눈",
    ability: "calculation",
    plan: "두 조건에 맞는 경우를 각각 순서쌍으로 늘어놓아 세고, 두 조건에 함께 맞는 순서쌍을 한 번 뺀다.",
    why: "두 조건의 순서쌍을 빠짐없이 늘어놓고 겹친 것을 한 번만 세면 된다.",
    concepts: [1],
    pre: [OR_RULE, OVERLAP],
    prompt: `서로 다른 두 개의 주사위를 동시에 던질 때, 나오는 두 눈의 수의 합이 $@$의 배수이거나 두 눈의 수의 차가 $@$인 경우의 수는?`,
    args: [
      [9, 3, 1],
      [4, 2, 2],
      [3, 3, 3],
      [5, 1, 4],
      [10, 2, 5],
    ] as [m: number, d: number, at: At][],
    make(m: number, d: number, at: At) {
      const A = pairs.filter(([x, y]) => (x + y) % m === 0);
      const B = pairs.filter(([x, y]) => Math.abs(x - y) === d);
      const both = A.filter(([x, y]) => Math.abs(x - y) === d);
      const v = A.length + B.length - both.length;
      need(both.length > 0, "겹치는 경우가 없습니다.");
      const sums = range(2, 12).filter((s) => s % m === 0);
      const by = (s: number) => pairs.filter(([x, y]) => x + y === s).length;
      const pt = (p: readonly number[]) => `$(${p[0]}, ${p[1]})$`;
      const unordered = pairs.filter(
        ([x, y]) => x <= y && ((x + y) % m === 0 || Math.abs(x - y) === d),
      ).length;
      // 차가 d인 것을 (큰 눈, 작은 눈) 한쪽 차례로만 센 것
      const oneWay = A.length + B.length / 2 - both.length / 2;
      // 합이 m의 배수인 것 가운데 합이 m인 것만 센 것
      const onlyM =
        by(m) + B.length - both.filter(([x, y]) => x + y === m).length;
      return {
        branch:
          sums.length > 1 ? "배수가 되는 합이 여럿" : "배수가 되는 합이 하나",
        slots: [m, d],
        answer: `$${v}$`,
        steps: [
          `두 눈의 수를 순서쌍 $(a, b)$로 나타낸다.`,
          `합이 $${m}$의 배수인 것은 합이 ${sums.map((s) => `$${s}$`).join(", ")}인 경우이고, 그 수는 $${sumT(sums.map(by))}$이다.`,
          `차가 $${d}$인 것은 ${B.map(pt).join(", ")}의 $${B.length}$가지이다.`,
          `두 조건을 모두 만족시키는 것은 ${both.map(pt).join(", ")}의 $${both.length}$가지이므로 두 번 세지 않도록 한 번 뺀다.`,
          `따라서 구하는 경우의 수는 $${A.length}+${B.length}-${both.length}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              A.length,
              `차가 $${d}$인 경우를 세지 않고 합이 $${m}$의 배수인 $${A.length}$가지만 세었다.`,
            ],
            [
              B.length,
              `합이 $${m}$의 배수인 경우를 세지 않고 차가 $${d}$인 $${B.length}$가지만 세었다.`,
            ],
            [
              A.length + B.length - 2 * both.length,
              `겹치는 $${both.length}$가지를 두 번 빼어 $${A.length}+${B.length}-${2 * both.length}=${A.length + B.length - 2 * both.length}$로 구했다.`,
            ],
            [
              unordered,
              `두 주사위를 구별하지 않고 눈의 수의 짝만 세어 $${unordered}$가지로 구했다.`,
            ],
            [
              A.length + B.length,
              `겹치는 경우를 빼지 않고 $${A.length}+${B.length}=${A.length + B.length}$로 구했다.`,
            ],
            [
              A.length + 2 * B.length - both.length,
              `차가 $${d}$인 것을 (큰 눈, 작은 눈)과 (작은 눈, 큰 눈)으로 한 번 더 나누어 $${2 * B.length}$가지로 보아 $${A.length}+${2 * B.length}-${both.length}=${A.length + 2 * B.length - both.length}$로 구했다.`,
            ],
            [
              oneWay,
              `차가 $${d}$인 것을 첫째 주사위의 눈이 더 큰 경우만 세어 $${B.length / 2}$가지로 보고, 겹치는 것도 $${both.length / 2}$가지로 보아 $${A.length}+${B.length / 2}-${both.length / 2}=${oneWay}$로 구했다.`,
            ],
            ...(sums.length > 1
              ? ([
                  [
                    onlyM,
                    `합이 $${m}$의 배수인 것 가운데 합이 $${m}$인 경우만 세어 $${by(m)}+${B.length}-${both.filter(([x, y]) => x + y === m).length}=${onlyM}$로 구했다.`,
                  ],
                ] as [number, string][])
              : []),
            [
              36 - v,
              `구하는 경우가 아닌 것의 수 $36-${v}=${36 - v}$를 답으로 썼다.`,
            ],
            [
              A.length * B.length,
              `합의 법칙 대신 곱의 법칙을 써서 $${A.length}\\times ${B.length}=${A.length * B.length}$로 구했다.`,
            ],
          ],
          at,
          36,
        ),
      };
    },
    check([m, d]) {
      fresh();
      const [M, D] = [int(m), int(d)];
      need(M >= 2 && D >= 1 && D <= 5, "조건이 알맞지 않습니다.");
      const all = pairs;
      const A = count(all, ([x, y]) => (x + y) % M === 0);
      const B = count(all, ([x, y]) => Math.abs(x - y) === D);
      const both = count(
        all,
        ([x, y]) => (x + y) % M === 0 && Math.abs(x - y) === D,
      );
      const v = count(
        all,
        ([x, y]) => (x + y) % M === 0 || Math.abs(x - y) === D,
      );
      return res(v, [A, B, both]);
    },
  }),
  spec({
    key: "rice-or-noodle-with-drink",
    format: "객관식",
    difficulty: "기본",
    title: "밥과 면 가운데 하나와 음료를 고르는 주문",
    ability: "understanding",
    plan: "밥과 면 가운데 하나를 고르는 것은 합의 법칙으로, 거기에 음료를 함께 고르는 것은 곱의 법칙으로 센다.",
    why: "더할 곳과 곱할 곳을 가르면 식 하나로 구할 수 있다.",
    concepts: [1, 2],
    pre: [OR_RULE, AND_RULE, ADD_OR_TIMES],
    prompt: `어느 식당에는 서로 다른 밥 메뉴 $@$가지, 서로 다른 면 메뉴 $@$가지, 서로 다른 음료 $@$가지가 있다. 밥 메뉴와 면 메뉴를 모두 합한 것 가운데 한 가지와 음료 한 가지를 골라 주문하는 경우의 수는?`,
    args: [
      [3, 4, 5, 1],
      [5, 3, 3, 2],
      [4, 2, 2, 3],
      [2, 7, 4, 4],
      [6, 4, 4, 5],
    ] as [a: number, b: number, c: number, at: At][],
    make(a: number, b: number, c: number, at: At) {
      const v = (a + b) * c;
      return {
        branch: a > b ? "밥 메뉴가 더 많음" : "면 메뉴가 더 많음",
        slots: [a, b, c],
        answer: `$${v}$`,
        steps: [
          `밥 메뉴와 면 메뉴 가운데 한 가지를 고르는 두 경우는 함께 일어나지 않으므로 합의 법칙에 의하여 $${a}+${b}=${a + b}$가지이다.`,
          `그 각각에 대하여 음료를 고르는 경우가 $${c}$가지씩이므로 곱의 법칙에 의하여 $${a + b}\\times ${c}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              a + b + c,
              `세 종류를 모두 더해 $${a}+${b}+${c}=${a + b + c}$로 구했다.`,
            ],
            [a + b, `음료를 고르는 것을 빠뜨려 $${a}+${b}=${a + b}$로 구했다.`],
            [
              a * c,
              `면 메뉴를 빠뜨리고 밥 메뉴와 음료만 곱해 $${a}\\times ${c}=${a * c}$로 구했다.`,
            ],
            [
              b * c,
              `밥 메뉴를 빠뜨리고 면 메뉴와 음료만 곱해 $${b}\\times ${c}=${b * c}$로 구했다.`,
            ],
            [
              a * b * c,
              `밥과 면을 모두 고르는 것으로 보아 $${a}\\times ${b}\\times ${c}=${a * b * c}$로 구했다.`,
            ],
            [
              (a + b) * (c + 1),
              `음료를 고르지 않는 경우까지 세어 $${a + b}\\times ${c + 1}=${(a + b) * (c + 1)}$로 구했다.`,
            ],
            [
              (a + b + a * b) * c,
              `밥과 면을 함께 고르는 $${a * b}$가지까지 더해 $(${a}+${b}+${a * b})\\times ${c}=${(a + b + a * b) * c}$로 구했다.`,
            ],
            [
              (a + 1) * (b + 1) * (c + 1) - 1,
              `세 종류를 저마다 고르거나 고르지 않는다고 보아 $${a + 1}\\times ${b + 1}\\times ${c + 1}-1=${(a + 1) * (b + 1) * (c + 1) - 1}$로 구했다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([a, b, c]) {
      fresh();
      const mains = [
        ...range(1, int(a)).map((i) => `밥${i}`),
        ...range(1, int(b)).map((i) => `면${i}`),
      ];
      const drinks = range(1, int(c));
      const v = tuples<string | number>([mains, drinks]).length;
      return res(v, [mains.length]);
    },
  }),
  spec({
    key: "coin-payment-methods",
    format: "단답형",
    difficulty: "기본",
    title: "세 종류의 동전으로 지불하는 방법의 수",
    ability: "calculation",
    plan: "동전의 종류마다 쓰는 개수를 0개부터 정하는 경우를 곱하고, 하나도 쓰지 않는 경우를 뺀다.",
    why: "종류마다 고르는 경우를 곱의 법칙으로 곱하면 된다.",
    concepts: [2, 4],
    pre: [AND_RULE],
    prompt: `$500$원짜리 동전 $@$개, $100$원짜리 동전 $@$개, $10$원짜리 동전 $@$개의 일부 또는 전부를 써서 돈을 지불하는 방법의 수를 구하시오. (단, 같은 종류의 동전은 서로 구별하지 않고, 지불하는 금액이 같더라도 쓰는 동전의 개수가 다르면 다른 방법으로 센다. $0$원을 지불하는 것은 제외한다.)`,
    args: [
      [2, 4, 3],
      [3, 2, 5],
      [1, 5, 6],
      [2, 2, 6],
      [2, 6, 1],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      const all = (a + 1) * (b + 1) * (c + 1);
      return {
        branch:
          Math.min(a, b, c) === 1 ? "한 종류가 한 개뿐" : "모두 두 개 이상",
        slots: [a, b, c],
        answer: `$${all - 1}$`,
        steps: [
          `$500$원짜리는 $0$개부터 $${a}$개까지 $${a + 1}$가지, $100$원짜리는 $${b + 1}$가지, $10$원짜리는 $${c + 1}$가지로 쓸 수 있다.`,
          `곱의 법칙에 의하여 $${prodT([a + 1, b + 1, c + 1])}$이고, 이 가운데 하나도 쓰지 않는 $1$가지는 $0$원이므로 뺀다.`,
          `따라서 지불하는 방법의 수는 $${all}-1=${all - 1}$이다.`,
        ],
      };
    },
    check([a, b, c]) {
      fresh();
      const ways = tuples([
        range(0, int(a)),
        range(0, int(b)),
        range(0, int(c)),
      ]);
      const all = ways.length;
      return res(
        count(ways, (t) => t.some((v) => v > 0)),
        [all],
      );
    },
  }),
  spec({
    key: "natural-pairs-below-line",
    format: "단답형",
    difficulty: "기본",
    title: "일차부등식을 만족시키는 자연수의 순서쌍",
    ability: "calculation",
    plan: "y의 값을 하나씩 정하고 그때마다 x가 될 수 있는 자연수의 개수를 세어 더한다.",
    why: "한 문자의 값으로 경우를 나누어 합의 법칙으로 더하면 된다.",
    concepts: [1, 3],
    pre: [OR_RULE, LINEAR],
    prompt: `부등식 $@x+@y\\leq @$를 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.`,
    args: [
      [1, 2, 11],
      [2, 3, 20],
      [3, 2, 19],
      [1, 3, 14],
      [2, 1, 13],
    ] as [p: number, q: number, r: number][],
    make(p: number, q: number, r: number) {
      const ys = range(1, r).filter((y) => r - q * y >= p);
      const xs = ys.map((y) => Math.floor((r - q * y) / p));
      const v = xs.reduce((s, k) => s + k, 0);
      const line = (y: number, k: number) =>
        p === 1
          ? `$y=${y}$이면 $x\\leq ${r - q * y}$이므로 $${k}$개`
          : `$y=${y}$이면 $${p}x\\leq ${r - q * y}$이므로 $${k}$개`;
      return {
        branch: p === 1 ? "x의 계수가 1" : "x의 계수가 1이 아님",
        slots: [p, q, r],
        answer: `$${v}$`,
        steps: [
          `$y$의 값으로 경우를 나눈다. $x\\geq 1$이므로 $${q}y\\leq ${r}-${p}=${r - p}$이고, $y$는 $1$부터 $${ys.length}$까지의 자연수이다.`,
          `${ys.map((y, i) => line(y, xs[i])).join(", ")}이다.`,
          `$y$의 값이 다르면 겹치지 않으므로 합의 법칙에 의하여 $${sumT(xs)}$이다.`,
        ],
      };
    },
    check([p, q, r]) {
      fresh();
      const [P, Q, R] = [p, q, r].map(int);
      const xs = range(1, R);
      const v = count(tuples([xs, xs]), ([x, y]) => P * x + Q * y <= R);
      return res(v, [count(xs, (x) => P * x + Q <= R)]);
    },
  }),
  spec({
    key: "divisors-not-multiple-of-k",
    format: "서술형",
    difficulty: "기본",
    title: "어떤 수의 배수가 아닌 약수의 개수",
    ability: "understanding",
    plan: "소인수분해로 약수의 개수를 곱의 법칙으로 세고, k의 배수인 약수의 개수를 빼 준다.",
    why: "약수의 꼴을 곱의 법칙으로 세고 전체에서 빼면 된다.",
    concepts: [2, 4],
    pre: [FACTORIZE, DIVISORS, AND_RULE],
    prompt: `$@$의 양의 약수 가운데 $@$의 배수가 아닌 것의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [900, 6],
      [360, 12],
      [720, 6],
      [2160, 12],
      [1260, 6],
    ] as [N: number, k: number][],
    make(N: number, k: number) {
      const f = factorize(N);
      const g = factorize(k);
      const e = (p: number, h = f) => h.find(([q]) => q === p)?.[1] ?? 0;
      need(
        g.length === 2 && g.every(([p, x]) => e(p) > x),
        "k가 알맞지 않습니다.",
      );
      const total = f.reduce((s, [, x]) => s * (x + 1), 1);
      const mult = f.reduce((s, [p, x]) => s * (x - e(p, g) + 1), 1);
      const v = total - mult;
      const [[p, kp], [q, kq]] = g;
      const rest = f
        .filter(([r]) => r !== p && r !== q)
        .reduce((s, [, x]) => s * (x + 1), 1);
      // p의 지수가 kp보다 작은 것, q의 지수가 kq보다 작은 것, 둘 다인 것
      const lowP = kp * (e(q) + 1) * rest;
      const lowQ = kq * (e(p) + 1) * rest;
      const lowBoth = kp * kq * rest;
      const exps = f.map(([, x]) => x + 1);
      const ranges = f
        .map(([r, x]) => `$${r}$의 지수는 $0$부터 $${x}$까지 $${x + 1}$가지`)
        .join(", ");
      const need2 = f
        .map(([r, x]) => {
          const lo = e(r, g);
          return lo
            ? `$${r}$의 지수는 $${lo}$부터 $${x}$까지 $${x - lo + 1}$가지`
            : `$${r}$의 지수는 $${x + 1}$가지`;
        })
        .join(", ");
      // 흔한 오류: q의 지수의 조건을 빠뜨림
      const dropQ = f.reduce(
        (s, [r, x]) => s * (r === p ? x - kp + 1 : x + 1),
        1,
      );
      // 배수의 개수나 흔한 오류의 값이 답과 같으면, 잘못 푼 답안이 맞은 것처럼 보인다.
      need(
        mult !== v && dropQ !== v && total - dropQ !== v && lowP + lowQ !== v,
        "흔한 오류의 값이 답과 같습니다.",
      );
      // 묻는 배수의 수가 그대로 답이면 발문의 수를 옮겨 적은 답안과 가려지지 않는다.
      need(v !== k && v !== N, "답이 발문의 수와 같습니다.");
      return {
        branch: g.some(([, x]) => x > 1)
          ? "k의 소인수의 지수가 2 이상"
          : "k가 서로 다른 두 소수의 곱",
        slots: [N, k],
        answer: `$${v}$`,
        steps: [
          `양의 약수는 소인수분해한 꼴에서 소인수마다 지수를 골라 만든다. 그러므로 먼저 소인수마다 고를 수 있는 지수의 가짓수를 정한다.`,
          row(
            `$${N}=${powT(f)}$이므로 양의 약수는 ${ranges}로 지수를 골라 만든다.`,
            `소인수분해는 바르게 했으나 지수의 가짓수를 잘못 셌다.`,
            [
              `$${N}$을 작은 소수부터 차례로 나누면 $${powT(f)}$이고, 약수의 지수는 $0$부터 그 소인수의 지수까지이므로 ${f.map(([r, x]) => `$${r}$은 $${x + 1}$가지`).join(", ")}이다.`,
              exps.join(","),
            ],
            [
              `지수를 $1$부터 골라 ${f.map(([r, x]) => `$${r}$은 $${x}$가지`).join(", ")}로 셌다.`,
              f.map(([, x]) => x).join(","),
            ],
            exps.join(","),
          ),
          `$${k}=${powT(g)}$이므로 약수가 $${k}$의 배수인지는 $${p}$, $${q}$의 지수로 정해진다.`,
          row(
            `양의 약수는 곱의 법칙에 의하여 $${prodT(exps)}$개이고, $${k}$의 배수인 약수는 ${need2}로 지수를 고른 것이므로 $${prodT(f.map(([r, x]) => x - e(r, g) + 1))}$개이다. 따라서 $${k}$의 배수가 아닌 약수는 $${total}-${mult}=${v}$개이다.`,
            `전체 약수의 개수와 $${k}$의 배수인 약수의 개수 가운데 하나만 바르게 구했거나, 둘 다 구했으나 빼지 않았다.`,
            [
              `$${k}$의 배수가 아닌 약수는 $${p}$의 지수가 $${kp}$보다 작거나 $${q}$의 지수가 $${kq}$보다 작은 것이다. $${p}$의 지수가 작은 약수 $${lowP}$개와 $${q}$의 지수가 작은 약수 $${lowQ}$개를 더하고 둘 다인 $${lowBoth}$개를 빼면 $${lowP}+${lowQ}-${lowBoth}=${v}$개이다.`,
              lowP + lowQ - lowBoth,
            ],
            [
              `$${p}$의 지수가 작은 것과 $${q}$의 지수가 작은 것을 더하기만 하고 겹친 것을 빼지 않아 $${lowP}+${lowQ}=${lowP + lowQ}$로 구했다.`,
              lowP + lowQ,
            ],
            v,
          ),
          `$${k}$의 배수인 약수와 배수가 아닌 약수는 겹치지 않고, 둘을 합하면 양의 약수 전체이다.`,
          `따라서 $${N}$의 양의 약수 가운데 $${k}$의 배수가 아닌 것은 $${v}$개이다.`,
        ],
      };
    },
    check([n, k]) {
      fresh();
      const [N, K] = [int(n), int(k)];
      need(N <= 10000 && K > 1, "수가 알맞지 않습니다.");
      const ds = divisorsOf(N);
      const mult = count(ds, (d) => d % K === 0);
      // 소인수마다 그 소인수의 거듭제곱인 약수(1 포함)의 개수 = 고를 수 있는 지수의 가짓수
      const primes = ds.filter(
        (d) => d > 1 && count(ds, (x) => x > 1 && d % x === 0) === 1,
      );
      const choices = primes.map((pr) =>
        count(
          ds,
          (d) =>
            d === 1 ||
            (d % pr === 0 && primes.every((o) => o === pr || d % o !== 0)),
        ),
      );
      return {
        answer: ds.length - mult,
        facts: [choices, [ds.length - mult]],
      };
    },
  }),
  spec({
    key: "round-trip-through-other-town",
    format: "서술형",
    difficulty: "기본",
    title: "갈 때와 다른 마을을 지나 돌아오는 길",
    ability: "understanding",
    plan: "거쳐 가는 마을로 경우를 나누어 곱의 법칙으로 세고, 갈 때와 올 때의 짝을 다시 곱의 법칙과 합의 법칙으로 센다.",
    why: "거쳐 가는 마을마다 곱하고 두 경우를 더하면 된다.",
    concepts: [1, 2, 5],
    pre: [OR_RULE, AND_RULE],
    prompt: `네 마을 A, B, C, D 사이에 A와 B를 잇는 길이 $@$가지, B와 D를 잇는 길이 $@$가지, A와 C를 잇는 길이 $@$가지, C와 D를 잇는 길이 $@$가지 있고, 이 밖의 길은 없다. A에서 출발하여 D에 갔다가 다시 A로 돌아오는데, 돌아올 때는 갈 때 지난 마을이 아닌 다른 마을을 지나는 경우의 수를 구하고, 그 과정을 서술하시오. (단, 길은 어느 쪽으로도 갈 수 있고, 한 번 갈 때 같은 마을을 두 번 지나지 않는다.)`,
    args: [
      [2, 3, 4, 2],
      [3, 2, 2, 5],
      [2, 4, 3, 3],
      [3, 3, 4, 4],
      [5, 2, 3, 3],
    ] as [a: number, b: number, c: number, d: number][],
    make(a: number, b: number, c: number, d: number) {
      const [viaB, viaC] = [a * b, c * d];
      // 더한 값과 곱한 값이 같으면 합의 법칙을 잘못 쓴 답안도 맞은 값을 낸다.
      need(a + b !== viaB && c + d !== viaC, "합과 곱이 같은 길의 수입니다.");
      const v = 2 * viaB * viaC;
      return {
        branch:
          viaB > viaC ? "B를 지나는 길이 더 많음" : "C를 지나는 길이 더 많음",
        slots: [a, b, c, d],
        answer: `$${v}$`,
        steps: [
          `A에서 D로 가는 길은 B를 지나거나 C를 지나야 하고, B와 C 사이의 길은 없으므로 한 번 갈 때 B와 C를 함께 지나지 않는다.`,
          `갈 때 지나는 마을로 경우를 나누면 갈 때 B를 지나는 경우와 C를 지나는 경우는 겹치지 않고, 돌아올 때는 갈 때 지나지 않은 마을을 지나야 한다.`,
          row(
            `B를 지나 가는 경우는 곱의 법칙에 의하여 $${a}\\times ${b}=${viaB}$가지, C를 지나 가는 경우는 $${c}\\times ${d}=${viaC}$가지이다.`,
            `B를 지나는 경우와 C를 지나는 경우 가운데 하나만 바르게 구했다.`,
            [
              `A에서 B로 가는 길마다 B에서 D로 가는 길을 짝지어 늘어놓아도 $${viaB}$가지, C를 지나는 것도 $${viaC}$가지이다.`,
              `${viaB},${viaC}`,
            ],
            [
              `곱의 법칙 대신 합의 법칙을 써서 $${a}+${b}=${a + b}$가지, $${c}+${d}=${c + d}$가지로 구했다.`,
              `${a + b},${c + d}`,
            ],
            `${viaB},${viaC}`,
          ),
          row(
            `갈 때 B, 올 때 C를 지나는 경우는 $${viaB}\\times ${viaC}=${viaB * viaC}$가지, 갈 때 C, 올 때 B를 지나는 경우도 $${viaC}\\times ${viaB}=${viaB * viaC}$가지이다. 두 경우는 겹치지 않으므로 $${viaB * viaC}+${viaB * viaC}=${v}$이다.`,
            `갈 때와 올 때의 경우를 곱하였으나 두 경우 가운데 하나만 셌다.`,
            [
              `A에서 D로 가는 $${viaB + viaC}$가지마다 돌아오는 길은 갈 때와 다른 마을을 지나는 길이므로, B를 지나 간 $${viaB}$가지는 $${viaC}$가지씩, C를 지나 간 $${viaC}$가지는 $${viaB}$가지씩 돌아와 $${viaB}\\times ${viaC}+${viaC}\\times ${viaB}=${v}$이다.`,
              v,
            ],
            [
              `갈 때 B, 올 때 C를 지나는 경우만 세어 $${viaB * viaC}$로 구했다.`,
              viaB * viaC,
            ],
            v,
          ),
          `따라서 구하는 경우의 수는 $${v}$이다.`,
        ],
      };
    },
    check([a, b, c, d]) {
      fresh();
      // 길마다 이름을 붙여 늘어놓는다.
      const roads: [string, string, string][] = [];
      const add = (u: string, w: string, k: number) =>
        range(1, k).forEach((i) => roads.push([u, w, `${u}${w}${i}`]));
      add("A", "B", int(a));
      add("B", "D", int(b));
      add("A", "C", int(c));
      add("C", "D", int(d));
      // 지나는 마을과 길을 함께 기록한다.
      const routes: { towns: string[]; roads: string[] }[] = [];
      const walk2 = (at: string, towns: string[], used: string[]) => {
        if (at === "D") {
          routes.push({ towns: [...towns], roads: [...used] });
          return;
        }
        for (const [u, w, name] of roads) {
          const next = u === at ? w : w === at ? u : null;
          if (next && !towns.includes(next))
            walk2(next, [...towns, next], [...used, name]);
        }
      };
      walk2("A", ["A"], []);
      const mid = (r: { towns: string[] }) => r.towns.slice(1, -1).join();
      const viaB = count(routes, (r) => mid(r) === "B");
      const viaC = count(routes, (r) => mid(r) === "C");
      let v = 0;
      for (const out of routes)
        for (const back of routes) if (mid(out) !== mid(back)) v++;
      return { answer: v, facts: [[viaB, viaC], [v]] };
    },
  }),

  /* ── 응용 ── */
  spec({
    key: "three-digit-numbers-repeated-digits",
    format: "객관식",
    difficulty: "응용",
    title: "같은 숫자를 다시 써도 되는 세 자리 자연수",
    ability: "understanding",
    plan: "일의 자리를 먼저 정하고, 일의 자리가 0인지에 따라 백의 자리에 올 수 있는 숫자의 수가 달라지므로 두 경우로 나누어 곱한 뒤 더한다.",
    why: "백의 자리에는 0이 오지 못하고 일의 자리와도 달라야 해서, 일의 자리가 0이면 막히는 숫자가 겹친다. 이것을 보아 경우를 나누어야 한다.",
    concepts: [1, 2],
    pre: [AND_RULE, MULTIPLE],
    prompt: `$0$부터 $@$까지의 숫자 가운데에서 같은 숫자를 여러 번 써도 되도록 골라 만들 수 있는 세 자리 자연수 가운데 $@$의 배수이면서 백의 자리의 숫자와 일의 자리의 숫자가 서로 다른 수의 개수는?`,
    args: [
      [7, 5, 1],
      [3, 2, 2],
      [6, 5, 3],
      [5, 2, 4],
      [9, 5, 5],
    ] as [d: number, m: 2 | 5, at: At][],
    make(d: number, m: 2 | 5, at: At) {
      const digits = range(0, d);
      const last = digits.filter((x) => x % m === 0);
      const L = last.length;
      // 일의 자리가 0이면 백의 자리는 1부터 d까지, 0이 아니면 거기서 일의 자리의 숫자를 뺀다.
      const zero = d * (d + 1);
      const other = (L - 1) * (d - 1) * (d + 1);
      const v = zero + other;
      const old = d * (d + 1) * L;
      const lastT = last.map((x) => `$${x}$`).join(", ");
      const nonzero = last.filter((x) => x !== 0);
      return {
        branch: m === 2 ? "짝수" : "5의 배수",
        slots: [d, m],
        answer: `$${v}$`,
        steps: [
          `$${m}$의 배수는 일의 자리의 숫자가 ${lastT} 가운데 하나이다. 백의 자리에는 $0$이 올 수 없고 일의 자리의 숫자도 올 수 없으므로, 일의 자리가 $0$인 경우와 $0$이 아닌 경우로 나눈다. 두 경우는 겹치지 않는다.`,
          `일의 자리가 $0$이면 백의 자리는 $1$부터 $${d}$까지의 $${d}$가지, 십의 자리는 $0$부터 $${d}$까지의 $${d + 1}$가지이므로 $${prodT([d, d + 1])}$개이다.`,
          nonzero.length === 1
            ? `일의 자리가 $${nonzero[0]}$이면 백의 자리는 $0$과 $${nonzero[0]}$를 뺀 $${d - 1}$가지, 십의 자리는 $${d + 1}$가지이므로 $${prodT([d - 1, d + 1])}$개이다.`
            : `일의 자리가 ${nonzero.map((x) => `$${x}$`).join(", ")} 가운데 하나이면 $${L - 1}$가지, 백의 자리는 $0$과 일의 자리의 숫자를 뺀 $${d - 1}$가지, 십의 자리는 $${d + 1}$가지이므로 $${prodT([L - 1, d - 1, d + 1])}$개이다.`,
          `따라서 합의 법칙에 의하여 $${zero}+${other}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              old,
              `백의 자리와 일의 자리가 다르다는 조건을 쓰지 않아 $${prodT([d, d + 1, L])}$로 구했다.`,
            ],
            [
              (d - 1) * (d + 1) * L,
              `일의 자리가 $0$일 때도 백의 자리에서 한 숫자를 더 빼어 $${prodT([d - 1, d + 1, L])}$로 구했다.`,
            ],
            [
              d * (d + 1) * (L - 1),
              `일의 자리가 $0$이 아닌 경우에도 백의 자리를 $${d}$가지로 보고 일의 자리가 $0$인 경우를 빠뜨려 $${prodT([d, d + 1, L - 1])}$로 구했다.`,
            ],
            [
              zero + (L - 1) * (d - 1) * d,
              `일의 자리가 $0$이 아닐 때 십의 자리에도 $0$이 올 수 없다고 보아 $${zero}+${timesT([L - 1, d - 1, d])}=${zero + (L - 1) * (d - 1) * d}$로 구했다.`,
            ],
            [other, `일의 자리가 $0$인 경우를 빠뜨려 $${other}$로 구했다.`],
            [
              (d + 1 - L) * (d - 1) * (d + 1),
              `일의 자리를 $${m}$의 배수가 아닌 숫자로 골라 $${prodT([d + 1 - L, d - 1, d + 1])}$로 구했다.`,
            ],
            [
              old - L * (d + 1),
              `백의 자리와 일의 자리가 같은 수를 일의 자리의 숫자마다 $${d + 1}$개씩 빼어, 일의 자리가 $0$일 때는 그런 수가 없다는 것을 놓치고 $${old}-${L}\\times ${d + 1}=${old - L * (d + 1)}$로 구했다.`,
            ],
            [
              (d + 1) * (d + 1) * L,
              `백의 자리에 $0$이 오는 수와 백의 자리와 일의 자리가 같은 수까지 모두 세어 $${prodT([d + 1, d + 1, L])}$로 구했다.`,
            ],
            [
              (d + 1) * (d + (d - 1) * d),
              `$${m}$의 배수라는 조건을 쓰지 않고 일의 자리를 $0$인 것과 아닌 것으로만 나누어 $${d + 1}\\times (${d}+${d - 1}\\times ${d})=${(d + 1) * (d + (d - 1) * d)}$로 구했다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([d, m]) {
      fresh();
      const [D, M] = [int(d), int(m)];
      need(D >= 2 && D <= 9, "숫자의 범위가 알맞지 않습니다.");
      need(
        M === 2 || M === 5,
        "일의 자리만으로 배수를 가를 수 있는 수가 아닙니다.",
      );
      const nums = range(100, 999).filter((x) =>
        String(x)
          .split("")
          .every((c) => Number(c) <= D),
      );
      const ok = (x: number) => x % M === 0 && String(x)[0] !== String(x)[2];
      return res(count(nums, ok), [
        count(nums, (x) => ok(x) && x % 10 === 0),
        count(nums, (x) => ok(x) && x % 10 !== 0),
      ]);
    },
  }),
  spec({
    key: "two-reps-from-different-grades",
    format: "객관식",
    difficulty: "응용",
    title: "서로 다른 학년의 두 대표를 뽑는 경우",
    ability: "understanding",
    plan: "두 대표가 속한 두 학년으로 경우를 나누고, 경우마다 곱의 법칙으로 센 뒤 합의 법칙으로 더한다.",
    why: "학년의 짝으로 경우를 빠짐없이 나누고 경우마다 곱해야 한다.",
    concepts: [1, 2, 3],
    pre: [OR_RULE, AND_RULE, ADD_OR_TIMES],
    prompt: `어느 동아리에 $1$학년 학생 $@$명, $2$학년 학생 $@$명, $3$학년 학생 $@$명이 있다. 이 가운데 학년이 서로 다른 학생 $2$명을 대표로 뽑는 경우의 수는? (단, 두 대표의 역할은 같고, 뽑는 순서는 생각하지 않는다.)`,
    args: [
      [3, 3, 4, 1],
      [4, 3, 2, 2],
      [2, 5, 3, 3],
      [5, 2, 4, 4],
      [2, 4, 6, 5],
    ] as [a: number, b: number, c: number, at: At][],
    make(a: number, b: number, c: number, at: At) {
      const [ab, bc, ca] = [a * b, b * c, c * a];
      const v = ab + bc + ca;
      const n = a + b + c;
      // 아무 두 명이나 뽑은 것(학년을 따지지 않음)
      const any = (n * (n - 1)) / 2;
      return {
        branch:
          Math.max(a, b, c) === c
            ? "3학년이 가장 많음"
            : "3학년이 가장 많지 않음",
        slots: [a, b, c],
        answer: `$${v}$`,
        steps: [
          `두 대표의 학년은 $1$학년과 $2$학년, $2$학년과 $3$학년, $3$학년과 $1$학년의 세 경우뿐이고, 이 세 경우는 겹치지 않는다.`,
          `각 경우에 학년마다 한 명씩 뽑으므로 곱의 법칙에 의하여 $${a}\\times ${b}=${ab}$, $${b}\\times ${c}=${bc}$, $${c}\\times ${a}=${ca}$가지이다.`,
          `합의 법칙에 의하여 $${ab}+${bc}+${ca}=${v}$이다.`,
        ],
        wrong: placed(
          v,
          [
            [
              a + b + c,
              `학년마다의 학생 수를 더하기만 해 $${a}+${b}+${c}=${n}$으로 구했다.`,
            ],
            [
              ab + bc,
              `$3$학년과 $1$학년에서 뽑는 경우를 빠뜨려 $${ab}+${bc}=${ab + bc}$로 구했다.`,
            ],
            [
              ab + ca,
              `$2$학년과 $3$학년에서 뽑는 경우를 빠뜨려 $${ab}+${ca}=${ab + ca}$로 구했다.`,
            ],
            [
              Math.max(ab, bc, ca),
              `가장 많은 경우 하나만 세어 $${Math.max(ab, bc, ca)}$로 구했다.`,
            ],
            [
              a * b * c,
              `세 학년에서 한 명씩 뽑는 것으로 보아 $${a}\\times ${b}\\times ${c}=${a * b * c}$로 구했다.`,
            ],
            [
              2 * v,
              `뽑는 순서까지 구별하여 $2\\times ${v}=${2 * v}$로 구했다.`,
            ],
            [
              any,
              `학년이 같은 두 명을 뽑는 경우까지 모두 세어 $${any}$로 구했다.`,
            ],
            [
              n * (n - 1),
              `학년을 따지지 않고 순서까지 구별하여 $${n}\\times ${n - 1}=${n * (n - 1)}$로 구했다.`,
            ],
          ],
          at,
        ),
      };
    },
    check([a, b, c]) {
      fresh();
      const people = [
        ...range(1, int(a)).map(() => 1),
        ...range(1, int(b)).map(() => 2),
        ...range(1, int(c)).map(() => 3),
      ];
      const idx = range(0, people.length - 1);
      const two = tuples([idx, idx]).filter(([i, j]) => i < j);
      return res(
        count(two, ([i, j]) => people[i] !== people[j]),
        [],
      );
    },
  }),
  spec({
    key: "distinct-payment-amounts",
    format: "단답형",
    difficulty: "응용",
    title: "동전으로 지불할 수 있는 서로 다른 금액",
    ability: "reasoning",
    plan: "큰 동전 하나가 작은 동전 몇 개와 금액이 같으면 큰 동전을 작은 동전으로 바꾸어 금액을 한 종류로 줄여 센다.",
    why: "지불하는 방법과 금액을 구별하고, 겹치는 금액을 하나로 세는 판단이 필요하다.",
    concepts: [2, 4],
    pre: [AND_RULE, OVERLAP],
    prompt: `$1000$원짜리 지폐 $@$장, $500$원짜리 동전 $@$개, $100$원짜리 동전 $@$개의 일부 또는 전부를 써서 지불할 수 있는 금액의 수를 구하시오. (단, $0$원은 제외한다.)`,
    args: [
      [2, 3, 4],
      [1, 2, 7],
      [3, 1, 6],
      [2, 2, 2],
      [1, 4, 8],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      need(b >= 1, "500원짜리가 있어야 500원 간격의 금액을 빠짐없이 만든다.");
      // 500원과 1000원을 모두 100원짜리로 본다.
      const amounts = new Set<number>();
      for (const i of range(0, a))
        for (const j of range(0, b))
          for (const k of range(0, c))
            amounts.add(1000 * i + 500 * j + 100 * k);
      amounts.delete(0);
      const v = amounts.size;
      const max = 1000 * a + 500 * b + 100 * c;
      const big = c >= 5;
      const steps = big
        ? [
            `$500$원짜리 동전 $2$개는 $1000$원짜리 지폐 $1$장과 금액이 같으므로, 지폐와 $500$원짜리로 만드는 금액은 $0$원부터 $${500 * (b + 2 * a)}$원까지 $500$원 간격의 $${b + 2 * a + 1}$가지이다. $500$원짜리가 $1$개 이상 있어 이 가운데 빠지는 금액은 없다.`,
            `$100$원짜리 동전 $5$개는 $500$원짜리 동전 $1$개와 금액이 같아, 같은 금액을 여러 방법으로 지불할 수 있으므로 방법의 수를 곱하면 안 된다. $100$원짜리 $${c}$개로 $0$원부터 $${100 * c}$원까지 $100$원 간격으로 만들 수 있고, $${100 * c}\\geq 400$이므로 $500$원 간격의 금액 사이를 빈틈없이 채운다.`,
            `따라서 지불할 수 있는 금액은 $100$원부터 $${max}$원까지 $100$원 간격의 $${max / 100}$가지이다.`,
          ]
        : [
            `$500$원짜리 동전 $2$개는 $1000$원짜리 지폐 $1$장과 금액이 같다. $500$원짜리가 $1$개 이상 있으므로 지폐와 $500$원짜리로는 $0$원부터 $${500 * (b + 2 * a)}$원까지 $500$원 간격의 금액을 빠짐없이 만들 수 있다. 그러므로 지폐를 모두 $500$원짜리 동전으로 바꾸어 생각하면 $500$원짜리 동전 $${b + 2 * a}$개와 $100$원짜리 동전 $${c}$개로 지불하는 것과 같다.`,
            `$100$원짜리가 $${c}$개이므로 $100$원짜리끼리 $500$원을 만들 수 없어 쓰는 개수가 다르면 금액도 다르다.`,
            `$500$원짜리는 $0$개부터 $${b + 2 * a}$개까지 $${b + 2 * a + 1}$가지, $100$원짜리는 $${c + 1}$가지이므로 $${prodT([b + 2 * a + 1, c + 1])}$에서 $0$원을 빼어 $${(b + 2 * a + 1) * (c + 1)}-1=${v}$이다.`,
          ];
      return {
        branch: big
          ? "100원짜리로 500원을 만들 수 있음"
          : "100원짜리로 500원을 만들 수 없음",
        slots: [a, b, c],
        answer: `$${v}$`,
        steps,
      };
    },
    check([a, b, c]) {
      fresh();
      const ways = tuples([
        range(0, int(a)),
        range(0, int(b)),
        range(0, int(c)),
      ]);
      const amounts = new Set(
        ways.map(([i, j, k]) => 1000 * i + 500 * j + 100 * k),
      );
      amounts.delete(0);
      return res(amounts.size, []);
    },
  }),
  spec({
    key: "three-digit-digit-product",
    format: "단답형",
    difficulty: "응용",
    title: "각 자리의 숫자의 곱이 정해진 세 자리 자연수",
    ability: "reasoning",
    plan: "곱이 주어진 수가 되는 세 숫자의 묶음을 빠짐없이 찾고, 묶음마다 자리를 바꾸어 만드는 수를 센다.",
    why: "숫자의 묶음을 찾는 것과 묶음마다 자리를 바꾸는 것을 함께 세어야 한다.",
    concepts: [1, 3],
    pre: [HOW, DIVISORS],
    prompt: `각 자리의 숫자의 곱이 $@$인 세 자리 자연수의 개수를 구하시오.`,
    args: [[8], [12], [24], [30], [72]] as [P: number][],
    make(P: number) {
      const sets: number[][] = [];
      for (const a of range(1, 9))
        for (const b of range(a, 9))
          for (const c of range(b, 9))
            if (a * b * c === P) sets.push([a, b, c]);
      const ways = sets.map(([a, b, c]) =>
        a === c ? 1 : a === b || b === c ? 3 : 6,
      );
      const v = ways.reduce((s, w) => s + w, 0);
      // 숫자를 읽은 소리의 받침으로 «과/와»를 고른다.
      const wa = (x: number) => ([2, 4, 5, 9].includes(x % 10) ? "와" : "과");
      const setT = (s: readonly number[]) => `$${s.join(", ")}$`;
      const list = sets
        .map((s, i) => setT(s) + (i < sets.length - 1 ? `${wa(s[2])} ` : ""))
        .join("");
      // 가장 작은 숫자 a 로 나눈다. a×a×a ≤ P 이어야 한다.
      const top = range(1, 9).filter((a) => a * a * a <= P);
      const bySmall = top
        .map((a) => {
          if (P % a)
            return `가장 작은 숫자가 $${a}$이면 $${a}$가 $${P}$의 약수가 아니어서 없다`;
          const pairs = sets.filter((s) => s[0] === a);
          const head = `가장 작은 숫자가 $${a}$이면 나머지 두 숫자의 곱이 $${P / a}$이고 두 숫자가 모두 $${a}$ 이상 $9$ 이하`;
          return pairs.length
            ? `${head}인 것은 ${pairs.map((s) => `$${s[1]}$, $${s[2]}$`).join("와 ")}이다`
            : `${head}인 것은 없다`;
        })
        .join(". ");
      return {
        branch: ways.includes(3)
          ? "같은 숫자가 있는 묶음이 있음"
          : "같은 숫자가 있는 묶음이 없음",
        slots: [P],
        answer: `$${v}$`,
        steps: [
          `곱이 $${P}$이면 $0$은 쓸 수 없으므로 각 자리의 숫자는 $1$부터 $9$까지이다. 세 숫자 가운데 가장 작은 숫자로 경우를 나눈다. 가장 작은 숫자를 세 번 곱한 값은 $${P}$ 이하이어야 하므로 가장 작은 숫자는 $${top[top.length - 1]}$ 이하이다.`,
          `${bySmall}. 따라서 곱이 $${P}$인 세 숫자의 묶음은 ${list}의 $${sets.length}$가지뿐이다.`,
          `한 묶음으로 만드는 수는 세 숫자가 모두 다르면 백의 자리에 $3$가지, 십의 자리에 남은 $2$가지, 일의 자리에 남은 숫자를 놓아 $6$개, 같은 숫자가 둘이면 다른 숫자 하나가 놓일 자리를 정하는 $3$개, 세 숫자가 모두 같으면 $1$개이다.`,
          `묶음마다 ${ways.map((w) => `$${w}$`).join(", ")}개의 수를 만들고, 묶음이 다르면 만든 수도 다르므로 합의 법칙에 의하여 $${sumT(ways)}$이다.`,
        ],
      };
    },
    check([p]) {
      fresh();
      const P = int(p);
      const nums = range(100, 999).filter(
        (x) =>
          String(x)
            .split("")
            .reduce((s, c) => s * Number(c), 1) === P,
      );
      return res(nums.length, []);
    },
  }),
  spec({
    key: "flags-on-towns-chained-triangles",
    format: "서술형",
    difficulty: "응용",
    title: "길로 이어진 마을에 서로 다른 색의 깃발 세우기",
    ability: "problem_solving",
    plan: "길로 많이 이어진 마을부터 색을 정하고, 다음 마을마다 이미 색을 정한 이웃 마을을 피해 고르는 수를 곱한다.",
    why: "색을 정하는 차례를 정하고, 차례마다 이미 정한 이웃의 색이 서로 다른지 확인해야 한다.",
    concepts: [2, 5],
    pre: [AND_RULE, HOW],
    figure: {
      only: "마을 사이에 바로 이어진 길",
      both: "마을의 수",
    },
    prompt: `그림과 같이 마을 $@$개 사이에 길 $@$개가 있다. 서로 다른 $@$가지 색 가운데에서 골라 마을마다 깃발을 하나씩 세우려고 한다. 길로 바로 이어진 두 마을에는 서로 다른 색의 깃발을 세우고, 길로 바로 이어지지 않은 두 마을에는 같은 색의 깃발을 세워도 된다. 깃발을 세우는 경우의 수를 구하고, 그 과정을 서술하시오. (단, 한 가지 색을 여러 마을에 써도 되고, 쓰지 않는 색이 있어도 된다.)`,
    args: [
      [
        5,
        [
          ["A", 0, 0],
          ["B", 4, 0],
          ["C", 2, 3],
          ["D", 6, 3],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["B", "D"],
          ["C", "D"],
        ],
        ["A", "B", "C", "D"],
      ],
      [
        4,
        [
          ["A", 0, 2],
          ["B", 3, 4],
          ["C", 3, 0],
          ["D", 6, 2],
          ["E", 9, 4],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["B", "D"],
          ["C", "D"],
          ["D", "E"],
        ],
        ["B", "C", "A", "D", "E"],
      ],
      [
        4,
        [
          ["A", 0, 0],
          ["B", 4, 0],
          ["C", 2, 3],
          ["D", 6, 3],
          ["E", 4, 6],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["B", "D"],
          ["C", "D"],
          ["C", "E"],
          ["D", "E"],
        ],
        ["A", "B", "C", "D", "E"],
      ],
      [
        5,
        [
          ["A", 0, 0],
          ["B", 6, 0],
          ["C", 3, 5],
          ["D", 3, 2],
          ["E", 7, 5],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["A", "D"],
          ["B", "D"],
          ["C", "D"],
          ["C", "E"],
        ],
        ["A", "B", "C", "D", "E"],
      ],
      [
        5,
        [
          ["A", 0, 0],
          ["B", 4, 0],
          ["C", 2, 3],
          ["D", 6, 4],
          ["E", 2, 6],
        ],
        [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["C", "D"],
          ["C", "E"],
          ["D", "E"],
        ],
        ["A", "B", "C", "D", "E"],
      ],
    ] as [
      k: number,
      towns: Town[],
      roads: [string, string][],
      order: string[],
    ][],
    make(k: number, towns: Town[], roads: [string, string][], order: string[]) {
      const near = (u: string) =>
        roads.flatMap(([a, b]) => (a === u ? [b] : b === u ? [a] : []));
      // 차례대로 색을 정할 때 이미 정한 이웃의 수. 이미 정한 이웃끼리는 모두 길로 이어져 있어야 한다.
      const before = order.map((u, i) => {
        const seen = near(u).filter((w) => order.indexOf(w) < i);
        for (const x of seen)
          for (const y of seen)
            if (x < y)
              need(
                roads.some(
                  ([a, b]) => (a === x && b === y) || (a === y && b === x),
                ),
                "이웃끼리 이어져 있지 않습니다.",
              );
        return seen;
      });
      const choices = before.map((s) => k - s.length);
      need(
        choices.every((c) => c > 0),
        "색이 모자랍니다.",
      );
      const v = choices.reduce((s, c) => s * c, 1);
      const line = order
        .map((u, i) =>
          before[i].length
            ? `${u}는 이미 색을 정한 ${before[i].join(", ")}와 길로 이어져 있으므로 $${k}-${before[i].length}=${choices[i]}$가지`
            : `${u}는 $${k}$가지`,
        )
        .join(", ");
      const head = choices.slice(0, 3);
      const restT = order
        .slice(3)
        .map((u, i) => `${u}는 $${choices[i + 3]}$가지`)
        .join(", ");
      // 흔한 오류(곱하는 단계): 처음 마을은 어느 색이든 되므로 세지 않아도 된다고 본 것
      const noFirst = v / k;
      const fig = townFigure(towns, roads);
      return {
        branch: towns.length > 4 ? "마을이 다섯" : "마을이 넷 이하",
        slots: [towns.length, roads.length, k],
        answer: `$${v}$`,
        steps: [
          `${order.join(", ")}의 차례로 색을 정한다. 이 차례에서는 새로 색을 정하는 마을과 길로 이어진, 이미 색을 정한 마을끼리도 모두 길로 이어져 있다.`,
          row(
            `${line}이다. 이미 색을 정한 이웃 마을끼리는 길로 이어져 있어 서로 다른 색이므로, 피하는 색의 수는 이웃 마을의 수와 같다.`,
            `마을마다 고를 수 있는 색의 수를 세웠으나 이미 정한 이웃 마을의 수를 하나 이상 잘못 셌다.`,
            [
              `${order.slice(0, 3).join(", ")}는 서로 길로 이어져 있으므로 이 셋의 색은 차례로 ${head.map((c) => `$${c}$`).join(", ")}가지이고, 나머지 마을은 이미 색을 정한 이웃 마을을 피해 ${restT}로 센다.`,
              choices.join(","),
            ],
            [
              `새 마을마다 이웃 마을 하나의 색만 피한다고 보아 처음 마을 다음부터 모두 $${k - 1}$가지로 보았다.`,
              order.map((_, i) => (i === 0 ? k : k - 1)).join(","),
            ],
            choices.join(","),
          ),
          row(
            `곱의 법칙에 의하여 깃발을 세우는 경우의 수는 $${prodT(choices)}$이다.`,
            `마을마다 고르는 색의 수는 바르게 구했으나 곱의 법칙으로 묶어 계산하지 못했다.`,
            [
              `색을 정하는 차례를 바꾸어도 앞에서 정한 이웃 마을끼리 서로 이어져 있으면 고르는 수가 같아 $${v}$이다.`,
              v,
            ],
            [
              `처음 마을은 어느 색이든 되므로 세지 않아도 된다고 보아 처음 마을의 $${k}$가지를 곱하지 않고 $${prodT(choices.slice(1))}$로 구했다.`,
              noFirst,
            ],
            v,
          ),
          `색을 정하는 차례마다 피해야 하는 색이 이웃 마을의 수만큼으로 정해지므로 빠지거나 겹치는 경우가 없다.`,
          `따라서 깃발을 세우는 경우의 수는 $${v}$이다.`,
        ],
        figure: fig,
      };
    },
    check([n, m, k], _form, _choices, _graph, figure) {
      fresh();
      const { names, edges, drawn } = readTowns(figure);
      need(names.length === int(n), "마을의 수가 그림과 다릅니다.");
      need(edges.length === int(m), "길의 수가 그림과 다릅니다.");
      const K = int(k);
      const colors = range(1, K);
      const all = tuples(names.map(() => colors));
      const at = (u: string) => names.indexOf(u);
      const v = count(all, (c) =>
        edges.every(([a, b]) => c[at(a)] !== c[at(b)]),
      );
      return { answer: v, facts: [[K], [v]], drawn };
    },
  }),
  spec({
    key: "natural-triples-in-order-with-sum",
    format: "서술형",
    difficulty: "응용",
    title: "크기의 순서가 정해진 세 자연수의 합",
    ability: "reasoning",
    plan: "가장 작은 수 x의 범위를 먼저 정하고, x마다 y의 범위를 정해 빠짐없이 센다.",
    why: "가장 작은 수의 범위를 정하는 판단과 x마다 y를 세는 판단이 함께 필요하다.",
    concepts: [1, 3],
    pre: [HOW, LINEAR],
    prompt: `$x\\leq y\\leq z$인 자연수 $x$, $y$, $z$에 대하여 $x+y+z=@$를 만족시키는 순서쌍 $(x, y, z)$의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [[9], [10], [11], [13], [14]] as [s: number][],
    make(s: number) {
      const top = Math.floor(s / 3);
      const xs = range(1, top);
      const ys = xs.map((x) => Math.floor((s - x) / 2) - x + 1);
      const v = ys.reduce((a, b) => a + b, 0);
      const ordered = ((s - 1) * (s - 2)) / 2;
      // 흔한 오류: y를 x부터가 아니라 1부터 센 것
      const fromOne = xs.map((x) => Math.floor((s - x) / 2));
      return {
        branch: s % 3 === 0 ? "세 수가 같을 수 있음" : "세 수가 같을 수 없음",
        slots: [s],
        answer: `$${v}$`,
        steps: [
          `가장 작은 수 $x$의 값으로 경우를 나눈다. $x$의 값이 다르면 순서쌍이 다르므로 경우끼리 겹치지 않는다.`,
          row(
            `$x$가 가장 작으므로 $3x\\leq x+y+z=${s}$이고, $x$는 $1$부터 $${top}$까지이다.`,
            `$x$가 가장 작다는 것을 썼으나 $x$의 범위를 바르게 정하지 못했다.`,
            [
              `$x$가 $${top + 1}$ 이상이면 $y$, $z$도 $${top + 1}$ 이상이어서 합이 $${3 * (top + 1)}$ 이상이 되므로 $x\\leq ${top}$이다.`,
              top,
            ],
            [
              `$y$, $z$가 $1$ 이상이라는 것만 써서 $x\\leq ${s - 2}$로 잡았다.`,
              s - 2,
            ],
            top,
          ),
          row(
            `$x$를 정하면 $y+z=${s}-x$이고 $x\\leq y\\leq z$이므로 $x\\leq y\\leq \\dfrac{${s}-x}{2}$이다. ${xs.map((x, i) => `$x=${x}$이면 $${x}\\leq y\\leq ${Math.floor((s - x) / 2)}$이므로 $${ys[i]}$개`).join(", ")}이다.`,
            `$x$의 값마다 $y$의 범위를 세웠으나 개수를 하나 이상 잘못 셌다.`,
            [
              `$x$마다 $z$의 값을 큰 것부터 정하고 $y=${s}-x-z$가 $x\\leq y\\leq z$를 만족시키는지 확인해도 ${ys.map((y) => `$${y}$`).join(", ")}개이다.`,
              ys.join(","),
            ],
            [
              `$y\\geq x$를 쓰지 않고 $y$를 $1$부터 세어 ${fromOne.map((y) => `$${y}$`).join(", ")}개로 구했다.`,
              fromOne.join(","),
            ],
            ys.join(","),
          ),
          row(
            `$x$의 값이 다르면 겹치지 않으므로 합의 법칙에 의하여 $${sumT(ys)}$이다.`,
            `$x$의 값마다의 개수는 구했으나 모두 더하지 못했다.`,
            [`$x$의 값마다 늘어놓은 순서쌍을 모두 세어도 $${v}$개이다.`, v],
            [
              `$x\\leq y\\leq z$를 쓰지 않고 크기의 순서가 다른 것까지 모두 세어 $${ordered}$개로 구했다.`,
              ordered,
            ],
            v,
          ),
          `따라서 구하는 순서쌍의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([s]) {
      fresh();
      const S = int(s);
      const xs = range(1, S);
      const all = tuples([xs, xs]).filter(([x, y]) => S - x - y >= y && y >= x);
      const top = Math.max(...all.map(([x]) => x));
      const per = range(1, top).map((x) => count(all, ([u]) => u === x));
      return {
        answer: all.length,
        facts: [[top], per, [all.length]],
      };
    },
  }),
];
