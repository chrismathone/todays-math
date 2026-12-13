import type { ReasoningCase } from "../types";
import { angle, deg, mark, point, questions, rangeFamily } from "./shared";

const direct = ["ADC", "BED", "CAE", "DBA"];
const opposite = ["ABC", "BCD", "CDE", "DEA"];
const ambiguous = {
  pq: [0, 1, 2, 3],
  pr: [0, 2, 1, 3],
  ps: [0, 3, 1, 2],
  qr: [1, 2, 0, 3],
};
const [bec, eca] = ["BEC", "ECA"].map(angle);
const points = [..."ABCDE"].map(point).join(", ");
const prompt = questions(
  ["pq", "pr", "ps", "qr"],
  ["plain", "single", "double"],
  ["both"],
  (pair, side) => {
    const [u, v, j, k] = ambiguous[pair];
    const unknown = side === "double" ? opposite : direct;
    const known = side === "single" ? opposite : direct;
    return `서로 다른 다섯 점 ${points}가 한 원 위에 시계 방향으로 이 순서로 놓여 있다. $${angle(known[j])}=${deg("#")}$이고 $${angle(direct[k])}=${deg("#")}$이다. 두 각 $${angle(unknown[u])}$, $${angle(unknown[v])}$의 크기는 순서를 따지지 않으면 $${deg("#")}$, $${deg("#")}$이다. 가능한 $(${bec},${eca})$를 모두 구하고 그 이유를 설명하시오.`;
  },
);

// Four observations of two successive gaps, in arc order before shuffling.
const readings = [
  [69, 34, 74, 87],
  [46, 96, 84, 78],
  [53, 73, 61, 94],
  [22, 67, 91, 99],
  [81, 67, 87, 56],
  [107, 86, 54, 40],
  [43, 69, 83, 85],
  [47, 61, 84, 97],
  [98, 57, 39, 69],
  [50, 93, 99, 81],
  [78, 31, 48, 94],
  [42, 83, 101, 87],
] as const;

function answerOf(rows: number[][]) {
  if (!rows.length) throw Error("구성 가능한 원이 없습니다.");
  return rows
    .sort(([b, e], [y, z]) => b - y || e - z)
    .map(([b, e]) => `$(${deg(b)},${deg(e)})$`)
    .join(", ");
}

