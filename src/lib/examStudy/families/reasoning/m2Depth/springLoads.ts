import type { ReasoningCase, ReasoningFamily } from "../types";
import { coefficient, factor, ratio, readNumbers, signed } from "./shared";

// Loads on each spring and combined length at each observation, then the new load.
// In particular no length or extension of an individual spring is prescribed.
const measurements = [
  [2, 3, 61, 8, 5, 83, 9],
  [2, 8, 116, 5, 6, 106, 12],
  [8, 4, 90, 11, 3, 91, 10],
  [4, 9, 139, 10, 5, 137, 14],
  [1, 9, 103, 5, 7, 113, 13],
  [10, 9, 181, 12, 13, 223, 10],
  [3, 8, 101, 11, 4, 105, 14],
  [3, 1, 75, 5, 5, 113, 19],
  [7, 8, 106, 11, 2, 88, 16],
  [5, 4, 119, 8, 10, 185, 12],
  [1, 14, 120, 3, 8, 102, 9],
  [9, 6, 152, 15, 10, 220, 10],
  [1, 12, 107, 7, 3, 86, 11],
  [4, 5, 105, 5, 8, 133, 21],
  [9, 6, 121, 12, 4, 123, 13],
] as const;

function term(k: number, letter: string) {
  if (!k) return "";
  return `${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${letter}`;
}

