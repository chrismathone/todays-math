/**
 * 6-19 세 직선으로 둘러싸인 삼각형의 무게중심 (응용 · 단답형 · 그림 없음). 설계 §2.
 *
 * 묶음 «교점으로 만든 도형». 판단: 세 직선을 둘씩 짝지어 연립해 꼭짓점 셋을 구하고(짝은 셋), 무게중심을 구한다.
 * 갈래: 한 직선이 x=c · y=c 꼴 / 셋 다 기울어짐.
 * 막을 오해: 한 꼭짓점을 두 번 셈(짝을 잘못 지어 같은 교점을 두 번 얻음) — 그 값이 모든 문항에서 정답과 다르다(`test`).
 * 흔한 실수: 세 좌표의 합을 3 으로 나누지 않음 — 정답이 0 이 아니어서 늘 다르다.
 * 검산(`check`)은 좌표의 평균을 쓰지 않는다: 두 중선(꼭짓점과 대변의 중점을 잇는 직선)의 교점으로 무게중심을 구한다.
 * 같은 수: 세 직선의 방향(평행이동 · 대칭 · 배수를 지운다).
 */
import { eq, res } from "../../check";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  close,
  denOf,
  dirKey,
  eliminate,
  ft,
  lineText,
  pick,
  scrub,
  span,
  through,
  wr,
  type Line,
} from "./kit";
import { lineOf, q as qn, qmeet, qthrough, qtex } from "./read";

const KEY = "three-line-centroid";
/** 꼭짓점 셋 */
type Args = [
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
];
const BRANCH = ["한 직선이 x=c · y=c 꼴", "셋 다 기울어짐"] as const;

