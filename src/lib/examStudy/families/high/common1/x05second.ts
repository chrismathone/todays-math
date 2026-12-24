/**
 * HC10105 다항식의 나눗셈(1) — 둘째 회차의 새 유형(2026-12-24 시범: 수가 아니라 유형을 늘린다).
 *
 * 공개 30유형 · 늘린 판 · 첫 회차의 새 구조(`x05extra.ts`)를 풀이의 판단으로 묶어 칸마다 비어 있는 판단을 찾고, 그
 * 판단을 처음으로 요구하는 유형만 만들었다(보고서 «둘째 회차» 절의 표). 앞 회차를 모두 고른 뒤에 고르므로
 * (`HighExpansion.second`) 앞 회차의 문항은 글자까지 그대로이고, «같은 수» 열쇠(`division`)는 앞 회차의 모든 열쇠를
 * 피한다. 조립제법(HC10106) · 나머지정리(HC10108) · 미정계수법(항등식)은 쓰지 않는다.
 */
import { E, coef, degree, divide, int, minus, need, plus, put, res, same, show, times, type Sum } from "../check";
import { P } from "../mp";
import { spec, type HighSpec } from "../spec";
import { grid, nonzero, spread } from "./grid";
import { division } from "./same";

const EXPAND = "m2-01-08-c1";
const MINUS = "m2-01-07-c3";
const X = P.v("x");
const LABEL = ["(가)", "(나)", "(다)"];
const ORDINAL = ["첫째", "둘째", "셋째"];
const termName = (e: number) => (e === 0 ? "상수항" : e === 1 ? "$x$의 항" : `$x^${e}$의 항`);

type Line = { t: P; rest: P };
/**
 * 삼차식 A를 x+b로 나누는 세 번의 뺄셈. `slipAt`번째 뺄셈에서 빼는 식의 둘째 항을 빼지 않고 더한다(-1이면 바르게).
 * 잘못 뒤의 뺄셈은 잘못된 식에서 바르게 이어 간다. 어느 뺄셈에서 차수가 둘 이상 내려가면(줄 수가 달라지면) 없다.
 */
function longDivision(A: P, B: P, slipAt: number): { lines: Line[]; quo: P; rest: P } | undefined {
  const lines: Line[] = [];
  let rest = A;
  let quo = P.num(0);
  for (let i = 0; i < 3; i++) {
    const top = 3 - i;
    if (rest.zero || rest.deg() !== top) return undefined;
    const t = X.pow(top - 1).times(rest.at("x", top));
    const tb = t.times(B);
    let next = rest.minus(tb);
    if (i === slipAt) next = next.plus(X.pow(top - 1).times(tb.at("x", top - 1)).times(2));
    lines.push({ t, rest: next });
    quo = quo.plus(t);
    rest = next;
  }
  if (!rest.zero && rest.deg() > 0) return undefined;
  return { lines, quo, rest };
}
const texOf = (f: P) => (f.zero ? "0" : f.tex);
/** 빼는 식 t(B)의 글 */
const takenTex = (t: P, B: P) => (t.eq(1) ? `(${B.tex})` : t.eq(-1) ? `-(${B.tex})` : `${t.tex}(${B.tex})`);
/** 계수의 절댓값이 모두 lim 이하 */
const small = (f: P, lim: number) =>
  f.zero || Array.from({ length: f.deg() + 1 }, (_, e) => Math.abs(f.at("x", e).frac.n)).every((v) => v <= lim);

/* ── 기본 · 서술형 ── 비어 있던 판단: 잘못된 풀이를 찾아 고치기(기본에는 오류를 찾는 유형이 없었다)
 * 가까운 것: 공개 unfinished-division(심화하 — 나머지의 차수가 나누는 식보다 낮지 않아 나눗셈이 끝나지 않음),
 * repair-of-wrong-divisor(응용 — 나누는 식을 잘못 씀). 여기는 긴 나눗셈의 줄마다 «빼는 식을 바르게 빼었나»를 따져
 * 처음으로 틀린 줄을 찾는다. 잘못이 어느 뺄셈에 있느냐에 따라 뒤의 줄이 달라지고, 마지막 뺄셈의 잘못이면 몫은 옳고
 * 나머지만 틀린다. */
