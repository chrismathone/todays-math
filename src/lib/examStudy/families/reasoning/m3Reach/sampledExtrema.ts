import { lcm } from "@/lib/elementary/math";
import type { ReasoningCase } from "../types";
import {
  algebra,
  list,
  mark,
  operand,
  ratio,
  read,
  sequence,
  signed,
} from "./shared";

const givens = [
  [3, 4, 3, 11],
  [3, -64, -7, -103],
  [3, 16, 6, 22],
  [3, 64, -8, 24],
  [3, -16, 1, 9],
  [5, -4, 2, -22],
  [5, 16, 4, 52],
  [5, -4, 6, -2],
  [5, -16, -2, -18],
  [5, 4, -3, -7],
  [7, 4, -7, 41],
  [7, -64, 3, -573],
  [7, 4, 10, 34],
  [7, -16, 2, -46],
  [7, -4, -9, -17],
  [7, 16, -5, 11],
] as const;

function make([b, a, m, n]: (typeof givens)[number]): ReasoningCase {
  const kind = a > 0 ? "최솟값" : "최댓값";
  const diff = (m - n) / a,
    period = 2 * b;
  const odds = sequence(0, (b - 1) / 2).map((i) => 2 * i + 1);
  const cuts = [...odds, b / 2].sort((x, y) => x - y);
  // In each piece the two nearest inputs u,v are fixed. At endpoints
  // either neighbor gives the same squared distance. Exclude [0,1]
  // separately because there the two nearest inputs can coincide.
  const trials = cuts.slice(1).map((hi, i) => {
    const lo = cuts[i],
      mid = (lo + hi) / 2;
    const u = 2 * Math.round(mid / 2),
      v = b * Math.round(mid / b);
    const slope = 2 * (v - u),
      constant = u * u - v * v;
    const num = m - n - a * constant,
      den = a * slope,
      p = num / den;
    return {
      lo,
      hi,
      u,
      v,
      slope,
      constant,
      p,
      num,
      den,
      position: ratio(num, den),
    };
  });
  const hits = trials.filter(({ p, lo, hi }) => lo <= p && p <= hi);
  const points = hits
    .filter(({ p }, i) => !i || hits[i - 1].p !== p)
    .map((o) => {
      const offset = (x: number) => Math.abs(o.num - x * o.den);
      const e = ratio(offset(o.u), Math.abs(o.den)),
        j = ratio(offset(o.v), Math.abs(o.den));
      const first = (a * offset(o.u) ** 2) / o.den ** 2,
        second = (a * offset(o.v) ** 2) / o.den ** 2;
      return { ...o, e, j, first, second, q: m - first };
    });
  const unique = points
    .filter((o, i) => points.findIndex((t) => t.q === o.q) === i)
    .sort((x, y) => x.q - y.q)
    .map((o) => {
      const other = points.find((t) => t.q === o.q && t.p !== o.p);
      const next =
        other?.position ??
        (o.p === b ? String(b + period) : ratio(period * o.den - o.num, o.den));
      return { ...o, next };
    });
  const answer = unique
    .map(({ q, position, next }) => `$(${q},${position},${next})$`)
    .join(", ");
  const first = points[0];
  return {
    parameters: { a, b, m, n },
    branch:
      unique.length === 2
        ? "서로 다른 두 값"
        : points.length === 2
          ? "같은 값에서 두 위치가 모두 남음"
          : hits.length === 2
            ? "두 범위의 경계가 겹침"
            : "한 범위만 가능",
    content: `실수 $p,q$에 대하여 $y=${a}(x-p)^2+q$이다. $x$가 짝수일 때의 ${kind}은 $${m}$, $x$가 $${b}$의 정수배일 때의 ${kind}은 $${n}$이다. $x$가 실수 전체를 움직일 때 가능한 ${kind}을 모두 구하시오. 각 값에 대하여 조건을 만족하는 음이 아닌 $p$ 중 가장 작은 값과 그다음으로 작은 값을 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$${a}${a > 0 ? ">" : "<"}0$이므로 제곱이 가장 작을 때, 곧 $p$에 가장 가까울 때 ${kind}을 얻는다. 실수 전체에서는 $x=p$일 때의 $q$이다.`,
      `$x,p$의 부호를 함께 바꾸거나 두 수에 공배수 $${period}$을 함께 더하거나 빼도 제곱과 두 입력 범위는 그대로이다.`,
      `$p$의 절댓값에서 $${period}$씩 빼어 $0\\le p<${period}$로 줄인다. $p>${b}$이면 $${period}-p$로 바꿔 $0\\le p\\le ${b}$에서 먼저 찾는다.`,
      `가장 가까운 짝수 $u$와 $${b}$의 정수배 $v$는 이웃한 수의 중간에서 바뀐다. $u$는 ${list(odds)}에서, $v$는 $${b / 2}$에서 두 쪽이 똑같이 가깝다.`,
      `$${m}=${a}(p-u)^2+q$, $${n}=${a}(p-v)^2+q$이다. 두 식을 빼고 $${a}$로 나누면 $(${m}-${operand(n)})\\div ${operand(a)}=${diff}$이다. 따라서 $(p-u)^2-(p-v)^2=${diff}$이다. 왼쪽을 전개하면 $2(v-u)p+u^2-v^2$이다.`,
      `$0\\le p\\le 1$이면 $u=v=0$으로 놓을 수 있다. 왼쪽이 $0$이 되어 $${diff}$와 다르다.`,
      ...trials.map(({ lo, hi, u, v, slope, constant, p, position }) => {
        const verdict = p < lo ? `<${lo}` : p > hi ? `>${hi}` : "";
        return `$${lo}\\le p\\le ${hi}$에서 $(u,v)=(${u},${v})$이다. $${slope}p${signed(constant)}=${diff}$이므로 $p=${operand(diff - constant)}\\div ${operand(slope)}=${position}${verdict}$${verdict ? "이어서 제외한다" : "이어서 남긴다"}.`;
      }),
      ...(hits.length === points.length ? [] : [`겹친 경계값은 한 번만 센다.`]),
      ...points.map(
        ({ position, e, j, first, second, q }) =>
          `$p=${position}$에서 거리 $${e}$, $${j}$를 제곱해 $${a}$을 곱하면 $${first}$, $${second}$이다. $q=${m}-${operand(first)}=${q}$이고 $${first}${signed(q)}=${m}$, $${second}${signed(q)}=${n}$이다.`,
      ),
      unique.length < points.length
        ? `두 위치에서 모두 $q=${first.q}$이다. $${first.position}<${points[1].position}\\le ${b}$이고 나머지는 $${b}$보다 크므로 이 둘이 처음 두 값이다.`
        : first.p === b
          ? `$${period}-${b}=${b}$이므로 $${period}$ 미만에서는 $${b}$뿐이다. 이후에는 같은 값이 $${period}$마다 되풀이되므로 다음은 $${b}+${period}=${b + period}$이다.`
          : `각 $q$에서 $${b}$ 이하의 $p$는 하나이고, 대칭인 $${period}-p$만 $${b}$와 $${period}$ 사이에 온다. 다음 값은 ${unique.map((o) => `$${period}-${o.position}=${o.next}$`).join(", ")}이다.`,
      `따라서 ${kind}과 두 위치를 차례로 쓰면 ${answer}이다.`,
    ],
    methods: [
      mark(
        `실수 전체에서는 $q$가 ${kind}이고 두 제한에서는 $p$에 가장 가까운 수를 써야 함을 밝혔다.`,
        `$x=p$일 때의 함숫값이 $q$임을 구했다.`,
        `두 이웃한 입력의 함숫값을 빼서 가운데를 지나면 대소가 바뀜을 보였다.`,
        `$p$가 짝수나 $${b}$의 정수배여야 한다고 보았다.`,
      ),
      mark(
        `입력을 $${period}$만큼 옮기고 부호를 바꾸어 $0\\le p\\le ${b}$에서 모든 경우를 찾을 수 있음을 보였다.`,
        `$p$에 $${period}$을 더해도 가능함을 보였다.`,
        `$0\\le p<${period}$ 전체를 살펴 같은 $q$에 대응하는 $p$를 비교했다.`,
        `$p$에 $${b}$을 더하면 짝수와의 거리도 그대로라고 보았다.`,
      ),
      mark(
        `두 식의 차 $${diff}$와 가까운 입력이 바뀌는 경계로 모든 후보를 검사했다.`,
        `두 식을 빼서 $q$를 없앴다.`,
        `가까운 수의 가능한 쌍을 나열한 뒤 두 거리의 한계로 각 후보를 검사했다.`,
        `$p=${b / 2}$에서 여러 입력이 가능하다는 이유만으로 경계를 제외했다.`,
      ),
      mark(
        `두 ${kind}을 검산하고 각 $q$에서 음이 아닌 $p$를 작은 순서대로 두 개씩 찾았다.`,
        `$p=${first.position}$일 때 $q=${first.q}$를 구했다.`,
        `$0$ 이상 $${2 * period}$ 미만의 모든 후보를 구해 함숫값을 비교하고 순서를 정했다.`,
        unique.length < points.length
          ? `$q=${first.q}$에 대응하는 $${points[1].position}$을 빠뜨렸다.`
          : `조건을 만족하는 $p$가 $${first.position}$ 하나뿐이라고 보았다.`,
      ),
    ],
  };
}

