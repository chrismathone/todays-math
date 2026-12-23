/**
 * HC10213 확장 판의 새 구조. 공개한 유형과 판단이 다른 문항만 둔다.
 *
 * - extremes-on-circle-condition(응용 단답): x²+y²=r²에서 y²을 없애면 숨은 범위가 양쪽으로 막힌다(|x|≤r).
 *   공개한 square-condition-restricts는 y²=ax+b라 한쪽만 막힌다.
 * - minimum-where-real-roots(심화중 단답): 실근을 가질 조건(판별식)이 a의 범위를 두 반직선의 합으로 만든다.
 *   축이 두 반직선 사이에 있으면 두 끝의 값을 견주고, 한 반직선 안이면 꼭짓점의 값이다.
 */
import { E, coef, eq, int, minus, n, need, plus, power, put, res, times, type Sum } from "../../check";
import { P, lin, sgn } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { quadRoots } from "../equations/check";
import { grid, span } from "../grid";
import { tail } from "../kit";
import { axis, readings, size } from "./check";
import { at, branchOf, compare, ends, quadT, squared, top, type Tri } from "./kit";
import { geo, pick, within } from "./xsame";

const MINIMUM = "m3-04-03-c5";
const RANGE = "h1-02-12-c1";
const DISCRIMINANT = "h1-02-08-c1";
const X = E("x");
const values = (f: Tri, lo: number, hi: number) => {
  const [h, k] = top(f);
  return [at(f, lo), at(f, hi), ...(lo < h && h < hi ? [k] : [])];
};

/* ── 응용 ─────────────────────────────────────────────────────────────── */

const circleCondition = spec({
  key: "extremes-on-circle-condition",
  format: "단답형",
  difficulty: "응용",
  title: "제곱의 합이 일정한 두 실수에서 숨은 범위가 양쪽으로 막힌 식",
  ability: "reasoning",
  plan: "조건식에서 y²을 x의 식으로 나타내 주어진 식에 넣고, y²이 0 이상이라는 것에서 x의 범위를 구한 뒤 그 범위에서 최댓값과 최솟값을 구한다.",
  why: "y²≥0에서 x의 범위가 양쪽으로 정해진다는 판단과, 그 범위에서 축의 위치를 따지는 판단이 함께 필요하다.",
  concepts: [2],
  pre: [MINIMUM, RANGE],
  // 합을 물으면 축이 범위 밖일 때 양 끝의 값 ±Br의 합이 늘 0이 되어 풀지 않고 답이 나온다. 그래서 차를 묻는다.
  prompt: `두 실수 $x$, $y$가 $x^2+y^2=@$을 만족할 때, $@$의 최댓값을 $M$, 최솟값을 $m$이라 하자. $M-m$의 값을 구하시오.`,
  args: [],
  more: {
    domain: "x²+y²=r²(r은 1~5), 식 Ay²+Bx(A는 ±1~±3, B는 -12~12에서 0이 아님)",
    when: "y²을 없앤 식의 축 x=B/(2A)가 정수이고 범위 -r≤x≤r의 끝이 아니다.",
    branch: "꼭짓점이 범위 안에 있음 / 없음",
    load: "값의 절댓값 40 이하",
    each: () => pick(grid([1, 2, 3, 4, 5, 6], [1, -1, 2, -2, 3, -3], span(-24, 24)), "extremes-on-circle-condition"),
    test: (r, A, B) => {
      if (!B) return "x항이 없음";
      const g: Tri = [-A, B, A * r * r];
      const [h] = top(g);
      return (
        (!Number.isInteger(h) && "축이 정수가 아님") ||
        ((h === r || h === -r) && "축이 끝") ||
        (!within(40, ...values(g, -r, r)) && "값이 큼")
      );
    },
    // 식 전체의 부호와 배수(A, B를 함께), x의 부호(B의 부호)를 지우면 축과 범위의 꼴만 남는다.
    twin: (r, A, B) => `ci:${geo(B / (2 * A), -r, r)}`,
    same: (r, A, B) => [`ci:${geo(B / (2 * A), -r, r)}`],
    count: 4,
  },
  make(r: number, A: number, B: number) {
    const R = r * r;
    const g: Tri = [-A, B, A * R];
    const e = ends(g, -r, r);
    const v = e.max - e.min;
    const expr = `${A === 1 ? "" : A === -1 ? "-" : A}y^2${sgn(B)}x`;
    return {
      branch: branchOf(e),
      slots: [R, expr],
      answer: `$${v}$`,
      steps: [
        `$x^2+y^2=${R}$에서 $y^2=${R}-x^2$이다. $y$는 실수이므로 $y^2\\ge 0$이고, $${R}-x^2\\ge 0$에서 $-${r}\\le x\\le ${r}$이다.`,
        `주어진 식에 $y^2=${R}-x^2$을 넣어 정리한 식을 $g(x)$라 하면 $g(x)=${A === 1 ? "" : A === -1 ? "-" : A}(${R}-x^2)${sgn(B)}x=${squared(g)}$이다.`,
        ...compare(g, -r, r, "g"),
        `따라서 $M=${e.max}$, $m=${e.min}$이므로 $M-m=${v}$이다.`,
      ],
    };
  },
  check([R, f]) {
    const F = E(f);
    const A = size(coef(F, "y", 2));
    need(A !== 0, "y²의 항이 없습니다.");
    const r = Math.sqrt(int(R));
    need(Number.isInteger(r) && r > 0, "범위의 끝이 정수가 아닙니다.");
    // y²을 R-x²으로 바꾼다(y의 일차항은 없다).
    const g: Sum = plus(minus(F, times(n(A), power(E("y"), 2))), times(n(A), minus(n(r * r), power(X, 2))));
    const vals = readings(g, -r, r, "g");
    const ys = vals.map((v) => size((v as { value: Sum }).value));
    return res(Math.max(...ys) - Math.min(...ys), [eq("g(x)", g)], vals);
  },
});