const slipInLongDivision = spec<[number, number, number, number, number, number]>({
  key: "first-wrong-line-of-long-division",
  format: "서술형",
  difficulty: "기본",
  title: "나눗셈 과정에서 처음으로 잘못된 줄 찾아 고치기",
  ability: "reasoning",
  plan: "줄마다 빼는 식을 전개해 바르게 빼었는지 확인하여 처음 틀린 줄을 찾고, 그 줄부터 다시 나누어 몫과 나머지를 구한다.",
  why: "줄마다 뺄셈을 다시 해 보아 처음 틀린 곳을 가리고, 그 뒤의 줄은 틀린 식에서 이어진 것임을 알아 그 줄부터 다시 나누어야 한다.",
  concepts: [1, 2],
  pre: [EXPAND, MINUS],
  prompt:
    "다음은 $@$를 $@$로 나눈 과정이다.\n\n(가) 나누어지는 식에서 $@$를 빼면 $@$이 남는다.\n(나) 여기에서 $@$를 빼면 $@$이 남는다.\n(다) 여기에서 $@$를 빼면 $@$이 남는다.\n(라) 따라서 몫은 $@$이고 나머지는 $@$이다.\n\n이 과정에서 처음으로 잘못된 곳을 찾아 그 까닭을 쓰고, 바른 몫과 나머지를 차례로 구하시오.",
  args: [],
  more: {
    domain: "나누어지는 식 ax³+bx²+cx+d(a는 1, 2, 나머지는 ±1~5), 나누는 식 x+k(k는 ±1~4), 잘못은 첫째 · 둘째 · 셋째 뺄셈",
    when: "바른 나눗셈과 잘못된 나눗셈이 모두 뺄셈 세 번으로 끝난다(차수가 한 번에 하나씩 내려간다).",
    branch: "첫째 뺄셈의 잘못 / 둘째 뺄셈의 잘못 / 셋째 뺄셈의 잘못(몫은 옳음)",
    load: "모든 줄의 계수의 절댓값 40 이하",
    each: () =>
      spread(
        grid([0, 1, 2], [1, 2], nonzero(5), nonzero(5), nonzero(5), nonzero(4)).map(
          ([s, a, b, c, d, k]) => [s, a, b, c, d, k] as [number, number, number, number, number, number],
        ),
        "first-wrong-line-of-long-division",
      ),
    test: (s, a, b, c, d, k) => {
      const A = P.coef([a, b, c, d]);
      const B = X.plus(k);
      const good = longDivision(A, B, -1);
      const bad = longDivision(A, B, s);
      return (
        (!good || !bad ? "줄 수가 다름" : false) ||
        (![...bad!.lines, ...good!.lines].every((l) => small(l.rest, 40) && small(l.t, 40)) && "값이 큼")
      );
    },
    same: (_s, a, b, c, d, k) => {
      const [Q, R] = P.coef([a, b, c, d]).div(X.plus(k));
      return [division(X.plus(k), Q, R)];
    },
    count: 5,
  },
  make(s, a, b, c, d, k) {
    const A = P.coef([a, b, c, d]);
    const B = X.plus(k);
    const good = longDivision(A, B, -1)!;
    const bad = longDivision(A, B, s)!;
    const at = LABEL[s];
    const before = s === 0 ? A : bad.lines[s - 1].rest;
    const right = good.lines[s].rest;
    const e = 2 - s;
    const Q = texOf(good.quo);
    const R = texOf(good.rest);
    const slots = [A.tex, B.tex, ...bad.lines.flatMap((l) => [takenTex(l.t, B), texOf(l.rest)]), texOf(bad.quo), texOf(bad.rest)];
    return {
      branch: ["첫째 뺄셈의 잘못", "둘째 뺄셈의 잘못", "셋째 뺄셈의 잘못(몫은 옳음)"][s],
      slots,
      answer: `${at}, $${Q}$, $${R}$`,
      steps: [
        `줄마다 빼는 식을 전개하여 바르게 빼었는지 차례로 확인한다.`,
        [
          `${at}가 처음으로 잘못되었다. ${ORDINAL[s]} 뺄셈에서 빼는 식 $${takenTex(bad.lines[s].t, B)}=${bad.lines[s].t.times(B).tex}$의 ${termName(e)}을 빼지 않고 더하였다. 바르게 빼면 $${texOf(before)}-(${bad.lines[s].t.times(B).tex})=${texOf(right)}$이 남는다.`,
          `${at}가 처음으로 잘못되었다고 찾았으나 그 까닭을 쓰지 않았다.`,
          // 검토(HC10105 둘째 회차 63~67): 바르게 뺀 결과를 구해 적힌 식과 견주는 길도 이 기준을 받는다.
          `${at}의 남은 식에 빼는 식을 다시 더하면 ${s === 0 ? "나누어지는 식" : "앞 줄의 남은 식"}이 되지 않음을 들어 잘못을 밝혀도 된다. ${at}에서 바르게 뺀 결과 $${texOf(right)}$를 구해 적힌 식 $${texOf(bad.lines[s].rest)}$와 다름을 보여도 된다.`,
          s === 2 ? `(라)가 처음으로 잘못되었다고 보았다.` : `${LABEL[s + 1]}가 처음으로 잘못되었다고 보았다.`,
        ],
        [
          s === 2
            ? `${at}에서 몫의 항 $${good.lines[2].t.tex}$는 바르게 구하였으므로 몫은 그대로 $${Q}$이다.`
            : `${at}부터 다시 나누면 몫의 항은 차례로 ${good.lines.map((l) => `$${l.t.tex}$`).join(", ")}이므로 몫은 $${Q}$이다.`,
          `몫을 고쳐야 하는지 따졌으나 바른 몫을 쓰지 않았다.`,
          `처음부터 다시 나누어 몫 $${Q}$를 구해도 된다.`,
          s === 2 ? `잘못된 줄이 있으므로 몫도 고쳐야 한다고 보고 몫을 바꾸었다.` : `잘못된 줄 뒤의 몫의 항을 고치지 않았다.`,
        ],
        [
          `바르게 빼면 마지막에 남는 식은 $${R}$이고, 나누는 식보다 차수가 낮으므로 나머지는 $${R}$이다.`,
          `마지막에 남는 식을 구하였으나 나머지로 답하지 않았다.`,
          `$(${B.tex})(${Q})$를 전개하여 나누어지는 식과의 차를 구해도 된다.`,
          `잘못된 줄에서 이어 구한 $${texOf(bad.rest)}$를 나머지로 썼다.`,
        ],
        `따라서 처음으로 잘못된 곳은 ${at}이고, 바른 몫은 $${Q}$, 나머지는 $${R}$이다.`,
      ],
    };
  },
  check([A, B, t0, r0, t1, r1, t2, r2, q, r]) {
    const [a, b] = [E(A), E(B)];
    const taken = [t0, t1, t2].map((t) => E(t));
    const rest = [r0, r1, r2].map((t) => E(t));
    // 학생의 몫 · 나머지가 학생의 줄에서 그대로 나온 것인지 본다.
    const terms = taken.map((t) => {
      const [u, left] = divide(t, b);
      need(same(left, E("0")));
      return u;
    });
    need(same(E(q), plus(plus(terms[0], terms[1]), terms[2])));
    need(same(E(r), rest[2]));
    // 줄마다 앞의 식에서 빼는 식을 바르게 빼었는지 다시 계산한다.
    let prev: Sum = a;
    let first = -1;
    let fix: Sum | undefined;
    for (let i = 0; i < 3; i++) {
      const want = minus(prev, taken[i]);
      // 빼는 식은 앞의 식의 최고차항을 없애는 것이어야 한다.
      need(degree(want) < degree(prev));
      if (!same(want, rest[i])) {
        // 틀린 줄은 하나뿐이고, 빼는 식의 상수항을 더한 것만큼 어긋나 있어야 한다(설계한 실수).
        need(first < 0);
        need(same(minus(rest[i], want), times(E("2"), times(terms[i], put(b, "x", 0)))));
        first = i;
        fix = want;
      }
      prev = rest[i];
    }
    need(first >= 0);
    const [qq, rr] = divide(a, b);
    return res(`${LABEL[first]}, ${show(qq)}, ${show(rr)}`, [fix!], [qq], [rr]);
  },
});

