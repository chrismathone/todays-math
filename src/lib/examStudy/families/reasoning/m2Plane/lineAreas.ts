import type { ReasoningCase } from "../types";
import {
  gcd,
  line,
  mark,
  parallelArea,
  plane,
  point,
  possible,
  questions,
  ratio,
  roman,
  segment,
  triangle,
} from "./common";

const [A, B, C, D, P] = [..."ABCDP"].map(point);
const [ab, cd, bd, bp, dp] = ["AB", "CD", "BD", "BP", "DP"].map(segment);
const [abc, acd, abd, bcd, adp, bcp] = [
  "ABC",
  "ACD",
  "ABD",
  "BCD",
  "ADP",
  "BCP",
].map(triangle);
const poly = roman("ABCD");
const multiple = (coefficient: number, length: string) =>
  coefficient === 1 ? length : `${coefficient}${length}`;
const data = {
  밑변: `$${ab}:${cd}=#:#$`,
  다른대각선: `$${abc}$와 $${acd}$의 넓이의 비는 $#:#$`,
  전체: `$${abc}$와 사다리꼴 $${poly}$의 넓이의 비는 $#:#$`,
  합차: `$(${ab}+${cd}):(${ab}-${cd})=#:#$`,
};
const requirements = {
  같음: `$${adp}$와 $${bcp}$의 넓이가 같다`,
  배수: `$${adp}$의 넓이는 $${bcp}$의 넓이의 $#$배이다`,
  무순: `$${adp}$와 $${bcp}$ 중 넓이가 큰 쪽과 작은 쪽의 넓이의 비는 $#:#$이다`,
};
const prompt = questions(
  ["밑변", "다른대각선", "전체", "합차"],
  ["같음", "배수", "무순"],
  ["길이"],
  (record, target) =>
    `$${ab}\\parallel ${cd}$인 사다리꼴 $${poly}$에서 $${bd}=#$이고 ${data[record]}이다. 직선 $${line("BD")}$ 위에 점 ${P}를 잡았더니 ${requirements[target]}. 가능한 $${bp}$의 길이를 모두 구하고 그 이유를 설명하시오.`,
);
// Relative bases, length of the diagonal, comparison of the two areas.
const observations = [
  [3, 1, 12, 1, 1],
  [2, 1, 14, 2, 1],
  [3, 2, 28, 2, 1],
  [4, 3, 21, 1, 1],
  [3, 1, 15, 2, 1],
  [2, 1, 30, 2, 1],
  [5, 2, 21, 1, 1],
  [3, 2, 21, 3, 1],
  [4, 3, 51, 3, 2],
  [5, 3, 24, 1, 1],
  [4, 1, 16, 4, 1],
  [2, 1, 35, 3, 1],
] as const;

