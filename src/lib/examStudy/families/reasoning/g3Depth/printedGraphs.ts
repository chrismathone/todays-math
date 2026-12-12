import type { ReasoningFamily } from "../types";
import { only, read } from "./shared";

const row = String.raw`(\$(?:\\blacksquare|\\bullet)(?:\\,(?:\\blacksquare|\\bullet)){0,7}\$)`;
const marks = (line: string) => line.match(/\\blacksquare|\\bullet/g)!;

export const solveLegend: ReasoningFamily["solve"] = (content, figure) => {
  const [a, b, total, more] = read(
    content,
    figure,
    new RegExp(
      String.raw`^빌린 책을 나타낸 그림그래프에서 동화책 줄은 ${row}, 과학책 줄은 ${row}입니다\. 같은 그림은 어느 줄에서나 같은 권수를 나타냅니다\. 큰 그림 \$\\blacksquare\$ 한 개는 작은 그림 \$\\bullet\$ 한 개보다 많은 권수를 나타냅니다\. 두 줄의 합계는 \$([1-9]\d)\$권이고 (동화책|과학책)을 더 많이 빌렸습니다\. 큰 그림과 작은 그림 한 개가 각각 몇 권을 나타내는지 구하고 답이 하나뿐인 까닭을 설명하세요\.$`,
    ),
  );
  const lines = [marks(a), marks(b)];
  const answers: string[] = [];
  // Read each printed symbol at both trial values; do not derive a bound
  // from the aggregate counts used by the author's solution.
  for (let big = 2; big <= +total; big++)
    for (let small = 1; small < big; small++) {
      const [story, fact] = lines.map((line) =>
        line.reduce(
          (sum, mark) => sum + (mark === "\\bullet" ? small : big),
          0,
        ),
      );
      if (story + fact !== +total) continue;
      if (more === "동화책" ? story > fact : fact > story)
        answers.push(`큰 그림 $${big}$권, 작은 그림 $${small}$권`);
    }
  return only(answers);
};

export const solveEqualRows: ReasoningFamily["solve"] = (content, figure) => {
  const [large, small, a, b, c] = read(
    content,
    figure,
    new RegExp(
      String.raw`^공책을 세 반에 나누어 줄 계획을 그림그래프로 나타냈습니다\. 큰 그림 \$\\blacksquare\$ 한 개는 \$([1-9]\d?)\$권, 작은 그림 \$\\bullet\$ 한 개는 \$([1-9])\$권입니다\. 가 반은 ${row}, 나 반은 ${row}, 다 반은 ${row}입니다\. 그림을 바꾸거나 지우지 않고 한 번에 그림 하나를 다른 줄로 옮깁니다\. 세 반이 똑같은 수의 공책을 받으려면 적어도 몇 번 옮겨야 하는지 구하세요\. 그때 가, 나, 다 반의 큰 그림 수를 차례로 쓴 것을 모두 구하고 이유를 설명하세요\.$`,
    ),
  );
  const stock = [a, b, c].map((s) => {
    const icons = marks(s),
      n = icons.filter((m) => m === "\\bullet").length;
    return [icons.length - n, n];
  });
  // Check every allocation, even ones with a different number of large
  // pictures in all three rows. Maximise how many pictures can stay put.
  const allocations = (index: number) => {
    const count = stock.reduce((s, t) => s + t[index], 0);
    const triples = [];
    for (let x = 0; x <= count; x++)
      for (let y = 0; y <= count - x; y++) triples.push([x, y, count - x - y]);
    return triples;
  };
  const bigs = allocations(0),
    smalls = allocations(1);
  let best = Infinity;
  const answers: string[] = [];
  for (const lhs of bigs)
    for (const rhs of smalls) {
      const sizes = lhs.map(
        (n, i) => n * Number(large) + rhs[i] * Number(small),
      );
      if (sizes[0] !== sizes[1] || sizes[1] !== sizes[2]) continue;
      let changed = 0;
      for (const [i, [x, y]] of stock.entries()) {
        changed += x + y - Math.min(x, lhs[i]) - Math.min(y, rhs[i]);
      }
      if (changed < best) {
        best = changed;
        answers.length = 0;
      }
      if (changed === best) answers.push(`$(${lhs.join(", ")})$`);
    }
  if (!answers.length)
    throw new Error("세 줄의 공책 수를 같게 만들 수 없습니다.");
  return `최소 $${best}$번, ${answers.join(", ")}`;
};
