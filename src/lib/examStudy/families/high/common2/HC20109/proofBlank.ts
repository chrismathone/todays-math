/**
 * 기본 · 객관식 — 좌표를 잡아 도형의 등식을 보이는 과정의 빈칸 (가) · (나) · (다)를 한 벌로 고르기(설계 9-2 · 9-5 · 9-11 · 9-12 를 합침).
 * 총괄(2026-12-25): 같은 등식의 증명은 좌표나 빈칸의 자리만 바꾸어도 같은 문항이다 — 그래서 등식 하나에 문항 하나다.
 * 결정적인 판단: 잡은 좌표로 두 점 사이의 거리의 제곱을 계산해 양변을 따로 나타낸다. 빈칸은 모두 계산해야 채워지는 칸만 둔다
 * (앞뒤 줄을 보고 채워지는 칸 · 결론의 수를 옮겨 적는 칸은 두지 않는다).
 * 오답(한 벌마다 한 칸 또는 두 칸이 틀림): 두 칸을 맞바꿈 · 거리의 제곱에서 한 좌표의 차만 제곱 · 좌표의 부호를 바꾸어 뺌 ·
 * 다른 꼭짓점을 씀.
 * 검산은 발문에 찍힌 점의 좌표를 다시 읽어, 빈칸이 뜻하는 거리의 제곱(의 합)을 계산하고 보기의 세 식과 하나하나 견준다.
 */
import {
  E,
  minus,
  n,
  need,
  plus,
  put,
  res,
  same,
  times,
  type Sum,
} from "../../check";
import { spec } from "../../spec";
import {
  apply,
  d2 as dd,
  editFault,
  majorityWins,
  sq,
  type Edit,
  type Pt,
} from "./blanks";

