/**
 * 응용 · 객관식 — 도형의 성질을 보이려고 꼭짓점의 좌표를 정할 때 일반성을 잃는(잃지 않는) 배치 고르기(설계 9-1 · 묶음 P).
 * 결정적인 판단: 평행이동 · 회전(과 꼭짓점의 이름)으로 늘 만들 수 있는 배치는 일반성을 잃지 않는다. 문자를 아무리 바꾸어도
 * 두 변이 같다 · 한 각이 직각이나 45° 다 · 두 변의 비가 정해진다 같은 관계가 늘 성립하는 배치만 특수한 도형을 가정한 것이다.
 * 총괄 ⑹: 보기마다 까닭이 하나로 정해진다 · 맞는 배치가 둘이 되지 않는다 · 특수해 보이지만 늘 되는 배치(점 A 를 y축 위에 ·
 * 변의 중점을 원점에)를 틀렸다고 하지 않는다.
 * 검산은 보기의 좌표를 문자식으로 읽어, 도형이 되는지(평행 조건이 늘 성립) 보고 특수한 관계가 문자와 상관없이 늘 성립하는지를
 * 식의 같음으로 가려 답이 하나인지 본다.
 */
import { E, isNil, minus, need, plus, res, times, type Sum } from "../../check";
import { spec } from "../../spec";

type Pt = readonly [Sum, Sum];
type Pts = Record<string, Pt>;
const vec = (p: Pts, u: string, v: string): Pt => [
  minus(p[v]![0], p[u]![0]),
  minus(p[v]![1], p[u]![1]),
];
const dot = (a: Pt, b: Pt) => plus(times(a[0], b[0]), times(a[1], b[1]));
const cross = (a: Pt, b: Pt) => minus(times(a[0], b[1]), times(a[1], b[0]));
const sq = (a: Pt) => dot(a, a);
/** 늘 같은가(문자에 상관없이) */
const always = (a: Sum, b: Sum) => isNil(minus(a, b));
/** 꼭짓점 X 에서 두 변이 이루는 각이 직각 · 45°(또는 135°) */
const right = (p: Pts, x: string, u: string, v: string) =>
  always(dot(vec(p, x, u), vec(p, x, v)), E("0"));
const fortyFive = (p: Pts, x: string, u: string, v: string) => {
  const [a, b] = [vec(p, x, u), vec(p, x, v)];
  const d = dot(a, b);
  return always(times(E("2"), times(d, d)), times(sq(a), sq(b)));
};
const eqLen = (p: Pts, a: string, b: string, c: string, d: string) =>
  always(sq(vec(p, a, b)), sq(vec(p, c, d)));

type Fig = {
  key: string;
  noun: string;
  /** 발문의 도형(칸 @) */
  name: string;
  /** 꼭짓점이 도형을 이루는가(늘) */
  holds: (p: Pts) => boolean;
  /** 특수한 관계가 늘 성립하는가 */
  special: (p: Pts) => boolean;
  /** 늘 되는 배치와 까닭(어떻게 옮긴 것인가) */
  ok: readonly (readonly [string, string])[];
  /** 일반성을 잃는 배치와 그 까닭 하나 */
  bad: readonly (readonly [string, string])[];
};

const M = (s: string) => `\\mathrm{${s}}`;
/** 까닭 글의 «점 B» · «직선 BC» · «변 BC» · «대각선 BD» 를 수식으로 */
const lab = (s: string) =>
  s
    .replace(
      /직선 ([A-D]{2}) 를/g,
      (_, v: string) => `직선 $\\overleftrightarrow{${M(v)}}$를`,
    )
    .replace(
      /(변|대각선) ([A-D]{2}) (의|가|에)/g,
      (_, w: string, v: string, j: string) => `${w} $\\overline{${M(v)}}$${j}`,
    )
    .replace(
      /점 ([A-D]) (를|에서)/g,
      (_, v: string, j: string) => `점 $${M(v)}$${j}`,
    );
