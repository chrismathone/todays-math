/**
 * HC20202 A7 — 세 이차방정식의 실근의 집합 A, B, C 에 대하여 n(A)+n(B)+n(C) 를 판별식으로 구한다(응용 서술형 · 묶음 Q).
 *
 * 방정식은 셋 가운데 하나 이상이 허근을 가진다(«x 는 실수»를 빼면 답이 달라진다 — `drop`). 방정식마다의 꼴과 흔한 오류:
 * - 두 실근(상수항이 음수): 상수항의 부호를 놓쳐 D 를 p² + 4|q| 가 아닌 p² − 4|q| 로 보면 음수가 되어 0개로 센다.
 * - 중근: 중근을 두 개로 센다.
 * - 허근: 허근도 원소로 세어 두 개로 센다.
 * 어느 줄의 오류를 끝까지 이어도 답이 정답과 다르다(`audit`). 이항해 둔 꼴(x² + q = −px)은 정리하는 판단이 하나 더 든다.
 *
 * 재검토 HC20202a(겹침 8 · 결정 10 · 붙임 1 118 …): C 의 방정식(옛 아홉 가운데 일곱이 x² + 15x + 57 = 0)을 문항마다
 * 바꾸어 한 방정식은 두 문항까지만 쓴다 — 다섯째 인자로 C 의 방정식을 고른다. 허용 풀이의 근은 근호를 정리해 쓴다
 * (6 ± √116 을 2 로 나눈 것은 3 ± √29).
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { DISCRIMINANT } from "./pre";

/** 0 두 실근 · 1 중근 · 2 허근 */
type Kind = 0 | 1 | 2;
const POOL: Record<Kind, readonly (readonly [number, number])[]> = {
  // q<0 이고 p²+4q<0 — 부호를 놓치면 D 가 음수로 보인다
  // 계수는 5 이상 — 답(1 ~ 4)이 발문의 수로 보이지 않게. x 의 계수는 꼴을 가로질러 부호가 한 가지뿐이고, 그 부호를
  // 바꾼 수는 어느 풀이에도 나오지 않는다(변조: x 의 계수의 부호만 바꾸면 D 가 같다 — 계수를 풀이에서 찾아 가른다).
  0: [
    [5, -24],
    [5, -13],
    [-6, -20],
    [-6, -11],
    [-7, -13],
  ],
  1: [
    [-10, 25],
    [12, 36],
    [14, 49],
    [-8, 16],
    [18, 81],
  ],
  2: [
    [-9, 21],
    [-8, 17],
    [5, 9],
    [-10, 26],
    [15, 57],
    // 5 ~ 8: C 를 문항마다 바꾸려고 더한 것(x 의 계수의 부호는 위의 규칙을 따른다)
    [-7, 13],
    [-11, 31],
    [-6, 11],
    [12, 37],
  ],
};
const REAL = [2, 1, 0] as const;
const NAMES = ["A", "B", "C"] as const;
/** [A 의 꼴, B 의 꼴, C 의 꼴, 씨앗, C 의 방정식(그 꼴의 목록에서의 차례 · 음수면 씨앗대로)] */
type Args = [Kind, Kind, Kind, number, number];
type Eq = { kind: Kind; p: number; q: number; moved: boolean };
function eqs(kinds: readonly Kind[], s: number, ci = -1): Eq[] {
  return kinds.map((kind, j) => {
    const [p, q] = POOL[kind][j === 2 && ci >= 0 ? ci : (s + 2 * j) % 5]!;
    return { kind, p, q, moved: (s + j) % 3 === 0 };
  });
}
const lin = (c: number) => (c === 1 ? "x" : c === -1 ? "-x" : `${c}x`);
const signed = (c: number, t: string) =>
  c === 0
    ? ""
    : c > 0
      ? `+${c === 1 && t ? "" : c}${t}`
      : `-${c === -1 && t ? "" : -c}${t}`;
const poly = (p: number, q: number) => `x^2${signed(p, "x")}${signed(q, "")}`;
const show = (e: Eq) =>
  e.moved ? `x^2${signed(e.q, "")}=${lin(-e.p)}` : `${poly(e.p, e.q)}=0`;
const paren = (n: number) => (n < 0 ? `(${n})` : `${n}`);
const disc = (e: Eq) => e.p * e.p - 4 * e.q;
/** 그 줄의 흔한 오류로 센 실근의 개수 */
const errCount = (k: Kind) => (k === 0 ? 0 : 2);
export function totalsA7(kinds: readonly Kind[]) {
  const right = kinds.reduce<number>((n, k) => n + REAL[k], 0);
  return {
    right,
    errors: kinds.map((k) => right - REAL[k] + errCount(k)),
    // «실수» 조건을 빼면 허근도 원소 — 중근만 한 개
    complex: kinds.reduce<number>((n, k) => n + (k === 1 ? 1 : 2), 0),
  };
}

