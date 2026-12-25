import type { ReasoningFamily } from "../types";
import { carry, fail, m, mark, need, poly, readAll, type Case } from "./shared";

/**
 * 040 — $a-b$ 와 $ab$ 의 부호로 $a$, $b$ 의 부호를 정하고, 근호 안의 식을 완전제곱식 $(pa-qb)^{2}$ 으로 묶어 근호를 벗긴다.
 * 객관식 · 단답(M3-133 `abs`)은 «제곱근의 뜻과 성질» 차시라 근호 안을 제곱 꼴로만 준다(fix-mid3a 2). 완전제곱식으로
 * 묶는 일은 인수분해 차시의 도구라, 서술형은 «인수분해» 소단원에 두고 근호 안을 펼친 식으로 준다.
 * 항은 `[부호, p, q]` — 근호 안이 $(pa-qb)^{2}$ ($p$, $q\ge 0$). $p$, $q$ 가 모두 양수면 근호 안은 세 항이다.
 */
type Term = readonly [1 | -1, number, number];
const SPECS: readonly { diff: 1 | -1; terms: readonly Term[] }[] = [
  {
    diff: -1,
    terms: [
      [1, 1, 1],
      [1, 2, 0],
      [-1, 0, 3],
    ],
  }, // a<0<b → −3a−2b
  {
    diff: 1,
    terms: [
      [1, 2, 1],
      [-1, 1, 3],
      [1, 0, 4],
    ],
  }, // b<0<a → a−2b
  {
    diff: -1,
    terms: [
      [1, 3, 1],
      [-1, 1, 1],
      [-1, 0, 2],
    ],
  }, // a<0<b → −2a−2b
  {
    diff: 1,
    terms: [
      [1, 1, 1],
      [-1, 2, 1],
      [1, 0, 3],
    ],
  }, // b<0<a → −a−3b
];
const BRANCH = [
  "a<0<b · 두 근호가 단항식",
  "b<0<a · 세 항인 근호 둘",
  "a<0<b · 세 항인 근호 둘",
  "b<0<a · 세 항인 근호 둘에서 빼기",
];

const radicand = (p: number, q: number) =>
  poly([
    [p * p, "a^{2}"],
    [-2 * p * q, "ab"],
    [q * q, "b^{2}"],
  ]);
const expr = (terms: readonly Term[]) =>
  terms
    .map(
      ([s, p, q], i) =>
        `${s < 0 ? "-" : i ? "+" : ""}\\sqrt{${radicand(p, q)}}`,
    )
    .join("");
const prompt = (diff: number, terms: readonly Term[]) =>
  m`$a-b${diff < 0 ? "<" : ">"}0$, $ab<0$일 때, $${expr(terms)}$에서 각 근호를 벗겨 식을 간단히 하고, 근호를 벗길 때 부호를 정한 까닭을 설명하시오.`;
const PATTERN =
  /^\$a-b([<>])0\$, \$ab<0\$일 때, \$(.+)\$에서 각 근호를 벗겨 식을 간단히 하고, 근호를 벗길 때 부호를 정한 까닭을 설명하시오\.$/;

/** 근호 안을 거꾸로 읽어 (p, q) — 완전제곱식이 아니면 던진다 */
function readRadicand(text: string): [number, number] {
  let A = 0,
    M = 0,
    C = 0;
  const rest = text.replace(
    /([+-]?)(\d*)(a\^\{2\}|ab|b\^\{2\})/g,
    (_, sg: string, n: string, v: string) => {
      const c = (sg === "-" ? -1 : 1) * (n ? Number(n) : 1);
      if (v === "ab") M += c;
      else if (v === "a^{2}") A += c;
      else C += c;
      return "";
    },
  );
  need(rest === "");
  const p = Math.sqrt(A);
  const q = Math.sqrt(C);
  need(Number.isInteger(p) && Number.isInteger(q) && p + q > 0);
  need(M === -2 * p * q);
  need(radicand(p, q) === text);
  return [p, q];
}