const pt = (...xs: [string, string, string][]) =>
  xs.map(([n, x, y]) => `$${M(n)}(${x}, ${y})$`).join(", ");

const FIGS: readonly Fig[] = [
  {
    key: "triangle",
    noun: "삼각형",
    name: `삼각형 $${M("ABC")}$`,
    holds: (p) => !always(cross(vec(p, "A", "B"), vec(p, "A", "C")), E("0")),
    special: (p) =>
      eqLen(p, "A", "B", "A", "C") ||
      eqLen(p, "B", "A", "B", "C") ||
      eqLen(p, "C", "A", "C", "B") ||
      right(p, "A", "B", "C") ||
      right(p, "B", "A", "C") ||
      right(p, "C", "A", "B") ||
      fortyFive(p, "A", "B", "C") ||
      fortyFive(p, "B", "A", "C") ||
      fortyFive(p, "C", "A", "B"),
    ok: [
      [
        pt(["A", "a", "b"], ["B", "0", "0"], ["C", "c", "0"]),
        "점 B 를 원점, 직선 BC 를 $x$축으로 옮긴 것이라 어떤 삼각형도 이렇게 놓을 수 있다.",
      ],
      [
        pt(["A", "0", "a"], ["B", "b", "0"], ["C", "c", "0"]),
        "직선 BC 를 $x$축, 점 A 에서 내린 수선을 $y$축으로 옮긴 것이라 어떤 삼각형도 이렇게 놓을 수 있다.",
      ],
      [
        pt(["A", "a", "b"], ["B", "-c", "0"], ["C", "c", "0"]),
        "변 BC 의 중점을 원점, 직선 BC 를 $x$축으로 옮긴 것이라 어떤 삼각형도 이렇게 놓을 수 있다.",
      ],
      [
        pt(["A", "0", "0"], ["B", "b", "0"], ["C", "c", "d"]),
        "점 A 를 원점, 직선 AB 를 $x$축으로 옮긴 것이라 어떤 삼각형도 이렇게 놓을 수 있다.",
      ],
    ],
    bad: [
      [
        pt(["A", "0", "a"], ["B", "-c", "0"], ["C", "c", "0"]),
        "$\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AC}}$인 이등변삼각형만 나타낸다.",
      ],
      [
        pt(["A", "0", "a"], ["B", "0", "0"], ["C", "c", "0"]),
        "$\\angle \\mathrm{B}=90^{\\circ}$인 직각삼각형만 나타낸다.",
      ],
      [
        pt(["A", "a", "a"], ["B", "0", "0"], ["C", "c", "0"]),
        "$\\angle \\mathrm{B}$가 $45^{\\circ}$나 $135^{\\circ}$인 삼각형만 나타낸다.",
      ],
      [
        pt(["A", "c", "a"], ["B", "0", "0"], ["C", "c", "0"]),
        "$\\angle \\mathrm{C}=90^{\\circ}$인 직각삼각형만 나타낸다.",
      ],
    ],
  },
  {
    key: "parallelogram",
    noun: "평행사변형",
    name: `평행사변형 $${M("ABCD")}$`,
    holds: (p) => {
      const [ab, dc] = [vec(p, "A", "B"), vec(p, "D", "C")];
      return (
        always(ab[0], dc[0]) &&
        always(ab[1], dc[1]) &&
        !always(cross(ab, vec(p, "A", "D")), E("0"))
      );
    },
    special: (p) =>
      right(p, "A", "B", "D") ||
      eqLen(p, "A", "B", "A", "D") ||
      fortyFive(p, "A", "B", "D") ||
      right(p, "B", "A", "D"),
    ok: [
      [
        pt(
          ["A", "0", "0"],
          ["B", "a", "0"],
          ["C", "a+b", "c"],
          ["D", "b", "c"],
        ),
        "점 A 를 원점, 직선 AB 를 $x$축으로 옮긴 것이라 어떤 평행사변형도 이렇게 놓을 수 있다.",
      ],
      [
        pt(
          ["A", "-a", "-b"],
          ["B", "c", "d"],
          ["C", "a", "b"],
          ["D", "-c", "-d"],
        ),
        "두 대각선의 교점을 원점으로 옮긴 것이라 어떤 평행사변형도 이렇게 놓을 수 있다.",
      ],
      [
        pt(
          ["A", "b", "c"],
          ["B", "0", "0"],
          ["C", "a", "0"],
          ["D", "a+b", "c"],
        ),
        "점 B 를 원점, 직선 BC 를 $x$축으로 옮긴 것이라 어떤 평행사변형도 이렇게 놓을 수 있다.",
      ],
      [
        pt(
          ["A", "0", "0"],
          ["B", "b", "c"],
          ["C", "a+b", "c"],
          ["D", "a", "0"],
        ),
        "점 A 를 원점, 직선 AD 를 $x$축으로 옮긴 것이라 어떤 평행사변형도 이렇게 놓을 수 있다.",
      ],
    ],
    bad: [
      [
        pt(["A", "0", "0"], ["B", "a", "0"], ["C", "a", "b"], ["D", "0", "b"]),
        "$\\angle \\mathrm{A}=90^{\\circ}$인 직사각형만 나타낸다.",
      ],
      [
        pt(
          ["A", "a", "0"],
          ["B", "0", "b"],
          ["C", "-a", "0"],
          ["D", "0", "-b"],
        ),
        "두 대각선이 수직인 마름모만 나타낸다.",
      ],
      [
        pt(
          ["A", "0", "0"],
          ["B", "a", "0"],
          ["C", "a+b", "b"],
          ["D", "b", "b"],
        ),
        "$\\angle \\mathrm{A}$가 $45^{\\circ}$나 $135^{\\circ}$인 평행사변형만 나타낸다.",
      ],
      [
        pt(["A", "0", "0"], ["B", "a", "0"], ["C", "2a", "c"], ["D", "a", "c"]),
        "대각선 BD 가 변 AB 에 수직인 평행사변형만 나타낸다.",
      ],
    ],
  },
  {
    key: "trapezoid",
    noun: "사다리꼴",
    name: `$\\overline{${M("AD")}}\\parallel\\overline{${M("BC")}}$인 사다리꼴 $${M("ABCD")}$`,
    holds: (p) =>
      always(cross(vec(p, "A", "D"), vec(p, "B", "C")), E("0")) &&
      !always(cross(vec(p, "B", "C"), vec(p, "B", "A")), E("0")),
    special: (p) =>
      eqLen(p, "A", "B", "D", "C") ||
      right(p, "B", "A", "C") ||
      right(p, "C", "B", "D") ||
      fortyFive(p, "B", "A", "C") ||
      fortyFive(p, "C", "B", "D") ||
      always(times(E("4"), sq(vec(p, "A", "D"))), sq(vec(p, "B", "C"))) ||
      eqLen(p, "A", "D", "B", "C"),
    ok: [
      [
        pt(["A", "a", "h"], ["B", "0", "0"], ["C", "c", "0"], ["D", "d", "h"]),
        "점 B 를 원점, 직선 BC 를 $x$축으로 옮긴 것이라 어떤 사다리꼴도 이렇게 놓을 수 있다.",
      ],
      [
        pt(["A", "0", "h"], ["B", "b", "0"], ["C", "c", "0"], ["D", "d", "h"]),
        "직선 BC 를 $x$축, 점 A 에서 내린 수선을 $y$축으로 옮긴 것이라 어떤 사다리꼴도 이렇게 놓을 수 있다.",
      ],
      [
        pt(["A", "0", "0"], ["B", "b", "h"], ["C", "c", "h"], ["D", "d", "0"]),
        "점 A 를 원점, 직선 AD 를 $x$축으로 옮긴 것이라 어떤 사다리꼴도 이렇게 놓을 수 있다.",
      ],
      [
        pt(["A", "a", "h"], ["B", "-c", "0"], ["C", "c", "0"], ["D", "d", "h"]),
        "변 BC 의 중점을 원점, 직선 BC 를 $x$축으로 옮긴 것이라 어떤 사다리꼴도 이렇게 놓을 수 있다.",
      ],
    ],
    bad: [
      [
        pt(
          ["A", "-a", "h"],
          ["B", "-c", "0"],
          ["C", "c", "0"],
          ["D", "a", "h"],
        ),
        "$\\overline{\\mathrm{AB}}=\\overline{\\mathrm{DC}}$인 등변사다리꼴만 나타낸다.",
      ],
      [
        pt(["A", "0", "h"], ["B", "0", "0"], ["C", "c", "0"], ["D", "d", "h"]),
        "$\\angle \\mathrm{B}=90^{\\circ}$인 사다리꼴만 나타낸다.",
      ],
      [
        pt(["A", "h", "h"], ["B", "0", "0"], ["C", "c", "0"], ["D", "d", "h"]),
        "$\\angle \\mathrm{B}$가 $45^{\\circ}$나 $135^{\\circ}$인 사다리꼴만 나타낸다.",
      ],
      [
        pt(
          ["A", "a", "h"],
          ["B", "0", "0"],
          ["C", "2c", "0"],
          ["D", "a+c", "h"],
        ),
        "$\\overline{\\mathrm{BC}}=2\\overline{\\mathrm{AD}}$인 사다리꼴만 나타낸다.",
      ],
    ],
  },
];

