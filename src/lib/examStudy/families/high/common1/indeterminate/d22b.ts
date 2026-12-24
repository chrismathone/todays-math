/**
 * HC10222 부정방정식 — 응용.
 *
 * 기본의 판단(곱의 꼴 · 음의 약수 · 자연수 조건 · 제곱의 합)에 한 가지를 더한다: 근과 계수의 관계로 문자를 없애기,
 * xy항이 있는 식을 차례로 묶기, 양변에 2를 곱해 인수분해하고 홀짝으로 짝을 가리기, 자릿수의 범위, 분모 없애기,
 * 타일 세기. 경우를 나누는 수는 여덟을 넘지 않는다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { sgn, slips } from "../systems/kit";
import { COMMON, COMPLETE_SQ, DIVISORS } from "./d22a";
import {
  divisorsOf,
  lattice,
  numeric,
  onlyRealPoint,
  pairList,
  pairsOf,
  polyT,
  shift,
  timesT,
  xyz,
} from "./kit";

/** 이차방정식의 근과 계수의 관계 */
export const VIETA = "h1-02-09-c1";

const sumOf = (list: readonly number[]) => list.reduce((s, v) => s + v, 0);
/** 계수 1을 지운 글 `2`, `` */
const k1 = (m: number) => (m === 1 ? "" : `${m}`);
/** 두 자리의 자연수 10a+b 가운데 (a−m)(b−m)=N 인 것 */
const digitNumbers = (N: number, m: number) => {
  const out: number[] = [];
  for (let a = 1; a <= 9; a++)
    for (let b = 0; b <= 9; b++)
      if ((a - m) * (b - m) === N) out.push(10 * a + b);
  return out;
};
/** 타일 m×n(m ≤ n)에서 안쪽 − 가장자리 = c 인 것. 가장자리 공식(2m+2n−4)은 m ≥ 3일 때만 쓴다(검산은 공식을 쓰지 않는다). */
const tilesFor = (N: number) =>
  pairsOf(N)
    .map(([u, v]) => [u + 4, v + 4])
    .filter(([m, n]) => m >= 3 && n >= 3 && m <= n)
    .sort((p, q) => p[0] - q[0]);

