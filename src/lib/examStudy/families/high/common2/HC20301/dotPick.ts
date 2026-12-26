/**
 * 응용 · 객관식(보기마다 그림) — 설계 10 «유한 정의역 함수의 그래프(점) 판별». 원소로 준 두 집합 X, Y 에 대하여 X 에서 Y 로의
 * 함수의 그래프를 점 그래프 다섯 가운데 고른다.
 * 결정적인 판단: X 의 원소마다 점이 꼭 하나 있는가(빠지거나 둘이면 아니다), 점의 y좌표가 모두 Y 의 원소인가(공역), X 에 없는
 * x 에 점이 있지 않은가(정의역).
 * 보기(설계 §1.0): 정답 · 한 x 에 점이 둘 · X 의 원소 하나에 점이 없음 · 점 하나의 높이가 Y 밖 · X 밖의 x 에 점이 하나 더.
 * 흔한 오해 «Y 를 안 본다»는 공역 밖의 그림을, «원소마다 점이 있는지 안 센다»는 점이 빠진 그림을 고른다 — 판정
 * (`choiceFigure`)은 발문의 X, Y 와 인쇄되는 그림의 점만으로 정답 그림 하나만 참인지 본다.
 */
import { need, res } from "../../check";
import type { Drawn } from "../../graph";
import { plot, type GraphSpec, type Pt } from "../../plot";
import { spec } from "../../spec";
import { listText } from "./kit";

const FUNC = "m2-04-01-c2";

/** 정의역 X, 공역 Y, 함숫값 f(X 의 차례대로), 흠을 놓을 자리를 돌리는 수 o */
type A = [X: number[], Y: number[], f: number[], o: number];
const VIEW = {
  equal: true as const,
  reach: [
    [0, 0],
    [5.5, 5.5],
  ] as const satisfies readonly Pt[],
};
const sorted = (xs: readonly number[]) =>
  [...new Set(xs)].sort((u, v) => u - v);
const draw = (pts: readonly Pt[]) =>
  plot({
    ...VIEW,
    dots: pts.map((at) => ({ at })),
    x: sorted(pts.map((p) => p[0])),
    y: sorted(pts.map((p) => p[1])),
  });
/** 정답 · 점이 둘 · 점이 빠짐 · 공역 밖 · 정의역 밖 */
function figures(
  X: readonly number[],
  Y: readonly number[],
  f: readonly number[],
  o: number,
) {
  const n = X.length;
  const base: Pt[] = X.map((x, i) => [x, f[i]]);
  const [j, k, m] = [o % n, (o + 1) % n, (o + 2) % n];
  const other = Y.find((y) => y !== f[j])!;
  const outY = [1, 2, 3, 4, 5].find((y) => !Y.includes(y))!;
  const outX = [1, 2, 3, 4, 5].find((x) => !X.includes(x))!;
  return {
    j,
    k,
    m,
    other,
    outY,
    outX,
    pts: [
      base,
      [...base, [X[j], other] as Pt],
      base.filter((_, i) => i !== k),
      base.map((p, i) => (i === m ? ([p[0], outY] as Pt) : p)),
      [...base, [outX, Y[o % Y.length]] as Pt],
    ],
  };
}
/**
 * 보기 그림 다섯의 데이터 주소 바이트 수를 넉넉히 어림한다 — 적재 검사는 합이 80KB 아래여야 받는다(바탕 ae89de48f). 잰 값(2026-12-24 —
 * 씨앗 0 ~ 7 의 SVG): 축 · 화살 · «O · x · y» 가 그림마다 약 3,600, 점 하나 약 55, 축의 수 하나는 둘레 약 390 에 숫자
 * 글꼴 모양(아래 표)을 더한 것, 데이터 주소로 바꾸면 약 1.46배. 실제보다 5% 남짓 크게 나온다.
 */
