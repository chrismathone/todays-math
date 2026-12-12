import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Each entry denotes a printed equality, e.g. bc1 is b(k-1)=c(k-1).
// Different group sizes and overlaps matter, not the names of the letters.
const givens = [
  "bc1 bd1 ad3 ac3",
  "bc1 ad1 ab2 cd2",
  "bd1 cd2 bc2 ac3",
  "de1 bc2 ad2 ae1 ac3",
  "cd1 bc1 ce1 ac2 ad2 be3",
  "ce1 ae2 de3 ab1 cd4",
  "bc1 ad1 ac1 de3 ae4 bd4",
  "ce1 de2 ab3 bc3 be2",
  "ae1 bd1 ac1 ce2 cd2 be2",
  "bd1 bc1 be1 ce2 ad2 ae2",
  "bd1 ad2 ce1 af3 de2 be3",
  "af1 bd2 ce3 ae1 bf3 cd5",
  "ae1 bc2 df3 ef2 ad1 cd3",
  "bc1 cd1 ac1 ab3 ef2 cf3 df3",
  "ce1 bd1 ef1 cf2 be2 cd3 ac3",
  "ce1 af1 cf2 bc2 cd1 de2 ab3",
];
type Link = readonly [string, string, number];
const show = (pairs: string[]) =>
  pairs.map(([a, b]) => `$${a}=${b}$`).join(", ");
const chain = (letters: string[]) => `$${letters.join("=")}$`;

function make(row: string): ReasoningCase {
  const links = row.split(" ").map(([a, b, k]): Link => [a, b, Number(k)]);
  const letters = [...new Set(links.flatMap(([a, b]) => [a, b]))].sort();
  const weights = [...new Set(links.map(([, , k]) => k))].sort();
  const equations = links.map(([a, b, k]) => `$${a}(k-${k})=${b}(k-${k})$`);
  const work: string[] = [];
  const restrictions: { k: number; pairs: string[]; counter: string }[] = [];
  const allPairs = letters.flatMap((a, i) =>
    letters.slice(i + 1).map((b) => a + b),
  );
  for (const k of weights) {
    const groups = letters.map((a) => [a]);
    const retained: string[] = [];
    for (const [a, b, t] of links) {
      if (k === t) continue;
      retained.push(a + b);
      const first = groups.find((g) => g.includes(a))!;
      const second = groups.find((g) => g.includes(b))!;
      if (first !== second) {
        groups.splice(groups.indexOf(second), 1);
        first.push(...second);
        first.sort();
      }
    }
    const factors = weights
      .filter((t) => t !== k)
      .map((t) => `$${k}-${t}=${k - t}$`);
    work.push(
      `$k=${k}$이면 $${k}-${k}=0$을 곱한 등식에서는 어느 두 수를 넣어도 $0=0$이다. 나머지 곱하는 수는 ${factors.join(", ")}이다. 각 등식의 양변을 해당하는 수로 나누면 ${show(retained)}이다.`,
    );
    if (groups.length === 1) {
      work.push(
        `같은 문자를 따라 등식을 이으면 ${chain(letters)}이다. 이때는 어느 조건을 추가해도 된다.`,
      );
      continue;
    }
    if (groups.length !== 2)
      throw Error("등식 하나로 이을 수 없는 조건입니다.");
    const [left, right] = groups;
    const pairs = allPairs.filter(
      ([a, b]) => left.includes(a) !== left.includes(b),
    );
    const counter = `$${left.join("=")}=1$, $${right.join("=")}=2$`;
    restrictions.push({ k, pairs, counter });
    work.push(
      `같은 문자를 따라 등식을 이으면 ${chain(left)}와 ${chain(right)}의 두 무리로 나뉜다. 한 무리 안의 값은 모두 같으므로 서로 다른 무리에서 하나씩 골라 같다고 하면 모든 수가 같아진다. 그런 조건은 ${show(pairs)}이다.`,
      `같은 무리 안에서 두 수를 골라 같다고 해도 ${counter}로 놓으면 원래 등식과 추가 조건이 모두 참이다. 두 무리의 값이 다르므로 이 경우는 제외한다.`,
    );
  }
  const accepted = allPairs.filter((pair) =>
    restrictions.every((r) => r.pairs.includes(pair)),
  );
  const answer = show(accepted);
  const check = restrictions.map((r) => `$k=${r.k}$일 때의 ${show(r.pairs)}`);
  const witness = restrictions[0];
  const bad = allPairs.find((pair) => !witness.pairs.includes(pair))!;
  const sample = links[0];
  return {
    parameters: { links },
    branch:
      restrictions.length === 1
        ? "한 값에서만 갈라짐"
        : restrictions.some((r) => r.pairs.length === letters.length - 1)
          ? accepted.length === 1
            ? "따로 남는 수의 짝이 유일함"
            : "따로 남는 수에 여러 짝"
          : "두 수 이상인 무리끼리 연결",
    content: `정수 $k$와 수 $${letters.join(",")}$가 다음 등식을 모두 만족한다.\n${equations.join(", ")}\n$k$가 어떤 정수이든 $${letters.join(",")}$가 모두 같아지도록 한 쌍을 미리 골라 두 수의 값이 같다는 조건을 추가한다. 가능한 조건을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `등식의 양변을 같은 수로 나누려면 그 수가 $0$이 아니어야 한다. 예를 들어 ${equations[0]}에서 $k\\ne${sample[2]}$이면 $k-${sample[2]}$로 나누어 $${sample[0]}=${sample[1]}$를 얻지만, $k=${sample[2]}$이면 두 수가 달라도 등식이 성립한다.`,
      `$k$의 값이 $${weights.join(",")}$ 중 어느 것도 아니면 모두 나눌 수 있다. 따라서 ${show(links.map(([a, b]) => a + b))}이고 이를 차례로 연결하면 ${chain(letters)}이다. 남은 경우는 곱하는 수 중에 $0$이 있는 경우이다.`,
      ...work,
      `하나의 조건을 미리 정해야 하므로 ${check.join(", ")}에서 ${restrictions.length === 1 ? "허용한 것만" : "공통으로 허용한 것만"} 남긴다. ${answer}의 각 조건은 갈라진 두 무리를 언제나 하나로 이어 주고, 다른 조건마다 앞에서 만든 반례가 있다.`,
      `원래 등식과 추가 조건은 모든 수에 $1$을 넣으면 어느 $k$에서도 성립한다. 따라서 가능한 조건은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `곱하는 수가 $0$인 경우를 가려 $k$가 $${weights.join(",")}$ 중 하나일 때만 따로 조사했다.`,
        `${equations[0]}에서 $k=${sample[2]}$이면 양변을 $0$으로 나눌 수 없음을 밝혔다.`,
        `서로 다른 두 수가 첫 번째 등식 ${equations[0]}에서 양변을 같게 한다고 가정하고 $k\\ne${sample[2]}$이면 모순임을 보여 각 등식의 예외를 구했다.`,
        `$k=${sample[2]}$인 경우에도 ${equations[0]}에서 $${sample[0]}=${sample[1]}$를 얻었다.`,
      ),
      mark(
        `${check.join(", ")}처럼 각 경우에서 반드시 다른 두 무리의 수를 골라야 하는 이유를 설명했다.`,
        `$k=${witness.k}$일 때 ${witness.counter}처럼 두 무리가 달라질 수 있음을 보이고 ${show([witness.pairs[0]])}이면 충분함을 보였다.`,
        `추가 조건을 먼저 골라 $k$의 예외마다 한 문자와 같은 값을 가져야 하는 문자를 차례로 찾아 ${chain(letters)}가 되는지 확인했다.`,
        `$k=${witness.k}$일 때 ${witness.counter}라는 반례가 있는데도 ${show([bad])}이면 충분하다고 했다.`,
      ),
      mark(
        `어느 경우에도 통하는 조건 ${answer}를 모두 찾고 나머지 조건에서는 두 값이 달라질 수 있음을 보였다.`,
        `${show([accepted[0]])}이면 모든 $k$에서 충분함을 보였다.`,
        `앞서 나눈 무리마다 $1$과 $2$를 주는 예에서 거짓이 되는 조건을 모아, 일치하지 않는 두 값을 언제나 배제하는 조건이 ${answer}임을 보였다.`,
        `$k$에 따라 추가할 조건을 다르게 골라도 된다고 보아 ${show([bad])}까지 포함했다.`,
      ),
    ],
  };
}