function make([
  a,
  b,
  first,
  c,
  d,
  last,
  load,
]: (typeof measurements)[number]): ReasoningCase {
  const u = c - a,
    v = d - b,
    rise = last - first;
  const shift = load - (a + b),
    scale = ratio(shift, u + v);
  const x = a + (u * shift) / (u + v),
    y = load - x,
    sum = first + (rise * shift) / (u + v);
  // Two possible pairs of springs suffice for a counterexample at EVERY other split.
  // No integer assumption is used to obtain the candidate or to prove sufficiency.
  const examples = [];
  for (let p = 1; p < first / a && examples.length < 2; p++) {
    const q = (rise - u * p) / v;
    const s = first - a * p - b * q;
    if (!Number.isInteger(q) || q <= 0 || s <= 0) continue;
    const base = s + load * q,
      slope = p - q;
    const expression = `${base}${term(slope, "x")}`;
    examples.push({ p, q, s, base, slope, expression });
  }
  if (examples.length !== 2)
    throw new Error("다른 배분을 가려낼 두 쌍의 용수철이 필요합니다.");
  const [left, right] = examples;
  const diff = left.slope - right.slope;
  const gap = right.base - left.base;
  const answer = `(가)에 $${x}$개, (나)에 $${y}$개, 길이의 합은 $${sum}$ mm`;
  const equation = `${u === 1 ? "" : u}p${term(v, "q")}=${rise}`;
  return {
    parameters: { a, b, first, c, d, last, load },
    branch:
      shift / (u + v) < 0
        ? "before"
        : shift / (u + v) > 1
          ? "after"
          : "between",
    content: `같은 무게의 추를 걸면 용수철 (가)와 (나)는 각각 추 한 개마다 일정한 길이씩 늘어난다. (가)에 $${a}$개, (나)에 $${b}$개를 걸면 두 길이의 합은 $${first}$ mm이고, (가)에 $${c}$개, (나)에 $${d}$개를 걸면 $${last}$ mm이다. 추 $${load}$개를 두 용수철에 나누어 모두 걸 때, 이 기록만으로 길이의 합이 한 값으로 정해지는 배분을 모두 찾으시오. 그때의 길이의 합을 구하고 다른 배분에서는 정해지지 않는 이유도 설명하시오.`,
    answer,
    steps: [
      `추를 걸기 전의 두 길이는 더해서 한 번만 식에 넣으면 된다. 길이는 mm 단위로 나타낸다. 처음 길이의 합을 $s$, 추 한 개에 (가)와 (나)가 늘어나는 길이를 각각 $p$, $q$라 하면, (가)에 $i$개, (나)에 $j$개를 걸 때 길이의 합은 $s+ip+jq$이다.`,
      `두 기록에서 $s${term(a, "p")}${term(b, "q")}=${first}$, $s${term(c, "p")}${term(d, "q")}=${last}$이다. 뒤 식에서 앞 식을 빼면 각각 추의 개수가 $${c}-${a}=${u}$, $${d}-${b}=${v}$만큼 바뀌므로 $${equation}$이다. 우변은 $${last}-${first}=${rise}$에서 얻는다.`,
      `(가)와 (나)에서 추의 개수 변화를 모두 $t$배 하면 길이의 합의 변화도 $t$배가 된다. 두 기록에서 추의 총수는 $${a + b}$개에서 $${c + d}$개로 바뀐다. 따라서 $${a + b}${term(u + v, "t")}=${load}$가 되도록 $t=\\frac{${load}-${a + b}}{${c + d}-${a + b}}=${scale}$로 잡는다. ${shift / (u + v) < 0 ? `이 값이 음수이므로 첫 기록에서 두 변화를 반대 방향으로 적용한다.` : shift / (u + v) > 1 ? `이 값이 $1$보다 크므로 둘째 기록을 지나 같은 방식으로 더 바꾼다.` : `이 값이 $0$과 $1$ 사이이므로 두 기록 사이에서 배분을 찾는다.`}`,
      `이때 (가)에는 $${a}+${factor(u)}\\times(${scale})=${x}$개, (나)에는 $${b}+${factor(v)}\\times(${scale})=${y}$개를 건다. $${x}+${y}=${load}$이고, $p$, $q$가 기록에 맞으면 길이의 합은 $${first}+${factor(rise)}\\times(${scale})=${sum}$이다.`,
      `다른 배분을 가려내려면 같은 기록을 내는 서로 다른 두 쌍의 용수철을 만들면 된다. $${equation}$에서 $q=\\frac{${rise}${term(-u, "p")}}{${v}}$이고 첫 기록에서 $s=${first}${term(-a, "p")}${term(-b, "q")}$이다.`,
      ...examples.map(
        ({ p, q, s }) =>
          `$p=${p}$이면 $q=\\frac{${rise}-${u}\\times${p}}{${v}}=${q}$, $s=${first}-${a}\\times${p}-${b}\\times${q}=${s}$이다. 세 값이 모두 양수이고, 두 번째 기록도 $${s}+${c}\\times${p}+${d}\\times${q}=${last}$로 맞는다.`,
      ),
      `(가)에 $x$개, (나)에 $${load}-x$개를 걸면 두 예에서 길이의 합은 각각 $${left.s}+${coefficient(left.p)}x+${coefficient(left.q)}(${load}-x)=${left.expression}$, $${right.s}+${coefficient(right.p)}x+${coefficient(right.q)}(${load}-x)=${right.expression}$이다.`,
      `두 값이 같으려면 $(${left.slope}-${factor(right.slope)})x=${right.base}-${left.base}$, 즉 $${coefficient(diff)}x=${gap}$이므로 $x=${gap}\\div${factor(diff)}=${x}$이다. 이때 두 식에 대입하면 $${left.base}${signed(left.slope * x)}=${right.base}${signed(right.slope * x)}=${sum}$이고 그 밖의 배분에서는 두 예의 값이 서로 다르다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `처음 길이의 합을 없애 두 용수철의 변화량 사이에 $${equation}$이 성립함을 보였다.`,
        partial: `추 한 개에 늘어나는 길이를 용수철별로 정해 첫 기록 $s${term(a, "p")}${term(b, "q")}=${first}$을 식으로 나타냈다.`,
        alternative: `(가)에서 추의 개수가 $${u}$만큼, (나)에서 $${v}$만큼 바뀌는 것을 한 묶음으로 보고 그때 길이의 합의 변화가 $${rise}$ mm임을 구했다.`,
        error: `추의 무게가 같다는 이유로 두 용수철이 늘어나는 길이도 같다고 놓아 총수 $${load}$개만으로 합을 정했다.`,
      },
      {
        full: `두 기록 사이의 변화를 $${scale}$배 적용하여 배분 $(${x},${y})$에서 언제나 합이 $${sum}$ mm임을 보였다.`,
        partial: `추의 총수 차 $${u + v}$개와 목표까지의 차 $${shift}$개로 변화에 곱할 수를 구했다.`,
        alternative: `두 기록의 식을 각각 $1-(${scale})$배, $${scale}$배 하여 더하면 $s${term(x, "p")}${term(y, "q")}=${sum}$이 됨을 확인했다.`,
        error: `처음 길이까지 추의 개수에 비례한다고 보고 길이의 합을 $${first}\\times\\frac{${load}}{${a + b}}$로 정했다.`,
      },
      {
        full: `기록을 모두 만족하는 두 예의 식 $${left.expression}$, $${right.expression}$이 $x=${x}$에서만 같음을 보이거나 이에 맞먹는 근거를 제시했다.`,
        partial: `$(s,p,q)=(${left.s},${left.p},${left.q})$처럼 두 기록에 맞는 실제 예 하나를 구성했다.`,
        alternative: `$s$, $q$를 $p$의 식으로 바꿔 $s+xp+(${load}-x)q$에서 $p$의 계수가 사라지는 배분만 찾고, $p$가 서로 다른 두 값을 가질 수 있음을 보였다.`,
        error: `배분 $(${x},${y})$에서 값이 정해진다는 사실만으로 다른 배분은 모두 불가능하다고 결론지었다.`,
      },
    ],
  };
}

export const springLoads: ReasoningFamily = {
  id: "reasoning-m2-spring-loads",
  grade: "중2",
  section: "일차함수의 활용(온도, 길이)",
  title: "두 용수철의 길이 합을 확정할 수 있는 추의 배분",
  difficulty: "심화상",
  insight:
    "한 개에 늘어나는 길이가 각각 달라도 두 기록의 변화를 같은 배수로 적용한 배분에서는 합이 정해진다. 다른 모든 배분을 한꺼번에 배제하려면 두 기록에 맞는 서로 다른 예가 필요하다.",
  cases: measurements.map(make),
  solve(content, figure) {
    const [a, b, l, c, d, m, n] = readNumbers(
      content,
      figure,
      /^같은 무게의 추를 걸면 용수철 \(가\)와 \(나\)는 각각 추 한 개마다 일정한 길이씩 늘어난다\. \(가\)에 \$(\d+)\$개, \(나\)에 \$(\d+)\$개를 걸면 두 길이의 합은 \$(\d+)\$ mm이고, \(가\)에 \$(\d+)\$개, \(나\)에 \$(\d+)\$개를 걸면 \$(\d+)\$ mm이다\. 추 \$(\d+)\$개를 두 용수철에 나누어 모두 걸 때, 이 기록만으로 길이의 합이 한 값으로 정해지는 배분을 모두 찾으시오\. 그때의 길이의 합을 구하고 다른 배분에서는 정해지지 않는 이유도 설명하시오\.$/,
    );
    // With positive s,p,q the ratio m/l is a strictly positive weighted
    // average of 1,c/a,d/b. Conversely every interior value is realizable.
    const ratios = [l * a * b, l * c * b, l * d * a];
    if (m * a * b <= Math.min(...ratios) || m * a * b >= Math.max(...ratios))
      throw new Error("두 기록에 맞는 양의 길이가 없습니다.");
    // Eliminate s and then q (or p). A free extension varies on an open
    // interval. Its coefficient must vanish in the total at a fixed split.
    const answers: string[] = [];
    for (let x = 0; x <= n; x++) {
      const y = n - x;
      if ((x - a) * (d - b) !== (y - b) * (c - a)) continue;
      const delta = d !== b ? d - b : c - a;
      const offset = d !== b ? y - b : x - a;
      const length = ratio(l * delta + offset * (m - l), delta);
      answers.push(
        `(가)에 $${x}$개, (나)에 $${y}$개, 길이의 합은 $${length}$ mm`,
      );
    }
    if (!answers.length)
      throw new Error("기록만으로 합이 정해지는 배분이 없습니다.");
    return answers.join(", ");
  },
};
