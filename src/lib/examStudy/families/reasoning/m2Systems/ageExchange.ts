import type { ReasoningCase } from "../types";
import {
  advanced,
  factor,
  mark,
  numbers,
  ratio,
  read,
  requireData,
  signed,
  tuples,
} from "./common";

const records = [
  [3, 34, 6, 25, 15, 54, 0, 1, -6, 2, 1],
  [4, 24, 6, 22, 15, 45, 0, 7, -3, 3, 2],
  [3, 21, 9, 19, 9, 60, 0, 6, 7, 2, 1],
  [3, 47, 6, 46, 15, 54, 0, 9, 6, 3, 2],
  [3, 25, 6, 22, 9, 54, 1, 4, -3, 2, 1],
  [6, 36, 3, 31, 9, 60, 1, 1, -2, 3, 2],
  [6, 29, 10, 25, 12, 60, 1, 5, 2, 2, 1],
  [3, 59, 6, 52, 12, 60, 1, 2, 2, 3, 2],
  [3, 36, 9, 28, 12, 60, 2, 1, -6, 2, 1],
  [6, 26, 3, 25, 12, 60, 2, 4, -4, 3, 2],
  [6, 45, 10, 37, 18, 60, 2, 6, 7, 2, 1],
  [6, 23, 3, 16, 9, 60, 2, 2, 5, 3, 2],
] as const;
const compared = [
  "두 모임의 평균 나이",
  "가 모임의 평균 나이와 전체 평균 나이",
  "나 모임의 평균 나이와 전체 평균 나이",
] as const;
const exchange = "가 모임의 민서와 나 모임의 준호만 서로 모임을 바꿨다";
const ask =
  "가능한 현재 나이를 (민서, 준호)의 순서쌍으로 모두 구하고 나머지 회원들의 나이도 조건에 맞게 정할 수 있는지 설명하시오";