const LABEL = ["(가)", "(나)", "(다)"];
type Pts = Record<string, readonly [Sum, Sum]>;
/** 두 점 사이의 거리의 제곱 */
const d2 = (p: Pts, u: string, v: string): Sum => {
  const [a, b] = [p[u]!, p[v]!];
  const dx = minus(a[0], b[0]);
  const dy = minus(a[1], b[1]);
  return plus(times(dx, dx), times(dy, dy));
};
type Thm = {
  key: string;
  /** 성립함을 보일 등식과 도형 */
  head: string;
  /** 좌표를 잡는 말(점의 좌표는 칸 @ 하나) */
  setup: string;
  coords: string;
  /** 과정의 줄 — (가) · (나) · (다)가 든다 */
  body: string;
  /** 빈칸이 뜻하는 값(찍힌 좌표로) */
  truth: (p: Pts) => [Sum, Sum, Sum];
  answer: readonly [string, string, string];
  /** 오류(함수로 다시 셈한다)와 오답 넷 — 오답마다 오류의 묶음 */
  edits: readonly Edit[];
  combos: readonly (readonly number[])[];
  steps: readonly string[];
};
/** 세 수선: 점 B · C 에서 내린 수선의 «ay=» 오른쪽과 x=0 일 때의 값 */
function alts(p: Pts): [Sum, Sum, Sum] {
  const [A, B, C] = [p.A!, p.B!, p.C!];
  const X = E("x");
  // 점 P 를 지나고 직선 QR 에 수직인 직선: (x − Px)(Rx − Qx) + (y − Py)(Ry − Qy) = 0 을 y(Ay − ·) 에 대하여 푼다
  const alt = (P: Pt, Q: Pt, R: Pt) =>
    plus(
      times(minus(X, P[0]), minus(R[0], Q[0])),
      times(P[1], minus(Q[1], R[1])),
    );
  const fromB = alt(B, A, C);
  return [fromB, put(fromB, "x", 0), alt(C, A, B)];
}
const neg = (v: Sum) => times(v, n(-1));
const THMS: readonly Thm[] = [
  {
    key: "median",
    head: "삼각형 $\\mathrm{ABC}$에서 변 $\\overline{\\mathrm{BC}}$의 중점을 $\\mathrm{M}$이라 할 때, $\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{AC}}^{2}=2(\\overline{\\mathrm{AM}}^{2}+\\overline{\\mathrm{BM}}^{2})$이 성립함을 보이는 과정이다.",
    setup:
      "직선 $\\overleftrightarrow{\\mathrm{BC}}$를 $x$축, 점 $\\mathrm{M}$을 지나고 직선 $\\overleftrightarrow{\\mathrm{BC}}$에 수직인 직선을 $y$축으로 잡아",
    coords:
      "\\mathrm{A}(a, b), \\mathrm{B}(-c, 0), \\mathrm{C}(c, 0), \\mathrm{M}(0, 0)",
    body: "$\\overline{\\mathrm{AB}}^{2}=$ (가), $\\overline{\\mathrm{AC}}^{2}=$ (나)\n$\\overline{\\mathrm{AM}}^{2}+\\overline{\\mathrm{BM}}^{2}=$ (다)\n이므로 (가)$+$(나)$=2\\times$(다)",
    truth: (p) => [
      d2(p, "A", "B"),
      d2(p, "A", "C"),
      plus(d2(p, "A", "M"), d2(p, "B", "M")),
    ],
    answer: ["(a+c)^{2}+b^{2}", "(a-c)^{2}+b^{2}", "a^{2}+b^{2}+c^{2}"],
    edits: [
      {
        set: [
          [
            2,
            "a^{2}+b^{2}+4c^{2}",
            (p) => plus(dd(p.A!, p.M!), dd(p.B!, p.C!)),
          ],
        ],
        why: "$\\overline{\\mathrm{BM}}^{2}$ 대신 $\\overline{\\mathrm{BC}}^{2}$$=4c^{2}$을 더했다.",
      },
      {
        set: [[0, "(a-c)^{2}+b^{2}", (p) => dd(p.A!, [neg(p.B![0]), p.B![1]])]],
        why: "$\\overline{\\mathrm{AB}}^{2}$을 구할 때 점 $\\mathrm{B}$의 $x$좌표 $-c$의 부호를 놓쳤다.",
      },
      {
        set: [[1, "(a-c)^{2}", (p) => sq(minus(p.A![0], p.C![0]))]],
        why: "$\\overline{\\mathrm{AC}}^{2}$에서 $x$좌표의 차만 제곱했다.",
      },
      {
        set: [[1, "(a+c)^{2}+b^{2}", (p) => dd(p.A!, [neg(p.C![0]), p.C![1]])]],
        why: "$\\overline{\\mathrm{AC}}^{2}$을 구할 때 점 $\\mathrm{C}$의 $x$좌표의 부호를 바꾸었다.",
      },
      {
        set: [[2, "a^{2}+b^{2}", (p) => dd(p.A!, p.M!)]],
        why: "$\\overline{\\mathrm{BM}}^{2}$을 빠뜨렸다.",
      },
    ],
    combos: [[0, 1], [0, 2], [0, 3], [4]],
    steps: [
      "$\\overline{\\mathrm{AB}}^{2}=(a+c)^{2}+b^{2}$, $\\overline{\\mathrm{AC}}^{2}=(a-c)^{2}+b^{2}$이다.",
      "$\\overline{\\mathrm{AM}}^{2}=a^{2}+b^{2}$, $\\overline{\\mathrm{BM}}^{2}=c^{2}$이므로 $\\overline{\\mathrm{AM}}^{2}+\\overline{\\mathrm{BM}}^{2}=a^{2}+b^{2}+c^{2}$이다.",
      "(가)$+$(나)$=2a^{2}+2b^{2}+2c^{2}=2(a^{2}+b^{2}+c^{2})$이다.",
    ],
  },
  {
    key: "parallelogram",
    head: "평행사변형 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AC}}^{2}+\\overline{\\mathrm{BD}}^{2}=2(\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{AD}}^{2})$이 성립함을 보이는 과정이다.",
    setup:
      "점 $\\mathrm{A}$를 원점, 직선 $\\overleftrightarrow{\\mathrm{AB}}$를 $x$축으로 잡아",
    coords:
      "\\mathrm{A}(0, 0), \\mathrm{B}(a, 0), \\mathrm{C}(a+b, c), \\mathrm{D}(b, c)",
    body: "$\\overline{\\mathrm{AC}}^{2}=$ (가), $\\overline{\\mathrm{BD}}^{2}=$ (나)\n$\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{AD}}^{2}=$ (다)\n이므로 (가)$+$(나)$=2\\times$(다)",
    truth: (p) => [
      d2(p, "A", "C"),
      d2(p, "B", "D"),
      plus(d2(p, "A", "B"), d2(p, "A", "D")),
    ],
    answer: ["(a+b)^{2}+c^{2}", "(a-b)^{2}+c^{2}", "a^{2}+b^{2}+c^{2}"],
    edits: [
      {
        set: [[1, "(a-b)^{2}", (p) => sq(minus(p.B![0], p.D![0]))]],
        why: "$\\overline{\\mathrm{BD}}^{2}$에서 $x$좌표의 차만 제곱했다.",
      },
      {
        set: [[0, "a^{2}+c^{2}", (p) => dd(p.A!, [p.B![0], p.C![1]])]],
        why: "점 $\\mathrm{C}$를 $(a, c)$로 보았다.",
      },
      {
        set: [
          [
            2,
            "a^{2}+c^{2}",
            (p) => plus(dd(p.A!, p.B!), sq(minus(p.D![1], p.A![1]))),
          ],
        ],
        why: "$\\overline{\\mathrm{AD}}^{2}$을 $c^{2}$으로 보았다.",
      },
      {
        set: [[0, "(a+b)^{2}", (p) => sq(minus(p.C![0], p.A![0]))]],
        why: "$\\overline{\\mathrm{AC}}^{2}$에서 $x$좌표의 차만 제곱했다.",
      },
      {
        set: [
          [
            2,
            "2a^{2}+2b^{2}+2c^{2}",
            (p) => times(n(2), plus(dd(p.A!, p.B!), dd(p.A!, p.D!))),
          ],
        ],
        why: "(다)에 $2(\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{AD}}^{2})$을 적었다.",
      },
    ],
    combos: [[0, 1], [0, 2], [0, 3], [4]],
    steps: [
      "$\\overline{\\mathrm{AC}}^{2}=(a+b)^{2}+c^{2}$, $\\overline{\\mathrm{BD}}^{2}=(b-a)^{2}+c^{2}=(a-b)^{2}+c^{2}$이다.",
      "$\\overline{\\mathrm{AB}}^{2}=a^{2}$, $\\overline{\\mathrm{AD}}^{2}=b^{2}+c^{2}$이므로 $\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{AD}}^{2}=a^{2}+b^{2}+c^{2}$이다.",
      "(가)$+$(나)$=2a^{2}+2b^{2}+2c^{2}=2(a^{2}+b^{2}+c^{2})$이다.",
    ],
  },
  {
    key: "rectangle",
    head: "직사각형 $\\mathrm{ABCD}$와 한 점 $\\mathrm{P}$에 대하여 $\\overline{\\mathrm{PA}}^{2}+\\overline{\\mathrm{PC}}^{2}=\\overline{\\mathrm{PB}}^{2}+\\overline{\\mathrm{PD}}^{2}$이 성립함을 보이는 과정이다.",
    setup:
      "점 $\\mathrm{A}$를 원점, 직선 $\\overleftrightarrow{\\mathrm{AB}}$를 $x$축, 직선 $\\overleftrightarrow{\\mathrm{AD}}$를 $y$축으로 잡아",
    coords:
      "\\mathrm{A}(0, 0), \\mathrm{B}(a, 0), \\mathrm{C}(a, b), \\mathrm{D}(0, b), \\mathrm{P}(x, y)",
    body: "$\\overline{\\mathrm{PA}}^{2}+\\overline{\\mathrm{PC}}^{2}=$ (가)\n$\\overline{\\mathrm{PB}}^{2}=$ (나), $\\overline{\\mathrm{PD}}^{2}=$ (다)\n이므로 (가)$=$(나)$+$(다)",
    truth: (p) => [
      plus(d2(p, "P", "A"), d2(p, "P", "C")),
      d2(p, "P", "B"),
      d2(p, "P", "D"),
    ],
    answer: [
      "x^{2}+y^{2}+(x-a)^{2}+(y-b)^{2}",
      "(x-a)^{2}+y^{2}",
      "x^{2}+(y-b)^{2}",
    ],
    edits: [
      {
        set: [[1, "(x-a)^{2}", (p) => sq(minus(p.P![0], p.B![0]))]],
        why: "$\\overline{\\mathrm{PB}}^{2}$에서 $x$좌표의 차만 제곱했다.",
      },
      {
        set: [
          [
            0,
            "x^{2}+y^{2}+(x+a)^{2}+(y+b)^{2}",
            (p) => plus(dd(p.P!, p.A!), dd(p.P!, [neg(p.C![0]), neg(p.C![1])])),
          ],
        ],
        why: "$\\overline{\\mathrm{PC}}^{2}$에서 좌표를 빼지 않고 더했다.",
      },
      {
        set: [[2, "(x-a)^{2}+(y-b)^{2}", (p) => dd(p.P!, p.C!)]],
        why: "$\\overline{\\mathrm{PD}}^{2}$을 구할 때 점 $\\mathrm{D}$ 대신 점 $\\mathrm{C}$를 썼다.",
      },
      {
        set: [[2, "(y-b)^{2}", (p) => sq(minus(p.P![1], p.D![1]))]],
        why: "$\\overline{\\mathrm{PD}}^{2}$에서 $y$좌표의 차만 제곱했다.",
      },
      {
        set: [
          [
            0,
            "x^{2}+y^{2}+(x-a)^{2}",
            (p) => plus(dd(p.P!, p.A!), sq(minus(p.P![0], p.C![0]))),
          ],
        ],
        why: "$\\overline{\\mathrm{PC}}^{2}$에서 $x$좌표의 차만 제곱했다.",
      },
    ],
    combos: [[0, 1], [0, 2], [0, 3], [4]],
    steps: [
      "$\\overline{\\mathrm{PA}}^{2}=x^{2}+y^{2}$, $\\overline{\\mathrm{PC}}^{2}=(x-a)^{2}+(y-b)^{2}$이다.",
      "$\\overline{\\mathrm{PB}}^{2}=(x-a)^{2}+y^{2}$, $\\overline{\\mathrm{PD}}^{2}=x^{2}+(y-b)^{2}$이다.",
      "두 쪽 모두 $x^{2}+y^{2}$, $(x-a)^{2}$, $(y-b)^{2}$을 하나씩 더한 것이므로 같다.",
    ],
  },
  {
    key: "perp-diagonals",
    head: "두 대각선이 서로 수직인 사각형 $\\mathrm{ABCD}$에서 $\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{CD}}^{2}=\\overline{\\mathrm{AD}}^{2}+\\overline{\\mathrm{BC}}^{2}$이 성립함을 보이는 과정이다.",
    setup:
      "두 대각선의 교점을 원점, 직선 $\\overleftrightarrow{\\mathrm{AC}}$를 $x$축, 직선 $\\overleftrightarrow{\\mathrm{BD}}$를 $y$축으로 잡아",
    coords:
      "\\mathrm{A}(a, 0), \\mathrm{B}(0, b), \\mathrm{C}(c, 0), \\mathrm{D}(0, d)",
    body: "$\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{CD}}^{2}=$ (가)\n$\\overline{\\mathrm{AD}}^{2}=$ (나), $\\overline{\\mathrm{BC}}^{2}=$ (다)\n이므로 (가)$=$(나)$+$(다)",
    truth: (p) => [
      plus(d2(p, "A", "B"), d2(p, "C", "D")),
      d2(p, "A", "D"),
      d2(p, "B", "C"),
    ],
    answer: ["a^{2}+b^{2}+c^{2}+d^{2}", "a^{2}+d^{2}", "b^{2}+c^{2}"],
    edits: [
      {
        set: [[1, "(a-d)^{2}", (p) => sq(minus(p.A![0], p.D![1]))]],
        why: "$\\overline{\\mathrm{AD}}^{2}$을 $a$와 $d$의 차의 제곱으로 보았다.",
      },
      {
        set: [
          [
            0,
            "(a-b)^{2}+(c-d)^{2}",
            (p) =>
              plus(sq(minus(p.A![0], p.B![1])), sq(minus(p.C![0], p.D![1]))),
          ],
        ],
        why: "$\\overline{\\mathrm{AB}}^{2}$, $\\overline{\\mathrm{CD}}^{2}$을 두 수의 차의 제곱으로 보았다.",
      },
      {
        set: [[2, "(b-c)^{2}", (p) => sq(minus(p.B![1], p.C![0]))]],
        why: "$\\overline{\\mathrm{BC}}^{2}$을 $b$와 $c$의 차의 제곱으로 보았다.",
      },
      {
        set: [[2, "c^{2}+d^{2}", (p) => dd(p.C!, p.D!)]],
        why: "(다)에 $\\overline{\\mathrm{CD}}^{2}$을 적었다.",
      },
      {
        set: [[1, "a^{2}+b^{2}", (p) => dd(p.A!, p.B!)]],
        why: "(나)에 $\\overline{\\mathrm{AB}}^{2}$을 적었다.",
      },
    ],
    combos: [[0, 1], [0, 2], [0, 3], [4]],
    steps: [
      "$\\overline{\\mathrm{AB}}^{2}=a^{2}+b^{2}$, $\\overline{\\mathrm{CD}}^{2}=c^{2}+d^{2}$이므로 (가)는 $a^{2}+b^{2}+c^{2}+d^{2}$이다.",
      "$\\overline{\\mathrm{AD}}^{2}=a^{2}+d^{2}$, $\\overline{\\mathrm{BC}}^{2}=b^{2}+c^{2}$이다.",
      "(나)$+$(다)$=a^{2}+b^{2}+c^{2}+d^{2}$이므로 두 쪽이 같다.",
    ],
  },
  {
    key: "one-two",
    head: "삼각형 $\\mathrm{ABC}$에서 변 $\\overline{\\mathrm{BC}}$를 $1:2$로 내분하는 점을 $\\mathrm{D}$라 할 때, $2\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{AC}}^{2}=3(\\overline{\\mathrm{AD}}^{2}+2\\overline{\\mathrm{BD}}^{2})$이 성립함을 보이는 과정이다.",
    setup:
      "점 $\\mathrm{B}$를 원점, 직선 $\\overleftrightarrow{\\mathrm{BC}}$를 $x$축으로 잡아",
    coords:
      "\\mathrm{A}(a, b), \\mathrm{B}(0, 0), \\mathrm{C}(3c, 0), \\mathrm{D}(c, 0)",
    body: "$\\overline{\\mathrm{AB}}^{2}=$ (가), $\\overline{\\mathrm{AC}}^{2}=$ (나), $\\overline{\\mathrm{AD}}^{2}=$ (다)\n$\\overline{\\mathrm{BD}}^{2}=c^{2}$이므로 $2\\times$(가)$+$(나)$-3\\times$(다)$=6c^{2}=6\\overline{\\mathrm{BD}}^{2}$",
    truth: (p) => [d2(p, "A", "B"), d2(p, "A", "C"), d2(p, "A", "D")],
    answer: ["a^{2}+b^{2}", "(a-3c)^{2}+b^{2}", "(a-c)^{2}+b^{2}"],
    edits: [
      {
        set: [
          [
            1,
            "(a-2c)^{2}+b^{2}",
            (p) => dd(p.A!, [times(n(2), p.D![0]), p.D![1]]),
          ],
        ],
        why: "$\\overline{\\mathrm{DC}}$$=2c$로 보아 점 $\\mathrm{C}$를 $(2c, 0)$에 두었다.",
      },
      {
        set: [[2, "(a+c)^{2}+b^{2}", (p) => dd(p.A!, [neg(p.D![0]), p.D![1]])]],
        why: "$\\overline{\\mathrm{AD}}^{2}$에서 좌표를 빼지 않고 더했다.",
      },
      {
        set: [[2, "(a-c)^{2}", (p) => sq(minus(p.A![0], p.D![0]))]],
        why: "$\\overline{\\mathrm{AD}}^{2}$에서 $x$좌표의 차만 제곱했다.",
      },
      {
        set: [[0, "a^{2}", (p) => sq(minus(p.A![0], p.B![0]))]],
        why: "$\\overline{\\mathrm{AB}}^{2}$에서 $x$좌표만 제곱했다.",
      },
      {
        set: [[1, "(a-3c)^{2}", (p) => sq(minus(p.A![0], p.C![0]))]],
        why: "$\\overline{\\mathrm{AC}}^{2}$에서 $x$좌표의 차만 제곱했다.",
      },
    ],
    combos: [[0, 1], [0, 2], [0, 3], [4]],
    steps: [
      "$\\overline{\\mathrm{AB}}^{2}=a^{2}+b^{2}$, $\\overline{\\mathrm{AC}}^{2}=(a-3c)^{2}+b^{2}$, $\\overline{\\mathrm{AD}}^{2}=(a-c)^{2}+b^{2}$이다.",
      "$2\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{AC}}^{2}=3a^{2}+3b^{2}-6ac+9c^{2}$, $3\\overline{\\mathrm{AD}}^{2}=3a^{2}+3b^{2}-6ac+3c^{2}$이다.",
      "두 식의 차는 $6c^{2}=6\\overline{\\mathrm{BD}}^{2}$이므로 $2\\overline{\\mathrm{AB}}^{2}+\\overline{\\mathrm{AC}}^{2}=3(\\overline{\\mathrm{AD}}^{2}+2\\overline{\\mathrm{BD}}^{2})$이다.",
    ],
  },
  {
    key: "rhombus",
    head: "마름모 $\\mathrm{ABCD}$의 두 대각선이 서로 수직임을 보이는 과정이다.",
    setup:
      "점 $\\mathrm{A}$를 원점, 직선 $\\overleftrightarrow{\\mathrm{AB}}$를 $x$축으로 잡아",
    coords:
      "\\mathrm{A}(0, 0), \\mathrm{B}(a, 0), \\mathrm{C}(a+b, c), \\mathrm{D}(b, c)",
    body: "$\\overline{\\mathrm{AB}}^{2}=a^{2}$, $\\overline{\\mathrm{AD}}^{2}=$ (가)이고 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AD}}$이므로 $a^{2}=$ (가)\n두 대각선 $\\overline{\\mathrm{AC}}$, $\\overline{\\mathrm{BD}}$의 기울기의 곱을 분수로 나타내면\n분모는 $(a+b)(b-a)=$ (나), 분자는 (다)\n$a^{2}=$ (가)를 넣으면 (나)$=-$(다)이므로 두 대각선의 기울기의 곱은 $-1$",
    truth: (p) => {
      const [A, B, C, D] = [p.A!, p.B!, p.C!, p.D!];
      // 두 대각선의 가로 차의 곱과 세로 차의 곱(기울기의 곱의 분모와 분자)
      return [
        d2(p, "A", "D"),
        times(minus(C[0], A[0]), minus(D[0], B[0])),
        times(minus(C[1], A[1]), minus(D[1], B[1])),
      ];
    },
    answer: ["b^{2}+c^{2}", "b^{2}-a^{2}", "c^{2}"],
    edits: [
      {
        set: [
          [
            1,
            "a^{2}-b^{2}",
            (p) => times(minus(p.C![0], p.A![0]), minus(p.B![0], p.D![0])),
          ],
        ],
        why: "$(a+b)(b-a)$를 $a^{2}-b^{2}$으로 전개했다.",
      },
      {
        set: [[0, "(a-b)^{2}+c^{2}", (p) => dd(p.B!, p.D!)]],
        why: "$\\overline{\\mathrm{AD}}^{2}$ 대신 $\\overline{\\mathrm{BD}}^{2}$을 구했다.",
      },
      {
        set: [
          [
            2,
            "-c^{2}",
            (p) => times(minus(p.C![1], p.A![1]), minus(p.B![1], p.D![1])),
          ],
        ],
        why: "직선 $\\overleftrightarrow{\\mathrm{BD}}$의 세로 차를 $0-c$로 보아 분자의 부호가 바뀌었다.",
      },
      {
        set: [[0, "a^{2}+c^{2}", (p) => dd(p.A!, [p.B![0], p.D![1]])]],
        why: "점 $\\mathrm{D}$를 $(a, c)$로 보았다.",
      },
      {
        set: [[0, "b^{2}", (p) => sq(minus(p.D![0], p.A![0]))]],
        why: "$\\overline{\\mathrm{AD}}^{2}$에서 $x$좌표의 차만 제곱했다.",
      },
    ],
    combos: [[0, 1], [0, 2], [0, 3], [4]],
    steps: [
      "$\\overline{\\mathrm{AD}}^{2}=b^{2}+c^{2}$이고 $\\overline{\\mathrm{AB}}=\\overline{\\mathrm{AD}}$이므로 $a^{2}=b^{2}+c^{2}$이다. 이때 $c\\neq0$이므로 $b\\neq\\pm a$이고, 두 대각선은 $y$축과 평행하지 않다.",
      "두 대각선의 기울기는 $\\dfrac{c}{a+b}$, $\\dfrac{c}{b-a}$이므로 곱의 분모는 $(a+b)(b-a)=b^{2}-a^{2}$, 분자는 $c^{2}$이다.",
      "$b^{2}-a^{2}=b^{2}-(b^{2}+c^{2})=-c^{2}$이므로 기울기의 곱은 $\\dfrac{c^{2}}{-c^{2}}=-1$이다.",
    ],
  },
  {
    key: "altitudes",
    head: "삼각형 $\\mathrm{ABC}$의 세 꼭짓점에서 마주 보는 변 또는 그 연장선에 내린 세 수선이 한 점에서 만남을 보이는 과정이다.",
    setup:
      "직선 $\\overleftrightarrow{\\mathrm{BC}}$를 $x$축, 점 $\\mathrm{A}$에서 내린 수선을 $y$축으로 잡아",
    coords: "\\mathrm{A}(0, a), \\mathrm{B}(b, 0), \\mathrm{C}(c, 0)",
    body: "(단, $b\\neq0$, $c\\neq0$)\n점 $\\mathrm{B}$에서 내린 수선은 직선 $\\overleftrightarrow{\\mathrm{AC}}$에 수직이므로 그 방정식은 $ay=$ (가)\n이 수선과 $y$축의 교점의 $y$좌표를 $k$라 하면 $ak=$ (나)\n점 $\\mathrm{C}$에서 내린 수선의 방정식은 $ay=$ (다)이고, $x=0$을 넣으면 $ay=$ (나)이므로 세 수선은 한 점에서 만난다.",
    truth: (p) => alts(p),
    answer: ["c(x-b)", "-bc", "b(x-c)"],
    edits: [
      {
        set: [[1, "bc", (p) => neg(alts(p)[1])]],
        why: "$x=0$을 넣을 때 $-b$의 부호를 놓쳤다.",
      },
      {
        set: [[0, "-c(x-b)", (p) => neg(alts(p)[0])]],
        why: "점 $\\mathrm{B}$에서 내린 수선의 기울기를 직선 $\\overleftrightarrow{\\mathrm{AC}}$의 기울기의 역수로 보았다(곱이 $1$).",
      },
      {
        set: [[2, "b(x+c)", (p) => times(p.B![0], plus(E("x"), p.C![0]))]],
        why: "점 $\\mathrm{C}$에서 내린 수선의 방정식에서 $x$좌표 $c$를 빼지 않고 더했다.",
      },
      {
        set: [[2, "c(x-b)", (p) => alts(p)[0]]],
        why: "(다)에 점 $\\mathrm{B}$에서 내린 수선을 다시 적었다.",
      },
      {
        set: [[0, "b(x-c)", (p) => alts(p)[2]]],
        why: "점 $\\mathrm{B}$와 $\\mathrm{C}$에서 내린 수선을 맞바꾸어 (가)에 적었다.",
      },
    ],
    combos: [[0, 1], [0, 2], [0, 3], [4]],
    steps: [
      "$b=0$ 또는 $c=0$이면 직각삼각형이고, 세 수선은 직각인 꼭짓점에서 만난다. 아래는 $b\\neq0$, $c\\neq0$일 때이다.",
      "직선 $\\overleftrightarrow{\\mathrm{AC}}$의 기울기는 $-\\dfrac{a}{c}$이므로 점 $\\mathrm{B}$에서 내린 수선은 $y=\\dfrac{c}{a}(x-b)$, 곧 $ay=c(x-b)$이다.",
      "$x=0$을 넣으면 $ak=-bc$이다.",
      "직선 $\\overleftrightarrow{\\mathrm{AB}}$의 기울기는 $-\\dfrac{a}{b}$이므로 점 $\\mathrm{C}$에서 내린 수선은 $ay=b(x-c)$이고, $x=0$을 넣으면 $ay=-bc$로 같은 점을 지난다.",
    ],
  },
];
/** 오류 묶음으로 지은 오답 넷 */
const wrongs = (t: Thm) => t.combos.map((c) => apply(t.answer, t.edits, c));
const triple = (t: readonly string[]) =>
  t.map((e, i) => `${LABEL[i]} $${e}$`).join(", ");