function read(content: string) {
  const [rel, E] = readAll(content, PATTERN);
  const diff: 1 | -1 = rel === "<" ? -1 : 1;
  const terms: Term[] = [];
  const rest = E.replace(
    /([+-]?)\\sqrt\{((?:[^{}]|\{[^{}]*\})*)\}/g,
    (_, sg: string, inner: string) => {
      const [p, q] = readRadicand(inner);
      terms.push([sg === "-" ? -1 : 1, p, q]);
      return "";
    },
  );
  need(rest === "" && terms.length >= 2);
  need(content === prompt(diff, terms));
  return { diff, terms };
}

/** 근호 안의 밑 — 두 항이면 $pa-qb$, 한 항이면 $pa$ · $qb$ */
const base = (p: number, q: number) =>
  poly([
    [p, "a"],
    [q ? (p ? -q : q) : 0, "b"],
  ]);
/** 밑의 부호 — a<0<b(diff<0) 이면 $pa-qb<0$, $pa<0$, $qb>0$ */
function baseSign(diff: number, p: number, q: number): 1 | -1 {
  const aSign = diff < 0 ? -1 : 1;
  if (p && q) return aSign as 1 | -1;
  return (p ? aSign : -aSign) as 1 | -1;
}
/** 근호를 벗긴 식 */
function unwrap(diff: number, p: number, q: number) {
  const b = base(p, q);
  const compound = Boolean(p && q);
  return baseSign(diff, p, q) > 0 ? b : compound ? `-(${b})` : `-${b}`;
}

/** 결과 $Aa+Bb$ */
function total(diff: number, terms: readonly Term[]): [number, number] {
  let A = 0,
    B = 0;
  for (const [s, p, q] of terms) {
    const sg = s * baseSign(diff, p, q);
    // 밑을 (p, ±q) 로 펼친다
    A += sg * p;
    B += sg * (p ? -q : q);
  }
  return [A, B];
}
const linear = ([A, B]: readonly [number, number]) =>
  poly([
    [A, "a"],
    [B, "b"],
  ]);

function make({ diff, terms }: (typeof SPECS)[number], i: number): Case {
  const ans = total(diff, terms);
  if (!ans[0] || !ans[1]) fail();
  const answer = m`$${linear(ans)}$`;
  // 부호를 안 보고 그대로 꺼낸 값 — 핵심 실수
  const naive = linear(
    terms.reduce(
      ([A, B], [s, p, q]) => [A + s * p, B + s * (p ? -q : q)] as const,
      [0, 0] as readonly [number, number],
    ) as [number, number],
  );
  if (naive === linear(ans)) fail();
  const order = diff < 0 ? "a<0<b" : "b<0<a";
  const squares = terms.map(([, p, q]) => {
    const b = base(p, q);
    return `${radicand(p, q)}=${p && q ? `(${b})` : `(${b})`}^{2}`;
  });
  const signs = terms.map(([, p, q]) => {
    const b = base(p, q);
    return `${b}${baseSign(diff, p, q) > 0 ? ">" : "<"}0`;
  });
  const opened = terms.map(
    ([, p, q]) => `\\sqrt{${radicand(p, q)}}=${unwrap(diff, p, q)}`,
  );
  const sum = terms
    .map(([s, p, q], k) => {
      const u = unwrap(diff, p, q);
      const inner = u.startsWith("-") || /[+-]/.test(u.slice(1)) ? `(${u})` : u;
      if (!k) return s > 0 ? u : `-${inner}`;
      return `${s > 0 ? "+" : "-"}${inner}`;
    })
    .join("");
  const list = (xs: readonly string[]) => xs.map((x) => `$${x}$`).join(", ");
  return {
    parameters: { diff, terms: terms.map((t) => t.join(",")).join("|") },
    branch: BRANCH[i]!,
    content: prompt(diff, terms),
    answer,
    steps: [
      m`$ab<0$이므로 $a$와 $b$의 부호가 다르고, $a-b${diff < 0 ? "<" : ">"}0$이므로 $${diff < 0 ? "a<b" : "a>b"}$이다. 따라서 $${order}$이다.`,
      m`근호 안의 식을 완전제곱식으로 나타내면 ${list(squares)}이다.`,
      m`근호 안이 $A^{2}$일 때 $A\ge 0$이면 $\sqrt{A^{2}}=A$, $A<0$이면 $\sqrt{A^{2}}=-A$이다. $${order}$에서 ${list(signs)}이다.`,
      m`따라서 ${list(opened)}이다.`,
      m`그러므로 주어진 식은 $${sum}=${linear(ans)}$이다.`,
    ],
    methods: [
      mark(
        m`각 근호 안의 식을 완전제곱식으로 나타내어 ${list(squares)}임을 보인다.`,
        m`완전제곱식으로 나타낸 식이 일부만 맞다.`,
        m`곱셈 공식 $(x-y)^{2}=x^{2}-2xy+y^{2}$을 거꾸로 써서 근호 안의 식을 읽어도 된다.`,
        m`근호 안의 식을 $(a+b)^{2}$으로 잘못 묶었다.`,
      ),
      mark(
        m`$ab<0$, $a-b${diff < 0 ? "<" : ">"}0$에서 $${order}$임을 밝히고, 각 밑의 부호를 정하여 ${list(opened)}로 근호를 벗기고, 정리하여 $${linear(ans)}$를 얻는다.`,
        carry(
          m`부호를 정한 식은 일부 맞으나 근호를 벗길 때 부호를 잘못 붙였거나, 부호는 맞게 썼으나 그 까닭을 쓰지 않았다.`,
        ),
        m`근호를 벗긴 값을 그 식의 절댓값으로 보고, 부호에 따라 절댓값 기호를 풀어도 된다.`,
        m`부호를 보지 않고 모두 그대로 꺼내 $${naive}$라고 했다.`,
      ),
    ],
  };
}