export const applied22: readonly HighSpec[] = [
  spec({
    key: "count-of-parameters-for-integer-roots",
    format: "단답형",
    difficulty: "응용",
    title: "두 근이 모두 정수가 되게 하는 상수 k의 개수",
    ability: "reasoning",
    plan: "근과 계수의 관계에서 k를 없애 (α−m)(β−m)=N으로 고치고, 음수의 짝까지 곱이 N인 두 정수의 짝을 모두 본 뒤 α와 β를 바꾼 짝은 같은 k를 준다는 것으로 센다.",
    why: "정수인 근이라 음의 약수의 짝도 들고, 두 근의 차례를 바꾸어도 k가 같다는 판단이 든다.",
    concepts: [2],
    pre: [VIETA, DIVISORS],
    prompt: `$x$에 대한 이차방정식 $x^2-kx+@=0$의 두 근이 모두 정수가 되도록 하는 실수 $k$의 개수를 구하시오.`,
    args: [
      [2, 2],
      [3, 7],
      [1, 3],
      [2, -12],
      [2, 8],
    ] as [m: number, c: number][],
    make(m: number, c: number) {
      const N = c + m * m;
      need(c !== 0 && N !== 0, "상수항이나 곱이 0입니다.");
      const all = pairsOf(N).filter(([u, v]) => u <= v);
      need(all.length >= 3 && all.length <= 8, "짝이 셋에서 여덟이 아닙니다.");
      const ks = all.map(([u, v]) => u + v + 2 * m);
      need(new Set(ks).size === ks.length, "k가 겹칩니다.");
      const [A, B] = [shift("\\alpha", -m), shift("\\beta", -m)];
      const double = all.some(([u, v]) => u === v);
      return {
        branch:
          N < 0
            ? "곱이 음수"
            : double
              ? "두 근이 같은 짝이 있음"
              : "곱이 양수, 두 근이 같은 짝은 없음",
        slots: [
          polyT([
            [m, "k"],
            [c, ""],
          ]),
        ],
        answer: `$${all.length}$`,
        steps: [
          `두 근을 $\\alpha$, $\\beta$ $(\\alpha\\leq\\beta)$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=k$, $\\alpha\\beta=${polyT(
            [
              [m, "k"],
              [c, ""],
            ],
          )}$이다.`,
          `$k=\\alpha+\\beta$를 넣으면 $\\alpha\\beta=${k1(m)}(\\alpha+\\beta)${sgn(c)}$, 곧 $\\alpha\\beta-${k1(m)}\\alpha-${k1(m)}\\beta=${c}$이고, 양변에 $${m * m}$을 더하면 $(${A})(${B})=${N}$이다.`,
          `$\\alpha$, $\\beta$가 정수이므로 $${A}$, $${B}$도 정수이고 $${A}\\leq ${B}$이다. ${
            N > 0
              ? `곱 $${N}$이 양수이므로 두 수는 모두 양수이거나 모두 음수이고`
              : `곱 $${N}$이 음수이므로 앞의 수는 음수, 뒤의 수는 양수이고`
          }, 이러한 짝 $(${A}, ${B})$는 ${pairList(all)}이다.`,
          `각 짝에서 $k=\\alpha+\\beta=(${A})+(${B})+${2 * m}$의 값은 차례로 $${ks.join(", ")}$이고, 이 값은 모두 다르다. 또 이 $k$마다 두 근 $\\alpha$, $\\beta$는 정수이다.`,
          `$\\alpha$와 $\\beta$를 바꾼 짝은 같은 $k$를 주므로 $\\alpha\\leq\\beta$인 짝만 세면 된다. 따라서 구하는 $k$의 개수는 $${all.length}$이다.`,
        ],
      };
    },
    check([s]) {
      // k를 y로 읽어 상수항을 m·k+c로 다시 읽고, 정수 k를 넓게 넣어 판별식이 제곱수이고 두 근이 정수인지 센다.
      const f = numeric(`${s.replace(/k/g, "y")}=0`);
      const c = f(0, 0);
      const m = f(0, 1) - c;
      let count = 0;
      for (let k = -3000; k <= 3000; k++) {
        const D = k * k - 4 * (m * k + c);
        if (D < 0) continue;
        const r = Math.round(Math.sqrt(D));
        if (r * r === D && (k + r) % 2 === 0) count++;
      }
      return res(count, [c + m * m]);
    },
  }),
  spec({
    key: "product-from-squares-with-a-cross-term",
    format: "객관식",
    difficulty: "응용",
    title: "xy항이 있는 식을 완전제곱식의 합으로 묶어 구하는 xy의 값",
    ability: "calculation",
    plan: "x에 대하여 정리해 x를 품은 완전제곱식으로 먼저 묶고, 남는 y의 식을 다시 완전제곱식으로 묶어 두 제곱의 합이 0인 꼴로 고친다.",
    why: "xy항 때문에 문자마다 따로 묶을 수 없어, x에 대한 완전제곱식 안에 y를 넣어 묶는 판단이 든다.",
    concepts: [4],
    pre: [COMPLETE_SQ],
    prompt: `두 실수 $x$, $y$가 $@=0$을 만족시킬 때, $xy$의 값은?`,
    args: [
      [1, 2, 3, 3, 1],
      [2, -1, 2, 1, 1],
      [-1, 3, -2, 0, 2],
      [3, -2, 1, 1, 1],
      [-2, -1, 3, 2, 3],
    ] as [a: number, u: number, v: number, under: number, k: number][],
    make(a: number, u: number, v: number, under: number, k: number) {
      need(a !== 0 && u !== 0 && v !== 0, "0인 값이 있습니다.");
      const X = a * v + u;
      const P = X * v;
      const L = polyT([
        [a, "y"],
        [u, ""],
      ]);
      const px = polyT([
        [1, "x"],
        [-a, "y"],
        [-u, ""],
      ]);
      const py = shift("y", -v);
      const rest = polyT([
        [a * a + k, "y^2"],
        [2 * a * u - 2 * k * v, "y"],
        [u * u + k * v * v, ""],
      ]);
      const kpy = k === 1 ? `(${py})^2` : `${k}(${py})^2`;
      return {
        branch: a > 0 ? "xy의 계수가 음수" : "xy의 계수가 양수",
        slots: [
          xyz([
            1,
            a * a + k,
            0,
            -2 * a,
            0,
            0,
            -2 * u,
            2 * a * u - 2 * k * v,
            0,
            u * u + k * v * v,
          ]),
        ],
        answer: `$${P}$`,
        steps: [
          `좌변을 $x$에 대하여 정리하면 $x^2-2(${L})x+${rest}$이다.`,
          `$x^2-2(${L})x=(${px})^2-(${L})^2$이고 $(${L})^2=${polyT([
            [a * a, "y^2"],
            [2 * a * u, "y"],
            [u * u, ""],
          ])}$이므로, 남는 식은 $${rest}-(${polyT([
            [a * a, "y^2"],
            [2 * a * u, "y"],
            [u * u, ""],
          ])})=${polyT([
            [k, "y^2"],
            [-2 * k * v, "y"],
            [k * v * v, ""],
          ])}=${kpy}$이다.`,
          `따라서 주어진 식은 $(${px})^2+${kpy}=0$이다.`,
          `$x$, $y$가 실수이므로 $(${px})^2\\geq 0$, $${kpy}\\geq 0$이고, 두 수의 합이 $0$이므로 $${px}=0$, $${py}=0$이다.`,
          `$y=${v}$이고, 이것을 $${px}=0$에 넣으면 $x=${X}$이다. 따라서 $xy=${P}$이다.`,
        ],
        wrong: slips(
          P,
          [
            [
              (a * v - u) * v,
              `$${px}=0$에서 $x=${polyT([
                [a, "y"],
                [-u, ""],
              ])}$로 옮겨 상수항의 부호를 반대로 썼다.`,
            ],
            [
              (-a * v + u) * v,
              `$${px}=0$에서 $x=${polyT([
                [-a, "y"],
                [u, ""],
              ])}$로 옮겨 $y$항의 부호를 반대로 썼다.`,
            ],
            [
              u * v,
              `$x$를 품은 완전제곱식에서 $y$항을 빠뜨려 $x=${u}$, $y=${v}$로 보았다.`,
            ],
            [
              2 * v * (2 * a * v + u),
              `남는 식의 $y$의 계수를 반으로 나누지 않고 $(${shift("y", -2 * v)})^2$으로 보아 $y=${2 * v}$로 구했다.`,
            ],
            [
              (2 * a * v + u) * v,
              `$xy$항의 계수를 반으로 나누지 않고 $x=${polyT([
                [2 * a, "y"],
                [u, ""],
              ])}$로 보았다.`,
            ],
          ],
          under,
        ),
      };
    },
    check([s]) {
      const [x, y] = onlyRealPoint(numeric(`${s}=0`), 2);
      const [X, Y] = [Math.round(x), Math.round(y)];
      need(Math.abs(x - X) + Math.abs(y - Y) < 1e-9, "해가 정수가 아닙니다.");
      return res(X * Y, [eq("x", X), eq("y", Y)]);
    },
  }),
  spec({
    key: "integer-pairs-after-multiplying-to-factor",
    format: "단답형",
    difficulty: "응용",
    title: "양변에 3을 곱해 인수분해하고 3의 배수로 가리는 정수인 해의 개수",
    ability: "reasoning",
    plan: "xy의 계수가 3이고 x, y의 계수가 3의 배수가 아니라 그대로는 묶이지 않으므로 양변에 3을 곱해 (3x+b)(3y+a)=N으로 고치고, 음수의 짝까지 모든 짝을 본 뒤 (3x+b)−b와 (3y+a)−a가 3의 배수인 짝만 남겨 센다.",
    why: "수를 곱해야만 곱의 꼴이 되는 판단과, 곱의 꼴로 고친 뒤 약수의 짝 가운데 x, y가 정수가 되지 않는 짝을 버리는 판단이 든다.",
    concepts: [1],
    pre: [COMMON, DIVISORS],
    prompt: `$@$를 만족시키는 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.`,
    args: [
      [1, 2, 4],
      [4, -1, -2],
      [2, 5, 5],
      [5, 4, -3],
      [5, -2, -1],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      need(
        a % 3 !== 0 && b % 3 !== 0,
        "x, y의 계수가 3의 배수이면 3을 곱하지 않아도 묶입니다.",
      );
      const N = 3 * c + a * b;
      need(N !== 0, "곱이 0입니다.");
      const all = pairsOf(N);
      need(all.length <= 8, "짝이 여덟을 넘습니다.");
      const ok = ([u, v]: readonly number[]) =>
        (u - b) % 3 === 0 && (v - a) % 3 === 0;
      const list = all.filter(ok);
      need(
        list.length >= 2 && list.length < all.length,
        "버리는 짝이 없습니다.",
      );
      const sols = list.map(([u, v]) => [(u - b) / 3, (v - a) / 3]);
      const [X3, Y3] = [
        polyT([
          [3, "x"],
          [b, ""],
        ]),
        polyT([
          [3, "y"],
          [a, ""],
        ]),
      ];
      const nine = polyT([
        [9, "xy"],
        [3 * a, "x"],
        [3 * b, "y"],
      ]);
      /** 버리는 짝 하나의 문장 */
      const dropped = ([u, v]: readonly number[]) =>
        `$(${u}, ${v})$에서는 $${u}${sgn(-b)}=${u - b}$${(u - b) % 3 !== 0 ? "" : `는 $3$의 배수이지만 $${v}${sgn(-a)}=${v - a}$`}가 $3$의 배수가 아니므로 버린다.`;
      return {
        branch: N > 0 ? "곱이 양수" : "곱이 음수",
        slots: [
          `${polyT([
            [3, "xy"],
            [a, "x"],
            [b, "y"],
          ])}=${c}`,
        ],
        answer: `$${list.length}$`,
        steps: [
          `$x$, $y$의 계수 $${a}$, $${b}$가 $3$의 배수가 아니라 이대로는 계수가 정수인 두 일차식의 곱으로 묶이지 않는다. 양변에 $3$을 곱하면 $${nine}=${3 * c}$이다.`,
          `$(${X3})(${Y3})=${nine}${sgn(a * b)}$이므로, ${a * b > 0 ? `양변에 $${a * b}$를 더하면` : `양변에서 $${-a * b}$을 빼면`} $(${X3})(${Y3})=${N}$이다.`,
          `$x$, $y$가 정수이면 $${X3}$, $${Y3}$도 정수이므로 $(${X3}, ${Y3})$는 곱이 $${N}$인 두 정수의 짝 ${pairList(all)} 가운데 하나이다.`,
          `$x=\\dfrac{(${X3})${sgn(-b)}}{3}$, $y=\\dfrac{(${Y3})${sgn(-a)}}{3}$이므로 $x$, $y$가 정수이려면 $(${X3})${sgn(-b)}$와 $(${Y3})${sgn(-a)}$가 모두 $3$의 배수여야 한다. ${all
            .filter((q) => !ok(q))
            .map(dropped)
            .join(" ")}`,
          `남는 짝 ${pairList(list)}에서는 두 수가 모두 이 조건을 만족시키고, 순서쌍 $(x, y)$는 차례로 ${pairList(sols)}이다. 따라서 구하는 개수는 $${list.length}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = numeric(s);
      const a = f(1, 0) - f(0, 0);
      const b = f(0, 1) - f(0, 0);
      const c = -f(0, 0);
      const p = f(1, 1) - f(1, 0) - f(0, 1) + f(0, 0);
      need(p === 3, "xy의 계수가 3이 아닙니다.");
      return res(lattice(f, 120).length, [3 * c + a * b]);
    },
  }),
  spec({
    key: "sum-of-two-digit-numbers-by-digit-product",
    format: "객관식",
    difficulty: "응용",
    title: "자릿수의 곱과 합 사이의 관계를 만족시키는 두 자리의 자연수의 합",
    ability: "problem_solving",
    plan: "십의 자리의 숫자를 a, 일의 자리의 숫자를 b로 놓아 (a−m)(b−m)=N으로 고치고, 자릿수의 범위(a는 1~9, b는 0~9)로 약수의 짝을 가린다.",
    why: "정수인 해 가운데 자릿수의 범위를 벗어나는 짝을 버리고, 두 수가 모두 음수인 짝에서도 수가 나올 수 있는지 가리는 판단이 든다.",
    concepts: [3],
    pre: [COMMON, DIVISORS],
    prompt: [
      `두 자리의 자연수 가운데 십의 자리의 숫자와 일의 자리의 숫자의 곱이 두 숫자의 합의 $@$배보다 $@$만큼 큰 것을 모두 더한 값은?`,
      `두 자리의 자연수 가운데 십의 자리의 숫자와 일의 자리의 숫자의 곱이 두 숫자의 합의 $@$배보다 $@$만큼 작은 것을 모두 더한 값은?`,
      `두 자리의 자연수 가운데 십의 자리의 숫자와 일의 자리의 숫자의 곱이 두 숫자의 합보다 $@$만큼 큰 것을 모두 더한 값은?`,
      `두 자리의 자연수 가운데 십의 자리의 숫자와 일의 자리의 숫자의 곱이 두 숫자의 합보다 $@$만큼 작은 것을 모두 더한 값은?`,
    ],
    args: [
      [2, -2, 3],
      [3, -6, 3],
      [1, 15, 2],
      [2, 8, 1],
      [3, 6, 1],
    ] as [m: number, c: number, under: number][],
    make(m: number, c: number, under: number) {
      const N = m * m + c;
      need(c !== 0 && N > 0, "곱이 양수가 아닙니다.");
      const nums = digitNumbers(N, m);
      need(nums.length >= 2, "수가 둘보다 적습니다.");
      const S = sumOf(nums);
      const ds = divisorsOf(N);
      const pos = ds.map((d): [number, number] => [d, N / d]);
      const top = 9 - m;
      const posOk = pos.filter(([p, q]) => p <= top && q <= top);
      // 두 수가 모두 음수: a−m ≥ 1−m, b−m ≥ −m 이라 곱은 (m−1)m 이하
      const bound = (m - 1) * m;
      const neg = pos.map(([p, q]): [number, number] => [-p, -q]);
      const negOk = neg.filter(([p, q]) => p >= 1 - m && q >= -m);
      need(
        pos.length + (m > 1 && N <= bound ? neg.length : 0) <= 8,
        "경우가 여덟을 넘습니다.",
      );
      const numOf = ([p, q]: readonly number[]) => 10 * (p + m) + (q + m);
      const negNums = negOk.map(numOf);
      const set = new Set(nums);
      const swapped = nums.filter(
        (v) =>
          Math.floor(v / 10) > v % 10 &&
          set.has((v % 10) * 10 + Math.floor(v / 10)),
      );
      const out = pos.find(([p, q]) => p + m <= 9 && q + m > 9);
      const noSq = sumOf(digitNumbers(c, m));
      const flip = c - m * m === 0 ? 0 : sumOf(digitNumbers(c - m * m, m));
      const form = (m === 1 ? 2 : 0) + (c < 0 ? 1 : 0);
      const negText =
        m === 1
          ? `$a-1\\geq 0$이므로 두 수가 모두 음수일 수는 없다.`
          : N > bound
            ? `두 수가 모두 음수이면 $(a-${m})(b-${m})\\leq ${timesT(1 - m, -m)}=${bound}$이므로 곱이 $${N}$이 될 수 없다.`
            : `두 수가 모두 음수인 짝 ${pairList(neg)} 가운데 이 범위에 드는 것은 ${pairList(negOk)}이고, 이때 수는 $${negNums.join(", ")}$이다.`;
      return {
        form,
        branch: negOk.length
          ? "두 수가 모두 음수인 짝에서도 수가 나옴"
          : "두 수가 모두 음수인 짝은 모두 버림",
        slots: m === 1 ? [Math.abs(c)] : [m, Math.abs(c)],
        answer: `$${S}$`,
        steps: [
          `십의 자리의 숫자를 $a$, 일의 자리의 숫자를 $b$라 하면 $ab=${k1(m)}(a+b)${sgn(c)}$, 곧 $ab-${k1(m)}a-${k1(m)}b=${c}$이다.`,
          `양변에 $${m * m}$을 더하면 $(a-${m})(b-${m})=${N}$이다.`,
          `$a$는 $1$부터 $9$까지, $b$는 $0$부터 $9$까지의 정수이므로 $${1 - m}\\leq a-${m}\\leq ${top}$, $${-m}\\leq b-${m}\\leq ${top}$이다. 곱 $${N}$이 양수이므로 두 수는 모두 양수이거나 모두 음수이다.`,
          negText,
          `두 수가 모두 양수이면 둘 다 $${top}$ 이하이므로, 곱이 $${N}$인 두 자연수의 짝 ${pairList(pos)} 가운데 남는 것은 ${pairList(posOk)}이고, 이때 수는 $${posOk.map(numOf).join(", ")}$이다.`,
          `따라서 조건을 만족시키는 수는 $${nums.join(", ")}$이고, 그 합은 $${nums.join("+")}=${S}$이다.`,
        ],
        wrong: slips(
          S,
          [
            [
              negNums.length ? S - sumOf(negNums) : NaN,
              `두 수가 모두 음수인 짝에서는 수가 나오지 않는다고 보아 $${negNums.join(", ")}$을 더하지 않았다.`,
            ],
            [
              out ? S + numOf(out) : NaN,
              out
                ? `일의 자리의 숫자가 $9$보다 큰 $a=${out[0] + m}$, $b=${out[1] + m}$도 넣어 $10\\times ${out[0] + m}+${out[1] + m}=${numOf(out)}$을 더했다.`
                : "",
            ],
            [
              sumOf(pos.map(numOf)),
              `두 수가 모두 양수인 짝만 보고 자릿수의 범위를 따지지 않아, 짝마다 $10a+b$를 모두 더했다.`,
            ],
            [
              noSq || NaN,
              `양변에 $${m * m}$을 더하지 않고 $(a-${m})(b-${m})=${c}$로 놓았다.`,
            ],
            [
              swapped.length ? S - sumOf(swapped) : NaN,
              `십의 자리와 일의 자리의 숫자를 바꾼 두 수는 같은 것으로 보아 하나만 더했다.`,
            ],
            [
              flip || NaN,
              `$(a-${m})(b-${m})=${c - m * m}$으로 놓아 $${m * m}$의 부호를 반대로 썼다.`,
            ],
          ],
          under,
        ),
      };
    },
    check(slots, form) {
      const m = form >= 2 ? 1 : int(slots[0]);
      const c = (form % 2 ? -1 : 1) * int(slots[slots.length - 1]);
      let S = 0;
      for (let v = 10; v <= 99; v++) {
        const [a, b] = [Math.floor(v / 10), v % 10];
        if (a * b === m * (a + b) + c) S += v;
      }
      return res(S, [m * m + c]);
    },
  }),
  spec({
    key: "all-natural-pairs-of-reciprocal-sum",
    format: "서술형",
    difficulty: "응용",
    title: "역수의 합 · 차가 주어진 자연수인 해를 모두 구하기",
    ability: "reasoning",
    plan: "양변에 nxy를 곱해 분모를 없애고 두 일차식의 곱이 정수인 꼴로 고친 뒤, x, y가 자연수라는 것으로 두 일차식의 부호와 범위를 정해 짝을 가린다.",
    why: "분모를 없앤 뒤 곱의 꼴로 고치는 것과, 자연수 조건으로 음수의 짝을 버리거나(합) 한쪽이 음수임을 보이는(차) 판단이 든다.",
    concepts: [1],
    pre: [COMMON, DIVISORS],
    prompt: [
      `$\\dfrac{1}{x}+\\dfrac{1}{y}=\\dfrac{1}{@}$을 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하고, 그 과정을 서술하시오.`,
      `$\\dfrac{1}{x}-\\dfrac{1}{y}=\\dfrac{1}{@}$을 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [0, 3],
      [0, 4],
      [1, 4],
      [1, 6],
      [1, 10],
    ] as [form: number, n: number][],
    make(form: number, n: number) {
      need(n >= 2, "n이 2보다 작습니다.");
      const sq = n * n;
      const X = shift("x", -n);
      /** (x−p)(y−q)=M 의 자연수인 해 — 흔한 오류를 끝까지 따라간 답 */
      const naturals = (p: number, q: number, M: number) =>
        pairsOf(M)
          .filter(([u, v]) => u >= 1 - p && v >= 1 - q)
          .map(([u, v]) => [u + p, v + q])
          .sort((s, t) => s[0] - t[0] || s[1] - t[1]);
      const listOr = (l: number[][]) =>
        l.length ? `${pairList(l)}로 구했다` : "없다고 했다";
      if (!form) {
        const pos = divisorsOf(sq).map((d): [number, number] => [d, sq / d]);
        need(
          pos.length >= 3 && pos.length <= 8,
          "짝이 셋에서 여덟이 아닙니다.",
        );
        const sols = pos.map(([u, v]) => [u + n, v + n]);
        const Y = shift("y", -n);
        const answer = pairList(sols);
        return {
          form,
          branch: "역수의 합",
          slots: [n],
          answer,
          steps: [
            `양변에 $${n}xy$를 곱하면 $${n}y+${n}x=xy$, 곧 $xy-${n}x-${n}y=0$이다.`,
            [
              `$xy-${n}x-${n}y=(${X})(${Y})-${sq}$이므로 $(${X})(${Y})=${sq}$이다.`,
              "분모는 없앴으나 두 일차식의 곱으로 고치지 못했다.",
              `$x=${n}$이면 $\\dfrac{1}{y}=0$이 되어 성립하지 않으므로 $x\\neq ${n}$이다. 그래서 $y$에 대하여 풀어 $y=\\dfrac{${n}x}{${X}}=${n}+\\dfrac{${sq}}{${X}}$로 나타내고 $${X}$가 $${sq}$의 약수임을 보아도 되고, 이 식에 $x$의 값을 하나씩 넣어도 된다.`,
              `상수항의 부호를 반대로 옮겨 $(${X})(${Y})=${-sq}$으로 놓아 순서쌍을 ${listOr(naturals(n, n, -sq))}.`,
            ],
            [
              `$x$, $y$는 자연수이므로 $${X}\\geq ${1 - n}$, $${Y}\\geq ${1 - n}$이다. 두 수가 모두 음수이면 둘 다 $${1 - n}$ 이상 $-1$ 이하이므로 $(${X})(${Y})\\leq ${timesT(1 - n, 1 - n)}=${(n - 1) ** 2}$이고, 곱이 $${sq}$이 될 수 없다. 따라서 $${X}$, $${Y}$는 모두 자연수이다.`,
              "양수인 약수의 짝만 생각하고 두 수가 모두 음수인 짝은 따져 보지 않았다.",
              `$\\dfrac{1}{y}>0$이므로 $\\dfrac{1}{x}<\\dfrac{1}{${n}}$, 곧 $x>${n}$이고, 같은 방법으로 $y>${n}$이므로 $${X}$, $${Y}$가 모두 자연수임을 보여도 된다. 하나씩 넣는 풀이에서는 $x\\leq y$로 두면 $\\dfrac{1}{${n}}=\\dfrac{1}{x}+\\dfrac{1}{y}\\leq\\dfrac{2}{x}$이므로 $${n}<x\\leq ${2 * n}$이다.`,
              `두 수가 모두 음수인 짝까지 넣어 $(${n - 1}, ${n - sq})$도 답에 넣었다.`,
            ],
            [
              `곱이 $${sq}$인 두 자연수의 짝 $(${X}, ${Y})$는 ${pairList(pos)}이므로, 순서쌍 $(x, y)$는 ${answer}로 모두 $${sols.length}$개이다.`,
              "순서쌍을 일부만 구했다.",
              `$${X}=d$로 놓아 $x=d+${n}$, $y=\\dfrac{${sq}}{d}+${n}$을 차례로 구해도 된다. 하나씩 넣는 풀이에서는 $x=${n + 1}$부터 $${2 * n}$까지 넣어 $y=\\dfrac{${n}x}{${X}}$가 자연수인 것을 찾고, $x$와 $y$를 바꾼 순서쌍을 더해도 된다.`,
              `$x$와 $y$를 바꾼 순서쌍은 같은 것으로 보아 한 번만 써서 ${pairList(sols.filter(([x, y]) => x <= y))}만 구했다.`,
            ],
            `그러므로 구하는 순서쌍은 ${answer}이다.`,
          ],
        };
      }
      // 차: (x−n)(y+n)=−n², y+n>0 이라 x−n은 −1 이하 1−n 이상
      const ds = divisorsOf(sq).filter((d) => d <= n - 1);
      need(ds.length >= 2 && ds.length <= 8, "짝이 둘에서 여덟이 아닙니다.");
      const sols = ds
        .map((d) => [n - d, sq / d - n])
        .sort((p, q) => p[0] - q[0]);
      const Y = shift("y", n);
      const answer = pairList(sols);
      return {
        form,
        branch: "역수의 차",
        slots: [n],
        answer,
        steps: [
          `양변에 $${n}xy$를 곱하면 $${n}y-${n}x=xy$, 곧 $xy+${n}x-${n}y=0$이다.`,
          [
            `$xy+${n}x-${n}y=(${X})(${Y})+${sq}$이므로 $(${X})(${Y})=${-sq}$이다.`,
            "분모는 없앴으나 두 일차식의 곱으로 고치지 못했다.",
            `$x=${n}$이면 $\\dfrac{1}{y}=0$이 되어 성립하지 않으므로 $x\\neq ${n}$이다. 그래서 $y$에 대하여 풀어 $y=\\dfrac{${n}x}{${n}-x}=\\dfrac{${sq}}{${n}-x}-${n}$으로 나타내고 $${n}-x$가 $${sq}$의 약수임을 보아도 되고, 이 식에 $x$의 값을 하나씩 넣어도 된다.`,
            `상수항의 부호를 반대로 옮겨 $(${X})(${Y})=${sq}$으로 놓아 순서쌍을 ${listOr(naturals(n, -n, sq))}.`,
          ],
          [
            `$y$는 자연수이므로 $${Y}\\geq ${n + 1}$로 양수이고, 곱이 음수이므로 $${X}$는 음수이다. 또 $x\\geq 1$이므로 $${1 - n}\\leq ${X}\\leq -1$이다.`,
            `$${X}$가 음수임은 보였으나 $${X}\\geq ${1 - n}$임을 쓰지 않았다.`,
            `$\\dfrac{1}{x}=\\dfrac{1}{${n}}+\\dfrac{1}{y}>\\dfrac{1}{${n}}$이므로 $x<${n}$이고, $x\\geq 1$이므로 $${1 - n}\\leq ${X}\\leq -1$임을 보여도 된다. 하나씩 넣는 풀이에서는 이것으로 $x$가 $1$부터 $${n - 1}$까지의 자연수임을 얻는다.`,
            `$${X}$가 양수인 짝까지 넣어 $(${n + 1}, ${-sq - n})$도 답에 넣었다.`,
          ],
          [
            `$${X}=-d$라 하면 $d$는 $${sq}$의 약수 가운데 $${n - 1}$ 이하인 $${ds.join(", ")}$이고, 이때 $${Y}=\\dfrac{${sq}}{d}$이다. 따라서 순서쌍 $(x, y)$는 ${answer}로 모두 $${sols.length}$개이다.`,
            "순서쌍을 일부만 구했다.",
            `$${n}-x=d$로 놓아 $x=${n}-d$, $y=\\dfrac{${sq}}{d}-${n}$을 차례로 구해도 된다. 하나씩 넣는 풀이에서는 $x=1$부터 $${n - 1}$까지 넣어 $y=\\dfrac{${n}x}{${n}-x}$가 자연수인 것만 남겨도 된다.`,
            `$${Y}=\\dfrac{${sq}}{d}$에서 $y=\\dfrac{${sq}}{d}+${n}$으로 계산해 순서쌍을 ${pairList(ds.map((d) => [n - d, sq / d + n]).sort((p, q) => p[0] - q[0]))}로 구했다.`,
          ],
          `그러므로 구하는 순서쌍은 ${answer}이다.`,
        ],
      };
    },
    check([s], form) {
      const n = int(s);
      const sols: number[][] = [];
      for (let x = 1; x <= 2 * n * n + 2 * n; x++)
        for (let y = 1; y <= 2 * n * n + 2 * n; y++)
          if ((form ? n * (y - x) : n * (x + y)) === x * y) sols.push([x, y]);
      return res(
        pairList(sols),
        [form ? -n * n : n * n],
        [1 - n],
        [sols.length],
      );
    },
  }),
  spec({
    key: "border-and-inner-tiles-of-a-rectangle",
    format: "서술형",
    difficulty: "응용",
    title: "가장자리의 타일과 안쪽의 타일의 수로 정하는 직사각형",
    ability: "problem_solving",
    plan: "안쪽의 타일 (m−2)(n−2)개와 가장자리의 타일 2m+2n−4개의 관계를 (m−4)(n−4)=N으로 고치고, 안쪽의 타일이 있어 m−4, n−4가 −1 이상이라는 것으로 짝을 가린다.",
    why: "타일을 세어 등식을 세우는 것과, 안쪽의 타일이 있다는 조건에서 m−4 ≥ −1을 얻어 음수의 짝을 가리는 판단이 든다.",
    concepts: [3],
    pre: [COMMON, DIVISORS],
    prompt: [
      `가로에 $m$개, 세로에 $n$개 $(m\\leq n)$의 정사각형 모양의 타일을 빈틈없이 깔아 직사각형을 만들었더니, 가장자리에 있지 않은 타일이 가장자리에 있는 타일보다 $@$개 많았다. 이러한 자연수 $m$, $n$의 순서쌍 $(m, n)$을 모두 구하고, 그 과정을 서술하시오.`,
      `가로에 $m$개, 세로에 $n$개 $(m\\leq n)$의 정사각형 모양의 타일을 빈틈없이 깔아 직사각형을 만들었더니, 가장자리에 있지 않은 타일이 한 개 이상이고 가장자리에 있는 타일보다 $@$개 적었다. 이러한 자연수 $m$, $n$의 순서쌍 $(m, n)$을 모두 구하고, 그 과정을 서술하시오.`,
    ],
    args: [[4], [7], [-2], [-11], [-4]] as [c: number][],
    make(c: number) {
      const N = 8 + c;
      need(N !== 0 && N !== 1 && c !== 8, "곱이 0이나 1입니다.");
      const list = tilesFor(N);
      need(
        list.length >= 1 && list.length <= 4,
        "직사각형이 하나에서 넷이 아닙니다.",
      );
      // 가장자리를 2m+2n으로 센 잘못은 (m−4)(n−4)=N+4 — 그 답이 정답과 같으면 오류가 정답을 준다.
      need(
        pairList(tilesFor(N + 4)) !== pairList(list),
        "흔한 오류의 답이 같습니다.",
      );
      const answer = pairList(list);
      const pos = pairsOf(N).filter(([u, v]) => u > 0 && u <= v);
      const form = c > 0 ? 0 : 1;
      const lead =
        form === 0
          ? `가장자리에 있지 않은 타일이 가장자리에 있는 타일보다 많으므로 한 개 이상이고, 따라서 $m\\geq 3$, $n\\geq 3$이다.`
          : `가장자리에 있지 않은 타일이 한 개 이상이므로 $m\\geq 3$, $n\\geq 3$이다.`;
      return {
        form,
        branch: N > 0 ? "곱이 양수" : "곱이 음수",
        slots: [Math.abs(c)],
        answer,
        steps: [
          `${lead} 가장자리에 있지 않은 타일은 가로 $m-2$개, 세로 $n-2$개로 놓이므로 $(m-2)(n-2)$개이고, 가장자리에 있는 타일은 $mn-(m-2)(n-2)=2m+2n-4$개이다.`,
          [
            `조건에서 $(m-2)(n-2)=(2m+2n-4)${sgn(c)}$, 곧 $mn-4m-4n${sgn(8 - c)}=0$이고, $mn-4m-4n=(m-4)(n-4)-16$이므로 $(m-4)(n-4)=${N}$이다.`,
            "타일의 수로 등식은 세웠으나 두 일차식의 곱으로 고치지 못했다.",
            `$m=4$이면 $(m-4)(n-4)=0$이라 $${N}$이 될 수 없으므로 $m\\neq 4$이다. 그래서 $n$에 대하여 풀어 $n=4+\\dfrac{${N}}{m-4}$로 나타내고 $m-4$가 $${N}$의 약수임을 보아도 된다.`,
            `가장자리에 있는 타일을 $2m+2n$개로 세어 네 모퉁이의 타일을 두 번 세는 바람에 $(m-4)(n-4)=${N + 4}$로 놓아 $(m, n)$을 ${tilesFor(N + 4).length ? `${pairList(tilesFor(N + 4))}로 구했다` : "없다고 했다"}.`,
          ],
          N > 0
            ? [
                `$m\\geq 3$, $n\\geq 3$이므로 $m-4\\geq -1$, $n-4\\geq -1$이다. 곱 $${N}$이 양수이므로 두 수는 부호가 같은데, 두 수가 모두 음수이면 둘 다 $-1$이어서 곱이 $1$이므로 $${N}$이 될 수 없다. 따라서 $m-4$, $n-4$는 모두 자연수이고, $m\\leq n$이므로 $m-4\\leq n-4$이다.`,
                "양수인 약수의 짝만 생각하고 두 수가 모두 음수인 짝은 따져 보지 않았다.",
                `$m=3$, $m=4$를 따로 넣어 맞는 $n$이 없음을 보인 뒤 $m-4\\geq 1$이라 해도 된다.`,
                `두 수가 모두 음수인 짝까지 넣어 $(3, ${4 - N})$도 답에 넣었다.`,
              ]
            : [
                `$m\\geq 3$, $n\\geq 3$이므로 $m-4\\geq -1$, $n-4\\geq -1$이다. 곱 $${N}$이 음수이므로 두 수 가운데 하나만 음수이고, $m\\leq n$이므로 음수인 것은 $m-4$이다. 따라서 $m-4=-1$이고 $n-4=${-N}$이다.`,
                `$m-4$가 음수임은 보였으나 $m-4=-1$뿐임을 보이지 않았다.`,
                `$m\\leq n$이고 곱이 음수이므로 $m<4<n$이고, $m\\geq 3$이므로 $m=3$뿐임을 보여도 된다.`,
                `$m-4=${N}$, $n-4=1$인 짝도 넣어 $(${4 + N}, 5)$를 답에 넣었다.`,
              ],
          N > 0
            ? [
                `곱이 $${N}$이고 $m-4\\leq n-4$인 두 자연수의 짝은 ${pairList(pos)}이므로, $(m, n)$은 ${answer}로 모두 $${list.length}$개이다.`,
                "순서쌍을 일부만 구했다.",
                `$m-4=d$로 놓아 $m=d+4$, $n=\\dfrac{${N}}{d}+4$를 차례로 구해도 된다.`,
                "$m\\leq n$을 쓰지 않고 $m$과 $n$을 바꾼 순서쌍도 답에 넣었다.",
              ]
            : [
                `곧 $m=3$, $n=${4 - N}$이므로 $(m, n)$은 ${answer}로 모두 $${list.length}$개이다.`,
                "$m=3$은 구했으나 $n$의 값을 구하지 못했다.",
                `$n=4+\\dfrac{${N}}{m-4}$에 $m=3$을 넣어 구해도 된다.`,
                "$m\\leq n$을 쓰지 않고 $m$과 $n$을 바꾼 순서쌍도 답에 넣었다.",
              ],
          `그러므로 구하는 순서쌍 $(m, n)$은 ${answer}이다.`,
        ],
      };
    },
    check([s], form) {
      const c = (form ? -1 : 1) * int(s);
      const list: number[][] = [];
      for (let m = 1; m <= 60; m++)
        for (let n = m; n <= 400; n++) {
          const inner = Math.max(m - 2, 0) * Math.max(n - 2, 0);
          const border = m * n - inner;
          if (inner - border === c && (!form || inner >= 1)) list.push([m, n]);
        }
      return res(pairList(list), [8 + c], [-1], [list.length]);
    },
  }),
];
