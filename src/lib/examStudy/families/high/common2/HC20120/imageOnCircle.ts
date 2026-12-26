/** 20-7 대칭이동은 거리를 보존한다. 미지수를 둔 점 대신 중심을 거꾸로 옮긴다. */
import { eq, n, need, res } from "../../check";
import { fracText } from "./kit";
import { spec } from "../../spec";
import { circleText, readEq, usedBefore } from "../HC20119/kit";
import {
  lineOf,
  scrub,
  image,
  readLine,
  readImage,
  pt,
  minusText,
  par,
  type Point,
  direction,
  gcd2,
} from "./kit";

type Args = [
  form: number,
  g: number,
  d: number,
  e: number,
  c: number,
  h: number,
  k: number,
  R: number,
];
const CASES: Args[] = [
  [0, 7, 1, -2, 7, 4, 8, 25],
  [2, 2, 2, -1, 3, -1, 6, 29],
  [1, -4, 1, 2, 14, -5, -2, 18],
  [3, -7, 3, 1, 15, -3, 4, 40],
  [1, 8, 1, 3, -5, 1, -2, 61],
  [2, -2, 3, -1, 8, -7, -3, 45],
];
const BRANCH = ["두 값의 곱", "양수"] as const;

function solve(
  f: number,
  g: number,
  d: number,
  e: number,
  c: number,
  h: number,
  k: number,
  R: number,
) {
  const moved = (a: number, b: number, w: number): Point => {
    const { u, v } = image([h, k], [a, b, w]);
    return [u, v];
  };
  const [u, v] = moved(d, e, c);
  const [m, t] = f % 2 ? [v, u] : [u, v];
  const square = R - (g - t) ** 2;
  const delta = Math.sqrt(square);
  const low = m - delta,
    high = m + delta;
  const answer = f < 2 ? low * high : high;
  // 잘못된 중심에서 생기는 이차방정식도 두 해와 부호 조건까지 확인한다.
  function mistaken([p, q]: Point, r2 = R) {
    const [a, b] = f % 2 ? [q, p] : [p, q];
    const w = r2 - (g - b) ** 2;
    if (w <= 0) return [];
    const s = Math.sqrt(w),
      r = a - s,
      z = a + s;
    return f < 2
      ? [r, z, r * z]
      : [r, z].filter((l) =>
          f === 3 ? image([g, l], [d, e, c]).u < -5 : l > 0,
        );
  }
  const errors: Point[] = [
    [u, k],
    [h, v],
    [h, k],
    [k, h],
    [-k, -h],
    [-h, -k],
    [h, -k],
    [-h, k],
    moved(d, e, 0),
    moved(d, e, -c),
    moved(d, -e, c),
    moved(e, d, c),
    [(h + u) / 2, (k + v) / 2],
  ];
  const slips = errors.flatMap((z) => mistaken(z));
  slips.push(
    ...mistaken([u, v], R * R),
    ...mistaken([u, v], Math.sqrt(R)),
    ...mistaken([u, v], R + (g - t) ** 2 - Math.abs(g - t)),
  );
  if (f < 2) slips.push(low, high, low + high);
  return { u, v, m, t, square, low, high, answer, slips };
}
function bad(...a: Args) {
  const [f, g, d, e, c, h, k, R] = a;
  const { u, v, low, high, t, answer, slips } = solve(...a);
  if (
    !d ||
    !e ||
    !c ||
    !g ||
    !h ||
    !k ||
    !u ||
    !v ||
    !R ||
    u === h ||
    u === v ||
    g === t
  )
    return "중심과 축";
  if (
    ![u, v, low, high].every(Number.isInteger) ||
    !low ||
    !high ||
    low >= high ||
    Math.max(Math.abs(low), Math.abs(high)) > 10
  )
    return "두 정수";
  if (f === 3) {
    const xs = [low, high].map((y) => image([g, y], [d, e, c]).u);
    if (xs[0]! <= -5 || xs[1]! >= -5) return "대칭점 위치";
  }
  if (f >= 2 && !(low < 0 && high > 0)) return "양수 하나";
  if (
    !answer ||
    a.slice(1).map(Math.abs).includes(Math.abs(answer)) ||
    slips.some((z) => Math.abs(z - answer) < 1e-7)
  )
    return "발문 또는 실수";
  if (usedBefore(h, k, R) || usedBefore(u, v, R)) return "앞 차시의 원";
  for (const val of [low, high]) {
    const s = image(f % 2 ? [g, val] : [val, g], [d, e, c]);
    if (![s.u, s.v].every((t) => Math.abs(t * 5 - Math.round(t * 5)) < 1e-7))
      return "대칭점의 분모";
  }
  return false;
}
function slots(
  f: number,
  g: number,
  d: number,
  e: number,
  c: number,
  h: number,
  k: number,
  R: number,
) {
  return [
    f % 2 ? `(${g}, a)` : `(a, ${g})`,
    lineOf(d, e, c),
    circleText(h, k, R),
  ];
}
const stem =
  "점 $\\mathrm{P}@$를 직선 $@$에 대하여 대칭이동한 점이 원 $@$ 위에 있을 때, ";
