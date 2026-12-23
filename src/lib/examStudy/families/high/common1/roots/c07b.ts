/** HC10207 절댓값 기호를 포함한 방정식 — 심화. 이차부등식과 그래프를 쓰지 않고 완전제곱식과 대입으로 푼다. */
import {
  E,
  coef,
  eq,
  int,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  put,
  q as frac,
  range,
  rat,
  res,
  same,
  scale,
  solve,
  times as mult,
  val,
  type Sum,
} from "../../check";
import { sgn, wrap } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { list, split } from "../kit";
import { isReal, quadRoots, square, writeAll } from "../equations/check";
import {
  alike,
  orX,
  productOf,
  readAbs,
  rootsOf,
  shown,
  size,
  solveAbs,
  sumOf,
} from "./absolute";
import {
  ABS,
  around,
  asc,
  byFactor,
  keep,
  line,
  squareOf,
  sum,
  times,
  x,
} from "./c07kit";
import { lead, over, tri } from "./kit";

/** k에 정수를 넣었을 때 서로 다른 실근의 개수 */
const counts = (equation: string, from: number, to: number) => {
  const read = readAbs(equation);
  return range(from, to).map((k) => {
    const r = solveAbs(read, { k });
    return { k, r, size: r.many ? Infinity : r.kept.length };
  });
};
const at = (f: Sum, z: Sum | number) => put(f, "x", z);
/** 해설에 있어야 하는 `(x-h)^2=v+k`. 부호만 바꾼 식은 v가 같으므로 h까지 확인한다. */
const centered = (f: Sum, letter: string) => {
  const { h, v } = square(f);
  const c = int(rat(h));
  return eq(`(x${c < 0 ? "-" : "+"}${Math.abs(c)})^2`, plus(rat(v), E(letter)));
};
const cells = (values: readonly (number | string)[]) => list(values);
/** 두 수의 부호를 살려 이어 쓴 곱 */
const chainOf = (values: readonly number[]) =>
  values.map((v, i) => (i ? wrap(v) : `${v}`)).join("\\times ");
const plusOf = (values: readonly number[]) =>
  values.map((v, i) => (i ? wrap(v) : `${v}`)).join("+");