/** 보기의 글에서 꼭짓점의 좌표를 문자식으로 읽는다 */
function readPts(text: string): Pts {
  const out: Record<string, Pt> = {};
  for (const m of text.matchAll(/\\mathrm\{([A-D])\}\(([^,()]+), ([^,()]+)\)/g))
    out[m[1]!] = [E(m[2]!), E(m[3]!)];
  return out;
}

/** 인쇄된 도형과 보기로 일반성을 잃는(form 0) · 잃지 않는(form 1) 보기를 찾는다 */
function pick(at: number, choices: readonly string[], form: number) {
  const fig = FIGS[at];
  need(!!fig, "도형을 읽을 수 없습니다.");
  const marks = choices.map((c) => {
    const p = readPts(c);
    need(Object.keys(p).length === (fig!.key === "triangle" ? 3 : 4), "꼭짓점");
    need(fig!.holds(p), "보기의 점이 그 도형을 이루지 않습니다.");
    return fig!.special(p);
  });
  const hit = choices.filter((_, i) => marks[i] === (form === 0));
  need(hit.length === 1, "알맞은 보기가 하나가 아닙니다.");
  return hit[0]!;
}

const PROMPT = (fig: number, form: number) =>
  `${FIGS[fig]!.name}의 성질을 좌표평면 위에서 보이려고 꼭짓점의 좌표를 다음과 같이 정할 때, 일반성을 ${form === 0 ? "잃는" : "잃지 않는"} 것은? (단, 문자는 꼭짓점이 그 도형을 이루도록 정한 실수이다.)`;

