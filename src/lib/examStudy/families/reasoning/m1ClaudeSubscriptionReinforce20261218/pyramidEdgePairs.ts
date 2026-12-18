import { written } from "../foundations/shared";
import type { ReasoningCase } from "../types";
import { mark, prompt, proof, requireCondition, response, tex } from "./shared";

// 중1 두 직선의 위치 관계 · 심화상. The count of non-meeting line pairs of a
// regular pyramid is split into skew (side and base) and parallel (base and
// base, only for an even base), and then reversed to the number of sides.
const question = prompt(
  tex`어떤 정각뿔의 모서리를 모두 직선으로 늘였을 때, 이 직선들 가운데 두 직선을 고르는 방법 중 두 직선이 서로 만나지 않는 경우가 정확히 $@$가지이다. 이 정각뿔의 모서리를 늘인 직선 가운데 두 직선을 고를 때 두 직선이 한 점에서 만나는 경우는 몇 가지인지 구하시오. 단, 옆면의 모서리끼리, 밑면의 모서리끼리, 옆면과 밑면의 모서리 사이로 나누어 위치 관계를 밝히고 밑면의 변의 개수를 정한 이유를 포함하여 답의 근거를 쓰시오.`,
);

const parallelPairs = (n: number) => (n % 2 === 0 ? n / 2 : 0);
const apart = (n: number) => n * (n - 2) + parallelPairs(n);
const pairs = (n: number) => n * (2 * n - 1);
const meeting = (n: number) => pairs(n) - apart(n);

function explain(k: number) {
  const n = [3, 4, 5, 6, 7, 8, 9, 10].find((m) => apart(m) === k);
  requireCondition(n !== undefined);
  const m = n!;
  const par = parallelPairs(m);
  const side = (m * (m - 1)) / 2;
  const table = [3, 4, 5, 6, 7, 8, 9]
    .map((s) => tex`$n=${s}$일 때 $${apart(s)}$`)
    .join(", ");
  const answer = meeting(m);
  const evenness =
    m % 2 === 0
      ? tex`$n=${m}$은 짝수이므로 마주 보는 변끼리 평행한 쌍이 $${par}$개 있고`
      : tex`$n=${m}$은 홀수이므로 평행한 변이 없고`;
  return response(
    tex`$${answer}$`,
    tex`밑면이 정$n$각형인 정각뿔의 모서리는 밑면의 모서리 $n$개와 옆면의 모서리 $n$개로 모두 $2n$개이다. 따라서 직선도 $2n$개이고, 두 직선을 고르는 방법은 $2n\times(2n-1)\div2=n(2n-1)$가지이다.`,
    mark(
      tex`옆면의 모서리는 모두 꼭짓점에서 만나므로 옆면의 모서리끼리는 모두 한 점에서 만난다. 옆면의 모서리 하나는 밑면의 꼭짓점 하나를 지나고, 그 꼭짓점을 지나는 밑면의 모서리 $2$개와는 만난다. 나머지 밑면의 모서리 $n-2$개는 옆면의 모서리와 한 평면 위에 있지 않아 평행하지도 만나지도 않으므로 꼬인 위치에 있다. 그래서 옆면과 밑면의 모서리 사이에서 꼬인 위치인 쌍은 $n(n-2)$개이다.`,
      tex`옆면의 모서리끼리와 옆면과 밑면의 모서리 사이 중 한쪽만 바르게 분류했다.`,
      tex`한 옆면의 모서리를 정해 밑면의 모서리 $n$개와의 관계를 하나씩 따져도 된다.`,
      tex`밑면의 모서리를 늘인 직선이 옆면의 모서리와 모두 만난다고 본다.`,
    ),
    mark(
      tex`밑면의 모서리끼리는 같은 평면 위에 있으므로 만나거나 평행하다. 정$n$각형에서 $n$이 짝수이면 마주 보는 변끼리 평행하여 평행한 쌍이 $\frac{n}{2}$개이고, $n$이 홀수이면 평행한 변이 없다. 따라서 서로 만나지 않는 쌍의 수는 $n$이 짝수일 때 $n(n-2)+\frac{n}{2}$, $n$이 홀수일 때 $n(n-2)$이다.`,
      tex`꼬인 위치의 개수는 맞지만 평행한 쌍을 빠뜨렸거나 $n$의 홀짝에 따라 나누지 않았다.`,
      tex`정사각형과 정오각형을 그려 평행한 변의 쌍을 직접 세어 규칙을 확인해도 된다.`,
      tex`같은 평면 위의 두 직선도 꼬인 위치에 있을 수 있다고 본다.`,
    ),
    mark(
      tex`만나지 않는 쌍의 수는 ${table}로 $n$이 커질수록 커지므로 같은 값이 두 번 나오지 않는다. 그중 $${k}$가 되는 것은 $n=${m}$뿐이고, ${evenness} $${m}\times${m - 2}${par ? `+${par}` : ""}=${k}$이다.`,
      tex`$n$을 바르게 찾았으나 다른 $n$이 될 수 없는 이유를 밝히지 않았다.`,
      tex`$n$에 작은 수부터 차례로 넣어 처음으로 $${k}$가 되는 값을 찾고, 그 뒤로는 값이 더 커짐을 보여도 된다.`,
      tex`평행한 쌍을 빼고 $n(n-2)=${k}$인 $n$을 찾는다.`,
    ),
    tex`모서리를 늘인 직선 $${2 * m}$개에서 두 직선을 고르는 방법은 $${m}\times${2 * m - 1}=${pairs(m)}$가지이고 그중 만나지 않는 경우가 $${k}$가지이므로, 한 점에서 만나는 경우는 $${pairs(m)}-${k}=${answer}$가지이다. 옆면의 모서리끼리 $${side}$가지, 밑면의 모서리끼리 $${side - par}$가지, 옆면과 밑면의 모서리 사이 $${2 * m}$가지를 더해도 $${side}+${side - par}+${2 * m}=${answer}$가지로 같다.`,
    tex`따라서 두 직선이 한 점에서 만나는 경우는 $${answer}$가지이다.`,
  );
}

