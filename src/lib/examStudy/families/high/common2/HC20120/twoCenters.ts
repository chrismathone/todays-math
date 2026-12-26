/** 20-5 처음 점을 문자로 놓으면 같은 점을 빼고 더하는 항이 지워진다. */
import { n, need, res, eq } from "../../check";
import { spec } from "../../spec";
import { direction, minusText, plusText, pt, readPoint, scrub } from "./kit";

type Args = [
  f: number,
  h: number,
  k: number,
  p: number,
  q: number,
  x?: number,
  y?: number,
  c?: number,
];
const CASES: Args[] = [
  [3, -2, 1, -1, 6],
  [2, -5, -3, -2, 1, -3, 2, 8],
  [1, 3, -5, -5, -1],
  [2, 5, 1, 3, 6, 2, 3, 3],
  [1, 1, 2, 4, -3],
  [2, 3, 4, 1, -2, 2, 2, -8],
];
const BRANCH = ["처음 점과 무관한 이동량", "마지막 점의 위치"] as const;
function solve(
  f: number,
  h: number,
  k: number,
  p: number,
  q: number,
  x = 0,
  y = 0,
  c = 0,
) {
  const i = 2 * h - x,
    j = 2 * k - y;
  const u = 2 * p - i,
    v = 2 * q - j;
  const dx = u - x,
    dy = v - y;
  const ask = (s: number, t: number) =>
    f === 2 ? -(c + t) / s : f === 3 || f === 1 ? s - t : s + t;
  const answer = f === 2 ? ask(u, v) : ask(p, q);
  const slips =
    f === 2
      ? [
          [x - dx, y - dy],
          [i, j],
          [2 * p - x, 2 * q - y],
          [x, y],
          [dx, dy],
          [x + dx / 2, y + dy / 2],
          [u, y],
          [x, v],
          [2 * p + i, 2 * q + j],
          [p - i, q - j],
          [v, u],
          [x + 2 * (p + h), y + 2 * (q + k)],
        ]
      : [
          [h - dx / 2, k - dy / 2],
          [h + dx, k + dy],
          [dx / 2, dy / 2],
          [h, k],
          [h + dx / 2, k],
          [h, k + dy / 2],
          [dx - h, dy - k],
          [-h + dx / 2, -k + dy / 2],
        ];
  const wrong = slips.map(([s, t]) => ask(s!, t!));
  if (f === 2) wrong.push((c - v) / u, -answer, ask(-x, -y), ask(y, x));
  else wrong.push(ask(h + dy / 2, k + dx / 2), ask(q, p));
  return { u, v, dx, dy, answer, wrong };
}
function bad(...g: Args) {
  const [f, h, k, p, q, x, y, c] = g;
  const { u, v, dx, dy, answer, wrong } = solve(...g);
  if (!dx || !dy || Math.abs(dx) === Math.abs(dy)) return "옮김";
  if (f === 2 ? !x || !y || !c || !u || !v : g.length !== 5)
    return "처음 점의 조건";
  if (
    !Number.isInteger(answer) ||
    !answer ||
    [h, k, ...(f === 2 ? [p, q, x!, y!, c!] : [dx, dy])]
      .map(Math.abs)
      .includes(Math.abs(answer))
  )
    return "답";
  if (wrong.includes(answer)) return "차례 또는 한 번만 한 값";
  return false;
}
const cond = (c: number) => plusText("ax+y", c) + "=0";
function slots(...g: Args) {
  const [f, h, k, p, q, x, y, c] = g;
  return f === 2
    ? [pt(x!, y!), pt(h, k), pt(p, q), cond(c!)]
    : [pt(h, k), String(2 * (p - h)), String(2 * (q - k))];
}
const start =
  "점 $\\mathrm{P}$를 먼저 점 $@$에 대하여 대칭이동한 다음, 이어서 점 $(a, b)$에 대하여 대칭이동하면 점 $\\mathrm{P}$가 $x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동한다. 이때 ";
