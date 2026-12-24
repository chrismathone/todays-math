/**
 * HC10221 인수분해가 되지 않는 연립이차방정식 — 심화상.
 *
 * 어느 식을 먼저 묶을지, 나온 경우 가운데 무엇을 버릴지, 문자가 움직일 때 어디에서 값이 가장 큰지를 학생이 스스로
 * 정한다. 해의 조건은 판별식과 일차부등식으로만 따지고, 이차부등식은 쓰지 않는다. 검산은 발문의 식을 다시 풀거나
 * 문자에 수를 넣어 실제로 풀어 보는 다른 길로 한다.
 */
import { coef, eq, minus, n, need, plus, put, rat, res, solveLinear, times, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { express, pairsText, real, side, size, solveSystem } from "./check";
import {
  SYSTEM,
  cases,
  discV,
  factorT,
  ft,
  linT,
  quadIn,
  rootsOf,
  pt,
  settle,
  sgn,
  slips,
  times1,
  wrapT,
  xy,
} from "./kit";
import { DIAGONAL, DISC, FACTOR, PYTHAGORAS, SUBST, close, realPairs } from "./s19a";
import { kOf, lf, lineT } from "./s20a";
import { ROOTS_OF, SUM_PRODUCT, coefXY, homogeneous, homoInto, noConstant, unfactored } from "./s21a";

/** 앞에 붙이는 항. 0이면 쓰지 않는다. `+3x`, `-y` */
const tm = (v: number, body: string) =>
  v ? `${v < 0 ? "-" : "+"}${body ? times1(Math.abs(v), body) : Math.abs(v)}` : "";
/** 정수에 아주 가까우면 그 정수, 아니면 NaN */
const whole = (w: number) => (Math.abs(w - Math.round(w)) < 1e-9 ? Math.round(w) + 0 : NaN);
/** 앞에 더하는 식. 음수로 시작하지 않으면 `+`를 붙이고, `0`이면 쓰지 않는다. */
const plusT = (t: string) => (t === "0" ? "" : t.startsWith("-") ? t : `+${t}`);

/* ── 심화상 ── */
export const top21: readonly HighSpec[] = [
  spec({
    key: "sum-of-constants-from-common-positive-pair-of-two-systems",
    format: "객관식",
    difficulty: "심화상",
    title: "두 연립방정식의 공통인 해 가운데 x, y가 모두 양수인 것으로 구하는 두 상수의 합",
    ability: "reasoning",
    plan: "공통인 해는 상수 a, b가 없는 두 이차방정식을 함께 만족시키므로, 그 두 식의 상수항을 없애 인수분해하고 x>0, y>0인 해를 고른 뒤 두 일차방정식에 넣어 a, b를 구한다.",
    why: "네 식 가운데 먼저 풀 두 식을 스스로 고르고, 두 이차방정식의 해 가운데 x, y가 모두 양수인 것 하나를 가려야 한다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    prompt: `두 연립방정식 $${cases("@", "@")}$, $${cases("@", "@")}$의 공통인 해 가운데 $x>0$, $y>0$인 것이 있을 때, 상수 $a$, $b$에 대하여 $a+b$의 값은?`,
    args: [
      [[3, -5, -4], 8, [5, -8, -9], 12, 2, 4, 4],
      [[3, -3, 4], 10, [5, -4, 3], 15, -3, -2, 0],
      [[3, -2, -6], 8, [4, -4, -5], 12, -3, -5, 1],
      [[1, -3, 6], 6, [2, -5, 7], 10, -2, 1, 2],
      [[1, -3, 4], 8, [4, -7, 1], 12, 3, -1, 3],
    ] as [Q1: number[], c1: number, Q2: number[], c2: number, a: number, b: number, under: number][],
    make(Q1: number[], c1: number, Q2: number[], c2: number, a: number, b: number, under: number) {
      const [e1, e2] = [`${xy([...Q1, 0, 0, 0])}=${c1}`, `${xy([...Q2, 0, 0, 0])}=${c2}`];
      unfactored(e1, e2);
      const cut = noConstant(Q1, c1, Q2, c2);
      need(Math.abs(cut.mf) !== 1 && Math.abs(cut.mg) !== 1, "한 식에만 수를 곱하면 됩니다.");
      const [s, r] = [...cut.lines].sort((u, v) => u - v);
      need(s < 0 && r > 0, "x, y가 모두 양수인 경우가 하나로 정해지지 않습니다.");
      const y0 = Math.sqrt(c1 / kOf(Q1, r));
      need(Number.isInteger(y0), "공통인 해가 정수가 아닙니다.");
      const x0 = r * y0;
      const [r1, r2] = [a * x0 + b * y0, b * x0 - a * y0];
      const ans = a + b;
      const raw = [0, 1, 2].map((i) => cut.mf * Q1[i] - cut.mg * Q2[i]);
      // 점 (x, y)를 두 일차방정식에 넣어 푼 a+b
      const sumAt = (x: number, y: number) => {
        const d = x * x + y * y;
        return (r1 * x - r2 * y) / d + (r1 * y + r2 * x) / d;
      };
      const t2 = c1 / kOf(Q1, s);
      const t = t2 > 0 ? Math.sqrt(t2) : NaN;
      const other = [1, -1].map((g): [number, string] => {
        const w = Number.isFinite(t) ? whole(sumAt(g * s * t, g * t)) : NaN;
        return [
          w,
          Number.isFinite(w) ? `$${lineT(s)}$에서 나온 해 $${pt(ft(g * s * t), ft(g * t))}$을 대입했다.` : "",
        ];
      });
      return {
        branch: cut.H[1] ? "상수항을 없앤 식에 xy항이 있음" : "상수항을 없앤 식에 xy항이 없음",
        slots: [e1, `ax+by=${r1}`, e2, `bx-ay=${r2}`],
        answer: `$${ans}$`,
        steps: [
          `공통인 해는 $${e1}$과 $${e2}$를 함께 만족시킨다. 앞의 식의 양변에 $${cut.mf}$를, 뒤의 식의 양변에 $${cut.mg}$를 곱하여 빼면 상수항이 없어져 $${xy([...raw, 0, 0, 0])}=0$${raw[0] === cut.H[0] ? "" : `, 곧 $${xy([...cut.H, 0, 0, 0])}=0$`}이다.`,
          `좌변을 인수분해하면 $(${lf(s)})(${lf(r)})=0$이므로 $${lineT(s)}$ 또는 $${lineT(r)}$이다.`,
          `$${lineT(s)}$이면 $y>0$일 때 $x<0$이므로 $x>0$, $y>0$인 해가 없다.`,
          `$${lineT(r)}$를 $${e1}$에 대입하면 ${homoInto(Q1, r, c1)}이다. $y>0$이므로 $y=${y0}$이고, $x=${x0}$이다.`,
          `$x=${x0}$, $y=${y0}$을 $ax+by=${r1}$, $bx-ay=${r2}$에 대입하면 $${times1(x0, "a")}${tm(y0, "b")}=${r1}$, $${times1(x0, "b")}${tm(-y0, "a")}=${r2}$이고, 두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이다.`,
          `따라서 $a+b=${a}${sgn(b)}=${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [whole(sumAt(-x0, -y0)), `$x>0$, $y>0$인 해를 고르지 않고 $(${-x0}, ${-y0})$을 대입했다.`],
            ...other,
            [whole(sumAt(y0, x0)), `$x$와 $y$의 값을 바꾸어 $(${y0}, ${x0})$을 대입했다.`],
            [whole((r1 + r2) / (x0 + y0)), `$bx-ay=${r2}$를 $bx+ay=${r2}$로 잘못 옮겨 적었다.`],
          ],
          under,
        ),
      };
    },
    check([p1, l1, p2, l2]) {
      const [f, g] = [side(p1), side(p2)];
      const pos = realPairs(f, g).filter(([x, y]) => size(x) > 0 && size(y) > 0);
      need(pos.length === 1, "x>0, y>0인 공통인 해가 하나가 아닙니다.");
      const [[X, Y]] = pos;
      // 점을 넣으면 a, b의 일차방정식이 된다.
      const row = (t: string) => {
        const at = put(put(side(t), "x", X), "y", Y);
        return [val(coef(at, "a", 1)), val(coef(at, "b", 1)), val(times(put(put(at, "a", 0), "b", 0), n(-1)))];
      };
      const [u, w] = [row(l1), row(l2)];
      const sol = solveLinear(
        [
          [u[0], u[1]],
          [w[0], w[1]],
        ],
        [u[2], w[2]],
      );
      need(sol.kind === "one", "a, b가 하나로 정해지지 않습니다.");
      const [A, B] = sol.kind === "one" ? sol.values : [];
      return res(rat(A.add(B)), [eq("", homogeneous(f, g)), eq("x", X), eq("y", Y), eq("a", rat(A)), eq("b", rat(B))]);
    },
  }),
  spec({
    key: "extreme-difference-of-coordinates-over-real-pairs",
    format: "객관식",
    difficulty: "심화상",
    title: "x+y와 xy로 바꾸어 푼 실수인 해에서 x-y의 최댓값 또는 최솟값",
    ability: "reasoning",
    plan: "x+y=u, xy=v로 놓아 v를 없앤 u의 이차방정식을 풀고, u마다 t^2-ut+v=0의 판별식으로 실수인 해인지 가린 뒤 (x-y)^2=u^2-4v에서 나온 x-y의 값을 모두 견준다.",
    why: "u의 두 값 가운데 실수인 해가 되는 것만 남기고, x-y가 양수와 음수 두 값을 가진다는 것까지 따져 가장 크거나 작은 값을 골라야 한다.",
    concepts: [3, 4],
    pre: [SUM_PRODUCT, ROOTS_OF, DISC],
    prompt: [
      `연립방정식 $${SYSTEM}$의 실수인 해 $(x, y)$에 대하여 $x-y$의 최댓값은?`,
      `연립방정식 $${SYSTEM}$의 실수인 해 $(x, y)$에 대하여 $x-y$의 최솟값은?`,
    ],
    args: [
      [1, -3, 49, 58, 0, 4],
      [1, -5, 39, 64, 0, 3],
      [-1, -5, 19, -6, 0, 2],
      [1, -5, 19, 24, 1, 1],
      [1, -4, 9, 18, 1, 0],
    ] as [beta: number, p: number, A: number, B: number, form: number, under: number][],
    make(beta: number, p: number, A: number, B: number, form: number, under: number) {
      need(Math.abs(beta) === 1, "xy의 계수는 1이나 -1이다.");
      // x^2+βxy+y^2=u^2-mv (m=2-β). 첫째 식에 2를, 둘째 식에 m을 곱하여 빼면 βu^2-mpu=2A-mB
      const m = 2 - beta;
      const cs = [beta, -m * p, -(2 * A - m * B)].map((c) => c * beta + 0);
      const [[n1, d1], [n2, d2]] = rootsOf(cs);
      need(d1 === 1 && d2 === 1, "u가 정수가 아닙니다.");
      const us = [n1, n2];
      const vs = us.map((u) => (u * u - A) / m);
      need(vs.every(Number.isInteger), "v가 정수가 아닙니다.");
      need(us.every((u, i) => u * u - 2 * vs[i] + p * u === B), "둘째 식에 맞지 않습니다.");
      const Ds = us.map((u, i) => u * u - 4 * vs[i]);
      need(Ds.every((D) => D !== 0), "중근인 경우가 있습니다.");
      const ok = [0, 1].filter((i) => Ds[i] > 0);
      need(ok.length > 0, "실수인 해가 없습니다.");
      const roots = ok.map((i) => Math.sqrt(Ds[i]));
      need(roots.every(Number.isInteger), "x-y가 정수가 아닙니다.");
      const top = Math.max(...roots);
      const sg = form ? -1 : 1;
      const ans = sg * top;
      const name = form ? "최솟값" : "최댓값";
      const realU = ok.map((i) => us[i]);
      const uTop = us[ok[roots.indexOf(top)]];
      // (x-y)^2을 다른 식으로 잘못 계산하고, 그 값이 0 이상인 경우를 실수인 해로 본 풀이
      const wrongId = (g: (u: number, v: number) => number) => {
        const gs = [0, 1].map((i) => g(us[i], vs[i])).filter((w) => w >= 0);
        const rs = gs.map((w) => Math.sqrt(w));
        return gs.length && rs.every(Number.isInteger) ? sg * Math.max(...rs) : NaN;
      };
      const first = `x^2${beta > 0 ? "+" : "-"}xy+y^2`;
      const vals = ok.flatMap((i) => [Math.sqrt(Ds[i]), -Math.sqrt(Ds[i])]).sort((u, v) => u - v);
      return {
        branch: ok.length === 2 ? "두 경우 모두 실수인 해" : "한 경우에서만 실수인 해",
        form,
        slots: [`${first}=${A}`, `x^2+y^2${tm(p, "x")}${tm(p, "y")}=${B}`],
        answer: `$${ans}$`,
        steps: [
          `$x+y=u$, $xy=v$로 놓으면 $${first}=(x+y)^2-${m === 1 ? "" : m}xy$, $x^2+y^2=(x+y)^2-2xy$이므로 두 식은 $u^2-${m === 1 ? "" : m}v=${A}$, $u^2-2v${tm(p, "u")}=${B}$이다.`,
          `${m === 1 ? "첫째 식의 양변에 $2$를 곱하여 둘째 식을 빼면" : `첫째 식의 양변에 $2$를, 둘째 식의 양변에 $${m}$을 곱하여 빼면`} ${beta === 1 && 2 * A === m * B ? "" : `$${quadIn([beta, -m * p, 0], "u")}=${2 * A - m * B}$, 곧 `}$${quadIn(cs as [number, number, number], "u")}=0$이고, $${factorT(cs, "u")}=0$에서 $u=${n1}$ 또는 $u=${n2}$이다.`,
          ...us.map((u, i) => {
            const [v, D] = [vs[i], Ds[i]];
            const head = `$u=${u}$이면 $v=${v}$이고, $x$, $y$는 $${quadIn([1, -u, v], "t")}=0$의 두 근이다.`;
            if (D < 0) return `${head} 판별식이 $${discV([1, -u, v])}$로 음수이므로 $x$, $y$는 실수가 아니다.`;
            const w = Math.sqrt(D);
            return `${head} 판별식이 $${discV([1, -u, v])}$로 양수이므로 $x$, $y$는 실수이고, $(x-y)^2=(x+y)^2-4xy=${D}$이므로 $x-y=${w}$ 또는 $x-y=${-w}$이다.`;
          }),
          `따라서 $x-y$가 가질 수 있는 값은 ${vals.map((w) => `$${w}$`).join(", ")}이고, ${name}은 $${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [-ans, `$x-y$의 ${form ? "최댓값" : "최솟값"}을 구했다.`],
            [top * top, "$x-y$의 값 대신 $(x-y)^2$의 값을 답했다."],
            [ok.length === 2 ? sg * Math.min(...roots) : NaN, `$u=${uTop}$인 경우를 빠뜨렸다.`],
            [form ? Math.min(...realU) : Math.max(...realU), `$x-y$ 대신 $x+y$의 ${name}을 구했다.`],
            [wrongId((u, v) => u * u + 4 * v), "$(x-y)^2=(x+y)^2+4xy$로 잘못 계산하고, 이 값이 $0$ 이상인 경우를 모두 실수인 해로 보았다."],
            [wrongId((u, v) => u * u - 2 * v), "$(x-y)^2=(x+y)^2-2xy$로 잘못 계산하고, 이 값이 $0$ 이상인 경우를 모두 실수인 해로 보았다."],
            [wrongId((u, v) => u * u - v), "$(x-y)^2=(x+y)^2-xy$로 잘못 계산하고, 이 값이 $0$ 이상인 경우를 모두 실수인 해로 보았다."],
          ],
          under,
        ),
      };
    },
    check([a, b], form) {
      const [f, g] = [side(a), side(b)];
      const pairs = realPairs(f, g);
      need(pairs.length > 0, "실수인 해가 없습니다.");
      const ds = pairs.map(([x, y]) => minus(x, y));
      const pick = ds.reduce((m, d) => ((form ? size(d) < size(m) : size(d) > size(m)) ? d : m));
      const us = [...new Set(solveSystem(f, g).map(([x, y]) => size(plus(x, y))))];
      return res(pick, us.map((u) => eq("u", u)), [eq("x-y", pick)]);
    },
  }),
  spec({
    key: "largest-plus-smallest-positive-coordinate-sum-as-product-constant-varies",
    format: "단답형",
    difficulty: "심화상",
    title: "xy=k의 k가 범위 안에서 변할 때 x+y>0인 실수인 해의 x+y의 최댓값과 최솟값의 합",
    ability: "reasoning",
    plan: "x+y=u로 놓아 u^2을 k의 일차식으로 나타낸다. x, y가 실수일 조건(판별식 u^2-4k≥0)과 u가 양수일 조건(u^2>0)을 k의 일차부등식으로 하나씩 풀고, 주어진 범위와 함께 만족시키는 k의 범위를 고른다. u^2이 k와 함께 커지는지 작아지는지로 경우를 나누어, 판별식의 끝과 주어진 범위의 끝에서 최댓값과 최솟값을 찾는다.",
    why: "판별식과 u가 양수일 조건 가운데 어느 것이 k의 범위를 정하는지 가려야 하고, xy의 계수에 따라 u^2이 k가 클수록 커지기도 하고 작을수록 커지기도 하므로 경우를 나누어야 한다. 최댓값과 최솟값의 한쪽은 판별식의 끝(x=y)에서, 다른 쪽은 주어진 범위의 끝에서 나와, 판별식을 빼면 한쪽 끝이 없어지고 주어진 범위를 빼면 다른 쪽 끝이 없어진다.",
    concepts: [3, 4],
    pre: [SUM_PRODUCT, ROOTS_OF, DISC],
    prompt: `$k$의 값이 $@$ 이상인 실수 전체에서 변한다. 각 $k$에 대하여 연립방정식 $${cases("@", "xy=k")}$의 실수인 해 $(x, y)$ 가운데 $x+y>0$인 것을 모두 모을 때, $x+y$의 최댓값과 최솟값의 합을 구하시오.`,
    // 판별식의 끝과 주어진 범위의 끝이 모두 답을 정하도록 고른 값(독립 재검토 HC10221 131 ~ 135 — 실수 조건이 답에 쓰이게).
    args: [
      [1, 1, 12, -3],
      [2, -1, 27, 1],
      [1, 3, 20, -5],
      [2, -3, 16, 8],
      [1, 8, 10, -1],
    ] as [a: number, b: number, A: number, g: number][],
    make(a: number, b: number, A: number, g: number) {
      // a(u^2-2k)+bk=A 에서 au^2=A+mk, a(u^2-4k)=A-pk
      const [p, m] = [2 * a + b, 2 * a - b];
      need(p > 0 && m !== 0 && b !== 0, "판별식이 k의 위쪽 끝을 주지 않습니다.");
      const alpha = A / p;
      const s = Math.sqrt(alpha);
      need(Number.isInteger(s) && s > 0, "판별식의 끝에서 x=y가 양의 정수가 아닙니다.");
      // 주어진 범위의 끝 g가 판별식의 끝보다 작아야 범위 안에 실수인 해가 있고 두 끝이 모두 쓰인다.
      need(g < alpha, "주어진 범위의 끝이 판별식의 끝보다 작지 않습니다.");
      // u가 양수일 조건의 끝: m>0 이면 k>-A/m(아래쪽), m<0 이면 k<-A/m(위쪽)
      const edge = -A / m;
      need(m > 0 ? g > edge : alpha < edge, "u가 양수일 조건이 범위의 끝을 정합니다.");
      const T2 = (A + m * g) / a;
      const t = Math.sqrt(T2);
      need(Number.isInteger(t) && t > 0, "주어진 범위의 끝에서 x+y가 정수가 아닙니다.");
      const [hi, lo] = m > 0 ? [2 * s, t] : [t, 2 * s];
      const ans = hi + lo;
      // 주어진 범위의 끝만 넣은 값, 판별식의 끝만 넣은 값이 정답과 같으면 안 된다.
      need(t !== ans && 2 * t !== ans && 4 * s !== ans, "한쪽 끝만 넣어도 정답이 나옵니다.");
      const lead = (w: string) => (a === 1 ? w : `${a}(${w})`);
      const au = times1(a, "u^2");
      const upEdge = m > 0;
      return {
        branch: upEdge ? "u^2이 k가 클수록 커짐 — 최댓값이 판별식의 끝" : "u^2이 k가 작을수록 커짐 — 최솟값이 판별식의 끝",
        slots: [`${g}`, `${xy([a, b, a, 0, 0, 0])}=${A}`],
        answer: `$${ans}$`,
        steps: [
          `$x+y=u$로 놓으면 $x^2+y^2=(x+y)^2-2xy=u^2-2k$이므로 첫째 식은 $${lead("u^2-2k")}${tm(b, "k")}=${A}$, 곧 $${au}=${A}${tm(m, "k")}$이다.`,
          "$x$, $y$는 $t^2-ut+k=0$의 두 근이므로, $x$, $y$가 실수이고 $x+y>0$인 것은 $u$가 양수이고 판별식 $u^2-4k$가 $0$ 이상인 것과 같다. $x=y$인 해도 실수인 해이므로 판별식이 $0$인 경우도 넣는다.",
          `판별식에서 $${lead("u^2-4k")}=${A}${tm(m, "k")}${tm(-4 * a, "k")}=${A}${tm(-p, "k")}\\ge 0$이므로 $k\\le ${alpha}$이다. $u$가 양수이려면 $u^2>0$, 곧 $${A}${tm(m, "k")}>0$이어야 하므로 $k${upEdge ? ">" : "<"}${ft(edge)}$이다.`,
          upEdge
            ? `$${g}>${ft(edge)}$이므로 주어진 범위 안에서는 $u$가 양수일 조건이 늘 성립하고, 판별식의 조건과 주어진 범위를 함께 만족시키는 $k$의 범위는 $${g}\\le k\\le ${alpha}$이다.`
            : `$${alpha}<${ft(edge)}$이므로 판별식의 조건을 만족시키면 $u$가 양수일 조건도 성립하고, 판별식의 조건과 주어진 범위를 함께 만족시키는 $k$의 범위는 $${g}\\le k\\le ${alpha}$이다.`,
          `$${au}=${A}${tm(m, "k")}$는 $k$가 ${upEdge ? "클수록" : "작을수록"} 커지므로, $u^2$은 $k=${upEdge ? alpha : g}$일 때 가장 크고 $k=${upEdge ? g : alpha}$일 때 가장 작다. $k=${alpha}$이면 $u^2=${4 * alpha}$, $k=${g}$이면 $u^2=${T2}$이므로 $u$의 최댓값은 $${hi}$, 최솟값은 $${lo}$이다.`,
          `$k=${alpha}$일 때는 $u^2-4k=0$이므로 $x=y=${s}$인 해가 있다. $k=${g}$일 때는 $u^2-4k=${T2 - 4 * g}>0$이므로 $x$, $y$는 $${quadIn([1, -t, g], "t")}=0$의 서로 다른 두 실근이고 $x+y=${t}$인 해가 있다.`,
          `따라서 구하는 합은 $${hi}+${lo}=${ans}$이다.`,
        ],
      };
    },
    check([gT, q]) {
      const f = side(q);
      const [a, b, c] = [coefXY(f, 2, 0), coefXY(f, 1, 1), coefXY(f, 0, 2)];
      need(a === c && a > 0 && !coefXY(f, 1, 0) && !coefXY(f, 0, 1), "꼴이 다릅니다.");
      const A = -coefXY(f, 0, 0);
      const g = Number(gT);
      // k=j/den 마다 첫째 식에서 x^2+y^2=S를 구한다. xy=k, x^2+y^2=S인 실수 x, y가 있는 것은 S≥2|k|와 같고,
      // 그때 x+y의 값은 ±√(S+2k)이다. 판별식을 쓰지 않고 정수 계산으로 가린다.
      const den = 12;
      const edge = 60 * den;
      const scan = (inRange: (k: number) => boolean) => {
        let [hi, lo, hiAt, loAt] = [-Infinity, Infinity, NaN, NaN];
        for (let j = -edge; j <= edge; j++) {
          if (!inRange(j / den)) continue;
          const P = A * den - b * j; // S = P/(a·den)
          if (P < 2 * a * Math.abs(j)) continue;
          const w = P + 2 * a * j; // (x+y)^2 = w/(a·den)
          if (w <= 0) continue;
          if (w > hi) [hi, hiAt] = [w, j];
          if (w < lo) [lo, loAt] = [w, j];
        }
        const top = Math.sqrt(hi / (a * den));
        const bottom = Math.sqrt(lo / (a * den));
        const open = !(Math.abs(hiAt) < edge && Math.abs(loAt) < edge);
        return { top, bottom, hiAt, loAt, open };
      };
      const got = scan((k) => k >= g);
      need(!got.open, "최댓값이나 최솟값이 재는 끝에 닿습니다.");
      const [M, m] = [whole(got.top), whole(got.bottom)];
      need(Number.isInteger(M) && Number.isInteger(m) && m > 0, "최댓값과 최솟값이 정수가 아닙니다.");
      // 주어진 범위를 빼면 최솟값이 0으로 다가가거나 최댓값이 한없이 커져 답이 달라진다.
      const loose = scan(() => true);
      need(loose.open || !close(loose.top + loose.bottom, M + m), "k의 범위를 빼도 답이 같습니다.");
      // x+y>0을 빼면 x+y는 ±로 짝지어 나오므로 최댓값과 최솟값의 합은 0이다.
      need(M + m !== 0, "x+y>0을 빼도 답이 같습니다.");
      return res(n(M + m), [eq("k", n(got.hiAt, den)), eq("k", n(got.loAt, den)), eq("u^2", M * M), eq("u^2", m * m)]);
    },
  }),
  spec({
    key: "sum-of-two-digit-numbers-from-digit-form-and-reversal-difference",
    format: "단답형",
    difficulty: "심화상",
    title: "각 자리의 숫자의 제곱의 합에서 곱을 뺀 값과 자리를 바꾼 수와의 차로 찾는 두 자리 자연수의 합",
    ability: "problem_solving",
    plan: "두 숫자를 x, y로 놓아 자리를 바꾼 수와의 차를 9(x-y)로 나타내고, (x-y)^2과 주어진 식으로 xy와 x+y를 구한 뒤 x-y의 두 경우마다 두 자리 자연수인지 확인한다.",
    why: "차의 부호를 모르므로 x-y의 두 경우를 나누어야 하고, 주어진 식에서 xy와 (x+y)^2을 끌어내는 계수를 정해야 하며, 십의 자리의 숫자가 0이 되는 경우를 버려야 한다.",
    concepts: [3, 5],
    pre: [SUM_PRODUCT, SUBST],
    prompt:
      "두 자리 자연수 가운데 십의 자리의 숫자와 일의 자리의 숫자의 제곱의 합에서 두 숫자의 곱을 뺀 값이 $@$이고, 이 수와 이 수의 십의 자리의 숫자와 일의 자리의 숫자를 바꾼 수의 차가 $@$인 것을 모두 더한 값을 구하시오.",
    args: [
      [5, 2],
      [7, 0],
      [7, 3],
      [9, 3],
      [5, 0],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      need(a > b && b >= 0 && a <= 9, "두 숫자가 맞지 않습니다.");
      const [S, d] = [a * a - a * b + b * b, a - b];
      const [v, s] = [a * b, a + b];
      const ans = b ? 11 * (a + b) : 10 * a;
      return {
        branch: b ? "두 경우 모두 두 자리 자연수" : "한 경우는 십의 자리의 숫자가 0",
        slots: [`${S}`, `${9 * d}`],
        answer: `$${ans}$`,
        steps: [
          `십의 자리의 숫자를 $x$, 일의 자리의 숫자를 $y$라 하면 $x^2-xy+y^2=${S}$이다. 이 수는 $10x+y$, 바꾼 수는 $10y+x$이고 $(10x+y)-(10y+x)=9(x-y)$이므로, 두 수의 차가 $${9 * d}$이면 $x-y=${d}$ 또는 $x-y=${-d}$이다.`,
          `어느 경우든 $(x-y)^2=${d * d}$이므로 $xy=(x^2-xy+y^2)-(x-y)^2=${S}-${d * d}=${v}$이고, $(x+y)^2=(x^2-xy+y^2)+3xy=${v ? `${S}+${3 * v}=` : ""}${s * s}$이다. $x+y\\ge 0$이므로 $x+y=${s}$이다.`,
          b
            ? `$x-y=${d}$이면 $x=${a}$, $y=${b}$이므로 이 수는 $${10 * a + b}$이고, $x-y=${-d}$이면 $x=${b}$, $y=${a}$이므로 이 수는 $${10 * b + a}$이다.`
            : `$x-y=${d}$이면 $x=${a}$, $y=0$이므로 이 수는 $${10 * a}$이고, $x-y=${-d}$이면 $x=0$이므로 두 자리 자연수가 아니다.`,
          b
            ? `따라서 구하는 값은 $${10 * a + b}+${10 * b + a}=${ans}$이다.`
            : `따라서 조건을 만족시키는 수는 $${ans}$ 하나이므로 구하는 값은 $${ans}$이다.`,
        ],
      };
    },
    check([ST, DT]) {
      const [S, D] = [Number(ST), Number(DT)];
      // 두 자리 자연수를 모두 넣어, 두 조건이 모두 있어야 합이 정해지는지 본다.
      const F = (x: number, y: number) => x * x - x * y + y * y;
      const ds = Array.from({ length: 90 }, (_, i) => [Math.floor(i / 10) + 1, i % 10] as const);
      const total = (l: readonly (readonly [number, number])[]) => l.reduce((t, [x, y]) => t + 10 * x + y, 0);
      const both = ds.filter(([x, y]) => F(x, y) === S && Math.abs(9 * (x - y)) === D);
      const onlyS = ds.filter(([x, y]) => F(x, y) === S);
      const onlyD = ds.filter(([x, y]) => Math.abs(9 * (x - y)) === D);
      need(both.length > 0, "조건에 맞는 수가 없습니다.");
      need(onlyS.length > both.length && total(onlyS) !== total(both), "차의 조건이 없어도 답이 정해집니다.");
      need(onlyD.length > both.length && total(onlyD) !== total(both), "첫째 조건이 없어도 답이 정해집니다.");
      const [[x, y]] = both;
      return res(n(total(both)), [eq("xy", x * y), eq("x+y", x + y)]);
    },
  }),
  spec({
    key: "constants-and-pairs-for-single-solution-with-moving-line",
    format: "서술형",
    difficulty: "심화상",
    title: "한 식의 우변에만 문자가 있을 때 해가 오직 한 쌍이 되는 k의 값과 그때의 해",
    ability: "reasoning",
    plan: "두 식을 빼서 k가 든 일차식을 얻고, 그것을 대입한 x의 이차방정식이 중근을 가질 조건을 k의 이차방정식으로 풀어 k마다 중근과 y를 구한다.",
    why: "k가 바뀌면 빼서 얻은 일차식도 바뀐다는 것을 보고, 해가 한 쌍이라는 말을 중근으로 바꾼 뒤 나온 k의 값 두 개를 모두 따져야 한다.",
    concepts: [1, 4],
    pre: [SUBST, DISC, FACTOR],
    prompt: `연립방정식 $${SYSTEM}$의 해가 오직 한 쌍이 되도록 하는 상수 $k$의 값과 그때의 해를 모두 구하시오. 이때 해는 순서쌍 $(x, y)$로 나타내고, 그 과정을 서술하시오.`,
    args: [
      [[1, -1, 1], -2, -4, -1, -6],
      [[1, 0, 2], 1, -2, 0, 5],
      [[2, -3, 2], 1, -4, 3, 2],
      [[1, 2, -1], 0, -2, -2, -9],
      [[1, 1, 1], 2, -3, 3, -5],
    ] as [Q: number[], al: number, d2: number, e2: number, c: number][],
    make(Q: number[], al: number, d2: number, e2: number, c: number) {
      const [A, B, C] = Q;
      const [d1, e1] = [d2 + al, e2 + 1];
      // 빼면 αx+y=k-c, 곧 y=-αx+k-c. 둘째 식에 넣으면 Lx^2+(βk+γ)x+Ck^2+ek+f=0
      const L = A - B * al + C * al * al;
      need(L > 0, "x^2의 계수가 양수가 아닙니다.");
      const beta = B - 2 * C * al;
      const gam = d2 - e2 * al - beta * c;
      const [e, f] = [e2 - 2 * C * c, C * c * c - e2 * c - c];
      const Dk = [beta * beta - 4 * L * C, 2 * beta * gam - 4 * L * e, gam * gam - 4 * L * f];
      const [, kp] = settle(Dk, "k");
      const [[k1, q1], [k2, q2]] = rootsOf(kp);
      need(q1 === 1 && q2 === 1 && k1 !== k2, "k가 서로 다른 두 정수가 아닙니다.");
      const at = (k: number) => {
        const x = -(beta * k + gam) / (2 * L);
        return { k, x, y: k - c - al * x, cs: [L, beta * k + gam, C * k * k + e * k + f] };
      };
      const [o1, o2] = [at(k1), at(k2)];
      need([o1, o2].every((o) => Number.isInteger(o.x) && Number.isInteger(o.y)), "해가 정수가 아닙니다.");
      const slots = [`${xy([A, B, C, d1, e1, 0])}=k`, `${xy([A, B, C, d2, e2, 0])}=${c}`];
      unfactored(slots[1], ...[k1, k2].map((k) => slots[0].replace(/k$/, `${k}`)));
      const yk = `${al ? `${times1(-al, "x")}+` : ""}k${sgn(-c)}`;
      const xCoef = beta ? `+(${linT(beta, gam, "k")})x` : tm(gam, "x");
      const constK = quadIn([C, e, f], "k");
      const quadK = `${times1(L, "x^2")}${xCoef}${plusT(constK)}`;
      const sq = beta ? `(${linT(beta, gam, "k")})^2` : `${wrapT(`${gam}`)}^2`;
      const four = `4${L === 1 ? "" : `\\times ${L}`}`;
      const caseOf = (o: typeof o1, other: number) =>
        [
          `$k=${o.k}$이면 $${quadIn(o.cs as [number, number, number])}=0$의 중근은 $x=${o.x}$이고, $y=${yk}$에서 $y=${o.y}$이다.`,
          "$x$만 구하고 $y$를 구하지 못했다.",
          `좌변을 $${factorT(o.cs)}$으로 인수분해하여 구해도 된다.`,
          `$y$를 구할 때 $k$에 $${other}$를 넣었다.`,
        ] as [string, string, string, string];
      const answer = `$k=${k1}$일 때 $(${o1.x}, ${o1.y})$, $k=${k2}$일 때 $(${o2.x}, ${o2.y})$`;
      return {
        branch: al ? "빼서 얻은 일차식에 x가 있음" : "빼서 얻은 일차식에 x가 없음",
        slots,
        answer,
        steps: [
          "두 식을 빼서 얻은 일차식을 대입하고, 그 이차방정식이 중근을 가질 조건으로 $k$를 구한다.",
          [
            `첫째 식에서 둘째 식을 빼면 $${xy([0, 0, 0, al, 1, 0])}=k${sgn(-c)}$${al ? `, 곧 $y=${yk}$` : ""}이다.`,
            "두 식을 뺐으나 일차식을 정리하지 못했다.",
            "둘째 식에서 첫째 식을 빼도 된다.",
            `우변을 $k${sgn(c)}$로 써서 다른 일차식을 얻었다.`,
          ],
          [
            `이것을 둘째 식에 대입하여 정리하면 $${quadK}=0$이다.`,
            "대입했으나 $x$에 대하여 정리하지 못했다.",
            "첫째 식에 대입해도 같은 식을 얻는다.",
            B
              ? "$xy$항의 부호를 잘못 써서 다른 식을 얻었다."
              : al
                ? `$(${yk})^2$을 $${times1(al * al, "x^2")}+(k${sgn(-c)})^2$으로 잘못 전개했다.`
                : `$(k${sgn(-c)})^2$을 $k^2+${c * c}$으로 잘못 전개했다.`,
          ],
          [
            `$x$의 값마다 $y$의 값이 하나씩 정해지므로 해가 오직 한 쌍이려면 이 방정식이 중근을 가져야 한다. 판별식 $D=${sq}-${four}(${constK})=0$을 정리하면 $${quadIn(kp as [number, number, number], "k")}=0$, 곧 $${factorT(kp, "k")}=0$이므로 $k=${k1}$ 또는 $k=${k2}$이다.`,
            "중근 조건은 세웠으나 $k$를 구하지 못했다.",
            "$x$에 대한 식이 완전제곱식이 되는 $k$를 찾아도 된다.",
            "판별식을 $b^2-ac$로 계산했다.",
          ],
          caseOf(o1, k2),
          caseOf(o2, k1),
          `따라서 $k=${k1}$일 때 해는 $(${o1.x}, ${o1.y})$이고, $k=${k2}$일 때 해는 $(${o2.x}, ${o2.y})$이다.`,
        ],
      };
    },
    check([fT, gT]) {
      // D(k)는 k의 이차식이므로, 해가 한 쌍인 정수 k가 둘 나오면 다른 k는 없다.
      const hits = Array.from({ length: 121 }, (_, i) => i - 60).filter((k) => {
        const [f, g] = [fT, gT].map((t) => side(t.replaceAll("k", `(${k})`)));
        return solveSystem(f, g).length === 1;
      });
      need(hits.length === 2, "해가 한 쌍인 정수 k가 둘이 아닙니다.");
      const pairs = hits.map((k) => {
        const [f, g] = [fT, gT].map((t) => side(t.replaceAll("k", `(${k})`)));
        const all = solveSystem(f, g);
        need(real(all).length === 1, "해가 실수가 아닙니다.");
        return all[0];
      });
      const [F, G] = [side(fT), side(gT)];
      const yk = express(minus(F, G), "y")[1];
      return res(
        hits.map((k, i) => `$k=${k}$일 때 ${pairsText([pairs[i]])}`).join(", "),
        [eq("y", yk)],
        [eq("", put(G, "y", yk))],
        [eq("k", hits[0]), eq("k", hits[1])],
        [eq("x", pairs[0][0]), eq("y", pairs[0][1])],
        [eq("x", pairs[1][0]), eq("y", pairs[1][1])],
      );
    },
  }),
  spec({
    key: "volume-of-box-from-height-diagonal-and-surface-area",
    format: "서술형",
    difficulty: "심화상",
    title: "높이와 대각선의 길이, 겉넓이로 구하는 직육면체의 부피",
    ability: "problem_solving",
    plan: "밑면의 두 변을 x, y로 놓아 대각선과 겉넓이의 식을 세우고, x+y=u, xy=v로 바꾸어 v를 없앤 u의 이차방정식을 푼 뒤 음수인 u를 버리고 부피를 구한다.",
    why: "두 식을 x+y와 xy로 묶고 v를 없애는 결합을 스스로 정하며, u의 두 값 가운데 길이가 되는 것과 그런 밑면이 실제로 있는지를 따져야 한다.",
    concepts: [3, 5],
    pre: [PYTHAGORAS, DIAGONAL, SUM_PRODUCT, ROOTS_OF, DISC],
    prompt: "높이가 $@$, 대각선의 길이가 $@$, 겉넓이가 $@$인 직육면체가 있다. 이 직육면체의 부피를 구하시오. 그 과정을 서술하시오.",
    args: [
      [2, 3, 6, 7],
      [1, 4, 8, 9],
      [2, 6, 9, 11],
      [4, 4, 7, 9],
      [2, 10, 11, 15],
    ] as [x: number, y: number, h: number, d: number][],
    make(x: number, y: number, h: number, d: number) {
      need(x * x + y * y + h * h === d * d, "대각선의 길이가 맞지 않습니다.");
      const [u, v] = [x + y, x * y];
      const S = 2 * (v + h * u);
      const R = d * d - h * h;
      const K = R + S;
      const cs = [1, 2 * h, -K];
      const neg = -2 * h - u;
      const V = v * h;
      const D = u * u - 4 * v;
      return {
        branch: D ? "밑면이 정사각형이 아님" : "밑면이 정사각형",
        slots: [`${h}`, `${d}`, `${S}`],
        answer: `$${V}$`,
        steps: [
          "밑면의 두 변의 길이를 $x$, $y$로 놓아 두 조건을 $x+y$와 $xy$로 나타낸다.",
          [
            `밑면의 두 변의 길이를 $x$, $y$라 하면 $x^2+y^2+${h}^2=${d}^2$에서 $x^2+y^2=${R}$이고, $2xy+2\\times ${h}(x+y)=${S}$에서 $xy+${h}(x+y)=${S / 2}$이다.`,
            "두 식 가운데 하나만 세웠다.",
            "밑면의 대각선의 길이를 먼저 구해도 된다.",
            `겉넓이를 $xy+${h}(x+y)=${S}$로 세웠다.`,
          ],
          [
            `$x+y=u$, $xy=v$로 놓으면 $u^2-2v=${R}$, $v+${h}u=${S / 2}$이고, 둘째 식의 $2$배를 첫째 식에 더하면 $u^2+${2 * h}u=${K}$이다.`,
            "$u$, $v$의 식은 세웠으나 $v$를 없애지 못했다.",
            `$v=${S / 2}-${h}u$를 대입해도 된다.`,
            "$x^2+y^2=u^2+2v$로 바꾸었다.",
          ],
          [
            `$${factorT(cs, "u")}=0$에서 $u=${neg}$ 또는 $u=${u}$이고, $u=x+y>0$이므로 $u=${u}$이다.`,
            "음수인 $u$를 버리지 않았다.",
            "근의 공식으로 풀어도 된다.",
            `부호를 잘못 써서 $u=${-u}$ 또는 $u=${-neg}$로 구했다.`,
          ],
          [
            `$v=${S / 2}-${h}\\times ${u}=${v}$이고, $x$, $y$를 두 근으로 하는 $${quadIn([1, -u, v], "t")}=0$의 판별식이 $${discV([1, -u, v])}$${D ? "로 양수이고" : "이고"} 두 근의 합과 곱이 양수이므로 ${D ? "$x$, $y$는 서로 다른 양수로 정해진다" : "$x=y$인 양수로 정해져 밑면은 정사각형이다"}.`,
            "$v$만 구하고 밑면이 있는지 확인하지 못했다.",
            `$${quadIn([1, -u, v], "t")}=0$을 풀어 $x$, $y$를 구해도 된다.`,
            `$v=${S / 2}+${h}\\times ${u}$로 계산했다.`,
          ],
          [
            `부피는 $xy\\times ${h}=${v}\\times ${h}=${V}$이다.`,
            "부피의 식은 세웠으나 값을 구하지 못했다.",
            "$x$, $y$를 구해 높이와 곱해도 된다.",
            `부피를 $(x+y)\\times ${h}$로 계산했다.`,
          ],
          `따라서 직육면체의 부피는 $${V}$이다.`,
        ],
      };
    },
    check([hT, dT, sT]) {
      const [h, d, S] = [Number(hT), Number(dT), Number(sT)];
      need(S % 2 === 0, "겉넓이가 짝수가 아닙니다.");
      const base = realPairs(side(`x^2+y^2=${d * d - h * h}`), side(`xy+${h}x+${h}y=${S / 2}`)).filter(
        ([x, y]) => size(x) > 0 && size(y) > 0,
      );
      need(base.length > 0, "밑면이 없습니다.");
      const vols = [...new Set(base.map(([x, y]) => Math.round(size(times(x, y)) * h * 1e6)))];
      need(vols.length === 1, "부피가 하나로 정해지지 않습니다.");
      const [[X, Y]] = base;
      const v: Sum = times(X, Y);
      return res(
        times(v, n(h)),
        [eq("x^2+y^2", d * d - h * h)],
        [eq("", d * d - h * h + S)],
        [eq("u", plus(X, Y))],
        [eq("v", v)],
        [eq("", times(v, n(h)))],
      );
    },
  }),
];
