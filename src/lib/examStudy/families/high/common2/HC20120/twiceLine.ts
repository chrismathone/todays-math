/** 20-6 직선의 식에 대칭이동을 한 번씩 적용한다. 거꾸로 읽어도 답이 같은 직선은 내지 않는다. */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { flip, about } from "../HC20119/kit";
import {
  lineOf,
  pt,
  readLine,
  readPoint,
  poly,
  plusText,
  scrub,
  direction,
  type Line,
} from "./kit";

type Args = [
  form: number,
  a: number,
  b: number,
  c: number,
  h: number,
  k: number,
];
const CASES: Args[] = [
  [0, 1, -2, 8, 0, 0],
  [6, 1, -3, 9, 1, 3],
  [1, 1, -4, 7, 0, 0],
  [7, 7, 1, -6, 2, -2],
  [3, 1, 5, 8, 0, 0],
  [5, 6, -1, 8, -2, -3],
];
const ORDER: [number, number][] = [
  [0, 3],
  [1, 3],
  [3, 0],
  [3, 1],
  [4, 0],
  [4, 1],
  [4, 3],
  [0, 4],
  [1, 4],
  [3, 4],
];
const BRANCH = ["좌표축과 직선", "점과 직선"] as const;
const label = (m: number) => (m === 4 ? "점 $@$에 대하여" : about(m));
function move([a, b, c]: Line, m: number, h: number, k: number): Line {
  if (m === 4) return [a, b, -c - 2 * (a * h + b * k)];
  const [r, s] = flip(m, a, b);
  return r < 0 ? [-r, -s, -c] : [r, s, c];
}
function solve(
  f: number,
  a: number,
  b: number,
  c: number,
  h: number,
  k: number,
) {
  const [i, j] = ORDER[f]!;
  const first: Line = [a, b, c];
  const act = (m: number, t: number) => move(move(first, m, h, k), t, h, k);
  const mid = move(first, i, h, k),
    last = act(i, j);
  const [r, s, w] = last;
  const sign = f === 7 ? -1 : 1;
  const value = ([d, e, l]: Line) => -(d + sign * l) / e;
  const slips = [
    value(act(j, i)),
    value(mid),
    value(move(first, j, h, k)),
    value(first),
    -r / s,
    (-sign * w) / s,
    (-r + sign * w) / s,
    (r - sign * w) / s,
    (r + sign * w) / s,
  ];
  if (j === 4) {
    const [x, y, t] = mid;
    slips.push(value([x, -y, t + 2 * y * k]), value([-x, y, t + 2 * x * h]));
  }
  for (const z of [0, 1, 2, 3, 4]) {
    if (z !== i) slips.push(value(act(z, j)));
    if (z !== j) slips.push(value(act(i, z)));
  }
  return { mid, last, m: -r / s, t: -w / s, answer: value(last), slips };
}
function bad(...g: Args) {
  const [f, a, b, c, h, k] = g;
  if (!ORDER[f] || !a || !b || a === Math.abs(b) || !c) return "처음 직선";
  if (f < 4 ? h || k : !h || !k || h === k) return "중심";
  const { mid, last, answer, slips } = solve(...g);
  if (
    Math.abs(last[1]) !== 1 ||
    !mid[2] ||
    !last[2] ||
    !answer ||
    g.slice(1).map(Math.abs).includes(Math.abs(answer))
  )
    return "절편 또는 답";
  if (slips.includes(answer)) return "한 번만 하거나 차례를 바꾼 값이 같다";
  return false;
}
const slots = (
  f: number,
  a: number,
  b: number,
  c: number,
  h: number,
  k: number,
) => (f < 4 ? [lineOf(a, b, c)] : [lineOf(a, b, c), pt(h, k)]);
const vars = [
  ["x", "-y"],
  ["-x", "y"],
  ["-x", "-y"],
  ["y", "x"],
];
function explain(l: Line, m: number, h: number, k: number) {
  const [x, y] = m === 4 ? [`${2 * h}-x`, `${2 * k}-y`] : vars[m]!;
  const [a, b, c] = l;
  const put = (v: string) => (v === "x" || v === "y" ? v : `(${v})`);
  const sub = poly([
    [a, put(x!)],
    [b, put(y!)],
    [c, ""],
  ]);
  const change =
    m === 0
      ? "$y$ 대신 $-y$를"
      : m === 1
        ? "$x$ 대신 $-x$를"
        : `$x$ 대신 $${x}$, $y$ 대신 $${y}$를`;
  const title = m === 4 ? `점 $${pt(h, k)}$에 대하여` : about(m);
  return `${title} 대칭이동하면 $${lineOf(...l)}$에 ${change} 넣은 $${sub}=0$이 된다. 정리하면 $${lineOf(...move(l, m, h, k))}$이다.`;
}
export const twiceLine = spec<Args>({
  key: "twice-line",
  format: "단답형",
  difficulty: "응용",
  title: "두 번 대칭이동한 직선의 방정식",
  ability: "calculation",
  plan: "각 대칭이동에서 옮긴 점을 처음 직선으로 되돌리는 좌표를 식에 넣는다. 첫 식을 정리한 다음 둘째 대칭이동을 한다.",
  why: "이 직선에서는 대칭이동의 차례를 바꾸면 결과가 달라진다. 일차항과 상수항을 함께 옮겨 기울기와 절편을 구한다.",
  concepts: [1, 3],
  pre: [],
  bundle: "잇단 대칭",
  prompt: ORDER.map(
    ([i, j], form) =>
      `직선 $@$을 먼저 ${label(i)} 대칭이동한 다음, 이어서 ${label(j)} 대칭이동한 직선의 방정식이 $y=ax+b$일 때, 상수 $a$, $b$에 대하여 $${form === 7 ? "a-b" : "a+b"}$의 값을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "기울기의 절댓값이 1이 아닌 직선이다. 두 축에 나란하지 않고 원점을 지나지 않는다. 옮긴 직선의 기울기와 절편은 0이 아닌 정수이다.",
    when: "차례를 바꾸거나 한 번만 하거나 축과 원점을 바꾸거나 기울기나 절편의 부호만 바꾸면 답이 다르다.",
    branch: BRANCH.join(" / "),
    load: "두 대칭이동의 순서와 직선의 기울기 · 절편",
    each: () => CASES,
    count: 6,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_, a, b) => [`h2f20:twice:${direction(a, b)}`],
    drop: (...g) => `$${solve(...g).slips[0]}$`,
    audit(...g) {
      return (
        byText(slots(...g), g[0]).answer !== solve(...g).answer &&
        "두 점을 옮긴 식과 다르다"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("조건을 확인한다.");
    const [f, a, b, c, h, k] = g;
    const [i, j] = ORDER[f]!;
    const { mid, m, t, answer } = solve(...g);
    const steps = [
      "한 단계에서 같은 축이나 같은 중심에 대하여 두 번 대칭이동하면 처음 점으로 돌아온다. 각 단계에서 옮긴 점의 좌표로 직전 점의 좌표를 나타내어 직전 직선의 식에 대입한다. 두 단계를 모두 되짚을 때는 둘째 이동부터 되짚는다.",
      "먼저 " + explain([a, b, c], i, h, k),
      "이어서 " + explain(mid, j, h, k),
      `따라서 $y=${plusText(`${m}x`, t)}$이므로 $a=${m}$, $b=${t}$이다. 그러므로 $${f === 7 ? "a-b" : "a+b"}=${plusText(m, f === 7 ? -t : t)}=${answer}$이다.`,
    ];
    return scrub({
      form: f,
      branch: BRANCH[f < 4 ? 0 : 1],
      slots: slots(...g),
      answer: `$${answer}$`,
      steps,
    });
  },
  check(s, f) {
    const r = byText(s.map(String), f);
    return res(n(r.answer), [eq("a", r.m)], [eq("b", r.t)]);
  },
});
// 처음 직선의 두 축과 만나는 점을 옮겨 새 직선의 기울기와 절편을 다시 정한다.
function byText(s: string[], f: number) {
  const [a, b, c] = readLine(s[0]!);
  const [h, k] = f < 4 ? [0, 0] : readPoint(s[1]!);
  const follow = (x: number, y: number) => {
    for (const op of ORDER[f]!) {
      if (op === 0) y = -y;
      else if (op === 1) x = -x;
      else if (op === 3) [x, y] = [y, x];
      else {
        x = 2 * h - x;
        y = 2 * k - y;
      }
    }
    return [x, y] as const;
  };
  const [x, y] = follow(-c / a, 0),
    [u, v] = follow(0, -c / b);
  need(!!c && Number.isFinite(x + u) && x !== u, "서로 다른 두 점을 확인한다.");
  const m = Math.round((v - y) / (u - x)),
    t = Math.round(y - m * x);
  need(
    Math.abs(m * (u - x) - (v - y)) < 1e-8 && Math.abs(t + m * x - y) < 1e-8,
    "기울기 또는 절편이 정수가 아닙니다.",
  );
  return { m, t, answer: f === 7 ? m - t : m + t };
}
