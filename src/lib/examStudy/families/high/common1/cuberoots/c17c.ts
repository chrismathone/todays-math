/**
 * HC10217 삼차방정식의 근과 계수의 관계 — 심화하.
 *
 * 근 사이의 조건을 세 관계에 옮긴 뒤 경우를 나누거나 두 조건을 함께 써야 답이 하나로 정해진다.
 */
import { E, coef, eq, n, need, res, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows } from "../counting/kit";
import { evalT, fracAnswer, strictPlaced, tm } from "../cubics/kit";
import { rootsOf, rootsText as rootsAnswer, sideOf } from "../cubics/check";
import {
  cmul,
  csum,
  rationalZeros,
  realQ,
  rootsCs,
  sym3,
  type C,
} from "./check17";
import { PRE, lin } from "./kit";
import {
  ABG,
  EXPANDED,
  FACTORS,
  P3,
  R3,
  S3,
  fx,
  lead,
  poly,
  sgn,
  vieta,
  vieta4,
  wrap,
} from "./kit17";
import { pairRoots } from "./c17b";

const num = (s: Sum) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};
const isNum = (s: Sum) => {
  try {
    val(s);
    return true;
  } catch {
    return false;
  }
};
/** 괄호 없는 일차식 `x-2`, `x+3` */
const bare = (r: number, x = "x") => (r === 0 ? x : `${x}${sgn(-r)}`);
/** `kx` 항의 글: 1 → `+k`, -2 → `-2k` */
const kT = (c: number, letter = "k") =>
  `${c < 0 ? "-" : "+"}${Math.abs(c) === 1 ? "" : Math.abs(c)}${letter}`;
/** 음수이면 앞에 부호를 둔 분수 */
const frac = (top: number, bottom: number) =>
  top < 0 ? `-\\dfrac{${-top}}{${bottom}}` : `\\dfrac{${top}}{${bottom}}`;
/** 이차방정식 x²-ux+m=0 의 두 근의 글(작은 것부터, 허근은 + 를 앞에) */
function twoRoots(u: number, m: number): [string, string] {
  const d = u * u - 4 * m;
  const r = Math.round(Math.sqrt(Math.abs(d)));
  if (d > 0 && r * r === d) return [`${(u - r) / 2}`, `${(u + r) / 2}`];
  need(u % 2 === 0, "두 근의 합이 짝수가 아닙니다.");
  return pairRoots(u / 2, m);
}
const realOf = (z: C) => num(realQ(z));

