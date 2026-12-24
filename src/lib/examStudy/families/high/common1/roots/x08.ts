/**
 * HC10208 이차방정식의 판별식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c08a.ts` · `c08b.ts`는 고치지 않는다. 판별식은 b²으로만 b를 보므로, 답이 판별식의 부호나 경계만으로
 * 정해지는 유형은 b의 부호를 바꾼 발문이 같은 답을 낸다(발문 변조 시험이 «변조를 통과시킴»으로 막는다). 그래서
 * 답에 근 자체가 들어가 b의 부호가 답을 바꾸는 유형만 늘린다. 늘리지 않는 유형과 까닭은 보고서
 * (`high-common1-expand-g-20261224.md`)의 HC10208 절에 적었다.
 */
import { E, coef, eq, int, n, need, put, range, res } from "../../check";
import { P, sgn } from "../../mp";
import { more, spec, type HighExpansion, type HighSpec } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { factored } from "../equations/kit";
import { PRE } from "./kit";

/* ── 새 구조: 중근을 갖게 하는 k가 둘일 때의 큰 중근 ── */
/**
 * x²+2kx+(qk+p)=0. D/4=k²-qk-p=(k-k1)(k-k2)이고 k마다 중근은 -k이다. 처음 판(x²-2kx)은 중근이 k 자신이어서 «큰 k»를
 * 답해도 맞았다(HC10208 검토 4~7). 일차항의 부호를 바꾸어 큰 중근이 -k1(작은 k의 부호를 바꾼 것)이 되게 했다 — 두 k가
 * 부호만 다르지 않으므로(q≠0) -k1은 큰 k(k2)와 다르다.
 */
const kTerm = (q: number, p: number) =>
  `${q === 1 ? "+" : q === -1 ? "-" : sgn(q)}k${sgn(p)}`;
const largerDoubleRoot: HighSpec = spec({
  key: "larger-of-two-double-roots",
  format: "단답형",
  difficulty: "응용",
  title: "중근을 갖게 하는 상수가 둘일 때 두 중근 가운데 큰 것",
  ability: "reasoning",
  plan: "판별식을 0으로 두어 k에 대한 이차방정식을 풀고, k의 값마다 방정식을 완전제곱식으로 고쳐 중근을 구한다.",
  why: "판별식의 조건에서 k가 둘 나오고, k마다 중근이 달라서 두 경우를 모두 풀어 견주어야 한다.",
  concepts: [1, 3],
  pre: [PRE.double, PRE.linear],
  prompt:
    "$x$에 대한 이차방정식 $x^2+2kx@=0$이 중근을 갖도록 하는 실수 $k$의 값은 두 개이다. 이때 생기는 두 중근 가운데 큰 것을 구하시오.",
  args: [],
  more: {
    domain:
      "중근을 갖게 하는 두 k의 값 k1<k2는 ±1~9, 상수항 qk+p에서 q=k1+k2, p=-k1k2",
    when: "q≠0(두 k가 부호만 다르면 큰 중근이 |k1|이어서 일차항의 부호를 바꾸어도 답이 같다). |p|는 40 이하.",
    branch: "두 k의 부호가 같음 / 다름",
    load: "|p| 40 이하",
    each: () =>
      spread(
        grid(nonzero(9), nonzero(9)).filter(([a, b]) => a < b),
        "x08-larger-double",
      ),
    test: (k1: number, k2: number) =>
      (k1 + k2 === 0 && "두 k가 부호만 다름") ||
      (Math.abs(k1 * k2) > 40 && "상수항이 큼"),
    // x를 -x로 바꾸면 두 k의 부호가 바뀐다(묻는 것은 큰 중근이라 답은 바뀌나 판단은 같다).
    twin: (k1: number, k2: number) =>
      [`${k1}|${k2}`, `${-k2}|${-k1}`].sort()[0],
    same: (k1: number, k2: number) => [
      `h8:dbl2:${[`${k1}|${k2}`, `${-k2}|${-k1}`].sort()[0]}`,
    ],
    // 갈래마다 절반 이하 · 같은 답 삼분의 일 이하를 지키면 넷이다.
    count: 4,
  },
  make(k1: number, k2: number) {
    const [q, p] = [k1 + k2, -k1 * k2];
    const K = P.coef([1, -q, -p], "k").tex;
    const one = (k: number) =>
      `$k=${k}$이면 주어진 방정식은 $${P.coef([1, 2 * k, k * k]).tex}=0$, 곧 $${factored(-k, -k)}=0$이므로 중근은 $${-k}$이다.`;
    return {
      branch: k1 * k2 > 0 ? "두 k의 부호가 같음" : "두 k의 부호가 다름",
      slots: [kTerm(q, p)],
      answer: `$${-k1}$`,
      steps: [
        `중근을 가지려면 판별식 $D$가 $0$이어야 한다. $D=(2k)^2-4(${P.coef([q, p], "k").tex})=4(${K})$이다.`,
        `$${K}=0$에서 $${factored(k1, k2, "k")}=0$이므로 $k=${k1}$ 또는 $k=${k2}$이다.`,
        `${one(k1)} 또 ${one(k2)}`,
        `따라서 두 중근 가운데 큰 것은 $${-k1}$이다.`,
      ],
    };
  },
  check([slot]) {
    // 상수항 qk+p를 읽고, 정수 k를 하나씩 넣어 D/4=k²-(qk+p)가 0인 것을 모은다. 그때 중근은 x=-k이다.
    const c = E(`0${slot}`);
    const [q, p] = [int(coef(c, "k", 1)), int(coef(c, "k", 0))];
    const ks = range(-40, 40).filter((k) => k * k - (q * k + p) === 0);
    need(ks.length === 2);
    return res(
      n(Math.max(...ks.map((k) => -k))),
      ks.map((k) => eq("k", n(k))),
    );
  },
});

