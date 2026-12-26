/** 20-10 한 일반 직선을 거치는 최단 거리. 거리의 하한과 그 값에 이를 수 있는 까닭을 함께 채점한다. */
import { E, eq, n, res, need } from "../../check";
import { spec, type Marked } from "../../spec";
import {
  rootText,
  ft,
  pt,
  lineOf,
  gcd2,
  scrub,
  readLine,
  readPoint,
  pathKey,
  readImage,
  side,
  image,
  unfold,
  fracText,
  poly,
  type Point,
  type Line,
} from "./kit";
type Args = [
  f: number,
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  u: number,
  v: number,
];
const CASES: Args[] = [
  [0, 2, 1, 1, -3, -9, -5, 3],
  [1, -9, 7, 1, 4, -2, 9, 11],
  [0, 3, 7, 2, 5, -12, 4, 5],
  [1, -3, 2, 2, -1, 13, 8, 9],
  [0, -1, -7, 3, 4, 6, 1, -6],
  [2, -1, 6, 3, 5, 7, 5, -1],
];
const BRANCH = ["최솟값", "거치는 점의 좌표"] as const;
const seg = (s: string) => `\\overline{\\mathrm{${s}}}`;
const S = `${seg("AP")}+${seg("PB")}`;
const heads = `두 점 $\\mathrm{A}@$와 $\\mathrm{B}@$에 대하여 점 $\\mathrm{P}$가 직선 $@$ 위를 움직인다. $${S}$의 `;
const name = ["", "x", "y"];
const slots = (
  _: number,
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  u: number,
  v: number,
) => [pt(x, y), pt(u, v), lineOf(d, e, c)];
const lensq = (x: number, y: number) => x * x + y * y;
const pow = (x: number) => `${x < 0 ? `(${x})` : x}^{2}`;
function join(x: number, y: number, u: number, v: number): Line {
  const d = v - y,
    e = x - u,
    c = u * y - v * x;
  const g = gcd2(gcd2(d, e), c) * (d < 0 || (!d && e < 0) ? -1 : 1);
  return [d / g, e / g, c / g];
}
function solve(
  f: number,
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  u: number,
  v: number,
) {
  const L: Line = [d, e, c],
    A: Point = [x, y],
    B: Point = [u, v];
  const { h, k, u: p, v: q } = image(A, L);
  const C: Point = [p, q];
  const from = (a: number, b: number) => {
    if (!f) return lensq(a - u, b - v);
    const [r, s, w] = join(a, b, u, v);
    return f === 1
      ? (s * c - e * w) / (e * r - d * s)
      : (d * w - r * c) / (e * r - d * s);
  };
  const correct = from(p, q);
  const wrongAxis = [
    [d, e, 0],
    [d, -e, c],
    [e, d, c],
    [d, e, -c],
  ].map(([a, b, w]) => {
    const wrong = image(A, [a!, b!, w!]);
    return from(wrong.u, wrong.v);
  });
  const slips = [
    from(x, y),
    from(p, y),
    from(x, q),
    from(q, p),
    from(h, k),
    from(y, x),
    from(-x, -y),
    from(-y, -x),
    from(x, -y),
    from(-x, y),
    ...wrongAxis,
  ];
  if (f) slips.push(f === 1 ? h : k, from(u, v));
  else slips.push(lensq(p + u, q - v), lensq(p - u, q + v));
  return { L, A, B, C, h, k, p, q, answer: correct, slips };
}
function bad(...g: Args) {
  const [f, x, y, d, e, c, u, v] = g;
  const { L, A, B, p, q, h, k, answer, slips } = solve(...g);
  if (!d || !e || !c || side(L, A) * side(L, B) <= 0)
    return "두 점이 같은 쪽이어야 한다";
  if (
    ![p, q, h, k].every(Number.isInteger) ||
    !p ||
    !q ||
    !h ||
    !k ||
    u === p ||
    v === q ||
    d * (v - y) === e * (u - x)
  )
    return "수선 또는 선분의 위치";
  if (!f && (Number.isInteger(Math.sqrt(answer)) || answer > 180))
    return "근호";
  if (
    f &&
    (!Number.isInteger(answer) ||
      !answer ||
      g.slice(1).map(Math.abs).includes(Math.abs(answer)) ||
      Math.abs(answer) > 10 ||
      !Number.isFinite(slips[0]))
  )
    return "답의 좌표 또는 처음 직선";
  if (slips.some((a) => Math.abs(a - answer) < 1e-8))
    return "틀린 대칭 또는 거리";
  return false;
}
export const pathWritten = spec<Args>({
  key: "path-written",
  format: "서술형",
  difficulty: "심화중",
  title: "한 직선을 거치는 최단 거리와 그 근거",
  ability: "reasoning",
  plan: "한 끝점을 주어진 직선에 대하여 대칭이동하고 등호가 성립하는 점이 실제로 선분 위에 있는지 확인한다.",
  why: "좌표축에 나란하지 않은 직선에 대하여 대칭점을 구하고, 두 거리를 더한 값의 하한과 그 값에 도달하는 조건을 함께 설명한다.",
  concepts: [2, 4],
  pre: [],
  bundle: "최단 거리",
  prompt: [
    heads +
      "최솟값을 구하는 과정을, 그 값이 최솟값이 되는 까닭을 밝혀 서술하시오.",
    ...["x", "y"].map(
      (t) =>
        heads +
        `값이 최소가 되도록 하는 점 $\\mathrm{P}$의 $${t}$좌표를 구하는 과정을, 그때 최소가 되는 까닭을 밝혀 서술하시오.`,
    ),
  ],
  args: [],
  more: {
    domain:
      "원점을 지나지 않고 좌표축에 기울어진 직선과 그 직선의 같은 쪽에 있는 두 점이다. 두 점의 좌표는 절댓값 11 이하의 정수이다.",
    when: "대칭이동을 생략하거나 원점, 좌표축에 대하여 옮기거나 두 좌표만 맞바꾸거나 수선의 발에서 멈추면 답이 다르다. 거리를 물으면 제곱근이 정수가 아니다.",
    branch: BRANCH.join(" / "),
    load: "수선의 발 · 두 거리의 합과 등호 조건 · 거리 또는 교점",
    each: () => CASES,
    count: 6,
    test: bad,
    twin: (...g) => g.join("|"),
    same: (...g) => {
      const { L, A, B } = solve(...g);
      return [pathKey(L, A, B)];
    },
    drop: (...g) =>
      g[0]
        ? `$${fracTextFromOriginal(...g)}$`
        : `$${rootText(solve(...g).slips[0]!)}$`,
    audit(...g) {
      const got = byText(slots(...g), g[0]),
        r = solve(...g);
      if (got.answer !== r.answer || r.p !== got.p || r.q !== got.q)
        return "다른 끝점을 옮겨 얻은 답과 다르다";
      if (!g[0] && (g[6] + r.p) ** 2 + (g[7] - r.q) ** 2 === got.answer)
        return "좌표 합의 실수";
      if (g[0] && Math.abs(r.slips[0]! - got.answer) < 1e-8)
        return "처음 두 점의 직선";
      return false;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("두 점의 위치를 확인한다.");
    const [f, , , d, e, c, u, v] = g;
    const t = solve(...g),
      { L, A, B, p, q, answer } = t;
    const ax = lineOf(...L),
      AX = `직선 $${ax}$`;
    const [j, k] = [side(L, A), side(L, B)];

    const D = image(B, L);
    const alternative =
      Number.isInteger(D.u) && Number.isInteger(D.v)
        ? pt(D.u, D.v)
        : `\\left(${ft(D.u)}, ${ft(D.v)}\\right)`;
    const c1: Marked = [
      `${unfold(A, L).replace("\\mathrm{A'}", "\\mathrm{C}")} ${AX}은 선분 $\\mathrm{AC}$의 수직이등분선이므로 $${seg("AP")}=${seg("CP")}$이다.`,
      "길이의 합과 같은 식과 그 근거 중 하나만 보였다.",
      `점 $\\mathrm{B}$의 대칭점 $\\mathrm{D}${alternative}$를 써도 된다. 수선의 발과 거리로 길이의 합을 나타내고 근거를 밝혀도 만점이다.`,
      `수선의 발 $${pt(t.h, t.k)}$에서 멈추어 그 점을 대칭점으로 잡았다.`,
      undefined,
      { evidence: "길이의 합을 바꿔 쓴 식과 그 근거" },
    ];
    const expr = poly([
      [d, "x"],
      [e, "y"],
      [c, ""],
    ]);
    const c2: Marked = [
      `$${S}=${seg("CP")}+${seg("PB")}\\geq ${seg("CB")}$이고 등호는 점 $\\mathrm{P}$가 선분 $\\mathrm{CB}$ 위에 있을 때 성립한다. $${expr}$의 값이 점 $\\mathrm{C}$에서 $${-j}$, 점 $\\mathrm{B}$에서 $${k}$로 부호가 다르므로 선분 $\\mathrm{CB}$는 ${AX}과 만난다. 이때 길이의 합이 가장 작다.`,
      "이보다 작을 수 없음을 보였으나 그 값이 실제로 얻어지는 까닭을 밝히지 않았다.",
      "선분 $\\mathrm{AD}$와 축의 교점을 쓰거나 거리식으로 최소가 되는 조건을 보여도 된다. 선분이 축을 가로지르면 충분하다. 앞의 실수는 다시 깎지 않는다.",
      `점 $\\mathrm{P}$가 직선 $\\mathrm{CB}$ 위에만 있으면 된다고 보아 점 $\\mathrm{P}$가 두 점 사이에 있음을 확인하지 않았다.`,
      undefined,
      { evidence: "더 작을 수 없는 까닭과 실제로 그 값이 되는 조건" },
    ];

    let c3: Marked, last: string;
    if (f === 0) {
      const wrongD = (u + p) ** 2 + (v - q) ** 2;
      c3 = [
        `$${seg("CB")}^{2}=${pow(u - p)}+${pow(v - q)}=${answer}$이므로 $${seg("CB")}=${rootText(answer)}$이다.`,
        "관계식은 맞으나 길이 계산이 틀리거나 끝나지 않았다.",
        `$${seg("AD")}$의 길이나 수선의 발을 이용해도 된다. 길이를 구하면 충분하며 교점의 좌표는 필요 없다. 앞의 실수는 다시 깎지 않는다.`,
        `가로의 차 대신 합을 사용하여 $${seg("CB")}^{2}=${pow(u + p)}+${pow(v - q)}=${wrongD}$로 보고 $${rootText(wrongD)}$를 얻었다.`,
        undefined,
        { evidence: "두 점 사이의 거리" },
      ];
      last = `따라서 최솟값은 $${rootText(answer)}$이다.`;
    } else {
      const [a, b, z] = join(p, q, u, v);
      const ln = lineOf(a, b, z);
      const mix = gcd2(Math.abs(j), Math.abs(k));
      const i = f === 1 ? "x" : "y";
      const diff = poly([
        [f === 1 ? d * b - e * a : e * a - d * b, i],
        [f === 1 ? c * b - e * z : c * a - d * z, ""],
      ]);
      c3 = [
        `직선 $\\mathrm{CB}$의 방정식은 $${ln}$이다. 이를 $${ax}$과 연립하여 $${f === 1 ? "y" : "x"}$를 소거하면 $${diff}=0$이므로 $${i}=${answer}$이다.`,
        "관계식은 맞으나 필요한 좌표 계산이 틀리거나 끝나지 않았다.",
        `선분 $\\mathrm{CB}$를 $${Math.abs(j) / mix}:${Math.abs(k) / mix}$로 내분하는 점 또는 직선 $\\mathrm{AD}$가 ${AX}과 만나는 점으로 구해도 된다. 요구한 한 좌표만 구해도 만점이다. 앞의 실수는 다시 깎지 않는다.`,
        `직선 $\\mathrm{CB}$ 대신 처음 두 점을 지나는 직선과 대칭축의 교점을 구하여 $${i}=${fracTextFromOriginal(...g)}$로 썼다.`,
        undefined,
        { evidence: "요구한 좌표의 계산" },
      ];
      last = `따라서 점 $\\mathrm{P}$의 $${i}$좌표는 $${answer}$이다.`;
    }
    return scrub({
      branch: BRANCH[f ? 1 : 0],
      form: f,
      slots: slots(...g),
      answer: `$${f ? answer : rootText(answer)}$`,
      steps: ["점 하나를 대칭이동하여 꺾인 선을 곧게 편다.", c1, c2, c3, last],
    });
  },
  check(s, f) {
    const g = byText(s.map(String), f);
    return res(
      f ? n(g.answer) : E(rootText(g.answer)),
      [E(g.perp)],
      [n(g.ac), n(g.bc)],
      f ? [eq(name[f]!, g.answer)] : [eq(`${seg("CB")}^{2}`, g.answer)],
    );
  },
});
function fracTextFromOriginal(
  f: number,
  x: number,
  y: number,
  d: number,
  e: number,
  c: number,
  u: number,
  v: number,
) {
  const [a, b, w] = join(x, y, u, v);
  return f === 1
    ? fracText(b * c - w * e, e * a - d * b)
    : fracText(w * d - a * c, e * a - d * b);
}
// B를 반사하고 선분의 내분비로 교점이 실제 두 끝점 사이인지 확인한다.
function byText(s: string[], f: number) {
  const [x, y] = readPoint(s[0]!),
    B = readPoint(s[1]!);
  const [d, e, c] = readLine(s[2]!);
  const line: Line = [d, e, c];
  const a = side(line, [x, y]),
    b = side(line, B);
  need(a * b > 0, "처음 점의 위치가 다릅니다.");
  const [m, k] = readImage(B, line);
  const X = (b * x + a * m) / (a + b),
    Y = (b * y + a * k) / (a + b);
  const d2 = (x - m) ** 2 + (y - k) ** 2;
  const [p, q] = readImage([x, y], line);
  need(
    Math.abs(d * X + e * Y + c) < 1e-7 &&
      Number.isInteger(p) &&
      Number.isInteger(q),
    "등호가 성립하지 않습니다.",
  );
  const answer = [d2, X, Y][f]!;
  need(Number.isInteger(answer), "정수 조건을 벗어납니다.");
  const sign = Math.sign(e);
  return {
    p,
    q,
    answer,
    ac: -a,
    bc: b,
    perp: lineOf(Math.abs(e), -d * sign, sign * (d * y - e * x)).split("=")[0]!,
  };
}
