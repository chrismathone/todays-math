import type { ReasoningCase } from "../types";
import { deg, mark, point, questions, rangeFamily } from "./shared";

const A = point("A");
const count = {
  marks: "원주를 같은 길이로 나누는 점이 $#$개 있다.",
  step: `원주를 같은 길이로 나눈 점들이 있다. 이웃한 두 점 사이의 짧은 호에 대한 중심각은 $${deg("#")}$이다.`,
};
const criterion = {
  angle: `크기가 $${deg("#")}$인 내각이 있다.`,
  sum: `크기의 합이 $${deg("#")}$인 두 내각이 있다.`,
  gap: `어떤 한 내각의 크기보다 나머지 두 내각의 크기의 합이 $${deg("#")}$만큼 크다.`,
};
const prompt = questions(
  ["marks", "step"],
  ["angle", "sum", "gap"],
  ["keep", "omit"],
  (size, rule, which) =>
    `${count[size]} 그중 한 점을 ${A}라 한다. 이 점들에서 ${A}를 ${which === "keep" ? "포함하여" : "제외하고"} 세 점을 골라 만든 삼각형이 다음 조건을 만족한다. ${criterion[rule]} 가능한 세 점의 조합은 모두 몇 가지인지 구하고 그 이유를 설명하시오.`,
);

// n equal intervals and k intervals on the arc opposite the chosen angle.
// No designated start or orientation belongs to the resulting triangle.
const designs = [
  [10, 5],
  [12, 4],
  [15, 8],
  [20, 5],
  [9, 3],
  [18, 7],
  [24, 14],
  [15, 5],
  [36, 19],
  [18, 6],
  [20, 4],
  [30, 7],
] as const;

