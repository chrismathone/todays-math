import type { ReasoningCase } from "../types";
import {
  angle,
  coefficient,
  gcd,
  layer,
  mark,
  pairs,
  point,
  prompt,
  ratio,
  roman,
  segment,
  sequence,
  triangles,
} from "./shared";

const [A, B, C, D, E, H] = [..."ABCDEH"].map(point);
const [bc, ab, ac, ah, bh, ch, bd, cd, de] = [
  "BC",
  "AB",
  "AC",
  "AH",
  "BH",
  "CH",
  "BD",
  "CD",
  "DE",
].map(segment);
const [left, right] = ["ABC", "ACB"].map(angle);
const question = prompt(
  `삼각형 $${roman("ABC")}$에서 $${bc}=#$이고 두 밑각 $${left}$와 $${right}$는 예각이다. $\\tan${left}=\\frac{#}{#}$, $\\tan${right}=\\frac{#}{#}$이다. ${B}와 ${C} 사이의 점 ${D}를 지나 $${bc}$에 수직인 직선이 삼각형의 둘레와 다시 만나는 점을 ${E}라 한다. $${de}$로 나뉜 두 부분의 넓이의 비가 순서 없이 $#:#$이다. 가능한 $(${bd},${de})$를 모두 구하고 그 이유를 설명하시오.`,
);

// The two base pieces, height and unordered areas. The cuts can both
// hit one side, pass the apex, or be strictly on opposite sides.
const shapes = [
  [5, 36, 6, 16, 25],
  [50, 15, 10, 49, 81],
  [12, 52, 13, 4, 9],
  [45, 23, 15, 36, 49],
  [5, 20, 2, 1, 4],
  [25, 16, 10, 16, 25],
  [16, 49, 7, 16, 49],
  [36, 25, 12, 25, 36],
  [10, 40, 4, 1, 19],
  [16, 9, 12, 1, 24],
  [50, 72, 10, 9, 52],
  [75, 27, 15, 1, 33],
] as const;