const editions = [15, 27, 35, 52] as const;

const cases: ReasoningCase[] = editions.map((k) => ({
  parameters: { k },
  branch: [27, 52].includes(k)
    ? "평행한 쌍이 섞인 짝수 각뿔"
    : "꼬인 위치만 있는 홀수 각뿔",
  content: question.print([k]),
  ...explain(k),
}));

export const pyramidEdgePairs = written({
  id: "reasoning-m1-csr1218-pyramid-edge-line-pairs",
  grade: "중1",
  section: "두 직선의 위치 관계",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["e6-1-2-4-c1", "e6-1-2-5-c6"],
  title: "정각뿔의 모서리 직선 쌍을 분류해 밑면의 변 개수 거꾸로 찾기",
  insight:
    "모서리를 늘인 직선 쌍을 옆면끼리, 밑면끼리, 옆면과 밑면 사이로 나누어 만나는 경우, 평행한 경우, 꼬인 위치를 세고, 밑면의 변의 개수가 홀수인지 짝수인지에 따라 평행한 쌍이 달라짐을 반영해 주어진 개수에서 각뿔을 거꾸로 정해야 한다.",
  cases,
  inspect(content) {
    const [k] = question.parse(content);
    // Independent check: classify every pair of edge lines by coordinates
    // of a regular pyramid with apex above the centre.
    const found: number[] = [];
    for (let n = 3; n <= 12; n++) {
      const base = Array.from({ length: n }, (_, i) => [
        Math.cos((2 * Math.PI * i) / n),
        Math.sin((2 * Math.PI * i) / n),
        0,
      ]);
      const apex = [0, 0, 1];
      const lines: number[][][] = [
        ...base.map((p, i) => [p, base[(i + 1) % n]]),
        ...base.map((p) => [apex, p]),
      ];
      let none = 0;
      for (let i = 0; i < lines.length; i++)
        for (let j = i + 1; j < lines.length; j++)
          if (!linesMeet(lines[i], lines[j])) none++;
      if (none === k) found.push(n);
    }
    requireCondition(found.length === 1);
    const n = found[0];
    return proof(
      tex`$${meeting(n)}$`,
      [tex`$n(n-2)$`],
      [tex`$n(n-2)+\frac{n}{2}$`],
      [tex`=${k}$`],
    );
  },
});

function linesMeet([a, b]: number[][], [c, d]: number[][]) {
  const u = b.map((x, i) => x - a[i]);
  const v = d.map((x, i) => x - c[i]);
  const w = c.map((x, i) => x - a[i]);
  const cross = [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const size = Math.hypot(...cross);
  if (size < 1e-9) return false; // parallel lines never share one point
  const coplanar = Math.abs(
    cross[0] * w[0] + cross[1] * w[1] + cross[2] * w[2],
  );
  return coplanar < 1e-9;
}
