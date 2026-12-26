/**
 * 3-7 평행사변형이 되는 넷째 꼭짓점의 모든 경우 (응용 · 객관식 · 그림 ○ 세 점). 설계 §7.3(원 #11 · 15).
 *
 * 묶음 Q «평행사변형의 넷째 꼭짓점». 더해지는 판단: 꼭짓점의 차례가 정해지지 않았으므로 점 D 의 맞은편 꼭짓점이 A, B, C 가운데
 * 어느 것이냐에 따라 경우가 셋이다. `drop` 은 차례 ABCD 하나만 본 값이다(그 값이 정답이 아닌 조건만 고른다).
 * 갈래: p+q 의 최댓값 / 최솟값.
 *
 * 같은 수: 세 점의 모양(`triKey` — 3-6 과 같은 열쇠).
 */
import { int, need, res } from "../../check";
import { withGraph } from "../../graph";
import { aim, seat } from "../../more";
import type { Pt } from "../../plot";
import { spec, type Wrong } from "../../spec";
import {
  P,
  drawnOf,
  figure,
  shows,
  ft,
  pick,
  seg,
  triKey,
  triangles,
  wr,
  xy,
} from "./kit";

const KEY = "all-fourth-vertices";
/** 세 점 A, B, C 와 묻는 것(1: 최댓값, 0: 최솟값) */
type Args = [
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  hi: number,
];
const NAMES = ["A", "B", "C"] as const;
const sum = (p: Pt) => p[0] + p[1];
/** 점 D 의 맞은편 꼭짓점이 y 인 경우(다른 두 점 i, j 가 대각선의 두 끝)의 D */
const caseOf = (
  v: readonly Pt[],
  y: number,
): { y: number; i: number; j: number; d: Pt } => {
  const [i, j] = [0, 1, 2].filter((t) => t !== y);
  return {
    y,
    i,
    j,
    d: [v[i][0] + v[j][0] - v[y][0], v[i][1] + v[j][1] - v[y][1]],
  };
};
const casesOf = (v: readonly Pt[]) => [2, 1, 0].map((y) => caseOf(v, y));

function solve(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  hi: number,
) {
  const v: Pt[] = [
    [ax, ay],
    [bx, by],
    [cx, cy],
  ];
  const cs = casesOf(v);
  const s = cs.map((c) => sum(c.d));
  const best = hi ? Math.max(...s) : Math.min(...s);
  const win = cs[s.indexOf(best)];
  /** 차례 ABCD 의 D(맞은편이 B) */
  const naive = caseOf(v, 1);
  return { v, cs, s, best, win, naive };
}