/** 최고차항부터 맞추어 빼 나가는 과정을 문장으로 쓴다(`x05extra.ts`의 `trail`과 같은 글). */
function trail(A: P, B: P): string {
  const lead = B.at("x", B.deg()).n;
  const parts: string[] = [];
  let rest = A;
  while (!rest.zero && rest.deg() >= B.deg()) {
    const e = rest.deg();
    const t = X.pow(e - B.deg()).times(rest.at("x", e)).over(lead);
    rest = rest.minus(t.times(B));
    parts.push(`${parts.length ? "여기에서" : `$${A.tex}$에서`} $${takenTex(t, B)}$를 빼면 $${texOf(rest)}$`);
  }
  return `${parts.join("이 남고, ")}이 남는다.`;
}
const ASKED = ["높이", "겉넓이", "모든 모서리의 길이의 합"];

/* ── 응용 · 단답형 ── 비어 있던 판단: 도형의 조건을 식으로 옮기기(응용 단답에는 도형이 없었다)
 * 가까운 것: 공개 height-from-volume(기본 서술 — 부피와 밑넓이로 높이), 첫 회차 box-surface(기본 서술 — 밑면의 두
 * 변이 주어짐). 여기는 한 변만 주어지고 «세로와 높이가 같다»는 조건이 있어, 부피를 그 변으로 나눈 몫이 (높이)²임을
 * 읽고 몫을 완전제곱식으로 묶어 높이를 구해야 한다. 묻는 것(높이 · 겉넓이 · 모서리의 합)에 따라 마지막 식이 다르다. */
