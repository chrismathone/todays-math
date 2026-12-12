import { eulReul, iGa, waGwa } from "@/lib/middle/m2Josa";
import { read, root, times } from "../m3Depth/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { radicals } from "./shared";

// Only the four printed multipliers and the two radicands on the right.
const givens = [
  [3, 1, 1, 1, 2, 10],
  [2, 2, 1, 1, 5, 14],
  [2, 2, 2, 1, 3, 18],
  [1, 2, 1, 1, 6, 15],
  [1, 2, 2, 1, 5, 15],
  [2, 2, 1, 3, 2, 20],
  [4, 1, 1, 2, 12, 15],
  [2, 1, 2, 3, 5, 7],
  [1, 2, 1, 4, 7, 11],
  [1, 1, 1, 3, 6, 10],
  [1, 1, 2, 4, 6, 12],
  [1, 2, 2, 2, 12, 18],
] as const;

function make([p, q, r, s, a, b]: (typeof givens)[number]): ReasoningCase {
  const sum = a + b,
    prod = a * b,
    floor = Math.floor(Math.sqrt(prod));
  const uExpr = `${times(p, "x")}+${times(q, "y")}`;
  const zExpr = `${times(r, "x")}-${times(s, "y")}`;
  const m = p * s + q * r;
  const trials = [a, b].flatMap((u) =>
    [sum - u, u - sum].map((z) => {
      const left = s * u + q * z,
        right = r * u - p * z;
      const x = left / m,
        y = right / m;
      const why =
        Math.min(left, right) <= 0
          ? `$${left <= 0 ? "x" : "y"}${Math.min(left, right) === 0 ? "=" : "<"}0$이므로 제외한다.`
          : !Number.isInteger(x) || !Number.isInteger(y)
            ? `$${left % m ? left : right}$${iGa(left % m ? left : right)} $${m}$의 배수가 아니므로 제외한다.`
            : "";
      const show = `$(u,z)=(${u},${z})$이면 $${m}x=${s * u}${z > 0 ? "+" : "-"}${q * Math.abs(z)}=${left}$, $${m}y=${r * u}${z > 0 ? "-" : "+"}${p * Math.abs(z)}=${right}$이다. ${why || `$${m}$로 나누면 $(x,y)=(${x},${y})$이다.`}`;
      return { u, z, x, y, show, why };
    }),
  );
  const good = trials
    .filter((t) => !t.why)
    .sort((i, j) => i.x - j.x || i.y - j.y);
  const answer = tuples(good.map((t) => [t.x, t.y]));
  const rejected = trials.find((t) => t.why)!;
  // Find a genuine false positive for just u+|z| = a+b.
  let wrong = "";
  for (let x = 1; p * x < sum && !wrong; x++)
    for (let y = 1; p * x + q * y < sum; y++) {
      const u = p * x + q * y,
        v = Math.abs(r * x - s * y);
      if (u + v === sum && u * v !== prod) {
        wrong = `$(x,y)=(${x},${y})$이면 $(u,v)=(${u},${v})$이므로 합은 $${sum}$이지만 곱은 $${u * v}\\ne ${prod}$이다.`;
        break;
      }
    }
  const checks = good.map(
    ({ x, y, u, z }) =>
      `$(${x},${y})$에서 $u=${p * x}+${q * y}=${u}$, $v=|${r * x}-${s * y}|=${Math.abs(z)}$이다.`,
  );
  return {
    parameters: { p, q, r, s, a, b },
    branch:
      good.length === 3
        ? "두 순서 중 한쪽에서 두 부호가 가능"
        : good[0].u === good[1].u
          ? "한 순서에서 두 부호가 가능"
          : "두 순서에서 한 부호씩 가능",
    content: `자연수 $x,y$에 대하여 $${root(uExpr)}+${root(`|${zExpr}|`)}=${root(a)}+${root(b)}$이다. 가능한 $(x,y)$를 모두 구하고 양쪽에서 근호 안의 두 수의 합만 비교해서는 안 되는 이유를 반례로 설명하시오.`,
    answer,
    steps: [
      `왼쪽에서 $u=${uExpr}$, $z=${zExpr}$, $v=|z|$로 놓는다. 합과 곱을 함께 보려고 제곱하면 $\\sqrt{uv}$가 두 번 생겨 $(\\sqrt u+\\sqrt v)^2=u+v+2\\sqrt{uv}$이다.`,
      `오른쪽의 제곱도 $${a}+${b}+2${root(`${a}\\times ${b}`)}=${sum}+2${root(prod)}$이다. 정수 $k=${sum}-u-v$로 놓으면 $2\\sqrt{uv}=k+2${root(prod)}$이다.`,
      `다시 제곱하면 $4uv=k^2+4k${root(prod)}+${4 * prod}$이다. $k\\ne 0$이면 $${root(prod)}=\\frac{4uv-k^2-${4 * prod}}{4k}$이므로 유리수이다.`,
      `그런데 $${floor}^2<${prod}<${floor + 1}^2$이다. 분모가 $1$보다 큰 기약분수는 제곱해도 분자와 분모에 공통인 소인수가 없어 정수가 되지 않는다. 따라서 $${root(prod)}$${iGa(prod)} 유리수일 수 없으므로 $k=0$이다.`,
      `그러므로 $u+v=${sum}$이고 $4uv=${4 * prod}$에서 $uv=${prod}$이다. 합만 같아서는 부족하다. ${wrong}`,
      `합과 차로 두 수를 구한다. $(u-v)^2=(u+v)^2-4uv$에 대입하면 $(u-v)^2=${sum ** 2}-${4 * prod}=${(b - a) ** 2}$이다. $|u-v|=${b - a}$이므로 큰 수는 $(${sum}+${b - a})\\div 2=${b}$, 작은 수는 $(${sum}-${b - a})\\div 2=${a}$이다.`,
      `두 순서에서 각각 $z=v$와 $z=-v$를 살핀다. $${times(s, "u")}+${times(q, "z")}$에서는 $y$가, $${times(r, "u")}-${times(p, "z")}$에서는 $x$가 없어진다.`,
      `두 식에서 남는 계수는 $${p}\\times ${s}+${q}\\times ${r}=${m}$이다. 즉 $${m}x=${times(s, "u")}+${times(q, "z")}$, $${m}y=${times(r, "u")}-${times(p, "z")}$이다.`,
      ...trials.map((t) => t.show),
      checks.join(" "),
      `모두 원래 합 $${root(a)}+${root(b)}$이므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 식을 제곱하고 $${root(prod)}$${iGa(prod)} 무리수임을 이용해 $k=0$임을 보였다.`,
        partial: `$u+v+2\\sqrt{uv}=${sum}+2${root(prod)}$에서 출발했다.`,
        alternative: `$\\sqrt{uv}-${root(prod)}$${iGa(prod)} 유리수이고 $0$이 아니면 두 근호의 합도 유리수가 되는 모순을 보였다.`,
        error: `$u+v=${sum}$과 $uv=${prod}$를 아무 근거 없이 항별로 비교해 정했다.`,
      },
      {
        full: `합 $${sum}$과 곱 $${prod}$로 두 수를 복원하고 합만 같은 실제 반례를 제시했다.`,
        partial: `합은 같지만 곱이 $${prod}$와 다른 자연수 짝을 찾았다.`,
        alternative: `$${prod}$의 약수 쌍을 모두 쓰고 합이 $${sum}$인 쌍만 남겨 반례와 비교했다.`,
        error: `두 근호의 합을 바로 $${root(sum)}$${waGwa(sum)} 같다고 보았다.`,
      },
      {
        full: `$u=${a}$, $u=${b}$에서 두 부호를 각각 대입해 자연수인 짝 $${good.length}$개를 검산했다.`,
        partial: `$(u,z)=(${good[0].u},${good[0].z})$일 때 $(${good[0].x},${good[0].y})$${eulReul(good[0].y)} 구했다.`,
        alternative: `$u=${a}$ 또는 $u=${b}$를 만족하는 자연수 짝을 모두 조사해 $|z|$를 비교했다.`,
        error: `$(u,z)=(${rejected.u},${rejected.z})$도 된다고 보아 자연수가 아닌 값을 포함했다.`,
      },
    ],
  };
}