const GLYPH: Record<number, number> = {
  1: 275,
  2: 477,
  3: 665,
  4: 275,
  5: 523,
};
function figureBytes(all: readonly (readonly Pt[])[]) {
  const raw = all.reduce((sum, pts) => {
    const nums = [
      ...sorted(pts.map((p) => p[0])),
      ...sorted(pts.map((p) => p[1])),
    ];
    return (
      sum +
      3600 +
      55 * pts.length +
      nums.reduce((s, d) => s + 390 + GLYPH[d]!, 0)
    );
  }, 0);
  return raw * 1.47;
}
type Raw = { points?: { at: Pt; open?: boolean }[] };
function readSets([xt, yt]: readonly string[]) {
  const read = (t: string) =>
    String(t)
      .split(",")
      .map((s) => Number(s.trim()));
  const [X, Y] = [read(xt), read(yt)];
  need([...X, ...Y].every(Number.isInteger), "집합을 읽지 못했다");
  return { X, Y };
}
/** X 의 원소마다 점이 꼭 하나, 모든 점이 X × Y 안에 있는가 */
function isFunctionGraph(
  X: readonly number[],
  Y: readonly number[],
  figure: unknown,
) {
  const pts = ((figure as Raw).points ?? [])
    .filter((p) => !p.open)
    .map((p) => p.at);
  return (
    pts.every(([x, y]) => X.includes(x) && Y.includes(y)) &&
    X.every((x) => pts.filter((p) => p[0] === x).length === 1)
  );
}
const SIZES = ["정의역의 원소 셋", "정의역의 원소 넷"];
/** 1 ~ 5 에서 고른 원소 셋 · 넷 */
const subsets = (() => {
  const out: number[][] = [];
  for (let mask = 0; mask < 32; mask++) {
    const s = [1, 2, 3, 4, 5].filter((_, i) => mask & (1 << i));
    if (s.length === 3 || s.length === 4) out.push(s);
  }
  return out;
})();