export const lower17: readonly HighSpec[] = [
  /* ── 심화하 · 객관식 ── */
  spec({
    key: "cubic-coefficient-and-quadratic-constant-when-both-roots-are-shared",
    format: "객관식",
    difficulty: "심화하",
    title:
      "이차방정식의 두 근을 근으로 갖는 삼차방정식의 계수와 이차방정식의 상수의 합",
    ability: "reasoning",
    plan: "이차방정식의 두 근의 합과 곱을 읽고, 삼차방정식의 두 근씩 곱한 것의 합과 세 근의 곱에서 나머지 한 근을 구한 뒤, 이차방정식의 근이 허근인지 실근인지로 한 경우를 고른다.",
    why: "나머지 한 근이 두 값으로 나오므로, 이차방정식의 두 근에 대한 조건을 판별식으로 옮겨 한 경우를 버려야 한다.",
    concepts: [4, 5],
    pre: [PRE.vieta, PRE.identity, PRE.disc],
    prompt: `이차방정식 $x^2@+k=0$의 서로 다른 두 @이 삼차방정식 $x^3+ax^2@x@=0$의 두 근일 때, 실수 $a$, $k$에 대하여 $a+k$의 값은?`,
    args: [
      [2, -1, 3, "imag", 3],
      [4, 2, -3, "real", 0],
      [3, 1, -2, "imag", 2],
      [1, -2, 3, "real", 0],
      // 옛 [-4, -2, 3](x^2+4x+k, x^3+ax^2-4x-24)를 다시 지었다(2026-12-24 재검토 64). k 의 후보 -6 · 4 가운데
      // 허근 조건이 4 를 고르고 나머지 한 근은 3 이다. 고르지 않은 k=-6 의 a+k=-2 가 보기에 든다.
      [-2, -2, 3, "imag", 4],
    ] as [
      u: number,
      g1: number,
      g2: number,
      kind: "imag" | "real",
      place: number,
    ][],
    make(
      u: number,
      g1: number,
      g2: number,
      kind: "imag" | "real",
      place: number,
    ) {
      const b = u * (g1 + g2);
      const c = -u * g1 * g2;
      const cases = [
        { g: g1, k: u * g2 },
        { g: g2, k: u * g1 },
      ].map((x) => ({ ...x, D: u * u - 4 * x.k }));
      const ok = (D: number) => (kind === "imag" ? D < 0 : D > 0);
      const pick = cases.find((x) => ok(x.D))!;
      const other = cases.find((x) => x !== pick)!;
      need(!!pick && !ok(other.D), "한 경우만 남지 않습니다.");
      const a = -(u + pick.g);
      const ans = a + pick.k;
      const word = kind === "imag" ? "허근" : "실근";
      const disc = (k: number, D: number) =>
        `${wrap(u)}^2-4\\times ${wrap(k)}=${D}`;
      const unpicked: [number, string] = [
        -(u + other.g) + other.k,
        `판별식으로 고르지 않고 $\\gamma=${other.g}$인 경우를 답으로 했다.`,
      ];
      need(unpicked[0] !== ans, "고르지 않은 경우도 답이 같습니다.");
      const slips = (
        [
          [
            u + pick.g + pick.k,
            `$a$의 부호를 바꾸어 $a=${u + pick.g}$로 구했다.`,
          ],
          [a - pick.k, `$a+k$ 대신 $a-k$를 구했다.`],
          [
            -pick.g + pick.k,
            `$a$를 나머지 한 근에 $-1$을 곱한 값으로 보아 $a=${-pick.g}$로 구했다.`,
          ],
          [
            a + u * pick.g,
            `$k$를 $\\gamma(\\alpha+\\beta)$로 보아 $k=${u * pick.g}$로 구했다.`,
          ],
        ] as [number, string][]
      ).filter(([w]) => w !== ans && w !== unpicked[0]);
      const both: [number, string][] = [
        [ans + unpicked[0], `두 경우의 $a+k$의 값을 더했다.`],
      ].filter(
        ([w]) =>
          w !== ans && w !== unpicked[0] && slips.every(([v]) => v !== w),
      ) as [number, string][];
      // 판별식으로 고르지 않은 값은 늘 보기에 들고, 두 경우를 더한 값은 모자랄 때만 든다.
      // 보기는 정답보다 작은 것을 목록의 뒤에서, 큰 것을 앞에서 고른다.
      const lo = (list: [number, string][]) => list.filter(([w]) => w < ans);
      const hi = (list: [number, string][]) => list.filter(([w]) => w > ans);
      return {
        branch: kind === "imag" ? "두 근이 허근" : "두 근이 실근",
        slots: [tm(-u, "x"), word, sgn(b), sgn(c)],
        answer: `$${ans}$`,
        wrong: strictPlaced(
          ans,
          [
            ...hi([unpicked]),
            ...hi(slips),
            ...hi(both),
            ...lo(both),
            ...lo(slips),
            ...lo([unpicked]),
          ],
          place,
        ),
        steps: [
          `이차방정식의 두 근을 $\\alpha$, $\\beta$라 하면 $(x-\\alpha)(x-\\beta)=x^2-(\\alpha+\\beta)x+\\alpha\\beta$와 계수를 비교하여 $\\alpha+\\beta=${u}$, $\\alpha\\beta=k$이다.`,
          `삼차방정식의 나머지 한 근을 $\\gamma$라 하면 $${EXPANDED}$이므로, $x$의 계수와 상수항을 비교하면 $${P3}=${b}$, $${R3}=${-c}$이다.`,
          `$${P3}=\\alpha\\beta+\\gamma(\\alpha+\\beta)=k${tm(u, "\\gamma")}$, $${R3}=k\\gamma$이므로 $k=${b}${tm(-u, "\\gamma")}$를 넣으면 $(${b}${tm(-u, "\\gamma")})\\gamma=${-c}$, 곧 $${poly([u, -b, -c], "\\gamma")}=0$이다. $${lead(u)}${lin(g1, "\\gamma")}${lin(g2, "\\gamma")}=0$이므로 $\\gamma=${g1}$ 또는 $\\gamma=${g2}$이다.`,
          `$\\gamma=${cases[0].g}$이면 $k=${cases[0].k}$이고 이차방정식의 판별식은 $${disc(cases[0].k, cases[0].D)}$, $\\gamma=${cases[1].g}$이면 $k=${cases[1].k}$이고 판별식은 $${disc(cases[1].k, cases[1].D)}$이다. 두 근이 서로 다른 ${word}이므로 판별식이 ${kind === "imag" ? "음수" : "양수"}인 $\\gamma=${pick.g}$, $k=${pick.k}$이다.`,
          `$x^2$의 계수를 비교하면 $${S3}=-a$이고 $${S3}=${u}${sgn(pick.g)}=${u + pick.g}$이므로 $a=${a}$이다. 따라서 $a+k=${a}${sgn(pick.k)}=${ans}$이다.`,
        ],
      };
    },
    check([uT, word, bT, cT]) {
      const u = -num(coef(E(`x^2${uT}`), "x", 1));
      const [b, c] = [Number(bT), Number(cT)];
      const hits: [number, number][] = [];
      for (let k = -300; k <= 300; k++) {
        if (k === 0) continue;
        const D = u * u - 4 * k;
        if (word === "허근" ? D >= 0 : D <= 0) continue;
        // x³+Ax²+bx+c 를 x²-ux+k 로 나눈 나머지가 0 인 A 가 있는가: 몫을 x+q 로 두면
        // x 의 계수 k-uq = b, 상수항 kq = c
        const q = c / k;
        if (Math.abs(k - u * q - b) > 1e-9) continue;
        hits.push([k, q - u]);
      }
      need(hits.length === 1, `경우가 하나가 아닙니다. ${hits}`);
      const [k, a] = hits[0];
      return res(a + k, [eq("k", k), eq("a", a)]);
    },
  }),
  spec({
    key: "product-of-roots-after-substituting-a-linear-expression",
    format: "객관식",
    difficulty: "심화하",
    title:
      "x 대신 일차식을 넣은 삼차방정식의 세 근의 합으로 정한 상수와 세 근의 곱",
    ability: "reasoning",
    plan: "새 방정식의 근이 처음 방정식의 근에서 어떻게 바뀌는지 보고, 새 근의 합으로 상수를 정한 뒤, 새 근의 곱을 처음 다항식에 그 상수를 넣은 값으로 나타낸다.",
    why: "새 근이 $\\frac{\\alpha-k}{m}$ 꼴이라는 것을 세 근의 합에 먼저 써서 $k$를 정하고, $(\\alpha-k)(\\beta-k)(\\gamma-k)$를 $f(k)$와 최고차항의 계수로 나타내야 한다.",
    concepts: [1, 3],
    pre: [PRE.identity, PRE.substitute],
    prompt: `상수 $k$와 다항식 $f(x)=@$에 대하여 방정식 $f(@x+k)=0$의 세 근의 합이 $@$일 때, 이 방정식의 세 근의 곱은?`,
    // [a, b, c, d, m, k, 정답의 자리]. f(x)=0 은 유리수인 근이 없고, 세 근의 합은 정수이다.
    args: [
      [1, -1, 6, -4, 2, 1, 3],
      [2, -6, 3, 7, 2, -1, 2],
      [1, 6, 6, -2, 3, -1, 1],
      [3, -3, -5, -7, 2, 1, 2],
      [1, -5, -2, -2, 2, 1, 0],
    ] as [
      a: number,
      b: number,
      c: number,
      d: number,
      m: number,
      k: number,
      place: number,
    ][],
    make(
      a: number,
      b: number,
      c: number,
      d: number,
      m: number,
      k: number,
      place: number,
    ) {
      const cs = [a, b, c, d];
      const at = (v: number) => cs.reduce((s, t) => s * v + t, 0);
      const { s } = vieta(cs);
      need(Number.isInteger(s), "처음 세 근의 합이 정수가 아닙니다.");
      // 새 근은 (α-k)/m 이므로 그 합은 (s-3k)/m 이다.
      const S = (s - 3 * k) / m;
      need(
        Number.isInteger(S) && S !== 0,
        "새 세 근의 합이 0이 아닌 정수가 아닙니다.",
      );
      const fn = at(k);
      const m3 = m ** 3;
      const ans = -fn / (a * m3);
      const shifted = (x: string) => `(${x}${sgn(-k)})`;
      const all = shifted("\\alpha") + shifted("\\beta") + shifted("\\gamma");
      const prod = -fn / a;
      need(Number.isInteger(prod), "(α-k)(β-k)(γ-k)가 정수가 아닙니다.");
      // 세 근의 합에서 k를 한 번만 빼면 (s-k)/m=S 에서 k=s-mS 이다.
      const once = s - m * S;
      const key: [number, string] = [
        -at(once) / (a * m3),
        `새 방정식의 세 근의 합을 $\\dfrac{(${S3})-k}{${m}}$로 보아 $k=${once}$로 구했다.`,
      ];
      const slips = (
        [
          [prod, `세 근의 곱을 $${all}$로 보아 $${m3}$으로 나누지 않았다.`],
          [-fn / (a * m), `$${m3}$ 대신 $${m}$으로 나누었다.`],
          [
            fn / (a * m3),
            `$(${k}-\\alpha)(${k}-\\beta)(${k}-\\gamma)$와 $${all}$의 부호를 같다고 보았다.`,
          ],
          ...(a === 1
            ? []
            : ([[-fn / m3, `최고차항의 계수 $${a}$로 나누지 않았다.`]] as [
                number,
                string,
              ][])),
          [-d / a, `방정식 $f(x)=0$의 세 근의 곱을 그대로 답했다.`],
        ] as [number, string][]
      ).filter(([w]) => w !== ans && w !== key[0]);
      need(key[0] !== ans, "k를 잘못 구해도 답이 같습니다.");
      // k를 잘못 구한 값은 늘 보기에 든다. 보기는 정답보다 작은 것을 목록의 뒤에서, 큰 것을 앞에서 고른다.
      const lo = (list: [number, string][]) => list.filter(([w]) => w < ans);
      const hi = (list: [number, string][]) => list.filter(([w]) => w > ans);
      return {
        branch: a === 1 ? "최고차항의 계수가 1" : "최고차항의 계수가 1이 아님",
        slots: [poly(cs), `${m}`, `${S}`],
        answer: fracAnswer(ans),
        wrong: strictPlaced(
          ans,
          [...hi([key]), ...hi(slips), ...lo(slips), ...lo([key])],
          place,
        ),
        steps: [
          `방정식 $f(x)=0$의 세 근을 ${ABG}라 하면 $f(x)=${lead(a)}${FACTORS}$이다.`,
          `$f(${m}x+k)=0$이 되는 것은 $${m}x+k$가 $\\alpha$, $\\beta$, $\\gamma$ 가운데 하나일 때이므로, 새 방정식의 세 근은 $\\dfrac{\\alpha-k}{${m}}$, $\\dfrac{\\beta-k}{${m}}$, $\\dfrac{\\gamma-k}{${m}}$이다.`,
          `$${EXPANDED}$를 써서 ${vieta4(cs)[1]}`,
          `새 방정식의 세 근의 합은 $\\dfrac{(${S3})-3k}{${m}}=\\dfrac{${s}-3k}{${m}}$이고 이것이 $${S}$이므로 $${s}-3k=${m * S}$, $k=${k}$이다.`,
          `따라서 새 방정식의 세 근의 곱은 $\\dfrac{${all}}{${m3}}$이다.`,
          `$f(x)=${lead(a)}${FACTORS}$에 $x=${k}$를 넣으면 $f(${k})=${lead(a)}(${k}-\\alpha)(${k}-\\beta)(${k}-\\gamma)=-${lead(a)}${all}$이고, $${evalT(cs, k, "f")}$이므로 $${all}=${prod}$이다.`,
          `그러므로 구하는 세 근의 곱은 $${frac(prod, m3)}${frac(prod, m3) === fx(ans) ? "" : `=${fx(ans)}`}$이다.`,
        ],
      };
    },
    check([fText, mT, sumT]) {
      const [m, S] = [Number(mT), Number(sumT)];
      const sub = (k: number) =>
        E(fText.replace(/x/g, `(${m}x${k === 0 ? "" : sgn(k)})`));
      const cubic = (k: number) =>
        [3, 2, 1, 0].map((e) => num(coef(sub(k), "x", e)));
      // f(mx+k)=0 의 세 근의 합은 k 에 대한 일차식이다.
      const sumAt = (k: number) => {
        const z = rootsCs(cubic(k));
        return num(realQ(sym3(z)[0]));
      };
      const [s0, s1] = [sumAt(0), sumAt(1)];
      const raw = (S - s0) / (s1 - s0);
      const k = Math.round(raw);
      need(Math.abs(k - raw) < 1e-9, "k가 정수가 아닙니다.");
      const prod = realQ(sym3(rootsCs(cubic(k)))[2]);
      const at = (v: number) =>
        num(coef(E(fText.replace(/x/g, `(${v})`)), "x", 0));
      return res(prod, [eq("k", k)], [eq(`f(${k})`, at(k))]);
    },
  }),

  /* ── 심화하 · 단답형 ── */
  spec({
    key: "coefficient-sum-of-cubic-whose-roots-are-squares-of-roots",
    format: "단답형",
    difficulty: "심화하",
    title:
      "세 근의 제곱을 세 근으로 하는 삼차방정식의 이차항의 계수로 양수 계수를 정한 뒤 구한 두 계수의 합",
    ability: "understanding",
    plan: "새 세 근의 합이 주어진 값이라는 것에서 $k^2$을 구해 양수인 $k$를 고르고, 곱셈공식으로 새 세 근을 두 개씩 곱한 것의 합과 새 세 근의 곱을 처음 세 값으로 나타낸다.",
    why: "새 방정식의 이차항의 계수에서는 $k^2$만 정해지므로 $k$가 양수라는 조건으로 하나를 골라야 하고, 제곱한 두 근씩 곱한 것의 합에 $(\\alpha\\beta+\\beta\\gamma+\\gamma\\alpha)^2$을 그대로 쓰면 $2\\alpha\\beta\\gamma(\\alpha+\\beta+\\gamma)$가 남는다는 것도 보아야 한다.",
    concepts: [1, 3],
    pre: [PRE.identity, PRE.cubeOfSum],
    prompt: `삼차방정식 $x^3+kx^2@=0$의 세 근을 ${ABG}라 할 때, $\\alpha^2$, $\\beta^2$, $\\gamma^2$을 세 근으로 하는 삼차방정식은 $x^3@+bx+c=0$이다. 양수 $k$와 상수 $b$, $c$에 대하여 $b+c$의 값을 구하시오.`,
    // [k, p, q]: x^3+kx^2+px+q=0 은 유리수인 근이 없다. k 를 음수로 골라도 답이 달라진다.
    args: [
      [2, -4, -2],
      [3, -4, -3],
      [1, 4, 5],
      [4, -3, 4],
      [5, 5, -1],
    ] as [k: number, p: number, q: number][],
    make(k: number, p: number, q: number) {
      const cs = [1, k, p, q];
      const { s, r } = vieta(cs);
      const q2 = s * s - 2 * p;
      const B = p * p - 2 * r * s;
      const C = -r * r;
      const ans = B + C;
      need(ans !== p * p + 2 * r * s + C, "k를 음수로 골라도 답이 같습니다.");
      return {
        branch: q2 > 0 ? "새 세 근의 합이 양수" : "새 세 근의 합이 음수",
        slots: [`${tm(p, "x")}${sgn(q)}`, tm(-q2, "x^2")],
        answer: `$${ans}$`,
        steps: [
          `방정식의 세 근이 ${ABG}이므로 $x^3+kx^2${tm(p, "x")}${sgn(q)}=${FACTORS}$이고, $${EXPANDED}$이다.`,
          `양변의 계수를 비교하면 $${S3}=-k$, $${P3}=${p}$, $${R3}=${r}$이다.`,
          `$\\alpha^2+\\beta^2+\\gamma^2=(${S3})^2-2(${P3})=(-k)^2-2\\times ${wrap(p)}=k^2${sgn(-2 * p)}$이다.`,
          `새 방정식의 좌변은 $(x-\\alpha^2)(x-\\beta^2)(x-\\gamma^2)$이므로 $x^2$의 계수를 비교하면 $\\alpha^2+\\beta^2+\\gamma^2=${q2}$이다. 따라서 $k^2${sgn(-2 * p)}=${q2}$, $k^2=${k * k}$이고, $k$는 양수이므로 $k=${k}$이다.`,
          `$(${P3})^2=\\alpha^2\\beta^2+\\beta^2\\gamma^2+\\gamma^2\\alpha^2+2${R3}(${S3})$이므로 새 세 근을 두 개씩 곱한 것의 합은 $\\alpha^2\\beta^2+\\beta^2\\gamma^2+\\gamma^2\\alpha^2=${wrap(p)}^2-2\\times ${wrap(r)}\\times ${wrap(s)}=${B}$이다.`,
          `새 세 근의 곱은 $\\alpha^2\\beta^2\\gamma^2=(${R3})^2=${r * r}$이다.`,
          `새 방정식의 $x$의 계수와 상수항을 비교하면 $b=${B}$, $c=${C}$이므로 $b+c=${B}${sgn(C)}=${ans}$이다.`,
        ],
      };
    },
    check([tail, aT]) {
      const low = E(`x^3${tail}`);
      const p = num(coef(low, "x", 1));
      const q = num(coef(low, "x", 0));
      const A = -num(coef(E(`x^3${aT}`), "x", 2));
      // 양수 k 를 하나씩 넣어 세 근의 제곱의 합이 A 인 것을 찾는다.
      const hits = Array.from({ length: 40 }, (_, i) => i + 1).filter((k) => {
        const z = rootsCs([1, k, p, q]);
        const sq = csum(z.map((w) => cmul(w, w)));
        return Math.abs(sq[0] - A) < 1e-6 && Math.abs(sq[1]) < 1e-6;
      });
      need(hits.length === 1, `k가 하나가 아닙니다. ${hits}`);
      const k = hits[0];
      const sq = rootsCs([1, k, p, q]).map((w) => cmul(w, w));
      const [, P, R] = sym3(sq).map(realOf);
      return res(P - R, [eq("k", k)], [eq("b", P)], [eq("c", -R)]);
    },
  }),
  spec({
    key: "sum-of-constants-when-one-root-is-twice-another",
    format: "단답형",
    difficulty: "심화하",
    title: "한 근이 다른 근의 두 배인 삼차방정식의 상수의 합",
    ability: "reasoning",
    plan: "세 근을 $t$, $2t$, $\\gamma$로 놓고 세 근의 합과 두 근씩 곱한 것의 합에서 $\\gamma$를 지워 $t$의 이차방정식을 얻은 뒤, $t$의 두 값마다 상수를 구한다.",
    why: "두 근의 관계를 세 관계 가운데 두 식에 함께 넣어야 $t$가 정해지고, $t$가 두 값이라 상수도 두 경우로 나뉜다.",
    concepts: [4],
    pre: [PRE.identity, PRE.factor],
    prompt: `삼차방정식 $x^3@x^2@x-k=0$의 한 근이 다른 한 근의 $2$배일 때, 가능한 모든 실수 $k$의 값의 합을 구하시오.`,
    args: [
      [1, 5],
      [-1, 4],
      [2, -5],
      [1, 8],
      [3, -6],
    ] as [t1: number, t2: number][],
    make(t1: number, t2: number) {
      const s = (7 * (t1 + t2)) / 3;
      const p = 7 * t1 * t2;
      need(Number.isInteger(s), "합이 정수가 아닙니다.");
      const cases = [t1, t2].map((t) => {
        const g = s - 3 * t;
        return { t, g, k: 2 * t * t * g };
      });
      const ans = cases[0].k + cases[1].k;
      return {
        branch: t1 * t2 > 0 ? "두 t의 부호가 같음" : "두 t의 부호가 다름",
        slots: [sgn(-s), sgn(p)],
        answer: `$${ans}$`,
        steps: [
          `세 근을 $\\alpha=t$, $\\beta=2t$, $\\gamma$로 놓으면 $${EXPANDED}$이므로 계수를 비교하여 $3t+\\gamma=${s}$, $2t^2+3t\\gamma=${p}$, $2t^2\\gamma=k$이다.`,
          `첫째 식에서 $\\gamma=${s}-3t$를 둘째 식에 넣으면 $2t^2+3t(${s}-3t)=${p}$, 곧 $7t^2${tm(-3 * s, "t")}${sgn(p)}=0$이다. $7${lin(t1, "t")}${lin(t2, "t")}=0$이므로 $t=${t1}$ 또는 $t=${t2}$이다.`,
          ...cases.map(
            ({ t, g, k }) =>
              `$t=${t}$이면 $\\gamma=${s}-3\\times ${wrap(t)}=${g}$이고 세 근은 $${t}$, $${2 * t}$, $${g}$이므로 $k=2\\times ${wrap(t)}^2\\times ${wrap(g)}=${k}$이다.`,
          ),
          `따라서 가능한 모든 $k$의 값의 합은 $${cases[0].k}${sgn(cases[1].k)}=${ans}$이다.`,
        ],
      };
    },
    check([bT, cT]) {
      const [b, c] = [Number(bT), Number(cT)];
      const defect = (k: number) => {
        const z = rootsCs([1, b, c, -k]);
        let out: C = [1, 0];
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++)
            if (i !== j)
              out = cmul(out, [z[i][0] - 2 * z[j][0], z[i][1] - 2 * z[j][1]]);
        return out[0];
      };
      const ks = rationalZeros(defect, 2);
      need(ks.length === 2, `k가 둘이 아닙니다. ${ks}`);
      return res(ks[0] + ks[1], [eq("k", ks[0])], [eq("k", ks[1])]);
    },
  }),

  /* ── 심화하 · 서술형 ── */
  spec({
    key: "constant-and-roots-when-a-real-root-squared-equals-product-of-the-others",
    format: "서술형",
    difficulty: "심화하",
    title: "한 근의 제곱이 나머지 두 근의 곱과 같은 삼차방정식의 상수와 근",
    ability: "reasoning",
    plan: "세 근의 곱이 그 실근의 세제곱이 되는 것으로 실근을 먼저 구하고, 그 근으로 상수를 정한 뒤 나머지 두 근을 이차방정식으로 구한다.",
    why: "근 사이의 조건을 세 근의 곱에 넣으면 상수를 몰라도 한 근이 먼저 정해지고, 세제곱근 가운데 실수가 하나뿐임을 보여야 한다.",
    concepts: [4],
    pre: [PRE.identity, PRE.cubeFormula, PRE.disc, PRE.formula],
    prompt: `삼차방정식 $x^3@+kx@=0$의 한 실근의 제곱이 나머지 두 근의 곱과 같을 때, 상수 $k$의 값과 나머지 두 근을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 5],
      [3, 10],
      [-3, 2],
      [-1, 4],
      [-2, 6],
    ] as [al: number, u: number][],
    make(al: number, u: number) {
      const s = al + u;
      const m = al * al;
      const k = al * s;
      const d = -(al ** 3);
      const [x1, x2] = twoRoots(u, m);
      const quad = poly([1, -u, m]);
      const cubic = poly([1, -s, k, d]);
      const D = u * u - 4 * m;
      const square = D > 0 && Math.round(Math.sqrt(D)) ** 2 === D;
      const solve = square
        ? `인수분해하면 $(x${sgn(-Number(x1))})(x${sgn(-Number(x2))})=0$이므로 $x=${x1}$ 또는 $x=${x2}$이다.`
        : `근의 공식으로 $x=${x1}$ 또는 $x=${x2}$이다.`;
      const plug = `${al ** 3}${sgn(-s * al * al)}${kT(al)}${sgn(d)}`;
      return {
        branch: D < 0 ? "나머지 두 근이 허근" : "나머지 두 근이 실근",
        slots: [tm(-s, "x^2"), sgn(d)],
        answer: `$k=${k}$, $x=${x1}$ 또는 $x=${x2}$`,
        steps: [
          ...rows(
            row(
              `그 실근을 $\\alpha$, 나머지 두 근을 $\\beta$, $\\gamma$라 하면 $\\beta\\gamma=\\alpha^2$이고, $${EXPANDED}$이므로 상수항을 비교하면 $${R3}=${-d}$, 곧 $\\alpha^3=${-d}$이다. $\\alpha^3${sgn(d)}=${lin(al, "\\alpha")}(\\alpha^2${tm(al, "\\alpha")}+${m})=0$이고 뒤의 이차식은 판별식이 $${al * al}-${4 * m}=${-3 * m}<0$이므로 실수 $\\alpha=${al}$이다.`,
              `세 근의 곱을 썼으나 실근을 바르게 구하지 못했다.`,
              [
                `$${R3}=\\alpha\\times \\alpha^2=\\alpha^3$이고 상수항을 비교하면 이것이 $${-d}$이다. 세제곱하여 $${-d}$이 되는 실수는 $${al}$뿐이므로 $\\alpha=${al}$이다.`,
                al,
              ],
              [
                `세 근의 곱을 상수항 그대로 보아 $\\alpha^3=${d}$, $\\alpha=${-al}$로 구했다.`,
                -al,
              ],
              al,
            ),
            row(
              `$x=${al}$이 근이므로 방정식에 넣으면 $${plug}=0$이고, $k=${k}$이다.`,
              `$x=${al}$을 넣었으나 $k$의 값을 바르게 구하지 못했다.`,
              [
                `$\\beta+\\gamma=${s}-${wrap(al)}=${u}$, $\\beta\\gamma=${m}$이므로 두 근씩 곱한 것의 합에서 $k=\\alpha(\\beta+\\gamma)+\\beta\\gamma=${wrap(al)}\\times ${wrap(u)}+${m}=${k}$이다.`,
                k,
              ],
              [
                `$k=\\alpha^2+\\beta\\gamma$로 보아 $k=${2 * m}$로 구했다.`,
                2 * m,
              ],
              k,
            ),
            row(
              `$\\beta+\\gamma=${s}-${wrap(al)}=${u}$, $\\beta\\gamma=\\alpha^2=${m}$이므로 $\\beta$, $\\gamma$는 이차방정식 $${quad}=0$의 두 근이고, ${solve}`,
              `두 근의 합과 곱을 구했으나 이차방정식을 바르게 풀지 못했다.`,
              [
                `조립제법으로 $${cubic}$를 $${bare(al)}$로 나누면 몫이 $${quad}$이므로, $${quad}=0$을 풀면 $x=${x1}$ 또는 $x=${x2}$이다.`,
                `${x1},${x2}`,
              ],
              [
                `두 근의 합을 세 근의 합 $${s}$로 보아 $${poly([1, -s, m])}=0$을 풀었다.`,
                `${s * s - 4 * m}`,
              ],
              `${x1},${x2}`,
            ),
          ),
          `이때 $${cubic}=${lin(al)}(${quad})$이다.`,
          `따라서 $k=${k}$이고, 나머지 두 근은 $x=${x1}$ 또는 $x=${x2}$이다.`,
        ],
      };
    },
    check([bT, dT]) {
      const f0 = sideOf(`x^3${bT}=0`);
      const b = num(coef(f0, "x", 2));
      const d = Number(dT);
      const defect = (k: number) => {
        const z = rootsCs([1, b, k, d]);
        let out: C = [1, 0];
        for (let i = 0; i < 3; i++) {
          const [j, l] = [0, 1, 2].filter((t) => t !== i);
          const w = cmul(z[i], z[i]);
          const v = cmul(z[j], z[l]);
          out = cmul(out, [w[0] - v[0], w[1] - v[1]]);
        }
        return out[0];
      };
      const ks = rationalZeros(defect, 3);
      need(ks.length === 1, `k가 하나가 아닙니다. ${ks}`);
      const k = ks[0];
      const all = rootsOf(sideOf(`x^3${bT}${sgn(k)}x${dT}=0`));
      const al = all.find((t) => isNum(t) && num(t) ** 3 === -d)!;
      need(!!al, "실근이 없습니다.");
      const two = all.filter((t) => t !== al);
      return res(
        `$k=${k}$, ${rootsAnswer(two)}`,
        [eq("\\alpha", al)],
        [eq("k", k)],
        [two[0]],
      );
    },
  }),
  spec({
    key: "rational-cubic-with-an-irrational-root-whose-root-sum-equals-root-product",
    format: "서술형",
    difficulty: "심화하",
    title: "한 근이 무리수이고 세 근의 합과 곱이 같은 유리계수 삼차방정식",
    ability: "reasoning",
    plan: "계수가 유리수이므로 켤레인 무리수도 근임을 쓰고, 세 근의 합과 곱이 같다는 조건으로 나머지 한 근을 구한 뒤 세 계수를 정한다.",
    why: "켤레근으로 두 근을 정하는 조건과, 합과 곱이 같다는 조건을 함께 써야 나머지 한 근이 정해진다.",
    concepts: [4, 5],
    pre: [PRE.conjPair, PRE.identity],
    prompt: `유리수 $a$, $b$, $c$에 대하여 삼차방정식 $x^3+ax^2+bx+c=0$의 한 근이 $@$이고 세 근의 합과 세 근의 곱이 같을 때, $a$, $b$, $c$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 2],
      [2, 5],
      [3, 7],
      [-2, 7],
      [3, 5],
    ] as [u: number, v: number][],
    make(u: number, v: number) {
      const m = u * u - v;
      const t = (2 * u) / (m - 1);
      need(Number.isInteger(t), "나머지 근이 정수가 아닙니다.");
      const a = -(2 * u + t);
      const b = m + 2 * u * t;
      const c = -m * t;
      const root = `${u}+\\sqrt{${v}}`;
      const other = `${u}-\\sqrt{${v}}`;
      const quad = `x^2${tm(-2 * u, "x")}${sgn(m)}`;
      const coefs = `${a},${b},${c}`;
      return {
        branch: t > 0 ? "나머지 근이 양수" : "나머지 근이 음수",
        slots: [root],
        answer: `$a=${a}$, $b=${b}$, $c=${c}$`,
        steps: [
          ...rows(
            row(
              `계수가 모두 유리수이고 $${root}$가 근이므로 켤레인 무리수 $${other}$도 근이다. 두 근의 합은 $${2 * u}$, 곱은 $(${root})(${other})=${m}$이다.`,
              `켤레근을 썼으나 두 근의 합과 곱을 바르게 구하지 못했다.`,
              [
                `$x=${root}$에서 $x${sgn(-u)}=\\sqrt{${v}}$의 양변을 제곱하면 $${quad}=0$이다. 좌변의 삼차식을 $${quad}$로 나눈 나머지 $px+q$의 $p$, $q$는 유리수이고, $x=${root}$를 넣으면 $p(${root})+q=0$이므로 $p=q=0$이다. 따라서 $${quad}=0$의 두 근 $${root}$, $${other}$가 모두 근이고, 그 합은 $${2 * u}$, 곱은 $${m}$이다.`,
                m,
              ],
              [
                `$(${root})(${other})$를 $${wrap(u)}^2+${v}$로 계산하여 두 근의 곱을 $${u * u + v}$로 구했다.`,
                u * u + v,
              ],
              m,
            ),
            row(
              `나머지 한 근을 $t$라 하면 $${EXPANDED}$이므로 계수를 비교하여 세 근의 합은 $-a=${2 * u}+t$, 세 근의 곱은 $-c=${lead(m)}t$이다. 두 값이 같으므로 $${2 * u}+t=${lead(m)}t$에서 $${lead(m - 1)}t=${2 * u}$${m - 1 === 1 ? "" : `, \$t=${t}\$`}이다.`,
              `세 근의 합과 곱을 세웠으나 나머지 한 근을 바르게 구하지 못했다.`,
              [
                `$(${quad})(x-t)$를 전개하면 이차항의 계수는 $-(${2 * u}+t)$, 상수항은 $${lead(-m)}t$이고, 세 근의 합과 곱이 같으면 $a=c$이므로 $-(${2 * u}+t)=${lead(-m)}t$에서 $t=${t}$이다.`,
                t,
              ],
              [
                `두 근의 합을 $${u}$로 보아 $${u}+t=${lead(m)}t$에서 $t=${fx(u / (m - 1))}$로 구했다.`,
                u / (m - 1),
              ],
              t,
            ),
            row(
              `따라서 $a=-(${2 * u}${sgn(t)})=${a}$, $b=${m}+${wrap(t)}\\times ${wrap(2 * u)}=${b}$, $c=-${wrap(m)}\\times ${wrap(t)}=${c}$이다.`,
              `세 근으로 계수를 구했으나 $a$, $b$, $c$를 모두 바르게 구하지 못했다.`,
              [
                `$(${quad})${lin(t)}$를 전개하면 $${poly([1, a, b, c])}$이므로 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
                coefs,
              ],
              [
                `두 근씩 곱한 것의 합을 $${m}+${wrap(t)}\\times ${wrap(u)}$로 보아 $b=${m + u * t}$로 구했다.`,
                `${a},${m + u * t},${c}`,
              ],
              coefs,
            ),
          ),
          `이때 $${poly([1, a, b, c])}=${lin(t)}(${quad})$이다.`,
          `그러므로 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
        ],
      };
    },
    check([root]) {
      const [, uT, vT] = /^(-?\d+)\+\\sqrt\{(\d+)\}$/.exec(root)!;
      const [u, v] = [Number(uT), Number(vT)];
      const hits: number[][] = [];
      for (let t = -60; t <= 60; t++) {
        const f = E(`(x^2${sgn(-2 * u)}x${sgn(u * u - v)})(x${sgn(-t)})`);
        const cs = [2, 1, 0].map((e) => num(coef(f, "x", e)));
        if (cs[0] === cs[2]) hits.push([t, ...cs]);
      }
      need(hits.length === 1, `t가 하나가 아닙니다. ${hits}`);
      const [t, a, b, c] = hits[0];
      return res(
        `$a=${a}$, $b=${b}$, $c=${c}$`,
        [n(u * u - v)],
        [eq("t", t)],
        [eq("b", b)],
      );
    },
  }),
];
