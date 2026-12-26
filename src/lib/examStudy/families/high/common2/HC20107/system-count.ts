/**
 * 7-7 연립방정식의 해가 없을 · 무수히 많을 조건 (기본 · 객관식 · 그림 없음). 설계 §2 #7-7.
 *
 * 묶음 C «평행과 일치 — 연립방정식의 해». 판단: 해가 없음 ⇔ 두 직선이 평행 · 해가 무수히 많음 ⇔ 두 직선이 일치.
 * 막을 오해: 해가 없음과 무수히 많음을 맞바꿈 — 해가 없음을 물으면 일치하는 (a, b), 무수히 많음을 물으면 평행한
 * (a, b) 를 늘 보기에 넣는다.
 * 갈래(form = 자리 × 2 + 묻는 것): 자리 0 a 가 첫 식의 x의 계수 · b 가 둘째 식의 우변 / 자리 1 b 가 첫 식의 우변 ·
 * a 가 둘째 식의 y의 계수 × 해가 없음 · 무수히 많음.
 * 같은 수: 자리 · 묻는 것 · 네 수의 절댓값(머리 `sc:`).
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { guard, pick } from "./kit";

const KEY = "system-count";
/** form · 네 수 p, q, r, s · d(해가 없는 b 를 일치하는 b 에서 옮기는 수) */
type Args = [
  form: number,
  p: number,
  q: number,
  r: number,
  s: number,
  d: number,
];
const ASK = ["해가 없음", "해가 무수히 많음"];
const POS = ["a 가 첫 식의 x의 계수", "b 가 첫 식의 우변"];
const fx = (u: number, v: number) => `\\dfrac{${u}}{${v}}`;

function partsOf(...x: Args) {
  const [form, p, q, r, s, d] = x;
  const pos = form >> 1;
  const ask = form & 1;
  // 자리 0: ax+py=q, rx+sy=b · 자리 1: px+qy=b, rx+ay=s
  const a0 = pos === 0 ? (p * r) / s : (q * r) / p;
  const aInv = pos === 0 ? (r * s) / p : (p * q) / r;
  const b0 = pos === 0 ? (q * s) / p : (p * s) / r;
  const bInv = pos === 0 ? (p * q) / s : (r * s) / p;
  const aEq =
    pos === 0 ? `\\dfrac{a}{${r}}=${fx(p, s)}` : `${fx(p, r)}=\\dfrac{${q}}{a}`;
  const aInvEq =
    pos === 0 ? `\\dfrac{a}{${r}}=${fx(s, p)}` : `${fx(p, r)}=\\dfrac{a}{${q}}`;
  const bEq =
    pos === 0 ? `${fx(p, s)}=\\dfrac{${q}}{b}` : `${fx(p, r)}=\\dfrac{b}{${s}}`;
  const bInvEq =
    pos === 0 ? `${fx(p, s)}=\\dfrac{b}{${q}}` : `${fx(p, r)}=\\dfrac{${s}}{b}`;
  const b1 = b0 + d;
  return {
    form,
    pos,
    ask,
    p,
    q,
    r,
    s,
    d,
    a0,
    aInv,
    b0,
    bInv,
    b1,
    aEq,
    aInvEq,
    bEq,
    bInvEq,
  };
}
const pair = (a: number, b: number) => `$a=${a}$, $b=${b}$`;
/** 보기 다섯: [a, b, 까닭] — 첫째가 정답 */
function choicesOf(...x: Args): [number, number, string][] {
  const c = partsOf(...x);
  const { a0, aInv, b0, bInv, b1 } = c;
  const signA = `$${c.aEq.replace("=", "=-")}$로 부호를 잘못 세워 $a=${-a0}$로 구했다.`;
  const invA = `$${c.aInvEq}$로 계수의 비를 거꾸로 세워 $a=${aInv}$로 구했다.`;
  // 상수항과 견주는 계수: 자리 0 은 y 의 계수 p, s · 자리 1 은 x 의 계수 p, r
  const which = c.pos === 0 ? "$y$" : "$x$";
  // 재검토 HC20107a-3: 두 수를 다 아는 계수의 비를 거꾸로 세운 보기 — a, b 가 함께 틀린다
  const both =
    c.pos === 0
      ? `\\dfrac{a}{${c.r}}=${fx(c.s, c.p)}=\\dfrac{${c.q}}{b}`
      : `${fx(c.r, c.p)}=\\dfrac{${c.q}}{a}=\\dfrac{b}{${c.s}}`;
  if (c.ask === 0)
    return [
      [a0, b1, ""],
      [
        a0,
        b0,
        `$b=${b0}$이면 $${c.bEq}$가 성립해 두 직선이 일치하므로 해가 무수히 많은데, 해가 없다고 했다.`,
      ],
      [-a0, b1, signA],
      [aInv, b1, invA],
      // 재검토 HC20107a-1: 이 a 로는 해가 하나다
      [
        aInv,
        b0,
        `${invA} 또 $b=${b0}$이면 상수항의 비가 ${which}의 계수의 비와 같아지는데 이를 살피지 않았다. $a=${aInv}$이면 두 직선은 한 점에서 만난다.`,
      ],
    ];
  return [
    [a0, b0, ""],
    [
      a0,
      b1,
      `$a=${a0}$이면 두 직선이 평행하지만 $b=${b1}$이면 상수항의 비가 달라 해가 없는데, 해가 무수히 많다고 했다.`,
    ],
    [-a0, b0, signA],
    [aInv, b0, invA],
    [
      aInv,
      bInv,
      `${which}의 계수의 비를 거꾸로 세워 $${both}$에서 $a=${aInv}$, $b=${bInv}$로 구했다.`,
    ],
  ];
}
/** (a, b) 에서 연립방정식의 해: 0 하나 · 1 없음 · 2 무수히 많음 */
function countOf(
  pos: number,
  p: number,
  q: number,
  r: number,
  s: number,
  a: number,
  b: number,
) {
  const [a1, b1, c1, a2, b2, c2] =
    pos === 0 ? [a, p, q, r, s, b] : [p, q, b, r, a, s];
  if (a1 * b2 - a2 * b1 !== 0) return 0;
  return a1 * c2 === a2 * c1 && b1 * c2 === b2 * c1 ? 2 : 1;
}