/** 도형 · 묻는 것(0 = 잃는 것, 1 = 잃지 않는 것) */
type A = [fig: number, form: number];

const build = (fig: number, form: number) => {
  const f = FIGS[fig]!;
  const k = (fig + form) % 4;
  return form === 0
    ? { answer: f.bad[k]!, wrong: f.ok.map(([w, y]) => [w, lab(y)] as const) }
    : {
        answer: [f.ok[k]![0], lab(f.ok[k]![1])] as const,
        wrong: f.bad.map(([w, y]) => [w, lab(y)] as const),
      };
};

export const coordGeneral = spec<A>({
  key: "coordinate-placement-generality",
  format: "객관식",
  difficulty: "응용",
  title: "일반성을 잃는 좌표 잡기 고르기",
  ability: "reasoning",
  plan: "보기마다 문자를 어떻게 바꾸어도 늘 성립하는 관계(두 변이 같다 · 한 각이 직각이나 45° 다 · 두 변의 비가 정해진다)가 있는지 본다 — 그런 관계가 없으면 평행이동과 회전으로 늘 만들 수 있는 배치다.",
  why: "점을 축 위나 원점에 두는 것은 평행이동과 회전으로 늘 할 수 있다 — 특수한 도형을 가정한 것은 문자 사이에 관계를 미리 정해 둔 배치뿐이다.",
  concepts: [1],
  pre: [],
  bundle: "P",
  prompt: [0, 1, 2].flatMap((fig) => [PROMPT(fig, 0), PROMPT(fig, 1)]),
  args: [],
  more: {
    domain:
      "삼각형 · 평행사변형 · 사다리꼴, 일반성을 잃는 것 · 잃지 않는 것을 묻는 두 꼴(도형과 꼴마다 하나)",
    when: "보기 다섯 가운데 일반성을 잃는(잃지 않는) 것이 꼭 하나이고, 보기마다 까닭이 하나다.",
    branch: "잃는 것 / 잃지 않는 것",
    load: "꼭짓점 넷 이하",
    each: () =>
      [0, 1, 2].flatMap((fig) => [0, 1].map((form): A => [fig, form])),
    test: (fig, form) => {
      const t = build(fig, form);
      const choices = [t.answer[0], ...t.wrong.map(([w]) => w)];
      if (new Set(choices).size !== 5) return "보기가 겹침";
      try {
        if (pick(fig, choices, form) !== t.answer[0]) return "검산과 다름";
      } catch {
        return "검산이 던짐";
      }
      return false;
    },
    twin: (...a) => a.join("|"),
    same: (fig, form) => [`h2f9:cg:${fig}|${form}`],
    count: 6,
    // 보기마다 적은 까닭을 좌표로 다시 따라간다 — 늘 되는 배치는 특수한 관계가 없고, 잃는 배치는 그 관계가 늘 성립한다.
    audit: (fig) => {
      const f = FIGS[fig]!;
      for (const [text] of f.ok)
        if (!f.holds(readPts(text)) || f.special(readPts(text)))
          return `늘 되는 배치가 특수함: ${text}`;
      for (const [text] of f.bad)
        if (!f.holds(readPts(text)) || !f.special(readPts(text)))
          return `잃는 배치에 특수한 관계가 없음: ${text}`;
      return false;
    },
  },
  make(fig, form) {
    const f = FIGS[fig]!;
    const t = build(fig, form);
    return {
      branch: form === 0 ? "잃는 것" : "잃지 않는 것",
      form: fig * 2 + form,
      slots: [],
      answer: t.answer[0],
      steps:
        form === 0
          ? [
              `${t.answer[0]}은 문자를 어떻게 바꾸어도 ${t.answer[1].replace(/만 나타낸다\.$/, "")}만 된다.`,
              `나머지 넷은 평행이동과 회전으로 어떤 ${f.noun}도 그렇게 놓을 수 있다.`,
              `따라서 일반성을 잃는 것은 ${t.answer[0]}이다.`,
            ]
          : [
              `${t.answer[0]}은 ${t.answer[1]}`,
              `나머지 넷은 문자 사이에 관계가 미리 정해져 있어 특수한 도형만 나타낸다.`,
              `따라서 일반성을 잃지 않는 것은 ${t.answer[0]}이다.`,
            ],
      wrong: t.wrong.map(([w, why]) => [w, why] as const),
    };
  },
  check(slots, form, choices) {
    // 보기의 좌표를 문자식으로 읽어 도형이 되는지 보고, 특수한 관계가 늘 성립하는지를 식의 같음으로 가린다.
    void slots;
    return res(pick(Math.floor(form / 2), choices, form % 2));
  },
});
