/**
 * HC20203 T6 — A={x ∣ x²−2ax+ua+w=0}, B={x ∣ p≤x≤q} 일 때 A⊂B 인 정수 a 의 개수를 서술한다(심화상 서술형 · 묶음 Q).
 * A 가 공집합이면(판별식 < 0) 늘 A⊂B 이고, 공집합이 아니면 두 근(중근 포함)이 [p, q] 안에 있어야 한다 — 판별식 ·
 * 축 · 두 끝의 함숫값 네 조건을 함께 세운다. 두 경우를 합쳐야 범위가 이어진다.
 *
 * H5 와 가른다: H5 는 A 의 원소가 정해진 수들의 집합 안에 드는가를 원소 하나하나로 본다. 여기서는 근의 위치(HC10232)가
 * 결정적이다.
 * 같은 문항: u · w · p · q 가 같은 것.
 * 기준마다의 흔한 오류는 끝까지 이어 정답과 다른 수가 된다(`audit`).
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { DISCRIMINANT, ROOTS_IN_RANGE } from "./pre";
import { signed, span } from "./sets";

/** [α, β, p, q] — a²−ua−w=(a−α)(a−β), u=α+β, w=−αβ */
type A = [number, number, number, number];
type Bound = { n: number; d: number };
const val = (b: Bound) => b.n / b.d;
function frac(b: Bound): string {
  const g = gcd(Math.abs(b.n), b.d);
  const n = b.n / g;
  const d = b.d / g;
  if (d === 1) return `${n}`;
  return n < 0 ? `-\\frac{${-n}}{${d}}` : `\\frac{${n}}{${d}}`;
}
const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));

/** c0 + c1·a ≥ 0 → a 의 아래 끝 또는 위 끝 */
function linear(c0: number, c1: number) {
  return c1 > 0
    ? { side: "lo" as const, at: { n: -c0, d: c1 } }
    : { side: "hi" as const, at: { n: c0, d: -c1 } };
}
/** 정수 a 마다 A⊂B 를 직접 본다(판별식 · 근을 정수로만 다룬다) */
function fits(
  u: number,
  w: number,
  p: number,
  q: number,
  a: number,
  drop: Set<string> = new Set(),
) {
  const d = a * a - u * a - w;
  if (d < 0) return !drop.has("empty");
  const axis = drop.has("axis") || (a >= p && a <= q);
  const vp = p * p - 2 * a * p + u * a + w;
  const vq = q * q - 2 * a * q + u * a + w;
  // «strict» 는 끝의 등호를 뺀 풀이(근이 구간의 끝에 놓이는 a 를 버린다)
  const fp = drop.has("fp") || (drop.has("strict") ? vp > 0 : vp >= 0);
  const fq = drop.has("fq") || (drop.has("strict") ? vq > 0 : vq >= 0);
  return axis && fp && fq;
}
/** 세는 범위 ±R. 오류의 답은 R 을 두 배로 넓혀도 같아야 쓴다(끝없이 많은 것을 끊어 센 수가 아니다) */
function countFits(
  u: number,
  w: number,
  p: number,
  q: number,
  drop: Set<string> = new Set(),
  R = 60,
) {
  return span(-R, R).filter((a) => fits(u, w, p, q, a, drop));
}
const finite = (f: (R: number) => number) =>
  f(60) === f(120) ? f(60) : undefined;
/**
 * 판별식 ≥ 0 을 빼고 셈: 축 · 두 끝만 맞으면 넣는다. 판별식이 음수인 a 가 앞의 경우에 이미 들어 있으므로
 * 공집합이 아닌 쪽의 범위가 (α, β) 쪽으로 넓어진다.
 */
