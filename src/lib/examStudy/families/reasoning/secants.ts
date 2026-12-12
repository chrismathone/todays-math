import type { ReasoningCase, ReasoningFamily } from "./types";
import { mathJosa } from "@/lib/elementary/format";

type Point = [number, number];
type Picture = {
  version: 2;
  points: Record<string, Point>;
  circles: { disk: { center: string; radius: number } };
  segments: Record<string, [string, string]>;
  labels: Record<string, { text: string; dx?: number; dy?: number }>;
  style: { font_size: number };
};

function gcd(a: number, b: number) {
  while (b) [a, b] = [b, a % b];
  return a;
}

/** Draw only the four segments in the givens. In particular AC and BD
 * must remain decisions for the student. v2 uses downwards-positive y. */
function crossingChords(a: number, b: number, c: number, d: number): Picture {
  const scale = 360 / Math.max(b, d),
    x = (Math.sqrt(3) * scale) / 2,
    y = scale / 2;
  const ox = ((a + b + c + d) * scale ** 2) / (4 * x);
  const oy = ((c + d - a - b) * scale ** 2) / (4 * y);
  const fraction = ((b - a) * c) / (b * d - a * c);
  const points: Record<string, Point> = {
    P: [0, 0],
    A: [x * a, -y * a],
    B: [x * b, -y * b],
    C: [x * c, y * c],
    D: [x * d, y * d],
    E: [x * (a + (d - a) * fraction), y * (-a + (a + d) * fraction)],
    O: [ox, oy],
    L_PA: [(x * a) / 2 - 34, (-y * a) / 2 - 27],
    L_PC: [(x * c) / 2 - 34, (y * c) / 2 + 27],
  };
  return {
    version: 2,
    style: { font_size: 19 },
    points,
    circles: {
      disk: { center: "O", radius: Math.hypot(ox - x * a, oy + y * a) },
    },
    segments: {
      PB: ["P", "B"],
      PD: ["P", "D"],
      AD: ["A", "D"],
      BC: ["B", "C"],
    },
    labels: {
      P: { text: "P", dx: -16, dy: 1 },
      A: { text: "A", dx: -10, dy: -18 },
      B: { text: "B", dx: 10, dy: -16 },
      C:
        c * scale < 80
          ? { text: "C", dx: -19, dy: 6 }
          : { text: "C", dx: -10, dy: 18 },
      D: { text: "D", dx: 10, dy: 17 },
      E: { text: "E", dx: 20, dy: 0 },
      L_PA: { text: `$\\overline{\\mathrm{PA}}=${a}$` },
      L_PC: { text: `$\\overline{\\mathrm{PC}}=${c}$` },
    },
  };
}

