/**
 * HC10216 삼차방정식의 근의 조건 — 심화중. 경우가 셋 이상이거나, 근의 자리와 근 사이의 관계를 함께 따진다.
 */
import { need, put, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows } from "../counting/kit";
import { strictPlaced, tm } from "../cubics/kit";
import { fx, kFactor } from "./c16a";
import {
  atK,
  fixedRoot,
  integerRoots,
  kindAt,
  kindAtAny,
  n,
  rat,
  rootsNum,
  sideOf,
} from "./check";
import { PRE, ints, kexpand, kpoly, lin, sgn, sumT, type L } from "./kit";

const ONE: L = [1, 0];
const K: L = [0, 1];
const mkT = (m: number) => (m === 1 ? "k" : `${m}k`);

export const middle16: readonly HighSpec[] = [
  /* ── 심화중 · 객관식 ── */
  spec({
    key: "sum-of-all-values-of-the-sum-of-distinct-real-roots",
    format: "객관식",
    difficulty: "심화중",
    title: "서로 다른 실근의 합이 가질 수 있는 값의 합",
    ability: "reasoning",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 이차식의 판별식의 부호와 일차식의 근이 이차식의 근이 되는 경우로 k를 넷으로 나누고, 경우마다 서로 다른 실근을 모두 적어 그 합을 구한다.",
    why: "판별식이 양수인 경우 안에서 공유근인 값을 따로 떼어 네 경우를 만들고, 경우마다 서로 다른 실근만 더해야 한다.",
    concepts: [1, 2, 3, 4],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.disc],
    prompt: `실수 $k$에 대하여 삼차방정식 $@=0$의 서로 다른 실근의 합을 $S(k)$라 할 때, $S(k)$의 값이 될 수 있는 모든 수의 합은?`,
    args: [
      [-1, 2, 3],
      [3, 2, 4],
      [1, -3, 0],
      [-3, 4, 4],
      [2, -5, 1],
    ] as [a: number, b: number, place: number][],
    make(a: number, b: number, place: number) {
      const v2 = b * b;
      const shared = 2 * a * b - a * a;
      const cs = kexpand(a, [ONE, [-2 * b, 0], K]);
      const { find, divide } = kFactor(cs, a);
      const vals = [a + 2 * b, 2 * b, a + b, a];
      const v = vals.reduce((u, w) => u + w, 0);
      const bx = b > 0 ? `-${2 * b}x` : `+${-2 * b}x`;
      return {
        branch:
          b > 0 ? "이차식의 두 근의 합이 양수" : "이차식의 두 근의 합이 음수",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            [
              v - 2 * b,
              `$x=${a}$가 이차방정식의 근이 되는 $k=${shared}$의 경우를 빠뜨렸다.`,
            ],
            [
              v - (a + b),
              `이차방정식이 중근을 갖는 $k=${v2}$의 경우를 빠뜨렸다.`,
            ],
            [
              v - a,
              `허근을 갖는 경우를 빠뜨려 $S(k)=${a}$인 값을 넣지 않았다.`,
            ],
            [
              2 * a + 2 * b,
              `중근을 두 번 더한 실근의 합을 구하여 $S(k)$가 $${a + 2 * b}$, $${a}$의 두 값만 된다고 보았다.`,
            ],
            [
              a + 2 * b,
              `허근까지 더한 세 근의 합을 구하여 $S(k)$의 값은 늘 $${a + 2 * b}$뿐이라고 보았다.`,
            ],
          ],
          place,
        ),
        steps: [
          `${find} ${divide}`,
          `이차방정식 $x^2${bx}+k=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=${v2}-k$이고, $x=${a}$가 이 이차방정식의 근이 되는 것은 $${a * a}${sgn(-2 * a * b)}+k=0$, 곧 $k=${shared}$일 때이다.`,
          `$k<${v2}$이고 $k\\ne ${shared}$이면 서로 다른 실근은 $x=${a}$와 이차방정식의 두 근이고, 두 근의 합은 $${2 * b}$이므로 $S(k)=${a + 2 * b}$이다. $k=${shared}$이면 근은 $x=${a}$(중근)과 $x=${2 * b - a}$이므로 $S(k)=${2 * b}$이다.`,
          `$k=${v2}$이면 근은 $x=${a}$와 중근 $x=${b}$이므로 $S(k)=${a + b}$이고, $k>${v2}$이면 실근은 $x=${a}$뿐이므로 $S(k)=${a}$이다.`,
          `따라서 $S(k)$의 값이 될 수 있는 수는 ${vals.map((w) => `$${w}$`).join(", ")}이고, 그 합은 $${sumT(vals)}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const r = fixedRoot(f);
      const seen = new Set<number>();
      for (const j of ints(-160, 160)) {
        const roots = rootsNum(atK(f, j / 4), r);
        const kind = kindAt(f, j, 4);
        if (!roots) {
          seen.add(r);
          continue;
        }
        const distinct = [
          ...new Set(roots.map((x) => Math.round(x * 1e9) / 1e9)),
        ];
        if (distinct.length !== kind.distinct)
          throw Error("근의 수가 맞지 않습니다.");
        seen.add(Math.round(distinct.reduce((u, w) => u + w, 0) * 1e6) / 1e6);
      }
      return res(
        [...seen].reduce((u, w) => u + w, 0),
        [n(r)],
      );
    },
  }),
  spec({
    key: "number-of-natural-pairs-for-two-distinct-real-roots-excluding-triple-root",
    format: "객관식",
    difficulty: "심화중",
    title: "서로 다른 실근이 두 개가 되게 하는 두 자연수의 순서쌍의 개수",
    ability: "understanding",
    plan: "서로 다른 실근이 두 개가 되는 길을 이차식의 판별식이 0인 경우와 일차식의 근이 이차식의 근이 되는 경우로 나누어 순서쌍을 각각 세고, 두 경우에 모두 드는 순서쌍에서는 삼중근이 되어 서로 다른 실근이 하나뿐임을 확인하여 두 경우에서 모두 뺀다.",
    why: "두 경우를 따로 세는 데에 더해, 두 경우가 겹치는 순서쌍은 한 번 빼는 것이 아니라 삼중근이라 조건을 만족하지 않으므로 아예 빼야 하고, 그 순서쌍이 범위 안에 있는지도 따져야 한다.",
    concepts: [1, 2, 4],
    pre: [PRE.disc, PRE.zeroProduct],
    prompt: `$@$ 이하의 두 자연수 $m$, $n$에 대하여 삼차방정식 $@=0$의 서로 다른 실근의 개수가 $2$가 되도록 하는 순서쌍 $(m,\\ n)$의 개수는?`,
    args: [
      [1, 10, 1],
      [2, 24, 0],
      [3, 20, 3],
      [5, 15, 2],
      [2, 35, 1],
    ] as [a: number, M: number, place: number][],
    make(a: number, M: number, place: number) {
      const ds = ints(1, M).filter((m) => m % 2 === 0 && (m * m) / 4 <= M);
      const ss = ints(a + 1, M).filter((m) => a * (m - a) <= M);
      const t = 2 * a <= M && a * a <= M ? 1 : 0;
      const v = ds.length + ss.length - 2 * t;
      const plusA = ints(1, M).filter((m) => a * (m + a) <= M).length;
      const odd = ints(1, M).filter((m) => (m * m) / 4 <= M).length;
      const rule = a === 1 ? "m-1" : `${a}(m-${a})`;
      return {
        branch: t ? "삼중근의 순서쌍이 범위 안" : "삼중근의 순서쌍이 범위 밖",
        slots: [`${M}`, `${lin(a)}(x^2-mx+n)`],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            t
              ? [
                  v + 1,
                  `두 경우에 모두 드는 $(${2 * a},\\ ${a * a})$을 겹친 것으로만 보아 한 번만 빼고 남겼다.`,
                ]
              : [
                  v - 1,
                  `두 경우에 모두 드는 순서쌍이 범위 안에 없는데도 하나를 뺐다.`,
                ],
            [
              ds.length + ss.length,
              `두 경우의 순서쌍을 모두 더하기만 하고 겹치는 순서쌍을 따지지 않았다.`,
            ],
            [
              ss.length - t,
              `${t ? "삼중근이 되는 순서쌍은 뺐으나 " : ""}$x=${a}$가 이차방정식의 근이 되는 경우만 세고 판별식이 $0$인 경우를 빠뜨렸다.`,
            ],
            [
              ds.length - t,
              `${t ? "삼중근이 되는 순서쌍은 뺐으나 " : ""}판별식이 $0$인 경우만 세고 $x=${a}$가 이차방정식의 근이 되는 경우를 빠뜨렸다.`,
            ],
            [
              ds.length + plusA,
              `$x=${a}$를 넣은 식에서 $${a * a}$을 이항할 때 부호를 바꾸지 않아 $n=${a === 1 ? "" : a}m+${a * a}$로 세었다.`,
            ],
            [
              odd + ss.length - 2 * t,
              `${t ? "삼중근이 되는 순서쌍은 두 경우에서 뺐으나 " : ""}$n=\\dfrac{m^2}{4}$에서 $m$이 홀수일 때도 순서쌍으로 세었다.`,
            ],
            [
              ds.length + (M - a) - 2 * t,
              `${t ? "삼중근이 되는 순서쌍은 두 경우에서 뺐으나 " : ""}$n=${rule}$에서 $n\\le ${M}$을 확인하지 않고 $${a + 1}\\le m\\le ${M}$을 모두 세었다.`,
            ],
          ].filter(([w]) => w !== v) as [number, string][],
          place,
        ),
        steps: [
          `주어진 방정식의 근은 $x=${a}$와 이차방정식 $x^2-mx+n=0$의 두 근이다. 서로 다른 실근이 두 개이려면 이 이차방정식이 $${a}$가 아닌 중근을 갖거나, $x=${a}$를 근으로 갖고 다른 근이 $${a}$가 아니어야 한다.`,
          `이차방정식의 판별식을 $D$라 하면 $D=m^2-4n=0$에서 $n=\\dfrac{m^2}{4}$이다. $n$이 $${M}$ 이하의 자연수이려면 $m$은 짝수이고, 순서쌍은 ${ds.map((m) => `$(${m},\\ ${(m * m) / 4})$`).join(", ")}의 $${ds.length}$개이다. 이때 중근은 $x=\\dfrac{m}{2}$이다.`,
          `$x=${a}$가 이차방정식의 근이면 $${a * a}-${a === 1 ? "" : a}m+n=0$에서 $n=${rule}$이고, 다른 근은 $x=m-${a}$이다. $n$이 $${M}$ 이하의 자연수이려면 $${a + 1}\\le m\\le ${ss[ss.length - 1]}$이므로 순서쌍은 $${ss.length}$개이다.`,
          t
            ? `두 경우에 모두 드는 것은 $\\dfrac{m^2}{4}=${rule}$, 곧 $(m-${2 * a})^2=0$에서 $(${2 * a},\\ ${a * a})$이다. 이때 $x=${a}$는 삼중근이어서 서로 다른 실근이 하나뿐이므로, 이 순서쌍은 두 경우에서 모두 뺀다. 나머지 순서쌍에서는 중근과 다른 한 근이 서로 다르다.`
            : `두 경우에 모두 드는 것은 $(m-${2 * a})^2=0$에서 $(${2 * a},\\ ${a * a})$인데, $${a * a}>${M}$이므로 범위 안에 없다. 따라서 위의 순서쌍에서는 모두 중근과 다른 한 근이 서로 다르다.`,
          `따라서 구하는 순서쌍의 개수는 $${ds.length}+${ss.length}${t ? "-2" : ""}=${v}$이다.`,
        ],
      };
    },
    check([M, s]) {
      const f = sideOf(s);
      const top = Number(M);
      let count = 0;
      for (const m of ints(1, top))
        for (const k of ints(1, top))
          if (kindAtAny(put(put(f, "m", n(m)), "n", n(k)), 0).distinct === 2)
            count++;
      return res(count, [n(top)]);
    },
  }),
  /* ── 심화중 · 단답형 ── */
  spec({
    key: "natural-k-for-three-distinct-integer-roots-when-linear-root-is-the-constant",
    format: "단답형",
    difficulty: "심화중",
    title:
      "일차식의 근이 문자인 삼차방정식의 근이 서로 다른 세 정수가 되는 자연수의 개수",
    ability: "problem_solving",
    plan: "이차식의 두 근을 근의 공식으로 쓰고, 근호 안이 제곱수가 되는 자연수 k를 제곱수의 꼴로 늘어놓은 뒤, 일차식의 근 k가 이차식의 근과 같아지는 값을 뺀다.",
    why: "근호 안이 제곱수라는 조건을 k에 대해 풀어 후보를 늘어놓고, 일차식의 근이 문자라서 후보마다 그 근이 이차식의 근과 겹치는지 따로 확인해야 한다.",
    concepts: [3, 5],
    pre: [PRE.formula, PRE.zeroProduct],
    prompt: `삼차방정식 $@=0$의 근이 서로 다른 세 정수가 되도록 하는 $@$ 이하의 자연수 $k$의 개수를 구하시오.`,
    args: [
      [1, 1, 62],
      [1, 2, 59],
      [2, 3, 38],
      [3, 5, 31],
      [3, 2, 175],
    ] as [p: number, m: number, N: number][],
    make(p: number, m: number, N: number) {
      const cand: [s: number, k: number][] = [];
      for (let s = p + 1; (s * s - p * p) / m <= N; s++)
        if ((s * s - p * p) % m === 0) cand.push([s, (s * s - p * p) / m]);
      const clash = cand.filter(([s, k]) => k === p + s || k === p - s);
      const good = cand.filter((c) => !clash.includes(c));
      const v = good.length;
      const Q = `x^2-${2 * p}x-${mkT(m)}`;
      const inside = `${p * p}+${mkT(m)}`;
      return {
        branch:
          m === 1
            ? "근호 안이 k에 제곱수를 더한 꼴"
            : "근호 안의 k에 계수가 있음",
        slots: [`(x-k)(${Q})`, `${N}`],
        answer: `$${v}$`,
        steps: [
          `주어진 방정식의 근은 $x=k$와 이차방정식 $${Q}=0$의 두 근 $x=${p}\\pm\\sqrt{${inside}}$이다. $k$가 자연수이므로 이 두 근이 정수이려면 $${inside}$이 제곱수 $s^2$ $(s>${p})$이어야 한다.`,
          `$k=\\dfrac{s^2-${p * p}}{${m}}$가 $${N}$ 이하의 자연수가 되는 $s$는 ${cand.map(([s]) => `$${s}$`).join(", ")}이고, 이때 $k$는 ${cand.map(([, k]) => `$${k}$`).join(", ")}이다.`.replace(
            `\\dfrac{s^2-${p * p}}{1}`,
            `s^2-${p * p}`,
          ),
          `이때 세 근은 $x=k$, $x=${p}-s$, $x=${p}+s$이고, $s>0$이므로 뒤의 두 근은 서로 다르다.`,
          `세 근이 서로 다르려면 $k$가 $${p}\\pm s$와 달라야 한다. $s>${p}$이므로 $k>0>${p}-s$이어서 $k\\ne ${p}-s$이다. $k=${p}+s$이면 $s^2-${p * p}=${m === 1 ? `${p}+s` : `${m}(${p}+s)`}$에서 $(s+${p})(s-${p + m})=0$이고 $s>0$이므로 $s=${p + m}$뿐이다. ` +
            (clash.length
              ? `${clash.map(([s, k]) => `$s=${s}$일 때 $k=${k}$는 $${p}+${s}=${k}$와 같으므로`).join(" ")} 이 값만 뺀다.`
              : `$s=${p + m}$일 때 $k=${2 * p + m}$은 $${N}$보다 크므로 뺄 값이 없다.`),
          `따라서 구하는 자연수 $k$는 $${v}$개이다.`,
        ],
      };
    },
    check([s, N]) {
      const f = sideOf(s);
      const ks = ints(1, Number(N)).filter((k) => {
        const r = integerRoots(atK(f, k));
        return r !== null && new Set(r).size === 3;
      });
      return res(ks.length, [n(Math.max(...ks))]);
    },
  }),
  spec({
    key: "sum-of-k-when-some-two-roots-differ-by-given-number",
    format: "단답형",
    difficulty: "심화중",
    title: "두 근의 차가 주어진 삼차방정식의 상수의 합",
    ability: "calculation",
    plan: "이차식의 두 근을 b±t로 쓰고, 차가 주어진 두 근이 이차식의 두 근인 경우와 일차식의 근과 이차식의 한 근인 경우로 나누어 t를 구한 뒤, 이차식이 중근을 갖거나 일차식의 근과 겹치는 값을 버린다.",
    why: "어느 두 근의 차인가로 경우가 갈리고, 경우마다 나온 t 가운데 t=0이어서 중근이 되는 값이나 일차식의 근과 겹치는 값은 주어진 차는 맞아도 서로 다른 세 실근이 아니므로 버려야 한다.",
    concepts: [3],
    pre: [PRE.formula, PRE.zeroProduct],
    prompt: `삼차방정식 $@=0$이 서로 다른 세 실근을 갖고 그 가운데 어떤 두 근의 차가 $@$가 되도록 하는 모든 실수 $k$의 값의 합을 구하시오.`,
    args: [
      [2, 6, 4],
      [-1, 2, 6],
      [3, 1, 6],
      [5, 1, 6],
      [7, 3, 2],
    ] as [a: number, b: number, d: number][],
    make(a: number, b: number, d: number) {
      const u = a - b;
      const e = Math.abs(u);
      if (3 * d === 2 * e) throw Error("두 경우의 t가 겹칩니다.");
      const ts = (
        d === e
          ? [d / 2, 2 * e]
          : d === 2 * e
            ? [3 * e]
            : [d / 2, e + d, Math.abs(e - d)]
      ).sort((x, y) => x - y);
      const ks = ts.map((t) => b * b - t * t);
      // k 하나가 0 이면 그 경우를 빠뜨려도 합이 같다.
      need(!ks.includes(0), "k의 값 가운데 0이 있습니다.");
      const v = ks.reduce((x, y) => x + y, 0);
      const other = Math.abs(e - d);
      return {
        branch:
          d === e
            ? "중근이 되는 값을 버림"
            : d === 2 * e
              ? "일차식의 근과 겹치는 값을 버림"
              : "버리는 값이 없음",
        slots: [`${lin(a)}(x^2-${2 * b}x+k)`, `${d}`],
        answer: `$${fx(v)}$`,
        steps: [
          `$t=\\sqrt{${b * b}-k}$라 하면 이차방정식 $x^2-${2 * b}x+k=0$의 두 근은 $x=${b}-t$, $x=${b}+t$이다. 서로 다른 세 실근을 가지려면 이 두 근이 서로 다른 실수이어야 하므로 $t>0$이고, $${a}\\ne ${b}\\pm t$이어야 하므로 $t\\ne ${e}$이다.`,
          `두 근 $${b}-t$, $${b}+t$의 차가 $${d}$이면 $2t=${d}$에서 $t=${fx(d / 2)}$이다.${d === 2 * e ? ` 그런데 $t\\ne ${e}$이어야 하므로 이 값은 버린다. 실제로 $t=${e}$이면 근은 $${a}$, $${a}$, $${2 * b - a}$로 차가 $${d}$인 두 근이 있지만 서로 다른 세 실근이 아니다.` : ` 이 값은 $0$도 $${e}$도 아니므로 남는다.`}`,
          `$x=${a}$와 $x=${b}\\pm t$의 차가 $${d}$이면 $|${u}\\mp t|=${d}$이므로 $t=${e}+${d}=${e + d}$ 또는 $t=|${e}-${d}|=${other}$이다. ${d === e ? `$t=0$이면 이차방정식이 중근 $x=${b}$를 가져 근이 $${a}$, $${b}$, $${b}$가 되므로 서로 다른 세 실근이 아니어서 버리고, $t=${e + d}$만 남는다.` : d === 2 * e ? `$t=${e}$는 위에서처럼 버리고, $t=${e + d}$만 남는다.` : `두 값 모두 $0$도 $${e}$도 아니고, $t=${fx(d / 2)}$와 다르므로 둘 다 남는다.`}`,
          `따라서 $t$는 ${ts.map((t) => `$${fx(t)}$`).join(", ")}이고, $k=${b * b}-t^2$은 ${ks.map((k) => `$${fx(k)}$`).join(", ")}이다.`,
          `그러므로 구하는 합은 $${ks.length > 1 ? `${ks.map((k, i) => (i ? (k < 0 ? fx(k) : `+${fx(k)}`) : fx(k))).join("")}=` : ""}${fx(v)}$이다.`,
        ],
      };
    },
    check([s, d]) {
      const f = sideOf(s);
      const gap = Number(d);
      const r = fixedRoot(f);
      const ks = ints(-800, 800)
        .filter((j) => kindAt(f, j, 4).distinct === 3)
        .filter((j) => {
          const x = rootsNum(atK(f, j / 4), r)!;
          return [x[1] - x[0], x[2] - x[1], x[2] - x[0]].some(
            (g) => Math.abs(g - gap) < 1e-9,
          );
        })
        .map((j) => j / 4);
      return res(rat(ks.reduce((x, y) => x + y, 0)), [rat(Math.max(...ks))]);
    },
  }),
  /* ── 심화중 · 서술형 ── */
  spec({
    key: "constant-when-three-roots-are-equally-spaced",
    format: "서술형",
    difficulty: "심화중",
    title: "세 근을 늘어놓았을 때 이웃한 두 근의 차가 같아지게 하는 상수의 값",
    ability: "reasoning",
    plan: "일차식의 근이 가운데 근인 경우와 끝의 근인 경우로 나눈다. 가운데이면 이차식의 두 근의 평균으로 k를 정하고 판별식으로 확인하며, 끝이면 가까운 근을 y로 두고 두 근의 곱에서 y를 구한 뒤 어느 쪽 끝인지 가려 k를 모은다.",
    why: "일차식의 근이 가운데에 올 수 있는지는 판별식이 정하고, 끝에 오는 경우는 y의 값마다 가장 작은 근인지 가장 큰 근인지가 달라 두 쪽을 모두 따져야 한다.",
    concepts: [3],
    pre: [PRE.formula, PRE.disc, PRE.vieta],
    prompt: `삼차방정식 $@=0$이 서로 다른 세 실근을 갖고, 세 근을 작은 것부터 차례로 늘어놓을 때 이웃한 두 근의 차가 서로 같다. 실수 $k$의 값을 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 2],
      [6, -4],
      [-5, -2],
      [-1, 3],
      [1, 6],
    ] as [a: number, c: number][],
    make(a: number, c: number) {
      const r = Math.sqrt(a * a + 8 * c);
      need(Number.isInteger(r) && r > 0, "y가 유리수 두 개여야 합니다.");
      need(c !== 0 && a * a !== c, "y가 0이거나 일차식의 근과 같습니다.");
      const ys = [(a - r) / 4, (a + r) / 4];
      const alive = a * a > c;
      const ends = ys.map((y) => ({ y, w: 2 * y - a, k: 3 * y - a }));
      const ks = [...ends.map((e) => e.k), ...(alive ? [2 * a] : [])].sort(
        (u, w) => u - w,
      );
      const ksT = (list: number[]) =>
        list.length ? list.map((k) => `$k=${fx(k)}$`).join(", ") : "없음";
      const endT = ksT(ends.map((e) => e.k));
      const yT = ys.map((y) => `$y=${fx(y)}$`).join(" 또는 ");
      const low = ends.some((e) => e.y < a);
      const kept = ends
        .filter((e) => (low ? e.y > a : e.y < a))
        .map((e) => e.k);
      const Q = `x^2-kx${sgn(c)}`;
      const Q2 = `x^2${tm(-2 * a, "x")}${sgn(c)}`;
      return {
        branch: !alive
          ? "일차식의 근이 가운데일 수 없음"
          : a > 0
            ? "가운데 경우와 가장 큰 근인 경우"
            : "가운데 경우와 가장 작은 근인 경우",
        slots: [`${lin(a)}(${Q})`],
        answer: ksT(ks),
        steps: [
          ...rows(
            row(
              `$x=${a}$가 가운데 근이면 $${a}$가 이차방정식 $${Q}=0$의 두 근의 평균이므로 $\\dfrac{k}{2}=${a}$, 곧 $k=${2 * a}$이다. 이때 $${Q2}=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=${a * a}${sgn(-c)}=${a * a - c}${alive ? `>0$이므로 서로 다른 두 실근이 $x=${a}$의 양쪽에 같은 거리로 있어 $k=${2 * a}$는 조건을 만족시킨다.` : `<0$이므로 실근이 없어 이 경우는 없다.`}`,
              `가운데 근인 경우를 세웠으나 그때 이차방정식이 서로 다른 두 실근을 갖는지 밝히지 못했다.`,
              alive
                ? [
                    `$k=${2 * a}$이면 $${Q2}=(x${sgn(-a)})^2${sgn(c - a * a)}$이므로 두 근 $x=${a}\\pm\\sqrt{${a * a - c}}$가 $${a}$의 양쪽에 같은 거리로 놓여, $k=${2 * a}$는 조건을 만족시킨다.`,
                    `${2 * a}`,
                  ]
                : [
                    `$k=${2 * a}$이면 $${Q2}=(x${sgn(-a)})^2+${c - a * a}>0$이므로 실근이 없어 이 경우는 없다.`,
                    "없음",
                  ],
              alive
                ? [
                    `$x=${a}$는 가운데 근이 될 수 없다고 보아 이 경우를 버렸다.`,
                    "없음",
                  ]
                : [
                    `판별식을 확인하지 않고 $k=${2 * a}$도 답에 넣었다.`,
                    `${2 * a}`,
                  ],
              alive ? `${2 * a}` : "없음",
            ),
            row(
              `$x=${a}$가 가장 작은 근이나 가장 큰 근이면, 이차방정식의 두 근 가운데 $${a}$에 가까운 근 $y$가 가운데 근이고 다른 근은 $2y${sgn(-a)}$이다. 두 근의 곱이 $${c}$이므로 $y(2y${sgn(-a)})=${c}$, 곧 $2y^2${tm(-a, "y")}${sgn(-c)}=0$이다. 근의 공식에서 $y=\\dfrac{${a}\\pm\\sqrt{${a * a + 8 * c}}}{4}=\\dfrac{${a}\\pm ${r}}{4}$이므로 ${yT}이다.`,
              `가운데 근과 다른 근의 관계를 세웠으나 $y$의 값을 바르게 구하지 못했다.`,
              [
                `세 근의 간격을 $d$ $(d\\ne 0)$라 하면 이차방정식의 두 근은 $${a}+d$, $${a}+2d$이고, 곱이 $${c}$이므로 $(${a}+d)(${a}+2d)=${c}$, 곧 $2d^2${tm(3 * a, "d")}${sgn(a * a - c)}=0$이다. 이를 풀면 $d=${fx(ys[0] - a)}$ 또는 $d=${fx(ys[1] - a)}$이므로 가운데 근 $y=${a}+d$는 ${yT}이다.`,
                yT,
              ],
              [
                `다른 근을 $2y${sgn(a)}$로 놓아 $y(2y${sgn(a)})=${c}$에서 $y=${fx(-ys[1])}$ 또는 $y=${fx(-ys[0])}$로 구했다.`,
                `${-ys[1]},${-ys[0]}`,
              ],
              yT,
            ),
            row(
              ends
                .map(
                  (e) =>
                    `$y=${fx(e.y)}$이면 다른 근은 $${fx(e.w)}$이고, 세 근은 ${[
                      a,
                      e.y,
                      e.w,
                    ]
                      .sort((u, w) => u - w)
                      .map((x) => `$${fx(x)}$`)
                      .join(
                        ", ",
                      )}로 이웃한 두 근의 차가 $${fx(Math.abs(e.y - a))}$로 같으며 $x=${a}$는 가장 ${e.y > a ? "작은" : "큰"} 근이다. 이때 $k$는 두 근의 합이므로 $k=${fx(e.y)}+${e.w < 0 ? `(${fx(e.w)})` : fx(e.w)}=${fx(e.k)}$이다.`,
                )
                .join(" "),
              `끝의 경우의 $y$를 구했으나 $k$의 값을 바르게 구하지 못했다.`,
              [
                `두 근의 곱이 $${c}$이므로 다른 근은 $\\dfrac{${c}}{y}$이고, $k=y+\\dfrac{${c}}{y}$에 $y$의 두 값을 넣으면 ${endT}이다.`,
                endT,
              ],
              [
                `$x=${a}$가 가장 ${low ? "작은" : "큰"} 근인 경우만 따져 $y${low ? ">" : "<"}${a}$인 값만 남겼${kept.length ? `고 ${ksT(kept)}로 구했다` : `는데 그런 값이 없어 끝의 경우를 모두 버렸다`}.`,
                ksT(kept),
              ],
              endT,
            ),
          ),
          `그러므로 조건을 만족시키는 $k$는 ${alive ? `가운데 경우의 $k=${2 * a}$와 ` : ""}끝의 경우의 ${endT}이다.`,
          `따라서 구하는 실수 $k$의 값은 ${ksT(ks)}이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const r = fixedRoot(f);
      const ks = ints(-800, 800)
        .filter((j) => kindAt(f, j, 4).distinct === 3)
        .filter((j) => {
          const x = rootsNum(atK(f, j / 4), r)!;
          return Math.abs(x[1] - x[0] - (x[2] - x[1])) < 1e-9;
        })
        .map((j) => j / 4);
      const ends = ks.filter(
        (k) => Math.abs(rootsNum(atK(f, k), r)![1] - r) > 1e-9,
      );
      const mids = ends.map((k) => rootsNum(atK(f, k), r)![1]);
      return res(
        ks.map((k) => `$k=${fx(k)}$`).join(", "),
        [n(2 * r)],
        [rat(Math.max(...mids))],
        [rat(Math.max(...ends))],
      );
    },
  }),
  spec({
    key: "sum-of-k-when-product-of-some-two-roots-is-given",
    format: "서술형",
    difficulty: "심화중",
    title: "두 근의 곱이 주어진 삼차방정식의 상수의 합",
    ability: "problem_solving",
    plan: "곱이 주어진 두 근이 이차식의 두 근인 경우와 일차식의 근과 이차식의 한 근인 경우로 나누어, 앞의 경우는 이차방정식의 근과 계수의 관계로, 뒤의 경우는 이차식에 그 근을 넣어 k를 구하고, 경우마다 서로 다른 세 실근인지 확인한다.",
    why: "어느 두 근의 곱인가로 경우를 나누고, 이차식의 두 근의 곱으로 얻은 k는 곱의 조건은 맞아도 판별식이 양수가 아니어서 서로 다른 세 실근이 되지 않음을 밝혀 버려야 한다.",
    concepts: [3],
    pre: [PRE.vieta, PRE.disc, PRE.zeroProduct],
    prompt: `삼차방정식 $@=0$이 서로 다른 세 실근을 갖고 그 가운데 어떤 두 근의 곱이 $@$이 되도록 하는 모든 실수 $k$의 값의 합을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 2, 6],
      [1, 3, 9],
      [2, 3, 10],
      [-1, 2, 4],
      [3, 4, 18],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      const v2 = b * b;
      if (c < v2) throw Error("이차식의 두 근의 곱인 경우가 버려져야 합니다.");
      const r = c / a;
      const k2 = 2 * b * r - r * r;
      const other = 2 * b - r;
      if (r === a || r === b || other === a)
        throw Error("세 근이 서로 다르지 않습니다.");
      const v = k2;
      const flat = c === v2;
      const quad = kpoly([ONE, [-2 * b, 0], [c, 0]]);
      const rT = r < 0 ? `(${fx(r)})` : fx(r);
      return {
        branch: flat
          ? "이차식이 중근을 가져 버림"
          : "이차식이 허근을 가져 버림",
        slots: [`${lin(a)}(x^2-${2 * b}x+k)`, `${c}`],
        answer: `$${fx(v)}$`,
        steps: [
          ...rows(
            row(
              `세 근은 $x=${a}$와 이차방정식 $x^2-${2 * b}x+k=0$의 두 근 $\\alpha$, $\\beta$이다. 곱이 $${c}$인 두 근은 $\\alpha$, $\\beta$이거나, $${a}$와 $\\alpha$, $\\beta$ 가운데 하나이다.`,
              `경우를 나누었으나 두 경우 가운데 하나만 밝혔다.`,
              [
                `곱이 $${c}$인 두 근이 모두 이차방정식의 근인 경우와, 그 가운데 하나가 $x=${a}$인 경우로 나눈다.`,
                "두 경우",
              ],
              [
                `곱이 $${c}$인 두 근을 이차방정식의 두 근으로만 보았다.`,
                "한 경우",
              ],
              "두 경우",
            ),
            row(
              `$\\alpha\\beta=${c}$이면 이차방정식의 근과 계수의 관계에서 $k=${c}$이다. 그런데 판별식을 $D$라 하면 $\\dfrac{D}{4}=${v2}-${c}${flat ? "=0" : "<0"}$이므로 이차방정식은 서로 다른 두 실근을 갖지 않는다. 따라서 이 경우는 버린다.`,
              `$k=${c}$를 얻었으나 서로 다른 세 실근의 조건을 확인하지 못했다.`,
              [
                `$k=${c}$를 넣은 이차방정식 $${quad}=0$은 ${flat ? `$(x-${b})^2=0$이 되어 중근 $x=${b}$를 가지므로` : "허근을 가지므로"} 세 근이 서로 다른 실수가 아니다. 따라서 이 경우는 버린다.`,
                "버림",
              ],
              [`확인하지 않고 $k=${c}$도 답에 넣었다.`, "성립"],
              "버림",
            ),
            row(
              `$${a < 0 ? `(${a})` : a}\\times \\alpha=${c}$이면 $\\alpha=${fx(r)}$이고, 이것이 이차방정식의 근이므로 $${fx(r * r)}${sgn(-2 * b * r)}+k=0$에서 $k=${fx(k2)}$이다. 이때 다른 근은 $\\beta=${2 * b}-${rT}=${fx(other)}$이고, 세 근 $${a}$, $${fx(r)}$, $${fx(other)}$는 서로 다르다.`,
              `$x=${a}$가 든 경우의 식을 세웠으나 $k$의 값이나 세 근이 서로 다른지를 바르게 밝히지 못했다.`,
              [
                `$x=${fx(r)}$이 이차방정식의 근이면 다른 근은 근과 계수의 관계에서 $${2 * b}-${rT}=${fx(other)}$이고, $k$는 두 근의 곱 $${fx(r)}\\times ${other < 0 ? `(${fx(other)})` : fx(other)}=${fx(k2)}$이다. 세 근 $${a}$, $${fx(r)}$, $${fx(other)}$는 서로 다르다.`,
                k2,
              ],
              [
                `$\\alpha=${fx(r)}$를 이차식에 넣을 때 $${2 * b}\\alpha$의 부호를 바꾸어 $k=${fx(-2 * b * r - r * r)}$로 구했다.`,
                -2 * b * r - r * r,
              ],
              k2,
            ),
          ),
          `따라서 조건을 만족하는 $k$는 $${fx(k2)}$ 하나뿐이다.`,
          `그러므로 구하는 합은 $${fx(v)}$이다.`,
        ],
      };
    },
    check([s, c]) {
      const f = sideOf(s);
      const prod = Number(c);
      const r = fixedRoot(f);
      const ks = ints(-1600, 1600)
        .filter((j) => kindAt(f, j, 4).distinct === 3)
        .filter((j) => {
          const x = rootsNum(atK(f, j / 4), r)!;
          return [x[0] * x[1], x[1] * x[2], x[0] * x[2]].some(
            (g) => Math.abs(g - prod) < 1e-9,
          );
        })
        .map((j) => j / 4);
      const withA = ks.filter((k) => {
        const x = rootsNum(atK(f, k), r)!;
        const rest = x.filter((y) => Math.abs(y - r) > 1e-12);
        return rest.some((y) => Math.abs(y * r - prod) < 1e-9);
      });
      return res(
        rat(ks.reduce((x, y) => x + y, 0)),
        [n(r)],
        [n(prod)],
        withA.map((k) => rat(k)),
      );
    },
  }),
];