export const imageOnCircle = spec<Args>({
  key: "image-on-circle",
  format: "단답형",
  difficulty: "응용",
  title: "직선에 대한 대칭점이 원 위에 있을 조건",
  ability: "calculation",
  plan: "원 위의 점과 중심을 각각 대칭이동한 두 점 사이의 거리가 반지름의 길이와 같음을 이용한다.",
  why: "구하려는 점과 원의 중심을 함께 대칭이동하면 거리가 보존된다. 이 조건을 이차방정식으로 옮겨 물음에 맞는 값을 구한다.",
  concepts: [2],
  pre: [],
  bundle: "수선",
  prompt: [
    stem + "실수 $a$의 두 값의 곱을 구하시오.",
    stem + "양수 $a$의 값을 구하시오.",
    stem.replace("위에 있을 때, ", "위에 있다. ") +
      "대칭이동한 점의 $x$좌표가 $-5$보다 작을 때 실수 $a$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "중심과 고정된 좌표는 절댓값 8 이하, 대칭축의 일차항의 계수는 절댓값 3 이하, 상수항은 절댓값 15 이하인 정수이다. 반지름의 제곱은 18 이상 61 이하이다.",
    when: "서로 다른 두 정수 해가 있다. 처음 점을 그대로 넣거나 중심을 맞바꾸거나 축의 상수항을 버리거나 수선의 발을 중심으로 쓴 답이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "대칭점 · 원의 방정식 · 두 해와 부호",
    count: 6,
    each: () => CASES,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => {
      const [, , d, e, , h, k, r] = g;
      const { u, v, square } = solve(...g);
      const shape = (a: number, b: number) =>
        [Math.abs(a), Math.abs(b)].sort((p, q) => p - q).join("|");
      const ratio = gcd2(square, r);
      return [
        `h2f19:circle:${shape(h, k)}|${r}`,
        `h2f19:circle:${shape(u, v)}|${r}`,
        `h2f20:chord:${direction(d, e)}|${square / ratio}:${r / ratio}`,
      ];
    },
    drop: (...g) => {
      const [f, t, , , , h, k, r] = g;
      const [p, q] = f % 2 ? [k, h] : [h, k];
      const root = Math.sqrt(r - (t - q) ** 2);
      return Number.isFinite(root)
        ? f < 2
          ? p * p - root * root
          : p + root
        : "실근 없음";
    },
    audit(...g) {
      const { answer, roots } = byText(
        slots(...g),
        g[0] === 3 ? 2 : g[0] < 2 ? 0 : 1,
      );
      const { low, high } = solve(...g);
      return (
        (answer !== solve(...g).answer ||
          low !== roots[0] ||
          high !== roots[1]) &&
        "대칭점을 원에 넣은 결과와 다르다"
      );
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("두 해를 확인한다.");
    const [f, z, d, e, c, h, k, R] = g;
    const { u, v, m, t, square, low, high, answer } = solve(...g);
    const H = pt((h + u) / 2, (k + v) / 2);
    const through = lineOf(
      Math.abs(e),
      -Math.sign(e) * d,
      Math.sign(e) * (d * k - e * h),
    );
    const projected = (y: number) => {
      const N = d * d + e * e,
        bias = d * z + e * y + c;
      const coords = `${fracText(z * N - d * bias, N)}, ${fracText(y * N - e * bias, N)}`;
      return {
        foot: coords.includes("\\dfrac")
          ? `\\left(${coords}\\right)`
          : `(${coords})`,
        x: fracText(z * N - 2 * d * bias, N),
      };
    };
    const steps = [
      `점 $\\mathrm{P}$의 대칭점을 $\\mathrm{Q}$, 주어진 원의 중심을 $\\mathrm{C}$, 그 중심의 대칭점을 $\\mathrm{D}$라 한다.`,
      "같은 직선에 대하여 두 번 대칭이동하면 처음 점으로 돌아온다. 점 $\\mathrm{Q}$와 점 $\\mathrm{C}$를 각각 옮기면 점 $\\mathrm{P}$와 점 $\\mathrm{D}$가 된다. 대칭이동은 두 점 사이의 거리를 보존하므로 $\\overline{\\mathrm{QC}}=\\overline{\\mathrm{PD}}$이다.",
      `중심 $${pt(h, k)}$를 지나고 대칭축에 수직인 직선은 $${through}$이다. 두 직선의 식을 연립하면 수선의 발은 $${H}$이다.`,
      `수선의 발은 선분 $\\overline{\\mathrm{CD}}$의 중점이므로 점 $\\mathrm{D}$의 좌표는 $${pt(u, v)}$이다.`,
    ];
    const w = `(${minusText("a", m)})^{2}`;
    const subst = f % 2 ? `${par(z - t)}^{2}+${w}` : `${w}+${par(z - t)}^{2}`;
    steps.push(
      `$\\overline{\\mathrm{PD}}^{2}=${R}$에서 $${subst}=${R}$이다. 따라서 $${w}=${square}$이다.`,
      `따라서 $${minusText("a", m)}=\\pm ${Math.sqrt(square)}$에서 $a=${low}$ 또는 $a=${high}$이다.`,
      f < 2
        ? `두 값의 곱은 $${low}\\times ${par(high)}=${answer}$이다.`
        : f === 3
          ? `점 $\\mathrm{P}$에서 대칭축에 내린 수선의 발을 $\\mathrm{H}$라 한다. $a=${low}$일 때와 $a=${high}$일 때의 수선의 발은 각각 $${projected(low).foot}$, $${projected(high).foot}$이다. 선분 $\\overline{\\mathrm{PQ}}$의 중점이 $\\mathrm{H}$이므로 점 $\\mathrm{Q}$의 $x$좌표는 차례로 $${projected(low).x}$, $${projected(high).x}$이다. 따라서 $a=${answer}$이다.`
          : `두 값 중 양수는 $a=${answer}$이다.`,
    );
    return scrub({
      branch: BRANCH[f < 2 ? 0 : 1],
      form: f === 3 ? 2 : f < 2 ? 0 : 1,
      steps,
      slots: slots(...g),
      answer: `$${answer}$`,
    });
  },
  check(s, f) {
    const r = byText(s.map(String), f);
    return res(n(r.answer), ...r.roots.map((t) => [eq("a", t)]));
  },
});
// 원의 중심은 그대로 둔다. P의 대칭점과 중심의 거리 제곱을 세 번 읽어 이차식을 복원한다.
function byText(s: string[], f: number) {
  const m = /^\((a|-?\d+), (a|-?\d+)\)$/.exec(s[0]!.trim());
  need(
    !!m && (m![1] === "a") !== (m![2] === "a"),
    "미지수가 한 곳에 있어야 한다.",
  );
  const l = readLine(s[1]!);
  const circle = readEq(s[2]!.trim());
  const value = (a: number) => {
    const p: Point = [
      m![1] === "a" ? a : Number(m![1]),
      m![2] === "a" ? a : Number(m![2]),
    ];
    // 변조한 칸이 우연히 축 위에 놓이면 그대로 사용한다.
    const [x, y] = l[0] * p[0] + l[1] * p[1] + l[2] === 0 ? p : readImage(p, l);
    return (x - circle.h) ** 2 + (y - circle.k) ** 2 - circle.r2;
  };
  const C = value(0),
    B = (value(1) - value(-1)) / 2;
  const D = B * B - 4 * C;
  need(D > 0, "서로 다른 두 값이 없습니다.");
  const roots = [(-B - Math.sqrt(D)) / 2, (-B + Math.sqrt(D)) / 2].map(
    (t) => Math.round(t * 1e8) / 1e8,
  );
  if (f === 2) {
    const allowed = roots.filter(
      (y) => readImage([Number(m![1]), y], l)[0] < -5,
    );
    need(allowed.length === 1, "가로 좌표 조건");
    return { answer: allowed[0]!, roots };
  }
  need(f === 0 || (roots[0]! < 0 && roots[1]! > 0), "양수가 하나가 아닙니다.");
  return { roots, answer: f === 0 ? roots[0]! * roots[1]! : roots[1]! };
}