/* ── 새 구조: 중근의 조건으로 정한 상수를 이차항의 계수로 쓴 방정식 ── */
const gcdOf = (x: number, y: number): number =>
  y ? gcdOf(y, x % y) : Math.abs(x);
/** -a/b를 기약분수로 */
function minusOver(a: number, b: number): string {
  const g = gcdOf(a, b);
  const [u, v] = [(-a / g) * Math.sign(b), Math.abs(b) / g];
  return v === 1 ? `${u}` : `${u < 0 ? "-" : ""}\\dfrac{${Math.abs(u)}}{${v}}`;
}
/**
 * ax²+2bx+k=0이 중근을 가지면 k=b²/a이고, 이 k를 이차항의 계수로 쓴 kx²+2bx+a=0도 판별식이 같아(b²-ka=0) 중근
 * -a/b를 갖는다. 공개 constant-plus-double-root(상수를 정하고 그 방정식의 중근)와 달리, 정한 상수로 «다른» 방정식을
 * 세우고 그 판별식이 다시 0이 됨을 보아야 한다.
 */
const swappedDouble: HighSpec = spec({
  key: "double-root-after-swapping-coefficients",
  format: "단답형",
  difficulty: "응용",
  title: "중근의 조건으로 정한 상수를 이차항의 계수로 쓴 방정식의 근",
  ability: "reasoning",
  plan: "판별식을 0으로 두어 상수를 정한 뒤, 그 상수로 세운 방정식을 완전제곱식으로 고친다.",
  why: "정한 상수를 이차항의 계수로 옮긴 방정식도 판별식이 0이 되어 중근을 가짐을 알아보아야 한다.",
  concepts: [1, 2],
  pre: [PRE.double, PRE.linear],
  prompt:
    "이차방정식 $@+k=0$이 중근을 가질 때, 이차방정식 $kx^2@=0$의 근을 구하시오. (단, $k$는 상수이다.)",
  args: [],
  more: {
    domain: "ax²+2bx+k=0에서 a는 1~6, b는 ±1~12",
    when: "k=b²/a가 자연수이고 60 이하이다.",
    branch: "근이 정수 / 정수가 아님",
    load: "k 60 이하",
    each: () => spread(grid(span(1, 6), nonzero(12)), "x08-swapped-double"),
    test: (a: number, b: number) =>
      ((b * b) % a !== 0 && "k가 정수가 아님") ||
      ((b * b) / a > 60 && "k가 큼"),
    // a, b를 같은 수배 하면 k도 그 수배가 되어 두 방정식이 모두 상수배이다. x를 -x로 바꾸면 b의 부호만 바뀐다.
    twin: (a: number, b: number) => {
      const g = gcdOf(a, b);
      return `${a / g}|${Math.abs(b) / g}`;
    },
    same: (a: number, b: number) => {
      const g = gcdOf(a, b);
      return [`h8:swap:${a / g}|${Math.abs(b) / g}`];
    },
    count: 4,
  },
  make(a: number, b: number) {
    const k = (b * b) / a;
    const root = minusOver(a, b);
    const first = P.coef([a, 2 * b, 0]).tex;
    const tail = `${sgn(2 * b)}x${sgn(a)}`;
    const ka = a === 1 ? "k" : `${a}k`;
    // (bx+a)²=(-bx-a)²이므로 x의 계수를 양수로 쓴다.
    const [u, w] = b > 0 ? [b, a] : [-b, -a];
    const square = `(${u === 1 ? "" : u}x${sgn(w)})^2`;
    // a가 제곱수이면 k=b²/a도 제곱수여서 두 번째 방정식의 좌변이 그대로 완전제곱식이다 — a배 하지 않고 바로
    // 쓴다(HC10208 재검토 — «x²-4x+4»를 «(2x-4)²»으로 돌아가지 않는다).
    const q = Math.round(Math.sqrt(a));
    const own =
      q * q === a
        ? `(${Math.abs(b) / q === 1 ? "" : Math.abs(b) / q}x${sgn(b > 0 ? q : -q)})^2`
        : "";
    return {
      branch: a === gcdOf(a, b) ? "근이 정수" : "근이 정수가 아님",
      slots: [first, tail],
      answer: `$${root}$`,
      steps: [
        `$${first}+k=0$이 중근을 가지므로 판별식을 $D$라 하면 $\\dfrac{D}{4}=${b < 0 ? `(${b})` : b}^2-${ka}=0$이고, $k=${k}$이다.`,
        `이때 두 번째 방정식은 $${k}x^2${tail}=0$이다.`,
        own
          ? `좌변을 인수분해하면 $${own}=0$이다.`
          : `양변을 $${a}$배 하면 $${P.coef([b * b, 2 * a * b, a * a]).tex}=0$, 곧 $${square}=0$이다.`,
        `따라서 구하는 근은 $x=${root}$(중근)이다.`,
      ],
    };
  },
  check([s, t]) {
    // 앞 방정식의 계수에서 판별식이 0이 되는 k를 구하고, 그 k를 이차항의 계수로 쓴 방정식의 중근을 구한다.
    const f = E(s);
    const [A, B] = [int(coef(f, "x", 2)), int(coef(f, "x", 1))];
    need(A > 0 && (B * B) % (4 * A) === 0);
    const k = (B * B) / (4 * A);
    const g = E(`${k}x^2${t}`);
    const [b2, c2] = [int(coef(g, "x", 1)), int(coef(g, "x", 0))];
    need(b2 * b2 === 4 * k * c2);
    return res(n(-b2, 2 * k), [eq("k", n(k))]);
  },
});

