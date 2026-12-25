import { eulReul, euroRo } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import { carry, fail, m, mark, need, poly, readAll, type Case } from "./shared";

/**
 * 101 — 분모에 근호가 있는 $x$ 를 유리화해 $x=u+v\sqrt{m}$ 으로 고친 뒤, $x-u=v\sqrt{m}$ 의 양변을 제곱해
 * $x^{2}-2ux=v^{2}m-u^{2}$ 을 얻어 식의 값을 구한다. 객관식 · 단답(M3-137 `val`)은 $\dfrac{d}{\sqrt{m}+c}$ 꼴만 쓰고,
 * 여기는 분모의 꼴 넷(√m+c · √m−c · c−√m · 분자에도 근호)을 하나씩 둔다. 수는 객관식의 (5, 2) · (10, 3) · (7, 2) ·
 * (10, −2) · (6, −2) · (3, 1) 과 겹치지 않는다.
 */
type Kind = "plus" | "minus" | "flip" | "ratio";
const SPECS: readonly {
  kind: Kind;
  m: number;
  c: number;
  al: number;
  e: number;
}[] = [
  { kind: "plus", m: 11, c: 3, al: 2, e: -7 }, // √11−3 → −3
  { kind: "minus", m: 13, c: 3, al: 3, e: 5 }, // √13+3 → 17
  { kind: "flip", m: 7, c: 4, al: 2, e: 11 }, // 4+√7 → −7
  { kind: "ratio", m: 2, c: 1, al: 1, e: 6 }, // 3+2√2 → 5
];
const BRANCH: Record<Kind, string> = {
  plus: "분모가 근호와 양수의 합",
  minus: "분모가 근호에서 양수를 뺀 꼴",
  flip: "분모가 양수에서 근호를 뺀 꼴",
  ratio: "분자에도 근호가 있어 유리화한 값의 정수 부분이 크다",
};

const sq = (n: number) => m`\sqrt{${n}}`;
/** 발문의 $x$ */
function xTex(kind: Kind, n: number, c: number): string {
  if (kind === "plus") return m`\dfrac{${n - c * c}}{${sq(n)}+${c}}`;
  if (kind === "minus") return m`\dfrac{${n - c * c}}{${sq(n)}-${c}}`;
  if (kind === "flip") return m`\dfrac{${c * c - n}}{${c}-${sq(n)}}`;
  return m`\dfrac{${sq(n)}+${c}}{${sq(n)}-${c}}`;
}
/** 유리화한 $x=u+v\sqrt{m}$ 의 (u, v) */
function uv(kind: Kind, n: number, c: number): [number, number] {
  if (kind === "plus") return [-c, 1];
  if (kind === "minus" || kind === "flip") return [c, 1];
  return [n + c * c, 2 * c];
}
const target = (al: number, u: number, e: number) =>
  poly([
    [al, "x^{2}"],
    [-2 * al * u, "x"],
    [e, ""],
  ]);
const prompt = (kind: Kind, n: number, c: number, al: number, e: number) =>
  m`$x=${xTex(kind, n, c)}$일 때, $${target(al, uv(kind, n, c)[0], e)}$의 값을 구하고, 그 과정을 설명하시오.`;
const PATTERN =
  /^\$x=\\dfrac\{(.+)\}\{(.+)\}\$일 때, \$(\d*)x\^\{2\}([+-]\d*)x([+-]\d+)\$의 값을 구하고, 그 과정을 설명하시오\.$/;

/** 발문을 읽어 (kind, m, c, α, e) — 다시 지은 발문이 글자까지 같아야 한다 */
function read(content: string) {
  const [num, den, A, , E] = readAll(content, PATTERN);
  const al = A === "" ? 1 : Number(A);
  const e = Number(E);
  let hit = /^\\sqrt\{(\d+)\}([+-])(\d+)$/.exec(den);
  let kind: Kind;
  let n: number;
  let c: number;
  if (hit) {
    [n, c] = [Number(hit[1]), Number(hit[3])];
    kind = /^\d+$/.test(num) ? (hit[2] === "+" ? "plus" : "minus") : "ratio";
  } else {
    hit = /^(\d+)-\\sqrt\{(\d+)\}$/.exec(den);
    if (!hit) fail();
    [c, n] = [Number(hit[1]), Number(hit[2])];
    kind = "flip";
  }
  need(content === prompt(kind, n, c, al, e));
  return { kind, n, c, al, e };
}

/** 분모와 분자에 곱하는 식 */
const conj = (kind: Kind, n: number, c: number) =>
  kind === "plus"
    ? m`${sq(n)}-${c}`
    : kind === "flip"
      ? m`${c}+${sq(n)}`
      : m`${sq(n)}+${c}`;
/** 유리화한 $x$ */
function xSimple(kind: Kind, n: number, c: number): string {
  const [u, v] = uv(kind, n, c);
  if (kind === "plus") return m`${sq(n)}-${c}`;
  if (kind === "minus") return m`${sq(n)}+${c}`;
  return m`${u}+${v === 1 ? "" : v}${sq(n)}`;
}
/** 식 끝에서 읽히는 수 — 조사를 고른다 */
const lastNum = (tex: string) => Number(/(\d+)\}?$/.exec(tex)![1]);

