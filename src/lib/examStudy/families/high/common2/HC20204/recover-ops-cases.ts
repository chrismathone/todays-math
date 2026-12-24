/**
 * HC20204 T1 — A={x | x²+@x+@≤0}, B={x | ax²+bx+c≥0}(꼴 0) 또는 {x | ax²+bx+c≤0}(꼴 1) 에서 A∪B, A∩B 로 B 를
 * 되찾고, B 의 모양으로 a 의 부호를 정한 뒤 이차부등식 cx²+bx+a≤0 의 해를 서술(심화상 서술형 · 묶음 R).
 *
 * 판단 셋이 얽힌다: ① B 되찾기(M1 의 판단을 구간에서 — A 에 없는 A∪B 의 수와 A∩B 의 수를 합한다)
 * ② B 가 «두 수 사이»(꼴 0, ≥0)이거나 «두 범위»(꼴 1, ≤0)이므로 그래프가 위로 볼록, 곧 a<0
 * ③ cx²+bx+a≤0 을 음수 a 로 나누면 부등호의 방향이 바뀌고, 그 뒤 이차항의 계수 αβ 의 부호가 해가 두 근 사이인지
 * 바깥인지를 정한다.
 * 모든 문항에서 a<0 이다 — 가장 흔한 오해 «a>0(아래로 볼록)으로만 본다»가 늘 다른 답을 내도록(설계표의
 * «위로 볼록만»은 볼록 방향 하나만 보는 오해를 뜻한다. 학생이 기대는 쪽은 최고차항이 양수인 꼴이라 그쪽을 오해로 둔다).
 * x 를 −x 로 바꾼 문항은 같은 문항이다(열쇠에서 지운다). 갈래는 αβ 의 부호(해가 두 범위 / 두 근 사이).
 */
