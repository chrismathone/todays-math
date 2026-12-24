/**
 * 응용 · 단답형 — x=0 에서 이어진 구간별 일차함수(기울기가 a 의 일차식)가 실수 전체에서 실수 전체로의 일대일대응이
 * 되도록 하는 정수 a 의 값의 합.
 * 결정적인 판단: 두 식이 x=0 에서 같은 값 c 를 가지므로 그래프가 이어져 있고, 일대일대응이려면 두 기울기의 부호가
 * 같아야 한다(한쪽이 0 이면 상수인 부분이 생기고, 부호가 다르면 같은 값이 두 번 나온다). «모두 양수» · «모두 음수» 를
 * 나누어 연립일차부등식을 풀면 한쪽만 해가 있다.
 * 흔한 오류: 기울기가 0 인 끝값을 넣는다 · 해가 없는 쪽을 보지 않고 다른 쪽 부등식을 거꾸로 푼다.
 */
import { E, eq, int, n, need, put, res } from "../../check";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { fracText, gcd, steady, sumText } from "./kit";

const FUNC = "h2-03-01-c1";
const SYSTEM = "h1-02-23-c4";

/** 기울기 m1·a+k1 (x≥0), m2·a+k2 (x<0) — m1 · m2 의 부호는 서로 다르다. 공통 상수 c */
type A = [m1: number, k1: number, m2: number, k2: number, c: number];
/** a 의 일차식의 글: (2a-3), (5-a) */
function slopeText(m: number, k: number) {
  const ma = Math.abs(m) === 1 ? "a" : `${Math.abs(m)}a`;
  return m > 0 ? `(${ma}${k > 0 ? "+" : "-"}${Math.abs(k)})` : `(${k}-${ma})`;
}
const piece = (m: number, k: number, c: number) =>
  `${slopeText(m, k)}x${c > 0 ? "+" : "-"}${Math.abs(c)}`;
/** 기울기가 0 이 되는 a(분수 n/d) */
const root = (m: number, k: number) => [-k, m] as const;
/** 두 기울기가 같은 부호인 정수 a 들(유계 — m1, m2 의 부호가 다르다) */
function solutions(m1: number, k1: number, m2: number, k2: number) {
  const out: number[] = [];
  for (let a = -40; a <= 40; a++)
    if ((m1 * a + k1) * (m2 * a + k2) > 0) out.push(a);
  return out;
}
/** 기울기가 0 인 끝값까지 넣은 정수 */
function closedSolutions(m1: number, k1: number, m2: number, k2: number) {
  const out: number[] = [];
  for (let a = -40; a <= 40; a++)
    if ((m1 * a + k1) * (m2 * a + k2) >= 0) out.push(a);
  return out;
}
const total = (vs: readonly number[]) => vs.reduce((s, v) => s + v, 0);
/** 부등식 m a + k > 0 (또는 < 0) 의 해의 글 */
function solveText(m: number, k: number, positive: boolean) {
  const [nn, d] = root(m, k);
  const bound = fracText(nn, d);
  // m>0: ma+k>0 ⇔ a>−k/m. m<0 이면 부등호가 바뀐다.
  const greater = m > 0 === positive;
  return `a${greater ? ">" : "<"}${bound}`;
}

