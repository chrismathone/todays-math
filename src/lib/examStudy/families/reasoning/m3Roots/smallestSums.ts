import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { mark, pairs, read, roots } from "./shared";

// Only the two smallest POSITIVE sums and the maximum are given. A
// zero sum can change which entries have been observed.
const observations = [
  [1, 3, 9],
  [3, 5, 15],
  [2, 6, 16],
  [4, 8, 22],
  [1, 5, 11],
  [2, 6, 12],
  [3, 5, 9],
  [2, 8, 18],
  [2, 8, 10],
  [4, 6, 10],
  [6, 8, 14],
  [6, 10, 16],
] as const;

function make([p, q, max]: (typeof observations)[number]): ReasoningCase {
  const triples: number[][] = [];
  const possibleZero = p + q === max;
  if (possibleZero) triples.push([p / 2, q / 2, max / 2]);
  const y = (max - q) / 2;
  const trials = [-p, p].map((value) => {
    const z = (max - value) / 2,
      x = max - y - z;
    const valid = x > 0 && x < y && y < z;
    if (valid) triples.push([x, y, z]);
    const reason = valid
      ? `$0<${x}<${y}<${z}$이므로 남긴다.`
      : x === y
        ? `$x=y=${x}$이므로 $x<y$에 어긋난다.`
        : `$x=${x}>${y}=y$이므로 $x<y$에 어긋난다.`;
    return `$x+y-z=${value}$이면 $z=(${max}${value > 0 ? "-" : "+"}${p})\\div 2=${z}$이고 $x=${max}-${y}-${z}=${x}$이다. ${reason}`;
  });
  triples.sort(([x], [w]) => x - w);
  const answer = pairs(triples.map(([x, y, z]) => [x * x, y * y, z * z]));
  const checks = triples.map(([x, y, z]) => {
    const c = x + y - z;
    return `$(x,y,z)=(${x},${y},${z})$이면 $${x}+${y}+${z}=${max}$이다. 한 수씩 부호를 바꾸면 $${max}-${2 * x}=${max - 2 * x}$, $${max}-${2 * y}=${max - 2 * y}$, $${max}-${2 * z}=${c}$이다. ${c === 0 ? "$0$은 빼고" : c < 0 ? `$${c}$의 반대인 $${-c}$까지 넣어` : "이 세 수를 포함해"} 양수를 작은 순서로 쓰면 $${c === 0 ? [p, q, max].join(",") : [p, q, max - 2 * x, max].join(",")}$이다. 이때 $${x}^2=${x * x}$, $${y}^2=${y * y}$, $${z}^2=${z * z}$이다.`;
  });
  return {
    parameters: { p, q, max },
    branch: possibleZero
      ? "영이 나온 경우 포함"
      : triples.length === 2
        ? "두 부호 모두 가능"
        : "한 부호만 순서에 맞음",
    content: `$0<a<b<c$이다. $\\pm\\sqrt{a}$, $\\pm\\sqrt{b}$, $\\pm\\sqrt{c}$에서 각각 한 수씩 골라 만든 합 중 가장 큰 값은 $${max}$이다. 양수인 합 중 가장 작은 값은 $${p}$, 두 번째로 작은 값은 $${q}$이다. 가능한 $(a,b,c)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$x=\\sqrt{a}$, $y=\\sqrt{b}$, $z=\\sqrt{c}$라 하면 $0<x<y<z$이다. 모두 양수를 골라야 가장 크므로 $x+y+z=${max}$이다.`,
      `세 부호를 모두 바꾸면 합은 절댓값이 같고 부호가 반대인 수가 되며 $0$은 그대로이다. 따라서 가장 큰 값과 그 값에서 한 수씩 부호를 바꾼 세 합을 구하면 나머지 네 합도 알 수 있다.`,
      `한 수의 부호를 바꾸면 그 수의 두 배만큼 줄어든다. $${max}-2x>${max}-2y$이고 $${max}-2y=x+(z-y)>0$이다.`,
      `남은 합은 $${max}-2z=x+y-z$이다. $x-y+z$에서 이 합을 빼면 $2(z-y)>0$이고, 이 합의 반대인 $z-x-y$를 빼면 $2x>0$이다. 따라서 두 부호 중 양수가 있으면 그 값이 가장 작다.`,
      `$x+y=z$이면 합 $0$은 양수에 들어가지 않는다. 작은 양수부터 $x-y+z=2x$, $-x+y+z=2y$이고 두 값의 합은 $2z=${max}$이다.`,
      possibleZero
        ? `$${p}+${q}=${max}$이므로 $x=${p}\\div 2=${p / 2}$, $y=${q}\\div 2=${q / 2}$, $z=${max}\\div 2=${max / 2}$이다. $0<${p / 2}<${q / 2}<${max / 2}$이므로 남긴다.`
        : `그런데 $${p}+${q}=${p + q}\\ne ${max}$이므로 $x+y=z$일 수 없다.`,
      `$x+y\\ne z$이면 둘째로 작은 양수가 $${max}-2y=${q}$이다. 따라서 $y=(${max}-${q})\\div 2=${y}$이고 $${max}-2z=\\pm ${p}$이다.`,
      ...trials,
      ...checks,
      `각 경우에 두 작은 양수와 가장 큰 값이 모두 맞는다. $a=x^2$, $b=y^2$, $c=z^2$이므로 가능한 $(a,b,c)$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가장 큰 합 $${max}$과 한 부호씩 바꾼 세 합으로 모든 부호를 설명했다.`,
        `세 양의 제곱근의 합이 $${max}$임을 밝혔다.`,
        `여덟 합을 전부 적어 부호만 반대인 두 합씩 묶었다.`,
        `세 기호에서 같은 부호만 골라 $\\pm ${max}$만 가능하다고 보았다.`,
      ),
      mark(
        `$x+y-z$와 그 반대가 모두 $x-y+z$보다 작음을 보였다.`,
        `$${max}-2x>${max}-2y>0$을 설명했다.`,
        `$z>x+y$와 $z<x+y$에서 각각 양의 합들을 직접 정렬했다.`,
        `$z>x+y$일 때 $z-x-y$를 빠뜨렸다.`,
      ),
      mark(
        `$0$이 나오려면 $${p}+${q}$가 $${max}$와 같아야 함을 이용해 그 경우를 판정했다.`,
        `$z=x+y$이면 양의 합 중 하나가 $2x$임을 밝혔다.`,
        `$z=x+y$를 여덟 합에 넣고 영을 제외한 뒤 $2x=${p}$, $2y=${q}$, $2z=${max}$가 동시에 가능한지 확인했다.`,
        `$0$도 포함하여 가장 작은 양수를 구했다.`,
      ),
      mark(
        `$y=${y}$일 때의 두 부호를 순서와 대조하고 모든 후보를 처음 조건에 넣었다.`,
        `영이 없을 때 $${max}-2y=${q}$를 얻었다.`,
        `$x+z=${max - y}$에서 $z-x$의 후보를 구해 $x,y,z$의 순서와 비교했다.`,
        `양의 제곱근 $${triples[0][2]}$을 제곱하지 않고 $c$로 답했다.`,
      ),
    ],
  };
}