/** 오답마다 값 · 까닭 · 다른 길로 같은 잘못을 따라간 값 */
function slips(...a: Args) {
  const { v, cs, s, best, win, naive } = solve(...a);
  const hi = a[6];
  const big = hi ? "큰" : "작은";
  const out: { v: number; why: string; again: number }[] = [];
  out.push({
    v: sum(naive.d),
    why: `꼭짓점이 $${P("A")}$, $${P("B")}$, $${P("C")}$, $${P("D")}$의 차례인 평행사변형 $${P("ABCD")}$만 생각해 점 $${P("D")}$를 구했다.`,
    again: sum(v[0]) + sum(v[2]) - sum(v[1]),
  });
  const third = cs.find((c) => c !== win && c.y !== 1)!;
  const tv = sum(third.d);
  const opposite = hi ? Math.min(...s) : Math.max(...s);
  out.push(
    tv === opposite
      ? {
          v: tv,
          why: `세 경우의 점 $${P("D")}$를 모두 구했으나 $p+q$가 가장 ${hi ? "작은" : "큰"} 것을 골랐다.`,
          again: opposite,
        }
      : {
          v: tv,
          why: `대각선이 $${seg(`${NAMES[win.i]}${NAMES[win.j]}`)}$인 경우를 빠뜨리고 나머지 두 경우 가운데 $p+q$가 가장 ${big} 것을 골랐다.`,
          again: hi ? Math.max(tv, sum(naive.d)) : Math.min(tv, sum(naive.d)),
        },
  );
  const [pi, qj, yy] = [v[win.i], v[win.j], v[win.y]];
  const y = NAMES[win.y];
  out.push(
    {
      v: sum(pi) + sum(qj) + sum(yy),
      why: `점 $${P("D")}$를 구할 때 꼭짓점 $${P(y)}$의 좌표를 빼지 않고 더했다.`,
      again: best + 2 * sum(yy),
    },
    {
      v: sum(pi) + sum(qj),
      why: `두 대각선의 중점이 같다는 식에서 꼭짓점 $${P(y)}$의 좌표를 빼는 것을 빠뜨렸다.`,
      again: best + sum(yy),
    },
    {
      v: (sum(pi) + sum(qj)) / 2,
      why: `두 대각선의 교점, 곧 대각선 $${seg(`${NAMES[win.i]}${NAMES[win.j]}`)}$의 중점의 좌표를 점 $${P("D")}$의 좌표로 썼다.`,
      again: (best + sum(yy)) / 2,
    },
  );
  return out;
}
function distinct(...a: Args) {
  const { best } = solve(...a);
  // 정답과 부호만 다른 값은 쓰지 않는다(HC20103 재검토 나 — 이 차시의 객관식 전체).
  const seen = new Set<number>([best, -best]);
  return slips(...a).filter(
    (w) => Number.isInteger(w.v) && !seen.has(w.v) && !!seen.add(w.v),
  );
}