function make(
  [r, s, length, m, n]: (typeof observations)[number],
  i: number,
): ReasoningCase {
  const { a: record, b: target, print } = prompt.at(i);
  const h = gcd(r + s, r - s);
  const [a, b] =
    record === "합차"
      ? [(r + s) / h, (r - s) / h]
      : [r, record === "전체" ? r + s : s];
  const clues = target === "같음" ? [] : target === "배수" ? [m] : [m, n];
  const common = `$${abc}$와 $${abd}$는 밑변 $${ab}$가 공통이고 꼭짓점 ${C}, ${D}가 그 밑변과 평행한 직선 위에 있어 넓이가 같다.`;
  const base = {
    밑변: `두 밑변의 비를 그대로 쓰면 $u:v=${r}:${s}$이다.`,
    다른대각선: `${common} 마찬가지로 $${acd}$와 $${bcd}$의 넓이도 같다. 따라서 $u:v=${r}:${s}$이다.`,
    전체: `${common} 전체 $${b}$몫 중 $u$가 $${a}$몫이므로 $v$는 $${b}-${a}=${s}$몫이다. 따라서 $u:v=${r}:${s}$이다.`,
    합차: `합이 $${a}$몫이고 차가 $${b}$몫이다. 합에 차를 더하면 $2${ab}$는 $${a}+${b}=${a + b}$몫이고 합에서 차를 빼면 $2${cd}$는 $${a}-${b}=${a - b}$몫이다. 따라서 $u:v=${a + b}:${a - b}=${r}:${s}$이다.`,
  };
  const options =
    target === "무순"
      ? [
          [m, n],
          [n, m],
        ]
      : [[m, n]];
  const steps: string[] = [],
    found = new Set<number>();
  for (const [u, v] of options) {
    const k = r * v,
      l = s * u,
      g = gcd(k, l),
      p = k / g,
      q = l / g;
    steps.push(
      `$${u}:${v}$이면 $${r}\\times ${v}\\times ${dp}=${s}\\times ${u}\\times ${bp}$이다. $${multiple(k, dp)}=${multiple(l, bp)}$이므로 $${bp}:${dp}=${k}:${l}${g === 1 ? "" : `=${p}:${q}`}$이다.`,
    );
    function check(t: number) {
      const x = p * t,
        y = q * t;
      found.add(x);
      return `$${bp}=${p}\\times ${t}=${x}$, $${dp}=${q}\\times ${t}=${y}$이다. 넓이의 비는 $(${r}\\times ${y}):(${s}\\times ${x})=${r * y}:${s * x}=${u}:${v}$이다.`;
    }
    const sum = p + q,
      inside = length / sum;
    steps.push(
      `${P}가 ${B}와 ${D} 사이에 있으면 $${bp}+${dp}=${length}$이다. $${p}+${q}=${sum}$몫이므로 한 몫은 $${length}\\div ${sum}=${inside}$이다. ${check(inside)}`,
    );
    if (p === q) {
      steps.push(
        `두 길이가 같은데 선분 바깥에서는 두 길이의 차가 $${length}>0$이므로 바깥쪽에는 해당하는 점이 없다.`,
      );
    } else {
      const gap = Math.abs(p - q),
        outside = length / gap;
      const end = p > q ? D : B,
        far = p > q ? bp : dp,
        near = p > q ? dp : bp;
      steps.push(
        `선분 밖에서는 $${far}>${near}$이므로 ${end} 너머만 가능하다. $${far}-${near}=${length}$이고 $${Math.max(p, q)}-${Math.min(p, q)}=${gap}$몫이므로 한 몫은 $${length}\\div ${gap}=${outside}$이다. ${check(outside)}`,
      );
    }
  }
  const answer = [...found]
    .sort((x, y) => x - y)
    .map((v) => `$${v}$`)
    .join(", ");
  return {
    parameters: {
      diagonal: length,
      measurement: [record, a, b],
      comparison: [target, ...clues],
    },
    branch:
      target === "무순"
        ? "넓이의 두 순서에서 각각 안팎을 판정"
        : m * s === r * n
          ? "두 길이가 같아 중점만 남음"
          : "한 넓이 조건에 안팎 두 점",
    content: print(length, a, b, ...clues),
    answer,
    steps: [
      `$${abd}$와 $${bcd}$의 넓이를 $u$, $v$라 한다. $${ab}$와 $${cd}$를 밑변으로 보면 두 삼각형의 높이는 평행선 사이의 거리로 같다. 따라서 $u:v=${ab}:${cd}$이다.`,
      base[record],
      `이제 $${bd}$를 밑변으로 본다. 꼭짓점 ${A}가 같은 $${adp}$와 $${abd}$의 높이는 같으므로 $${adp}$의 넓이는 $u\\times ${dp}\\div ${length}$이다. 꼭짓점 ${C}가 같은 $${bcp}$와 $${bcd}$에 대해서도 $${bcp}$의 넓이는 $v\\times ${bp}\\div ${length}$이다.`,
      `두 식에서 같은 수로 나누는 부분을 없애면 $${adp}$와 $${bcp}$의 넓이의 비는 $(${multiple(r, dp)}):(${multiple(s, bp)})$이다. ${target === "무순" ? `순서가 없으므로 $${m}:${n}$과 $${n}:${m}$을 모두 따진다.` : target === "같음" ? "넓이가 같으므로 비는 $1:1$이다." : `앞의 넓이가 뒤의 넓이의 $${m}$배이므로 비는 $${m}:1$이다.`}`,
      ...steps,
      `${P}가 ${B} 또는 ${D}이면 한쪽 넓이만 $0$이므로 제외한다. $${bd}=${length}$의 양 끝에 서로 반대쪽으로 길이 $${r}$, $${s}$인 수선을 세우면 사다리꼴을 만들 수 있다.`,
      `합이나 차가 $${length}$이므로 각 위치에 실제로 ${P}를 잡을 수 있다. 따라서 가능한 길이는 ${answer}이다.`,
    ],

    methods: [
      mark(
        `평행선 사이의 높이를 이용해 대각선 양쪽의 넓이의 비 $${r}:${s}$를 밝혔다.`,
        `두 삼각형 $${abd}$와 $${bcd}$의 밑변 $${ab}$와 $${cd}$의 길이의 비 $${r}:${s}$를 구했다.`,
        `$${bd}=${length}$를 공통 밑변으로 생각하고 ${A}, ${C}에서 그 직선까지의 거리의 비가 $${r}:${s}$임을 구했다.`,
        `대각선 양쪽의 두 삼각형에서 밑변이 같다는 이유로 높이의 비 $${r}:${s}$를 무시했다.`,
      ),
      mark(
        `밑변을 바꾸어 $(${multiple(r, dp)}):(${multiple(s, bp)})$를 얻고 넓이의 비 $${m}:${n}$에 맞는 순서를 모두 다루었다.`,
        `$${adp}$의 넓이가 $u\\times ${dp}\\div ${length}$임을 밝혔다.`,
        `${P}가 선분 밖에 있을 때 한쪽 삼각형을 대각선으로 둘로 나누고 두 넓이를 더하여 같은 비 $(${multiple(r, dp)}):(${multiple(s, bp)})$를 얻었다.`,
        `$${adp}$의 밑변을 $${bp}$로 잘못 잡아 계수 $${r}$를 곱할 길이를 바꾸었다.`,
      ),
      mark(
        `길이의 합 또는 차가 $${length}$인 위치를 모두 구하고 넓이를 대조했다. 그 결과는 ${answer}이다.`,
        `두 길이의 합이 $${length}$인 경우 넓이의 비 $${m}:${n}$에 맞는 한 점을 구했다.`,
        `${B}와 ${D}로 직선을 세 부분으로 나누어 식을 풀었다. 그 결과는 ${answer}이다.`,
        `직선 위의 점을 선분의 내부로 제한해 길이의 차가 $${length}$인 경우의 가능성을 따지지 않았다.`,
      ),
    ],
  };
}

