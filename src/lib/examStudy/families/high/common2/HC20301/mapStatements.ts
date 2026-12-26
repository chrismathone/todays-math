/**
 * 기본 · 객관식 (대응 그림) — 그림의 함수에 대한 진술 가운데 옳지 않은 것.
 * 결정적인 판단: 정의역 · 공역 · 치역을 가른다. 치역은 화살표가 닿은 공역의 원소만 모은 것이어서 공역보다 작을 수 있고,
 * 같은 원소에 닿는 화살표가 둘이면 치역의 원소의 개수가 정의역의 원소의 개수보다 적다.
 * 옳지 않은 진술은 그 혼동(치역 = 공역 · 같은 값을 두 번 셈 · 닿는 화살표를 하나만 셈 · 옆 화살표로 읽음)으로 만든다.
 * X, Y는 발문에도 적어 그림의 글자와 맞는지 검산이 본다.
 */
import { need, res } from "../../check";
import { withGraph } from "../../graph";
import { mapping, type Mapping } from "../../mapping";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { distinct, lineShape, listText, readList } from "./kit";

const FUNC = "m2-04-01-c2";
const VALUE = "m2-04-01-c3";

const XS = [
  [1, 2, 3],
  [1, 2, 3, 4],
  [-1, 0, 1, 2],
  [0, 1, 2],
];
const YS = [
  [1, 2, 3, 4],
  [2, 4, 6, 8],
  [1, 3, 5, 7, 9],
  [0, 1, 2, 3, 4],
];
/** 거짓 진술의 꼴 */
const LIES = [
  "치역을 공역으로",
  "같은 값을 두 번",
  "닿는 화살표를 하나만",
  "옆 화살표로",
] as const;
/**
 * X, Y, 상의 차례(X의 원소마다), 거짓의 꼴, 보기 고르기의 판(v).
 * v=0: a7bca7a28 의 고르기(검토를 지난 넷 — 고정표). v=1: 치역에 대한 진술(치역 · 치역의 원소의 개수 · 치역에 속하지 않는
 * 공역의 원소의 개수)을 한 문항에 둘까지 두고, 함숫값 진술로 채우며, 그림을 보지 않으면 틀릴 수 있는 번호가 셋 이상이다
 * (셋째 검토 3 — 보기만으로 답이 정해지던 1, 3, 5, 6, 7, 9).
 */
type A = [xs: number[], ys: number[], to: number[], lie: number, v: number];
/** 치역에 대한 진술(서로 답을 알려 준다) */
const rangeish = (t: string) =>
  t.startsWith("치역") || t.startsWith("공역의 원소 가운데");
const picture = (
  xs: readonly number[],
  ys: readonly number[],
  to: readonly number[],
): Mapping => ({
  sets: [
    { name: "X", items: xs.map(String) },
    { name: "Y", items: ys.map(String) },
  ],
  arrows: to.map((j, i) => [0, i, j] as const),
});

type Fn = {
  xs: number[];
  ys: number[];
  f: Map<number, number>;
  range: number[];
};
const fnOf = (m: Mapping): Fn => {
  const xs = m.sets[0].items.map(Number);
  const ys = m.sets[1].items.map(Number);
  const f = new Map<number, number>();
  xs.forEach((x, i) => {
    const out = m.arrows.filter((a) => a[0] === 0 && a[1] === i);
    need(out.length === 1, "함수가 아니다");
    f.set(x, ys[out[0][2]]);
  });
  return { xs, ys, f, range: distinct([...f.values()]) };
};
const pre = (F: Fn, y: number) => F.xs.filter((x) => F.f.get(x) === y).length;