function make([
  m,
  a,
  n,
  b,
  lo,
  hi,
  mode,
  r,
  h,
  p,
  q,
]: (typeof records)[number]): ReasoningCase {
  const M = m * a,
    N = n * b,
    total = m + n;
  const part = mode === 1 ? n : m;
  const gap = mode === 0 ? r : (r * total) / part;
  const values: number[][] = [];
  const reasons: string[] = [];
  const cases = [gap, -gap].flatMap((delta) => {
    const top = (a - b - delta) * m * n;
    const diff = top / total;
    const lines = [
      `$D=${delta}$이면 $x-y=(${a - b}-${factor(delta)})\\times ${m * n}\\div ${total}=${ratio(top, total)}$이다.`,
    ];
    if (!Number.isInteger(diff)) {
      reasons.push("나이 차가 정수가 아님");
      return [
        ...lines,
        "두 정수 나이의 차가 정수가 아니므로 이 경우는 불가능하다.",
      ];
    }
    const young = Math.abs(diff) * q - h,
      old = young + Math.abs(diff);
    const [x, y] = diff > 0 ? [old, young] : [young, old];
    lines.push(
      `${diff > 0 ? "민서" : "준호"}가 $${Math.abs(diff)}$살 더 많다. 나이가 적은 사람의 현재 나이는 $${q}\\times ${Math.abs(diff)}-${factor(h)}=${young}$이므로 $(x,y)=(${x},${y})$이다.`,
    );
    if (young < lo || old > hi) {
      reasons.push("본인 나이 범위");
      return [
        ...lines,
        `$${young < lo ? `${young}<${lo}` : `${old}>${hi}`}$이므로 회원 나이 조건에 맞지 않는다.`,
      ];
    }
    const u = M - x,
      v = N - y;
    const ok =
      u >= (m - 1) * lo &&
      u <= (m - 1) * hi &&
      v >= (n - 1) * lo &&
      v <= (n - 1) * hi;
    if (ok) values.push([x, y]);
    else reasons.push("남은 회원의 합");
    return [
      ...lines,
      `두 사람의 나이는 범위 안에 있다. 가와 나의 나머지 회원 나이의 합은 각각 $${M}-${x}=${u}$, $${N}-${y}=${v}$이다. ${ok ? "두 합 모두 가능한 범위 안에 있으므로 이 쌍은 가능하다." : `${u < (m - 1) * lo || u > (m - 1) * hi ? "가" : "나"} 모임의 나머지 합이 범위를 벗어나므로 이 쌍은 불가능하다.`}`,
    ];
  });
  const answer = tuples(values);
  const [x, y] = values[0];
  const conversion =
    mode === 0
      ? `평균의 차에서 어느 쪽이 큰지는 알 수 없으므로 $D=${r}$ 또는 $D=-${r}$이다.`
      : `교환 뒤 두 평균을 $P$, $Q$라 하면 전체 평균은 $(${m}P+${n}Q)\\div ${total}$이다. ${mode === 1 ? "가" : "나"} 모임의 평균에서 전체 평균을 빼면 $${mode === 1 ? "" : "-"}${ratio(part, total)}D$이다. 따라서 $D$의 절댓값은 $${r}\\times ${total}\\div ${part}=${gap}$이다.`;
  return {
    parameters: { m, a, n, b, lo, hi, mode, r, h, p, q },
    branch: reasons[0] ?? "두 방향 모두 가능",
    content: `가 모임은 $${m}$명으로 평균 나이가 $${a}$살이고 나 모임은 $${n}$명으로 평균 나이가 $${b}$살이다. 모든 회원의 현재 나이는 $${lo}$살 이상 $${hi}$살 이하의 정수이다. ${exchange}. 교환 직후 ${compared[mode]}의 차는 큰 쪽에서 작은 쪽을 빼서 $${r}$살이다. 지금으로부터 $${Math.abs(h)}$년 ${h < 0 ? "전" : "후"}의 나이를 비교하면 두 사람 중 나이가 많은 사람의 나이는 적은 사람의 $${ratio(p, q)}$배이다. ${ask}.`,
    answer,
    steps: [
      `민서와 준호의 현재 나이를 각각 $x$, $y$라 한다. 교환 전 나이의 합은 가에서 $${m}\\times ${a}=${M}$, 나에서 $${n}\\times ${b}=${N}$이다.`,
      `교환 뒤 가의 평균은 $${a}-(x-y)\\div ${m}$, 나의 평균은 $${b}+(x-y)\\div ${n}$이다. 가에서 나를 뺀 평균의 차를 부호까지 살려 $D$라 한다.`,
      `따라서 $D=${a - b}-${ratio(total, m * n)}(x-y)$이다. ${conversion}`,
      `두 사람의 나이 차는 해가 지나도 같다. 현재 더 어린 사람의 나이를 $z$라 하면 주어진 시점의 두 나이는 $z${signed(h)}$와 $${ratio(p, q)}(z${signed(h)})$이다.`,
      `그 시점의 나이 비가 $${p}:${q}$이고 $${p}-${q}=1$이므로 어린 사람의 그때 나이는 나이 차의 $${q}$배이다. 이 값에서 $${h}$을 빼면 현재 나이이다.`,
      `남은 회원 나이의 합은 가에서 $${(m - 1) * lo}$ 이상 $${(m - 1) * hi}$ 이하, 나에서 $${(n - 1) * lo}$ 이상 $${(n - 1) * hi}$ 이하이다. 각각 남은 인원 $${m - 1}$명, $${n - 1}$명에 나이의 양 끝값을 곱한 범위이다.`,
      `이 범위의 정수는 모두 가능하다. 처음에 남은 사람을 모두 $${lo}$살로 놓고 필요한 합이 될 때까지 한 사람씩 $${hi}$살을 넘지 않게 $1$살씩 더하면 된다.`,
      ...cases,
      `평균의 차가 나오는 두 방향을 모두 살폈으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `교환으로 변한 두 합을 인원수로 나누고 부호 있는 평균 차 $D=${a - b}-${ratio(total, m * n)}(x-y)$를 구했다.`,
        `교환 뒤 가 모임 나이의 합을 $${M}-x+y$로 나타냈다.`,
        `교환으로 가의 평균이 $(y-x)\\div ${m}$, 나의 평균이 $(x-y)\\div ${n}$만큼 변한다고 보았다.`,
        `가에서 빠진 나이 $x$와 새로 들어온 나이 $y$의 차를 $${m}$으로 나누지 않고 평균에 더했다.`,
      ),
      mark(
        `${compared[mode]}의 차 $${r}$에서 $D=${gap}$과 $D=-${gap}$을 모두 구하여 나이 차를 각각 계산했다.`,
        `$D=${gap}$인 경우 $x-y=${ratio((a - b - gap) * m * n, total)}$를 구했다.`,
        `두 모임의 나이 합 $${M + N}$이 유지됨을 이용해 교환 뒤 평균 두 개를 크기 순서에 따라 나누어 구했다.`,
        `교환 뒤에도 반드시 가의 평균이 높다며 $D=-${gap}$을 조사하지 않았다.`,
      ),
      mark(
        `두 나이의 차와 $${p}:${q}$의 비를 연립하고 $${Math.abs(h)}$년을 되돌려 정수와 범위 조건을 확인했다.`,
        `나이 차가 $${Math.abs(x - y)}$살일 때 비가 성립하는 시점의 어린 쪽 나이 $${Math.min(x, y) + h}$살을 구했다.`,
        `나이 차의 부호로 연장자를 정한 뒤 두 현재 나이에 각각 $${h}$을 더한 값으로 비례식을 세웠다.`,
        `주어진 비 $${p}:${q}$를 현재 나이에 그대로 적용했다.`,
      ),
      mark(
        `가의 남은 $${m - 1}$명과 나의 남은 $${n - 1}$명이 만들 수 있는 합의 범위와 그 안의 모든 정수가 실현됨을 보였다.`,
        `$(${x},${y})$에서 나머지 회원의 두 합 $${M - x}$, $${N - y}$를 구했다.`,
        `각 후보의 남은 합을 나눗셈의 몫과 나머지로 분배해 $${lo}$살부터 $${hi}$살 사이로 채울 수 있는지 보였다.`,
        `남은 회원의 합을 구하면서 가에서는 원래 회원 $${x}$살 대신 교환해 들어온 $${y}$살을 뺐다.`,
      ),
    ],
  };
}

export const ageExchange = advanced({
  id: "reasoning-m2-systems-age-exchange",
  section: numbers,
  title: "두 모임의 평균 차와 서로 자리를 바꾼 두 사람",
  insight:
    "평균 차의 두 방향에서 나이 차를 복원하고 다른 시점의 비를 적용한다. 두 사람의 나이만으로는 충분하지 않아 나머지 회원들의 나이 합도 실제로 만들 수 있어야 한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [[M, A, N, B], [L, H], , [part, R], [T, when, scale]] = read(
      content,
      figure,
      /가 모임은 \$([1-9]\d?)\$명으로 평균 나이가 \$([1-9]\d?)\$살이고 나 모임은 \$([1-9]\d?)\$명으로 평균 나이가 \$([1-9]\d?)\$살이다/,
      /모든 회원의 현재 나이는 \$([1-9]\d?)\$살 이상 \$([1-9]\d?)\$살 이하의 정수이다/,
      exchange,
      /교환 직후 (두 모임의 평균 나이|[가나] 모임의 평균 나이와 전체 평균 나이)의 차는 큰 쪽에서 작은 쪽을 빼서 \$([1-9]\d?)\$살이다/,
      /지금으로부터 \$([1-9])\$년 (전|후)의 나이를 비교하면 두 사람 중 나이가 많은 사람의 나이는 적은 사람의 \$(2|\\frac\{3\}\{2\})\$배이다/,
      ask,
    );
    const [m, a, n, b, lo, hi, r] = [M, A, N, B, L, H, R].map(Number);
    const t = Number(T) * (when === "전" ? -1 : 1);
    requireData(m > 1 && n > 1 && lo < hi && lo + t > 0);
    const possible = (total: number, count: number) => {
      const base = Math.floor(total / count),
        rest = total - base * count;
      return base >= lo && base + Number(rest > 0) <= hi;
    };
    const out: number[][] = [];
    for (let x = lo; x <= hi; x++)
      for (let y = lo; y <= hi; y++) {
        if (
          Math.max(x + t, y + t) !==
          (scale === "2" ? 2 : 1.5) * Math.min(x + t, y + t)
        )
          continue;
        const u = m * a - x,
          v = n * b - y;
        if (!possible(u, m - 1) || !possible(v, n - 1)) continue;
        const afterA = u + y,
          afterB = v + x,
          all = afterA + afterB;
        const matches = part.startsWith("두")
          ? Math.abs(afterA * n - afterB * m) === r * m * n
          : part.startsWith("가")
            ? Math.abs(afterA * (m + n) - all * m) === r * m * (m + n)
            : Math.abs(afterB * (m + n) - all * n) === r * n * (m + n);
        if (matches) out.push([x, y]);
      }
    requireData(out.length);
    return tuples(out);
  },
});
