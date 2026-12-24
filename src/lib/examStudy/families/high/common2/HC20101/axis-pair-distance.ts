/**
 * 1-14 두 점에서 같은 거리에 있는 x축 위의 점 P 와 y축 위의 점 Q 사이의 거리 (응용 · 단답형 · 그림 ○ 두 점). 설계 §1 #14.
 *
 * 묶음 «축 위의 같은 거리»(1-5 와 같은 판단). 더해지는 판단: 두 축에서 따로 일차방정식을 세워 두 점을 구하고, 그 두 점
 * 사이의 거리를 다시 거리의 공식으로 구한다 — `drop` 은 x축 위의 점만 구해 원점까지의 거리를 답한 것이다.
 * 갈래: 두 점이 같은 사분면 / 이웃한 사분면 / 마주 보는 사분면.
 *
 * 같은 수: 두 축에 대한 대칭 · x↔y · 두 점의 맞바꿈 · 배수를 지운 배치. 1-5 의 열쇠(두 축 모두)도 함께 내어 같은 두 점에
 * 한 축의 점만 묻는 문항을 고르지 않는다.
 */
import { E, int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { P, clear, drawnOf, figure, gcd, pick, rt, wr, xy } from "./kit";

const KEY = "axis-pair-distance";
type Args = [ax: number, ay: number, bx: number, by: number];
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];
const sqL = (letter: string, r: number) => `(${letter}${sgn(-r)})^2`;
const feet = (ax: number, ay: number, bx: number, by: number) => {
  const N = bx * bx + by * by - ax * ax - ay * ay;
  return { N, p: N / (2 * (bx - ax)), q: N / (2 * (by - ay)) };
};
const pairKey = (ax: number, ay: number, bx: number, by: number) => {
  let best: string | null = null;
  for (const [p, q] of [
    [
      [ax, ay],
      [bx, by],
    ],
    [
      [bx, by],
      [ax, ay],
    ],
  ] as const)
    for (const swap of [false, true])
      for (const su of [1, -1])
        for (const sv of [1, -1]) {
          const f = ([x, y]: readonly number[]) =>
            swap ? [sv * y!, su * x!] : [su * x!, sv * y!];
          const d = [...f(p), ...f(q)];
          const g = d.reduce((s, x) => gcd(s, x), 0) || 1;
          const t = d.map((x) => x / g).join(",");
          if (best === null || t < best) best = t;
        }
  return `axis2:${best}`;
};
const quadrant = (x: number, y: number) =>
  x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3;
const BRANCH = ["두 점이 같은 사분면", "두 점이 이웃한 사분면", "두 점이 마주 보는 사분면"];
const branchOf = (ax: number, ay: number, bx: number, by: number) => {
  const [s, t] = [quadrant(ax, ay), quadrant(bx, by)];
  return s === t ? 0 : Math.abs(s - t) === 2 ? 2 : 1;
};