function make([l, r, h, u, v]: (typeof shapes)[number]): ReasoningCase {
  const n = l + r,
    p = h / gcd(l, h),
    q = l / gcd(l, h),
    s = h / gcd(r, h),
    t = r / gcd(r, h);
  const total = n * h,
    boundary = l * h,
    factor = q * s + p * t;
  const where: string[] = [],
    choices: number[][] = [],
    work: string[] = [];
  for (const part of [u, v]) {
    const area = (total * part) / (u + v);
    const setup = `${B} 쪽 넓이의 두 배가 $${total}\\times\\frac{${part}}{${u + v}}=${area}$이다.`;
    if (area === boundary) {
      where.push("꼭짓점");
      choices.push([l, h]);
      work.push(
        `${setup} 경계의 값 $${boundary}$와 같으므로 ${D}는 ${H}와, ${E}는 ${A}와 일치한다. 이때 $(${bd},${de})=(${l},${h})$이고 ${C} 쪽 넓이의 두 배는 $${r}\\times ${h}=${total - area}$이므로 $${area}:${total - area}=${part}:${u + v - part}$이다.`,
      );
      continue;
    }
    const fromB = area < boundary;
    const [end, side, base, leg, m, k, width] = fromB
      ? ([B, ab, bd, bh, p, q, l] as const)
      : ([C, ac, cd, ch, s, t, r] as const);
    const small = fromB ? area : total - area;
    const x = Math.sqrt((small * k) / m),
      y = (x * m) / k;
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x >= width ||
      q === 1 ||
      t === 1
    )
      throw Error("자른 길이를 검토해야 합니다.");
    where.push(side);
    choices.push([fromB ? x : n - x, y]);
    const rightArea = fromB
      ? ""
      : ` ${C} 쪽은 $${total}-${area}=${small}$이다.`;
    work.push(
      `${setup} $${area}${fromB ? "<" : ">"}${boundary}$이므로 ${D}는 ${end}와 ${H} 사이에 있고 ${E}는 $${side}$ 위에 있다.${rightArea}`,
      `$${base}=x$로 놓으면 $${fromB ? left : right}$의 탄젠트에서 $${de}=${ratio(m, k)}x$이다. 직각삼각형 ${point(fromB ? "BDE" : "CDE")}에서 $x\\times ${ratio(m, k)}x=${small}$이다. 따라서 $x^2=${small}\\times ${ratio(k, m)}=${x * x}$이고 $x>0$이므로 $x=${x}$이다.`,
      `$0<${x}<${width}=${leg}$이므로 가능하다. $${bd}=${fromB ? x : `${n}-${x}=${n - x}`}$이고 $${de}=${x}\\times ${ratio(m, k)}=${y}$이다. $${x}\\times ${y}=${small}$, $${total}-${small}=${total - small}$이므로 $${area}:${total - area}=${part}:${u + v - part}$이다.`,
    );
  }
  const answer = pairs(choices);
  return {
    parameters: { base: n, tanB: [p, q], tanC: [s, t], areas: [u, v] },
    branch: where.includes("꼭짓점")
      ? "한 수선이 꼭짓점을 지남"
      : where[0] === where[1]
        ? "두 수선이 같은 변을 만남"
        : "두 수선이 다른 변을 만남",
    content: question.print(n, p, q, s, t, u, v),
    answer,
    steps: [
      `${D}가 움직이면 ${E}가 놓이는 변이 바뀐다. 그 경계를 찾기 위해 ${A}에서 $${bc}$에 내린 수선의 발을 ${H}라 한다. 두 밑각이 예각이므로 ${H}는 ${B}와 ${C} 사이에 있다.`,
      `$${ah}=h$로 놓으면 $h/${bh}=${ratio(p, q)}$, $h/${ch}=${ratio(s, t)}$이다. 따라서 $${bh}=${ratio(q, p)}h$, $${ch}=${ratio(t, s)}h$이고 두 길이의 합은 $${n}$이다.`,
      `${p * s === 1 ? "두 길이를 더하면" : `합의 식에 $${p * s}$을 곱하면`} $${coefficient(q * s)}h+${coefficient(t * p)}h=${p * s * n}$이다. $${factor}h=${p * s * n}$에서 $h=${p * s * n}\\div ${factor}=${h}$이다. 따라서 $${bh}=${ratio(q, p)}\\times ${h}=${l}$, $${ch}=${ratio(t, s)}\\times ${h}=${r}$이고 $${l}+${r}=${n}$이다.`,
      `넓이를 두 배로 해도 비는 같다. 전체 넓이의 두 배는 $${n}\\times ${h}=${total}$이다. ${D}가 ${B}에서 ${C}로 갈수록 ${B} 쪽에 새 부분이 더해져 넓이가 계속 커진다. ${D}가 ${H}에 왔을 때 ${B} 쪽 넓이의 두 배는 $${l}\\times ${h}=${boundary}$이다.`,
      `$${u}+${v}=${u + v}$이므로 ${B} 쪽이 차지하는 비율은 $\\frac{${u}}{${u + v}}$ 또는 $\\frac{${v}}{${u + v}}$이다. 경계와 비교해 직각삼각형 쪽을 찾는다.`,
      ...work,
      `넓이가 커지는 순서에 따라 각 비율마다 위치는 하나뿐이다. 따라서 가능한 순서쌍은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 탄젠트에서 공통 높이 $${h}$와 밑변의 두 길이 $${l}$, $${r}$를 구했다.`,
        `높이로 $${bh}=${ratio(q, p)}h$를 나타냈다.`,
        `밑변의 비 $${bh}:${ch}=${q * s}:${t * p}$부터 구하고 높이를 정했다.`,
        `탄젠트가 큰 쪽의 밑변 조각을 더 길게 잡았다.`,
      ),
      mark(
        `${B} 쪽 넓이의 두 배가 $${boundary}$일 때를 기준으로 두 배치를 구별했다.`,
        `두 부분 중 작은 넓이의 두 배 $${(total * u) / (u + v)}$를 구했다.`,
        `${C} 쪽 넓이와 삼각형 $${roman("ACH")}$의 넓이를 비교해 ${E}가 놓이는 변을 정했다.`,
        `${B} 쪽이 반드시 더 작다고 보아 $${v}:${u}$인 순서를 놓쳤다.`,
      ),
      mark(
        `각 위치에서 양의 길이를 구하고 ${D}의 실제 위치와 $${u}:${v}$를 검산했다.`,
        `한 위치에 해당하는 순서쌍 $(${choices[0].join(",")})$을 구했다.`,
        `잘린 직각삼각형과 큰 직각삼각형의 넓이비가 닮음비의 제곱임을 썼다.`,
        `두 삼각형의 넓이비를 대응하는 변의 길이의 비로 보았다.`,
      ),
    ],
  };
}

export const triangleCut = layer({
  id: "reasoning-m3-layers-triangle-cut",
  section: triangles,
  difficulty: "심화상",
  geometryPoints: "ABCDEH",
  title: "삼각형을 두 부분으로 나눈 선분",
  insight:
    "밑각으로 정한 높이와 두 부분의 넓이를 연결해 두 배치마다 수선이 닿는 변을 판단하고 그 변 위에 끝점이 놓이는지 확인해야 한다.",
  cases: shapes.map(make),
  solve(text, figure) {
    const [n, p, q, s, t, u, v] = question.read(text, figure);
    if (u === v) throw Error("두 넓이의 비를 확인해야 합니다.");
    // Test the lower of the two heights at each possible integral cut.
    // Both area orders must be witnessed exactly. Strict growth of the
    // left region precludes a further cut, including a nonintegral one.
    const answers: number[][] = [];
    for (const x of sequence(1, n - 1)) {
      const a = x * p * t,
        b = (n - x) * s * q,
        y = Math.min(a, b);
      const side = a <= b ? x : n - x;
      // In units of 1/(2qt), the triangle on this side has area side*y.
      // Compare by cross multiplication with the total, n²psqt/(pt+sq).
      const scaled = side * y * (p * t + s * q) * (u + v);
      if (![u, v].some((k) => scaled === k * n * n * p * s * q * t)) continue;
      if (y % (q * t)) throw Error("수선의 길이 재확인");
      answers.push([x, y / (q * t)]);
    }
    if (answers.length !== 2) throw Error("두 위치를 모두 확인할 수 없습니다.");
    return pairs(answers);
  },
});