function make([n, k]: (typeof designs)[number], i: number): ReasoningCase {
  const { a: size, b: rule, goal, print } = prompt.at(i);
  const first = size === "marks" ? n : 360 / n,
    theta = (180 * k) / n;
  const other = 180 - theta,
    delta = other - theta;
  const second = { angle: theta, sum: other, gap: delta }[rule];
  const reason = {
    angle: `주어진 내각의 크기는 $${deg(theta)}$이다.`,
    sum: `세 내각의 합이 $${deg(180)}$이므로 두 내각을 빼고 남는 각은 $${deg(180)}-${deg(other)}=${deg(theta)}$이다.`,
    gap: `조건에서 나머지 두 내각의 합과 비교한 한 내각을 $${deg("x")}$라 하면 나머지 두 내각의 합은 $${deg(`(x+${delta})`)}$이다. 세 각의 합에서 $2x+${delta}=180$이므로 $2x=180-${delta}=${2 * theta}$, $x=${2 * theta}\\div 2=${theta}$이다.`,
  }[rule];
  const candidates = n - k - 1,
    hits = n * candidates,
    equal = 3 * k === n,
    once = 2 * k >= n;
  const duplicate = once ? 0 : equal ? (2 * n) / 3 : n;
  const total = hits - duplicate,
    keep = (3 * total) / n;
  const takeA = goal === "keep";
  const answer = `$${takeA ? keep : total - keep}$가지`;
  const correction = once
    ? [
        `두 호가 각각 $${k}$칸이면 남은 칸 수는 $${n}-2\\times ${k}=${n - 2 * k}$이다. 세 호가 각각 한 칸 이상이어야 하므로 그런 삼각형은 없다. 따라서 $${hits}$개가 모두 다르다.`,
      ]
    : equal
      ? [
          `두 호가 각각 $${k}$칸이면 남은 칸 수도 $${n}-2\\times ${k}=${k}$이다. 따라서 여러 번 센 것은 세 각이 모두 같은 정삼각형뿐이다.`,
          `각 점에서 $${k}$칸씩 두 번 더 가면 이런 삼각형이 하나씩 정해진다. 같은 삼각형을 세 꼭짓점에서 세므로 $${n}\\div 3=${n / 3}$개이다. 각각 두 번씩 더 셌으므로 실제 개수는 $${hits}-2\\times ${n / 3}=${hits}-${duplicate}=${total}$이다.`,
        ]
      : [
          `두 호가 각각 $${k}$칸이면 남은 칸 수는 $${n}-2\\times ${k}=${n - 2 * k}$이다. 이 값은 양수이고 $${k}$와 다르므로 이런 삼각형만 두 번씩 셌다.`,
          `연달아 $${k}$칸씩 두 번 가는 출발점은 $${n}$개이다. 반대로 이 삼각형에서 두 호를 연달아 지나려면 길이가 다른 호의 끝점에서 출발해야 한다. 따라서 중복된 $${n}$개를 빼면 $${hits}-${n}=${total}$개이다.`,
        ];
  return {
    parameters: { [size]: first, [rule]: second, inclusion: goal },
    branch: once
      ? "한 각만 가능"
      : equal
        ? "세 각이 모두 일치"
        : "두 각만 일치",
    content: print(first, second),
    answer,
    steps: [
      rule === "angle"
        ? reason
        : `${reason} 역으로 이 크기의 내각이 있으면 ${rule === "sum" ? `나머지 합은 $${deg(180)}-${deg(theta)}=${deg(other)}$이다` : `나머지 합은 $${deg(180)}-${deg(theta)}=${deg(other)}$이고 차는 $${deg(other)}-${deg(theta)}=${deg(delta)}$이다`}.`,
      `${size === "marks" ? `한 칸의 중심각은 $${deg(360)}\\div ${n}=${deg(360 / n)}$이다.` : `한 바퀴의 각을 한 칸의 중심각으로 나누면 $${deg(360)}\\div ${deg(first)}=${n}$칸이다.`} 원주각은 꼭짓점이 놓이지 않은 호의 중심각의 절반이다. 필요한 중심각은 $2\\times ${deg(theta)}=${deg(2 * theta)}$, 곧 $${deg(2 * theta)}\\div ${deg(360 / n)}=${k}$칸에 해당한다.`,
      `먼저 ${A}에 대한 제한을 풀고 시계 방향으로만 센다. $${n}$개 중 한 점에서 $${k}$칸 가면 호의 두 끝점이 정해진다. 나머지 호는 $${n}-${k}=${n - k}$칸이므로 양 끝을 빼면 그 안의 점은 $${n - k}-1=${candidates}$개이다.`,
      `그중 어느 점이든 세 번째 꼭짓점으로 택하면 원하는 원주각이 생긴다. 반대로 그 크기의 내각마다 바라보는 호의 출발점과 세 번째 점이 정해진다. 따라서 $${n}\\times ${candidates}=${hits}$번 센 셈이다.`,
      `세 꼭짓점은 원주를 세 호로 나누고 세 내각은 그 호를 하나씩 본다. 한 삼각형을 센 횟수는 세 호 중 길이가 $${k}$칸인 호의 개수와 같다.`,
      ...correction,
      `한 칸씩 돌려도 각의 크기는 같으므로 어느 점이나 꼭짓점으로 쓰이는 횟수가 같다. 삼각형마다 꼭짓점이 셋이므로 ${A}를 쓰는 경우는 $3\\times ${total}\\div ${n}=${3 * total}\\div ${n}=${keep}$가지이다.`,
      `${takeA ? `${A}를 쓰는 경우만 남기면` : `${A}를 쓰지 않는 경우는 $${total}-${keep}=${total - keep}$가지이므로`} 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `크기 $${deg(theta)}$의 원주각이 $${k}$칸짜리 호를 본다고 밝혔다.`,
        `한 칸의 중심각 $${deg(360 / n)}$을 확인했다.`,
        `반원에 대한 원주각을 기준으로 한 칸에 해당하는 각을 비례식으로 구했다.`,
        `중심각을 원주각과 같은 크기로 두었다.`,
      ),
      mark(
        `$${hits}$번 센 뒤 ${once ? "중복이 불가능함" : equal ? `정삼각형 $${n / 3}$개만 세 번씩 셌음` : `$${n}$개만 두 번씩 셌음`}을 보였다.`,
        `나머지 호의 내부에 점이 $${candidates}$개임을 구했다.`,
        `세 호의 칸 수를 합이 $${n}$인 양의 정수 세 개로 나타내어 겹침을 제거했다.`,
        once
          ? `한쪽 호의 끝점을 세 번째 꼭짓점에 포함했다.`
          : equal
            ? `정삼각형을 두 번만 센 것으로 처리했다.`
            : `두 각이 같은 삼각형을 아예 빼 버렸다.`,
      ),
      mark(
        `점마다 같은 횟수로 쓰인다는 사실로 ${A}를 쓰는 $${keep}$가지를 분리했다.`,
        `전체 삼각형의 꼭짓점을 중복을 허용해 $${3 * total}$개로 셌다.`,
        `${A}를 첫 점으로 고정해 나머지 두 점을 원주 순서로 나열하고 ${takeA ? "직접 셌다" : "전체에서 뺐다"}.`,
        `삼각형 한 개가 세 점을 쓴다는 사실을 빠뜨리고 전체를 $${n}$으로 나누었다.`,
      ),
    ],
  };
}

export const markedTriangles = rangeFamily({
  id: "reasoning-m3-range-marked-triangles",
  section: "원주각",
  geometryPoints: "A",
  difficulty: "심화중",
  title: "원 위의 점에서 고른 세 꼭짓점",
  insight:
    "한 내각을 정하면 맞은편 호의 길이가 정해진다. 같은 삼각형이 여러 번 세어지는 때와 한 점을 고정했을 때의 개수를 구별해야 한다.",
  cases: designs.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      goal,
      values: [u, v],
    } = prompt.read(content, figure);
    const n = a === "marks" ? u : 360 / u;
    if (!Number.isInteger(n) || n < 3) throw Error("원주를 나눌 수 없습니다.");
    // Label the marked points from zero at A. A fixed gap triple (p,q,r)
    // occurs with first index 0 through r - 1 in the increasing triples.
    const match = (g: number) => {
      const measured = b === "angle" ? g : b === "sum" ? n - g : n - 2 * g;
      return 180 * measured === n * v;
    };
    let choices = 0;
    for (let p = 1; p <= n - 2; p++)
      for (let q = 1; p + q < n; q++) {
        const r = n - p - q;
        if (match(p) || match(q) || match(r))
          choices += goal === "keep" ? 1 : r - 1;
      }
    if (!choices) throw Error("조건을 만족하는 세 점이 없습니다.");
    return `$${choices}$가지`;
  },
});