export const squareAbsReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-perfect-square-radicals",
  grade: "중3",
  section: "인수분해",
  directSelectionOnly: true,
  title: "완전제곱식으로 묶어 부호 조건에 따라 근호 벗기기",
  difficulty: "심화하",
  insight:
    "두 문자의 차와 곱의 부호로 각 문자의 부호를 정하고, 근호 안을 완전제곱식으로 묶은 뒤 밑의 부호에 따라 근호를 벗긴다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const { diff, terms } = read(content);
    // a, b 의 부호만 알 때 — 범위 안의 두 점에서 각 근호의 값을 재어, 근호를 벗긴 일차식을 되찾는다
    const pts =
      diff < 0
        ? [
            [-1.7, 0.6],
            [-0.4, 2.3],
            [-3.1, 1.9],
          ]
        : [
            [0.6, -1.7],
            [2.3, -0.4],
            [1.9, -3.1],
          ];
    const f = (a: number, b: number) =>
      terms.reduce((acc, [s, p, q]) => acc + s * Math.abs(p * a - q * b), 0);
    // 일차식 Aa + Bb 를 첫 두 점으로 풀고 셋째 점으로 확인한다
    const [[a1, b1], [a2, b2], [a3, b3]] = pts as [number, number][];
    const det = a1 * b2 - a2 * b1;
    const A = Math.round(((f(a1, b1) * b2 - f(a2, b2) * b1) / det) * 1e6) / 1e6;
    const B = Math.round(((a1 * f(a2, b2) - a2 * f(a1, b1)) / det) * 1e6) / 1e6;
    need(Number.isInteger(A) && Number.isInteger(B));
    need(Math.abs(A * a3 + B * b3 - f(a3, b3)) < 1e-9);
    if (!A || !B) fail();
    return m`$${linear([A, B])}$`;
  },
  methodEvidence(content) {
    const { diff, terms } = read(content);
    return [
      terms.map(([, p, q]) => `${radicand(p, q)}=(${base(p, q)})^{2}`),
      terms.map(
        ([, p, q]) => `\\sqrt{${radicand(p, q)}}=${unwrap(diff, p, q)}`,
      ),
    ];
  },
};