function make(ns: (typeof readings)[number], i: number): ReasoningCase {
  const { a: pair, b: side, print } = prompt.at(i);
  const [u, v, j, k] = ambiguous[pair];
  const single = side === "single",
    double = side === "double";
  const known = single ? opposite : direct,
    unknown = double ? opposite : direct;
  const fixed = single ? 180 - ns[j] : ns[j];
  const mix = [ns[u], ns[v]]
    .map((x) => (double ? 180 - x : x))
    .sort((m, n) => m - n);
  const variables = ["p", "q", "r", "s"];
  const order = `(${variables[u]},${variables[v]})`;
  const options = mix.map((x) => (double ? 180 - x : x));
  const restoration = single
    ? `$${angle(known[j])}$는 꼭짓점이 반대쪽 호에 있으므로 $${variables[j]}=180-${fixed}=${ns[j]}$이다.`
    : double
      ? `순서가 섞인 두 각은 꼭짓점이 반대쪽 호에 있다. 각각 $180-${mix[0]}=${options[0]}$, $180-${mix[1]}=${options[1]}$로 바꾼다.`
      : `순서가 섞인 두 값은 $${variables[u]}$, $${variables[v]}$에 하나씩 배정한다.`;
  const valid: number[][] = [];
  const excluded: number[] = [];
  const attempts = options.flatMap((x, h) => {
    const y = options[1 - h],
      row: number[] = [...ns];
    row[u] = x;
    row[v] = y;
    const [p, q, r, s] = row;
    const a = 180 - q - s,
      e = 180 - p - r,
      b = p - a,
      c = q - b,
      d = s - e;
    const steps = [
      `$${order}=(${x},${y})$이면 $a=180-(${q}+${s})=180-${q + s}=${a}$, $e=180-(${p}+${r})=180-${p + r}=${e}$이다.`,
    ];
    if (a > 0 && e > 0) {
      steps.push(
        `$b=${p}-${a}=${b}$, $c=${q}-${b}=${c}$, $d=${s}-${e}=${d}$이다.`,
      );
    }
    const gaps = [a, b, c, d, e],
      bad = gaps.findIndex((z) => z <= 0);
    if (bad !== -1) {
      excluded.push(gaps[bad]);
      steps.push(
        `$${"abcde"[bad]}=${gaps[bad]}$이면 ${gaps[bad] === 0 ? "이웃한 두 점이 겹치므로" : "호의 길이가 음수여야 하므로"} 불가능하다.`,
      );
    } else {
      valid.push([b, e]);
      steps.push(
        `다섯 값이 양수이고 $${a}+${b}+${c}+${d}+${e}=180$이다. 이웃한 두 값의 합도 $${a}+${b}=${p}$, $${b}+${c}=${q}$, $${c}+${d}=${r}$, $${d}+${e}=${s}$로 모두 맞는다.`,
      );
    }
    return steps;
  });
  const answer = answerOf(valid);
  return {
    parameters: {
      [known[j]]: fixed,
      [direct[k]]: ns[k],
      [unknown[u] + "_" + unknown[v]]: mix,
    },
    branch: !excluded.length
      ? "두 배치 성립"
      : excluded[0] === 0
        ? "이웃한 두 점의 일치"
        : "음수가 되는 호",
    content: print(fixed, ns[k], ...mix),
    answer,
    steps: [
      `원주각은 그 꼭짓점을 포함하지 않는 호를 본다. ${point("A")}부터 시계 방향으로 이웃한 다섯 호의 중심각을 각각 $${deg("2a")}$, $${deg("2b")}$, $${deg("2c")}$, $${deg("2d")}$, $${deg("2e")}$라 한다. 점이 서로 다르므로 $a,b,c,d,e$는 양수이고 $a+b+c+d+e=360\\div 2=180$이다.`,
      `각의 크기를 $${deg(1)}$ 단위로 나타낸다. $${direct.map((n) => angle(n)).join(",")}$는 차례로 두 호씩을 보므로 중심각의 절반은 $p=a+b$, $q=b+c$, $r=c+d$, $s=d+e$이다.`,
      `${side === "plain" ? "" : "두 호가 합쳐 한 바퀴가 되면 그 원주각의 합은 $360\\div 2=180$이다. "}${restoration} 따라서 $${variables[j]}=${ns[j]}$, $${variables[k]}=${ns[k]}$이고 $${order}$에 두 순서를 대입해야 한다.`,
      `겹치지 않는 두 묶음을 전체에서 빼면 $a=180-(q+s)$, $e=180-(p+r)$이다. 나머지도 $b=p-a$, $c=q-b$, $d=s-e$로 하나씩 정해진다.`,
      ...attempts,
      ...(side === "plain"
        ? []
        : [
            single
              ? `반대쪽 호를 보는 각의 크기도 $180-${ns[j]}=${fixed}$로 주어진 값과 같다.`
              : `반대쪽 호를 보는 두 각의 크기도 $180-${options[0]}=${mix[0]}$, $180-${options[1]}=${mix[1]}$로 맞는다.`,
          ]),
      `양수인 다섯 값의 두 배를 차례로 중심각으로 잡으면 합이 $2\\times ${deg(180)}=${deg(360)}$이므로 실제로 한 원에 그 순서로 서로 다른 다섯 점을 놓을 수 있다.`,
      `$${bec}$는 두 번째 호를, $${eca}$는 마지막 호를 보므로 각각 $${deg("b")}$, $${deg("e")}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `원주를 다섯 호로 나누어 $${order}$에 ${options.map((n) => `$${n}$`).join(", ")}을 배정하는 두 경우를 모두 세웠다.`,
        `순서가 확실한 $${variables[k]}=${ns[k]}$을 얻었다.`,
        `다섯 호의 길이를 원주의 몇 분의 몇인지로 나타내어 원주각의 비로 바꾸었다.`,
        side === "plain"
          ? "두 각의 순서를 주어진 순서로 단정했다."
          : "꼭짓점이 들어 있는 쪽의 호로 원주각을 계산했다.",
      ),
      mark(
        `$a=180-q-s$와 $e=180-p-r$로 각 배치에서 가능한 값을 하나씩으로 좁혔다.`,
        `두 묶음의 합인 $p+r$에 마지막 호만 빠짐을 보였다.`,
        `$a$를 남겨 두고 차례로 $b,c,d,e$를 표시해 합이 $180$인 식을 풀었다.`,
        `겹치는 두 묶음 $p,q$를 빼서 한 호를 구했다.`,
      ),
      mark(
        `${excluded.length ? `$${excluded[0]}$인 값을 배제하고 남은 배치의` : `두 배치 모두에서`} 양수 조건과 합을 확인하고 두 각을 구했다.`,
        `한 배치에서 $${bec}=${deg(valid[0][0])}$를 얻었다.`,
        `중심에서 다섯 반지름을 순서대로 그어 주어진 네 각을 직접 확인했다.`,
        excluded.length
          ? "양수가 아닌 중심각을 허용했다."
          : "두 배치가 같은 답을 준다고 단정했다.",
      ),
    ],
  };
}
export const arcReadings = rangeFamily({
  id: "reasoning-m3-range-arc-readings",
  section: "원주각",
  geometryPoints: "ABCDE",
  difficulty: "심화상",
  title: "다섯 점에서 잰 각의 기록",
  insight:
    "원주각의 꼭짓점에 따라 어느 호를 읽는지가 바뀐다. 순서가 불분명한 기록마다 다섯 점이 실제로 그 순서로 놓이는지 확인해야 한다.",
  cases: readings.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      values: [fixed, other, x, y],
    } = prompt.read(content, figure);
    if (Math.max(fixed, other, x, y) >= 180) throw Error("원주각 범위 오류");
    const [u, v, j, k] = ambiguous[a];
    const valid: number[][] = [];
    // Start at an unknown first arc. Integer observations force an integer
    // initial value: the sum of the alternating recurrence has coefficient 1.
    for (const first of new Set([x, y])) {
      const readings: number[] = [];
      readings[j] = b === "single" ? 180 - fixed : fixed;
      readings[k] = other;
      readings[u] = b === "double" ? 180 - first : first;
      const second = x + y - first;
      readings[v] = b === "double" ? 180 - second : second;
      for (let start = 1; start < 180; start++) {
        const distances = [start];
        for (const n of readings)
          distances.push(n - distances[distances.length - 1]);
        if (
          distances.every((z) => z > 0) &&
          distances.reduce((n, z) => n + z, 0) === 180
        )
          valid.push([distances[1], distances[4]]);
      }
    }
    return answerOf(valid);
  },
});