export const lineAreas = plane({
  id: "reasoning-m2-plane-line-areas",
  section: parallelArea,
  difficulty: "심화중",
  geometryPoints: "ABCDP",
  title: "사다리꼴과 한 직선 위의 점",
  insight:
    "서로 다른 밑변으로 같은 넓이를 비교한 뒤 두 길이의 관계를 구한다. 점이 선분 바깥에 놓이는 방향에 따라 넓이의 비가 같은 자리가 더 생길 수 있다.",
  cases: observations.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [span, x, y, t, w],
    } = prompt.read(content, figure);
    // Read the two heights above BD in a common unit. Sweep the three
    // regions of the supporting line using signed displacement from B.
    const h = a === "합차" ? x + y : x,
      k = a === "합차" ? x - y : a === "전체" ? y - x : y;
    possible(h > 0 && k > 0 && (b !== "무순" || t > w));
    const areaPairs =
      b === "무순"
        ? [
            [t, w],
            [w, t],
          ]
        : b === "같음"
          ? [[1, 1]]
          : [[t, 1]];
    const found = new Map<string, number>();
    for (const [r, s] of areaPairs)
      for (const [sb, sd] of [
        [-1, 1],
        [1, 1],
        [1, -1],
      ]) {
        // h·sd·(span-z) : k·sb·z = r : s.
        const num = h * sd * span * s,
          den = h * sd * s + k * sb * r;
        if (!den) continue;
        const z = num / den;
        if (z * sb <= 0 || (span - z) * sd <= 0) continue;
        found.set(`$${ratio(Math.abs(num), Math.abs(den))}$`, Math.abs(z));
      }
    possible(found.size > 0);
    return [...found]
      .sort(([, a], [, b]) => a - b)
      .map(([s]) => s)
      .join(", ");
  },
});
