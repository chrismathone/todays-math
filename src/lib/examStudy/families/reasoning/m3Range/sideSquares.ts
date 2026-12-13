import type { ReasoningCase } from "../types";
import {
  angle,
  deg,
  fraction,
  gcd,
  line,
  mark,
  point,
  questions,
  rangeFamily,
  ratios,
  ratioTerms,
  roman,
  segment,
  tripleExplanation,
} from "./shared";

const [A, B, C, H] = [..."ABCH"].map(point);
const [ab, ac, bc, ah, bh, ch] = ["AB", "AC", "BC", "AH", "BH", "CH"].map(
  segment,
);
const [a, b, c] = ["BAC", "ABC", "ACB"].map(angle);
const prompt = questions(
  ratios,
  ["sin", "cos"],
  ["AC", "BC"],
  (left, right, edge) =>
    `삼각형 $${roman("ABC")}$에서 $${a}$와 $${b}$는 예각이고 $\\${left}${a}=\\frac{#}{#}$, $\\${right}${b}=\\frac{#}{#}$, $${segment(edge)}=#$이다. 이 삼각형 안에 정사각형을 그려 한 변은 삼각형의 한 변 위에, 그 맞은편 두 꼭짓점은 나머지 두 변 위에 하나씩 놓는다. 정사각형의 한 변을 놓을 수 있는 삼각형의 변과 그때의 정사각형의 한 변의 길이를 모두 구하고 그 이유를 설명하시오.`,
);

// Two right triangles whose common altitude is recovered from one of
// the oblique sides. None of the shapes are similar, even by reflection.
const shapes = [
  [16, 5, 12],
  [35, 5, 12],
  [21, 15, 20],
  [35, 9, 12],
  [32, 7, 24],
  [28, 20, 21],
  [45, 10, 24],
  [40, 12, 9],
  [30, 9, 40],
  [36, 8, 15],
  [45, 7, 24],
  [48, 15, 20],
] as const;

function make([x, y, h]: (typeof shapes)[number], i: number): ReasoningCase {
  const { a: left, b: right, goal: edge, print } = prompt.at(i);
  const z = x + y,
    u = Math.sqrt(h * h + x * x),
    v = Math.sqrt(h * h + y * y);
  if (!Number.isInteger(u) || !Number.isInteger(v) || u * u + v * v === z * z)
    throw Error("높이와 두 빗변을 확인해야 합니다.");
  const first = edge === "AC";
  const g = gcd(x, h),
    j = gcd(y, h);
  const l = ratioTerms(left, h / g, x / g, u / g),
    r = ratioTerms(right, h / j, y / j, v / j);
  const given = first ? u : v;
  const acute = u * u + v * v > z * z;
  const twice = h * z;
  const choices = acute
    ? ([
        [ab, z],
        [ac, u],
        [bc, v],
      ] as const)
    : ([[ab, z]] as const);
  const answer = choices
    .map(
      ([base, n]) => `$${base}$ 위에서 $${fraction(twice * n, twice + n * n)}$`,
    )
    .join(", ");
  const altitude = first ? h / g : h / j,
    hyp = first ? u / g : v / j;
  const p = first ? g : j,
    q = first ? j : g;
  return {
    parameters: { [left + "A"]: l, [right + "B"]: r, [edge]: given },
    branch: acute ? "세 변에 모두 놓임" : "한 변에만 놓임",
    content: print(...l, ...r, given),
    answer,
    steps: [
      `두 예각을 함께 쓰기 위해 ${C}에서 직선 $${line("AB")}$에 수선을 내린다. 두 밑각이 예각이므로 발 ${H}는 ${A}와 ${B} 사이에 있다.`,
      `$\\${left}${a}$에서 피타고라스 정리를 쓴다. ${tripleExplanation(left, h / g, x / g, u / g)} 따라서 $${ch}:${ah}:${ac}=${h / g}:${x / g}:${u / g}$이다.`,
      `$\\${right}${b}$에서 ${tripleExplanation(right, h / j, y / j, v / j)} 따라서 $${ch}:${bh}:${bc}=${h / j}:${y / j}:${v / j}$이다.`,
      `$${segment(edge)}=${given}$이므로 그쪽 비를 $${given}\\div ${hyp}=${p}$배 하면 $${ch}=${altitude}\\times ${p}=${h}$이다. 반대쪽은 $${h}\\div ${first ? h / j : h / g}=${q}$배 한다. $${ah}=${x / g}\\times ${g}=${x}$, $${bh}=${y / j}\\times ${j}=${y}$이므로 $${ab}=${x}+${y}=${z}$이다. $${first ? bc : ac}=${first ? v / j : u / g}\\times ${q}=${first ? v : u}$이다.`,
      `밑변과 평행한 선분 양 끝에서 수선을 내린다. 둔각 쪽 발은 연장선에 놓여 정사각형이 불가능하다. 두 밑각이 예각이면 두 발 모두 밑변에 놓인다.`,
      `$${c}=(${deg(90)}-${a})+${angle("BCH")}$이므로 $${a}$와 $${angle("BCH")}$를 비교한다. 두 각의 탄젠트는 $${h}\\div ${x}$와 $${y}\\div ${h}$이다.`,
      `통분하면 분자는 $${h}^2=${h * h}$과 $${x}\\times ${y}=${x * y}$이다. $${h * h}${acute ? ">" : "<"}${x * y}$이고 같은 밑변에서 높이가 클수록 각이 커서 $${a}${acute ? ">" : "<"}${angle("BCH")}$이다. 따라서 $${c}${acute ? "<" : ">"}${deg(90)}$이므로 ${acute ? "세 변 모두" : `$${ab}$만`} 가능하다.`,
      `넓이의 두 배는 $${z}\\times ${h}=${twice}$이다. 밑변의 길이를 $l$, 높이를 $t$라 하면 $lt=${twice}$이다. 정사각형의 한 변을 $s$라 한다. 위에 남은 삼각형은 평행선의 동위각이 같아 원래 삼각형과 닮았으므로 $s:l=(t-s):t$이다.`,
      `$st=lt-ls$에서 $(t+l)s=lt$이다. 양변에 $l$을 곱하면 $(${twice}+l^2)s=${twice}l$이다.`,
      ...choices.map(
        ([base, n]) =>
          `$${base}$에서 $${twice}+${n}^2=${twice}+${n * n}=${twice + n * n}$, $${twice}\\times ${n}=${twice * n}$, $s=${twice * n}\\div ${twice + n * n}=${fraction(twice * n, twice + n * n)}$이다.`,
      ),
      `각각 $s=lt\\div(t+l)$이므로 $l>0$, $t>0$에서 $0<s<t$이다. 밑변에서 거리 $s$인 평행선이 삼각형 안에서 잘리는 길이는 $l(t-s)\\div t=st\\div t=s$이다. 양 끝에서 내린 수선도 길이가 $s$이므로 정사각형이 된다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 직각삼각형에서 $${ch}=${h}$와 $${ab}=${z}$를 복원했다.`,
        `$${ch}:${ah}=${h / g}:${x / g}$를 구했다.`,
        `주어진 빗변에서 먼저 높이를 구하고 나머지 각의 삼각비로 옆 변을 복원했다.`,
        `같은 높이인데도 기약분수의 분모끼리 그대로 비교했다.`,
      ),
      mark(
        `$${c}$가 ${acute ? "예각" : "둔각"}임을 보이고 수선의 발이 놓일 수 있는 변을 가렸다.`,
        `둔각인 밑각이 있으면 정사각형을 놓을 수 없다고 밝혔다.`,
        `꼭짓점에서 수선을 내려 $${z}^2$과 $${u}^2+${v}^2$을 비교했다.`,
        acute
          ? `가장 긴 변에만 정사각형을 놓을 수 있다고 보았다.`
          : `$${ac}$ 위에 놓을 때 ${C} 너머로 나가는 꼭짓점을 허용했다.`,
      ),
      mark(
        `닮음을 이용하여 $(${twice}+l^2)s=${twice}l$을 얻었다.`,
        `밑변이 $l$일 때 높이를 $${twice}\\div l$로 구했다.`,
        `양옆에 남는 두 직각삼각형의 밑변 길이의 합을 $s$로 나타냈다.`,
        `잘린 삼각형의 높이를 $t-s$ 대신 $s$로 놓았다.`,
      ),
      mark(
        `${choices.length === 1 ? "한 변" : "세 변"}에서 길이를 구하고 그 길이로 정사각형을 구성했다.`,
        `$${ab}$를 밑변으로 쓸 때 $s=${fraction(twice * z, twice + z * z)}$를 구했다.`,
        `계산한 각 길이에서 꼭짓점을 잇는 선분의 길이와 높이가 같음을 보였다.`,
        `너비가 맞는지 확인하지 않고 높이가 $${h}$이므로 그보다 작으면 모두 된다고 했다.`,
      ),
    ],
  };
}