export const allFourthVertices = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "평행사변형이 되는 넷째 꼭짓점의 모든 경우",
  ability: "reasoning",
  plan: "점 D 의 맞은편 꼭짓점이 A, B, C 가운데 어느 것이냐에 따라 세 경우로 나누고, 경우마다 두 대각선의 중점이 같다는 식으로 D 를 구해 p+q 를 견준다.",
  why: "꼭짓점의 차례가 주어지지 않았다는 것을 읽어 경우를 셋으로 나누고, 경우마다 중점의 공식을 쓴다.",
  concepts: [3],
  pre: [],
  bundle: "평행사변형의 넷째 꼭짓점",
  figure: { both: "세 점 A, B, C 의 좌표" },
  prompt: [
    `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$와 점 $${P("D")}$에 대하여 네 점 $${P("A")}$, $${P("B")}$, $${P("C")}$, $${P("D")}$를 꼭짓점으로 하는 사각형이 평행사변형이 되도록 하는 점 $${P("D")}$의 좌표를 $(p, q)$라 할 때, $p+q$의 최댓값은?`,
    `그림과 같이 좌표평면 위의 세 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$, $${P("C")}(@, @)$와 점 $${P("D")}$에 대하여 네 점 $${P("A")}$, $${P("B")}$, $${P("C")}$, $${P("D")}$를 꼭짓점으로 하는 사각형이 평행사변형이 되도록 하는 점 $${P("D")}$의 좌표를 $(p, q)$라 할 때, $p+q$의 최솟값은?`,
  ],
  args: [],
  more: {
    domain: "세 점의 좌표는 0 이 아닌 -6 ~ 6 의 정수",
    when: "세 점이 한 직선 위에 있지 않다. 세 경우의 p+q 가 서로 다르고, 차례 ABCD 하나만 본 값은 답이 아니다.",
    branch: "p+q 의 최댓값 / p+q 의 최솟값",
    load: "서로 다른 정수 오답 넷 이상",
    each: () =>
      pick(
        triangles().flatMap(([a, b, c]) =>
          [1, 0].map((h): Args => [...a, ...b, ...c, h]),
        ),
        KEY,
      ),
    test: (...a) => {
      const { s, best, naive } = solve(...a);
      return (
        (new Set(s).size < 3 && "두 경우의 p+q 가 같다") ||
        (sum(naive.d) === best && "차례 ABCD 만 봐도 답이 나온다") ||
        (distinct(...a).length < 4 && "서로 다른 오답이 넷이 안 된다")
      );
    },
    twin: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    same: (...a) => [triKey([a[0], a[1]], [a[2], a[3]], [a[4], a[5]])],
    count: 8,
    // 묶음에 더하는 판단(경우 셋)을 빼면 차례 ABCD 의 점 D 하나만 구한다.
    drop: (...a) => `$${sum(solve(...a).naive.d)}$`,
    audit(...a) {
      const { v, s, best } = solve(...a);
      // 다른 길: 평행사변형의 한 변을 옮긴다 — D = (맞은편이 아닌 한 점) + (다른 점 − 맞은편 점)
      const again = [2, 1, 0].map((y) => {
        const [i, j] = [0, 1, 2].filter((t) => t !== y);
        return sum(v[i]) + (sum(v[j]) - sum(v[y]));
      });
      if (again.some((t, i) => t !== s[i]))
        return "세 경우를 다른 길로 구한 값과 다르다";
      if (best !== (a[6] ? Math.max(...again) : Math.min(...again)))
        return "답이 다른 길과 다르다";
      for (const w of slips(...a))
        if (w.v !== w.again)
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      return false;
    },
  },
  make(...a) {
    const { v, cs, best } = solve(...a);
    const hi = a[6];
    const wrong: Wrong[] = distinct(...a).map((w) => [`$${w.v}$`, w.why]);
    const line = (c: (typeof cs)[number]) =>
      `점 $${P(NAMES[c.y])}$가 점 $${P("D")}$의 맞은편 꼭짓점이면 대각선 $${seg(`${NAMES[c.i]}${NAMES[c.j]}`)}$의 중점과 대각선 $${seg(`${NAMES[c.y]}D`)}$의 중점이 같으므로 점 $${P("D")}$의 좌표는 $(${ft(v[c.i][0])}+${wr(v[c.j][0])}-${wr(v[c.y][0])}, ${ft(v[c.i][1])}+${wr(v[c.j][1])}-${wr(v[c.y][1])})=${xy(c.d[0], c.d[1])}$이고 $p+q=${sum(c.d)}$이다.`;
    return aim(
      {
        branch: hi ? "p+q 의 최댓값" : "p+q 의 최솟값",
        form: hi ? 0 : 1,
        slots: v.flat(),
        answer: `$${best}$`,
        steps: [
          `꼭짓점의 차례가 정해지지 않았으므로 점 $${P("D")}$의 맞은편 꼭짓점이 $${P("A")}$, $${P("B")}$, $${P("C")}$ 가운데 어느 것이냐에 따라 세 경우가 있고, 어느 경우든 평행사변형의 두 대각선의 중점이 같다.`,
          ...cs.map(line),
          `따라서 $p+q$의 ${hi ? "최댓값" : "최솟값"}은 $${best}$이다.`,
        ],
        wrong,
        figure: figure({ dots: v.map((at, i) => ({ at, name: NAMES[i] })) }),
      },
      seat(a),
    );
  },
  check(slots, form, _choices, g) {
    const s = slots.map(int);
    const v: Pt[] = [
      [s[0], s[1]],
      [s[2], s[3]],
      [s[4], s[5]],
    ];
    need(
      shows(
        g,
        v.map((at, i) => ({ at, name: NAMES[i] })),
      ),
      "그림에 세 점이 없습니다.",
    );
    // 다른 길: 한 변을 옮긴다 — D = (맞은편이 아닌 한 점) + (다른 점 − 맞은편 점)
    const sums = [0, 1, 2].map((y) => {
      const [i, j] = [0, 1, 2].filter((t) => t !== y);
      return v[i][0] + v[i][1] + (v[j][0] + v[j][1] - v[y][0] - v[y][1]);
    });
    const best = form === 0 ? Math.max(...sums) : Math.min(...sums);
    return withGraph(
      res(`$${best}$`),
      drawnOf({ dots: v.map((at, i) => ({ at, name: NAMES[i] })) }),
    );
  },
});
