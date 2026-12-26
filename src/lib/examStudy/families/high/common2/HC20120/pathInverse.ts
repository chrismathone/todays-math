/** 20-9 A의 대칭점과 B를 잇는 선분이 꺾인 두 선분의 합을 결정한다. 반대쪽 후보는 실제로 어느 거리가 되는지도 검산한다. */
import { E, eq, int, n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  pt,
  par,
  readPoint,
  readLine,
  pathKey,
  rootText,
  side,
  lineOf,
  poly,
  minusText,
  image,
  scrub,
  unfold,
  fracText,
  type Point,
  type Line,
} from "./kit";
type Args = [
  form: number,
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  t: number,
  h: number,
  k?: number,
];
const ITEMS: Args[] = [
  [0, 1, 8, 1, -5, 13, 4, -3, 2],
  [1, 3, 8, 1, -3, 11, -5, 1, 4],
  [1, 4, -6, 1, 2, 3, -3, 3, -3],
  [2, -1, -7, 2, 3, -3, -3, 68],
  [2, 1, -9, 4, -5, -8, -7, 89],
  [3, -4, 1, 3, -4, -9, -7, 85],
];
const BRANCH = ["거치는 점", "최솟값"] as const;
const A = "\\mathrm{A}",
  B = "\\mathrm{B}",
  P = "\\mathrm{P}",
  R = "\\mathrm{A'}";
const SUM = `\\overline{${A}${P}}+\\overline{${P}${B}}`,
  LEN = `\\overline{\\mathrm{A'B}}`;
const withB = (f: number, t: number, r: number): Point =>
  f % 2 ? [t, r] : [r, t];