/* ── 새 구조: 두 방정식이 함께 중근을 갖는 상수 ── */
/** x²+2(k+p)x+(qk+r)=0의 일차항 · 상수항(발문의 글). D/4=(k-α)(k-β)가 되게 q=2p+α+β, r=p²-αβ로 정한다. */
function bothTail(p: number, al: number, be: number) {
  const [q, r] = [2 * p + al + be, p * p - al * be];
  const kk = q === 1 ? "+k" : q === -1 ? "-k" : `${sgn(q)}k`;
  return {
    q,
    r,
    tail: `+2${p ? `(k${sgn(p)})` : "k"}x${kk}${r ? sgn(r) : ""}`,
  };
}
const squareOf = (v: number, letter = "x") =>
  v ? `(${letter}${sgn(v)})^2` : `${letter}^2`;
/**
 * 두 방정식 x²+2(k+p)x+(qk+r)=0, x²+2(k+s)x+(uk+w)=0이 모두 중근을 갖는 k. 방정식마다 판별식이 0이 되는 k가 둘씩
 * 나오고(k에 대한 이차방정식), 두 조건을 함께 만족하는 값 하나만 답이다 — 공개 at-least-one-has-real-roots(적어도
 * 하나)와 real-and-imaginary-together(실근과 허근)는 «또는» · 부호의 조건이고, 공개 larger-of-two-double-roots는
 * 방정식이 하나다.
 */