export const sideSquares = rangeFamily({
  id: "reasoning-m3-range-side-squares",
  section: "삼각비의 뜻",
  difficulty: "심화상",
  geometryPoints: "ABCH",
  title: "삼각형 안에 놓인 정사각형",
  insight:
    "두 삼각비를 공통 높이로 연결해 세 번째 각의 종류를 밝히고, 밑변을 바꾸어 가며 정사각형이 실제로 놓이는지 확인해야 한다.",
  cases: shapes.map(make),
  solve(content, figure) {
    const {
      a: left,
      b: right,
      goal: side,
      values: [p, q, m, n, size],
    } = prompt.read(content, figure);
    // Work in a common unit: in each little right triangle compute the
    // run, rise and slant separately. No named triangle is looked up.
    function parts(kind: string, u: number, v: number) {
      const other = Math.sqrt(kind === "tan" ? u * u + v * v : v * v - u * u);
      if (!Number.isInteger(other) || other <= 0 || Math.max(u, v) > 99)
        throw Error("두 예각의 변의 비를 확인해야 합니다.");
      if (kind === "tan") return [v, u, other];
      return kind === "sin" ? [other, u, v] : [u, other, v];
    }
    const [la, ha, ca] = parts(left, p, q),
      [lb, hb, cb] = parts(right, m, n);
    const h = ha * hb,
      x = la * hb,
      y = lb * ha,
      l = ca * hb,
      r = cb * ha;
    const scale = side === "AC" ? l : r;
    // Moving a unit up each side of the square removes a horizontal
    // strip at either end. At A and B the respective runs are x/h and
    // y/h. At C the run is the signed projection onto AC divided by the
    // altitude to AC, by the two Pythagorean identities.
    const unit = 2 * (x + y) * h;
    const offsets = [
      2 * (x + y) * x,
      2 * (x + y) * y,
      l * l + r * r - (x + y) ** 2,
    ];
    const spans = [x + y, l, r];
    const rows = [];
    for (const [i, j] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      if (offsets[i] < 0 || offsets[j] < 0) continue;
      const edge = spans[i + j - 1];
      const num = size * edge * unit,
        den = scale * (unit + offsets[i] + offsets[j]);
      if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den))
        throw Error("검산 범위를 벗어났습니다.");
      rows.push(`$${[ab, ac, bc][i + j - 1]}$ 위에서 $${fraction(num, den)}$`);
    }
    return rows.join(", ");
  },
});