const squareSideBox = spec<[number, number, number, number]>({
  key: "box-with-equal-depth-and-height",
  format: "단답형",
  difficulty: "응용",
  title: "세로와 높이가 같은 직육면체의 부피를 한 변으로 나누기",
  ability: "problem_solving",
  plan: "부피를 가로의 식으로 나눈 몫이 (높이)²임을 읽고, 몫을 완전제곱식으로 묶어 높이를 구한 뒤 묻는 양을 식으로 나타낸다.",
  why: "도형의 조건(두 변이 같다)을 «나눈 몫이 어떤 식의 제곱»으로 옮기고, 몫을 완전제곱식으로 알아보아야 한다.",
  concepts: [1, 2],
  pre: [EXPAND, "m3-02-01-c3"],
  prompt: ["높이를", "겉넓이를", "모든 모서리의 길이의 합을"].map(
    (q) =>
      `부피가 $@$인 직육면체의 가로의 길이가 $@$이고, 세로의 길이와 높이가 같다. 이 직육면체의 ${q} $x$에 대한 식으로 나타내시오. (단, $x>@$)`,
  ),
  args: [],
  more: {
    domain: "가로 px+a(p는 1, 2, a는 ±1~4), 세로 = 높이 x+b(b는 1~5, 가로와 다름), 묻는 것 셋",
    when: "모든 변의 길이가 양수인 x의 범위를 단서로 단다(x는 -a/p, -b보다 크고 0 이상).",
    branch: "묻는 것: 높이 / 겉넓이 / 모든 모서리의 길이의 합",
    load: "부피의 계수 100 이하",
    each: () =>
      spread(
        grid([0, 1, 2], [1, 2], nonzero(4), [1, 2, 3, 4, 5]).filter(([, p, a, b]) => !(p === 1 && a === b)) as [
          number,
          number,
          number,
          number,
        ][],
        "box-with-equal-depth-and-height",
      ),
    test: (_f, p, a, b) => !small(P.coef([p, a]).times(X.plus(b).pow(2)), 100) && "값이 큼",
    // 묻는 것이 다르면 다른 문항이다. 같은 직육면체를 두 번 쓰지 않는다(«같은 수» 열쇠).
    same: (_f, p, a, b) => [division(P.coef([p, a]), X.plus(b).pow(2), P.num(0))],
    count: 5,
  },
  make(f, p, a, b) {
    const W = P.coef([p, a]);
    const H = X.plus(b);
    const V = W.times(H.pow(2));
    const sq = H.pow(2);
    const bound = a < 0 ? Math.ceil(-a / p) : 0;
    const S = W.times(H).times(4).plus(sq.times(2));
    const L = W.plus(H.times(2)).times(4);
    const ans = [H, S, L][f];
    const last = [
      `따라서 높이는 $${H.tex}$이다.`,
      `겉넓이는 $2\\{(${W.tex})(${H.tex})+(${W.tex})(${H.tex})+(${H.tex})^2\\}=4(${W.tex})(${H.tex})+2(${H.tex})^2=${S.tex}$이다.`,
      `모든 모서리의 길이의 합은 $4\\{(${W.tex})+2(${H.tex})\\}=${L.tex}$이다.`,
    ][f];
    return {
      branch: `묻는 것: ${ASKED[f]}`,
      slots: [V.tex, W.tex, bound],
      form: f,
      answer: `$${ans.tex}$`,
      steps: [
        `세로의 길이와 높이를 모두 $h$라 하면 부피는 $(${W.tex})h^2$이므로 $h^2$은 부피의 식을 $${W.tex}$로 나눈 몫이다.`,
        trail(V, W),
        `나머지가 $0$이므로 $h^2=${sq.tex}=(${H.tex})^2$이고, $x>${bound}$에서 $${H.tex}>0$이므로 $h=${H.tex}$이다.`,
        ...(f === 0 ? [last] : [`높이와 세로의 길이는 $${H.tex}$이다. ${last}`]),
      ],
    };
  },
  check([V0, W0, b0], form) {
    const [q, r] = divide(E(V0), E(W0));
    need(same(r, E("0")));
    // 몫이 (x+t)²인 t를 찾는다(정수를 넣어 본다).
    const t = [1, 2, 3, 4, 5, 6, 7, 8].filter((u) => same(q, E(`(x+${u})^2`)));
    need(t.length === 1);
    const h = E(`x+${t[0]}`);
    const w = E(W0);
    // 단서의 범위는 가로의 길이가 양수가 되는 가장 작은 정수여야 한다(만든 쪽과 같은 셈).
    const [p, a] = [int(coef(w, "x", 1)), int(coef(w, "x", 0))];
    need(Number(b0) === (a < 0 ? Math.ceil(-a / p) : 0));
    const S = plus(times(times(w, h), E("4")), times(times(h, h), E("2")));
    const L = times(plus(w, times(h, E("2"))), E("4"));
    return res(show([h, S, L][form]), q);
  },
});

