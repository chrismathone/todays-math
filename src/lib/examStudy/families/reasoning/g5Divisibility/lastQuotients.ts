import {
  divisors,
  fifth,
  mark,
  list,
  read,
  requireList,
  tuple,
} from "../g5Depth/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

// [first two divisors written down, gap between final quotients, strict bound on original sum]
const records = [
  [2, 3, 6, "미만", 72],
  [3, 4, 8, "초과", 144],
  [2, 5, 10, "미만", 200],
  [2, 2, 12, "초과", 72],
  [3, 2, 14, "미만", 168],
  [4, 2, 15, "초과", 168],
  [2, 4, 16, "미만", 256],
  [2, 3, 18, "초과", 180],
  [2, 2, 20, "미만", 120],
  [2, 5, 21, "초과", 270],
  [2, 3, 24, "미만", 192],
  [3, 2, 28, "초과", 252],
] as const;
const text = (rows: readonly (readonly number[])[]) =>
  rows.map(([g, x, y]) => `$${g}$일 때 ${tuple([x, y])}`).join(", ");

function create([
  p,
  q,
  d,
  sign,
  bound,
]: (typeof records)[number]): ReasoningCase {
  const factor = p * q,
    ds = divisors(d);
  const rows = ds.map((s) => ({
    s,
    t: s + d,
    a: s * factor,
    b: (s + d) * factor,
  }));
  const keep = rows.filter((r) =>
    sign === "미만" ? r.a + r.b < bound : r.a + r.b > bound,
  );
  const eq = rows.find((r) => r.a + r.b === bound)!;
  const result = keep.map((r) => [r.a, r.a, r.b]);
  const answer = text(result),
    sample = keep[0];
  if (!eq || keep.length < 2 || keep.length === ds.length)
    throw Error("경계 확인");
  return {
    parameters: { p, q, d, sign, bound },
    branch: sign === "미만" ? "큰 몫 쪽부터 제외" : "작은 몫 쪽부터 제외",
    content: reasoningJosa(
      `서로 다른 두 자연수를 각각 $${p}$로 나누었더니 모두 나누어떨어졌다. 두 몫을 다시 각각 $${q}$로 나누어도 모두 나누어떨어졌다. 마지막에 남은 두 몫의 차는 $${d}$이고 큰 몫은 작은 몫의 배수이다. 처음 두 수의 합이 $${bound}$ ${sign}일 때, 처음 두 수의 최대공약수로 가능한 값을 모두 구하고 각각에 해당하는 처음 두 수도 밝히시오.`,
    ),
    answer,
    steps: [
      `큰 몫은 작은 몫을 여러 번 더한 수이다. 큰 몫에서 작은 몫을 한 번 빼도 작은 몫의 배수이므로 차인 $${d}$도 작은 몫의 배수이다. 따라서 작은 몫은 $${d}$의 약수이다.`,
      `$${d}$의 약수는 ${list(ds)}이다. 거꾸로 이 중 어느 수를 작은 몫으로 정해도 여기에 $${d}$를 더한 큰 몫은 작은 몫의 배수이다. 그러므로 이 목록에서 빠진 경우는 없다.`,
      `나눈 순서를 거슬러 올라가면 마지막 두 몫에 각각 $${q}$를 곱한 다음 $${p}$를 곱해야 한다. 결국 두 몫을 각각 $${q}\\times${p}=${factor}$배 하면 처음 두 수가 된다.`,
      ...rows.map(
        ({ s, t, a, b }) =>
          `작은 몫이 $${s}$이면 큰 몫은 $${s}+${d}=${t}$이다. 처음 두 수는 $${s}\\times${factor}=${a}$, $${t}\\times${factor}=${b}$이고 합은 $${a}+${b}=${a + b}$이다.`,
      ),
      `$${bound}$ ${sign}이므로 합이 정확히 $${bound}$인 ${tuple([eq.a, eq.b])}도 제외한다. 남는 두 수의 짝은 ${keep.map((r) => tuple([r.a, r.b])).join(", ")}이다.`,
      `마지막 두 몫에 같은 수를 곱해도 큰 수가 작은 수의 배수인 관계는 바뀌지 않는다. 실제로 ${keep.map((r) => `$${r.b}=${r.a}\\times${r.t / r.s}$`).join(", ")}이다. 작은 수가 두 수를 모두 나누고 작은 수보다 큰 공약수는 없으므로 작은 수 자체가 최대공약수이다.`,
      `따라서 최대공약수와 처음 두 수의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 몫의 차 $${d}$가 작은 몫의 배수임을 보이고 작은 몫으로 ${list(ds)}이 모두 가능함을 설명했다.`,
        `큰 몫을 작은 몫과 $${d}$의 합으로 나타냈다.`,
        `작은 몫을 $1$부터 $${d}$까지 놓고 각각 $${d}$를 더한 수가 원래 수의 배수인지 살펴도 된다. 작은 몫이 $${d}$를 넘을 수 없는 까닭도 밝혔다.`,
        `작은 몫을 $${d}$로만 정해 $${d}$의 다른 약수를 제외했다.`,
      ),
      mark(
        `각 몫을 $${factor}$배 하여 처음 두 수를 복원하고 합이 $${bound}$ ${sign}인 ${keep.length === 2 ? "두" : "모든"} 짝을 찾았다.`,
        `마지막 두 몫에 곱할 수 $${q}\\times${p}=${factor}$를 구했다.`,
        `마지막 두 몫의 합을 $${bound}\\div${factor}=${bound / factor}$와 먼저 비교해도 된다.`,
        `합이 $${bound}$인 ${tuple([eq.a, eq.b])}도 포함했다.`,
      ),
      mark(
        "처음 두 수의 배수 관계를 확인하고 각 짝에서 작은 수가 최대공약수라는 결론을 내렸다.",
        `${tuple([sample.a, sample.b])}에서 $${sample.a}$가 공약수라는 사실을 확인했다.`,
        `각 짝을 $${p}$와 $${q}$로 나눈 뒤 남은 두 몫의 최대공약수까지 앞의 두 공약수에 곱해도 된다.`,
        `남은 몫이 더 나누어지는지 살피지 않고 최대공약수를 항상 $${factor}$로 정했다.`,
      ),
    ],
  };
}