function rowText(e: Eq, j: number) {
  const N = NAMES[j]!;
  const D = disc(e);
  const head = e.moved
    ? `$${show(e)}$을 정리하면 $${poly(e.p, e.q)}=0$이고, `
    : `$${show(e)}$에서 `;
  const dLine = `$x$의 계수가 $${e.p}$, 상수항이 $${e.q}$이고 $D=${paren(e.p)}^2-4\\times ${paren(e.q)}=${D}${D > 0 ? ">0" : D < 0 ? "<0" : ""}$`;
  const tail =
    e.kind === 0
      ? "이므로 서로 다른 두 실근을 가진다"
      : e.kind === 1
        ? "이므로 중근 하나를 가진다"
        : "이므로 실근이 없다";
  return `${head}${dLine}${tail}. 따라서 $n(${N})=${REAL[e.kind]}$이다.`;
}
function altText(e: Eq) {
  const P = e.p;
  if (e.kind === 1)
    return `$${poly(e.p, e.q)}=\\left(x${signed(P / 2, "")}\\right)^2$으로 고쳐 근이 $x=${-P / 2}$ 하나뿐임을 보여도 된다.`;
  if (e.kind === 2)
    return `$4(${poly(e.p, e.q)})=(2x${signed(P, "")})^2+${4 * e.q - P * P}$이 늘 양수이므로 실근이 없다고 보여도 된다.`;
  const D = disc(e);
  const r = Math.sqrt(D);
  if (Number.isInteger(r))
    return `인수분해하여 두 근 $x=${(-P + r) / 2}$, $x=${(-P - r) / 2}$를 구해도 된다.`;
  // 근호 안의 제곱인 인수를 밖으로 내고, 2 로 나누어지면 나눈다(6 ± √116 을 2 로 나눈 것은 3 ± √29)
  let f = 1;
  for (let k = 2; k * k <= D; k += 1) if (D % (k * k) === 0) f = k;
  const rad = D / (f * f);
  const root = (c: number) => `${c === 1 ? "" : c}\\sqrt{${rad}}`;
  const both =
    P % 2 === 0 && f % 2 === 0
      ? `${-P / 2}\\pm ${root(f / 2)}`
      : `\\dfrac{${-P}\\pm ${root(f)}}{2}`;
  return `근의 공식으로 두 실근 $x=${both}$를 구해도 된다.`;
}
function errText(e: Eq, j: number, answer: number) {
  const N = NAMES[j]!;
  if (e.kind === 0)
    return `상수항의 부호를 놓쳐 $D=${paren(e.p)}^2-4\\times ${-e.q}=${e.p * e.p + 4 * e.q}<0$으로 계산하고 $n(${N})=0$으로 보았다(답 $${answer}$).`;
  if (e.kind === 1)
    return `중근을 두 개로 세어 $n(${N})=2$로 보았다(답 $${answer}$).`;
  return `«실수» 조건을 보지 않고 허근도 원소로 세어 $n(${N})=2$로 보았다(답 $${answer}$).`;
}