export const systemCount = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "연립방정식의 해가 없을 · 무수히 많을 조건",
  ability: "understanding",
  plan: "두 일차방정식을 두 직선으로 보아, 해가 없으면 평행 · 무수히 많으면 일치하도록 계수와 상수항의 비를 세운다.",
  why: "연립방정식의 해의 개수를 두 직선의 위치 관계(평행 · 일치)로 바꾸는 판단이 답을 정한다.",
  concepts: [7, 1],
  pre: ["HC20105"],
  bundle: "평행과 일치 — 연립방정식의 해",
  signed: true,
  prompt: [0, 1].flatMap((pos) =>
    [0, 1].map((ask) => {
      const sys =
        pos === 0
          ? "\\begin{cases}ax+@y=@\\\\ @x+@y=b\\end{cases}"
          : "\\begin{cases}@x+@y=b\\\\ @x+ay=@\\end{cases}";
      const tail =
        ask === 0
          ? "해가 없을 때, 상수 $a$, $b$의 값으로 가능한 것은?"
          : "해가 무수히 많을 때, 상수 $a$, $b$의 값은?";
      return `$x$, $y$에 대한 연립방정식 $${sys}$의 ${tail}`;
    }),
  ),
  args: [],
  more: {
    domain: "네 수는 절댓값 2 ~ 6 의 정수, d 는 ±1 ~ ±3",
    when: "a, b 와 계수의 비를 거꾸로 세운 값이 정수이고 서로 다르다. 다섯 보기가 서로 다르고 묻는 것에 맞는 것이 하나다. 정답의 수가 발문에 없다.",
    branch: [0, 1]
      .flatMap((pos) => ASK.map((a) => `${POS[pos]} · ${a}`))
      .join(" / "),
    load: "a, b 의 절댓값은 18 이하",
    each: () => {
      const S = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
      const out: Args[] = [];
      for (const form of [0, 1, 2, 3])
        for (const p of S)
          for (const q of S)
            for (const r of S)
              for (const s of S)
                for (const d of [-3, -2, -1, 1, 2, 3])
                  out.push([form, p, q, r, s, d]);
      return pick(out, KEY, 8000);
    },
    test: (...x) => {
      const c = partsOf(...x);
      const vals = [c.a0, c.aInv, c.b0, c.bInv, c.b1];
      if (!vals.every(Number.isInteger)) return "정수가 아니다";
      if (vals.some((v) => Math.abs(v) > 18)) return "값이 크다";
      if (c.a0 === 0 || c.b0 === 0 || c.b1 === 0) return "값이 0 이다";
      if (new Set([c.a0, -c.a0, c.aInv]).size !== 3)
        return "a 의 보기가 겹친다";
      if (c.ask === 1 && new Set([c.b0, c.bInv, c.b1]).size !== 3)
        return "b 의 보기가 겹친다";
      const ch = choicesOf(...x);
      if (new Set(ch.map(([a, b]) => pair(a, b))).size !== 5)
        return "같은 보기가 있다";
      const want = c.ask === 0 ? 1 : 2;
      const hit = ch.filter(
        ([a, b]) => countOf(c.pos, c.p, c.q, c.r, c.s, a, b) === want,
      );
      if (hit.length !== 1 || hit[0] !== ch[0])
        return "묻는 것에 맞는 보기가 정답 하나가 아니다";
      if (Math.abs(c.p) === Math.abs(c.r) && Math.abs(c.q) === Math.abs(c.s))
        return "두 식의 계수가 같다";
      return false;
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    drop: (...x) => {
      const [, trap] = choicesOf(...x);
      return pair(trap![0], trap![1]);
    },
    audit: (...x) => {
      // 다른 길: 가감법 — 첫 식에 r 를, 둘째 식에 (첫 식의 x의 계수)를 곱해 빼면 y 의 계수와 상수항이 둘 다 0 이면 무수히 많다
      const c = partsOf(...x);
      const [a, b] = choicesOf(...x)[0]!;
      const [a1, b1, c1, a2, b2, c2] =
        c.pos === 0 ? [a, c.p, c.q, c.r, c.s, b] : [c.p, c.q, b, c.r, a, c.s];
      const yCoef = b1 * a2 - b2 * a1;
      const rhs = c1 * a2 - c2 * a1;
      const got = yCoef !== 0 ? 0 : rhs === 0 ? 2 : 1;
      return got === (c.ask === 0 ? 1 : 2)
        ? false
        : "가감법으로 본 해의 개수가 다르다";
    },
  },
  make(...x) {
    const c = partsOf(...x);
    const ch = choicesOf(...x);
    const [ra, rb] = ch[0]!;
    const steps = [
      "연립방정식의 두 일차방정식을 두 직선으로 보면, 해가 없는 것은 두 직선이 평행할 때이고 해가 무수히 많은 것은 두 직선이 일치할 때이다.",
      `두 직선이 평행하거나 일치하려면 $x$, $y$의 계수의 비가 같아야 하므로 $${c.aEq}$에서 $a=${c.a0}$이다.`,
      c.ask === 0
        ? `이때 $${c.bEq}$, 곧 $b=${c.b0}$이면 두 직선이 일치하여 해가 무수히 많으므로, 해가 없으려면 $b\\ne${c.b0}$이어야 한다.`
        : `두 직선이 일치하려면 상수항의 비도 같아야 하므로 $${c.bEq}$에서 $b=${c.b0}$이다.`,
      `따라서 ${c.ask === 0 ? "가능한 것은" : "구하는 값은"} ${pair(ra, rb)}이다.`,
    ];
    const slots = [c.p, c.q, c.r, c.s];
    return guard({
      branch: `${POS[c.pos]} · ${ASK[c.ask]}`,
      form: c.form,
      slots,
      answer: pair(ra, rb),
      steps,
      wrong: ch
        .slice(1)
        .map(([a, b, w]) => [pair(a, b), w] as [string, string]),
    });
  },
  check(slots, form, choices) {
    const [p, q, r, s] = slots.map(int) as [number, number, number, number];
    const pos = form >> 1;
    const want = (form & 1) === 0 ? 1 : 2;
    // 인쇄된 보기의 a, b 를 읽어 해의 개수가 묻는 것에 맞는 것을 고른다
    const hits = choices.filter((ch) => {
      const m = /a=(-?\d+)\$, \$b=(-?\d+)/.exec(ch);
      need(!!m, "보기를 읽을 수 없습니다.");
      return countOf(pos, p, q, r, s, Number(m![1]), Number(m![2])) === want;
    });
    need(hits.length === 1, "묻는 것에 맞는 보기가 하나가 아닙니다.");
    // 중간값: 계수의 비가 같게 하는 a 와 일치하게 하는 b
    const a0 = pos === 0 ? (p * r) / s : (q * r) / p;
    const b0 = pos === 0 ? (q * s) / p : (p * s) / r;
    return res(hits[0]!, n(a0), n(b0));
  },
});

const keyOf = (...x: Args) => {
  const [form, p, q, r, s] = x;
  return `sc:${form}:${[p, q, r, s].map(Math.abs).join(",")}`;
};