export const sampledExtrema = algebra({
  id: "reasoning-m3-reach-sampled-extrema",
  section: "이차함수의 최댓값과 최솟값",
  title: "두 종류의 입력에서 얻은 함숫값",
  difficulty: "심화상",
  insight:
    "가장 가까운 두 입력이 함께 되풀이되는 간격과 대칭을 찾고, 각 경계에서의 후보를 두 함숫값으로 검산하여 같은 값의 위치끼리 비교해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [A, kind, M, B, kind2, N, kind3] = read(
      content,
      figure,
      /^실수 \$p,q\$에 대하여 \$y=(-?[1-9]\d?)\(x-p\)\^2\+q\$이다\. \$x\$가 짝수일 때의 (최솟값|최댓값)은 \$(-?[1-9]\d{0,2})\$, \$x\$가 \$([3579])\$의 정수배일 때의 (최솟값|최댓값)은 \$(-?[1-9]\d{0,2})\$이다\. \$x\$가 실수 전체를 움직일 때 가능한 (최솟값|최댓값)을 모두 구하시오\. 각 값에 대하여 조건을 만족하는 음이 아닌 \$p\$ 중 가장 작은 값과 그다음으로 작은 값을 구하고 그 이유를 설명하시오\.$/,
    );
    const a = Number(A),
      m = Number(M),
      n = Number(N),
      b = Number(B);
    if (
      m === n ||
      kind !== kind2 ||
      kind !== kind3 ||
      kind !== (a > 0 ? "최솟값" : "최댓값")
    )
      throw Error("두 입력 조건을 확인해야 합니다.");
    // Scan two full periods independently of the author's partition.
    // The two closest inputs differ by g, with 0 < g <= 1+b/2 (m != n).
    // Subtracting their observed values makes 2*a*g*p an integer.
    // Thus this finite grid contains every real solution, including ties.
    let common = 1;
    for (let g = 2; g <= 1 + b / 2; g++) common = lcm(common, g);
    const den = 2 * Math.abs(a) * common;
    const result = new Map<number, number[]>();
    for (let i = 0; i < 4 * b * den; i++) {
      const height = (step: number, y: number) => {
        const rem = i % (den * step);
        const distance = Math.min(rem, den * step - rem);
        return y * den * den - a * distance * distance;
      };
      const q = height(2, m);
      if (q !== height(b, n)) continue;
      const positions = result.get(q) ?? [];
      if (positions.length < 2) positions.push(i);
      result.set(q, positions);
    }
    if (!result.size) throw Error("두 값을 얻을 수 없습니다.");
    return [...result.entries()]
      .sort(([x], [y]) => x - y)
      .map(([q, positions]) => {
        if (positions.length !== 2) throw Error("두 위치를 확인해야 합니다.");
        return `$(${ratio(q, den * den)},${positions.map((i) => ratio(i, den)).join(",")})$`;
      })
      .join(", ");
  },
});