export const dotPick = spec<A>({
  key: "pick-point-graph-of-function-on-finite-set",
  format: "객관식",
  difficulty: "응용",
  title: "원소로 준 정의역에서 함수의 그래프(점) 고르기",
  ability: "understanding",
  plan: "X 의 원소마다 점이 꼭 하나 있는지, 점의 y좌표가 모두 Y 의 원소인지, X 에 없는 x 에 점이 있지 않은지를 차례로 본다.",
  why: "X 에서 Y 로의 함수는 X 의 원소마다 Y 의 원소가 오직 하나 대응하므로, 그 그래프는 X 의 원소 x 마다 점 (x, f(x)) 가 꼭 하나이고 그 높이는 Y 의 원소이다. X 에 없는 x 에는 점이 없다.",
  concepts: [5, 2],
  pre: [FUNC],
  prompt:
    "두 집합 $X=\\{@\\}$, $Y=\\{@\\}$에 대하여 다음 중 $X$에서 $Y$로의 함수의 그래프인 것은?",
  args: [],
  more: {
    domain:
      "X · Y 는 1 ~ 5 에서 원소 셋 또는 넷, 함숫값은 Y 의 원소, 흠의 자리는 o 로 돌린다",
    when: "함숫값이 둘 이상이고 Y 의 원소를 다 쓰지는 않는다(치역 ≠ 공역 — Y 를 보아야 공역 밖의 점이 가려진다). X 밖 · Y 밖의 수가 1 ~ 5 에 있다. 다섯 그림이 서로 다르고 정답 그림만 X 에서 Y 로의 함수의 그래프다.",
    branch: SIZES.join(" / "),
    load: "좌표는 1 ~ 5",
    each: () => {
      const out: A[] = [];
      for (const X of subsets)
        for (const Y of subsets) {
          const n = X.length;
          for (let code = 0; code < Y.length ** n; code += 7) {
            const f = X.map(
              (_, i) => Y[Math.floor(code / Y.length ** i) % Y.length],
            );
            out.push([X, Y, f, code % n]);
          }
        }
      // 같은 X, Y 가 붙어 나오지 않게 섞는다(고르는 쪽은 앞에서부터 본다).
      return out
        .map((a, i) => [((i * 2654435761) >>> 0) % 1000003, a] as const)
        .sort((p, q) => p[0] - q[0])
        .map(([, a]) => a);
    },
    test: (X, Y, f, o) => {
      const vals = new Set(f);
      return (
        (vals.size < 2 && "함숫값이 하나") ||
        (vals.size === Y.length && "치역이 공역과 같음") ||
        (figureBytes(figures(X, Y, f, o).pts) > 80 * 1024 &&
          "보기 그림이 큼") ||
        (() => {
          try {
            figures(X, Y, f, o).pts.map(draw);
            return false;
          } catch {
            return "축의 수를 적을 자리가 없음";
          }
        })()
      );
    },
    // 다섯 그림을 판정(`choiceFigure` 와 같은 함수)으로 다시 읽어 정답 그림만 참인지 보고, 오답 넷이 적힌 흠을 가졌는지
    // 그림의 점에서 센다.
    audit: (X, Y, f, o) => {
      const fig = figures(X, Y, f, o);
      const specs = fig.pts.map(draw);
      const meets = specs.map((g) => isFunctionGraph(X, Y, g));
      if (!meets[0] || meets.slice(1).some(Boolean))
        return `판정이 정답 그림 하나가 아님 ${meets}`;
      const pts = (g: unknown) => ((g as Raw).points ?? []).map((p) => p.at);
      const on = (g: unknown, x: number) =>
        pts(g).filter((p) => p[0] === x).length;
      if (on(specs[1], X[fig.j]) !== 2) return "점이 둘인 그림이 아님";
      if (on(specs[2], X[fig.k]) !== 0) return "점이 빠진 그림이 아님";
      if (!pts(specs[3]).some(([, y]) => !Y.includes(y)))
        return "공역 밖의 점이 없음";
      if (!pts(specs[4]).some(([x]) => !X.includes(x)))
        return "정의역 밖의 점이 없음";
      return false;
    },
    twin: (...args) => JSON.stringify(args),
    // 흠의 자리(o)만 다른 것, 점 그래프를 옮기거나 좌우 · 위아래로 뒤집은 것은 같은 문항이다 — X, Y 를 가장 작은
    // 원소에서 재고(옮김), x → −x · y → −y 로 뒤집은 넷 가운데 가장 작은 글을 쓴다.
    same: (X, Y, f) => {
      const forms = [1, -1].flatMap((sx) =>
        [1, -1].map((sy) => {
          const xs = X.map((x) => sx * x);
          const ys = Y.map((y) => sy * y);
          const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
          const pts = X.map((_, i) => [xs[i] - x0, sy * f[i] - y0]).sort(
            (p, q) => p[0] - q[0],
          );
          return `${xs.map((x) => x - x0).sort((u, v) => u - v)}|${ys.map((y) => y - y0).sort((u, v) => u - v)}|${pts.map((p) => p[1])}`;
        }),
      );
      return [`h2f1:dotpick:${forms.sort()[0]}`];
    },
    count: 8,
  },
  make(X, Y, f, o) {
    const fig = figures(X, Y, f, o);
    const { j, k, m, other, outY, outX } = fig;
    return {
      branch: SIZES[X.length === 3 ? 0 : 1],
      slots: [listText(X), listText(Y)],
      answer: "원소마다 점이 하나이고 모두 Y 안에 있는 그래프",
      steps: [
        "$X$에서 $Y$로의 함수의 그래프는 $X$의 원소 $x$마다 점 $(x, f(x))$가 꼭 하나 있고, 그 점의 $y$좌표는 모두 $Y$의 원소이며, $X$에 없는 $x$에는 점이 없다.",
        `$x=${X[j]}$에 점이 두 개인 그래프는 $${X[j]}$에 $Y$의 원소가 두 개 대응하고, $x=${X[k]}$에 점이 없는 그래프는 $X$의 원소 $${X[k]}$에 대응하는 원소가 없다.`,
        `점 $(${X[m]}, ${outY})$이 있는 그래프는 $${outY}$가 $Y$의 원소가 아니고, $x=${outX}$에 점이 있는 그래프는 $${outX}$가 $X$의 원소가 아니다.`,
        `따라서 $X$에서 $Y$로의 함수의 그래프는 점 ${X.map((x, i) => `$(${x}, ${f[i]})$`).join(", ")}으로 이루어진 그래프이다.`,
      ],
      wrong: [
        [
          "한 원소에 점이 둘",
          `$x=${X[j]}$에 점 $(${X[j]}, ${f[j]})$, $(${X[j]}, ${other})$가 함께 있어 $${X[j]}$에 대응하는 원소가 둘이다.`,
        ],
        ["점이 빠짐", `$X$의 원소 $${X[k]}$에 대응하는 점이 없다.`],
        [
          "공역 밖의 점",
          `점 $(${X[m]}, ${outY})$의 $y$좌표 $${outY}$가 $Y$의 원소가 아니다.`,
        ],
        [
          "정의역 밖의 점",
          `$x=${outX}$는 $X$의 원소가 아닌데 그 자리에 점이 있다.`,
        ],
      ],
      choiceFigures: fig.pts.map(draw) as GraphSpec[],
    };
  },
  check: () => res(""),
  choiceFigure: (slots, _form, graph, figure) => {
    const { X, Y } = readSets(slots.map(String));
    const dots = ((figure as Raw).points ?? []).map((p) => ({
      at: p.at,
      ...(p.open && { open: true }),
    }));
    const drawn: Drawn = {
      equal: true,
      dots,
      ...(graph.x.length && { x: graph.x }),
      ...(graph.y.length && { y: graph.y }),
    };
    return { meets: isFunctionGraph(X, Y, figure), drawn };
  },
});
