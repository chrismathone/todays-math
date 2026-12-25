/**
 * 응용 · 객관식 — 중점을 이은 선분의 성질을 좌표로 보이는 과정의 빈칸 (가) · (나) · (다)(설계 9-12 · 묶음 T).
 * 총괄(2026-12-25): 같은 성질의 증명은 좌표나 빈칸의 자리만 바꾸어도 같은 문항이다 — 그래서 성질 하나에 문항 하나다.
 * 삼각형의 두 변의 중점 · 사다리꼴의 두 다리의 중점 · 사각형의 네 변의 중점 — 셋뿐이라 세 문항이다(설계 어림 8 에서 줄임).
 * 결정적인 판단: 중점의 좌표는 두 끝점의 좌표의 합의 절반이다 — 꼭짓점을 짝수배 좌표로 잡아 중점이 분수 없이 나온다.
 * 더해지는 판단(묶음 T 의 midQuad 와 견주어): 둘레의 값이 아니라 «평행 · 길이의 관계»를 보이는 과정의 빈칸이다. 중점을 합으로
 * 잡으면(절반을 빠뜨리면) 세 칸이 모두 바뀐다(`drop`).
 * 오답: 중점을 합으로 · 차의 부호를 바꿈 · 두 칸을 맞바꿈 · 좌표의 차 대신 좌표를 씀 · 길이의 제곱에서 2배를 한 번만 제곱.
 * 검산은 발문에 찍힌 꼭짓점의 좌표를 다시 읽어 중점을 구하고, 빈칸이 뜻하는 값을 계산해 보기의 세 식과 하나하나 견준다.
 */
import {
  E,
  minus,
  n,
  need,
  plus,
  res,
  same,
  times,
  type Sum,
} from "../../check";
import { spec } from "../../spec";

const LABEL = ["(가)", "(나)", "(다)"];
type Pt = readonly [Sum, Sum];
type Pts = Record<string, Pt>;
const half = (a: Sum) => times(a, n(1, 2));
const mid = (p: Pts, u: string, v: string): Pt => [
  half(plus(p[u]![0], p[v]![0])),
  half(plus(p[u]![1], p[v]![1])),
];
const d2 = (a: Pt, b: Pt): Sum => {
  const dx = minus(a[0], b[0]);
  const dy = minus(a[1], b[1]);
  return plus(times(dx, dx), times(dy, dy));
};

const at = (q: Pt, x: string, y: string) =>
  same(q[0], E(x)) && same(q[1], E(y));

type Thm = {
  key: string;
  branch: string;
  head: string;
  setup: string;
  coords: string;
  body: string;
  truth: (p: Pts) => [Sum, Sum, Sum];
  /** 과정에 찍힌 사실(원점 · 축 위의 점 · 적어 둔 중점의 좌표)이 좌표와 맞는가 */
  fixed: (p: Pts) => boolean;
  answer: readonly [string, string, string];
  /** 오답 넷 — 첫째는 중점을 합으로 잡은 것(`drop`) */
  wrong: readonly (readonly [readonly [string, string, string], string])[];
  steps: readonly string[];
};
const M = (s: string) => `\\mathrm{${s}}`;
const seg = (s: string) => `\\overline{${M(s)}}`;