function countNoDisc(u: number, w: number, p: number, q: number, R = 60) {
  return span(-R, R).filter((a) => {
    const d = a * a - u * a - w;
    const rest =
      a >= p &&
      a <= q &&
      p * p - 2 * a * p + u * a + w >= 0 &&
      q * q - 2 * a * q + u * a + w >= 0;
    return d < 0 || rest;
  }).length;
}
export function partsT6(al: number, be: number, p: number, q: number) {
  const u = al + be;
  const w = -al * be;
  const fp = linear(p * p + w, u - 2 * p);
  const fq = linear(q * q + w, u - 2 * q);
  const los = [
    { n: p, d: 1 },
    ...[fp, fq].filter((x) => x.side === "lo").map((x) => x.at),
  ];
  const his = [
    { n: q, d: 1 },
    ...[fp, fq].filter((x) => x.side === "hi").map((x) => x.at),
  ];
  const L = los.reduce((m, b) => (val(b) > val(m) ? b : m));
  const U = his.reduce((m, b) => (val(b) < val(m) ? b : m));
  const ok = countFits(u, w, p, q);
  return { u, w, fp, fq, L, U, ok };
}
export function errorsT6(al: number, be: number, p: number, q: number) {
  const { u, w } = partsT6(al, be, p, q);
  const by = (k: string) =>
    finite((R) => countFits(u, w, p, q, new Set([k]), R).length);
  // 끝없이 많아지는 오류는 undefined — 흔한 오류로 쓰지 않는다
  return {
    // 기준 1: 공집합인 경우를 빠뜨림
    empty: by("empty"),
    // 기준 2: 판별식 ≥ 0 을 보지 않음 · 축의 조건을 보지 않음
    disc: finite((R) => countNoDisc(u, w, p, q, R)),
    axis: by("axis"),
    // 기준 3: 끝 x=p · x=q 에서의 함숫값을 보지 않음 · 끝의 등호를 뺌
    fp: by("fp"),
    fq: by("fq"),
    strict: by("strict"),
  };
}
/**
 * 기준 2 · 3 의 흔한 오류는 그 기준의 조건 둘 가운데 «빼면 개수가 달라지는» 쪽으로 쓴다 — 범위를 정하지 않는 조건을
 * 빼는 잘못은 답이 그대로라 흔한 오류로 적지 않는다. 고를 쪽이 없으면 null.
 */
function pickSlips(al: number, be: number, p: number, q: number) {
  const n = partsT6(al, be, p, q).ok.length;
  const e = errorsT6(al, be, p, q);
  const two: [number | undefined, string][] = [
    [e.disc, `판별식의 조건을 보지 않았다(답 $${e.disc}$).`],
    [e.axis, `축의 조건을 보지 않았다(답 $${e.axis}$).`],
  ];
  const three: [number | undefined, string][] = [
    [
      e.strict,
      `끝의 함숫값이 $0$인 경우를 빼고 $f(${p})>0$, $f(${q})>0$으로 세웠다(답 $${e.strict}$).`,
    ],
    [e.fp, `$x=${p}$에서의 함숫값을 보지 않았다(답 $${e.fp}$).`],
    [e.fq, `$x=${q}$에서의 함숫값을 보지 않았다(답 $${e.fq}$).`],
  ];
  const t2 = two.find(([v]) => v !== undefined && v !== n) as
    [number, string] | undefined;
  const t3 = three.find(([v]) => v !== undefined && v !== n) as
    [number, string] | undefined;
  const none: [number, string] = [n, ""];
  return { two: t2 ?? none, three: t3 ?? none, ok: Boolean(t2 && t3) };
}
/** 흔한 오류로 적는 것 셋(기준 1 · 2 · 3) */
const slipsT6 = (
  al: number,
  be: number,
  p: number,
  q: number,
): [string, number][] => {
  const s = pickSlips(al, be, p, q);
  const n = partsT6(al, be, p, q).ok.length;
  return [
    ["empty", errorsT6(al, be, p, q).empty ?? n],
    ["two", s.two[0]],
    ["three", s.three[0]],
  ];
};
/**
 * 겹침 열쇠: x=y+t, a=c+t 로 옮기면 α, β, p, q 가 함께 t 만큼 옮겨지고, x 와 a 의 부호를 함께 바꾸면 좌우가 뒤집힌다.
 * 범위가 α 쪽으로 붙는 것은 뒤집어 β 쪽으로 맞춘 뒤, β−α 와 «범위의 끝을 정한 B 의 끝»이 β 에서 얼마나 떨어졌는지만 본다 —
 * 답에 쓰이지 않는 다른 끝은 열쇠에 넣지 않는다.
 */
export function shapeT6(
  al: number,
  be: number,
  p: number,
  q: number,
  flipped = false,
): string {
  const t = partsT6(al, be, p, q);
  const right = val(t.L) <= be && be < val(t.U);
  if (!right)
    return flipped
      ? `raw:${al}:${be}:${p}:${q}`
      : shapeT6(-be, -al, -q, -p, true);
  const fromP = t.fp.side === "hi" && val(t.fp.at) === val(t.U);
  return `${be - al}:${fromP ? "p" : "q"}${(fromP ? p : q) - be}`;
}
const linText = (c0: number, c1: number) =>
  `${c1 === 1 ? "" : c1 === -1 ? "-" : c1}a${c0 === 0 ? "" : signed(c0)}`;