export const advanced: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "integers-giving-four-real-roots",
    format: "객관식",
    difficulty: "심화하",
    title: "이차식의 절댓값이 상수일 때 네 실근을 갖는 조건",
    ability: "reasoning",
    plan: "절댓값을 푼 두 식을 같은 완전제곱식으로 고쳐 두 우변이 모두 양수일 조건을 구한다.",
    why: "상수의 부호와 두 우변의 부호를 모두 살펴야 네 실근이 되는 범위가 정해진다.",
    concepts: [3, 5],
    pre: [ABS.absolute, ABS.completing, ABS.inequality],
    prompt: `방정식 $|@|=k$가 서로 다른 네 실근을 갖도록 하는 정수 $k$의 개수는?`,
    args: [
      [2, -1, 1],
      [3, 2, 3],
      [-1, -7, 0],
      [-4, 10, 2],
      [1, -9, 4],
    ] as [h: number, c: number, under: number][],
    make(h: number, c: number, under: number) {
      const q = tri(1, -2 * h, c);
      const m = h * h - c;
      return {
        branch: h > 0 ? "일차항의 계수가 음수" : "일차항의 계수가 양수",
        slots: [q],
        answer: `$${m - 1}$`,
        steps: [
          `절댓값은 $0$ 이상이므로 $k<0$이면 실근이 없다. $k=0$이면 $${q}=0$이므로 실근은 많아야 두 개이다. 따라서 $k>0$이다.`,
          `$k>0$일 때 $${q}=k$ 또는 $${q}=-k$이고, 완전제곱식으로 고치면 $${squareOf(h)}=${m}+k$ 또는 $${squareOf(h)}=${m}-k$이다.`,
          `앞의 식의 우변은 양수이므로 서로 다른 두 실근이 나온다. 뒤의 식에서도 서로 다른 두 실근이 나오려면 $${m}-k>0$, 즉 $k<${m}$이어야 한다. 이때 두 우변이 다르므로 네 실근은 서로 다르다.`,
          `따라서 $0<k<${m}$인 정수 $k$는 $1$부터 $${m - 1}$까지 $${m - 1}$개이다.`,
        ],
        wrong: split(
          m - 1,
          [
            [m, "실근이 세 개인 경우의 상수까지 세었다."],
            [m + 1, "범위의 양 끝의 수까지 세었다."],
            [h * h, "완전제곱식으로 고칠 때 상수항을 옮기지 않았다."],
            [m - 2, "범위 안의 정수의 개수를 하나 적게 세었다."],
          ],
          under,
        ),
      };
    },
    check([f]) {
      const all = counts(`|${f}|=k`, -5, 60);
      const good = all.filter((v) => v.size === 4).map((v) => v.k);
      const three = only(all.filter((v) => v.size === 3)).k;
      need(good.length === good.at(-1)! - good[0] + 1);
      return res(good.length, [n(three), n(good[0]), centered(E(f), "k")]);
    },
  }),
  spec({
    key: "sum-of-two-perfect-square-radicals",
    format: "객관식",
    difficulty: "심화하",
    title: "근호 안이 완전제곱식인 두 항의 합",
    ability: "calculation",
    plan: "근호 안을 완전제곱식으로 고쳐 절댓값의 합으로 바꾸고 세 범위로 나누어 푼다.",
    why: "제곱근을 절댓값으로 바꾸는 일과 세 범위에서 해를 가려내는 일을 이어서 해야 한다.",
    concepts: [1, 2],
    pre: [ABS.rootOfSquare, ABS.perfect, ABS.linear],
    prompt: `방정식 $\\sqrt{@}+\\sqrt{@}=x@$의 모든 해의 합은?`,
    args: [
      [-2, 3, 13, 2],
      [1, 5, 9, 1],
      [-3, 1, 5, 0],
      [-1, 4, 3, 4],
      [2, 5, 4, 3],
    ] as [p: number, q: number, L: number, under: number][],
    make(p: number, q: number, L: number, under: number) {
      const S = p + q;
      const [lo, mid, hi] = [(S - L) / 3, q - p - L, S + L];
      const good = [
        ...(lo < p ? [lo] : []),
        ...(mid >= p && mid < q ? [mid] : []),
        ...(hi >= q ? [hi] : []),
      ];
      const w = sum(good);
      const r = line(1, L);
      const low = Number.isInteger(lo) ? `${lo}` : over(S - L, 3);
      const fits = (ok: boolean, c: string) =>
        ok
          ? `이 값은 $${c}$를 만족한다.`
          : `이 값은 $${c}$를 만족하지 않으므로 버린다.`;
      return {
        branch:
          lo < p ? "가운데 범위의 값을 버림" : "가장 작은 범위의 값을 버림",
        slots: [tri(1, -2 * p, p * p), tri(1, -2 * q, q * q), sgn(L)],
        answer: `$${w}$`,
        steps: [
          `근호 안의 두 식은 각각 $${squareOf(p)}$, $${squareOf(q)}$이므로 주어진 방정식은 $|${line(1, -p)}|+|${line(1, -q)}|=${r}$이다.`,
          `$x<${p}$일 때 $${line(-2, S)}=${r}$에서 $x=${low}$이다. ${fits(lo < p, `x<${p}`)}`,
          `$${p}\\leq x<${q}$일 때 $${q - p}=${r}$에서 $x=${mid}$이다. ${fits(mid >= p && mid < q, `${p}\\leq x<${q}`)}`,
          `$x\\geq ${q}$일 때 $${line(2, -S)}=${r}$에서 $x=${hi}$이다. ${fits(hi >= q, `x\\geq ${q}`)}`,
          `따라서 모든 해의 합은 $${plusOf(asc(good))}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [hi, "두 식이 모두 0 이상인 범위의 해만 구했다."],
            [mid + hi, "가운데 범위에서 구한 값을 범위와 견주지 않았다."],
            [good[0], "두 해 가운데 작은 것만 답했다."],
            [-w, "해의 부호를 반대로 썼다."],
          ],
          under,
        ),
      };
    },
    check([f, g, s]) {
      const insides = [f, g].map((t) => {
        const { h, v, a } = square(E(t));
        need(v.eq(frac(0)) && a.eq(frac(1)), "완전제곱식이 아닙니다.");
        return plus(E("x"), rat(h));
      });
      const r = solveAbs({ f: E(`P+Q-(x${s})`), insides });
      need(r.kept.length === 2);
      return res(sumOf(r.kept), shown(r));
    },
  }),
  spec({
    key: "other-solution-from-known-solution",
    format: "단답형",
    difficulty: "심화하",
    title: "한 근으로 상수를 정하고 구하는 다른 한 근",
    ability: "problem_solving",
    plan: "주어진 근을 넣어 상수를 정한 뒤 두 범위에서 다시 풀어 남은 근을 찾는다.",
    why: "상수를 먼저 정하고 주어진 근이 어느 범위의 근인지 가려 나머지 범위를 풀어야 한다.",
    concepts: [1, 2],
    pre: [ABS.absolute, ABS.linear, "m1-03-07-c1"],
    prompt: `방정식 $|x@|=ax@$의 한 근이 $@$일 때, 다른 한 근을 구하시오. (단, $a$는 상수이다.)`,
    args: [
      [2, 5, 14],
      [5, 3, 3],
      [-2, 7, 4],
      [-1, 2, -2],
      [8, 4, 5],
    ] as [p: number, q: number, r: number][],
    make(p: number, q: number, r: number) {
      const v = Math.abs(r - p);
      const [t, d] = [v - q, r];
      const a = t / d;
      const right = r >= p;
      const other = right ? (p - q) / (1 + a) : (p + q) / (1 - a);
      const s = Math.round(other);
      const rhs = `${over(t, d)}x${sgn(q)}`;
      return {
        branch: right ? "주어진 근이 경계 이상" : "주어진 근이 경계 미만",
        slots: [sgn(-p), sgn(q), r],
        answer: `$${s}$`,
        steps: [
          `$x=${r}$를 넣으면 $|${r}${sgn(-p)}|=${r}a${sgn(q)}$, 즉 $${v}=${r}a${sgn(q)}$이므로 $a=${over(t, d)}$이다.`,
          `$${r}$는 $${p}$${right ? "보다 크므로" : "보다 작으므로"} 주어진 근은 $x${right ? "\\geq" : "<"} ${p}$에서 나온 근이다. 각 범위에서는 일차방정식이 되어 근이 많아야 하나이므로 다른 한 근은 $x${right ? "<" : "\\geq"} ${p}$에서 찾는다.`,
          `$x${right ? "<" : "\\geq"} ${p}$일 때 $${right ? line(-1, p) : line(1, -p)}=${rhs}$이고, 이를 풀면 $x=${s}$이다.`,
          `이 값은 $x${right ? "<" : "\\geq"} ${p}$를 만족하므로 다른 한 근은 $${s}$이다.`,
        ],
      };
    },
    check([s, t, r]) {
      const [f, g, z] = [E(`x${s}`), E(`ax${t}`), E(r)];
      const left = Math.abs(int(at(f, z)));
      const [a] = solve([minus(at(g, z), n(left))], ["a"]);
      const got = solveAbs(readAbs(`|x${s}|=ax${t}`), { a: rat(a) });
      need(got.kept.length === 2);
      const other = only(got.kept.filter((w) => !same(w, z)));
      return res(other, [eq("a", a), eq("x", other), n(left)]);
    },
  }),
  spec({
    key: "square-equals-sum-of-two-absolutes",
    format: "단답형",
    difficulty: "심화하",
    title: "제곱이 두 절댓값의 합과 같은 방정식",
    ability: "reasoning",
    plan: "세 범위에서 서로 다른 이차방정식을 풀고 범위마다 맞는 근만 모은다.",
    why: "범위마다 이차방정식의 꼴이 다르고 실근이 없거나 범위를 벗어나는 경우를 가려야 한다.",
    concepts: [2, 3],
    pre: [ABS.absolute, ABS.sign, ABS.completing],
    prompt: `방정식 $x^2=|x@|+|x@|$의 모든 실근을 구하시오.`,
    args: [
      [1, 2],
      [2, 6],
      [-1, 1],
      [-1, 4],
      [3, 12],
    ] as [p: number, q: number][],
    make(p: number, q: number) {
      const S = p + q;
      const d = q - p;
      const num = (h: number, v: number) => {
        const s = Math.sqrt(v);
        return v < 0 ? [] : asc([h - s, h + s]);
      };
      const [lo, mid, hi] = [num(-1, 1 + S), num(0, d), num(1, 1 - S)];
      const part = (
        all: readonly number[],
        text: readonly string[],
        cond: string,
        ok: (v: number) => boolean,
      ) => {
        const good = text.filter((_, i) => ok(all[i]));
        const said =
          good.length === 1
            ? `이 가운데 $${cond}$를 만족하는 것은 $x=${good[0]}$뿐이다.`
            : `두 값은 모두 $${cond}$를 만족하지 않으므로 버린다.`;
        return { good, said };
      };
      const L = part(lo, around(-1, 1 + S), `x<${p}`, (v) => v < p);
      const M = part(
        mid,
        around(0, d),
        `${p}\\leq x<${q}`,
        (v) => v >= p && v < q,
      );
      const H = part(hi, around(1, 1 - S), `x\\geq ${q}`, (v) => v >= q);
      const all = [...L.good, ...M.good, ...H.good];
      return {
        branch: hi.length
          ? "가장 큰 범위에서 근이 나옴"
          : "가장 큰 범위에 실근이 없음",
        slots: [sgn(-p), sgn(-q)],
        answer: cells(all),
        steps: [
          `$x<${p}$일 때 우변은 $${line(-2, S)}$이므로 $${tri(1, 2, -S)}=0$, 즉 $(x+1)^2=${1 + S}$에서 ${x(around(-1, 1 + S))}이다. ${L.said}`,
          `$${p}\\leq x<${q}$일 때 우변은 $${d}$이므로 $x^2=${d}$에서 ${x(around(0, d))}이다. ${M.said}`,
          hi.length
            ? `$x\\geq ${q}$일 때 우변은 $${line(2, -S)}$이므로 $${tri(1, -2, S)}=0$, 즉 $(x-1)^2=${1 - S}$에서 ${x(around(1, 1 - S))}이다. ${H.said}`
            : `$x\\geq ${q}$일 때 우변은 $${line(2, -S)}$이므로 $${tri(1, -2, S)}=0$, 즉 $(x-1)^2=${1 - S}$이다. 실수의 제곱은 음수가 될 수 없으므로 실근은 없다.`,
          `따라서 모든 실근은 ${cells(all)}이다.`,
        ],
      };
    },
    check([s, t]) {
      const r = rootsOf(`x^2=|x${s}|+|x${t}|`);
      return res(writeAll(r.kept), shown(r));
    },
  }),
  spec({
    key: "absolute-quadratic-equals-linear",
    format: "서술형",
    difficulty: "심화하",
    title: "이차식의 절댓값이 일차식과 같은 방정식",
    ability: "calculation",
    plan: "두 이차방정식을 모두 푼 뒤 우변의 값이 음수가 되는 근을 버린다.",
    why: "절댓값 안이 이차식이라 우변의 부호로 근을 가려야 하고 네 값을 모두 확인해야 한다.",
    concepts: [2, 3],
    pre: [ABS.absolute, ABS.opposite, ABS.factor],
    prompt: `방정식 $|@|=@$을 만족하는 실수 $x$의 값을 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [-2, -5, -1, 1, -2, 3, -1, 4],
      [1, -3, 2, -1, -1, 2, -4, 1],
      [-4, 1, 2, -4, 1, 5, -1, 3],
      [5, 5, 2, 5, -3, 0, -5, -2],
      [-6, 7, 1, -3, 2, 5, 1, 4],
    ] as [
      b: number,
      c: number,
      m: number,
      d: number,
      u1: number,
      u2: number,
      v1: number,
      v2: number,
    ][],
    make(
      b: number,
      c: number,
      m: number,
      d: number,
      u1: number,
      u2: number,
      v1: number,
      v2: number,
    ) {
      const [q, r] = [tri(1, b, c), line(m, d)];
      const four = asc([u1, u2, v1, v2]);
      const good = four.filter((v) => m * v + d >= 0);
      return {
        branch:
          m > 0 ? "우변의 일차항의 계수가 양수" : "우변의 일차항의 계수가 음수",
        slots: [q, r],
        answer: cells(good),
        steps: [
          `좌변은 $0$ 이상이므로 근에서 우변 $${r}$의 값도 $0$ 이상이어야 한다. 이때 $${q}=${r}$ 또는 $${q}=-(${r})$이다.`,
          [
            `앞의 식을 정리한 ${byFactor(u1, u2)}`,
            `절댓값 안의 식이 우변과 같은 경우의 이차방정식은 세웠으나 두 근을 바르게 구하지 못했다.`,
            `근의 공식으로 두 근을 구해도 된다.`,
            `우변을 이항할 때 부호를 바꾸지 않았다.`,
          ],
          [
            `뒤의 식을 정리한 ${byFactor(v1, v2)}`,
            `절댓값 안의 식과 우변의 부호가 다른 경우의 이차방정식은 세웠으나 두 근을 바르게 구하지 못했다.`,
            `양변을 제곱하여 얻은 식을 제곱의 차로 인수분해해도 된다.`,
            `괄호 앞의 음의 부호를 상수항에는 곱하지 않았다.`,
          ],
          [
            `우변 $${r}$에 ${four.map((v) => `$x=${v}$`).join(", ")}을 차례로 넣으면 ${four.map((v) => `$${m * v + d}$`).join(", ")}이다.`,
            `구한 값 가운데 일부만 우변에 넣어 확인했다.`,
            `네 값을 처음 방정식의 양변에 직접 넣어 견주어도 된다.`,
            `우변의 부호를 확인하지 않고 네 값을 모두 근으로 썼다.`,
          ],
          `우변이 음수가 되는 ${four
            .filter((v) => !good.includes(v))
            .map((v) => `$x=${v}$`)
            .join(", ")}은 근이 아니다.`,
          `따라서 모든 실근은 ${cells(good)}이다.`,
        ],
      };
    },
    check([q, r]) {
      const [f, g] = [E(q), E(r)];
      const [one, two] = [minus(f, g), plus(f, g)].map((h) => quadRoots(h));
      const all = [...one, ...two];
      const good = all.filter((z) => size(at(g, z)) >= 0);
      const got = rootsOf(`|${q}|=${r}`);
      need(
        good.length === got.kept.length &&
          good.every((z) => got.kept.some((w) => same(z, w))),
      );
      return res(
        writeAll(got.kept),
        one.map((z) => eq("x", z)),
        two.map((z) => eq("x", z)),
        all.map((z) => at(g, z)),
      );
    },
  }),
  spec({
    key: "product-of-distances-on-number-line",
    format: "서술형",
    difficulty: "심화하",
    title: "수직선 위의 두 거리의 곱이 주어진 점",
    ability: "problem_solving",
    plan: "거리를 절댓값으로 나타내고 두 절댓값의 곱을 이차식 하나의 절댓값으로 바꾼다.",
    why: "거리의 조건을 식으로 옮긴 다음 두 이차방정식의 실근이 있는지 가려야 한다.",
    concepts: [3, 5],
    pre: [ABS.absolute, ABS.distance, ABS.completing],
    prompt: `수직선 위에서 실수 $x$를 나타내는 점과 두 수 $@$, $@$를 나타내는 점 사이의 거리를 각각 구하여 곱한 값이 $@$일 때, 실수 $x$의 값을 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 8, 7],
      [1, 5, 5],
      [-3, 5, 9],
      [-6, 2, 20],
      [-4, 6, 24],
    ] as [p: number, q: number, k: number][],
    make(p: number, q: number, k: number) {
      const h = (p + q) / 2;
      const m = ((q - p) / 2) ** 2;
      const [u, v] = [m + k, m - k];
      const [far, near] = [around(h, u), around(h, v)];
      const all = [far[0], ...near, far[1]];
      const f = tri(1, -p - q, p * q);
      return {
        branch:
          v < 0
            ? "두 수 사이에는 그런 점이 없음"
            : "두 수 사이에도 그런 점이 있음",
        slots: [p, q, k],
        answer: cells(all),
        steps: [
          `두 거리는 각각 $|${line(1, -p)}|$, $|${line(1, -q)}|$이고, 절댓값의 곱은 곱의 절댓값과 같으므로 $|(${line(1, -p)})(${line(1, -q)})|=${k}$이다.`,
          `절댓값 안을 전개하면 $|${f}|=${k}$이므로 $${f}=${k}$ 또는 $${f}=${-k}$이다.`,
          [
            `앞의 식을 완전제곱식으로 고치면 $${squareOf(h)}=${u}$이므로 ${x(far)}이다.`,
            `우변이 양수인 식은 세웠으나 두 근을 바르게 구하지 못했다.`,
            `$x$가 두 수의 바깥에 있을 때와 사이에 있을 때로 나누어 식을 세워도 된다.`,
            `완전제곱식으로 고칠 때 우변에 같은 수를 더하지 않았다.`,
          ],
          [
            `뒤의 식을 완전제곱식으로 고치면 $${squareOf(h)}=${v}$이다.`,
            `우변이 음수인 식도 세웠으나 완전제곱식으로 고칠 때 우변의 값을 잘못 계산했다.`,
            `두 수의 가운데에서 $x$까지의 거리를 $t$로 두고 식을 세워도 된다.`,
            `두 수의 바깥에 있는 점만 생각했다.`,
          ],
          v < 0
            ? `실수의 제곱은 음수가 될 수 없으므로 이를 만족하는 실수는 없다.`
            : `따라서 ${x(near)}이다.`,
          `그러므로 구하는 $x$의 값은 ${cells(all)}이다.`,
        ],
      };
    },
    check([p, q, k]) {
      const r = rootsOf(`|(x-(${p}))(x-(${q}))|=${k}`);
      const mid = mult(plus(E(p), E(q)), n(1, 2));
      const low = mult(minus(mid, E(p)), minus(mid, E(q)));
      const h = size(mid);
      const name = `(x${h > 0 ? "-" : "+"}${Math.abs(h)})^2`;
      return res(
        writeAll(r.kept),
        [
          eq(name, minus(E(k), low)),
          eq("x", r.kept[0]),
          eq("x", r.kept.at(-1)!),
        ],
        eq(name, minus(minus(E("0"), E(k)), low)),
      );
    },
  }),

  /* ── 심화중 ── */
  spec({
    key: "sum-of-root-counts",
    format: "객관식",
    difficulty: "심화중",
    title: "상수의 값에 따라 달라지는 실근의 개수",
    ability: "reasoning",
    plan: "절댓값을 치환한 이차방정식에서 양수인 근과 0인 근의 개수를 세어 실근의 개수로 바꾼다.",
    why: "치환한 문자의 값마다 처음 미지수의 개수가 다름을 알고 세 상수를 따로 판단해야 한다.",
    concepts: [4, 5],
    pre: [ABS.absolute, ABS.completing, ABS.counting],
    prompt: `실수 $k$에 대하여 방정식 $x^2@|x|+k=0$의 서로 다른 실근의 개수를 $f(k)$라 할 때, $f(@)+f(@)+f(@)$의 값은?`,
    args: [
      [2, -5, 0, 3, 4],
      [3, 0, 9, 10, 1],
      [4, 1, 16, 20, 2],
      [-1, -3, 0, 2, 0],
      [5, -7, 9, 25, 3],
    ] as [h: number, k1: number, k2: number, k3: number, under: number][],
    make(h: number, k1: number, k2: number, k3: number, under: number) {
      const ks = [k1, k2, k3];
      const sq = squareOf(h).replace("x", "t");
      const one = (k: number) => {
        const v = h * h - k;
        const root = Math.sqrt(v);
        const ts = v < 0 ? [] : asc([h - root, h + root]);
        const good = ts.filter((t) => t >= 0);
        const count = sum(good.map((t) => (t ? 2 : 1)));
        const why =
          v < 0
            ? `실수의 제곱은 음수가 될 수 없으므로 $t$의 값이 없다`
            : !ts.every(Number.isInteger)
              ? `$t=${around(h, v)[0]}$ 또는 $t=${around(h, v)[1]}$이다. ${good.length === 2 ? `$${around(0, v)[1]}<${h}$이므로 두 값은 모두 양수이다` : `$${around(0, v)[1]}>${h}$이므로 이 가운데 양수는 $t=${around(h, v)[1]}$ 하나이다`}`
              : ts.length === 1
                ? `$t=${ts[0]}$이다`
                : `$t=${ts[0]}$ 또는 $t=${ts[1]}$이다`;
        const drop = ts.filter((t) => t < 0 && Number.isInteger(t));
        return {
          count,
          text: `$k=${k}$일 때 $${sq}=${v}$이고, ${why}.${drop.length ? ` 음수인 값을 버리면 ${good.length ? `$t=${good[0]}$이 남는다.` : "남는 것이 없다."}` : ""} 따라서 $f(${k})=${count}$이다.`,
        };
      };
      const parts = ks.map(one);
      const w = sum(parts.map((v) => v.count));
      return {
        branch: h > 0 ? "$|x|$의 계수가 음수" : "$|x|$의 계수가 양수",
        slots: [lead(-2 * h), ...ks],
        answer: `$${w}$`,
        steps: [
          `$|x|=t$라 하면 $t$는 $0$ 이상이고 $x^2=t^2$이므로 $t^2${lead(-2 * h)}t+k=0$, 즉 $${sq}=${h * h}-k$이다. $t$가 양수이면 $x$는 두 개, $t=0$이면 $x$는 한 개이다.`,
          ...parts.map((v) => v.text),
          `따라서 구하는 값은 $${plusOf(parts.map((v) => v.count))}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [w - 1, "치환한 값이 0일 때의 실근을 빠뜨렸다."],
            [w + 1, "치환한 값이 0일 때에도 실근이 두 개라고 세었다."],
            [w + 2, "치환한 값이 음수일 때에도 실근이 있다고 세었다."],
            [w - 2, "치환한 값 하나에 실근이 하나씩 있다고 세었다."],
          ],
          under,
        ),
      };
    },
    check([b, ...ks]) {
      const read = readAbs(`x^2${b}|x|+k=0`);
      const f = plus(E("t^2"), E(`0${b}t`));
      const { h, v } = square(f, "t");
      const c = Number(h.n);
      const name = `(t${c < 0 ? "-" : "+"}${Math.abs(c)})^2`;
      const got = ks.map((k) => solveAbs(read, { k: E(k) }).kept.length);
      return res(
        got.reduce((a, d) => a + d, 0),
        ks.flatMap((k, i) => [
          eq(name, minus(rat(v), E(k))),
          eq(`f(${k})`, got[i]),
        ]),
      );
    },
  }),
  spec({
    key: "complex-equation-with-absolute-part",
    format: "객관식",
    difficulty: "심화중",
    title: "실수부분에 절댓값이 있는 복소수의 등식",
    ability: "problem_solving",
    plan: "복소수가 0일 조건으로 두 방정식을 세우고 두 방정식을 함께 만족하는 실수를 찾는다.",
    why: "서로 같은 복소수의 조건을 쓰고 치환한 방정식의 실근을 다른 방정식의 근과 견주어야 한다.",
    concepts: [3, 4],
    pre: [ABS.equal, ABS.absolute, ABS.factor],
    prompt: `등식 $(x^2@|x|@)+(@)i=0$을 만족하는 모든 실수 $x$의 값의 합은?`,
    args: [
      [1, 3, 1, -3, 1],
      [2, 5, -2, 5, 2],
      [1, 4, 4, -2, 4],
      [3, 5, -3, 7, 0],
      [-2, 6, -6, 3, 1],
    ] as [u: number, v: number, r: number, s: number, under: number][],
    make(u: number, v: number, r: number, s: number, under: number) {
      const ts = [u, v].filter((t) => t > 0);
      const real = asc(ts.flatMap((t) => [-t, t]));
      const both = asc([r, s]).filter((z) => real.includes(z));
      const w = sum(both);
      const g = tri(1, -r - s, r * s);
      return {
        branch:
          both.length === 2
            ? "두 근이 모두 조건을 만족함"
            : "한 근만 조건을 만족함",
        slots: [lead(-u - v), sgn(u * v), g],
        answer: `$${w}$`,
        steps: [
          `$x$가 실수이므로 두 괄호 안의 값은 모두 실수이다. 따라서 $x^2${lead(-u - v)}|x|${sgn(u * v)}=0$이고 $${g}=0$이다.`,
          `앞의 식에서 $x^2=|x|^2$이므로 $(|x|${sgn(-u)})(|x|${sgn(-v)})=0$이다. ${u < 0 ? `$|x|$는 $0$ 이상이므로 $|x|=${v}$이고` : `$|x|=${u}$ 또는 $|x|=${v}$이므로`} 실근은 ${cells(real)}이다.`,
          `뒤의 식 ${byFactor(r, s)}`,
          both.length === 2
            ? `두 값은 모두 앞의 식도 만족하므로 구하는 합은 $${plusOf(both)}=${w}$이다.`
            : `이 가운데 앞의 식도 만족하는 것은 $x=${both[0]}$뿐이므로 구하는 합은 $${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [r + s, "허수부분이 0이 되는 값만 구했다."],
            [0, "실수부분이 0이 되는 값만 구했다."],
            [-w, "근의 부호를 반대로 썼다."],
            [r * s, "두 수의 합이 아니라 곱을 구했다."],
            [v, "$|x|$의 값을 $x$의 값으로 보았다."],
            [w + 1, "인수분해할 두 수를 잘못 찾았다."],
          ],
          under,
        ),
      };
    },
    check([b, c, g]) {
      const r = rootsOf(`x^2${b}|x|${c}=0`);
      const f = E(g);
      const two = quadRoots(f);
      return res(sumOf(r.kept.filter((z) => isNil(at(f, z)))), [
        ...r.kept,
        ...two.map((z) => eq("x", z)),
      ]);
    },
  }),
  spec({
    key: "sign-condition-from-radicals",
    format: "단답형",
    difficulty: "심화중",
    title: "음수의 제곱근의 성질로 범위가 정해지는 방정식",
    ability: "reasoning",
    plan: "제곱근의 곱의 등식에서 두 식의 부호를 정하여 절댓값 기호를 없앤다.",
    why: "앞 단원의 부호 조건을 미지수의 범위로 바꾸고 그 범위에서 방정식의 근을 가려야 한다.",
    concepts: [2, 3],
    pre: [ABS.negativeProduct, ABS.absolute, ABS.factor],
    prompt: `실수 $x$에 대하여 두 수 $x@$, $x@$는 모두 $0$이 아니고 $\\sqrt{x@}\\sqrt{x@}=-\\sqrt{(x@)(x@)}$이다. $@=|x@|+|x@|$를 만족하는 모든 $x$의 값을 구하시오.`,
    args: [
      [1, 4, -3, 2],
      [2, 5, -1, 4],
      [-1, 3, -5, 1],
      [-2, 1, -4, 3],
      [5, 7, 2, 3],
    ] as [p: number, q: number, u: number, v: number][],
    make(p: number, q: number, u: number, v: number) {
      const S = p + q;
      const [b, c] = [-u - v - 2, u * v + S];
      const [s, t] = [sgn(-p), sgn(-q)];
      const good = [u, v].filter((r) => r < p);
      return {
        branch: good.length === 2 ? "두 근이 모두 범위에 맞음" : "한 근을 버림",
        slots: [s, t, s, t, s, t, tri(1, b, c), s, t],
        answer: cells(good),
        steps: [
          `$0$이 아닌 두 실수에 대하여 이 등식은 두 수가 모두 음수일 때에만 성립한다. 따라서 $x${s}<0$, $x${t}<0$이고, 두 식을 모두 만족하는 범위는 $x<${p}$이다.`,
          `이때 $|x${s}|+|x${t}|=(${line(-1, p)})+(${line(-1, q)})=${line(-2, S)}$이므로 $${tri(1, b, c)}=${line(-2, S)}$이다.`,
          `정리한 ${byFactor(u, v)} ${keep([u, v], `x<${p}`, (r) => r < p)}`,
          `따라서 구하는 $x$의 값은 ${cells(good)}이다.`,
        ],
      };
    },
    check([s1, t1, s2, t2, s3, t3, f, s4, t4]) {
      alike(s1, s2, s3, s4);
      alike(t1, t2, t3, t4);
      const r = rootsOf(`${f}=|x${s1}|+|x${t1}|`);
      const [a, b] = [E(`x${s1}`), E(`x${t1}`)];
      const neg = (z: Sum) => size(at(a, z)) < 0 && size(at(b, z)) < 0;
      const good = r.kept.filter(neg);
      need(good.length > 0);
      const edge = Math.min(...[a, b].map((g) => -int(at(g, 0))));
      // 두 식이 모두 음수일 때의 이차방정식을 따로 풀어 버린 값도 확인한다.
      const both = quadRoots(plus(E(f), plus(a, b))).filter(isReal);
      return res(writeAll(good), [n(edge), ...both.map((z) => eq("x", z))]);
    },
  }),
  spec({
    key: "product-of-three-real-roots",
    format: "단답형",
    difficulty: "심화중",
    title: "실근이 세 개일 때의 상수와 세 실근",
    ability: "problem_solving",
    plan: "두 완전제곱식 가운데 하나의 우변이 0이 되어야 함을 써서 상수와 세 실근을 정한다.",
    why: "실근의 개수가 홀수가 되는 까닭을 찾아 상수를 스스로 정한 뒤 실근을 모두 구해야 한다.",
    concepts: [3, 5],
    pre: [ABS.absolute, ABS.completing, ABS.double],
    prompt: `방정식 $|@|=k$가 서로 다른 세 실근을 가질 때, 세 실근의 곱을 구하시오. (단, $k$는 상수이다.)`,
    args: [
      [3, 1],
      [5, 7],
      [-2, -14],
      [4, 5],
      [-1, -2],
    ] as [h: number, c: number][],
    make(h: number, c: number) {
      const q = tri(1, -2 * h, c);
      const m = h * h - c;
      const [a, b] = around(h, 2 * m);
      const w = h * (h * h - 2 * m);
      const plain = Number.isInteger(Math.sqrt(2 * m));
      const product = plain
        ? chainOf([Number(a), h, Number(b)])
        : `${h}\\times (${a})(${b})`;
      const between = plain ? "" : `=${h}\\times (${h * h}-${2 * m})`;
      return {
        branch: plain ? "세 실근이 모두 정수" : "두 실근이 무리수",
        slots: [q],
        answer: `$${w}$`,
        steps: [
          `$k<0$이면 실근이 없고 $k=0$이면 실근은 많아야 두 개이므로 $k>0$이다. 이때 $${q}=k$ 또는 $${q}=-k$에서 $${squareOf(h)}=${m}+k$ 또는 $${squareOf(h)}=${m}-k$이다.`,
          `앞의 식에서는 우변이 양수이므로 서로 다른 두 실근이 나온다. 실근이 모두 세 개이려면 뒤의 식에서 실근이 하나만 나와야 하므로 $${m}-k=0$, 즉 $k=${m}$이다.`,
          `뒤의 식에서 $x=${h}$이고, 앞의 식 $${squareOf(h)}=${2 * m}$에서 ${x([a, b])}이다.`,
          `따라서 세 실근의 곱은 $${product}${between}=${w}$이다.`,
        ],
      };
    },
    check([f]) {
      const { k, r } = only(
        counts(`|${f}|=k`, -5, 60).filter((v) => v.size === 3),
      );
      return res(productOf(r.kept), [
        eq("k", k),
        ...r.kept.map((z) => eq("x", z)),
      ]);
    },
  }),
  spec({
    key: "constant-with-infinitely-many-solutions",
    format: "서술형",
    difficulty: "심화중",
    title: "두 절댓값의 합의 방정식에서 해가 무수히 많은 상수",
    ability: "understanding",
    plan: "세 범위에서 좌변을 정리하여 일정한 값이 되는 범위를 찾고 그 값의 배수로 다시 푼다.",
    why: "해가 무수히 많다는 말을 어떤 범위에서 좌변이 일정하다는 뜻으로 바꾸어 읽어야 한다.",
    concepts: [1, 2, 5],
    pre: [ABS.absolute, ABS.sign, "m1-03-07-c5"],
    prompt: `방정식 $|x@|+|x@|=k$의 해가 무수히 많도록 하는 상수 $k$의 값을 $m$이라 할 때, $m$의 값과 방정식 $|x@|+|x@|=@m$의 모든 해를 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 5, 2],
      [-2, 4, 2],
      [-1, 2, 3],
      [-7, -3, 2],
      [3, 5, 4],
    ] as [p: number, q: number, N: number][],
    make(p: number, q: number, N: number) {
      const [S, d] = [p + q, q - p];
      const [s, t] = [sgn(-p), sgn(-q)];
      const [lo, hi] = [(S - N * d) / 2, (S + N * d) / 2];
      const [L, H] = [line(-2, S), line(2, -S)];
      return {
        branch: p * q > 0 ? "두 경계의 부호가 같음" : "두 경계의 부호가 다름",
        slots: [s, t, s, t, N],
        answer: `$m=${d}$, 해는 ${x([lo, hi])}`,
        steps: [
          `$x<${p}$일 때 좌변은 $${L}$이고 $x\\geq ${q}$일 때 좌변은 $${H}$이다. 두 범위에서는 일차방정식이 되므로 해가 각각 많아야 하나이다.`,
          [
            `$${p}\\leq x<${q}$일 때 좌변은 $(${line(1, -p)})+(${line(-1, q)})=${d}$로 일정하다.`,
            `두 경계 사이에서 절댓값 기호는 없앴으나 좌변이 일정함을 보이지 못했다.`,
            `좌변을 수직선 위의 두 점까지의 거리의 합으로 보고 설명해도 된다.`,
            `두 식이 모두 양수라고 보고 절댓값 기호를 없앴다.`,
          ],
          [
            `따라서 해가 무수히 많은 것은 $k=${d}$일 때이고 $m=${d}$이다.`,
            `해가 무수히 많을 조건은 말했으나 상수의 값을 잘못 구했다.`,
            `좌변이 일정함을 보인 범위에서 $x=${p}$를 넣어 그 값을 구해도 된다.`,
            `한 범위에서만 해를 구하고 상수를 정했다.`,
          ],
          `방정식의 우변은 $${N}\\times ${d}=${N * d}$이다. 이 값은 $${d}$가 아니므로 $${p}\\leq x<${q}$에는 해가 없다.`,
          [
            `$x<${p}$일 때 $${L}=${N * d}$에서 $x=${lo}$이고, 이 값은 $x<${p}$를 만족한다.`,
            `경계보다 작은 범위에서 해를 구했으나 그 범위에 드는지 확인하지 않았다.`,
            `작은 경계에서 왼쪽으로 떨어진 거리로 구해도 된다.`,
            `절댓값 안의 두 식이 모두 음수인데 부호를 바꾸지 않았다.`,
          ],
          [
            `$x\\geq ${q}$일 때 $${H}=${N * d}$에서 $x=${hi}$이고, 이 값은 $x\\geq ${q}$를 만족한다.`,
            `경계 이상인 범위에서 해를 구했으나 그 범위에 드는지 확인하지 않았다.`,
            `두 해가 두 경계의 가운데에서 같은 거리에 있음을 이용해도 된다.`,
            `상수항을 이항할 때 부호를 바꾸지 않았다.`,
          ],
          `따라서 $m=${d}$이고, 모든 해는 ${x([lo, hi])}이다.`,
        ],
      };
    },
    check([s1, t1, s2, t2, N]) {
      alike(s1, s2);
      alike(t1, t2);
      const left = `|x${s1}|+|x${t1}|`;
      const m = only(
        counts(`${left}=k`, 0, 60).filter((v) => v.size === Infinity),
      ).k;
      const r = rootsOf(`${left}=${int(E(N)) * m}`);
      need(r.kept.length === 2);
      const [lo, hi] = r.kept;
      return res(
        `$m=${m}$, 해는 ${orX(r.kept)}`,
        n(m),
        eq("m", m),
        eq("x", lo),
        eq("x", hi),
      );
    },
  }),
  spec({
    key: "hidden-square-substitution",
    format: "서술형",
    difficulty: "심화중",
    title: "숨은 제곱을 치환하여 정하는 세 실근과 상수",
    ability: "reasoning",
    plan: "절댓값 안의 식의 제곱을 만들어 치환하고 치환한 문자의 두 값이 0과 양수이어야 함을 밝힌다.",
    why: "치환할 제곱을 스스로 만들고, 실근이 세 개라는 조건을 치환한 문자의 두 값의 조건으로 옮겨 상수를 정해야 한다.",
    concepts: [3, 4],
    pre: [ABS.absolute, ABS.squareSum, ABS.factor],
    prompt: `방정식 $@|x@|+k=0$이 서로 다른 세 실근을 갖도록 하는 상수 $k$의 값과 그때의 세 실근을 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 2],
      [-2, 5],
      [1, 7],
      [-4, 3],
      [5, 6],
    ] as [p: number, u: number][],
    make(p: number, u: number) {
      const inner = `x${sgn(-p)}`;
      const front = tri(1, -2 * p, 0);
      const k = p * p;
      const all = [p - u, p, p + u];
      return {
        branch:
          p > 0 ? "절댓값 안의 상수항이 음수" : "절댓값 안의 상수항이 양수",
        slots: [`${front}${lead(-u)}`, sgn(-p)],
        answer: `$k=${k}$, 세 실근은 ${cells(all)}`,
        steps: [
          `절댓값 안의 식을 제곱하면 $(${inner})^2=${tri(1, -2 * p, k)}$이므로 $${front}=(${inner})^2-${k}$이다.`,
          [
            `$|${inner}|=t$라 하면 $t$는 $0$ 이상이고, 주어진 방정식은 $t^2${lead(-u)}t+k-${k}=0$이다.`,
            `절댓값 안의 식의 제곱은 만들었으나 $t$에 대한 식으로 바르게 정리하지 못했다.`,
            `$x\\geq ${p}$일 때와 $x<${p}$일 때로 나누어 두 이차방정식을 세워도 된다.`,
            `제곱을 만들면서 더한 수를 다시 빼지 않았다.`,
          ],
          `$t$의 값 하나에 대하여 $x$의 값은 $t$가 양수이면 두 개, $t=0$이면 한 개이고, $t$가 음수이면 없다. $t$의 값은 많아야 두 개이므로 실근이 세 개이려면 $t$의 값 하나는 $0$이고 다른 하나는 양수이어야 한다.`,
          [
            `$t=0$을 넣으면 $k-${k}=0$이므로 $k=${k}$이다.`,
            `$t$의 값 하나가 $0$이어야 함은 밝혔으나 $k$의 값을 잘못 구했다.`,
            `실근이 세 개이려면 $x=${p}$가 근이어야 함을 밝히고 주어진 방정식에 $x=${p}$를 넣어도 된다.`,
            `$t=0$일 때에도 $x$의 값이 두 개라고 보았다.`,
          ],
          [
            `이때 $t^2${lead(-u)}t=0$, 즉 $t(t-${u})=0$이므로 $t=0$ 또는 $t=${u}$이고, $${u}$는 양수이므로 조건에 맞는다.`,
            `$t$에 대한 이차방정식의 두 근 가운데 하나만 바르게 구했다.`,
            `근의 공식으로 $t$의 값을 구해도 된다.`,
            `양변을 $t$로 나누어 $t=0$을 빠뜨렸다.`,
          ],
          [
            `$|${inner}|=0$에서 $x=${p}$이고, $|${inner}|=${u}$에서 ${x([p - u, p + u])}이다.`,
            `$t$의 두 값 가운데 하나에서만 $x$의 값을 바르게 구했다.`,
            `$(${inner})^2=t^2$에서 제곱근을 구해도 된다.`,
            `$${inner}$의 값이 음수인 경우를 빠뜨렸다.`,
          ],
          `따라서 $k=${k}$이고, 세 실근은 ${cells(all)}이다.`,
        ],
      };
    },
    check([f, s]) {
      const { k, r } = only(
        counts(`${f}|x${s}|+k=0`, -40, 60).filter((v) => v.size === 3),
      );
      // x=p+t로 놓고 t가 0 이상일 때의 식을 다시 세운다.
      const p = minus(E("0"), E(`0${s}`));
      const g = at(E(`${f}(x${s})+k`), plus(E("t"), p));
      const ts = quadRoots(put(g, "k", k), "t");
      need(ts.length === 2);
      return res(
        `$k=${k}$, 세 실근은 ${writeAll(r.kept)}`,
        g,
        eq("k", k),
        ts.map((z) => eq("t", z)),
        r.kept.map((z) => eq("x", z)),
      );
    },
  }),

  /* ── 심화상 ── */
  spec({
    key: "integer-constants-with-four-roots-after-substitution",
    format: "객관식",
    difficulty: "심화상",
    title: "숨은 제곱을 치환한 방정식이 네 실근을 갖는 정수",
    ability: "reasoning",
    plan: "치환한 방정식이 서로 다른 두 양수를 근으로 가질 조건을 완전제곱식에서 구한다.",
    why: "숨은 제곱을 만들고, 네 실근의 조건을 치환한 문자의 두 양수 조건으로 옮기고, 두 부등식을 함께 풀어야 한다.",
    concepts: [4, 5],
    pre: [ABS.absolute, ABS.completing, ABS.inequality],
    prompt: `방정식 $@|x@|+k=0$이 서로 다른 네 실근을 갖도록 하는 모든 정수 $k$의 값의 합은?`,
    args: [
      [1, 2, 0],
      [-2, 2, 3],
      [3, 2, 1],
      [-1, 3, 4],
      [2, 3, 2],
    ] as [p: number, h: number, under: number][],
    make(p: number, h: number, under: number) {
      const inner = `x${sgn(-p)}`;
      const front = tri(1, -2 * p, 0);
      const [low, high] = [p * p, p * p + h * h];
      const ks = Array.from({ length: h * h - 1 }, (_, i) => low + 1 + i);
      const w = sum(ks);
      return {
        branch:
          p > 0 ? "절댓값 안의 상수항이 음수" : "절댓값 안의 상수항이 양수",
        slots: [`${front}${sgn(-2 * h)}`, sgn(-p)],
        answer: `$${w}$`,
        steps: [
          `$${front}=(${inner})^2-${low}$이므로 $|${inner}|=t$라 하면 $t^2-${2 * h}t+k-${low}=0$, 즉 $(t-${h})^2=${high}-k$이다.`,
          `$t$가 양수이면 $x$의 값은 두 개, $t=0$이면 한 개, $t$가 음수이면 없다. 따라서 네 실근을 가지려면 $t$의 값이 서로 다른 두 양수이어야 한다.`,
          `$t$의 값이 두 개이려면 $${high}-k>0$이고, 이때 두 값은 $${h}-\\sqrt{${high}-k}$, $${h}+\\sqrt{${high}-k}$이다. 작은 값이 양수이려면 $\\sqrt{${high}-k}<${h}$, 즉 $${high}-k<${h * h}$이어야 한다.`,
          `두 조건은 각각 $k<${high}$, $k>${low}$이고, 두 조건을 모두 만족하는 $k$의 값의 범위는 $${low}<k<${high}$이다. 따라서 정수 $k$의 값의 합은 $${ks.length > 4 ? `${ks[0]}+${ks[1]}+\\cdots+${ks.at(-1)}` : ks.join("+")}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [w + low, "치환한 값에 0이 있는 경우까지 넣었다."],
            [w + high, "치환한 값이 하나뿐인 경우까지 넣었다."],
            [
              sum(ks.map((k) => k - low)),
              "제곱을 만들며 더한 수를 빼지 않았다.",
            ],
            [w - ks[0], "가장 작은 정수를 빠뜨렸다."],
            [w - ks.at(-1)!, "가장 큰 정수를 빠뜨렸다."],
          ],
          under,
        ),
      };
    },
    check([f, s]) {
      const all = counts(`${f}|x${s}|+k=0`, -40, 60);
      const good = all.filter((v) => v.size === 4).map((v) => v.k);
      need(good.length > 0 && good.length === good.at(-1)! - good[0] + 1);
      return res(
        good.reduce((a, b) => a + b, 0),
        [n(only(all.filter((v) => v.size === 3)).k), n(good.at(-1)! + 1)],
      );
    },
  }),
  spec({
    key: "all-four-roots-integers",
    format: "객관식",
    difficulty: "심화상",
    title: "네 실근이 모두 정수가 되게 하는 자연수",
    ability: "problem_solving",
    plan: "두 완전제곱식의 우변을 제곱수로 놓고 두 제곱수의 합이 일정함을 이용해 모두 찾는다.",
    why: "정수 조건을 두 제곱수의 조건으로 바꾸고, 제곱수가 놓이는 범위를 좁혀 빠짐없이 조사해야 한다.",
    concepts: [3, 5],
    pre: [ABS.absolute, ABS.completing, ABS.squareNumber],
    prompt: `방정식 $|@|=n$이 서로 다른 네 실근을 갖고 그 네 실근이 모두 정수가 되도록 하는 모든 자연수 $n$의 값의 합은?`,
    args: [
      [1, -24, 1],
      [2, -61, 3],
      [-3, -76, 2],
      [1, -49, 0],
      [-2, -121, 4],
    ] as [h: number, c: number, under: number][],
    make(h: number, c: number, under: number) {
      const q = tri(1, -2 * h, c);
      const m = h * h - c;
      const root = (v: number) => Number.isInteger(Math.sqrt(v));
      const big = Array.from({ length: 2 * m }, (_, i) => i).filter(
        (v) => v > m && root(v),
      );
      const hit = big.filter((v) => root(2 * m - v));
      const ns = asc(hit.map((v) => v - m));
      const w = sum(ns);
      return {
        branch:
          ns.length > 1
            ? "조건에 맞는 자연수가 둘"
            : "조건에 맞는 자연수가 하나",
        slots: [q],
        answer: `$${w}$`,
        steps: [
          `$${q}=n$ 또는 $${q}=-n$에서 $${squareOf(h)}=${m}+n$ 또는 $${squareOf(h)}=${m}-n$이다. 네 실근이 서로 다르려면 $${m}-n>0$이다.`,
          `$x$가 정수이면 $x${sgn(-h)}$도 정수이므로 두 우변은 모두 제곱수이다. 두 자연수 $a$, $b$에 대하여 $${m}+n=a^2$, $${m}-n=b^2$이라 하면 $a^2+b^2=${2 * m}$이다.`,
          `$n$이 양수이므로 $a^2$은 $${m}$보다 크고, $b^2$이 양수이므로 $a^2$은 $${2 * m}$보다 작다. 이 범위의 제곱수 $${big.join(", ")}$에 대하여 $b^2=${2 * m}-a^2$의 값은 차례로 $${big.map((v) => 2 * m - v).join(", ")}$이다.`,
          `이 가운데 제곱수인 것은 ${cells(hit.map((v) => 2 * m - v))}${hit.length > 1 ? "이고" : "뿐이고"}, $n=${m}-b^2$이므로 ${ns.length > 1 ? "$n$의 값은 " + cells(ns) + `이다. 따라서 구하는 합은 $${ns.join("+")}=${w}$이다.` : `$n=${ns[0]}$ 하나이다. 따라서 구하는 합은 $${w}$이다.`}`,
        ],
        wrong: split(
          w,
          [
            [
              ns.length > 1 ? ns[0] : w + m,
              ns.length > 1
                ? "두 제곱수의 쌍을 하나만 찾았다."
                : "실근이 세 개인 경우의 자연수까지 더했다.",
            ],
            [
              ns.length > 1 ? ns[1] : m,
              ns.length > 1
                ? "작은 쪽의 자연수를 빠뜨렸다."
                : "실근이 세 개인 경우의 자연수를 답했다.",
            ],
            [2 * m, "두 제곱수의 합을 답으로 썼다."],
            [w + 2, "제곱수를 잘못 찾았다."],
            [w - 2, "제곱수의 차를 잘못 계산했다."],
          ],
          under,
        ),
      };
    },
    check([f]) {
      const g = E(f);
      const values = new Map<number, number>();
      for (const v of range(-200, 200)) {
        const y = Math.abs(int(at(g, v)));
        values.set(y, (values.get(y) ?? 0) + 1);
      }
      // 정수를 넣은 값이 네 번 나오는 자연수는 네 실근이 모두 정수인 경우뿐이다.
      const good = [...values]
        .filter(([y, count]) => y > 0 && count === 4)
        .map(([y]) => y)
        .sort((a, b) => a - b);
      need(good.length > 0);
      const { v } = square(g);
      return res(
        good.reduce((a, b) => a + b, 0),
        [
          ...good.flatMap((y) => [n(y), minus(rat(v), n(y))]),
          eq("a^2+b^2", scale(rat(v), 2)),
          centered(g, "n"),
        ],
      );
    },
  }),
  spec({
    key: "recover-coefficients-from-three-roots",
    format: "단답형",
    difficulty: "심화상",
    title: "세 실근으로 되찾는 이차식의 계수와 상수",
    ability: "problem_solving",
    plan: "세 실근이 놓인 모양에서 가운데 근만 중근에서 나온 것임을 밝혀 두 이차식을 세운다.",
    why: "어느 근이 어느 식에서 나왔는지 스스로 정해야 하고, 두 식의 상수항을 견주어 세 상수를 구해야 한다.",
    concepts: [3, 5],
    pre: [ABS.absolute, ABS.completing, ABS.fromRoots, ABS.double],
    prompt: `방정식 $|x^2+ax+b|=c$의 서로 다른 실근이 $@$, $@$, $@$의 세 개뿐일 때, 세 상수 $a$, $b$, $c$에 대하여 $a-b+c$의 값을 구하시오.`,
    args: [
      [5, 4],
      [-1, 2],
      [4, 6],
      [-2, 4],
      [1, 8],
    ] as [h: number, d: number][],
    make(h: number, d: number) {
      const m = (d * d) / 2;
      const [a, b, c] = [-2 * h, h * h - m, m];
      const [r, s] = [h - d, h + d];
      const w = a - b + c;
      return {
        branch: h > 0 ? "중근이 양수" : "중근이 음수",
        slots: [r, h, s],
        answer: `$${w}$`,
        steps: [
          `$x^2+ax+b=c$ 또는 $x^2+ax+b=-c$이다. $c<0$이면 실근이 없고 $c=0$이면 많아야 두 개이므로 $c>0$이다.`,
          `두 식은 좌변이 같으므로 같은 완전제곱식 $\\left(x+\\dfrac{a}{2}\\right)^2$으로 고칠 수 있고, 우변이 $c$인 식의 우변이 더 크다. 실근이 모두 세 개이려면 우변이 큰 식에서 두 실근, 다른 식에서 중근이 나와야 한다.`,
          `두 실근은 중근의 양쪽으로 같은 거리에 있으므로 중근은 가운데 수 $${h}$이고 두 실근은 $${r}$, $${s}$이다.`,
          `따라서 $x^2+ax+b+c=${squareOf(h)}=${tri(1, -2 * h, h * h)}$이고 $x^2+ax+b-c=(x${sgn(-r)})(x${sgn(-s)})=${tri(1, -r - s, r * s)}$이다.`,
          `$x$의 계수에서 $a=${a}$이고, 상수항에서 $b+c=${h * h}$, $b-c=${r * s}$이므로 $b=${b}$, $c=${c}$이다. 그러므로 $a-b+c=${a}-${wrap(b)}+${c}=${w}$이다.`,
        ],
      };
    },
    check(slots) {
      const zs = slots.map((s) => E(s));
      const [f, c] = [E("x^2+ax+b"), E("c")];
      // 세 수에서 절댓값 안의 부호를 모두 정해 보고, 실근이 꼭 이 셋뿐인 것만 남긴다.
      const found = range(0, 7).flatMap((mask) => {
        const rows = zs.map((z, i) =>
          plus(at(f, z), scale(c, (mask >> i) & 1 ? 1 : -1)),
        );
        let got: ReturnType<typeof solve>;
        try {
          got = solve(rows, ["a", "b", "c"]);
        } catch {
          return [];
        }
        const [a, b, k] = got.map(rat);
        const r = solveAbs(readAbs("|x^2+ax+b|=c"), { a, b, c: k });
        return r.kept.length === 3 &&
          zs.every((z) => r.kept.some((w) => same(z, w)))
          ? [[a, b, k]]
          : [];
      });
      const [a, b, k] = only(found);
      return res(plus(minus(a, b), k), [eq("a", a), eq("b", b), eq("c", k)]);
    },
  }),
  spec({
    key: "complex-square-is-negative-real",
    format: "단답형",
    difficulty: "심화상",
    title: "제곱이 음의 실수가 되는 복소수와 절댓값",
    ability: "reasoning",
    plan: "제곱이 음의 실수일 조건을 실수부분과 허수부분의 조건으로 바꾸어 맞지 않는 값을 뺀다.",
    why: "복소수의 조건을 두 식의 조건으로 옮기고, 실수부분의 실근 가운데 허수부분이 0인 것을 가려내야 한다.",
    concepts: [1, 3, 4],
    pre: [ABS.parts, ABS.multiply, ABS.absolute, ABS.factor],
    prompt: `실수 $x$에 대하여 복소수 $z=(x^2@|x|@)+(|x@|@)i$라 할 때, $z^2$이 음의 실수가 되도록 하는 모든 $x$의 값의 곱을 구하시오.`,
    args: [
      [3, 4, 1, 2],
      [1, 5, 2, 3],
      [2, 7, 3, 4],
      [2, 6, -1, 5],
      [2, 4, -1, 3],
    ] as [u: number, v: number, p: number, q: number][],
    make(u: number, v: number, p: number, q: number) {
      const ts = [u, v].filter((t) => t > 0);
      const real = asc(ts.flatMap((t) => [-t, t]));
      const zero = [p - q, p + q];
      const good = real.filter((r) => !zero.includes(r));
      const out = real.filter((r) => zero.includes(r));
      const w = times(good);
      const f = `x^2${lead(-u - v)}|x|${sgn(u * v)}`;
      const g = `|x${sgn(-p)}|${sgn(-q)}`;
      return {
        branch: out.length > 1 ? "두 값을 뺌" : "한 값을 뺌",
        slots: [lead(-u - v), sgn(u * v), sgn(-p), sgn(-q)],
        answer: `$${w}$`,
        steps: [
          `$z$의 실수부분을 $a$, 허수부분을 $b$라 하면 $z^2=(a^2-b^2)+2abi$이다. 이 수가 음의 실수이려면 $ab=0$이고 $a^2<b^2$이어야 한다. $b=0$이면 $a^2<0$이 되어 맞지 않으므로 $a=0$이고 $b$는 $0$이 아니다.`,
          `$a=0$에서 $${f}=0$이고 $x^2=|x|^2$이므로 $(|x|${sgn(-u)})(|x|${sgn(-v)})=0$이다. ${u < 0 ? `$|x|$는 $0$ 이상이므로 $|x|=${v}$이고` : `$|x|=${u}$ 또는 $|x|=${v}$이므로`} $x$의 값은 ${cells(real)}이다.`,
          `$b=0$이 되는 값은 $${g}=0$에서 $x${sgn(-p)}=${-q}$ 또는 $x${sgn(-p)}=${q}$이므로 ${x(zero)}이다.`,
          `$b$가 $0$이 아니어야 하므로 앞에서 구한 값 가운데 ${cells(out)}${out.length > 1 ? "을 모두" : "를"} 뺀다. 남은 ${cells(good)}의 곱은 $${good.length > 1 ? `${chainOf(good)}=` : ""}${w}$이다.`,
        ],
      };
    },
    check([b, c, s, t]) {
      const a = rootsOf(`x^2${b}|x|${c}=0`).kept;
      const zero = rootsOf(`|x${s}|${t}=0`).kept;
      const [B, C, S, T] = [`0${b}x`, `0${c}`, `0${s}`, `0${t}`].map((v) =>
        int(at(E(v), 1)),
      );
      // 두 부분의 조건을 쓰지 않고, 제곱한 수의 두 부분을 직접 계산하여 음의 실수인지 본다.
      const good = a.filter((z) => {
        const v = size(z);
        const re = v * v + B * Math.abs(v) + C;
        const im = Math.abs(v + S) + T;
        return Math.abs(2 * re * im) < 1e-9 && re * re - im * im < -1e-9;
      });
      need(good.length > 0 && good.length < a.length);
      return res(productOf(good), [...a, ...zero.map((z) => eq("x", z))]);
    },
  }),
  spec({
    key: "constant-range-for-two-positive-solutions",
    format: "서술형",
    difficulty: "심화상",
    title: "서로 다른 두 양의 실근을 갖는 상수의 범위",
    ability: "reasoning",
    plan: "두 범위의 해를 상수로 나타내어 범위에 맞을 조건과 양수일 조건을 함께 푼다.",
    why: "해가 놓이는 범위의 조건과 두 해의 부호 조건을 각각 부등식으로 옮긴 다음 하나로 모아야 한다.",
    concepts: [1, 2, 5],
    pre: [ABS.absolute, ABS.linear, ABS.inequality],
    prompt: `방정식 $@|x@|=@+k$가 서로 다른 두 양의 실근을 갖도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 3, 1],
      [3, 1, -2],
      [3, 4, 2],
      [4, 2, -3],
      [3, 2, 1],
    ] as [M: number, p: number, N: number][],
    make(M: number, p: number, N: number) {
      const [Np, Mp] = [N * p, M * p];
      const g = line(N, 0);
      const part = (top: string, d: number) =>
        d === 1 ? top : `\\dfrac{${top}}{${d}}`;
      const [hi, lo] = [part(`k+${Mp}`, M - N), part(`${Mp}-k`, M + N)];
      return {
        branch:
          N > 0 ? "우변의 일차항의 계수가 양수" : "우변의 일차항의 계수가 음수",
        slots: [M, sgn(-p), g],
        answer: `$${-Np}<k<${Mp}$`,
        steps: [
          [
            `$x\\geq ${p}$일 때 $${line(M, -Mp)}=${g}+k$에서 $x=${hi}$이다.`,
            `$x\\geq ${p}$일 때의 일차방정식은 세웠으나 해를 $k$의 식으로 바르게 나타내지 못했다.`,
            `$x${sgn(-p)}=t$라 하고 $t$에 대한 방정식으로 바꾸어 풀어도 된다.`,
            `괄호를 풀 때 상수항에 $${M}$을 곱하지 않았다.`,
          ],
          [
            `이 값이 $${p}$ 이상이려면 $k+${Mp}\\geq ${(M - N) * p}$, 즉 $k\\geq ${-Np}$이어야 한다.`,
            `구한 해가 놓여야 하는 범위는 부등식으로 옮겼으나 $k$의 범위를 잘못 구했다.`,
            `$x=${p}$를 넣은 양변의 값을 견주어 설명해도 된다.`,
            `구한 해가 $x\\geq ${p}$를 만족하는지 살피지 않았다.`,
          ],
          [
            `$x<${p}$일 때 $${line(-M, Mp)}=${g}+k$에서 $x=${lo}$이다.`,
            `$x<${p}$일 때의 일차방정식은 세웠으나 해를 $k$의 식으로 바르게 나타내지 못했다.`,
            `우변을 이항하여 $x$의 계수를 먼저 정리해도 된다.`,
            `절댓값 기호를 없앨 때 부호를 바꾸지 않았다.`,
          ],
          [
            `이 값이 $${p}$보다 작으려면 $${Mp}-k<${(M + N) * p}$, 즉 $k>${-Np}$이어야 한다.`,
            `두 번째 해가 놓여야 하는 범위는 부등식으로 옮겼으나 $k$의 범위를 잘못 구했다.`,
            `$${p}$에서 이 값을 뺀 수가 양수일 조건으로 구해도 된다.`,
            `양변에 음수를 곱할 때 부등호의 방향을 바꾸지 않았다.`,
          ],
          `두 범위에서 해가 하나씩 나와야 하므로 $k\\geq ${-Np}$, $k>${-Np}$의 두 조건을 모두 만족하는 $k$를 구하면 $k>${-Np}$이다. 이때 $x\\geq ${p}$에서 나온 해는 양수이다.`,
          [
            `$x<${p}$에서 나온 해도 양수이려면 $${Mp}-k>0$, 즉 $k<${Mp}$이어야 한다.`,
            `작은 해도 양수이어야 함은 말했으나 $k$의 범위를 잘못 구했다.`,
            `$x=0$을 넣었을 때 좌변이 우변보다 커야 함을 이용해도 된다.`,
            `두 해가 있다는 조건만 구하고 부호를 확인하지 않았다.`,
          ],
          `따라서 $k>${-Np}$, $k<${Mp}$의 두 조건을 모두 만족하는 $k$의 값의 범위는 $${-Np}<k<${Mp}$이다.`,
        ],
      };
    },
    check([M, s, g]) {
      const text = `${M}|x${s}|=${g}+k`;
      const read = readAbs(text);
      const good = range(-160, 160).filter((v) => {
        const r = solveAbs(read, { k: n(v, 4) });
        return r.kept.length === 2 && r.kept.every((z) => size(z) > 0);
      });
      need(good.length === good.at(-1)! - good[0] + 1);
      const [lo, hi] = [(good[0] - 1) / 4, (good.at(-1)! + 1) / 4];
      // 부호를 정한 두 일차방정식의 해를 k의 식으로 구한다.
      const [one, two] = [1, -1].map((e) => {
        const f = put(read.f, "P", scale(read.insides[0], e));
        const a = val(coef(f, "x", 1));
        return mult(put(f, "x", 0), rat(frac(-1).div(a)));
      });
      return res(
        `$${lo}<k<${hi}$`,
        eq("x", one),
        n(lo),
        eq("x", two),
        n(lo),
        n(hi),
      );
    },
  }),
  spec({
    key: "three-roots-with-common-factor",
    format: "서술형",
    difficulty: "심화상",
    title: "양변에 미지수가 곱해진 방정식의 세 실근",
    ability: "problem_solving",
    plan: "우변의 부호로 미지수의 범위를 좁히고 0인 근을 따로 구한 뒤 양변을 미지수로 나눈다.",
    why: "미지수가 0인 경우를 갈라야 하고, 남은 두 근이 모두 양수일 조건으로 상수의 개수를 정해야 한다.",
    concepts: [2, 3, 5],
    pre: [ABS.absolute, ABS.sign, "m1-03-05-c5", ABS.naturals],
    prompt: `방정식 $|x^2@x|=@x$가 서로 다른 세 실근을 갖도록 하는 자연수 $k$의 개수와 그때의 세 실근의 합을 구하고, 그 과정을 서술하시오.`,
    args: [
      [7, 1],
      [9, 2],
      [10, 3],
      [5, 1],
      [12, 2],
    ] as [p: number, m: number][],
    make(p: number, m: number) {
      const kk = m === 1 ? "k" : `${m}k`;
      const count = Math.ceil(p / m) - 1;
      return {
        branch: m === 1 ? "우변의 계수가 $k$" : "우변의 계수가 $k$의 배수",
        slots: [sgn(-p), kk],
        answer: `$k$의 개수는 $${count}$, 세 실근의 합은 $${2 * p}$`,
        steps: [
          `좌변은 $0$ 이상이고 $${kk}$는 양수이므로 $x\\geq 0$이다.`,
          [
            `$x=0$을 넣으면 양변이 모두 $0$이므로 $x=0$은 $k$의 값과 관계없이 근이다.`,
            `$x=0$이 근이라고만 쓰고 $k$의 값과 관계없이 근이 되는 까닭을 적지 않았다.`,
            `두 식 $x^2${sgn(-p)}x=${kk}x$, $x^2${sgn(-p)}x=-${kk}x$를 $x$로 묶어 인수분해해도 된다.`,
            `양변을 $x$로 나누면서 $x=0$인 경우를 빠뜨렸다.`,
          ],
          `$x>0$일 때 $|x^2${sgn(-p)}x|=x|x${sgn(-p)}|$이므로 양변을 $x$로 나누면 $|x${sgn(-p)}|=${kk}$이다.`,
          [
            `따라서 $x=${p}+${kk}$ 또는 $x=${p}-${kk}$이다.`,
            `절댓값을 풀어 두 값 가운데 하나만 구했다.`,
            `$x\\geq ${p}$일 때와 $0<x<${p}$일 때로 나누어 풀어도 된다.`,
            `$x${sgn(-p)}$이 음수인 경우를 빠뜨렸다.`,
          ],
          [
            `$k>0$이므로 $${p}+${kk}$와 $${p}-${kk}$는 서로 다르고, $${p}+${kk}$는 양수이다. 따라서 $0$과 다른 두 실근이 더 있으려면 $${p}-${kk}>0$이어야 하고, 이때 세 실근은 서로 다르다. 이를 만족하는 자연수 $k$는 $1$부터 $${count}$까지 $${count}$개이다.`,
            `남은 값이 양수이어야 함은 부등식으로 나타냈으나 자연수의 개수를 잘못 세었다.`,
            `$k$에 자연수를 차례로 넣어 확인해도 된다.`,
            `$${p}-${kk}$가 $0$ 이하일 때에도 근으로 세었다.`,
          ],
          [
            `이때 세 실근의 합은 $0+(${p}+${kk})+(${p}-${kk})=${2 * p}$로 $k$의 값과 관계없이 일정하다.`,
            `세 실근을 더하는 식은 세웠으나 합을 잘못 계산했다.`,
            `$k=1$일 때의 세 실근을 더한 값을 구하고 다른 $k$에서도 같음을 확인해도 된다.`,
            `$k$의 값마다 합이 달라진다고 보았다.`,
          ],
        ],
      };
    },
    check([s, m]) {
      const text = `|x^2${s}x|=${m}x`;
      const all = counts(text, 1, 40).filter((v) => v.size === 3);
      const totals = all.map((v) => sumOf(v.r.kept));
      need(all.length > 0 && totals.every((t) => same(t, totals[0])));
      const p = minus(E("0"), E(`0${s}`));
      return res(
        `$k$의 개수는 $${all.length}$, 세 실근의 합은 $${int(totals[0])}$`,
        eq("x", 0),
        [eq("x", plus(p, E(m))), eq("x", minus(p, E(m)))],
        n(all.length),
        totals[0],
      );
    },
  }),
];