const bothDouble: HighSpec = spec({
  key: "two-equations-double-roots-together",
  format: "단답형",
  // 심화중으로 넣었다가 총괄 재검토(2026-12-24)로 응용에 옮겼다 — 판별식을 두 번 세워 공통인 값을 고르는 한 갈래뿐이다.
  difficulty: "응용",
  title: "두 이차방정식이 함께 중근을 갖게 하는 상수",
  ability: "reasoning",
  plan: "방정식마다 판별식을 0으로 두어 k에 대한 이차방정식을 풀고, 두 조건을 함께 만족하는 값을 고른다.",
  why: "방정식마다 중근의 조건에서 k가 둘씩 나오므로, 두 조건을 모두 만족하는 값만 남겨야 한다.",
  concepts: [1, 3],
  pre: [PRE.double, PRE.linear],
  prompt:
    "$x$에 대한 두 이차방정식 $x^2@=0$, $x^2@=0$이 모두 중근을 갖도록 하는 실수 $k$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "일차항 2(k+p)x, 2(k+s)x에서 p, s는 ±3 이하, 함께 만족하는 k=α는 ±1~6, 남는 두 값 β, γ는 ±6 이하",
    when: "α, β, γ가 서로 다르다. 상수항의 k의 계수가 0이 아니고 상수의 절댓값은 40 이하이다.",
    branch: "k가 양수 / 음수",
    load: "상수의 절댓값 40 이하",
    each: () =>
      spread(
        grid(
          span(-3, 3),
          span(-3, 3),
          nonzero(6),
          span(-6, 6),
          span(-6, 6),
        ).filter(([, , a, b, c]) => a !== b && a !== c && b !== c),
        "x08-both-double",
      ),
    test: (p: number, s: number, al: number, be: number, ga: number) => {
      const [one, two] = [bothTail(p, al, be), bothTail(s, al, ga)];
      return (
        ((!one.q || !two.q) && "상수항에 k가 없음") ||
        ((Math.abs(one.r) > 40 || Math.abs(two.r) > 40) && "상수가 큼")
      );
    },
    // x를 옮기면 p, s가 함께, k를 옮기면 p, s와 α, β, γ가 함께 바뀐다. 남는 것은 p-s와 β-α, γ-α이다. 두 방정식을
    // 맞바꾸거나 x, k의 부호를 함께 바꾸어도 같은 문항이다.
    twin: (p: number, s: number, al: number, be: number, ga: number) =>
      [
        [p - s, be - al, ga - al],
        [s - p, ga - al, be - al],
        [s - p, al - be, al - ga],
        [p - s, al - ga, al - be],
      ]
        .map((v) => v.join("|"))
        .sort()[0],
    same: (_p: number, _s: number, al: number) => [`h8:both:${al}`],
    // 갈래가 둘이라 한 갈래가 둘까지만 들어간다(넷).
    count: 4,
  },
  make(p: number, s: number, al: number, be: number, ga: number) {
    const [one, two] = [bothTail(p, al, be), bothTail(s, al, ga)];
    const line = (
      n1: string,
      v: number,
      t: ReturnType<typeof bothTail>,
      other: number,
    ) => {
      const K = P.coef([1, 2 * v - t.q, v * v - t.r], "k").tex;
      const [lo, hi] = [Math.min(al, other), Math.max(al, other)];
      return [
        `${n1} 방정식이 중근을 가지려면 판별식 $D$가 $0$이어야 한다. $\\dfrac{D}{4}=${squareOf(v, "k")}-(${P.coef([t.q, t.r], "k").tex})=${K}$이다.`,
        `$${K}=0$에서 $${factored(lo, hi, "k")}=0$이므로 $k=${lo}$ 또는 $k=${hi}$이다.`,
      ];
    };
    return {
      branch: al > 0 ? "k가 양수" : "k가 음수",
      slots: [one.tail, two.tail],
      answer: `$${al}$`,
      steps: [
        ...line("첫째", p, one, be),
        ...line("둘째", s, two, ga),
        `두 방정식이 모두 중근을 가지려면 두 조건을 함께 만족해야 하므로 $k=${al}$이다. 이때 두 방정식은 $${squareOf(al + p)}=0$, $${squareOf(al + s)}=0$이다.`,
        `따라서 $k=${al}$이다.`,
      ],
    };
  },
  check([s, t]) {
    // 두 방정식을 읽어 판별식을 k의 식으로 세우고, 정수 k를 하나씩 넣어 두 판별식이 함께 0이 되는 것을 모은다.
    const disc = (tail: string) => {
      const f = E(`x^2${tail}`);
      const [B, C] = [coef(f, "x", 1), coef(f, "x", 0)];
      return (k: number) => {
        const [b, c] = [int(put(B, "k", k)), int(put(C, "k", k))];
        return b * b - 4 * int(coef(f, "x", 2)) * c;
      };
    };
    const [d1, d2] = [disc(s), disc(t)];
    const ks = range(-60, 60).filter((k) => d1(k) === 0 && d2(k) === 0);
    need(ks.length === 1);
    return res(n(ks[0]), [eq("k", n(ks[0]))]);
  },
});

