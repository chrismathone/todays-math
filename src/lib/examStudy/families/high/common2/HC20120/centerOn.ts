/** 20-2 대칭의 중심이 직선 위에 있을 조건. 두 좌표의 합을 직선에 넣을 때 상수항을 두 배 한다. */
import { eq, n, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { direction, lineOf, plusText, poly, readLine, scrub } from "./kit";

type Args = [
  both: number,
  p: number,
  q: number,
  r: number,
  d: number,
  e: number,
  c: number,
];
const BRANCH = ["한 점에만 미지수", "두 점에 미지수"] as const;
// 보기 넷 모두 실제로 정수가 되는 직선만 남긴다.
const CASES: Args[] = [
  [0, -7, -6, 3, 1, -2, 3],
  [1, -6, 7, 7, 3, -4, -4],
  [0, 3, -5, -7, 2, -3, 8],
  [1, -5, -2, 7, 2, -3, 2],
  [0, -5, 6, 7, 1, -4, -3],
  [2, 4, -6, -2, 3, -2, -10],
];

function solve(
  both: number,
  p: number,
  q: number,
  r: number,
  d: number,
  e: number,
  c: number,
) {
  // 가로와 세로의 합에 곱할 수와 상수항을 바꾸어 같은 방식으로 끝까지 푼다.
  // 마지막 조건에서는 직선의 위치도 a에 따라 달라진다.
  if (both === 2) {
    const sub = (x: number, y: number, k: number) =>
      -(x * q + y * (p + r) + 2 * k * c) / (x + y + 2 * k);
    return {
      answer: sub(d, e, 1),
      wrong: [
        sub(d, e, 0.5),
        sub(d, e, -1),
        sub(2 * d, e, 1),
        -(d * q + e * r + c) / (e + 1),
      ],
      slips: [
        -(e * p + c) / (d + 1),
        sub(e, d, 1),
        sub(d, -e, 1),
        sub(-d, e, 1),
        -(d * q + e * r + c) / (d + e + 1),
      ],
    };
  }
  const value = (u: number, v: number, w: number) =>
    -(u * q + v * (p + r) + w) / (u + v * both);
  const answer = value(d, e, 2 * c);
  const wrong = [
    value(d, e, c),
    value(d, e, -2 * c),
    value(2 * d, e, 2 * c),
    value(d, 2 * e, 2 * c),
  ];
  const slips = [
    -(e * p + c) / d,
    both ? -(d * q + c) / e - r : NaN,
    value(e, d, 2 * c),
    value(d, -e, 2 * c),
    value(-d, e, 2 * c),
  ];
  if (d === 1 && !both) wrong[3] = value(e, d, 2 * c);
  return { answer, wrong, slips };
}
function bad(...g: Args) {
  const [both, p, q, r, d, e, c] = g;
  const { answer, wrong, slips } = solve(...g);
  const values = [answer, ...wrong];
  if (
    values.some((t) => !Number.isInteger(t) || !t || Math.abs(t) > 26) ||
    new Set(values.map(Math.abs)).size < 5
  )
    return "보기가 겹치거나 범위를 벗어남";
  if (
    [p, q, r, d, e, c].map(Math.abs).includes(Math.abs(answer)) ||
    slips.includes(answer)
  )
    return "오류 또는 발문의 수와 같다";
  if (answer === q || p === r + Number(!!both) * answer || !c || !d || !e)
    return "축에 나란한 선분이나 직선";
  if (
    wrong.filter((t) => answer * t > 0).length < 2 ||
    !wrong.some((t) => t * answer < 0)
  )
    return "정답만 고립";
  return false;
}
function slots(
  both: number,
  p: number,
  q: number,
  r: number,
  d: number,
  e: number,
  c: number,
) {
  return [
    `(a, ${p})`,
    `(${q}, ${both ? plusText("a", r) : r})`,
    both === 2 ? "3x-2y+a-10=0" : lineOf(d, e, c),
  ];
}
const WHY = [
  "중점의 두 좌표에 모두 두 끝점의 좌표의 합을 그대로 썼다.",
  "중점의 좌표를 넣을 때 직선의 상수항의 부호를 바꾸었다.",
  "중점의 $x$좌표만 두 끝점의 $x$좌표의 합으로 썼다.",
  "중점의 $y$좌표만 두 끝점의 $y$좌표의 합으로 썼다.",
  "중점의 두 좌표를 맞바꾸어 직선의 방정식에 넣었다.",
];
const whyAt = (both: number, d: number, i: number) => {
  if (both === 2)
    return [
      "중점의 두 좌표에 모두 두 끝점의 좌표의 합을 그대로 썼다.",
      "직선의 식에서 $a-10$을 빼는 것으로 읽어 $3x-2y-(a-10)=0$에 중점을 대입했다.",
      WHY[2]!,
      "중점 대신 점 $\\mathrm{B}$의 좌표를 직선의 방정식에 넣었다.",
    ][i]!;
  return WHY[errorAt(both, d, i)]!;
};
const errorAt = (both: number, d: number, i: number) =>
  i === 3 && !both && d === 1 ? 4 : i;
export const centerOn = spec<Args>({
  key: "center-on",
  format: "객관식",
  difficulty: "기본",
  title: "대칭의 중심이 직선 위에 있을 조건",
  ability: "calculation",
  plan: "두 점의 중점이 대칭의 중심이므로 그 좌표를 직선의 방정식에 대입한다.",
  why: "대칭의 중심을 좌표로 나타내어 직선 위에 있다는 조건으로 일차방정식을 세운다.",
  concepts: [1],
  pre: [],
  bundle: "중심",
  prompt:
    "점 $\\mathrm{A}@$를 점 $\\mathrm{M}$에 대하여 대칭이동한 점이 $\\mathrm{B}@$이다. 점 $\\mathrm{M}$이 직선 $@$ 위에 있을 때, 상수 $a$의 값은?",
  args: [],
  more: {
    domain:
      "두 점의 좌표에 든 수는 절댓값 7 이하, 직선의 상수항은 한 경우에만 미지수를 포함한다. 직선의 일차항의 계수의 절댓값은 4 이하, 상수항의 절댓값은 17 이하인 정수이다.",
    when: "중점의 한 좌표나 두 좌표를 두 배 하거나 두 좌표를 맞바꾸거나 상수항의 부호를 바꾸면 서로 다른 정수 오답이 된다. 한 끝점을 대입한 값도 답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "중점의 좌표와 일차방정식",
    count: 6,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (both, p, q, r, d, e, c) => {
      const a = solve(both, p, q, r, d, e, c).answer;
      return [
        // 직선에도 a가 들어가면 양 끝을 한 직선 위의 고정된 중점으로 제한하는 꼴과 구분한다.
        both === 2
          ? `h2f20:moving:${direction(d, e)}:${direction(a - q, p - r - a)}`
          : `end:1:1:${direction(a - q, p - r - Number(!!both) * a)}`,
        `h2f20:center-line:${direction(d, e)}:${Math.abs(2 * c + d * q + e * (p + r)) / Math.abs(d + Number(!!both) * e + (both === 2 ? 2 : 0))}`,
      ];
    },
    drop: (...g) => `$${solve(...g).wrong[0]}$`,
    audit(...g): string | false {
      const row = centerOn.make(...g);
      const got = byText(row.slots.map(String));
      if (got !== solve(...g).answer) return "중점이 직선 위에 있지 않다";
      return (
        row.wrong!.some(
          ([t, why], i) =>
            t !==
              `$${byText(row.slots.map(String), errorAt(g[0], g[4], i))}$` ||
            why !== whyAt(g[0], g[4], i),
        ) && "보기와 오류의 셈이 다르다"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("조건을 확인한다.");
    const [both, p, q, r, d, e, c] = g;
    const { answer, wrong } = solve(...g);
    const x = plusText("a", q),
      y = both ? plusText("a", p + r) : String(p + r);
    const reduced = poly([
      [d + Number(!!both) * e + (both === 2 ? 2 : 0), "a"],
      [d * q + e * (p + r) + 2 * c, ""],
    ]);
    const choices: Wrong[] = wrong.map((v, i) => [`$${v}$`, whyAt(both, d, i)]);
    const subst = poly([
      [d, `(${x})`],
      [both ? e : e * (p + r), both ? `(${y})` : ""],
      ...(both === 2 ? [[2, "(a-10)"] as const] : [[2 * c, ""] as const]),
    ]);
    return scrub({
      branch: BRANCH[Number(!!both)]!,
      slots: slots(...g),
      answer: `$${answer}$`,
      wrong: choices,
      steps: [
        `점 $\\mathrm{M}$은 선분 $\\overline{\\mathrm{AB}}$의 중점이므로 그 좌표는 $\\left(\\dfrac{${x}}{2}, ${both ? `\\dfrac{${y}}{2}` : String((p + r) / 2)}\\right)$이다.`,
        `이 점이 직선 $${slots(...g)[2]}$ 위에 있으므로 좌표를 대입하고 양변에 $2$를 곱하면 $${subst}=0$이다.`,
        `정리하면 $${reduced}=0$이므로 $a=${answer}$이다.`,
      ],
    });
  },
  check(s) {
    const a = byText(s.map(String));
    return res(n(a), [eq("a", a)]);
  },
});

// 두 점의 좌표를 문자 값에 따라 읽고 직선의 좌변이 0이 되는 값을 구한다.
function byText(s: string[], mistake = -1) {
  const m = /^\(a, (-?\d+)\)$/.exec(s[0]!.trim());
  const t = /^\((-?\d+), (a)?([+-]?\d+)\)$/.exec(s[1]!.trim());
  need(!!m && !!t, "좌표를 읽을 수 없습니다.");
  const moving = s[2]!.includes("+a");
  const [d, e, c] = readLine(s[2]!.replace("+a", ""));
  if (moving && mistake === 3)
    return -(d * Number(t![1]) + e * Number(t![3]) + c) / (e + 1);
  function at(a: number) {
    const x = (a + Number(t![1])) / (mistake === 0 || mistake === 2 ? 1 : 2);
    const y =
      (Number(m![1]) + Number(t![3]) + (t![2] ? a : 0)) /
      (mistake === 0 || mistake === 3 ? 1 : 2);
    return (
      (mistake === 4 ? e * x + d * y : d * x + e * y) +
      (mistake === 1 ? -1 : 1) * (c + (moving ? a : 0))
    );
  }
  need(at(1) !== at(0), "답을 하나로 정할 수 없습니다.");
  return at(0) / (at(0) - at(1));
}