const PROMPT = THMS.map(
  (t) =>
    `다음은 ${t.head}\n\n${t.setup} 각 점의 좌표를 다음과 같이 놓는다.\n$@$\n${t.body}\n\n위의 과정에서 (가), (나), (다)에 알맞은 것을 차례대로 나열한 것은?`,
);
/** 찍힌 좌표의 글에서 점을 읽는다 */
function readPoints(text: string): Pts {
  const out: Record<string, readonly [Sum, Sum]> = {};
  for (const m of text.matchAll(
    /\\mathrm\{([A-Z])\}\(([^,()]+),\s*([^,()]+)\)/g,
  ))
    out[m[1]!] = [E(m[2]!), E(m[3]!)];
  return out;
}
/** 보기의 글에서 세 칸의 식을 읽는다 */
const readTriple = (choice: string) =>
  [...choice.matchAll(/\$([^$]+)\$/g)].map((m) => E(m[1]!));
const fits = (choice: string, truth: readonly Sum[]) => {
  const t = readTriple(choice);
  return t.length === 3 && t.every((v, i) => same(v, truth[i]!));
};

type A = [at: number];
export const proofBlank = spec<A>({
  key: "coordinate-proof-blanks",
  format: "객관식",
  difficulty: "기본",
  title: "좌표를 잡아 도형의 등식을 보이는 과정의 빈칸",
  ability: "reasoning",
  plan: "잡은 좌표로 빈칸이 뜻하는 두 점 사이의 거리의 제곱(의 합)을 하나씩 계산해, 세 칸에 알맞은 식을 고른다.",
  why: "빈칸마다 어느 두 점의 거리인지 읽고 좌표의 차를 두 번 제곱해 더해야 한다 — 맞바꾼 두 칸 · 한 좌표만 제곱한 칸을 가려야 한다.",
  concepts: [1],
  pre: [],
  bundle: "증명의 빈칸",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "중선 · 평행사변형 · 직사각형과 한 점 · 두 대각선이 수직인 사각형 · 1:2 로 내분하는 점의 등식과 마름모의 대각선 · 세 수선(성질 하나에 문항 하나)",
    when: "빈칸이 모두 계산해야 채워지고, 오답 넷이 서로 다르며 한 벌마다 한 칸 이상이 틀린다.",
    branch: "중선과 내분점 / 평행사변형과 직사각형 / 수직인 두 직선",
    load: "빈칸 셋",
    each: () => THMS.map((_, i): A => [i]),
    test: (at) => {
      const t = THMS[at]!;
      const p = readPoints(t.coords);
      const truth = t.truth(p);
      if (!fits(triple(t.answer), truth)) return "정답이 계산과 다름";
      const fault = editFault(p, truth, t.edits);
      if (fault) return fault;
      const raw = wrongs(t);
      if (
        majorityWins(
          t.answer,
          raw.map(([w]) => w),
        )
      )
        return "칸마다 가장 많은 식을 고르면 정답";
      const ws = raw.map(([w]) => triple(w));
      if (new Set([triple(t.answer), ...ws]).size !== 5) return "보기가 겹침";
      if (ws.some((w) => fits(w, truth))) return "오답이 맞는 식";
      return false;
    },
    twin: (at) => THMS[at]!.key,
    same: (at) => [`h2f9:pb:${THMS[at]!.key}`],
    count: 7,
    audit: (at) => {
      // 오답마다 그 까닭대로 다시 셈한다: 틀린 칸이 하나 이상 있고, 맞는 칸은 계산과 같다.
      const t = THMS[at]!;
      const truth = t.truth(readPoints(t.coords));
      for (const [w, why] of wrongs(t)) {
        const bad = w.map((e, i) => !same(E(e), truth[i]!));
        if (!bad.some(Boolean)) return `오답이 맞는 식: ${why}`;
      }
      return false;
    },
  },
  make(at) {
    const t = THMS[at]!;
    return {
      branch:
        t.key === "median" || t.key === "one-two"
          ? "중선과 내분점"
          : ["perp-diagonals", "rhombus", "altitudes"].includes(t.key)
            ? "수직인 두 직선"
            : "평행사변형과 직사각형",
      form: at,
      slots: [t.coords],
      answer: triple(t.answer),
      steps: [
        `${t.setup} 각 점의 좌표를 놓으면 $${t.coords}$이다.`,
        ...t.steps,
        `따라서 차례대로 ${triple(t.answer)}이다.`,
      ],
      wrong: wrongs(t).map(([w, why]) => [triple(w), why] as const),
    };
  },
  check(slots, form, choices) {
    // 찍힌 좌표를 다시 읽어 빈칸이 뜻하는 거리의 제곱을 계산하고, 보기의 세 식과 하나하나 견준다.
    const t = THMS[form]!;
    const truth = t.truth(readPoints(String(slots[0])));
    const hit = choices.filter((c) => fits(c, truth));
    need(hit.length === 1, "바른 보기가 하나가 아닙니다.");
    return res(hit[0]!);
  },
});
