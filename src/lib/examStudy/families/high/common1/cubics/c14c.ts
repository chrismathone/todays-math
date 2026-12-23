/**
 * HC10214 삼차방정식과 사차방정식(1) — 심화중.
 *
 * 식을 세우거나 바꾸어 읽는 일(같은 값의 차, 일차식의 대입, 길이와 넓이의 관계)에 인수정리와 근의 가림을 더한다.
 */
import { E, eq, minus, n, need, put, rat, res, val } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  ascending,
  byImag,
  distinct,
  imags,
  prodOf,
  reals,
  reduce,
  rootsOf,
  rootsText,
  sideOf,
  size,
  sumOf,
  whole,
} from "./check";
import { byTheorem, firstRoot } from "./c14a";
import { rational } from "./c14b";
import {
  PRE,
  discT,
  evalT,
  fromRoots,
  fx,
  lin,
  linear,
  orList,
  placed,
  poly,
  quadRoots,
  sgn,
  sumT,
  valueAt,
} from "./kit";

/** 정수인 근을 -40부터 40까지에서 찾는다. 없으면 NaN */
const intRoot = (cs: readonly number[]) => {
  for (let x = -40; x <= 40; x++) if (valueAt(cs, x) === 0) return x;
  return Number.NaN;
};

export const middle: readonly HighSpec[] = [
  spec({
    key: "equal-values-then-shifted-equation",
    format: "객관식",
    difficulty: "심화중",
    title: "세 점에서 같은 값을 가지는 삼차식으로 세운 방정식의 실근",
    ability: "reasoning",
    plan: "같은 값을 뺀 삼차식이 세 일차식의 곱임을 인수정리로 밝히고, 새 방정식을 전개하여 다시 인수정리로 푼다.",
    why: "주어진 값을 뺀 식의 근을 읽어 식을 세우는 일과, 그 식으로 만든 새 삼차방정식을 인수정리로 풀고 허근을 가리는 일을 함께 해야 한다.",
    concepts: [1, 3],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.discSign],
    prompt: `최고차항의 계수가 $1$인 삼차식 $P(x)$에 대하여 $P(@)=P(@)=P(@)=@$일 때, 방정식 $P(x)=@$의 실근은?`,
    args: [
      [0, 1, 2, 3, 4, 3],
      [-1, 1, 2, -2, -3, 1],
      [1, 2, 4, 5, -2, 2],
      [-2, 0, 1, 1, -4, 1],
      [0, 2, 3, -4, 5, 1],
    ] as [a: number, b: number, c: number, k: number, t: number, place: number][],
    make(a: number, b: number, c: number, k: number, t: number, place: number) {
      const base = fromRoots([a, b, c]);
      const d = valueAt(base, t);
      const m = k + d;
      const cs = base.map((v, i) => (i === 3 ? v - d : v));
      const one = byTheorem(cs, t, "Q");
      const quad = one.rest;
      const shift = (e: number) => intRoot(base.map((v, i) => (i === 3 ? v - e : v)));
      const flip = intRoot(fromRoots([-a, -b, -c]).map((v, i) => (i === 3 ? v - d : v)));
      return {
        branch: t > Math.max(a, b, c) ? "실근이 세 수보다 큼" : "실근이 세 수보다 작음",
        slots: [a, b, c, k, m],
        answer: `$${t}$`,
        // 발문에서 값이 이미 주어진 a, b, c는 방정식의 우변과 견주기만 해도 지워지므로, 다른 오답이 모자랄 때만 쓴다.
        wrong: (() => {
          const core: [number, string][] = [
            [shift(m), "같은 값을 빼지 않고 $P(x)$를 세 일차식의 곱으로 보았다."],
            [shift(-d), `$${linear([a, b, c])}=${d}$에서 $${d}$를 좌변으로 옮길 때 부호를 바꾸지 않았다.`],
            [flip, "인수정리에서 $x-a$ 대신 $x+a$를 인수로 썼다."],
            [-t, "구한 실근의 부호를 바꾸어 읽었다."],
            [-quad[1] / 2, "남은 이차방정식의 허근의 실수부분을 실근으로 보았다."],
            [m, "방정식의 우변의 수를 근으로 골랐다."],
            [d, "세 일차식의 곱과 같아야 하는 수를 근으로 골랐다."],
          ];
          const known = [a, b, c];
          const fresh = core.filter(([w]) => !known.includes(w));
          const vals = [...new Set(fresh.map(([w]) => w).filter((w) => Number.isFinite(w) && w !== t))];
          const fits = vals.filter((w) => w < t).length >= place && vals.filter((w) => w > t).length >= 4 - place;
          // 모자랄 때도 정답에서 먼 쪽부터 쓰도록 작은 것은 앞에, 큰 것은 뒤에 붙인다(placed는 작은 쪽을 끝에서, 큰 쪽을 앞에서 고른다).
          const as = (r: number) => [r, `$P(x)=${k}$의 근을 답으로 골랐다.`] as [number, string];
          return placed(
            t,
            fits
              ? fresh
              : [...known.filter((r) => r < t).map(as), ...fresh, ...known.filter((r) => r > t).map(as)],
            place,
          );
        })(),
        steps: [
          `$P(x)${sgn(-k)}$는 최고차항의 계수가 $1$인 삼차식이고 $x=${a}$, $x=${b}$, $x=${c}$에서 값이 $0$이므로, 인수정리에 의하여 $P(x)${sgn(-k)}=${linear([a, b, c])}$이다.`,
          `방정식 $P(x)=${m}$은 $${linear([a, b, c])}=${d}$이고, 전개하여 정리하면 $${poly(cs)}=0$이다.`,
          one.text,
          `$${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${discT(1, quad[1], quad[2])}$로 음수이므로 이 이차방정식은 실근을 가지지 않는다.`,
          `따라서 구하는 실근은 $x=${t}$이다.`,
        ],
      };
    },
    check([a, b, c, k, m]) {
      const base = prodOf([a, b, c].map((r) => minus(E("x"), n(Number(r)))));
      const f = minus(base, n(Number(m) - Number(k)));
      const roots = rootsOf(f);
      const real = reals(roots);
      need(real.length === 1);
      return res(whole(real[0]), [eq("x", real[0])]);
    },
  }),
  spec({
    key: "largest-root-after-linear-substitution",
    format: "객관식",
    difficulty: "심화중",
    title: "일차식을 넣은 삼차방정식의 가장 큰 근",
    ability: "understanding",
    plan: "삼차식을 인수정리로 인수분해하여 근을 구한 뒤, 넣은 일차식이 그 근과 같아지는 $x$를 각각 구하여 크기를 비교한다.",
    why: "삼차방정식을 먼저 풀어야 하고, 일차식의 계수가 음수이면 크기의 차례가 뒤집힌다는 것을 살펴 가장 큰 것을 골라야 한다.",
    concepts: [1],
    pre: [PRE.factorTheorem, PRE.substitute, PRE.factor],
    prompt: `삼차식 $P(x)=@$에 대하여 방정식 $P(@)=0$의 근 가운데 가장 큰 것은?`,
    args: [
      [[-1, 2, 3], 2, 1, 0],
      [[-3, 1, 5], -2, 1, 1],
      [[-2, 1, 4], 2, -2, 1],
      [[-11, 1, 4], -3, 2, 2],
      [[-4, 2, 6], 3, -1, 2],
    ] as [roots: number[], al: number, be: number, place: number][],
    make(roots: number[], al: number, be: number, place: number) {
      const cs = fromRoots(roots);
      const r0 = firstRoot(cs);
      const one = byTheorem(cs, r0, "P", true);
      const others = roots.filter((r) => r !== r0).sort((u, w) => u - w);
      const sorted = [...roots].sort((u, w) => u - w);
      const inner = `${al === 1 ? "" : al === -1 ? "-" : al}x${sgn(be)}`;
      const xs = sorted.map((r) => (r - be) / al);
      const v = Math.max(...xs);
      const max = (list: number[]) => Math.max(...list);
      return {
        branch: al > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 음수",
        slots: [poly(cs), inner],
        answer: `$${fx(v)}$`,
        wrong: placed(
          v,
          [
            [max(sorted.map((r) => al * r + be)), "근을 일차식에 넣어 값을 구했다."],
            [Math.min(...xs), "가장 작은 근을 골랐다."],
            [max(sorted.map((r) => (r + be) / al)), "일차식의 상수항을 옮기면서 부호를 바꾸지 않았다."],
            [(max(sorted) - be) / al, "가장 큰 근에서만 $x$를 구하여 일차항의 계수의 부호를 살피지 않았다."],
            [max(sorted), "$P(x)=0$의 가장 큰 근을 그대로 골랐다."],
            [max(sorted.map((r) => (r - be) * al)), "일차항의 계수로 나누지 않고 곱했다."],
          ],
          place,
        ),
        steps: [
          one.text,
          `$${poly(one.rest)}=${linear(others)}$이므로 $P(x)=${linear([r0, ...others])}$이고, $P(x)=0$의 근은 ${orList(sorted)}이다.`,
          `$P(${inner})=0$이려면 $${inner}$가 이 세 수 가운데 하나여야 하므로 ${sorted.map((r) => `$${inner}=${r}$`).join(" 또는 ")}이다.`,
          `각각 풀면 ${xs.map((x) => `$x=${fx(x)}$`).join(" 또는 ")}이다.`,
          `따라서 가장 큰 근은 $${fx(v)}$이다.`,
        ],
      };
    },
    check([p, inner]) {
      const f = put(sideOf(p), "x", E(inner));
      const roots = ascending(distinct(rootsOf(f)));
      need(roots.length === 3 && reals(roots).length === 3);
      return res(roots[2], rootsOf(sideOf(p)).map(whole), roots);
    },
  }),
  spec({
    key: "square-base-box-height-from-volume-and-surface",
    format: "단답형",
    difficulty: "심화중",
    title: "부피와 겉넓이가 주어진 밑면이 정사각형인 상자의 높이",
    ability: "problem_solving",
    plan: "높이를 밑면의 한 변으로 나타내 겉넓이의 식에 넣어 한 문자의 삼차방정식을 만들고, 인수정리로 푼 뒤 음수인 근을 버리고, 남은 두 양수인 근 가운데 높이와 한 변의 크기 조건에 맞는 것을 고른다.",
    why: "문자 둘의 관계에서 하나를 없애 삼차방정식을 세워야 하고, 높이와 한 변의 크기 조건을 한 변에 대한 부등식으로 바꾸어 무리수인 근까지 가려야 하며, 마지막에 높이로 되돌려야 한다.",
    concepts: [1, 5],
    pre: [PRE.volume, PRE.surface, PRE.factorTheorem],
    prompt: [
      `밑면이 정사각형인 직육면체 모양의 상자의 부피는 $@\\,\\mathrm{cm}^3$, 겉넓이는 $@\\,\\mathrm{cm}^2$이고, 높이가 밑면의 한 변의 길이보다 길다. 이 상자의 높이는 몇 $\\mathrm{cm}$인지 구하시오.`,
      `밑면이 정사각형인 직육면체 모양의 상자의 부피는 $@\\,\\mathrm{cm}^3$, 겉넓이는 $@\\,\\mathrm{cm}^2$이고, 높이가 밑면의 한 변의 길이보다 짧다. 이 상자의 높이는 몇 $\\mathrm{cm}$인지 구하시오.`,
    ],
    args: [
      [2, 5],
      [4, 2],
      [3, 6],
      [5, 3],
      [3, 7],
    ] as [x: number, h: number][],
    make(x: number, h: number) {
      const V = x * x * h;
      const S = 2 * x * x + 4 * x * h;
      const cs = [2, 0, -S, 4 * V];
      const one = byTheorem(cs, x);
      const z = quadRoots(one.rest[0], one.rest[1], one.rest[2]);
      const [plusRoot, minusRoot] = z.list;
      const D = one.rest[1] ** 2 - 4 * one.rest[0] * one.rest[2];
      const pos = (-one.rest[1] + Math.sqrt(D)) / (2 * one.rest[0]);
      const f = Math.floor(pos);
      const longer = h > x;
      const edge = longer ? f : f + 1;
      need(longer ? 6 * f * f >= S : 6 * edge * edge <= S, "다른 양수인 근을 정수 범위로 가를 수 없습니다.");
      const sixE = 6 * edge * edge;
      const tail = sixE === S ? "" : longer ? `>${S}` : `<${S}`;
      return {
        branch: longer ? "높이가 더 긺" : "높이가 더 짧음",
        form: longer ? 0 : 1,
        slots: [V, S],
        answer: `$${h}$`,
        steps: [
          `길이를 모두 센티미터 단위로 나타내어 밑면의 한 변의 길이를 $x$, 높이를 $h$라 하면 부피에서 $x^2h=${V}$, 겉넓이에서 $2x^2+4xh=${S}$이다.`,
          `$x^2h=${V}$에서 $xh=\\dfrac{${V}}{x}$이므로 $2x^2+\\dfrac{${4 * V}}{x}=${S}$이고, 양변에 $x$를 곱하여 정리하면 $${poly(cs)}=0$이다.`,
          one.text,
          `$${poly(one.rest)}=0$의 근은 $x=${plusRoot}$ 또는 $x=${minusRoot}$이고, $${minusRoot}<0$이므로 뒤의 근은 길이가 될 수 없다.`,
          `겉넓이의 식에서 $4xh=${S}-2x^2$이므로 $h${longer ? ">" : "<"}x$는 $${S}-2x^2${longer ? ">" : "<"}4x^2$, 곧 $6x^2${longer ? "<" : ">"}${S}$와 같다.`,
          `$x=${x}$이면 $6x^2=${6 * x * x}${longer ? "<" : ">"}${S}$이므로 조건에 맞는다. $x=${plusRoot}$이면 $${f}<x<${f + 1}$이므로 $6x^2${longer ? ">" : "<"}6\\times ${edge}^2=${sixE}${tail}$이 되어 조건에 맞지 않는다.`,
          `따라서 밑면의 한 변의 길이는 $${x}\\,\\mathrm{cm}$이고, 높이는 $h=\\dfrac{${V}}{${x * x}}=${h}$이므로 $${h}\\,\\mathrm{cm}$이다.`,
        ],
      };
    },
    check([V, S], form) {
      const [vol, area] = [Number(V), Number(S)];
      const f = minus(sumOf([E(`2x^3`), E(`${-area}x`)]), n(-4 * vol));
      // 높이 = 부피 / 한 변의 제곱을 직접 견주어 조건에 맞는 양수인 근을 고른다(검산 전용 수치 비교).
      const good = reals(rootsOf(f)).filter((z) => {
        const s = size(z);
        if (s <= 0) return false;
        const height = vol / (s * s);
        return form === 0 ? height > s : height < s;
      });
      need(good.length === 1);
      const x = whole(good[0]);
      need(vol % (x * x) === 0);
      return res(vol / (x * x), [f], [eq("x", x)]);
    },
  }),
  spec({
    key: "sum-of-k-for-common-root",
    format: "단답형",
    difficulty: "심화중",
    title: "삼차방정식과 이차방정식이 공통인 근을 가지게 하는 상수의 합",
    ability: "reasoning",
    plan: "삼차방정식을 인수정리로 풀어 공통인 근의 후보를 정하고, 각 근을 이차방정식에 넣어 상수를 구한 뒤 같은 값은 한 번만 더한다.",
    why: "공통인 근은 삼차방정식의 근 가운데 하나여야 한다는 것을 알아야 하고, 근마다 상수를 구한 뒤 겹치는 값을 가려야 한다.",
    concepts: [1, 3],
    pre: [PRE.factorTheorem, PRE.factor, PRE.substitute],
    prompt: `삼차방정식 $@=0$과 이차방정식 $x^2+kx@=0$이 공통인 근을 가지도록 하는 실수 $k$의 값을 모두 더한 값을 구하시오.`,
    args: [
      [[1, 2, 3], -6],
      [[-3, -1, 2], 6],
      [[-4, 1, 2], 4],
      [[-2, 1, 4], 8],
      [[-6, 1, 3], -6],
    ] as [roots: number[], c: number][],
    make(roots: number[], c: number) {
      const cs = fromRoots(roots);
      const r0 = firstRoot(cs);
      const one = byTheorem(cs, r0);
      const sorted = [...roots].sort((u, w) => u - w);
      const others = sorted.filter((r) => r !== r0);
      const ks = sorted.map((r) => (-c - r * r) / r);
      const set = [...new Set(ks)];
      const v = set.reduce((s, x) => s + x, 0);
      return {
        branch: set.length < ks.length ? "같은 값이 겹침" : "값이 모두 다름",
        slots: [poly(cs), sgn(c)],
        answer: `$${v}$`,
        steps: [
          one.text,
          `$${poly(one.rest)}=${linear(others)}$이므로 삼차방정식의 근은 ${orList(sorted)}이고, 공통인 근은 이 가운데 하나이다.`,
          `$x=r$가 공통인 근이면 $r^2+kr${sgn(c)}=0$이므로 ${sorted
            .map((r, i) => `$x=${r}$일 때 $${r * r}${r === 1 ? "+k" : r === -1 ? "-k" : `${sgn(r)}k`}${sgn(c)}=0$에서 $k=${ks[i]}$`)
            .join(", ")}이다.`,
          set.length < ks.length
            ? `서로 다른 $k$의 값은 $${set.join("$, $")}$이므로 그 합은 $${sumT(set)}$이다.`
            : `$k$의 값은 모두 다르므로 그 합은 $${sumT(set)}$이다.`,
        ],
      };
    },
    check([p, c]) {
      const roots = rootsOf(sideOf(p));
      need(reals(roots).length === 3);
      const ks = distinct(roots).map((r) => {
        const [k] = solveK(r, c);
        return k;
      });
      const uniq = distinct(ks);
      return res(sumOf(uniq), roots.map(whole), uniq);
    },
  }),
  spec({
    key: "roots-of-equation-at-equal-value",
    format: "서술형",
    difficulty: "심화중",
    title: "한 점에서의 값과 같아지는 삼차방정식의 근",
    ability: "understanding",
    plan: "주어진 수를 넣으면 양변이 같아지므로 그 수가 근임을 알아보고, 조립제법으로 나눈 몫의 이차방정식을 푼다.",
    why: "식의 값을 직접 넣어 보지 않고도 한 근을 알아보아야 하고, 남은 이차방정식의 근을 실근과 허근으로 가려야 한다.",
    concepts: [1, 4],
    pre: [PRE.factorTheorem, PRE.substitute, PRE.formula],
    prompt: `삼차식 $P(x)=@$에 대하여 방정식 $P(x)=P(@)$의 근을 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [-3, 1, 2],
      [0, -7, 3],
      [2, 3, -1],
      [1, -5, 2],
      [-2, -3, 2],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      const P = [1, a, b, 0];
      const Pc = valueAt(P, c);
      const cs = [1, a, b, -Pc];
      const one = byTheorem(cs, c, "Q");
      const quad = one.rest;
      const z = quadRoots(1, quad[1], quad[2]);
      const nums = z.rational ? z.list.map(Number) : [];
      const list = z.rational
        ? [...new Set([c, ...nums])].sort((u, w) => u - w).map(String)
        : [String(c), ...(z.kind === "real" ? [...z.list].reverse() : z.list)];
      const answer = orList(list);
      return {
        branch: z.kind === "imaginary" ? "나머지 근이 허근" : z.rational ? "나머지 근이 유리수" : "나머지 근이 무리수",
        slots: [poly(P), c],
        answer,
        steps: [
          [
            `$${evalT(P, c)}$이므로 주어진 방정식은 $${poly(P)}=${Pc}$, 곧 $${poly(cs)}=0$이다. $Q(x)=${poly(cs)}$라 하면 $Q(x)=P(x)-P(${c})$이므로 $Q(${c})=0$이고, $x=${c}$는 근이다.`,
            `$P(${c})$의 값을 구했으나 $x=${c}$가 근임을 밝히지 못했다.`,
            `$Q(x)$의 상수항의 약수를 차례로 넣어 근을 찾아도 된다.`,
            `$P(${c})$의 값을 잘못 구하여 방정식을 바르게 세우지 못했다.`,
          ],
          [
            `조립제법으로 $Q(x)$를 $${lin(c)}$로 나누면 몫이 $${poly(quad)}$이므로 $Q(x)=${lin(c)}(${poly(quad)})$이다.`,
            `조립제법을 썼으나 몫의 계수를 하나 이상 잘못 구했다.`,
            `$Q(x)=${lin(c)}(x^2+px+q)$로 놓고 계수를 비교해도 된다.`,
            `$${lin(-c)}$로 나누었다.`,
          ],
          [
            z.kind === "imaginary"
              ? `$${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${discT(1, quad[1], quad[2])}$로 음수이므로 두 허근 ${orList(z.list)}를 가진다.`
              : z.rational
                ? `$${poly(quad)}=${linear(nums)}$이므로 이 이차방정식의 근은 ${orList(z.list)}이다.`
                : quad[1] === 0
                  ? `$${poly(quad)}=0$에서 $x^2=${-quad[2]}$이므로 ${orList([...z.list].reverse())}이다.`
                  : `$${poly(quad)}=0$에서 근의 공식으로 ${orList([...z.list].reverse())}이다.`,
            `이차방정식을 풀었으나 두 근 가운데 하나만 바르게 구했다.`,
            z.kind !== "imaginary" && !z.rational && quad[1] === 0
              ? `근의 공식으로 풀어도 된다.`
              : `완전제곱식으로 고쳐 풀어도 된다.`,
            z.kind === "imaginary"
              ? `판별식이 음수라서 근이 없다고 했다.`
              : !z.rational && quad[1] === 0
                ? `$x^2=${-quad[2]}$에서 양의 제곱근만 구했다.`
                : z.rational
                  ? `이차식을 인수분해한 뒤 두 근의 부호를 바꾸어 읽었다.`
                  : `근의 공식에서 분모의 $2$를 빠뜨렸다.`,
          ],
          nums.includes(c)
            ? `이차방정식의 근 가운데 $x=${c}$는 앞에서 찾은 근과 같으므로 한 번만 쓴다.`
            : `이차방정식의 두 근은 앞에서 찾은 근 $x=${c}$와 다르다.`,
          `따라서 구하는 근은 ${answer}이다.`,
        ],
      };
    },
    check([p, c]) {
      const P = sideOf(p);
      const f = minus(P, put(P, "x", Number(c)));
      const roots = distinct(rootsOf(f));
      const re = ascending(reals(roots));
      const im = byImag(imags(roots));
      const [start] = rootsOf(minus(E("x"), n(Number(c))));
      const rest = roots.filter((z) => minus(z, start).size);
      const order = im.length
        ? [start, ...im]
        : rest.every(rational)
          ? re
          : [start, ...ascending(rest).reverse()];
      return res(rootsText(order), [eq("x", start)], [f], rest);
    },
  }),
  spec({
    key: "box-whose-volume-differs-from-surface",
    format: "서술형",
    difficulty: "심화중",
    title: "부피와 겉넓이를 나타내는 수의 차가 주어진 직육면체의 모서리",
    ability: "problem_solving",
    plan: "부피와 겉넓이를 한 문자로 나타내 차에 대한 삼차방정식을 세우고, 인수정리로 근을 찾은 뒤 길이가 될 수 없는 근을 버린다.",
    why: "부피와 겉넓이의 식을 따로 세워 정리해야 하고, 인수정리로 근을 찾은 뒤 $0$ 이하의 근과 허근을 길이의 조건으로 버려야 한다.",
    concepts: [1, 5],
    pre: [PRE.volume, PRE.surface, PRE.factorTheorem],
    prompt: [
      `가로, 세로, 높이의 길이가 각각 $x\\,\\mathrm{cm}$, $(x+@)\\,\\mathrm{cm}$, $(x+@)\\,\\mathrm{cm}$인 직육면체에서 부피를 나타내는 수가 겉넓이를 나타내는 수보다 $@$만큼 크다. 이 직육면체의 가장 긴 모서리의 길이는 몇 $\\mathrm{cm}$인지 구하고, 그 과정을 서술하시오.`,
      `가로, 세로, 높이의 길이가 각각 $x\\,\\mathrm{cm}$, $(x+@)\\,\\mathrm{cm}$, $(x+@)\\,\\mathrm{cm}$인 직육면체에서 부피를 나타내는 수가 겉넓이를 나타내는 수보다 $@$만큼 작다. 이 직육면체의 가장 긴 모서리의 길이는 몇 $\\mathrm{cm}$인지 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [1, 4, 9],
      [1, 3, 5],
      [2, 3, 6],
      [1, 2, 8],
      [2, 5, 6],
    ] as [a: number, b: number, t: number][],
    make(a: number, b: number, t: number) {
      const V = t * (t + a) * (t + b);
      const S = 2 * (t * (t + a) + (t + a) * (t + b) + t * (t + b));
      const k = V - S;
      const vol = [1, a + b, a * b, 0];
      const area = [6, 4 * (a + b), 2 * a * b];
      const cs = [1, a + b - 6, a * b - 4 * (a + b), -2 * a * b - k];
      const one = byTheorem(cs, t);
      const quad = one.rest;
      const z = quadRoots(1, quad[1], quad[2]);
      const kind = z.kind === "imaginary" ? "imag" : z.list.map(Number).includes(0) ? "zero" : "neg";
      return {
        branch: kind === "imag" ? "나머지 근이 허근" : kind === "zero" ? "나머지 근이 0과 음수" : "나머지 근이 음수",
        slots: [a, b, Math.abs(k)],
        form: k > 0 ? 0 : 1,
        answer: `$${t + b}$`,
        steps: [
          [
            `부피는 $x(x+${a})(x+${b})=${poly(vol)}$이고, 겉넓이는 $2\\{x(x+${a})+(x+${a})(x+${b})+x(x+${b})\\}=${poly(area)}$이다.`,
            `부피와 겉넓이 가운데 하나만 바르게 나타냈다.`,
            `겉넓이를 마주 보는 면 세 쌍의 넓이의 합으로 나타내도 된다.`,
            `겉넓이에서 마주 보는 면을 한 번씩만 더했다.`,
          ],
          [
            `${k > 0 ? `부피에서 겉넓이를 뺀 값이 $${k}$` : `겉넓이에서 부피를 뺀 값이 $${-k}$`}이므로 정리하면 $${poly(cs)}=0$이다. $P(x)=${poly(cs)}$라 하면 $${evalT(cs, t)}$이므로 $x=${t}$는 근이고, 조립제법으로 나누면 $P(x)=${lin(t)}(${poly(quad)})$이다.`,
            `방정식을 바르게 세웠으나 인수정리로 근을 찾지 못했다.`,
            `상수항의 양의 약수를 차례로 넣어 근을 찾아도 된다.`,
            `차의 방향을 바꾸어 상수항을 잘못 썼다.`,
          ],
          [
            kind === "imag"
              ? `$${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${discT(1, quad[1], quad[2])}$로 음수이므로 이 방정식은 실근이 없다.`
              : `$${poly(quad)}=0$의 근은 ${orList(z.list)}이고, 길이는 양수이므로 이 근들은 버린다.`,
            `$x=${t}$를 택했으나 나머지 근을 버리는 까닭을 밝히지 않았다.`,
            kind === "imag"
              ? `$x>0$일 때 $${poly(quad)}>0$임을 보여도 된다.`
              : `나머지 근이 양수가 아님을 근의 부호로 보여도 된다.`,
            `나머지 근을 확인하지 않았다.`,
          ],
          `따라서 $x=${t}$이고, 세 모서리의 길이는 $${t}\\,\\mathrm{cm}$, $${t + a}\\,\\mathrm{cm}$, $${t + b}\\,\\mathrm{cm}$이다.`,
          `가장 긴 모서리의 길이는 $${t}+${b}=${t + b}$이므로 $${t + b}\\,\\mathrm{cm}$이다.`,
        ],
      };
    },
    check([a, b, k], form) {
      const [A, B] = [Number(a), Number(b)];
      const sides = [E("x"), E(`x+${A}`), E(`x+${B}`)];
      const vol = prodOf(sides);
      const area = prodOf([
        n(2),
        sumOf([
          prodOf([sides[0], sides[1]]),
          prodOf([sides[1], sides[2]]),
          prodOf([sides[0], sides[2]]),
        ]),
      ]);
      const gap = form === 0 ? Number(k) : -Number(k);
      const f = minus(minus(vol, area), n(gap));
      const roots = rootsOf(f);
      const good = reals(roots).filter((z) => size(z) > 0);
      need(good.length === 1);
      const x = whole(good[0]);
      const at = roots.findIndex((z) => !minus(z, good[0]).size);
      const rest = roots.filter((_, i) => i !== at);
      const [u, w] = rest;
      const D = prodOf([minus(u, w), minus(u, w)]);
      return res(
        x + Math.max(A, B),
        [vol, area],
        [f, eq("x", x)],
        imags(rest).length ? [eq("D", reduce(D))] : rest,
      );
    },
  }),
];

/** 공통인 근 r에 대하여 r^2+kr+c=0을 만족하는 k */
function solveK(r: ReturnType<typeof n>, c: string) {
  const k = val(reduce(minus(n(0), sumOf([prodOf([r, r]), E(`0${c}`)]))))
    .div(val(reduce(r)));
  return [rat(k)];
}