import { E, eq, int, n, need, poly, product, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { loose, signed, span } from "./sets";

const KEY = "recover-ops-cases";
/** [꼴, p, q, α, β] — A=[p, q]. 꼴 0 은 B=[α, β], 꼴 1 은 B 가 x≤α 또는 x≥β */
type Args = [form: number, p: number, q: number, al: number, be: number];

const gcd = (u: number, v: number): number => (v ? gcd(v, u % v) : Math.abs(u));
/** num/den 의 글(약분 · 분모는 양수) */
function fr(num: number, den: number): string {
  const [m, d] = den < 0 ? [-num, -den] : [num, den];
  const g = gcd(m, d) || 1;
  const [a, b] = [m / g, d / g];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{${b}}`;
}
/** 해의 글 — 두 근 사이 또는 바깥 */
const region = (lo: string, hi: string, between: boolean) =>
  between ? `$${lo}\\le x\\le ${hi}$` : `$x\\le ${lo}$ 또는 $x\\ge ${hi}$`;
/** a 의 부호가 σ 이고 ax²+bx+c=a(x−α)(x−β) 일 때 cx²+bx+a≤0 의 해: 두 근 1/α, 1/β, σαβ>0 이면 사이 */
function solved(al: number, be: number, sigma: number): string {
  const rs = ([[1, al], [1, be]] as const).slice().sort((u, v) => u[0] / u[1] - v[0] / v[1]);
  return region(fr(...rs[0]!), fr(...rs[1]!), sigma * al * be > 0);
}
/** 계수 k 와 a 의 곱의 글 */
const ka = (k: number) => (k === 1 ? "a" : k === -1 ? "-a" : `${k}a`);
/** (x−r) 의 글 */
const factor = (r: number) => (r < 0 ? `(x+${-r})` : `(x-${r})`);
/** 높은 차수부터의 계수로 쓴 x 의 이차식 */
function quad(A: number, B: number, C: number): string {
  const lead = A === 1 ? "x^2" : A === -1 ? "-x^2" : `${A}x^2`;
  const mid = B === 0 ? "" : B === 1 ? "+x" : B === -1 ? "-x" : `${signed(B)}x`;
  return `${lead}${mid}${C === 0 ? "" : signed(C)}`;
}

function setsOf(form: number, p: number, q: number, al: number, be: number) {
  if (form === 0) {
    if (!((p < al && al < q && q < be) || (al < p && p < be && be < q))) return null;
    const right = p < al;
    return {
      U: [Math.min(p, al), Math.max(q, be)] as const,
      I: [Math.max(p, al), Math.min(q, be)] as const,
      outside: right ? [`${q}<x\\le ${be}`] : [`${al}\\le x<${p}`],
      B: `$${al}\\le x\\le ${be}$`,
    };
  }
  if (al < p && p < be && be < q)
    return { U: [al, p] as const, I: [be, q] as const, outside: [`x\\le ${al}`, `x>${q}`], B: rays(al, be) };
  if (p < al && al < q && q < be)
    return { U: [q, be] as const, I: [p, al] as const, outside: [`x<${p}`, `x\\ge ${be}`], B: rays(al, be) };
  return null;
}
const rays = (u: number, v: number) => `$x\\le ${u}$ 또는 $x\\ge ${v}$`;

export function errorsT1(form: number, p: number, q: number, al: number, be: number) {
  const S = setsOf(form, p, q, al, be)!;
  const [u, v] = S.U;
  return {
    // 기준 1: A∪B 를 그대로 B 로 보았다 — B 의 양 끝이 A∪B 의 양 끝이 된다
    union: u * v === 0 ? null : solved(u, v, -1),
    // 기준 2: a 의 부호를 따지지 않고 a>0(아래로 볼록)으로 보았다
    upward: solved(al, be, 1),
    // 기준 3: a(x−α)(x−β) 를 전개할 때 부호를 틀려 b=(α+β)a — 근이 −1/α, −1/β
    sign: solved(-al, -be, -1),
    // 기준 4: cx²+bx+a=0 의 두 근을 ax²+bx+c=0 의 두 근 α, β 와 같다고 보았다
    same: region(`${Math.min(al, be)}`, `${Math.max(al, be)}`, -al * be > 0),
  };
}

/** 실수 r 을 분모 200 이하의 분수로 */
function toFrac(r: number): [number, number] {
  for (let d = 1; d <= 200; d++) {
    const m = Math.round(r * d);
    if (Math.abs(m / d - r) < 1e-9) return [m, d];
  }
  throw Error("근이 분수가 아닙니다.");
}

function check(slots: readonly string[], form: number) {
  const [s1, s2, u, v, lo, hi] = slots.map(int) as [number, number, number, number, number, number];
  const D = s1 * s1 - 4 * s2;
  need(D > 0, "A 가 두 수 사이가 아닙니다.");
  const p = (-s1 - Math.sqrt(D)) / 2;
  const q = (-s1 + Math.sqrt(D)) / 2;
  const inA = (x: number) => p - 1e-9 <= x && x <= q + 1e-9;
  const inU = form === 0 ? (x: number) => u <= x && x <= v : (x: number) => x <= u || x >= v;
  const inI = (x: number) => lo <= x && x <= hi;
  // 다른 길: −40 ~ 40 의 반 눈금마다 B 에 드는지를 합집합 · 교집합의 뜻으로만 정한다.
  const grid = span(-80, 80).map((k) => k / 2);
  const inB = grid.map((x) => {
    need(!inI(x) || inA(x), "A∩B 가 A 에 들지 않습니다.");
    need(!inA(x) || inU(x), "A∪B 가 A 를 품지 않습니다.");
    return inI(x) || (!inA(x) && inU(x));
  });
  need(inB.slice(1).filter((b, i) => b !== inB[i]).length === 2, "B 가 이차부등식의 해의 꼴이 아닙니다.");
  const bounded = !inB[0];
  const al = bounded ? grid[inB.indexOf(true)]! : grid[inB.indexOf(false)]! - 0.5;
  const be = bounded ? grid[inB.lastIndexOf(true)]! : grid[inB.lastIndexOf(false)]! + 0.5;
  // ≥0 의 해가 두 수 사이이거나 ≤0 의 해가 두 범위이면 a<0. 크기는 상관없어 a=±1 로 둔다.
  const a = (form === 0) === bounded ? -1 : 1;
  const b = -a * (al + be);
  const c = a * al * be;
  need(c !== 0, "cx²+bx+a 가 이차식이 아닙니다.");
  // cx²+bx+a=0 의 근을 근의 공식으로
  const D2 = b * b - 4 * c * a;
  need(D2 > 0);
  const xs = [(-b - Math.sqrt(D2)) / (2 * c), (-b + Math.sqrt(D2)) / (2 * c)].sort((m, k) => m - k);
  const [r1, r2] = xs.map(toFrac) as [[number, number], [number, number]];
  const answer = region(fr(...r1), fr(...r2), c > 0);
  return res(
    answer,
    [al, be],
    [product(E("a"), poly([1, -(al + be), al * be]))],
    [eq("b", poly([b / a, 0], "a")), eq("c", poly([c / a, 0], "a"))],
    [poly([c / a, b / a, 1]), eq("x", n(...r1)), eq("x", n(...r2))],
  );
}

export const recoverOpsCases = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화상",
  title: "합집합과 교집합으로 이차부등식 정하기",
  ability: "reasoning",
  plan: "A∪B, A∩B 로 B 를 되찾고, B 의 모양으로 a 의 부호를 정해 b, c 를 a 로 나타낸 뒤 cx²+bx+a≤0 을 a 로 나누어 푼다.",
  why: "B 를 되찾은 뒤 그 모양에서 a<0 을 읽어야 하고, 음수 a 로 나눌 때 부등호의 방향과 새 이차식의 이차항의 계수의 부호가 함께 해의 모양을 정한다.",
  concepts: [1, 2, 6, 7],
  pre: ["h1-02-26-c1"],
  bundle: "R",
  signed: true,
  prompt: [
    "두 집합 $A=\\{x\\mid x^2+@x+@\\le 0\\}$, $B=\\{x\\mid ax^2+bx+c\\ge 0\\}$에 대하여 $A\\cup B=\\{x\\mid @\\le x\\le @\\}$, $A\\cap B=\\{x\\mid @\\le x\\le @\\}$일 때, 이차부등식 $cx^2+bx+a\\le 0$의 해를 구하는 과정을 서술하시오. (단, $a$, $b$, $c$는 상수이다.)",
    "두 집합 $A=\\{x\\mid x^2+@x+@\\le 0\\}$, $B=\\{x\\mid ax^2+bx+c\\le 0\\}$에 대하여 $A\\cup B$가 $x\\le @$ 또는 $x\\ge @$인 실수 전체의 집합이고 $A\\cap B=\\{x\\mid @\\le x\\le @\\}$일 때, 이차부등식 $cx^2+bx+a\\le 0$의 해를 구하는 과정을 서술하시오. (단, $a$, $b$, $c$는 상수이다.)",
  ],
  args: [],
  more: {
    domain: "p<q 는 −6 ~ 8, α<β 는 0 이 아닌 −6 ~ 9 의 정수. A 와 B 는 한쪽 끝만 겹친다(어느 한쪽이 다른 쪽을 품지 않는다). |p+q|≥2, pq≠0, α≠−β",
    when: "오류 넷(A∪B 를 B 로 · a>0 으로 · b 의 부호 · 근을 그대로)을 끝까지 이어 간 답이 모두 정답과 다르다.",
    branch: "αβ>0 — 해가 두 범위 / αβ<0 — 해가 두 근 사이",
    load: "경우 둘(a 의 부호 · αβ 의 부호), 분수 근 둘",
    each: () => {
      const out: Args[] = [];
      for (const form of [0, 1])
        for (const p of span(-6, 8))
          for (const q of span(p + 1, 8))
            for (const al of span(-6, 9).filter((y) => y !== 0))
              for (const be of span(al + 1, 9).filter((y) => y !== 0)) out.push([form, p, q, al, be]);
      return spread(
        out.filter((x) => setsOf(...x)),
        KEY,
      // 서른째 통과가 170 번째 안쪽이다 — 차시 시험의 시간(«범위» 20초)을 줄이려 1000 개로 자른다.
      ).slice(0, 1000);
    },
    test: (form, p, q, al, be) => {
      if (Math.abs(p + q) < 2 || p * q === 0) return "A 의 계수가 0 이거나 ±1 이다";
      if (al === -be) return "α=−β 라 b 의 부호를 틀려도 답이 같다";
      const right = solved(al, be, -1);
      for (const [name, wrong] of Object.entries(errorsT1(form, p, q, al, be))) {
        if (wrong === null) return `오류 «${name}»를 이어 풀 수 없다`;
        if (wrong === right) return `오류 «${name}»의 답이 정답과 같다`;
      }
      return loose(build(form, p, q, al, be), (s, f) => check(s, f));
    },
    count: 10,
    // B 가 같으면 A 가 달라도 뒤의 풀이와 답이 같다 — B 의 양 끝으로 견준다.
    twin: (...x) => canon(x[3], x[4]),
    same: (...x) => [`Rquad:${canon(x[3], x[4])}`],
    // 묶음 R 의 바탕 판단 «B 되찾기» 위에 더하는 «B 의 모양으로 a 의 부호 정하기» — 빼면 a>0 으로 푼 답
    drop: (...x) => errorsT1(...x).upward!,
    audit: (...x) => {
      const c = build(...x);
      if (check(c.slots!.map(String), c.form!).answer !== solved(x[3], x[4], -1))
        return "눈금마다 B 를 정해 푼 답이 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

/** B 의 양 끝 열쇠 — x 를 −x 로 바꾼 문항(양 끝이 −β, −α)도 같게 본다 */
function canon(al: number, be: number): string {
  const a = `${al}|${be}`;
  const b = `${-be}|${-al}`;
  return a < b ? a : b;
}

function build(form: number, p: number, q: number, al: number, be: number): HighCase {
  const S = setsOf(form, p, q, al, be)!;
  const e = errorsT1(form, p, q, al, be);
  const [ab, sum] = [al * be, al + be];
  const rs = ([[1, al], [1, be]] as const).slice().sort((u, v) => u[0] / u[1] - v[0] / v[1]);
  const [r1, r2] = [fr(...rs[0]!), fr(...rs[1]!)];
  const between = ab < 0;
  const Q = quad(ab, -sum, 1);
  const ge = form === 0 ? "\\ge" : "\\le";
  const outside = S.outside.map((t) => `$${t}$`).join(", ");
  const answer = solved(al, be, -1);
  return {
    branch: between ? "αβ<0 — 해가 두 근 사이" : "αβ>0 — 해가 두 범위",
    form,
    slots: [-(p + q), p * q, S.U[0], S.U[1], S.I[0], S.I[1]],
    answer,
    steps: [
      `$${quad(1, -(p + q), p * q)}\\le 0$에서 $${factor(p)}${factor(q)}\\le 0$이므로 $A=\\{x\\mid ${p}\\le x\\le ${q}\\}$이다. $A\\cup B$의 원소 가운데 $A$에 속하지 않는 수는 모두 $B$에 속하고, $A$의 원소 가운데 $B$에 속하는 수는 $A\\cap B$의 원소뿐이다.`,
      [
        `$A$에 속하지 않는 ${outside}와 $A\\cap B$의 $${S.I[0]}\\le x\\le ${S.I[1]}$를 합하면 $B$는 ${S.B}인 실수 전체의 집합이다.`,
        "$A\\cap B$의 수와 $A$에 속하지 않는 $A\\cup B$의 수 가운데 한쪽만 $B$에 넣었다.",
        "수직선에 $A$, $A\\cup B$, $A\\cap B$를 나타내어 $B$를 읽어도 된다.",
        `$A\\cup B$를 그대로 $B$로 보았다(이어 풀면 ${e.union}).`,
        undefined,
        { evidence: `$B$: ${S.B}` },
      ],
      [
        `$ax^2+bx+c${ge} 0$의 해가 ${S.B}이므로 $a<0$이고 $ax^2+bx+c=a${factor(al)}${factor(be)}$이다.`,
        `$ax^2+bx+c$의 두 근이 $${al}$, $${be}$임을 썼으나 $a$의 부호를 밝히지 않았다.`,
        "이차함수 $y=ax^2+bx+c$의 그래프가 위로 볼록해야 함을 그림으로 보여도 된다.",
        `$a$의 부호를 따지지 않고 $a>0$으로 보았다(이어 풀면 ${e.upward}).`,
        undefined,
        { evidence: `$a<0$과 $a${factor(al)}${factor(be)}$` },
      ],
      [
        `전개하면 $b=${ka(-sum)}$, $c=${ka(ab)}$이다.`,
        "$b$, $c$ 가운데 하나만 $a$로 나타냈다.",
        "근과 계수의 관계로 $b$, $c$를 $a$로 나타내어도 된다.",
        `전개할 때 부호를 틀려 $b=${ka(sum)}$로 구했다(이어 풀면 ${e.sign}).`,
        undefined,
        { points: 1, evidence: `$b=${ka(-sum)}$, $c=${ka(ab)}$` },
      ],
      [
        `$cx^2+bx+a\\le 0$에 넣고 양변을 음수 $a$로 나누면 $${Q}\\ge 0$이다. $${Q}=0$의 두 근은 $x=${r1}$, $x=${r2}$이다.`,
        "부등식을 바르게 바꾸었으나 두 근을 구하지 않았다.",
        "$cx^2+bx+a=0$의 두 근이 $ax^2+bx+c=0$의 두 근의 역수임을 보여도 된다.",
        `$cx^2+bx+a=0$의 두 근을 $ax^2+bx+c=0$의 두 근 $${al}$, $${be}$와 같다고 보았다(이어 풀면 ${e.same}).`,
        undefined,
        { evidence: `$${Q}\\ge 0$과 두 근` },
      ],
      between
        ? `이차항의 계수 $${ab}$가 음수이므로 양변에 $-1$을 곱하면 $${quad(-ab, sum, -1)}\\le 0$이고, 구하는 해는 ${answer}이다.`
        : `이차항의 계수 $${ab}$가 양수이므로 구하는 해는 ${answer}이다.`,
    ],
    answerError: "해를 두 근 사이와 바깥 가운데 반대로 적었다.",
  };
}
