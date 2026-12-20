import { fraction } from "../g5Bridge/common";
import { fifth, mark, read, tuple } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import { countPart, partPattern, proper, type Part } from "./common";

type ClassTrip = [students: number, first: Part, second: Part];
const trips: ClassTrip[] = [
  [20, [2, 5], [7, 20]],
  [24, [5, 8], [5, 24]],
  [30, [1, 3], [1, 5]],
  [28, [3, 14], [4, 7]],
  [36, [5, 12], [1, 4]],
  [36, [1, 9], [5, 18]],
  [40, [9, 20], [1, 4]],
  [30, [3, 5], [7, 30]],
  [42, [8, 21], [1, 3]],
  [32, [7, 32], [9, 16]],
  [48, [5, 16], [1, 2]],
  [40, [3, 20], [1, 4]],
];
const classes = ["가", "나", "다"];
const pairs = ["가 반과 나 반", "나 반과 다 반", "다 반과 가 반"];

function make([students, first, second]: ClassTrip): ReasoningCase {
  const a = (students / first[1]) * first[0],
    b = (students / second[1]) * second[0],
    c = students - a - b;
  const sizes = [a, b, c],
    largest = Math.max(...sizes),
    big = sizes.indexOf(largest);
  const half = students / 2,
    rest = students - largest,
    left = largest - rest;
  const excess = left > 0;
  const within = excess ? left / 2 : 0;
  const cross = sizes.map((_, i) => {
    const third = (i + 2) % 3;
    if (!excess) return half - sizes[third];
    return third === big ? 0 : sizes[i === big ? (i + 1) % 3 : i];
  });
  const account = sizes.map((n, i) => {
    const x = cross[i],
      y = cross[(i + 2) % 3];
    const add =
      excess && i === big ? `+2\\times${within}=${x + y}+${2 * within}` : "";
    return `${classes[i]} 반은 $${x}+${y}${add}=${n}$명`;
  });
  const crossProof = excess
    ? [
        `${classes[big]} 반이 $${largest}$명으로 가장 많다. 나머지 두 반을 모두 합쳐도 $${students}-${largest}=${rest}$명뿐이다. 한 명은 한 짝에만 들어가므로 ${classes[big]} 반 중 다른 반과 짝을 이룰 수 있는 학생은 많아야 $${rest}$명이다.`,
        `그래도 ${classes[big]} 반이 적어도 $${largest}-${rest}=${left}$명 남아 같은 반끼리 $${left}\\div2=${within}$쌍 이상 만들어야 한다. 이보다 적게 만들 수는 없다.`,
        `이만큼만 만들려면 나머지 두 반의 학생이 모두 ${classes[big]} 반과 짝을 이루어야 한다. 다른 두 반끼리 먼저 한 쌍이라도 만들면 ${classes[big]} 반이 두 명 더 남기 때문이다. ${pairs.map((s, i) => `${s} 사이의 짝은 $${cross[i]}$쌍`).join(", ")}이다.`,
      ]
    : [
        `학생 수가 가장 많은 반도 $${largest}$명으로 짝의 수 $${half}$쌍을 넘지 않는다. 같은 반끼리 만든 짝이 하나도 없다고 하면 어느 한 반의 학생들은 모두 서로 다른 짝에 한 명씩만 들어간다.`,
        `그러면 한 반의 학생이 들어간 짝을 모두 빼고 남는 짝은 반드시 나머지 두 반 사이의 짝이다. 예를 들어 다 반 학생이 없는 짝에는 가 반과 나 반이 한 명씩 있어야 한다.`,
        `따라서 ${pairs.map((s, i) => `${s} 사이의 짝은 $${half}-${sizes[(i + 2) % 3]}=${cross[i]}$쌍`).join(", ")}이어야 한다. 세 수 모두 실제로 만들 수 있는지 확인한다.`,
      ];
  const answer = `같은 반끼리 $${within}$쌍, 서로 다른 반끼리 차례로 ${tuple(cross)}`;
  return {
    parameters: { students, first, second },
    branch: excess ? "forced-classmates" : "all-different",
    content: `체험 학습에 가, 나, 다 세 반에서 학생 $${students}$명이 왔다. 가 반 학생 수는 전체의 $${fraction(...first)}$이고 나 반 학생 수는 전체의 $${fraction(...second)}$이다. 모두 두 명씩 짝을 짓는다.\n\n같은 반끼리 이루는 짝은 가장 적을 때 몇 쌍인지 구하시오. 이때 서로 다른 반끼리 이루는 짝의 수를 (가와 나, 나와 다, 다와 가) 순서로 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `한 반에서 다른 반과 짝지을 수 있는 학생 수는 다른 두 반의 인원에 따라 달라진다. 전체를 분모만큼 똑같은 크기의 모임으로 나누고 그중 분자만큼의 모임을 합해 각 반의 인원을 구한다.`,
      `가 반은 $${countPart(students, first)}$명이고 나 반은 $${countPart(students, second)}$명이다. 두 반을 합하면 $${a}+${b}=${a + b}$명이다.`,
      `나머지는 모두 다 반이므로 다 반은 $${students}-${a + b}=${c}$명이다. 짝은 모두 $${students}\\div2=${half}$쌍이다.`,
      ...crossProof,
      `실제로 각 반에서 정해진 수만큼 상대 반별로 학생을 나누어 한 명씩 짝지으면 된다. ${excess ? `남은 ${classes[big]} 반 $${left}$명은 두 명씩 짝짓는다. ` : ""}이렇게 짝을 지은 학생 수를 세면 ${account.join(", ")}으로 각 반의 인원과 꼭 맞는다.`,
      `짝의 수도 $${cross[0]}+${cross[1]}+${cross[2]}+${within}=${cross[0] + cross[1]}+${cross[2]}+${within}=${half - within}+${within}=${half}$쌍으로 모두 맞는다. ${excess ? "앞에서 구한 가장 적은 수만큼 실제로 만들었다." : "같은 반끼리 만든 짝이 없으므로 이보다 더 줄일 수 없다."}`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${students}$명 중 두 반의 인원을 곱셈으로 구하고 나머지 다 반 $${c}$명까지 밝힌다.`,
        `가 반 $${a}$명과 나 반 $${b}$명까지만 구한다.`,
        `$${students}$칸의 띠에 두 반의 몫을 각각 $${a}$칸과 $${b}$칸으로 표시한 뒤 나머지를 센다.`,
        `나 반을 구할 때 $${students}$명 전체에서 가 반 $${a}$명을 뺀 수에 $${fraction(...second)}$을 곱한다.`,
      ),
      mark(
        `같은 반끼리 $${within}$쌍보다 적을 수 없는 이유와 다른 반끼리 ${tuple(cross)}만큼 만들어 실제로 모두 짝지을 수 있음을 보인다.`,
        `가장 많은 반 $${largest}$명과 나머지 $${rest}$명을 비교해 같은 반끼리 $${within}$쌍이라는 것만 알아낸다.`,
        `반별로 한 줄로 세우고 앞 $${half}$명과 뒤 $${half}$명을 같은 순서끼리 짝짓는다. 같은 반이 되는 $${within}$쌍을 세고 어느 짝짓기에서도 더 적어질 수 없음을 보인다.`,
        excess
          ? `다른 두 반의 $${rest}$명을 여러 번 써서 ${classes[big]} 반 $${largest}$명을 모두 다른 반과 짝짓는다.`
          : `다 반 $${c}$명이 들어가는 짝을 빼지 않고 $${half}$쌍을 전부 가와 나 사이의 짝으로 센다.`,
      ),
    ],
  };
}