/* ── 심화중 ───────────────────────────────────────────────────────────── */

/** 실근을 가질 조건 a≤α 또는 a≥β와 f(a)=a²+ma의 최솟값 */
function realRoots(al: number, be: number, m: number) {
  const f: Tri = [1, m, 0];
  const [h, k] = top(f);
  const gap = al < h && h < be;
  const v = gap ? Math.min(at(f, al), at(f, be)) : k;
  return { f, h, k, gap, v };
}
const whereRealRoots = spec({
  key: "minimum-where-real-roots",
  format: "단답형",
  difficulty: "심화중",
  title: "실근을 가질 조건으로 정해진 두 범위에서의 최솟값",
  ability: "reasoning",
  plan: "판별식이 0 이상이라는 조건에서 a의 범위를 구하면 두 범위의 합이 된다. 축이 그 사이에 있는지, 한 범위 안에 있는지로 최솟값의 자리를 정한다.",
  why: "판별식으로 범위를 만드는 판단과, 범위가 둘로 나뉠 때 축이 어디에 있는지에 따라 값을 견주는 판단이 함께 필요하다.",
  concepts: [2],
  pre: [MINIMUM, DISCRIMINANT],
  prompt: `실수 $a$에 대하여 $x$에 대한 이차방정식 $x^2-2ax@=0$이 실근을 가질 때, $a^2@a$의 최솟값을 구하시오.`,
  args: [],
  more: {
    domain: "판별식의 두 근 α<β(α는 -5~3, β-α는 1~6), 식 a²+ma(m은 -10~10의 0이 아닌 짝수)",
    when: "축 a=-m/2가 α, β와 같지 않고, 축이 α와 β 사이에 있으면 f(α)≠f(β)이다(최솟값을 가지는 a가 하나).",
    branch: "축이 두 범위 사이에 있음 / 축이 한 범위 안에 있음",
    load: "값의 절댓값 40 이하",
    each: () =>
      pick(
        grid(span(-5, 3), span(1, 6), span(-5, 5).map((v) => 2 * v)).map(
          ([al, d, m]) => [al, al + d, m] as [number, number, number],
        ),
        "minimum-where-real-roots",
      ),
    test: (al, be, m) => {
      if (!m) return "a의 일차항이 없음";
      const { f, h, gap } = realRoots(al, be, m);
      return (
        ((h === al || h === be) && "축이 끝") ||
        (gap && at(f, al) === at(f, be) && "두 끝의 값이 같음") ||
        ((!al || !be) && "근이 0") ||
        (!within(40, at(f, al), at(f, be), top(f)[1], al * be) && "값이 큼")
      );
    },
    // 평행이동(a→a+c)과 좌우 대칭을 지우면 축과 두 근의 자리의 꼴만 남는다.
    twin: (al, be, m) => `dr:${geo(-m / 2, al, be)}`,
    same: (al, be, m) => [`dr:${geo(-m / 2, al, be)}`],
    count: 4,
  },
  make(al: number, be: number, m: number) {
    const { f, h, k, gap, v } = realRoots(al, be, m);
    const p = al + be;
    const q = -al * be;
    // 상수항 pa+q: D/4=a²-(pa+q)=(a-α)(a-β)
    const c = P.coef([p, q], "a");
    const [fa, fb] = [at(f, al), at(f, be)];
    const near = fa < fb ? al : be;
    return {
      branch: gap ? "축이 두 범위 사이에 있음" : "축이 한 범위 안에 있음",
      slots: [tail(c), sgn(m)],
      answer: `$${v}$`,
      steps: [
        `이차방정식의 판별식을 $D$라 하면 $\\dfrac{D}{4}=a^2-(${c.tex})=${quadT([1, -p, -q], "a")}=${lin(al, "a")}${lin(be, "a")}$이다.`,
        `실근을 가지려면 $\\dfrac{D}{4}\\ge 0$이어야 하므로 $a\\le ${al}$ 또는 $a\\ge ${be}$이다.`,
        `주어진 식을 $f(a)$라 하면 $f(a)=${squared(f, "a")}$이므로 그래프는 아래로 볼록하고 축은 $a=${h}$이다.`,
        gap
          ? `축 $a=${h}$는 $${al}<a<${be}$에 있어 $a$의 범위에 속하지 않는다. 그래프가 아래로 볼록하므로 최솟값은 축에 가까운 두 범위의 끝 $a=${al}$, $a=${be}$ 가운데 한 곳에서 가진다. $f(${al})=${fa}$, $f(${be})=${fb}$이므로 $a=${near}$에서 최솟값 $${v}$를 가진다.`
          : `축 $a=${h}$는 ${h < al ? `$a\\le ${al}$` : `$a\\ge ${be}$`}에 속하므로 $a=${h}$에서 최솟값 $f(${h})=${k}$를 가진다.`,
        `따라서 구하는 최솟값은 $${v}$이다.`,
      ],
    };
  },
  check([c, m]) {
    // 상수항 pa+q. D/4 = a²-(pa+q)
    const D4 = minus(E("a^2"), E(`0${c}`));
    const [r1, r2] = quadRoots(D4, "a").map((z) => size(z));
    const [al, be] = [Math.min(r1, r2), Math.max(r1, r2)];
    need(al < be, "두 근이 같습니다.");
    const f = E(`a^2${m}a`);
    const h = size(axis(f, "a"));
    const fa = size(put(f, "a", al));
    const fb = size(put(f, "a", be));
    const gap = al < h && h < be;
    const v = gap ? Math.min(fa, fb) : size(put(f, "a", h));
    return res(
      v,
      [eq("\\dfrac{D}{4}", D4)],
      gap ? [eq(`f(${al})`, fa), eq(`f(${be})`, fb)] : [eq(`f(${h})`, v)],
    );
  },
});

export const x13Extra: readonly HighSpec[] = [circleCondition, whereRealRoots];