export const links = advanced({
  id: "reasoning-m1-equations-links",
  section: "등식의 성질",
  title: "여러 수에 관한 등식",
  insight:
    "양변을 공통인 수로 나누지 못하는 경우마다 남은 등식만으로 어느 수들이 같아지는지 다르다. 한 조건으로 모든 경우를 보장하고, 다른 조건에는 실제로 결론이 깨지는 예를 만들어야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [header, body, copy] = read(
      content,
      figure,
      /^정수 \$k\$와 수 \$(a,b,c,d(?:,e(?:,f)?)?)\$가 다음 등식을 모두 만족한다\.\n(\$[^\n]+)\n\$k\$가 어떤 정수이든 \$([a-f,]+)\$가 모두 같아지도록 한 쌍을 미리 골라 두 수의 값이 같다는 조건을 추가한다\. 가능한 조건을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    if (header !== copy) throw Error("문자의 목록이 일치하지 않습니다.");
    const letters = header.split(",");
    const n = letters.length;
    const equations = body.split(", ").map((text) => {
      const [s, k, t, same] = read(
        text,
        undefined,
        /^\$([a-f])\(k-([1-9])\)=([a-f])\(k-([1-9])\)\$$/,
      );
      if (s === t || k !== same || !letters.includes(s) || !letters.includes(t))
        throw Error("등식의 양변을 확인해야 합니다.");
      return [letters.indexOf(s), letters.indexOf(t), Number(k)];
    });
    if (
      new Set(equations.map(([x, y]) => [x, y].sort().join(","))).size !==
      equations.length
    )
      throw Error("등식이 중복됩니다.");
    // If the conclusion fails, replace one value class by 1 and the rest
    // by 0. All equalities still hold. A nonconstant binary assignment is
    // possible iff all disagreements require at most one value of k.
    const witnesses: number[] = [];
    for (let mask = 1; mask < (1 << n) - 1; mask++) {
      const needed = new Set<number>();
      for (const [i, j, w] of equations)
        if (((mask >> i) ^ (mask >> j)) & 1) needed.add(w);
      if (needed.size <= 1) witnesses.push(mask);
    }
    const allowed: string[] = [];
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        if (witnesses.every((mask) => ((mask >> i) ^ (mask >> j)) & 1))
          allowed.push(letters[i] + letters[j]);
      }
    if (!allowed.length) throw Error("추가할 등식이 없습니다.");
    return show(allowed);
  },
});