const BText = (f: number, t: number) => (f % 2 ? `(${t}, a)` : `(a, ${t})`);
function solve(...g: Args) {
  const [f, x, y, d, e, c, t, h, k] = g;
  const l: Line = [d, e, c],
    first: Point = [x, y];
  const { u, v, h: fx, k: fy } = image(first, l);
  const askY = f % 2 !== 0;
  const read = (p: number, q: number) =>
    askY ? ([q, p] as const) : ([p, q] as const);
  const [m, j] = read(u, v);
  const [a, b] = read(h, k ?? 0);
  // 처음 점을 쓰거나 축의 상수항·부호를 틀린 실제 잘못을 끝까지 따라간다.
  const mistakes: Point[] = [
    [x, y],
    [x, v],
    [u, y],
    [fx, fy],
    [y, x],
    [-x, -y],
    [-y, -x],
    [-x, y],
    [x, -y],
    [x - fx, y - fy],
    [fx - x, fy - y],
  ];
  for (const [D, F, C] of [
    [d, e, 0],
    [d, e, -c],
    [d, -e, c],
    [e, d, c],
  ] as const) {
    const w = image(first, [D, F, C]);
    mistakes.push([w.u, w.v]);
  }
  const candidates = (p: number, q: number) => {
    const [M, J] = read(p, q);
    if (f < 2) {
      if (b === J || (t - b) / (b - J) <= 0) return [];
      return [a + ((a - M) * (t - b)) / (b - J)];
    }
    const rest = h - (t - J) ** 2;
    if (rest < 0) return [];
    const delta = Math.sqrt(rest);
    return [M - delta, M + delta];
  };
  const roots = candidates(u, v);
  const accepted = roots.filter(
    (r) => side(l, withB(f, t, r)) * side(l, first) > 0,
  );
  const answer = accepted[0]!;
  const slips = mistakes.flatMap(([i, j]) => candidates(i, j));
  if (f < 2)
    slips.push(a, b, 2 * a - m, a + ((m - a) * (t - b)) / (b - j), m, j);
  else
    slips.push(
      m + Math.sqrt(h),
      m - Math.sqrt(h),
      m + (h - Math.abs(t - j)) ** 0.5,
      m - (h - Math.abs(t - j)) ** 0.5,
      m + Math.sqrt(h) - Math.abs(t - j),
      m - Math.sqrt(h) + Math.abs(t - j),
    );
  return {
    l,
    first,
    m,
    j,
    a,
    b,
    u,
    v,
    fx,
    fy,
    answer,
    accepted,
    roots,
    slips,
    last: withB(f, t, answer),
  };
}
function bad(...g: Args) {
  const [f, x, y, d, e, c, t, h, k] = g;
  const s = solve(...g);
  const { u, v, l, fx, fy, answer, last, slips } = s;
  if (!d || !e || !c || Math.abs(d) === Math.abs(e) || !x || !y || !t)
    return "처음 점과 직선";
  if (![u, v, fx, fy].every(Number.isInteger) || !u || !v || !fx || !fy)
    return "대칭점 또는 수선의 발";
  if (
    s.accepted.length !== 1 ||
    !Number.isInteger(answer) ||
    !answer ||
    Math.abs(answer) > 10 ||
    g
      .slice(1)
      .map((w) => Math.abs(w!))
      .includes(Math.abs(answer))
  )
    return "답 또는 후보";
  if (f < 2) {
    if (
      !k ||
      side(l, [h, k]) ||
      h === fx ||
      k === fy ||
      (t - s.b) * (s.b - s.j) <= 0 ||
      s.a === s.m
    )
      return "수선의 발 또는 반직선 조건";
  } else {
    if (
      k !== undefined ||
      Number.isInteger(Math.sqrt(h)) ||
      s.roots.length !== 2 ||
      side(l, withB(f, t, s.roots[0]!)) * side(l, withB(f, t, s.roots[1]!)) >= 0
    )
      return "최솟값의 두 후보";
    if (
      t === s.j ||
      Math.abs(answer) === Math.abs(s.roots.find((r) => r !== answer)!)
    )
      return "고정한 좌표";
  }
  if (
    (last[0] === x && last[1] === y) ||
    slips.some((r) => Math.abs(r - answer) < 1e-7)
  )
    return "대칭 또는 제곱의 실수";
  return false;
}
const slots = (
  f: number,
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  t: number,
  h: number,
  k?: number,
) => [pt(x, y), BText(f, t), lineOf(d, e, c), f < 2 ? pt(h, k!) : rootText(h)];
const prefix = `두 점 $${A}@$와 $${B}@$는 직선 $@$의 같은 쪽에 있다. 이 직선 위를 움직이는 점 $${P}$에 대하여 $${SUM}$의 `;
export const pathInverse = spec<Args>({
  key: "path-inverse",
  format: "단답형",
  difficulty: "심화하",
  title: "최단 경로에서 한 끝점의 좌표 구하기",
  ability: "reasoning",
  plan: "한 끝점을 옮겨 두 선분을 곧게 편다. 교점이 두 점 사이에 있는지 또는 길이 조건으로 구한 점이 처음 점과 같은 쪽인지 살핀다.",
  why: "대칭점을 먼저 정한 뒤 최소일 때 만나는 선분의 조건을 식으로 바꾼다. 길이가 주어진 경우에는 직선의 어느 쪽에 놓이는지도 확인한다.",
  concepts: [2, 4],
  pre: [],
  bundle: "최단 거리",
  prompt: [
    prefix +
      `값은 점 $${P}$가 점 $@$에 있을 때 가장 작다. 상수 $a$의 값을 구하시오.`,
    prefix + "최솟값이 $@$일 때, 상수 $a$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "주어진 점의 알려진 좌표는 절댓값 9 이하인 정수이다. 직선은 좌표축에 평행하지 않고 원점이나 처음 두 점을 지나지 않는다. 최솟값은 정수가 아닌 근호로 준다.",
    when: "지나는 점은 수선의 발이 아니며 두 끝점 사이에 있다. 길이를 쓰면 반대쪽에 있는 후보가 하나이다. 대칭을 생략하거나 수선의 발만 쓰거나 축의 부호를 바꾸어도 정답이 되지 않는다.",
    branch: BRANCH.join(" / "),
    load: "대칭점과 등호 조건 · 반직선 또는 두 해 중 한쪽",
    count: 6,
    each: () => ITEMS,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => {
      const v = solve(...g);
      return [pathKey(v.l, v.first, v.last)];
    },
    drop: (...g) =>
      `$${g[0] < 2 ? 2 * solve(...g).a - solve(...g).m : solve(...g).m}$`,
    audit(...g) {
      const t = byText(slots(...g), g[0] < 2 ? 0 : 1),
        a = solve(...g);
      if (t.answer !== a.answer) return "다시 센 값이 다르다";
      if (t.roots.some((z) => !a.roots.includes(z))) return "후보가 다르다";
      return false;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("반직선 또는 직선의 쪽을 확인한다.");
    const [f, x, y, d, e, c, t, h, k] = g;
    const r = solve(...g);
    const { u, v, a, b, m, j, answer, first, l } = r;
    const axis = lineOf(d, e, c);
    const line = `직선 $${axis}$`;
    const steps = [
      unfold(first, l),
      `${line}은 선분 $${A}${R}$의 수직이등분선이므로 $\\overline{${A}${P}}=\\overline{${R}${P}}$이다. 따라서 $${SUM}\\geq ${LEN}$이고, 등호는 점 $${P}$가 선분 $${R}${B}$ 위에 있을 때 성립한다.`,
      `점 $${A}$와 점 $${B}$가 ${line}의 같은 쪽에 있으므로 점 $${B}$는 점 $${R}$의 반대쪽에 있다. 선분 $${R}${B}$가 ${line}과 만나는 점에서 최솟값 $${LEN}$을 얻는다.`,
    ];
    if (f < 2) {
      const X = f ? "x" : "y",
        Y = f ? "y" : "x";
      const dir = fracText(t - b, b - j);
      steps.push(
        `점 $${P}${pt(h, k!)}$는 점 $${R}${pt(u, v)}$와 점 $${B}${BText(f, t)}$를 잇는 선분 위에 있다. 따라서 직선 $${R}${P}$와 직선 $${P}${B}$의 기울기가 같다.`,
        `$${X}$좌표의 차를 비교하면 $\\dfrac{${minusText(t, b)}}{${minusText(b, j)}}=${dir}>0$이므로 $${Y}$좌표의 차에 대해서도 $${minusText("a", a)}=${dir === "1" ? "" : dir}${dir === "1" ? String(a - m) : `(${minusText(a, m)})`}$이다. 따라서 $a=${answer}$이다.`,
      );
    } else {
      const [z1, z2] = r.roots;
      const at = (s: number) => side(l, withB(f, t, s));
      const sideExpr = poly([
        [d, "x"],
        [e, "y"],
        [c, ""],
      ]);
      const unk = `(${minusText("a", m)})^{2}`,
        part = `${par(t - j)}^{2}`;
      steps.push(
        `$${LEN}^{2}=${h}$이므로 $${f % 2 ? part + "+" + unk : unk + "+" + part}=${h}$이다.`,
        `따라서 $${unk}=${h - (t - j) ** 2}$이므로 $a=${z1}$ 또는 $a=${z2}$이다.`,
        `$${sideExpr}$의 값은 점 $${A}$에서 $${side(l, first)}$이고, $a=${z1}$, $a=${z2}$일 때 점 $${B}$에서 각각 $${at(z1!)}$, $${at(z2!)}$이다. 직선의 같은 쪽에서는 이 부호가 같아야 하므로 $a=${answer}$이다.`,
      );
    }
    return scrub({
      form: f < 2 ? 0 : 1,
      branch: BRANCH[f < 2 ? 0 : 1],
      slots: slots(...g),
      answer: `$${answer}$`,
      steps,
    });
  },
  check(s, f) {
    const t = byText(s.map(String), f);
    return res(n(t.answer), ...t.roots.map((w) => [eq("a", w)]));
  },
});
// 독립 검산. 교점은 주어진 점에 대하여 다른 끝점을 반사한 직선으로, 길이는 축 방향과 수직 방향의 거리로 확인한다.
function byText(s: string[], f: number) {
  const A = readPoint(s[0]!),
    [x, y] = A;
  const m = /^\((a|-?\d+), (a|-?\d+)\)$/.exec(s[1]!.trim());
  need(!!m && (m![1] === "a") !== (m![2] === "a"), "미지수의 위치를 확인한다.");
  const [d, e, c] = readLine(s[2]!);
  const q = Number(m![m![1] === "a" ? 2 : 1]);
  const B = (z: number): Point => (m![1] === "a" ? [z, q] : [q, z]);
  const line: Line = [d, e, c];
  const sa = side(line, A),
    N = d * d + e * e;
  need(!!sa, "점이 직선 위에 있습니다.");
  if (f === 0) {
    const [x0, y0] = readPoint(s[3]!);
    need(!side(line, [x0, y0]), "직선을 지나지 않습니다.");
    const [tx, ty] = [x0 - x, y0 - y];
    const mx = N * tx - 2 * d * (d * tx + e * ty),
      my = N * ty - 2 * e * (d * tx + e * ty);
    const ratio = m![1] === "a" ? (q - y0) / my : (q - x0) / mx;
    need(ratio > 0 && Number.isFinite(ratio), "선분의 연장선입니다.");
    const a = m![1] === "a" ? x0 + ratio * mx : y0 + ratio * my;
    need(sa * side(line, B(a)) > 0, "서로 다른 쪽입니다.");
    return { answer: a, roots: [a] };
  }
  const D = int(E(`(${s[3]})^2`));
  // 직선 위의 점을 (−c/d+et,−dt)로 두면 거리의 제곱은 축에 나란한 성분과 수직인 성분의 두 제곱합이다.
  const minimum2 = (a: number) => {
    const [h, k] = B(a);
    const tangent = e * (x - h) - d * (y - k),
      sum = Math.abs(sa) + Math.abs(side(line, [h, k]));
    return (tangent * tangent + sum * sum) / N;
  };
  // 같은 쪽 조건을 먼저 적용해 실제 최솟값으로 검산한다.
  // 축 반대편까지 연장한 식의 후보도 함께 세어 해설의 두 값을 확인한다.
  const roots: number[] = [],
    allowed: number[] = [];
  const bound = Math.ceil(
    Math.sqrt(D) + Math.hypot(x, y) + (2 * Math.abs(sa)) / Math.sqrt(N),
  );
  for (let a = -bound; a <= bound; a++) {
    const [i, j] = B(a);
    const product = sa * side(line, [i, j]);
    if (minimum2(a) === D && product > 0) allowed.push(a);
    if (N * ((x - i) ** 2 + (y - j) ** 2) + 4 * product === N * D)
      roots.push(a);
  }
  need(
    allowed.length === 1 && roots.length === 2 && roots.includes(allowed[0]!),
    "축의 양쪽 후보를 확인한다.",
  );
  return { answer: allowed[0]!, roots };
}