export const sumOfCountsByDiscriminant = spec<Args>({
  key: "sum-of-counts-by-discriminant",
  format: "서술형",
  difficulty: "응용",
  title: "이차방정식의 실근의 집합의 원소의 개수의 합",
  ability: "reasoning",
  plan: "방정식마다 판별식의 부호로 실근의 개수(2 · 1 · 0)를 정하고 더한다.",
  why: "세 방정식마다 판별식을 계산하고, 중근은 원소 하나 · 허근은 «x 는 실수»라 원소가 아님을 판단해야 한다.",
  concepts: [3],
  pre: [DISCRIMINANT],
  bundle: "Q",
  prompt:
    "세 집합 $A=\\{x\\mid @,\\ x\\text{는 실수}\\}$, $B=\\{x\\mid @,\\ x\\text{는 실수}\\}$, $C=\\{x\\mid @,\\ x\\text{는 실수}\\}$에 대하여 $n(A)+n(B)+n(C)$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "두 실근(상수항이 음수) · 중근 · 허근 꼴 셋 × 계수 다섯 · 이항해 둔 꼴",
    when: "허근을 가지는 방정식이 하나 이상이고, 셋이 모두 허근을 가지지는 않는다.",
    branch: "중근이 있다 / 중근이 없다",
    load: "판별식 셋",
    // 옛 116 ~ 124 의 꼴(씨앗 0) — C 의 방정식만 문항마다 바꾸었다(116 · 117 은 x² + 15x + 57 = 0 그대로)
    each: (): Args[] => [
      [0, 2, 2, 0, 4],
      [0, 1, 2, 0, 4],
      [2, 0, 2, 0, 1],
      [1, 2, 2, 0, 7],
      [2, 0, 1, 0, -1],
      [0, 0, 2, 0, 5],
      [1, 1, 2, 0, 6],
      [2, 0, 0, 0, -1],
      [1, 0, 2, 0, 8],
    ],
    test: (a, b, c) => {
      const ks = [a, b, c];
      return (
        (!ks.includes(2) && "허근이 없음") ||
        (ks.every((k) => k === 2) && "모두 허근")
      );
    },
    count: 10,
    // 방정식의 차례를 바꾼 것은 같은 문항 — 꼴과 «이항해 둔 꼴인가»의 묶음이 열쇠
    twin: (a, b, c, s, ci) =>
      eqs([a, b, c], s, ci)
        .map((e) => `${e.kind}${e.moved ? "m" : ""}`)
        .sort()
        .join(","),
    drop: (a, b, c) => `$${totalsA7([a, b, c]).complex}$`,
    audit: (a, b, c, s, ci) => {
      const es = eqs([a, b, c], s, ci);
      const t = totalsA7([a, b, c]);
      for (const e of es) {
        const D = disc(e);
        const want =
          e.kind === 0
            ? D > 0 && e.q < 0 && e.p * e.p + 4 * e.q < 0
            : e.kind === 1
              ? D === 0
              : D < 0;
        if (!want) return `계수 ${e.p}, ${e.q} 가 꼴과 맞지 않다`;
      }
      if (t.errors.includes(t.right)) return "오류의 답이 정답과 같다";
      return t.complex === t.right && "«실수» 조건을 빼도 답이 같다";
    },
  },
  make(a, b, c, s, ci) {
    const kinds = [a, b, c];
    const es = eqs(kinds, s, ci);
    const t = totalsA7(kinds);
    return {
      branch: kinds.includes(1) ? "중근이 있다" : "중근이 없다",
      slots: es.map(show),
      answer: `$${t.right}$`,
      steps: [
        "각 방정식의 판별식 $D$의 부호로 실근의 개수를 정한다. $x$는 실수이므로 허근은 원소가 아니고, 중근은 원소 하나이다.",
        ...es.map((e, j): [string, string, string, string] => [
          rowText(e, j),
          "판별식을 계산했으나 부호의 판단 또는 실근의 개수가 틀렸다.",
          altText(e),
          errText(e, j, t.errors[j]!),
        ]),
        `세 개수를 더하면 $n(A)+n(B)+n(C)=${t.right}$이다.`,
      ],
    };
  },
  check(slots) {
    need(slots.length === 3);
    // 방정식을 이 검사가 따로 읽어 x² · x · 상수의 계수를 모은다
    const side = (t: string) => {
      const co = [0, 0, 0];
      for (const m of t.replace(/\s/g, "").matchAll(/([+-]?)(\d*)(x\^2|x)?/g)) {
        if (!m[0]) continue;
        const sg = m[1] === "-" ? -1 : 1;
        const deg = m[3] === "x^2" ? 2 : m[3] === "x" ? 1 : 0;
        need(deg > 0 || m[2] !== "");
        co[deg]! += sg * (m[2] ? Number(m[2]) : 1);
      }
      return co;
    };
    const facts = slots.map((s) => {
      const [l, r] = String(s).split("=");
      need(l !== undefined && r !== undefined);
      const L = side(l!);
      const R = side(r!);
      const [c2, c1, c0] = [L[2]! - R[2]!, L[1]! - R[1]!, L[0]! - R[0]!];
      need(c2 === 1);
      const D = c1 * c1 - 4 * c0;
      // x 의 계수 · 상수항까지 — 부호만 바뀐 방정식은 D 가 같아도 다른 방정식이다
      return [c1, c0, D, D > 0 ? 2 : D === 0 ? 1 : 0] as [
        number,
        number,
        number,
        number,
      ];
    });
    need(facts.some(([, , D]) => D < 0) && !facts.every(([, , D]) => D < 0));
    return res(
      facts.reduce((n, [, , , k]) => n + k, 0),
      ...facts.map((f) => [...f]),
    );
  },
});