export const partners = fifth({
  id: "reasoning-g5-parts-partners",
  section: "2-2-2 (자연수)×(분수)의 계산",
  title: "체험 학습에 온 세 반",
  difficulty: "심화중",
  insight:
    "전체에 각 반이 차지하는 분수를 곱해 인원을 구한다. 한 반이 서로 다른 짝에 들어갈 수 있는 수를 따져 같은 반끼리 짝이 꼭 필요한지 판단하고 실제로 함께 짝지을 수 있는지 보인다.",
  cases: trips.map(make),
  solve(text, figure) {
    const [n, x, y, u, v] = read(
      text,
      new RegExp(
        String.raw`^체험 학습에 가, 나, 다 세 반에서 학생 \$([1-9]\d?)\$명이 왔다\. 가 반 학생 수는 전체의 ${partPattern}이고 나 반 학생 수는 전체의 ${partPattern}이다\. 모두 두 명씩 짝을 짓는다\.\n\n같은 반끼리 이루는 짝은 가장 적을 때 몇 쌍인지 구하시오\. 이때 서로 다른 반끼리 이루는 짝의 수를 \(가와 나, 나와 다, 다와 가\) 순서로 쓰고 그 이유를 설명하시오\.$`,
      ),
      figure,
    ).map(Number);
    proper(x, y);
    proper(u, v);
    const a = (n * x) / y,
      b = (n * u) / v,
      c = n - a - b;
    if (!Number.isInteger(a) || !Number.isInteger(b) || c < 1 || n % 2)
      throw Error("세 반의 인원과 짝을 확인하세요.");
    let best = n,
      chosen: number[] = [];
    for (let ab = 0; ab <= Math.min(a, b); ab++)
      for (let bc = 0; bc <= Math.min(b - ab, c); bc++)
        for (let ca = 0; ca <= Math.min(c - bc, a - ab); ca++) {
          const left = [a - ab - ca, b - ab - bc, c - bc - ca];
          if (left.some((t) => t % 2)) continue;
          const count = left.reduce((s, t) => s + t / 2, 0);
          if (count < best) {
            best = count;
            chosen = [ab, bc, ca];
          }
        }
    if (!chosen.length) throw Error("짝을 만들 수 없습니다.");
    return `같은 반끼리 $${best}$쌍, 서로 다른 반끼리 차례로 ${tuple(chosen)}`;
  },
});