const THMS: readonly Thm[] = [
  {
    key: "triangle",
    branch: "삼각형",
    head: `삼각형 $${M("ABC")}$에서 두 변 $${seg("AB")}$, $${seg("AC")}$의 중점을 각각 $${M("M")}$, $${M("N")}$이라 할 때, $${seg("MN")}\\parallel${seg("BC")}$이고 $${seg("BC")}=2${seg("MN")}$임을 보이는 과정이다.`,
    setup: `점 $${M("B")}$를 원점으로 잡아`,
    coords: `${M("A")}(2a, 2b), ${M("B")}(0, 0), ${M("C")}(2c, 2d)`,
    body: `$${M("M")}(a, b)$이고 점 $${M("N")}$의 $x$좌표는 (가), $y$좌표는 $b+d$이다.\n두 직선 $\\overleftrightarrow{${M("MN")}}$, $\\overleftrightarrow{${M("BC")}}$는 기울기가 같으므로($c=0$이면 둘 다 $y$축에 평행) 평행하다.\n$${seg("MN")}^{2}=$ (나), $${seg("BC")}^{2}=$ (다)이므로 $${seg("BC")}=2${seg("MN")}$`,
    truth: (p) => {
      const [m, nn] = [mid(p, "A", "B"), mid(p, "A", "C")];
      return [nn[0], d2(m, nn), d2(p.B!, p.C!)];
    },
    fixed: (p) =>
      at(p.B!, "0", "0") &&
      at(mid(p, "A", "B"), "a", "b") &&
      same(mid(p, "A", "C")[1], E("b+d")),
    answer: ["a+c", "c^{2}+d^{2}", "4c^{2}+4d^{2}"],
    wrong: [
      [
        ["2a+2c", "4c^{2}+4d^{2}", "4c^{2}+4d^{2}"],
        "중점의 좌표를 두 끝점의 좌표의 합으로 잡았다.",
      ],
      [
        ["a+c", "(a+c)^{2}+(b+d)^{2}", "4c^{2}+4d^{2}"],
        `$${seg("MN")}^{2}$ 대신 원점과 점 $${M("N")}$ 사이의 거리의 제곱을 구했다.`,
      ],
      [
        ["a+c", "c^{2}+d^{2}", "2c^{2}+2d^{2}"],
        `$${seg("BC")}^{2}$에서 $(2c)^{2}$을 $2c^{2}$으로 계산했다.`,
      ],
      [
        ["a-c", "c^{2}+d^{2}", "4c^{2}+4d^{2}"],
        `점 $${M("N")}$의 $x$좌표를 $\\dfrac{2a-2c}{2}$로 구했다.`,
      ],
    ],
    steps: [
      `점 $${M("N")}$은 변 $${seg("AC")}$의 중점이므로 $x$좌표는 $\\dfrac{2a+2c}{2}=a+c$이다.`,
      `$${seg("MN")}^{2}=c^{2}+d^{2}$, $${seg("BC")}^{2}=(2c)^{2}+(2d)^{2}=4c^{2}+4d^{2}$이다.`,
      `$${seg("BC")}^{2}=4${seg("MN")}^{2}$이므로 $${seg("BC")}=2${seg("MN")}$이다.`,
    ],
  },
  {
    key: "trapezoid",
    branch: "사다리꼴",
    head: `$${seg("AD")}\\parallel${seg("BC")}$인 사다리꼴 $${M("ABCD")}$에서 두 변 $${seg("AB")}$, $${seg("DC")}$의 중점을 각각 $${M("M")}$, $${M("N")}$이라 할 때, $${seg("MN")}=\\dfrac{1}{2}(${seg("AD")}+${seg("BC")})$임을 보이는 과정이다.`,
    setup: `점 $${M("B")}$를 원점, 직선 $\\overleftrightarrow{${M("BC")}}$를 $x$축으로 잡아`,
    coords: `${M("A")}(2a, 2h), ${M("B")}(0, 0), ${M("C")}(2c, 0), ${M("D")}(2d, 2h)`,
    body: `(단, $h>0$, $c>0$, $d>a$)\n$${M("M")}(a, h)$이고 점 $${M("N")}$의 $x$좌표는 (가), $y$좌표는 $h$이므로 $${seg("MN")}$은 $x$축과 평행하다.\n$${seg("MN")}=$ (나), $${seg("AD")}=$ (다), $${seg("BC")}=2c$이므로 $${seg("MN")}=\\dfrac{1}{2}(${seg("AD")}+${seg("BC")})$`,
    truth: (p) => {
      const [m, nn] = [mid(p, "A", "B"), mid(p, "D", "C")];
      return [nn[0], minus(nn[0], m[0]), minus(p.D![0], p.A![0])];
    },
    fixed: (p) =>
      at(p.B!, "0", "0") &&
      at(p.C!, "2c", "0") &&
      same(p.A![1], p.D![1]) &&
      at(mid(p, "A", "B"), "a", "h") &&
      same(mid(p, "D", "C")[1], E("h")),
    answer: ["c+d", "c+d-a", "2d-2a"],
    wrong: [
      [
        ["2c+2d", "2c+2d-2a", "2d-2a"],
        "중점의 좌표를 두 끝점의 좌표의 합으로 잡았다.",
      ],
      [
        ["c+d", "c+d", "2d-2a"],
        `$${seg("MN")}$의 길이를 점 $${M("N")}$의 $x$좌표로 보았다.`,
      ],
      [
        ["c+d", "c+d-a", "d-a"],
        `$${seg("AD")}$의 길이를 두 점의 $x$좌표의 차의 절반으로 보았다.`,
      ],
      [
        ["c+d", "c+d-a", "2a-2d"],
        `$${seg("AD")}$의 길이를 구할 때 $x$좌표를 거꾸로 뺐다.`,
      ],
    ],
    steps: [
      `점 $${M("N")}$은 변 $${seg("DC")}$의 중점이므로 $x$좌표는 $\\dfrac{2d+2c}{2}=c+d$이다.`,
      `$${seg("MN")}=(c+d)-a=c+d-a$, $${seg("AD")}=2d-2a$이다.`,
      `$\\dfrac{1}{2}\\{(2d-2a)+2c\\}=c+d-a=${seg("MN")}$이다.`,
    ],
  },
  {
    key: "quadrilateral",
    branch: "사각형",
    head: `사각형 $${M("ABCD")}$의 네 변 $${seg("AB")}$, $${seg("BC")}$, $${seg("CD")}$, $${seg("DA")}$의 중점을 각각 $${M("P")}$, $${M("Q")}$, $${M("R")}$, $${M("S")}$라 할 때, 사각형 $${M("PQRS")}$가 평행사변형임을 보이는 과정이다.`,
    setup: `점 $${M("D")}$를 원점으로 잡아`,
    coords: `${M("A")}(2a, 2b), ${M("B")}(2c, 2d), ${M("C")}(2e, 2f), ${M("D")}(0, 0)`,
    body: `$${M("P")}(a+c, b+d)$, $${M("R")}(e, f)$, $${M("S")}(a, b)$이고 점 $${M("Q")}$의 $x$좌표는 (가), $y$좌표는 $d+f$이다.\n(점 $${M("Q")}$의 $x$좌표)$-$(점 $${M("P")}$의 $x$좌표)$=$ (나), (점 $${M("Q")}$의 $y$좌표)$-$(점 $${M("P")}$의 $y$좌표)$=$ (다)\n점 $${M("S")}$에서 점 $${M("R")}$까지의 차도 같으므로 $${seg("PQ")}\\parallel${seg("SR")}$, $${seg("PQ")}=${seg("SR")}$이다.`,
    truth: (p) => {
      const [pp, q] = [mid(p, "A", "B"), mid(p, "B", "C")];
      return [q[0], minus(q[0], pp[0]), minus(q[1], pp[1])];
    },
    fixed: (p) =>
      at(p.D!, "0", "0") &&
      at(mid(p, "A", "B"), "a+c", "b+d") &&
      at(mid(p, "C", "D"), "e", "f") &&
      at(mid(p, "D", "A"), "a", "b") &&
      same(mid(p, "B", "C")[1], E("d+f")),
    answer: ["c+e", "e-a", "f-b"],
    wrong: [
      [
        ["2c+2e", "2e-2a", "2f-2b"],
        "중점의 좌표를 두 끝점의 좌표의 합으로 잡았다.",
      ],
      [["c+e", "a-e", "b-f"], "두 점의 좌표를 거꾸로 뺐다."],
      [["c+e", "f-b", "e-a"], "$x$좌표의 차와 $y$좌표의 차를 맞바꾸었다."],
      [["c+e", "c+e", "d+f"], `차 대신 점 $${M("Q")}$의 좌표를 그대로 썼다.`],
    ],
    steps: [
      `점 $${M("Q")}$는 변 $${seg("BC")}$의 중점이므로 $x$좌표는 $\\dfrac{2c+2e}{2}=c+e$이다.`,
      `$x$좌표의 차는 $(c+e)-(a+c)=e-a$, $y$좌표의 차는 $(d+f)-(b+d)=f-b$이다.`,
      `점 $${M("S")}$에서 점 $${M("R")}$까지도 $e-a$, $f-b$이므로 한 쌍의 대변이 평행하고 길이가 같다.`,
    ],
  },
];
const triple = (t: readonly string[]) =>
  t.map((e, i) => `${LABEL[i]} $${e}$`).join(", ");