function parts(...[x1, y1, x2, y2, x3, y3]: Args) {
  const V: Pt[] = [
    [x1, y1],
    [x2, y2],
    [x3, y3],
  ];
  // 직선 i 는 꼭짓점 i 의 대변(나머지 두 꼭짓점을 지난다)
  const L = [0, 1, 2].map((i) =>
    through(V[(i + 1) % 3]!, V[(i + 2) % 3]!),
  ) as Line[];
  const G: Pt = [(x1 + x2 + x3) / 3, (y1 + y2 + y3) / 3];
  const answer = G[0] + G[1];
  // 한 꼭짓점을 두 번: (2Vi + Vj)/3
  const twice: number[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      if (i !== j)
        twice.push((2 * (V[i]![0] + V[i]![1]) + V[j]![0] + V[j]![1]) / 3);
  return { V, L, G, answer, twice };
}

const flat = (l: Line) => close(l[0], 0) || close(l[1], 0);

function bad(...a: Args): string | false {
  const [x1, y1, x2, y2, x3, y3] = a;
  if ((x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1) === 0)
    return "세 점이 한 직선 위에 있다";
  const { L, G, answer, twice } = parts(...a);
  const flats = L.filter(flat).length;
  return (
    (flats > 1 && "x=c · y=c 꼴이 둘이다") ||
    (L.some(
      (l) => Math.abs(l[0]) > 3 || Math.abs(l[1]) > 3 || Math.abs(l[2]) > 9,
    ) &&
      "계수가 크다") ||
    (L.some((l) => !l[2]) && "원점을 지나는 직선이 있다") ||
    (G.some((g) => denOf(g) > 3) && "무게중심이 복잡하다") ||
    (close(answer, 0) && "정답이 0 이다") ||
    (twice.some((t) => close(t, answer)) &&
      "한 꼭짓점을 두 번 세어도 정답이다") ||
    (denOf(answer) > 3 && "정답이 복잡하다")
  );
}

function* candidates(): Generator<Args> {
  for (const x1 of span(-4, 4))
    for (const y1 of span(-4, 4))
      for (const x2 of span(-4, 4))
        for (const y2 of span(-4, 4)) {
          if (x2 < x1 || (x2 === x1 && y2 <= y1)) continue;
          for (const x3 of span(-4, 4))
            for (const y3 of span(-4, 4)) {
              if (x3 < x2 || (x3 === x2 && y3 <= y2)) continue;
              yield [x1, y1, x2, y2, x3, y3];
            }
        }
}
let pool: Args[] | undefined;
const all = () => {
  if (pool) return pool;
  const ok = [...candidates()].filter((a) => !bad(...a));
  const hasFlat = (a: Args) => parts(...a).L.some(flat);
  return (pool = [
    ...pick(ok.filter(hasFlat), `${KEY}:${BRANCH[0]}`, 1500),
    ...pick(
      ok.filter((a) => !hasFlat(a)),
      `${KEY}:${BRANCH[1]}`,
      1500,
    ),
  ]);
};

export const threeLineCentroid = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "세 직선으로 둘러싸인 삼각형의 무게중심",
  ability: "calculation",
  plan: "세 직선을 둘씩 짝지어 연립해 세 꼭짓점을 구하고, 세 꼭짓점의 좌표의 평균으로 무게중심을 구한다.",
  why: "세 직선에서 짝 셋을 빠짐없이 지어 꼭짓점 셋을 얻는 판단이 무게중심의 공식에 더해진다.",
  concepts: [1],
  pre: [],
  bundle: "교점으로 만든 도형",
  prompt: `세 직선 $@=0$, $@=0$, $@=0$으로 둘러싸인 삼각형의 무게중심의 좌표를 $(a, b)$라 할 때, $a+b$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "꼭짓점은 -4 ~ 4 의 정수. 세 직선은 계수 절댓값 3 이하 · 상수항 절댓값 9 이하이고 원점을 지나지 않는다",
    when: "x=c · y=c 꼴의 직선은 많아야 하나다. 무게중심의 좌표는 분모 3 이하이고 a+b 는 0 이 아니다. 한 꼭짓점을 두 번 센 값은 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "계수 절댓값 3 이하 · 상수항 절댓값 9 이하",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => {
      const { G } = parts(...a);
      return [`G:${ft(G[0])},${ft(G[1])}`];
    },
    same: (...a) => [`tc:${dirKey(parts(...a).L)}`],
    count: 8,
    drop: (...a) => {
      const { V } = parts(...a);
      // 묶음의 바탕(두 직선의 교점 하나)만: 교점 하나와 나머지 한 꼭짓점을 두 번 — 첫 짝으로 대표한다
      return `$${ft((2 * (V[0]![0] + V[0]![1]) + V[1]![0] + V[1]![1]) / 3)}$`;
    },
    audit(...a) {
      // 다른 길: 세 직선을 다시 연립한 교점이 꼭짓점이다
      const { V, L } = parts(...a);
      for (let i = 0; i < 3; i++) {
        const [l, m] = [L[(i + 1) % 3]!, L[(i + 2) % 3]!];
        const det = l[0] * m[1] - m[0] * l[1];
        const x = (l[1] * m[2] - m[1] * l[2]) / det;
        const y = (m[0] * l[2] - l[0] * m[2]) / det;
        if (!close(x, V[i]![0]) || !close(y, V[i]![1]))
          return "두 직선의 교점이 꼭짓점이 아니다";
      }
      return false;
    },
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const { V, L, G, answer } = parts(...a);
    const name = ["첫째", "둘째", "셋째"];
    const pt = (X: Pt) => `(${ft(X[0])}, ${ft(X[1])})`;
    // 꼭짓점 i 는 직선 i+1 과 i+2 의 교점
    const pair = (i: number) => {
      const [j, k] = [(i + 1) % 3, (i + 2) % 3].sort();
      return `${name[j]} · ${name[k]} 직선을 연립한다. ${eliminate(L[j]!, L[k]!, [`${name[j]} 식`, `${name[k]} 식`])} 곧 꼭짓점 $${pt(V[i]!)}$을 얻는다.`;
    };
    const sx = V.map((X) => wr(X[0])).join("+");
    const sy = V.map((X) => wr(X[1])).join("+");
    return scrub({
      branch: BRANCH[L.some(flat) ? 0 : 1]!,
      slots: L.map(lineText),
      answer: `$${ft(answer)}$`,
      steps: [
        `세 직선의 식을 차례로 첫째 식 $${lineText(L[0]!)}=0$, 둘째 식 $${lineText(L[1]!)}=0$, 셋째 식 $${lineText(L[2]!)}=0$이라 한다. 삼각형의 꼭짓점은 두 직선씩 짝지은 세 짝의 교점이다.`,
        pair(2),
        pair(1),
        pair(0),
        `무게중심의 좌표는 $a=\\dfrac{${sx}}{3}=${ft(G[0])}$, $b=\\dfrac{${sy}}{3}=${ft(G[1])}$이다.`,
        `따라서 $a+b=${ft(answer)}$이다.`,
      ],
    });
  },
  check(slots) {
    const L = slots.map((s) => lineOf(s));
    const V = [0, 1, 2].map((i) => qmeet(L[(i + 1) % 3]!, L[(i + 2) % 3]!));
    const two = qn(2);
    const mid = (i: number, j: number) =>
      [
        V[i]![0].add(V[j]![0]).div(two),
        V[i]![1].add(V[j]![1]).div(two),
      ] as const;
    // 두 중선의 교점
    const G = qmeet(qthrough(V[0]!, mid(1, 2)), qthrough(V[1]!, mid(0, 2)));
    return res(`$${qtex(G[0].add(G[1]))}$`, [eq("a", G[0]), eq("b", G[1])]);
  },
});