export const rootsInIntervalSubset = spec<A>({
  key: "roots-in-interval-subset",
  format: "서술형",
  keepSolutionFractions: true,
  difficulty: "심화상",
  title: "이차방정식의 해집합이 구간에 포함될 조건",
  ability: "reasoning",
  plan: "A 가 공집합인 경우와 공집합이 아닌 경우로 나누고, 뒤의 경우는 판별식 · 축 · 두 끝의 함숫값으로 두 근이 구간 안에 있을 조건을 세워 합친다.",
  why: "공집합도 부분집합이라는 판단과 근의 위치 조건 넷을 함께 세우는 판단이 얽혀야 범위가 이어진다.",
  concepts: [1, 5, 8],
  pre: [DISCRIMINANT, ROOTS_IN_RANGE],
  bundle: "Q",
  signed: true,
  prompt:
    "두 집합 $A=\\{x\\mid x^2-2ax+@a+@=0\\}$, $B=\\{x\\mid @\\le x\\le @\\}$에 대하여 $A\\subset B$가 되도록 하는 정수 $a$의 개수를 구하는 과정을 서술하시오. (단, $x$는 실수이다.)",
  args: [],
  more: {
    domain: "α<β 는 −6 ~ 8, p<q 는 −5 ~ 10",
    when: "공집합이 아닌 쪽의 범위가 β 또는 α 한쪽에만 붙고, 끝의 함숫값 조건이 범위를 정한다. 흔한 오류마다 개수가 정답과 다르다.",
    branch: "범위가 β 쪽으로 이어짐 / α 쪽으로 이어짐",
    load: "정수 a 120 개를 넣어 봄",
    each: () => {
      const out: A[] = [];
      for (let al = -6; al <= 7; al += 1)
        for (let be = al + 2; be <= 8; be += 1)
          for (let p = -5; p <= 9; p += 1)
            for (let q = p + 2; q <= 10; q += 1) out.push([al, be, p, q]);
      return out;
    },
    test: (al, be, p, q) => {
      const t = partsT6(al, be, p, q);
      if (Math.abs(t.u) < 2 || t.w === 0) return "계수가 작음";
      if (t.u - 2 * p === 0 || t.u - 2 * q === 0)
        return "끝의 함숫값이 a 에 닿지 않음";
      const L = val(t.L);
      const U = val(t.U);
      const right = L <= be && be < U && L > al;
      const left = L < al && al <= U && U < be;
      if (!right && !left) return "한쪽에 붙지 않음";
      // 범위를 정하는 끝이 끝의 함숫값에서 온다(구간 B 의 끝이 아니다)
      const edge = right ? t.U : t.L;
      if (val(edge) === (right ? q : p)) return "끝이 B 의 끝";
      const n = t.ok.length;
      if (slipsT6(al, be, p, q).some(([, v]) => v === n))
        return "오류가 같은 개수";
      // 근이 구간의 끝에 놓이는 정수 a 가 있어야 끝의 등호가 답에 드러난다
      if (errorsT6(al, be, p, q).strict === n) return "근이 끝에 놓이지 않음";
      if (n < 3 || n > 12) return "개수";
      return false;
    },
    count: 10,
    twin: (al, be, p, q) => shapeT6(al, be, p, q),
    // x 와 a 를 함께 옮긴 것 · 좌우를 뒤집은 것 · 답에 쓰이지 않는 B 의 끝만 바꾼 것은 같은 문항이다(재검토 1)
    same: (al, be, p, q) => [`Q:roots-in:${shapeT6(al, be, p, q)}`],
    drop: (al, be, p, q) => errorsT6(al, be, p, q).empty ?? "끝없음",
    audit: (al, be, p, q) => {
      const n = partsT6(al, be, p, q).ok.length;
      for (const [name, v] of slipsT6(al, be, p, q))
        if (v === n) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(al, be, p, q) {
    const t = partsT6(al, be, p, q);
    const e = errorsT6(al, be, p, q);
    const s = pickSlips(al, be, p, q);
    const right = val(t.L) <= be && be < val(t.U);
    const quad = `x^2-2ax${signed(t.u)}a${signed(t.w)}`;
    const f = (x: number) => `f(${x})=${linText(x * x + t.w, t.u - 2 * x)}`;
    const fpText = `${f(p)}\\ge 0`;
    const fqText = `${f(q)}\\ge 0`;
    const sol = (lin: ReturnType<typeof linear>) =>
      `a${lin.side === "lo" ? "\\ge" : "\\le"} ${frac(lin.at)}`;
    const partText = right
      ? `${be}\\le a\\le ${frac(t.U)}`
      : `${frac(t.L)}\\le a\\le ${al}`;
    const allText = right
      ? `${al}<a\\le ${frac(t.U)}`
      : `${frac(t.L)}\\le a<${be}`;
    const n = t.ok.length;
    return {
      branch: right ? "범위가 β 쪽으로 이어짐" : "범위가 α 쪽으로 이어짐",
      slots: [t.u, t.w, p, q],
      answer: `$${n}$`,
      steps: [
        // 별책 한 쪽(228.6mm)을 넘지 않게 긴 셈은 줄이고, 채점 줄에는 결론과 그 까닭(식)을 함께 둔다
        [
          `$f(x)=${quad}$이라 하고 $f(x)=0$의 판별식을 $D$라 하면 $\\frac{D}{4}=(a${signed(-al)})(a${signed(-be)})$이다. $\\frac{D}{4}<0$, 곧 $${al}<a<${be}$이면 $A=\\varnothing$이고, 공집합은 모든 집합의 부분집합이므로 $A\\subset B$이다.`,
          "판별식의 인수분해가 틀렸다.",
          "그래프가 $x$축과 만나지 않을 조건으로 세워도 된다.",
          `공집합인 경우를 빠뜨렸다(답 $${e.empty}$).`,
          undefined,
          {
            points: 2,
            evidence: `$\\frac{D}{4}=(a${signed(-al)})(a${signed(-be)})$ · $${al}<a<${be}$ · 공집합도 $B$의 부분집합`,
          },
        ],
        [
          `$A\\ne\\varnothing$이면 두 근이 $${p}\\le x\\le ${q}$에 있어야 하므로 판별식, 축, 두 끝의 함숫값을 본다. $\\frac{D}{4}\\ge 0$에서 $a\\le ${al}$ 또는 $a\\ge ${be}$이고, 축에서 $${p}\\le a\\le ${q}$이다.`,
          "판별식과 축의 조건 가운데 하나만 세웠다.",
          "정수 $a$마다 근을 구해 두 근이 $B$에 드는 $a$를 가려내도 된다.",
          s.two[1],
          undefined,
          {
            points: 2,
            evidence: `세 조건을 보는 까닭 · $a\\le ${al}$ 또는 $a\\ge ${be}$ · $${p}\\le a\\le ${q}$`,
          },
        ],
        [
          `$${fpText}$, $${fqText}$에서 $${sol(t.fp)}$, $${sol(t.fq)}$이다.`,
          "부등호 하나의 방향이 틀렸다.",
          "정수 $a$를 하나씩 넣어 두 근이 $B$에 드는지 확인해도 된다.",
          s.three[1],
          undefined,
          {
            points: 2,
            evidence: `$${fpText}$ · $${fqText}$ · $${sol(t.fp)}$ · $${sol(t.fq)}$`,
          },
        ],
        [
          `네 조건을 모두 만족시키는 범위는 $${partText}$이다.`,
          "",
          "정수 $a$마다 근을 구해 맞는 $a$를 가려냈으면 만족한다.",
          `중근인 경우를 빠뜨려 $a=${right ? be : al}$을 넣지 않았다(답 $${n - 1}$).`,
          undefined,
          { points: 1, evidence: `$${partText}$` },
        ],
        [
          `두 경우를 합치면 $${allText}$이고, 이 범위의 정수 $a$는 $${t.ok.join(", ")}$의 $${n}$개이다.`,
          "",
          "정수 $a$를 하나씩 넣어 $A$를 구해 확인해도 된다.",
          `$a=${right ? al : be}$도 넣었다(답 $${n + 1}$).`,
          undefined,
          { points: 1, evidence: `$${allText}$ · $${n}$개` },
        ],
        `구하는 정수 $a$의 개수는 $${n}$이다.`,
      ],
    };
  },
  check(slots) {
    const [u, w, p, q] = slots.map(int);
    need(p < q && Math.abs(u) <= 20 && Math.abs(w) <= 40);
    // 정수 a 마다 A 를 직접 구해 B 에 드는가를 본다
    const ok: number[] = [];
    for (let a = -60; a <= 60; a += 1) {
      const d = a * a - u * a - w;
      if (d < 0) ok.push(a);
      else if (
        a - p >= 0 &&
        q - a >= 0 &&
        (a - p) ** 2 >= d &&
        (q - a) ** 2 >= d
      )
        ok.push(a);
    }
    // 판별식의 두 근(공집합이 되는 범위의 끝)
    const disc = u * u + 4 * w;
    const r = Math.round(Math.sqrt(disc));
    need(r * r === disc);
    const al = (u - r) / 2;
    const be = (u + r) / 2;
    // 끝의 함숫값 ≥ 0 이 주는 a 의 끝: (x²+w) + (u−2x)a ≥ 0 에서 a 와 −(x²+w)/(u−2x) 를 견준다
    const edge = (x: number) => {
      const n = x * x + w;
      const d = -(u - 2 * x);
      need(d !== 0);
      return d > 0 ? E(`\\frac{${n}}{${d}}`) : E(`\\frac{${-n}}{${-d}}`);
    };
    return res(
      ok.length,
      [al, be],
      [p, q],
      [edge(p), edge(q)],
      [ok.includes(be) ? be : al],
      [...ok, ok.length],
    );
  },
});