const PROMPT = THMS.map(
  (t) =>
    `다음은 ${t.head}\n\n${t.setup} 각 점의 좌표를 다음과 같이 놓는다.\n$@$\n${t.body}\n\n위의 과정에서 (가), (나), (다)에 알맞은 것을 차례대로 나열한 것은?`,
);
/** 찍힌 좌표의 글에서 점을 읽는다 */
function readPoints(text: string): Pts {
  const out: Record<string, Pt> = {};
  for (const m of text.matchAll(
    /\\mathrm\{([A-Z])\}\(([^,()]+),\s*([^,()]+)\)/g,
  ))
    out[m[1]!] = [E(m[2]!), E(m[3]!)];
  return out;
}
const readTriple = (choice: string) =>
  [...choice.matchAll(/\$([^$]+)\$/g)].map((m) => E(m[1]!));
const fits = (choice: string, truth: readonly Sum[]) => {
  const t = readTriple(choice);
  return t.length === 3 && t.every((v, i) => same(v, truth[i]!));
};

type A = [at: number];
export const midBlank = spec<A>({
  key: "midpoint-segment-proof-blanks",
  format: "객관식",
  difficulty: "응용",
  title: "중점을 이은 선분의 성질을 보이는 과정의 빈칸",
  ability: "reasoning",
  plan: "꼭짓점의 좌표로 중점을 구하고(합의 절반), 빈칸이 뜻하는 좌표 · 길이 · 좌표의 차를 하나씩 계산해 세 칸에 알맞은 식을 고른다.",
  why: "중점의 좌표를 구한 뒤 그 좌표로 다시 길이나 좌표의 차를 셈해야 한다 — 합의 절반을 빠뜨리거나 거꾸로 뺀 칸을 가려야 한다.",
  concepts: [1],
  pre: [],
  bundle: "T",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "삼각형의 두 변 · 사다리꼴의 두 다리 · 사각형의 네 변의 중점(성질 하나에 문항 하나)",
    when: "빈칸이 모두 계산해야 채워지고, 오답 넷이 서로 다르며 한 벌마다 한 칸 이상이 틀린다.",
    branch: "삼각형 / 사다리꼴 / 사각형",
    load: "빈칸 셋",
    each: () => THMS.map((_, i): A => [i]),
    test: (at) => {
      const t = THMS[at]!;
      const truth = t.truth(readPoints(t.coords));
      if (!t.fixed(readPoints(t.coords))) return "과정의 좌표가 꼭짓점과 다름";
      if (!fits(triple(t.answer), truth)) return "정답이 계산과 다름";
      const ws = t.wrong.map(([w]) => triple(w));
      if (new Set([triple(t.answer), ...ws]).size !== 5) return "보기가 겹침";
      if (ws.some((w) => fits(w, truth))) return "오답이 맞는 식";
      return false;
    },
    twin: (at) => THMS[at]!.key,
    same: (at) => [`h2f9:mb:${THMS[at]!.key}`],
    count: 3,
    audit: (at) => {
      // 오답마다: 틀린 칸이 하나 이상이다. 첫 오답(중점을 합으로)은 꼭짓점을 그대로 더한 중점으로 다시 셈한 값과 같다.
      const t = THMS[at]!;
      const p = readPoints(t.coords);
      const truth = t.truth(p);
      for (const [w, why] of t.wrong)
        if (w.every((e, i) => same(E(e), truth[i]!)))
          return `오답이 맞는 식: ${why}`;
      const doubled: Pts = Object.fromEntries(
        Object.entries(p).map(([k, v]) => [
          k,
          [times(v[0], n(2)), times(v[1], n(2))] as const,
        ]),
      );
      const sum = t.truth(doubled).map((v, i) =>
        // 꼭짓점은 그대로이고 중점만 두 배 — 꼭짓점끼리의 칸은 원래 값을 둔다
        i === 2 && t.key !== "quadrilateral" ? truth[i]! : v,
      );
      if (!t.wrong[0]![0].every((e, i) => same(E(e), sum[i]!)))
        return "중점을 합으로 잡은 오답이 다시 셈한 값과 다름";
      return false;
    },
    // 중점의 «합의 절반»을 빼면(합으로 잡으면) 세 칸이 첫 오답이 된다
    drop: (at) => triple(THMS[at]!.wrong[0]![0]),
  },
  make(at) {
    const t = THMS[at]!;
    return {
      branch: t.branch,
      form: at,
      slots: [t.coords],
      answer: triple(t.answer),
      steps: [
        `${t.setup} 각 점의 좌표를 놓으면 $${t.coords}$이다.`,
        ...t.steps,
        `따라서 차례대로 ${triple(t.answer)}이다.`,
      ],
      wrong: t.wrong.map(([w, why]) => [triple(w), why] as const),
    };
  },
  check(slots, form, choices) {
    // 찍힌 좌표를 다시 읽어 중점을 구하고, 빈칸이 뜻하는 값을 계산해 보기의 세 식과 하나하나 견준다.
    const t = THMS[form]!;
    const p = readPoints(String(slots[0]));
    need(t.fixed(p), "과정에 적은 좌표가 꼭짓점과 맞지 않습니다.");
    const truth = t.truth(p);
    const hit = choices.filter((c) => fits(c, truth));
    need(hit.length === 1, "바른 보기가 하나가 아닙니다.");
    return res(hit[0]!);
  },
});