function authorCase(
  m: number,
  n: number,
  u: number,
  v: number,
  difference: boolean,
): ReasoningCase {
  const a = m * v,
    b = n * u,
    c = n * v,
    d = m * u;
  const ab = b - a,
    cd = d - c;
  if (a === c || ab <= 0 || cd <= 0 || gcd(u, v) !== 1)
    throw new Error("두 할선 길이 오류");
  const g = gcd(ab, cd),
    r = ab / g,
    s = cd / g;
  const delta = Math.abs(ab - cd);
  const given = difference
    ? `두 현 $\\mathrm{AB}$와 $\\mathrm{CD}$의 길이의 차가 $${delta}$`
    : `$\\mathrm{AB}:\\mathrm{CD}=${r}:${s}$`;
  const ratio = v === 1 ? String(u) : `\\dfrac{${u}}{${v}}`;
  const diff = Math.abs(c - a),
    larger = c > a ? "AB" : "CD";
  const mult = (x: number) => (x === 1 ? "" : x.toString());
  const coefficient = Math.abs(s * c - r * a),
    constant = Math.abs(s * a - r * c);
  const relation = difference
    ? [
        `두 현의 길이의 차를 구하려고 먼저 순서를 정해 뺀다. $\\mathrm{AB}-\\mathrm{CD}$는 $(${c}t-${a})-(${a}t-${c})$이다. 괄호를 풀면 $(${c}-${a})t+(${c}-${a})$이고, 공통인 수로 묶으면 $(${c}-${a})(t+1)$이다.`,
        `길이의 비 $t$는 양수이므로 $t+1>0$이다. $${c}${c > a ? ">" : "<"}${a}$이므로 두 현 중 더 긴 현은 ${larger}이다. 긴 쪽에서 짧은 쪽을 빼면 $${mult(diff)}(t+1)=${delta}$이다.`,
        `따라서 $${mult(diff)}t+${diff}=${delta}$에서 $${mult(diff)}t=${delta}-${diff}=${delta - diff}$이다. 이 식을 풀면 $t=${ratio}$이다.`,
      ]
    : [
        `주어진 비가 $\\mathrm{AB}:\\mathrm{CD}=${r}:${s}$이므로 비례식의 바깥쪽 두 항의 곱과 안쪽 두 항의 곱이 같다. 따라서 $${mult(s)}\\mathrm{AB}=${mult(r)}\\mathrm{CD}$이다.`,
        `두 현의 길이를 대입하면 $${mult(s)}(${c}t-${a})=${mult(r)}(${a}t-${c})$이다. 양쪽의 괄호를 풀면 $${s * c}t-${s * a}=${r * a}t-${r * c}$이다.`,
        `$t$가 있는 항과 수만 있는 항을 각각 모으면 $(${Math.max(s * c, r * a)}-${Math.min(s * c, r * a)})t=${Math.max(s * a, r * c)}-${Math.min(s * a, r * c)}$이다. 즉 $${mult(coefficient)}t=${constant}$이므로 $t=${ratio}$이다.`,
      ];
  const answer = `$${v * v}:${u * u}$`;
  return {
    parameters: difference ? { a, c, delta } : { a, c, r, s },
    branch: difference ? "두 현의 길이 차" : "두 현의 길이 비",
    figureSpec: crossingChords(a, b, c, d),
    content: `그림에서 원 밖의 점 P에서 그은 두 반직선은 원과 각각 A, B 및 C, D에서 이 순서로 만난다. 두 현 AD와 BC의 교점을 E라 하자. ${given}일 때, 삼각형 ACE와 삼각형 BDE의 넓이의 비를 가장 간단한 자연수의 비로 나타내고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "구하려는 두 삼각형에서 한 변씩 골라 선분 AC와 BD를 긋는다. 이 두 선분은 점 P에서 시작하는 두 반직선 위의 점들을 잇는 선분이기도 하므로, 바깥쪽과 안쪽에서 같은 길이의 비를 이용할 수 있다.",
      "네 점 A, B, D, C가 이 순서로 한 원 위에 있다. 원에 내접하는 사각형 ABDC에서 마주 보는 두 각의 합은 $180^\\circ$이므로 $\\angle BAC+\\angle BDC=180^\\circ$이다.",
      "세 점 P, A, B는 이 순서로 한 직선 위에 있다. 따라서 $\\angle PAC+\\angle BAC=180^\\circ$이고, 두 식에서 같은 각을 빼면 $\\angle PAC=\\angle BDC$이다. 또 D에서 P로 향하는 반직선에 C가 있으므로 $\\angle BDC=\\angle PDB$이다.",
      "점 P에서 이루는 각도 $\\angle APC=\\angle DPB$로 같다. 두 쌍의 대응각이 각각 같으므로 $\\triangle PAC\\sim\\triangle PDB$이다. 이때 A에 대응하는 점은 D이고, C에 대응하는 점은 B이다.",
      `큰 삼각형의 변의 길이를 작은 삼각형의 대응변의 길이로 나눈 값을 $t$라 하면 $t=\\dfrac{\\mathrm{BD}}{\\mathrm{AC}}=\\dfrac{\\mathrm{PD}}{\\mathrm{PA}}=\\dfrac{\\mathrm{PB}}{\\mathrm{PC}}$이다. 그림에서 $\\mathrm{PA}=${a}$, $\\mathrm{PC}=${c}$이므로 $\\mathrm{PD}=${a}t$, $\\mathrm{PB}=${c}t$이다.`,
      `원 안에 있는 현의 길이는 먼 교점까지의 길이에서 가까운 교점까지의 길이를 뺀 값이다. 따라서 $\\mathrm{AB}=\\mathrm{PB}-\\mathrm{PA}=${c}t-${a}$이고 $\\mathrm{CD}=\\mathrm{PD}-\\mathrm{PC}=${a}t-${c}$이다.`,
      ...relation,
      `이 값을 대입하면 $\\mathrm{PB}=${c}\\times ${ratio}=${b}$이고 $\\mathrm{PD}=${a}\\times ${ratio}=${d}$이다. 따라서 $\\mathrm{AB}=${b}-${a}=${ab}$, $\\mathrm{CD}=${d}-${c}=${cd}$이다. 두 길이가 모두 양수이고 ${difference ? `$${Math.max(ab, cd)}-${Math.min(ab, cd)}=${delta}$` : `$${ab}:${cd}=${r}:${s}$`}이므로 주어진 조건에 맞는다.`,
      "이제 원 안의 두 삼각형을 비교한다. 점 E가 두 현 AD와 BC의 교점이므로 $\\angle EAC=\\angle DAC$이고 $\\angle EBD=\\angle CBD$이다. 두 원주각은 같은 호 DC에 대한 각이므로 $\\angle EAC=\\angle EBD$이다.",
      "또 $\\angle AEC$와 $\\angle BED$는 맞꼭지각이므로 크기가 같다. 따라서 $\\triangle EAC\\sim\\triangle EBD$이고, 앞에서 길이의 비를 구한 두 선분 AC와 BD가 서로 대응한다.",
      `$\\mathrm{BD}/\\mathrm{AC}=${ratio}$이므로 작은 쪽부터 쓴 닮음비는 $\\mathrm{AC}:\\mathrm{BD}=${v}:${u}$이다. 닮은 두 삼각형은 밑변의 비와 그에 대한 높이의 비가 모두 $${v}:${u}$이므로 넓이의 비는 $${v}^2:${u}^2=${v * v}:${u * u}$이다. 두 수의 공약수가 $1$뿐이므로 구하는 비는 ${answer}이다.`,
    ].map(mathJosa),
    methods: [
      {
        full: "AC와 BD를 이용하여 두 삼각형 PAC와 PDB가 닮음인 근거와 대응을 보인다.",
        partial: "보조선을 긋고 두 삼각형의 대응각 한 쌍을 찾는다.",
        alternative:
          "삼각형 PAD와 PCB의 닮음으로 두 할선의 길이 관계를 구하고 두 변의 비와 끼인각을 비교한다.",
        error: "PA에 대응하는 변을 PB로 정함",
      },
      {
        full: `주어진 길이 조건을 대입하여 $\\mathrm{BD}/\\mathrm{AC}=${ratio}$임을 보인다.`,
        partial: "두 현의 길이를 같은 문자로 나타낸다.",
        alternative: "두 현의 실제 길이를 먼저 구하고 닮음비를 계산한다.",
        error: "현의 길이를 점 P에서 먼 교점까지의 길이와 혼동함",
      },
      {
        full: "삼각형 EAC와 EBD가 닮음인 이유를 보이고 대응변의 비에서 넓이비를 구한다.",
        partial: "두 삼각형의 원주각 또는 맞꼭지각 관계를 찾는다.",
        alternative:
          "E에서 갈라지는 선분들의 길이의 비와 두 삼각형의 높이의 비를 이용한다.",
        error: "닮음비를 그대로 넓이의 비로 사용함",
      },
    ],
  };
}

const cross = (p: Point, q: Point, r: Point) =>
  (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
const near = (x: number, y: number) => Math.abs(x - y) < 1e-6;
const distance = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);

function solveSecants(
  content: string,
  figure?: Record<string, unknown>,
): string {
  const spec = figure as Picture | undefined;
  if (
    !spec ||
    spec.version !== 2 ||
    !spec.labels ||
    !spec.points ||
    !spec.circles?.disk ||
    !spec.segments
  )
    throw new Error("할선 조건 누락");
  if (
    ["P", "A", "B", "C", "D", "E"].some(
      (name) => spec.labels[name]?.text !== name,
    ) ||
    spec.circles.disk.center !== "O" ||
    Object.keys(spec.points).length !== 9 ||
    Object.keys(spec.circles).length !== 1 ||
    Object.keys(spec.labels).length !== 8 ||
    Object.keys(spec.segments).length !== 4 ||
    ["PB", "PD", "AD", "BC"].some(
      (name) => spec.segments[name]?.join("") !== name,
    )
  )
    throw new Error("점 이름 또는 주어진 선분 불일치");
  const a = Number(
    /^\$\\overline\{\\mathrm\{PA\}\}=(\d+)\$$/.exec(spec.labels.L_PA.text)?.[1],
  );
  const c = Number(
    /^\$\\overline\{\\mathrm\{PC\}\}=(\d+)\$$/.exec(spec.labels.L_PC.text)?.[1],
  );
  const ratio = /\$\\mathrm\{AB\}:\\mathrm\{CD\}=(\d+):(\d+)\$/.exec(content);
  const delta =
    /두 현 \$\\mathrm\{AB\}\$와 \$\\mathrm\{CD\}\$의 길이의 차가 \$(\d+)\$/.exec(
      content,
    );
  const condition = ratio?.[0] ?? delta?.[0];
  if (
    !(a > 0 && c > 0) ||
    a === c ||
    !!ratio === !!delta ||
    !condition ||
    content !==
      "그림에서 원 밖의 점 P에서 그은 두 반직선은 원과 각각 A, B 및 C, D에서 이 순서로 만난다. 두 현 AD와 BC의 교점을 E라 하자. " +
        condition +
        "일 때, 삼각형 ACE와 삼각형 BDE의 넓이의 비를 가장 간단한 자연수의 비로 나타내고 그 이유를 설명하시오."
  )
    throw new Error("그림 길이 또는 현 조건 누락");
  // Use PA · PB = PC · PD and solve directly for the two chord lengths.
  let ab: number, cd: number;
  if (ratio) {
    const r = Number(ratio[1]),
      s = Number(ratio[2]);
    const unit = (c * c - a * a) / (a * r - c * s);
    ab = r * unit;
    cd = s * unit;
  } else {
    const diff = Math.sign(c - a) * Number(delta![1]);
    ab = (c * c - a * a - c * diff) / (a - c);
    cd = ab - diff;
  }
  const b = a + ab,
    d = c + cd;
  if (
    ![a, b, c, d].every(Number.isSafeInteger) ||
    ab <= 0 ||
    cd <= 0 ||
    a * b !== c * d
  )
    throw new Error("두 현의 길이 불일치");
  const { P, A, B, C, D, E, O } = spec.points;
  const unit = distance(A, P) / a;
  const collinear = (p: Point, q: Point, r: Point) =>
    near(distance(p, q) + distance(q, r), distance(p, r));
  if (
    ![A, B, C, D].every(
      (point, i) =>
        near(distance(point, O), spec.circles.disk.radius) &&
        near(distance(point, P), [a, b, c, d][i] * unit),
    ) ||
    !(
      unit > 0 &&
      distance(P, O) > spec.circles.disk.radius &&
      collinear(P, A, B) &&
      collinear(P, C, D) &&
      collinear(A, E, D) &&
      collinear(B, E, C)
    )
  )
    throw new Error("원 또는 교점 작도 오류");
  const small = Math.abs(cross(A, C, E)),
    large = Math.abs(cross(B, D, E));
  if (!(large > 0 && small > 0 && near(small / large, (a * a) / (d * d))))
    throw new Error("넓이 검산 실패");
  const factor = gcd(a * a, d * d);
  return `$${(a * a) / factor}:${(d * d) / factor}$`;
}

const conditions = [
  [3, 4, 2, 1],
  [5, 4, 2, 1],
  [6, 5, 2, 1],
  [7, 9, 2, 1],
  [5, 3, 3, 1],
  [4, 5, 3, 1],
  [5, 7, 3, 1],
  [8, 5, 3, 1],
  [4, 3, 5, 2],
  [3, 5, 5, 2],
  [5, 4, 5, 2],
  [5, 6, 5, 2],
  [7, 5, 7, 3],
  [9, 11, 7, 3],
  [5, 6, 5, 3],
  [11, 9, 5, 3],
  [6, 7, 9, 4],
  [5, 8, 9, 4],
] as const;

export const secantsFamily: ReasoningFamily = {
  id: "reasoning-m3-secant-areas",
  geometryPoints: "PABCDE",
  grade: "중3",
  section: "원주각의 활용",
  difficulty: "심화상",
  title: "교차하는 두 현과 삼각형의 넓이",
  insight:
    "그림에 없는 두 현을 떠올리고, 바깥 점과 안쪽 교점에서 각각 다른 닮음을 찾아 같은 비를 두 번 이용한다.",
  cases: conditions.map(([m, n, u, v], i) =>
    authorCase(m, n, u, v, i % 2 === 1),
  ),
  solve: solveSecants,
};