function rationalizeStep(kind: Kind, n: number, c: number): string {
  const cj = conj(kind, n, c);
  const xs = xSimple(kind, n, c);
  const head = m`분모와 분자에 $${cj}$${eulReul(lastNum(cj))} 곱하면`;
  if (kind === "ratio")
    return m`${head} $x=\dfrac{(${cj})^{2}}{(${sq(n)})^{2}-${c}^{2}}=\dfrac{${xs}}{${n - c * c}}=${xs}$이다.`;
  const d = kind === "flip" ? c * c - n : n - c * c;
  const den =
    kind === "flip" ? m`${c}^{2}-(${sq(n)})^{2}` : m`(${sq(n)})^{2}-${c}^{2}`;
  return m`${head} $x=\dfrac{${d}(${cj})}{${den}}=\dfrac{${d}(${cj})}{${d}}=${xs}$이다.`;
}

function make(spec: (typeof SPECS)[number]): Case {
  const { kind, m: n, c, al, e } = spec;
  if (kind === "ratio" && n - c * c !== 1) fail();
  const [u, v] = uv(kind, n, c);
  const R = v * v * n - u * u;
  const val = al * R + e;
  const xs = xSimple(kind, n, c);
  const cj = conj(kind, n, c);
  const iso = m`${poly([
    [1, "x"],
    [-u, ""],
  ])}=${v === 1 ? "" : v}${sq(n)}`;
  const xx = poly([
    [1, "x^{2}"],
    [-2 * u, "x"],
  ]);
  const rel = `${xx}=${R}`;
  const T = target(al, u, e);
  const eTex = `${e > 0 ? "+" : "-"}${Math.abs(e)}`;
  const Rp = R < 0 ? `(${R})` : `${R}`;
  const substitute =
    al === 1
      ? m`$${T}=${R}${eTex}=${val}$이다.`
      : m`$${T}=${al}(${xx})${eTex}=${al}\times ${Rp}${eTex}=${val}$이다.`;
  return {
    parameters: { kind, m: n, c, al, e },
    branch: BRANCH[kind],
    content: prompt(kind, n, c, al, e),
    answer: m`$${val}$`,
    steps: [
      rationalizeStep(kind, n, c),
      m`$${iso}$이므로 양변을 제곱하면 $${poly([
        [1, "x^{2}"],
        [-2 * u, "x"],
        [u * u, ""],
      ])}=${v * v * n}$이다.`,
      m`따라서 $${rel}$이다.`,
      substitute,
      m`따라서 구하는 값은 $${val}$이다.`,
    ],
    methods: [
      mark(
        m`분모와 분자에 $${cj}$${eulReul(lastNum(cj))} 곱해 분모를 유리화하여 $x=${xs}$${euroRo(lastNum(xs))} 나타낸다.`,
        m`분모를 유리화하는 식은 세웠으나 계산이 틀렸다.`,
        m`분모와 분자에 같은 수를 곱해도 값이 변하지 않음을 밝히고 곱셈 공식 $(p+q)(p-q)=p^{2}-q^{2}$으로 분모를 계산해도 된다.`,
        m`분모에만 $${cj}$${eulReul(lastNum(cj))} 곱하고 분자에는 곱하지 않았다.`,
      ),
      mark(
        m`$${iso}$의 양변을 제곱하여 $${rel}$${eulReul(R)} 얻고, 이를 주어진 식에 넣어 값 $${val}$${eulReul(val)} 구한다.`,
        carry(m`양변을 제곱한 식은 세웠으나 주어진 식에 넣는 계산이 틀렸다.`),
        m`$x=${xs}$${eulReul(lastNum(xs))} 주어진 식에 직접 넣어 곱셈 공식으로 전개해도 된다.`,
        m`양변을 제곱할 때 $${u * u}$${eulReul(u * u)} 빠뜨려 $${xx}=${v * v * n}$${euroRo(v * v * n)} 보았다.`,
      ),
    ],
  };
}

export const rationalizeReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-rationalize-then-square",
  grade: "중3",
  section: "다항식의 곱셈",
  directSelectionOnly: true,
  title: "분모를 유리화하고 근호만 남겨 제곱하여 식의 값 구하기",
  difficulty: "심화하",
  insight:
    "분모를 유리화해 $x$를 정수와 근호의 합으로 고친 뒤, 근호가 있는 항만 한쪽에 남겨 제곱하면 근호 없는 관계식이 나와 식의 값을 바로 구할 수 있다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const { kind, n, c, al, e } = read(content);
    // 발문의 x 를 그대로 수로 계산해 식에 넣는다 — 유리화 · 제곱의 풀이를 쓰지 않는다
    const r = Math.sqrt(n);
    const x =
      kind === "plus"
        ? (n - c * c) / (r + c)
        : kind === "minus"
          ? (n - c * c) / (r - c)
          : kind === "flip"
            ? (c * c - n) / (c - r)
            : (r + c) / (r - c);
    need(Number.isFinite(x));
    const u = uv(kind, n, c)[0];
    const T = al * x * x - 2 * al * u * x + e;
    const val = Math.round(T);
    need(Math.abs(T - val) < 1e-6);
    return m`$${val}$`;
  },
  methodEvidence(content) {
    const { kind, n, c } = read(content);
    const [u, v] = uv(kind, n, c);
    return [
      [xSimple(kind, n, c)],
      [
        `${poly([
          [1, "x^{2}"],
          [-2 * u, "x"],
        ])}=${v * v * n - u * u}`,
      ],
    ];
  },
};