/** 진술의 글 다섯 가지 꼴 */
const say = {
  value: (x: number, y: number) => `$f(${x})=${y}$이다.`,
  range: (vs: readonly number[]) => `치역은 $\\{${listText(vs)}\\}$이다.`,
  free: (k: number) =>
    `공역의 원소 가운데 치역에 속하지 않는 것은 $${k}$개이다.`,
  sum: (a: number, b: number, s: number) => `$f(${a})+f(${b})=${s}$이다.`,
  count: (y: number, k: number) =>
    `$f(x)=${y}$를 만족시키는 $x$는 $${k}$개이다.`,
  size: (k: number) => `치역의 원소의 개수는 $${k}$이다.`,
};
/** 인쇄된 진술을 읽어 그림의 함수로 참 · 거짓을 가린다. */
function truth(F: Fn, text: string): boolean {
  const t = text.trim();
  let m: RegExpExecArray | null;
  if ((m = /^\$f\((-?\d+)\)=(-?\d+)\$이다\.$/.exec(t)))
    return F.f.get(+m[1]) === +m[2];
  if ((m = /^치역은 \$\\\{(.*)\\\}\$이다\.$/.exec(t)))
    return listText(readList(m[1])) === listText(F.range);
  if (
    (m = /^공역의 원소 가운데 치역에 속하지 않는 것은 \$(\d+)\$개이다\.$/.exec(
      t,
    ))
  )
    return F.ys.length - F.range.length === +m[1];
  if ((m = /^\$f\((-?\d+)\)\+f\((-?\d+)\)=(-?\d+)\$이다\.$/.exec(t)))
    return F.f.get(+m[1])! + F.f.get(+m[2])! === +m[3];
  if (
    // 인쇄할 때 조사가 수에 맞춰진다(«$1$을», «$2$를») — 둘 다 읽는다.
    (m = /^\$f\(x\)=(-?\d+)\$[을를] 만족시키는 \$x\$는 \$(\d+)\$개이다\.$/.exec(
      t,
    ))
  )
    return pre(F, +m[1]) === +m[2];
  if ((m = /^치역의 원소의 개수는 \$(\d+)\$이다\.$/.exec(t)))
    return F.range.length === +m[1];
  throw Error(`진술을 읽지 못했다: ${t}`);
}

type Made =
  { answer: string; wrong: (readonly [string, string])[] } | undefined;