export const pieceSign = spec<A>({
  key: "piecewise-linear-bijection-integer-sum",
  format: "단답형",
  difficulty: "응용",
  title: "이어진 구간별 일차함수가 일대일대응이 되는 정수의 합",
  ability: "reasoning",
  plan: "두 식이 x=0 에서 이어짐을 확인하고, 두 기울기가 모두 양수인 경우와 모두 음수인 경우의 연립부등식을 각각 푼다.",
  why: "이어진 두 직선으로 된 그래프가 일대일대응이 되려면 두 기울기의 부호가 같아야 하고, 그 조건은 a 에 대한 연립일차부등식이다.",
  concepts: [2, 5],
  pre: [FUNC, SYSTEM],
  bundle: "조각마다 단조 + 이음매",
  prompt:
    "함수 $f(x)=\\begin{cases} @ & (x\\ge 0) \\\\ @ & (x<0) \\end{cases}$가 실수 전체의 집합에서 실수 전체의 집합으로의 일대일대응이 되도록 하는 정수 $a$의 값의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "기울기의 a 의 계수 ±1 · ±2 · ±3(두 식의 부호가 다름), 상수 −6 ~ 6, 공통 상수 −4 ~ 4",
    when: "조건을 만족시키는 정수가 둘 ~ 다섯이고 합이 0 이 아니다. 기울기가 0 인 끝값까지 넣은 합이 정답과 다르고, 답이 발문의 수와 같지 않다.",
    branch: "두 기울기가 모두 양수 / 모두 음수",
    load: "정수 다섯 이하",
    each: () =>
      spread(
        grid(
          [1, 2, 3, -1, -2, -3],
          [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
          [1, 2, 3, -1, -2, -3],
          [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
          [-4, -3, -2, -1, 1, 2, 3, 4],
        ).filter(([m1, , m2]) => m1 * m2 < 0),
        "h2-0302-piece-sign",
      ) as A[],
    test: (m1, k1, m2, k2, c) => {
      const s = solutions(m1, k1, m2, k2);
      const shown = [m1, k1, m2, k2, c].map(Math.abs);
      return (
        ((s.length < 2 || s.length > 5) && "정수의 개수") ||
        (!total(s) && "합이 0") ||
        (total(closedSolutions(m1, k1, m2, k2)) === total(s) &&
          "끝값을 넣어도 같음") ||
        (gcd(Math.abs(m1), Math.abs(k1)) > 1 && "첫 기울기에 공약수") ||
        (gcd(Math.abs(m2), Math.abs(k2)) > 1 && "둘째 기울기에 공약수") ||
        (shown.includes(Math.abs(total(s))) && "답이 발문에 보임") ||
        // 끝값이 분수이면 계수를 하나 바꾸어도 사이의 정수가 그대로일 수 있다 — 발문의 수 하나하나가 답을 정하게 한다.
        (steady(
          [piece(m1, k1, c), piece(m2, k2, c)],
          (sl) => `${quickSum(sl[0]!, sl[1]!)}`,
        ) &&
          "수 하나를 바꾸어도 답이 같음")
      );
    },
    twin: (...a) => a.join("|"),
    // a 를 옮기면 두 끝값이 함께 옮겨진다 — 계수와 두 끝값의 분수 부분 · 사이의 정수 개수가 같으면 같은 문항이다.
    same: (m1, k1, m2, k2) => {
      const s = solutions(m1, k1, m2, k2);
      const frac = (m: number, k: number) =>
        (((-k % m) + Math.abs(m)) % Math.abs(m)) / Math.abs(m);
      return [
        `h2f2:piece-sign:${Math.abs(m1)}|${Math.abs(m2)}|${s.length}|${frac(m1, k1)}|${frac(m2, k2)}`,
      ];
    },
    count: 10,
    audit: (m1, k1, m2, k2, c) => {
      // 그래프가 이어지고(두 식의 x=0 값이 c), 정수 a 를 하나씩 넣어 두 기울기의 부호로 다시 가른다.
      const s = solutions(m1, k1, m2, k2);
      for (const a of s)
        if ((m1 * a + k1) * (m2 * a + k2) <= 0) return "부호가 다른 a";
      if (!c) return "공통 상수가 0";
      return false;
    },
  },
  make(m1, k1, m2, k2, c) {
    const s = solutions(m1, k1, m2, k2);
    const up = m1 * s[0]! + k1 > 0;
    const [s1, s2] = [slopeText(m1, k1), slopeText(m2, k2)];
    const [b1, b2] = [fracText(...root(m1, k1)), fracText(...root(m2, k2))];
    const sol = (positive: boolean) => [
      solveText(m1, k1, positive),
      solveText(m2, k2, positive),
    ];
    const [pp, nn] = [sol(true), sol(false)];
    const lo = Math.min(...[root(m1, k1), root(m2, k2)].map(([x, y]) => x / y));
    const [loT, hiT] =
      lo === root(m1, k1)[0] / root(m1, k1)[1] ? [b1, b2] : [b2, b1];
    const range = `${loT}<a<${hiT}`;
    return {
      branch: up ? "두 기울기가 모두 양수" : "두 기울기가 모두 음수",
      slots: [piece(m1, k1, c), piece(m2, k2, c)],
      answer: `$${total(s)}$`,
      steps: [
        `두 식에 $x=0$을 넣으면 모두 $${c}$이므로 $f(0)=${c}$이고, $y=f(x)$의 그래프는 $x=0$에서 이어진 두 직선으로 되어 있다.`,
        `일대일대응이려면 두 직선의 기울기 $${s1}$, $${s2}$의 부호가 같아야 한다. 한쪽이 $0$이면 그 범위에서 함숫값이 하나뿐이고, 부호가 다르면 같은 함숫값이 두 번 나온다.`,
        `두 기울기가 모두 양수이면 ${pp.map((t) => `$${t}$`).join(", ")}이므로 ${up ? `$${range}$이다` : "이를 함께 만족시키는 $a$는 없다"}.`,
        `두 기울기가 모두 음수이면 ${nn.map((t) => `$${t}$`).join(", ")}이므로 ${up ? "이를 함께 만족시키는 $a$는 없다" : `$${range}$이다`}.`,
        `$${range}$인 정수 $a$는 ${s.map((v) => `$${v}$`).join(", ")}이고, 그 합은 $${sumText(s)}$이다.`,
      ],
    };
  },
  check([p1, p2]) {
    const [sum, f0] = readSum(String(p1), String(p2));
    return res(n(sum), [eq("f(0)", f0)]);
  },
});

/**
 * 거름(test)이 쓰는 빠른 판 — «(…)x±c» 의 괄호 안을 a 의 일차식으로 읽어 수로만 계산한다. 후보 수만 개에 기호 계산을
 * 돌리면 시험이 시간을 넘는다. 검산(check)은 따로 기호 계산으로 읽는다.
 */
function quickSum(p1: string, p2: string): number {
  const read = (p: string) => {
    const m = /^\((.+)\)x([+-]\d+)$/.exec(p.trim());
    need(!!m, "식을 읽지 못했다");
    let [ma, k] = [0, 0];
    const body = m![1]!;
    const terms = [...body.matchAll(/([+-]?)(\d*)(a?)/g)].filter(
      (t) => t[0] !== "",
    );
    need(terms.map((t) => t[0]).join("") === body, "식을 읽지 못했다");
    for (const [, sg, d, a] of terms) {
      const v = (sg === "-" ? -1 : 1) * (d ? Number(d) : 1);
      need(!!d || !!a, "식을 읽지 못했다");
      if (a) ma += v;
      else k += v;
    }
    return [ma, k, Number(m![2])] as const;
  };
  const [[m1, k1, c1], [m2, k2, c2]] = [read(p1), read(p2)];
  need(c1 === c2, "x=0 에서 이어지지 않는다");
  const ok = solutions(m1, k1, m2, k2);
  need(
    ok.length > 0 && !ok.includes(-40) && !ok.includes(40),
    "정수가 유한하지 않다",
  );
  return total(ok);
}
/** 인쇄된 두 식을 읽어 정수 a 를 −40 ~ 40 에서 하나씩 넣고, x=0 에서 이어지는지와 두 기울기의 부호를 본다 — [합, f(0)] */
function readSum(p1: string, p2: string): [number, number] {
  const [f1, f2] = [E(p1), E(p2)];
  const at = (f: ReturnType<typeof E>, a: number, x: number) =>
    int(put(put(f, "a", a), "x", x));
  const ok: number[] = [];
  for (let a = -40; a <= 40; a++) {
    need(at(f1, a, 0) === at(f2, a, 0), "x=0 에서 이어지지 않는다");
    const [u, v] = [at(f1, a, 1) - at(f1, a, 0), at(f2, a, 0) - at(f2, a, -1)];
    if (u * v > 0) ok.push(a);
  }
  need(
    ok.length > 0 && !ok.includes(-40) && !ok.includes(40),
    "정수가 유한하지 않다",
  );
  return [total(ok), at(f1, 0, 0)];
}