export const smallestSums = roots({
  id: "reasoning-m3-smallest-sums",
  title: "양수인 합의 순서로 세 제곱근 복원하기",
  difficulty: "심화상",
  insight:
    "부호가 반대인 합을 묶고 작은 양수의 순서를 증명한 뒤 합이 영이라 순서에서 빠지는 경우까지 찾아야 한다.",
  cases: observations.map(make),
  solve(line) {
    const [max, p, q] = read(
      line,
      /^\$0<a<b<c\$이다\. \$\\pm\\sqrt\{a\}\$, \$\\pm\\sqrt\{b\}\$, \$\\pm\\sqrt\{c\}\$에서 각각 한 수씩 골라 만든 합 중 가장 큰 값은 \$([1-9]\d?)\$이다\. 양수인 합 중 가장 작은 값은 \$([1-9]\d?)\$, 두 번째로 작은 값은 \$([1-9]\d?)\$이다\. 가능한 \$\(a,b,c\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (!(p < q && q < max)) throw new Error("서로 다른 세 양수가 필요합니다.");
    // Any positive nonmaximum sum, or its opposite, differs from the
    // maximum by twice one root. Two distinct observations thus fix two
    // integral doubled roots, and their total fixes the third. Try every
    // ordered partition on that grid, explicitly sorting all eight sums.
    const hits: string[] = [];
    for (let x = 1; x < 2 * max; x++)
      for (let y = x + 1; y < 2 * max - x - y; y++) {
        const z = 2 * max - x - y;
        const values: number[] = [];
        for (const i of [-x, x])
          for (const j of [-y, y])
            for (const k of [-z, z])
              if (i + j + k > 0) values.push((i + j + k) / 2);
        values.sort((u, v) => u - v);
        if (values[0] === p && values[1] === q && values.at(-1) === max)
          hits.push(
            `$(${[x, y, z].map((n) => fraction(n * n, 4)).join(",")})$`,
          );
      }
    if (!hits.length) throw new Error("작은 두 합의 순서가 맞지 않습니다.");
    return hits.join(", ");
  },
});