export const x08: HighExpansion = {
  lesson: "HC10208",
  same: {},
  more: {
    /* ── 기본 ── */
    "constant-plus-double-root": more<[number, number]>({
      domain: "ax²-2arx+k=0에서 a는 1~5, 중근 r은 ±1~9",
      when: "k=ar²이 100 이하. 답 k+r이 0이 아니다.",
      branch: "이차항의 계수가 1 / 1이 아님",
      load: "k 100 이하",
      each: () => spread(grid(span(1, 5), nonzero(9)), "x08-double-root"),
      test: (a, r) =>
        (a * r * r > 100 && "k가 큼") || (a * r * r + r === 0 && "답이 0"),
      // 양변을 a로 나누면 x²-2rx+k/a=0이어서 중근 r만 문항의 수다(HC10208 검토 2와 공개-12 — 이차항의 계수와 부호만
      // 다른 같은 문항). x를 -x로 바꾸면 r의 부호만 바뀐다.
      twin: (_a, r) => `${Math.abs(r)}`,
      same: (a, r) => [`h8:double:${a}|${Math.abs(r)}`],
      // 갈래(이차항의 계수가 1인가)마다 절반 이하를 지키면 셋이다.
      count: 3,
    }),
    /* ── 심화하 ── */
    "right-triangle-from-double-root": more<[number, number]>({
      domain:
        "빗변 a와 두 변 b, c가 서로소인 피타고라스 세 수(유클리드 공식, m≤8)이고 b, c는 두 차례 모두",
      when: "a+c는 130 이하. 넓이 bc/2가 자연수이다(한 변이 짝수이므로 늘 그렇다). 두 변을 맞바꾼 삼각형은 같은 문항이다.",
      branch: "c가 b보다 긺 / c가 b보다 짧음",
      load: "a+c 130 이하",
      each: () =>
        spread(
          grid(span(2, 8), span(1, 7)).flatMap(([m, k]) => {
            if (k >= m || (m - k) % 2 === 0 || gcdOf(m, k) !== 1) return [];
            const [u, v, h] = [m * m - k * k, 2 * m * k, m * m + k * k];
            return [
              [h + v, u],
              [h + u, v],
            ] as [number, number][];
          }),
          "x08-right-triangle",
        ),
      test: (s: number) => s > 130 && "a+c가 큼",
      // 세 변을 같은 수배 하면 같은 삼각형의 닮은꼴이고, 두 변 b, c를 맞바꾼 것도 같은 삼각형이다(HC10208 재검토 —
      // 검토 13과 공개-76, 12와 16). 기약인 두 변을 작은 것부터 남긴다.
      twin: (s: number, b: number) => {
        const d = (b * b) / s;
        const c = (s - d) / 2;
        const g = gcdOf(b, c);
        return [b / g, c / g].sort((x, y) => x - y).join("|");
      },
      same: (s: number, b: number) => {
        const d = (b * b) / s;
        const c = (s - d) / 2;
        const g = gcdOf(b, c);
        return [`h8:tri:${b / g}|${c / g}`];
      },
      count: 5,
    }),
  },
  // 통합 유형 시범(x08mix.ts)은 싣지 않는다 — 방정식과 부등식은 문항이 넉넉해 통합 유형은 경우의 수와 행렬에만
  // 넣기로 했다(총괄 2026-12-24). 파일만 가지에 남긴다.
  extra: [largerDoubleRoot, swappedDouble, bothDouble],
};
