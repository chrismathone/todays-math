/**
 * 기본 · 단답형 (대응 그림) — 화살표가 하나 모자란 대응에 화살표를 하나 더 그어 함수로 만들 때 치역의 원소의 합의 최댓값.
 * 결정적인 판단: 함수는 X의 원소마다 화살표가 꼭 하나이므로 새 화살표는 화살표가 없는 원소에서 나가야 하고, 치역은
 * 화살표가 닿은 Y의 원소만 모은 것이다(공역 Y 전체가 아니다). 합을 크게 하려면 아직 치역에 없는 가장 큰 수로 긋는다.
 * 그림 없이는 대응을 알 수 없다. X, Y는 발문에도 적어 그림의 글자와 맞는지 검산이 본다.
 */
import { eq, n, need, res } from "../../check";
import { withGraph } from "../../graph";
import { mapping, type Mapping } from "../../mapping";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { distinct, lineShape, listText, readList, sumText } from "./kit";

const FUNC = "m2-04-01-c2";
const NOT = "m2-04-01-c7";

const XS = [
  [1, 2, 3],
  [1, 2, 3, 4],
  [-1, 0, 1],
  [0, 1, 2, 3],
];
const YS = [
  [1, 2, 3, 4],
  [2, 4, 6, 8],
  [1, 3, 5, 7, 9],
  [-2, 0, 2, 4],
  [0, 1, 3, 6, 10],
];
/** X, Y, 화살표가 없는 X의 원소 차례, 나머지 원소의 상 차례(X의 차례대로, 빈 원소 자리는 −1) */
type A = [xs: number[], ys: number[], miss: number, to: number[]];
const picture = (
  xs: readonly number[],
  ys: readonly number[],
  to: readonly number[],
): Mapping => ({
  sets: [
    { name: "X", items: xs.map(String) },
    { name: "Y", items: ys.map(String) },
  ],
  arrows: to.flatMap((j, i) => (j < 0 ? [] : [[0, i, j] as const])),
});
/** 대응에서 치역과 최댓값을 다시 구한다. 화살표가 없는 원소가 꼭 하나, 나머지는 하나씩이어야 한다. */
function solve(m: Mapping) {
  const [X, Y] = m.sets;
  const xs = X.items.map(Number);
  const ys = Y.items.map(Number);
  const out = xs.map((_, i) =>
    m.arrows.filter((a) => a[0] === 0 && a[1] === i).map((a) => ys[a[2]]),
  );
  need(
    out.every((o) => o.length <= 1),
    "한 원소에서 화살표가 둘",
  );
  const empty = out.map((o, i) => (o.length ? -1 : i)).filter((i) => i >= 0);
  need(empty.length === 1, "화살표가 없는 원소가 하나가 아니다");
  const range = distinct(out.flat());
  const free = ys.filter((y) => !range.includes(y));
  const best = free.length ? Math.max(...free) : undefined;
  const top = best !== undefined && best > 0 ? [...range, best] : range;
  return {
    xs,
    ys,
    out,
    empty: empty[0],
    range,
    best,
    total: top.reduce((s, v) => s + v, 0),
    top,
  };
}

function* candidates(): Generator<A> {
  for (const [xs, ys] of grid(XS, YS)) {
    if (ys.length <= xs.length - 1) continue;
    for (let miss = 0; miss < xs.length; miss++) {
      const rest = xs.length - 1;
      for (const to of grid(
        ...Array.from({ length: rest }, () => ys.map((_, j) => j)),
      )) {
        const full = [...to.slice(0, miss), -1, ...to.slice(miss)];
        yield [xs, ys, miss, full];
      }
    }
  }
}