export const twoCenters = spec<Args>({
  key: "two-centers",
  format: "단답형",
  difficulty: "응용",
  title: "두 점에 대한 잇단 대칭이동",
  ability: "calculation",
  plan: "첫 대칭점의 두 좌표를 다음 대칭이동에 넣고, 처음 점과 마지막 점의 좌표 차를 두 중심의 좌표로 나타낸다.",
  why: "두 번의 대칭이동에서 중심을 쓰는 순서를 가리고 옮긴 양 또는 직선 위의 조건으로 상수를 구한다.",
  concepts: [1, 3],
  pre: [],
  bundle: "잇단 대칭",
  prompt: [
    start + "$a+b$의 값을 구하시오.",
    start + "$a-b$의 값을 구하시오.",
    "점 $\\mathrm{P}@$를 먼저 점 $@$에 대하여 대칭이동한 다음, 이어서 점 $@$에 대하여 대칭이동한 점이 직선 $@$ 위에 있을 때, 상수 $a$의 값을 구하시오.",
    start + "$a-b$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "중심과 처음 점의 좌표는 절댓값 6 이하, 이동량은 절댓값 16 이하의 정수이다. 두 중심의 두 좌표가 모두 다르다.",
    when: "중심의 차례를 바꾸거나 좌표 차를 두 배 하지 않거나 한 번만 대칭이동한 값은 답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "점에 대한 대칭이동 두 번 · 좌표 차 또는 직선에 대입",
    each: () => CASES,
    count: 6,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (_, h, k, p, q) => [`h2f20:seq:${direction(p - h, q - k)}`],
    drop: (...g) => `$${solve(...g).wrong[0]}$`,
    audit(...g) {
      return (
        byText(slots(...g), g[0]).answer !== solve(...g).answer &&
        "두 중점의 식과 다르다"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("두 중심을 확인한다.");
    const [f, h, k, p, q, x, y, c] = g;
    const { u, v, dx, dy, answer } = solve(...g);
    const steps = [
      "한 점을 대칭이동하면 대칭의 중심은 처음 점과 옮긴 점을 잇는 선분의 중점이다.",
      `처음 점의 좌표를 $(x, y)$라 하면 점 $${pt(h, k)}$에 대하여 대칭이동한 점의 좌표는 $(${2 * h}-x, ${2 * k}-y)$이다.`,
    ];
    if (f === 2) {
      steps.push(
        `이 점을 다시 점 $${pt(p, q)}$에 대하여 대칭이동하면 $(${2 * p}-(${2 * h}-x), ${2 * q}-(${2 * k}-y))$, 곧 $(${plusText("x", dx)}, ${plusText("y", dy)})$이다.`,
        `따라서 두 대칭이동은 $x$축의 방향으로 $${dx}$만큼, $y$축의 방향으로 $${dy}$만큼 평행이동하는 것과 같다. 점 $\\mathrm{P}${pt(x!, y!)}$는 점 $${pt(u, v)}$로 옮겨진다.`,
        `이 점이 직선 $${cond(c!)}$ 위에 있으므로 $${plusText(plusText(u === 1 ? "a" : u === -1 ? "-a" : `${u}a`, v), c!)}=0$에서 $a=${answer}$이다.`,
      );
    } else
      steps.push(
        `이어 점 $(a,b)$에 대하여 대칭이동하면 $(2a-(${2 * h}-x), 2b-(${2 * k}-y))$, 곧 $(${minusText("x+2a", 2 * h)}, ${minusText("y+2b", 2 * k)})$이다.`,
        `따라서 $${minusText("2a", 2 * h)}=${dx}$, $${minusText("2b", 2 * k)}=${dy}$에서 $a=${p}$, $b=${q}$이다.`,
        f
          ? `그러므로 $a-b=${minusText(p, q)}=${answer}$이다.`
          : `그러므로 $a+b=${plusText(p, q)}=${answer}$이다.`,
      );
    return scrub({
      form: f,
      branch: BRANCH[f === 2 ? 1 : 0],
      slots: slots(...g),
      answer: `$${answer}$`,
      steps,
    });
  },
  check(s, f) {
    const t = byText(s.map(String), f);
    return res(n(t.answer), ...t.facts.map(([a, k]) => [eq(a, k)]));
  },
});
// 처음 점을 원점으로 놓거나 주어진 점을 쓰고 두 중점 조건을 따로 확인한다.
function byText(s: string[], f: number) {
  const [h, k] = readPoint(s[f === 2 ? 1 : 0]!);
  const [x, y] = f === 2 ? readPoint(s[0]!) : [0, 0];
  const [a, b] =
    f === 2
      ? readPoint(s[2]!)
      : [(Number(s[1]) + 2 * h) / 2, (Number(s[2]) + 2 * k) / 2];
  const u = a + (a - h) - (h - x),
    v = b + (b - k) - (k - y);
  if (f !== 2)
    return {
      answer: f ? a - b : a + b,
      facts: [
        ["a", a],
        ["b", b],
      ] as const,
    };
  const m = /^ax\+y([+-]\d+)=0$/.exec(s[3]!.trim());
  need(!!m && !!u, "마지막 직선의 조건을 확인한다.");
  const answer = -(Number(m![1]) + v) / u;
  return { answer, facts: [["a", answer]] as const };
}