/* ── 기본 · 단답형 ── 비어 있던 판단: 경우를 나누기(기본에는 경우를 나누는 유형이 없었다)
 * 가까운 것: 공개 coefficients-by-exact-division(응용 — 나머지가 0이 되도록 계수를 정함), 첫 회차의 «나머지와
 * 상수항으로 정하는 삼차식». 여기는 최고차항의 계수에 문자가 있어 «그 계수가 0이 아니면 몫이 이차식»임을 읽고,
 * 몫의 차수 조건을 계수가 0인 경우로 옮겨야 식이 선다. 계수가 a²-p²이면 a의 값이 둘이고 어느 쪽이든 나머지가 같다. */
const LEAD_TEXT = (f: number, p: number) => (f === 0 ? (p > 0 ? `a-${p}` : `a+${-p}`) : `a^2-${p * p}`);
const leadParameter = spec<[number, number, number, number, number, number, number, number, number]>({
  key: "quotient-degree-by-leading-parameter",
  format: "단답형",
  difficulty: "기본",
  title: "최고차항의 계수에 문자가 있는 다항식을 나눈 몫의 차수",
  ability: "understanding",
  plan: "최고차항의 계수가 0이 아니면 몫의 차수가 하나 높아짐을 읽고, 그 계수가 0이 되는 a를 구한 뒤 남은 식을 나눈다.",
  why: "몫의 차수는 나누어지는 식의 차수로 정해지므로, 계수에 문자가 있으면 그 계수가 0인지 아닌지로 경우를 나누어야 한다.",
  concepts: [1, 2],
  pre: [EXPAND, MINUS],
  prompt: "다항식 $@$를 $@$로 나눈 몫이 일차식이 되도록 하는 상수 $a$의 값을 모두 구하고, 그때의 나머지를 구하시오.",
  args: [],
  more: {
    domain: "최고차항의 계수 a-p(p는 ±1~4) 또는 a²-p²(p는 1~4), 나누는 식 x+n 또는 x²+mx+n, 몫 ux+v, 나머지는 나누는 식보다 낮은 차수",
    when: "a가 아닌 계수는 모두 정수이고, 최고차항을 뺀 나머지 식의 몫은 일차식이다.",
    branch: "나누는 식이 일차식 / 이차식 × a의 값이 하나 / 둘",
    load: "최고차항을 뺀 식의 계수의 절댓값 20 이하",
    each: () =>
      spread(
        [
          ...grid([0, 1], [1, 2, 3, 4], [0], [0], nonzero(4), [1, 2, -1], nonzero(5), [0], nonzero(9)),
          ...grid([0, 1], [1, 2, 3], [1], nonzero(3), nonzero(4), [1, 2, -1], nonzero(4), [1, -1, 2], nonzero(5)),
        ].map(([f, p, g, m, n, u, v, s, r]) => [f, f === 0 && n % 2 ? -p : p, g, m, n, u, v, s, r]) as [
          number,
          number,
          number,
          number,
          number,
          number,
          number,
          number,
          number,
        ][],
        "quotient-degree-by-leading-parameter",
      ),
    test: (_f, _p, g, m, n, u, v, s, r) => {
      const B = g === 0 ? X.plus(n) : P.coef([1, m, n]);
      return !small(P.coef([u, v]).times(B).plus(P.coef([s, r])), 20) && "값이 큼";
    },
    same: (_f, _p, g, m, n, u, v, s, r) => [
      division(g === 0 ? X.plus(n) : P.coef([1, m, n]), P.coef([u, v]), P.coef([s, r])),
    ],
    count: 5,
  },
  make(f, p, g, m, n, u, v, s, r) {
    const B = g === 0 ? X.plus(n) : P.coef([1, m, n]);
    const Q = P.coef([u, v]);
    const R = P.coef([s, r]);
    const C = Q.times(B).plus(R);
    const top = C.deg() + 1;
    const lead = LEAD_TEXT(f, p);
    const A = `(${lead})x^${top}${C.tex.startsWith("-") ? "" : "+"}${C.tex}`;
    const value = f === 0 ? `$a=${p}$` : `$a=-${p}$ 또는 $a=${p}$`;
    return {
      branch: `나누는 식이 ${g === 0 ? "일차식" : "이차식"} · a의 값이 ${f === 0 ? "하나" : "둘"}`,
      slots: [A, B.tex],
      answer: `${value}, $${R.tex}$`,
      steps: [
        `나누는 식이 ${g === 0 ? "일차식" : "이차식"}이므로 $x^${top}$의 계수가 $0$이 아니면 몫은 이차식이다. 따라서 몫이 일차식이려면 $x^${top}$의 계수가 $0$이어야 한다.`,
        f === 0
          ? `$${lead}=0$에서 $a=${p}$이다.`
          : `$${lead}=0$에서 $a^2=${p * p}$이므로 $a=-${p}$ 또는 $a=${p}$이고, 어느 경우든 $x^${top}$의 항이 없어진다.`,
        `이때 나누어지는 식은 $${C.tex}$이다.`,
        trail(C, B),
        `몫은 $${Q.tex}$로 일차식이고, 나머지는 $${R.tex}$이다.`,
      ],
    };
  },
  check([A0, B0]) {
    const A = E(A0);
    const b = E(B0);
    const top = degree(A);
    const L = coef(A, "x", top);
    const roots = [-9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) =>
      same(put(L, "a", v), E("0")),
    );
    need(roots.length > 0);
    const C = put(A, "a", roots[0]);
    // 어느 a의 값이든 남는 식이 같고, 최고차항만 없어져야 한다.
    need(roots.every((v) => same(put(A, "a", v), C)));
    need(degree(C) === top - 1);
    const [q, r] = divide(C, b);
    need(degree(q) === 1);
    return res(`${roots.map((v) => `$a=${v}$`).join(" 또는 ")}, ${show(r)}`, q, r);
  },
});

/** HC10105 둘째 회차의 새 유형 */
export const x05Second: readonly HighSpec[] = [slipInLongDivision, squareSideBox, leadParameter];
