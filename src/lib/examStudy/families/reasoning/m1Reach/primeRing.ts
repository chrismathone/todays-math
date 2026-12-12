import { eulReul, waGwa } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { list, mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { prime, sieve } from "./arithmetic";

// The two exceptional numbers need not be near the four of like parity.
// No two pages have the same allowed endpoint pairs, even up to reversing
// the four and/or exchanging the two exceptional numbers.
const givens = [
  [1, 3, 4, 5, 7, 8],
  [1, 2, 4, 6, 8, 9],
  [1, 3, 5, 7, 8, 10],
  [1, 3, 5, 6, 7, 12],
  [1, 3, 5, 7, 8, 12],
  [1, 3, 5, 7, 10, 12],
  [1, 2, 4, 6, 8, 13],
  [1, 3, 5, 7, 12, 14],
  [1, 3, 4, 5, 7, 16],
  [1, 3, 5, 7, 12, 16],
  [1, 6, 8, 10, 12, 17],
  [1, 3, 5, 7, 24, 26],
] as const;

function differences(ring: number[]) {
  return ring.map((a, i) => Math.abs(a - ring[(i + 1) % ring.length]));
}

// Print each circle from its least number, with the smaller neighbour next.
function standard(ring: number[]) {
  const at = ring.indexOf(Math.min(...ring));
  const [head, ...tail] = [...ring.slice(at), ...ring.slice(0, at)];
  return [head, ...(tail[0] < tail[tail.length - 1] ? tail : tail.reverse())];
}
function compare(a: number[], b: number[]) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function make(values: (typeof givens)[number]): ReasoningCase {
  const even = values.filter((n) => n % 2 === 0),
    odd = values.filter((n) => n % 2 === 1);
  const [u, v] = even.length === 2 ? even : odd;
  const block = even.length === 4 ? even : odd;
  const kind = even.length === 4 ? "짝수" : "홀수";
  const neighbours = (n: number) => block.filter((k) => prime(Math.abs(k - n)));
  const near = (n: number) =>
    `$${n}$에서 ${list(block)}까지의 차는 차례로 ${list(block.map((x) => Math.abs(n - x)))}이다. 이 중 $${n}$과 이웃할 수 있는 ${kind}는 ${list(neighbours(n))}이다.`;
  const adjacent = prime(v - u);
  const circles: number[][] = [];
  const show = (path: number[]) => `$(${path.join(",")})$`;
  const test = (group: number[]) => {
    const orders = group.length === 1 ? [group] : [group, [...group].reverse()];
    const valid: number[][] = [];
    const report = orders.map((order) => {
      const a = Math.abs(order[0] - u),
        b = Math.abs(order[order.length - 1] - v);
      const allowed = prime(a) && prime(b);
      if (allowed) valid.push(order);
      return `${show(order)}의 양 끝 차는 $(${a},${b})$이므로 ${allowed ? "가능하다" : `$${!prime(a) ? a : b}$이 소수가 아니어서 불가능하다`}.`;
    });
    return { valid, report: report.join(" ") };
  };
  let joined = `$${v}-${u}=${v - u}$은 $2$보다 큰 짝수이므로 두 수는 이웃할 수 없다.`;
  if (adjacent) {
    const all = test([...block]);
    joined = `$${v}-${u}=2$이므로 두 수가 이웃할 수도 있다. 그때 다른 쪽 길에는 네 수가 모두 들어간다. ${all.report}`;
    for (const path of all.valid) circles.push(standard([u, ...path, v]));
  }
  const splits = [1, 2, 3].map((i) => {
    const left = test(block.slice(0, i)),
      right = test(block.slice(i));
    const count = left.valid.length * right.valid.length;
    for (const first of left.valid)
      for (const other of right.valid) {
        circles.push(standard([u, ...first, v, ...[...other].reverse()]));
      }
    return `$${block[i - 1]}$과 $${block[i]}$ 사이를 나누는 경우이다. ${left.report} ${right.report} 두 묶음을 모두 놓는 방법은 $${left.valid.length}\\times${right.valid.length}=${count}$가지이다.`;
  });
  circles.sort(compare);
  const answer = tuples(circles);
  const trap = [...block, u, v].find((n) => n !== u && !prime(Math.abs(n - u)));
  const bad =
    trap === undefined
      ? [v, block.find((n) => !prime(Math.abs(v - n)))!]
      : [u, trap];
  return {
    parameters: { values },
    branch: adjacent
      ? "두 수가 직접 이웃하는 경우도 가능"
      : circles.length === 1
        ? "떨어진 두 수 사이가 한 가지로 결정"
        : "떨어진 두 수 사이에 여러 배열",
    content: `여섯 수 $${values.join(",")}$${eulReul(values[5])} 원 둘레에 한 번씩 적어 이웃한 두 수의 차가 모두 소수가 되게 한다. 차는 큰 수에서 작은 수를 뺀 값이다. 돌리거나 뒤집어 같아지는 것은 하나로 셀 때, 가능한 배열을 모두 구하고 빠진 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `${list(block)}은 모두 ${kind}이므로 이들끼리의 차는 짝수이다. 짝수인 소수는 $2$뿐이어서 이 네 수끼리 이어지는 동안에는 $2$씩 커지거나 $2$씩 작아져야 한다. 중간에 방향을 바꾸면 $${block[0]},${block[1]},${block[0]}$처럼 두 칸 전에 쓴 수가 다시 나오기 때문이다.`,
      `원에서 $${u}$와 $${v}$ 사이를 양쪽으로 따라가면 네 수는 한쪽에 전부 있거나 두 쪽에 나뉜다. 각 쪽에는 ${list(block)}에서 빠짐없이 이어진 수만 들어간다. 따라서 두 쪽에 나뉜다면 이 순서의 세 틈 중 한 곳에서만 갈라진다.`,
      sieve(values[5] - values[0]),
      near(u),
      near(v),
      `어느 쪽이든 $${u}$에서 $${v}$로 가는 순서로 읽는다. 각 묶음 뒤에 적은 짝은 처음 수와 $${u}$의 차, 마지막 수와 $${v}$의 차이다. 묶음 안에서 이웃한 수의 차는 모두 $2$이므로 이 짝의 두 수가 모두 소수이면 충분하다.`,
      joined,
      `두 쪽에 나뉠 때는 $${block[0]}$이 들어 있는 쪽부터 읽으면 뒤집어서 같은 배열을 두 번 세지 않는다. 한쪽 순서를 정할 때마다 다른 쪽의 가능한 순서를 하나씩 붙인다.`,
      ...splits,
      `한쪽은 $${u}$에서 $${v}$로 읽고 다른 쪽은 거꾸로 돌아와 원을 닫는다. 가장 작은 수부터 두 이웃 중 작은 쪽으로 읽어 확인하면 ${circles.map((r) => `${show(r)}의 차는 $${differences(r).join(",")}$`).join(", ")}이다. 마지막과 처음 사이까지 모두 소수이다.`,
      `한 묶음인 경우와 나눌 수 있는 모든 틈을 확인했으므로 가능한 배열은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${kind} 네 개가 $2$씩 이어지고 $${u}$와 $${v}$ 사이에서 한 묶음 또는 두 묶음이 되는 이유를 밝혔다.`,
        `같은 ${kind}끼리 이웃하면 차가 $2$여야 한다고 밝혔다.`,
        `${list(block)}에서 차가 $2$인 세 쌍을 선으로 이은 뒤 $${u}$와 $${v}$를 놓을 수 있는 틈을 찾았다.`,
        `$${block[0]}$과 $${block[2]}$의 차 $4$도 허용했다.`,
      ),
      mark(
        `두 끝의 차를 조사하여 $${u}$와 $${v}$의 이웃과 두 수가 직접 붙을 수 있는지 판정했다.`,
        `$${u}$에 이웃할 수 있는 ${kind} ${list(neighbours(u))}을 찾았다.`,
        `여섯 수 중 두 수를 고른 모든 짝에서 소수인 차만 연결해 $${v}$에 이어질 수 있는 수를 찾았다.`,
        `$${bad[0]}$과 $${bad[1]}$의 차 $${Math.abs(bad[0] - bad[1])}$은 소수가 아닌데도 두 수를 이웃하게 놓았다.`,
      ),
      mark(
        `각 묶음의 방향을 빠짐없이 확인하고 뒤집어서 같은 원을 한 번씩만 세어 $${circles.length}$가지를 얻었다.`,
        `${show(circles[0])}에서 처음과 마지막 사이까지 여섯 차를 모두 확인했다.`,
        `$${values[0]}$에서 출발해 더 작은 이웃부터 이어지는 모든 길을 그리고 나머지 수를 한 번씩 거쳐 출발점까지 닫히는 경우만 골랐다.`,
        `${show(circles[0])}${waGwa(circles[0][5])} 반대로 읽은 ${show([circles[0][0], ...circles[0].slice(1).reverse()])}까지 따로 셌다.`,
      ),
    ],
  };
}

export const primeRing = advanced({
  id: "reasoning-m1-reach-prime-ring",
  section: "소수와 거듭제곱",
  title: "원 둘레에 놓인 여섯 수",
  insight:
    "짝수끼리 또는 홀수끼리 이웃할 때 가능한 차와 중복 금지를 함께 써서 배열을 묶음으로 나눈다. 양 끝의 차와 원을 닫는 방향까지 따져야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const values = read(
      content,
      figure,
      /^여섯 수 \$([1-9]\d?(?:,[1-9]\d?){5})\$(?:을|를) 원 둘레에 한 번씩 적어 이웃한 두 수의 차가 모두 소수가 되게 한다\. 차는 큰 수에서 작은 수를 뺀 값이다\. 돌리거나 뒤집어 같아지는 것은 하나로 셀 때, 가능한 배열을 모두 구하고 빠진 경우가 없는 이유를 설명하시오\.$/,
    )[0]
      .split(",")
      .map(Number);
    if (new Set(values).size !== 6)
      throw Error("서로 다른 여섯 수가 필요합니다.");
    // Fix only the rotation. Walk every permutation, testing also the seam.
    const [first, ...rest] = values.sort((a, b) => a - b);
    const answers: number[][] = [];
    function visit(path: number[], left: number[]) {
      if (left.length) {
        for (const n of left)
          visit(
            [...path, n],
            left.filter((v) => v !== n),
          );
        return;
      }
      if (path[1] > path[5]) return;
      for (let i = 0; i < 6; i++) {
        const diff = Math.abs(path[i] - path[(i + 1) % 6]);
        if (diff === 1) return;
        for (let d = 2; d < diff; d++) if (diff % d === 0) return;
      }
      answers.push(path);
    }
    visit([first], rest);
    if (!answers.length) throw Error("원을 닫는 배열이 없습니다.");
    return tuples(answers);
  },
});