export const lastQuotients = fifth({
  id: "reasoning-g5-last-quotients",
  section: "1-2-4 최대공약수 구하는 방법",
  difficulty: "심화중",
  title: "두 번 나눈 뒤에 남은 기록",
  insight:
    "몫의 차에서 가능한 짝을 복원하고 원래 합의 조건을 적용한 다음, 나눗셈이 끝나지 않은 경우까지 최대공약수를 판정한다.",
  cases: records.map(create),
  solve(content, figure) {
    const [pText, qText, dText, bText, sign] = read(
      content,
      /^서로 다른 두 자연수를 각각 \$([2-9])\$(?:으)?로 나누었더니 모두 나누어떨어졌다\. 두 몫을 다시 각각 \$([2-9])\$(?:으)?로 나누어도 모두 나누어떨어졌다\. 마지막에 남은 두 몫의 차는 \$([1-9]\d?)\$이고 큰 몫은 작은 몫의 배수이다\. 처음 두 수의 합이 \$([1-9]\d{1,2})\$ (미만|초과)일 때, 처음 두 수의 최대공약수로 가능한 값을 모두 구하고 각각에 해당하는 처음 두 수도 밝히시오\.$/,
      figure,
    );
    const p = Number(pText),
      q = Number(qText),
      d = Number(dText),
      bound = Number(bText);
    // The larger final quotient is at least twice the smaller.
    const results: number[][] = [];
    for (let a = 1; a <= p * q * d; a++) {
      if (a % p || (a / p) % q) continue;
      const x = a / p / q,
        y = x + d;
      if (y % x) continue;
      const b = q * y * p;
      if (sign === "초과" ? a + b <= bound : a + b >= bound) continue;
      let i = b,
        j = a;
      while (j) [i, j] = [j, i % j];
      results.push([i, a, b]);
    }
    return text(requireList(results));
  },
});