function statements(
  xs: number[],
  ys: number[],
  to: number[],
  lie: number,
  v = 0,
): Made {
  const F = fnOf(picture(xs, ys, to));
  const twice = F.range.find((y) => pre(F, y) >= 2);
  if (twice === undefined || F.range.length === ys.length) return undefined;
  const free = ys.find((y) => !F.range.includes(y))!;
  const [a, b] = [xs[0], xs[xs.length - 1]];
  // 옆 화살표: 상이 다른 이웃한 두 원소
  const k = xs.findIndex(
    (x, i) => i + 1 < xs.length && F.f.get(x) !== F.f.get(xs[i + 1]),
  );
  // 합의 진술을 «옆 화살표로 읽은» 실수로 틀렸다고 보려면 읽은 끝 원소의 옆 원소의 함숫값이 달라야 한다(셋째 검토 2 — 3 ③:
  // f(1)=f(2)이면 옆으로 읽어도 합이 같다). 앞 끝이 안 되면 뒤 끝을 읽은 것으로 쓰고, 둘 다 안 되면 그 진술을 쓰지 않는다.
  const n = xs.length;
  const sumSlip =
    F.f.get(a) !== F.f.get(xs[1])
      ? a
      : F.f.get(b) !== F.f.get(xs[n - 2])
        ? b
        : undefined;
  const lies = [
    say.range(ys),
    say.size(xs.length),
    say.count(twice, 1),
    k >= 0 ? say.value(xs[k], F.f.get(xs[k + 1])!) : "",
  ];
  const answer = lies[lie];
  if (!answer) return undefined;
  const truths: (readonly [string, string])[] = [
    [say.range(F.range), `치역을 공역 $Y$로 보아 옳지 않다고 여겼다.`],
    [say.size(F.range.length), `같은 함숫값을 두 번 세어 옳지 않다고 여겼다.`],
    [
      say.count(twice, pre(F, twice)),
      `$${twice}$에 닿는 화살표를 하나만 세어 옳지 않다고 여겼다.`,
    ],
    [
      say.free(ys.length - F.range.length),
      `치역의 원소의 개수를 정의역의 원소의 개수와 같다고 보아 옳지 않다고 여겼다.`,
    ],
    [
      say.count(free, 0),
      `공역의 원소에는 모두 닿는 화살표가 있다고 보아 옳지 않다고 여겼다.`,
    ],
    ...(sumSlip === undefined
      ? []
      : [
          [
            say.sum(a, b, F.f.get(a)! + F.f.get(b)!),
            `$f(${sumSlip})$를 옆 화살표로 읽어 옳지 않다고 여겼다.`,
          ] as const,
        ]),
  ];
  if (v === 1) return chooseV1(F, xs, answer, truths, lie, twice, k);
  // 거짓 진술과 같은 꼴의 참 진술은 빼고(같은 물음의 두 답), 앞에서 넷을 쓴다.
  const kinds = ["range", "size", "count", "value"];
  const skip = kinds[lie];
  const pick = truths.filter(
    ([t]) =>
      !(skip === "range" && t.startsWith("치역은")) &&
      !(skip === "size" && t.startsWith("치역의 원소의 개수")) &&
      !(skip === "count" && t.includes(`f(x)=${twice}$`)),
  );
  // 가장 흔한 오해 «치역 = 공역»으로 풀면 참인 «치역은 …» 진술을 거짓으로 골라 답이 달라지도록, 거짓이 다른 꼴일 때는
  // 그 진술을 반드시 보기에 둔다.
  const head = pick.filter(([t]) => lie !== 0 && t.startsWith("치역은"));
  const wrong = [
    ...head,
    ...spread(
      pick.filter((w) => !head.includes(w)),
      `h2-0301-map-st-${xs}-${ys}-${to}-${lie}`,
    ),
  ].slice(0, 4);
  if (
    wrong.length < 4 ||
    new Set([answer, ...wrong.map((w) => w[0])]).size !== 5
  )
    return undefined;
  return { answer, wrong };
}

/**
 * v=1 의 보기 고르기. 치역에 대한 진술은 정답 진술과 합쳐 둘까지, 나머지는 함숫값 · 합 · 개수의 진술로 채운다.
 * «치역 = 공역»으로 풀면 참인 «치역은 …»을 거짓으로 고르게, 거짓이 다른 꼴일 때 그 진술을 먼저 둔다(v=0 과 같다).
 */
function chooseV1(
  F: Fn,
  xs: number[],
  answer: string,
  truths: readonly (readonly [string, string])[],
  lie: number,
  twice: number,
  k: number,
): Made {
  // 함숫값 진술: 옆 원소의 함숫값이 다른 원소에서만(옆으로 읽은 실수가 다른 값을 낸다). 거짓 진술의 x는 피한다.
  const lieX = lie === 3 ? xs[k] : undefined;
  const values = xs.flatMap((x, i) => {
    if (x === lieX) return [];
    const nb = [xs[i - 1], xs[i + 1]].find(
      (u) => u !== undefined && F.f.get(u) !== F.f.get(x),
    );
    return nb === undefined
      ? []
      : [
          [
            say.value(x, F.f.get(x)!),
            `$f(${x})$를 옆 화살표로 읽어 $f(${x})=${F.f.get(nb)}$로 보고 옳지 않다고 여겼다.`,
          ] as const,
        ];
  });
  const pool = [
    ...truths.filter(
      ([t]) =>
        !(lie === 0 && t.startsWith("치역은")) &&
        !(lie === 1 && t.startsWith("치역의 원소의 개수")) &&
        !(lie === 2 && t.includes(`f(x)=${twice}$`)),
    ),
    ...values,
  ];
  const head = pool.filter(([t]) => lie !== 0 && t.startsWith("치역은"));
  const wrong: (readonly [string, string])[] = [...head];
  let ranged = (rangeish(answer) ? 1 : 0) + head.length;
  for (const w of spread(
    pool.filter((w) => !head.includes(w)),
    `h2-0301-map-st1-${xs}-${F.ys}-${[...F.f.values()]}-${lie}`,
  )) {
    if (wrong.length === 4) break;
    if (rangeish(w[0])) {
      if (ranged >= 2) continue;
      ranged++;
    }
    wrong.push(w);
  }
  if (
    wrong.length < 4 ||
    new Set([answer, ...wrong.map((w) => w[0])]).size !== 5
  )
    return undefined;
  return { answer, wrong };
}
/**
 * 그림을 보지 않고 보기만으로 풀 때 옳지 않은 것이 될 수 있는 진술의 수: X에서 Y로의 모든 함수 가운데 보기 다섯 가운데
 * 꼭 하나만 거짓인 함수를 모아, 그 거짓인 진술이 몇 가지인가(셋째 검토 3 — 전반-보기만.py 의 방법).
 */
