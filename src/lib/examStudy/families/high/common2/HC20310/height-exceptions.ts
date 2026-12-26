import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { fromLabels, draw, read, expected } from "./graph-reading";

type Row = [
  p: number,
  q: number,
  u: number,
  v: number,
  s: number,
  quotient: number,
];
const rows: Row[] = [
  [2, 3, -2, 1, 4, 0],
  [2, -3, -2, -1, 1, 1],
  [-3, -2, -5, 3, 2, 0],
  [-3, 2, -5, -4, 3, 1],
];
const keyOf = (p: number, q: number, u: number, v: number, s: number) => {
  const parts = [Math.abs(u - p), Math.abs(v - q), Math.abs(s - p)];
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const scale = parts.reduce(g);
  return parts
    .map((n) => n / scale)
    .sort((a, b) => a - b)
    .join(":");
};

function valid(p: number, q: number, u: number, v: number, s: number) {
  const k = (u - p) * (v - q),
    w = q + k / (s - p),
    ans = w + q;
  if (!p || !q || !k || s <= 0 || p === s || u === s || !Number.isInteger(w))
    return "좌표 또는 정의역";
  const slipped = [
    q,
    w,
    v,
    q + v,
    q + (q * s) / (s - p), // 분자의 상수항을 빼먹음
    2 * v, // 표시점의 높이를 대입값과 점근선에 모두 씀
    2 * q + (v - q) / (s - p), // 가로 거리 없이 나머지를 셈
    2 * q - k / (s - p),
    2 * q + v / (s - p),
    2 * q + k / (s + p),
    w - q,
    0,
  ];
  if (slipped.includes(ans)) return "치역, 겹친 근 또는 점근선 부호 무시";
  if ([q, u, v, s, k].includes(ans) || Math.abs(w) > 8) return "수치";
  return false;
}

const front =
  "그림과 같이 유리함수 $f(x)=\\dfrac{ax+b}{x+c}$의 그래프 위에 한 점이 표시되어 있다. 좌표축을 가로지르는 두 점선은 점근선이다. ";
export const heightExceptions = spec<Row>({
  key: "height-exceptions",
  title: "그래프에서 식을 복원하여 방정식의 해를 가르는 값 찾기",
  format: "단답형",
  difficulty: "심화하",
  ability: "reasoning",
  concepts: [1, 2, 5],
  pre: [],
  plan: "점근선과 한 점으로 식을 구하고 치역에서 빠지는 값과 주어진 수에서 해가 겹치거나 제외되는 값을 찾는다.",
  why: "높이에 대응하는 해가 원래 식의 해로 남는지와 수평 점근선의 높이에서 예외가 생기는지를 함께 판단한다.",
  prompt: [
    front +
      "방정식 $(x-@)(f(x)-m)=0$의 서로 다른 실근이 하나뿐이도록 하는 실수 $m$의 값을 모두 더하시오.",
    front +
      "방정식 $\\dfrac{f(x)-m}{x-@}=0$을 만족하는 실수 $x$가 없도록 하는 실수 $m$의 값을 모두 더하시오.",
  ],
  figure: { only: "두 점근선과 한 점의 좌표" },
  args: [],
  more: {
    domain: "평행이동한 두 가지와 발문에 주어진 수 한 개",
    when: "발문에서 준 수는 정의역에 있고 표시한 점의 가로좌표와 다르다.",
    branch: "곱의 두 근이 일치 / 몫에서 분모가 0인 근 제외",
    load: "일차식으로 복원하고 두 높이를 비교",
    count: 4,
    each: () => rows,
    test: valid,
    twin: keyOf,
    same: (p, q, u, v, s) => ["level:" + keyOf(p, q, u, v, s)],
  },
  make(p, q, u, v, s, quotient) {
    const k = (u - p) * (v - q),
      w = q + k / (s - p),
      ans = q + w;
    return {
      form: quotient,
      branch: quotient ? "몫에서 분모가 0인 근 제외" : "곱의 두 근이 일치",
      slots: [s],
      answer: `$${ans}$`,
      figure: draw(p, q, k, u, v),
      steps: [
        `그림의 점근선은 $x=${p}$, $y=${q}$이다. 따라서 어떤 상수 $k$에 대하여 $f(x)=\\dfrac{k}{x${sgn(-p)}}${sgn(q)}$로 쓸 수 있다.`,
        `점 $(${u},${v})$를 대입하면 $k=(${u}${sgn(-p)})(${v}${sgn(-q)})=${k}$이다.`,
        quotient
          ? `$x=${p}$에서는 $f(x)$가 정의되지 않고 $x=${s}$에서는 분모가 $0$이므로 두 수 모두 원래 방정식의 근이 아니다. 이 두 수를 제외하면 주어진 방정식은 $f(x)=m$과 동치이다.`
          : `$x=${p}$에서는 $f(x)$가 정의되지 않으므로 원래 방정식의 근으로 셀 수 없다. $${s}\\ne ${p}$이므로 $x=${s}$는 모든 $m$에 대하여 근이다.`,
        `$m=${q}$이면 $f(x)=m$의 해가 없으므로 ${quotient ? "원래 방정식의 해도 없다." : `원래 식의 근은 $${s}$ 하나뿐이다.`}`,
        `$m\\ne ${q}$이면 $f(x)=m$의 해는 $x=${p}${k < 0 ? "-" : "+"}\\dfrac{${Math.abs(k)}}{m${sgn(-q)}}$ 하나이다. ${quotient ? "이 해가 분모를 $0$으로 만들 때에만 원래 식의 해가 없다." : "이미 구한 근과 이 해가 같을 때에만 서로 다른 실근이 하나이다."}`,
        `따라서 두 번째 값은 $m=f(${s})=${q}${sgn(w - q)}=${w}$이다. 구하는 합은 $${q}${sgn(w)}=${ans}$이다.`,
      ],
    };
  },
  check(slots, form, _choices, g, figure) {
    need(slots.length === 1 && (form === 0 || form === 1));
    const [s] = slots.map(int);
    const { p, q, u, v } = read(g, figure);
    const { a, b, c } = fromLabels({ p, q, u, v });
    need(s !== -c && s !== u);
    // (a-m)x+b-mc=0의 차수가 내려가거나 그 근이 s인 두 후보를 원식에서 확인한다.
    const hits = [a, (a * s + b) / (s + c)];
    need(hits.every(Number.isInteger) && hits[0] !== hits[1]);
    for (const m of hits) {
      const roots = new Set<number>(form ? [] : [s]);
      if (a === m) need(b !== m * c);
      else roots.add((m * c - b) / (a - m));
      roots.delete(-c);
      if (form) roots.delete(s);
      need(roots.size === (form ? 0 : 1));
    }
    return withGraph(
      res(`$${hits[0] + hits[1]}$`, [q, hits[1]]),
      expected(p, q, b - a * c, u, v),
    );
  },
});