export const axisPairDistance = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 점에서 같은 거리에 있는 두 축 위의 점 사이의 거리",
  ability: "calculation",
  plan: "x축 위의 점을 (x, 0), y축 위의 점을 (0, y)로 놓고 거리의 제곱을 같게 하여 두 일차방정식을 따로 푼 뒤, 구한 두 점 사이의 거리를 구한다.",
  why: "같은 거리의 조건을 두 축에서 따로 세워 두 점을 구하고, 그 두 점 사이의 거리를 다시 구한다. 판단이 두 단계로 이어진다.",
  concepts: [3, 2],
  pre: [],
  bundle: "축 위의 같은 거리",
  figure: { both: "두 점 A, B 의 좌표" },
  prompt: `그림과 같이 좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에서 같은 거리에 있는 $x$축 위의 점을 $${P("P")}$, $y$축 위의 점을 $${P("Q")}$라 할 때, 두 점 $${P("P")}$, $${P("Q")}$ 사이의 거리를 구하시오.`,
  args: [],
  more: {
    domain: "두 점의 좌표는 절댓값 2 ~ 6 의 정수",
    when: "두 점 P, Q 의 좌표가 0 이 아닌 정수이다. 두 점에서 각 축까지의 거리가 다르다(같으면 구하는 점이 두 점의 가운데).",
    branch: BRANCH.join(" / "),
    load: "P, Q 의 좌표의 절댓값 9 이하",
    each: () =>
      pick(
        R.flatMap((ax) =>
          R.flatMap((ay) => R.flatMap((bx) => R.map((by): Args => [ax, ay, bx, by]))),
        ).filter(([ax, ay, bx, by]) => {
          // 수가 맞지 않는 후보를 먼저 거른다(시험의 시간 한도)
          if (ax === bx || ay === by || Math.abs(ax) === Math.abs(bx) || Math.abs(ay) === Math.abs(by)) return false;
          const { p, q } = feet(ax, ay, bx, by);
          return Number.isInteger(p) && Number.isInteger(q) && p * q !== 0 && Math.abs(p) <= 9 && Math.abs(q) <= 9 && Math.abs(p) !== Math.abs(q);
        }),
        KEY,
      ),
    test: (ax, ay, bx, by) => {
      if (ax === bx || ay === by) return "두 점이 축에 나란한 직선 위에 있다";
      const { p, q } = feet(ax, ay, bx, by);
      return (
        ((Math.abs(ax) === Math.abs(bx) || Math.abs(ay) === Math.abs(by)) &&
          "축까지의 거리가 같다") ||
        ((!Number.isInteger(p) || !Number.isInteger(q)) && "좌표가 정수가 아니다") ||
        ((p === 0 || q === 0 || Math.abs(p) > 9 || Math.abs(q) > 9) &&
          "구하는 점이 원점이거나 멀다") ||
        // 검토 6: P, Q 의 좌표의 절댓값이 같으면 한 축만 풀고 √2 를 곱해 끝난다
        (Math.abs(p) === Math.abs(q) && "P, Q 의 좌표의 절댓값이 같다") ||
        (!clear([
          [ax, ay],
          [bx, by],
        ]) && "그림의 이름표가 붙는다")
      );
    },
    twin: (...a) => pairKey(...a),
    // 제 배치의 열쇠와 답(같은 답의 문항을 두지 않는다 — 검토 6). 1-5 의 열쇠(footKey)는 함께 쓰지 않는다: 두 축 모두
    // 정수가 나오는 배치는 모양이 몇 갈래뿐이라, 1-5 가 먼저 고른 여섯이 후보 176 줄 가운데 164 줄을 막는다.
    same: (...a) => {
      const { p, q } = feet(...a);
      return [pairKey(...a), `pq-answer:${p * p + q * q}`];
    },
    count: 10,
    drop: (ax, ay, bx, by) => `$${Math.abs(feet(ax, ay, bx, by).p)}$`,
  },
  make(ax, ay, bx, by) {
    const { N, p, q } = feet(ax, ay, bx, by);
    const s = p * p + q * q;
    const tidy = rt(s) === `\\sqrt{${s}}`;
    return {
      branch: BRANCH[branchOf(ax, ay, bx, by)]!,
      slots: [ax, ay, bx, by],
      answer: `$${rt(s)}$`,
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, 0)$이라 하면 $\\overline{${P("PA")}}^2=\\overline{${P("PB")}}^2$에서 $${sqL("x", ax)}+${wr(ay)}^2=${sqL("x", bx)}+${wr(by)}^2$이다. 전개하면 $${2 * (bx - ax)}x=${N}$이므로 $x=${p}$, 곧 $${P("P")}${xy(p, 0)}$이다.`,
        `점 $${P("Q")}$의 좌표를 $(0, y)$라 하면 $\\overline{${P("QA")}}^2=\\overline{${P("QB")}}^2$에서 $${wr(ax)}^2+${sqL("y", ay)}=${wr(bx)}^2+${sqL("y", by)}$이다. 전개하면 $${2 * (by - ay)}y=${N}$이므로 $y=${q}$, 곧 $${P("Q")}${xy(0, q)}$이다.`,
        `$\\overline{${P("PQ")}}^2=${wr(p)}^2+${wr(q)}^2=${s}$이므로 $\\overline{${P("PQ")}}=\\sqrt{${s}}${tidy ? "" : `=${rt(s)}`}$이다.`,
      ],
      figure: figure({
        dots: [
          { at: [ax, ay], name: "A" },
          { at: [bx, by], name: "B" },
        ],
      }),
    };
  },
  check(slots, _form, _choices, g) {
    const [AX, AY, BX, BY] = slots.map(int);
    need(
      g.names.includes("A") && g.names.includes("B") && g.marks.length === 2,
      "그림에 두 점 A, B 가 없습니다.",
    );
    // 다른 길: 축 위의 정수 점을 차례로 넣어 두 거리의 제곱이 같은 것을 찾는다.
    const on = (f: (v: number) => readonly [number, number]) => {
      const hits: number[] = [];
      for (let v = -60; v <= 60; v++) {
        const [x, y] = f(v);
        if ((x - AX) ** 2 + (y - AY) ** 2 === (x - BX) ** 2 + (y - BY) ** 2)
          hits.push(v);
      }
      need(hits.length === 1, "축 위의 점이 하나가 아닙니다.");
      return hits[0]!;
    };
    const p = on((v) => [v, 0]);
    const q = on((v) => [0, v]);
    return withGraph(
      res(E(`\\sqrt{${p * p + q * q}}`), [p, q, p * p + q * q]),
      drawnOf({
        dots: [
          { at: [AX, AY], name: "A" },
          { at: [BX, BY], name: "B" },
        ],
      }),
    );
  },
});