function blindCount(
  xs: readonly number[],
  ys: readonly number[],
  choices: readonly string[],
) {
  const found = new Set<number>();
  for (const to of grid(...xs.map(() => ys.map((_, j) => j)))) {
    const F = fnOf(picture(xs, ys, to));
    const lies = choices
      .map((c, i) => (truth(F, c) ? -1 : i))
      .filter((i) => i >= 0);
    if (lies.length === 1) found.add(lies[0]);
  }
  return found.size;
}

function* candidates(): Generator<A> {
  for (const [xs, ys] of grid(XS, YS))
    for (const to of grid(...xs.map(() => ys.map((_, j) => j))))
      for (let lie = 0; lie < LIES.length; lie++) yield [xs, ys, to, lie, 1];
}

export const mapStatements = spec<A>({
  key: "domain-codomain-range-statements",
  format: "객관식",
  difficulty: "기본",
  title: "대응 그림의 함수에서 정의역 · 공역 · 치역의 구별",
  ability: "understanding",
  plan: "그림에서 원소마다 함숫값을 읽고, 치역은 화살표가 닿은 Y의 원소만 모아 진술마다 견준다.",
  why: "치역은 공역의 부분집합이어서 공역과 다를 수 있고, 같은 원소에 닿는 화살표가 둘이면 치역의 원소는 한 번만 센다.",
  concepts: [2, 3],
  pre: [FUNC, VALUE],
  figure: { only: "X의 원소마다의 화살표", both: "두 집합 X, Y의 원소" },
  prompt:
    "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 다음 그림은 $X$에서 $Y$로의 함수 $f$를 나타낸 것이다. 옳지 않은 것은?",
  args: [],
  more: {
    domain:
      "X는 원소 셋 · 넷(네 가지), Y는 원소 넷 · 다섯(네 가지), 화살표는 X의 원소마다 하나",
    when: "같은 원소에 닿는 화살표가 둘 이상이고 치역이 공역과 다르다. 옳지 않은 진술은 하나이고 나머지 넷은 서로 다른 참인 진술이다.",
    branch:
      "치역을 공역으로 / 같은 값을 두 번 / 닿는 화살표를 하나만 / 옆 화살표로",
    load: "원소 다섯 이하",
    each: () => spread([...candidates()], "h2-0301-map-statements"),
    test: (xs, ys, to, lie, v) => {
      const s = statements(xs, ys, to, lie, v);
      if (!s) return "진술을 못 만듦";
      return (
        v === 1 &&
        blindCount(xs, ys, [s.answer, ...s.wrong.map((w) => w[0])]) < 3 &&
        "그림 없이 틀릴 수 있는 보기가 셋 미만"
      );
    },
    // 바탕 b087efbf8 이 그림의 내용까지 보아 중복을 가리므로 원래의 열쇠로 되돌렸다.
    twin: (xs, ys, to, lie) => `${xs}|${ys}|${to}|${lie}`,
    // 화살표가 닿은 수의 모음(겹침 포함)과 Y를 함께 맞춘 열쇠. 대응 그림의 다른 유형(addArrow)과 함께 돌린다.
    // 거짓 진술의 꼴만 다른 것(맞다와 아니다만 뒤집은 것)도 같은 문항으로 본다.
    same: (_xs, ys, to) => [
      `h2f1:arrow:${lineShape(
        to.map((j) => ys[j]).sort((p, q) => p - q),
        ys,
      )}`,
    ],
    count: 10,
    audit: (xs, ys, to, lie, v) => {
      const s = statements(xs, ys, to, lie, v)!;
      const F = fnOf(picture(xs, ys, to));
      if (truth(F, s.answer)) return "옳지 않은 진술이 참";
      for (const [t] of s.wrong)
        if (!truth(F, t)) return `참이어야 할 진술이 거짓: ${t}`;
      return false;
    },
  },
  make(xs, ys, to, lie, v) {
    const m = picture(xs, ys, to);
    const F = fnOf(m);
    const s = statements(xs, ys, to, lie, v)!;
    // 화살표가 닿지 않은 Y의 원소(치역이 공역과 다른 까닭 — 셋째 검토 3)
    const frees = ys.filter((y) => !F.range.includes(y)).map((y) => `$${y}$`);
    const rows = xs.map((x) => `$f(${x})=${F.f.get(x)}$`).join(", ");
    const twice = F.range.find((y) => pre(F, y) >= 2)!;
    // 옆 화살표로 읽은 거짓 진술의 x(statements 와 같은 규칙)
    const k = xs.findIndex(
      (x, i) => i + 1 < xs.length && F.f.get(x) !== F.f.get(xs[i + 1]),
    );
    const slipX = xs[Math.max(k, 0)];
    return {
      branch: LIES[lie],
      slots: [listText(xs), listText(ys)],
      answer: s.answer,
      figure: mapping(m),
      steps: [
        `그림에서 ${rows}이다.`,
        `정의역은 $X$, 공역은 $Y$이고, 치역은 화살표가 닿은 $Y$의 원소를 모은 $\\{${listText(F.range)}\\}$이다.`,
        [
          `$Y$의 원소 ${frees.join(", ")}에는 화살표가 닿지 않으므로 치역은 $Y$와 같지 않다.`,
          `같은 함숫값은 치역에 한 번만 들어가므로 치역의 원소의 개수는 $${F.range.length}$이다.`,
          `$${twice}$에 닿는 화살표는 $${pre(F, twice)}$개이므로 $f(x)=${twice}$를 만족시키는 $x$는 $${pre(F, twice)}$개이다.`,
          `$x=${slipX}$에서 나가는 화살표는 $${F.f.get(slipX)}$에 닿으므로 $f(${slipX})=${F.f.get(slipX)}$이다.`,
        ][lie],
        `따라서 옳지 않은 것은 «${s.answer.replace(/이다\.$/, "")}»이다.`,
      ],
      wrong: s.wrong,
    };
  },
  check([xsText, ysText], _form, choices, graph) {
    // 그림에서 대응을 읽고, 집합의 글자가 발문의 X, Y와 같은지 본 뒤 진술마다 참 · 거짓을 가린다.
    const m = graph.mapping;
    need(!!m && m.sets.length === 2, "대응 그림이 없다");
    need(
      m!.sets[0].items.join(", ") === readList(xsText).join(", "),
      "그림의 X가 발문과 다르다",
    );
    need(
      m!.sets[1].items.join(", ") === readList(ysText).join(", "),
      "그림의 Y가 발문과 다르다",
    );
    const F = fnOf(m!);
    const lies = choices.filter((c) => !truth(F, c));
    need(lies.length === 1, `옳지 않은 진술이 ${lies.length}개`);
    return withGraph(res(lies[0], []), { mapping: m });
  },
});