export const addArrow = spec<A>({
  key: "add-one-arrow-to-make-function",
  format: "단답형",
  difficulty: "기본",
  title: "대응에 화살표를 하나 더해 함수로 만들 때 치역의 원소의 합",
  ability: "understanding",
  plan: "화살표가 없는 X의 원소를 찾고, 그 원소에서 치역에 아직 없는 가장 큰 수로 화살표를 그어 치역의 원소를 더한다.",
  why: "함수는 X의 원소마다 화살표가 꼭 하나여야 하고, 치역은 화살표가 닿은 Y의 원소만 모은 것이다.",
  concepts: [1, 2],
  pre: [FUNC, NOT],
  figure: {
    only: "이미 그은 화살표(X의 원소마다의 상)",
    both: "두 집합 X, Y의 원소",
  },
  prompt:
    "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 다음 그림은 $X$에서 $Y$로의 대응을 나타낸 것이다. 이 대응에 $X$의 원소 $a$에서 $Y$의 원소 $b$로 가는 화살표를 하나 더 그어 $X$에서 $Y$로의 함수가 되게 할 때, 치역의 모든 원소의 합이 가장 크게 되는 $a$, $b$에 대하여 $a+b$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "X는 원소 셋 · 넷, Y는 원소 넷 · 다섯인 집합(각 넷 · 다섯 가지), 화살표가 없는 원소 하나, 나머지 원소는 Y의 한 원소로",
    when: "이미 그은 화살표 가운데 같은 원소에 닿는 것이 있거나 Y의 가장 큰 수가 이미 치역에 있어 «가장 큰 수로 긋기»만으로는 안 되는 문항을 고르게 섞는다. 더할 수가 양수이다.",
    branch: "Y의 가장 큰 수가 치역 밖 / 이미 치역에 있음",
    load: "Y의 원소 다섯 이하",
    each: () => spread([...candidates()], "h2-0301-add-arrow"),
    test: (xs, ys, _miss, to) => {
      const s = solve(picture(xs, ys, to));
      return (
        (s.best === undefined && "치역 밖의 수가 없음") ||
        // 더할 수가 양수가 아니면 이미 닿은 원소로 그어도 합이 같아 b가 하나로 정해지지 않는다.
        (s.best! <= 0 && "더할 수가 양수가 아님") ||
        // 화살표가 없는 원소가 0이면 a가 답에 드러나지 않는다(재검토 2 — 21, 24).
        (!xs[_miss] && "화살표가 없는 원소가 0") ||
        (!(xs[_miss] + s.best!) && "답이 0") ||
        // 이미 화살표가 있는 원소에서 그은 답(x′ + b)은 a와 x′가 달라 늘 다르다. Y의 가장 큰 수로 그은 답도 견준다.
        (s.range.includes(Math.max(...ys)) &&
          xs.some((x) => x + Math.max(...ys) === xs[_miss] + s.best!) &&
          "가장 큰 수로 그어도 같은 답") ||
        // 닿은 수가 모두 다르고 가장 큰 수도 비어 있으면 «가장 큰 수로 긋고 닿은 수를 더함»으로 끝나 판단이 없다.
        (s.range.length === s.out.flat().length &&
          !s.range.includes(Math.max(...ys)) &&
          "겹침도 없고 가장 큰 수도 비어 있음") ||
        // 가장 흔한 오해 «치역은 공역 Y 전체»로 풀면 답이 달라야 한다.
        (ys.reduce((t, v) => t + v, 0) === s.total &&
          "치역을 Y로 보아도 같은 답")
      );
    },
    // 발문의 글은 X, Y뿐이다. 그림이 달라도 같은 글의 발문은 한 유형에 둘 둘 수 없으므로(family.ts 의 발문 중복) X, Y로 거른다.
    twin: (xs, ys) => `${xs}|${ys}`,
    // 닿은 수의 모음(겹침 포함)과 Y를 함께 옮기거나 부호를 바꾸거나 배수로 맞춘 것은 같은 문항이다.
    same: (_xs, ys, _miss, to) => [
      `h2f1:arrow:${lineShape(
        to
          .filter((j) => j >= 0)
          .map((j) => ys[j])
          .sort((p, q) => p - q),
        ys,
      )}`,
    ],
    count: 10,
  },
  make(xs, ys, miss, to) {
    const m = picture(xs, ys, to);
    const s = solve(m);
    const maxY = Math.max(...ys);
    const a = xs[miss];
    const b = s.best!;
    // «2, 3은 4에, 4는 8에 대응한다»: 닿는 Y의 원소마다 X의 원소를 모은다.
    const rows = s.range
      .map((y) => {
        const from = xs.filter((_, i) => i !== miss && ys[to[i]] === y);
        return `${from.map((x) => `$${x}$`).join(", ")}는 $${y}$에`;
      })
      .join(", ");
    return {
      branch: s.range.includes(maxY)
        ? "Y의 가장 큰 수가 이미 치역에 있음"
        : "Y의 가장 큰 수가 치역 밖",
      slots: [listText(xs), listText(ys)],
      answer: `$${a + b}$`,
      figure: mapping(m),
      steps: [
        `함수가 되려면 $X$의 원소마다 화살표가 꼭 하나여야 하므로 새 화살표는 화살표가 없는 $X$의 원소에서 그어야 한다. 그림에서 화살표가 없는 원소는 $${a}$뿐이므로 $a=${a}$이다.`,
        `그림에서 ${rows} 대응하므로 지금 화살표가 닿은 $Y$의 원소는 ${s.range.map((v) => `$${v}$`).join(", ")}이다.`,
        s.range.includes(maxY)
          ? `$Y$의 가장 큰 수 $${maxY}$에는 이미 화살표가 닿아 있어 그리로 그어도 치역은 그대로이다. 치역의 모든 원소의 합이 가장 크려면 아직 화살표가 닿지 않은 가장 큰 수로 그어야 하므로 $b=${b}$이다.`
          : `치역의 모든 원소의 합이 가장 크려면 아직 화살표가 닿지 않은 가장 큰 수로 그어야 하므로 $b=${b}$이다.`,
        `이때 치역은 $\\{${listText(s.top)}\\}$이고 그 모든 원소의 합은 $${sumText(s.top)}$로 가장 크다. 따라서 $a+b=${a}+${b < 0 ? `(${b})` : b}=${a + b}$이다.`,
      ],
    };
  },
  check([xsText, ysText], _form, _choices, graph) {
    // 그림에서 대응을 읽고, 집합의 글자가 발문의 X, Y와 같은지 본 뒤 치역을 다시 구한다.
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
    const s = solve(m!);
    need(s.best !== undefined && s.best > 0, "b가 하나로 정해지지 않는다");
    const a = s.xs[s.empty];
    return withGraph(
      res(n(a + s.best!), [eq("a", n(a))], [eq("b", n(s.best!))]),
      { mapping: m },
    );
  },
});