export const equalSums = radicals({
  id: "reasoning-m3-equal-sums",
  title: "두 근호의 합이 같을 때 근호 안의 두 수 복원하기",
  difficulty: "심화상",
  insight:
    "두 수의 합이 같은 반례를 걸러 내려면 두 번 제곱해 곱까지 정해짐을 증명하고, 두 순서와 절댓값 안의 두 부호를 함께 확인해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const values = read(
      content,
      figure,
      /^자연수 \$x,y\$에 대하여 \$\\sqrt\{([2-9]?)x\+([2-9]?)y\}\+\\sqrt\{\|([2-9]?)x-([2-9]?)y\|\}=\\sqrt\{([1-9]\d?)\}\+\\sqrt\{([1-9]\d?)\}\$이다\. 가능한 \$\(x,y\)\$를 모두 구하고 양쪽에서 근호 안의 두 수의 합만 비교해서는 안 되는 이유를 반례로 설명하시오\.$/,
    );
    const [p, q, r, s, a, b] = values.map((n) => Number(n || 1));
    // Enumerate x,y, since px+qy ≤ (√a+√b)² ≤ 2(a+b).
    // Compare √u−√a with √b−√v. Record the sign before each
    // squaring, so neither extraneous roots nor zero escape the test.
    const rows: number[][] = [];
    let falsePositive = false;
    for (let x = 1; p * x < 2 * (a + b); x++)
      for (let y = 1; p * x + q * y <= 2 * (a + b); y++) {
        const u = p * x + q * y,
          v = Math.abs(r * x - s * y);
        const first = a * u,
          second = b * v;
        const gap = u + a - b - v;
        const rest = 4 * (first + second) - gap * gap;
        const equal =
          Math.sign(u - a) === Math.sign(b - v) &&
          Math.sign(gap) === Math.sign(first - second) &&
          rest >= 0 &&
          rest * rest === 64 * first * second;
        if (equal) rows.push([x, y]);
        else if (u + v === a + b) falsePositive = true;
      }
    if (!rows.length || !falsePositive)
      throw Error("조건을 만족하는 짝과 반례가 모두 필요합니다.");
    return tuples(rows);
  },
});
