import { list, mark, read } from "../m1Medium/shared";
import { advanced } from "../m1Bridge/advanced";
import { range, requireList, tuple } from "../g5Depth/common";
import { total } from "../m1Depth/shared";
import type { ReasoningCase } from "../types";
import { chart, readChart } from "./charts";

type Shape = "same" | "ends" | "alternate" | "rise";
type Goal = "all" | "one" | number;
type Given = [Shape, number, Goal, number, number[]];
// Only the per-class observations before correction and the stated conditions.
// With a prescribed total the question concerns just the middle boundary.
const givens: readonly Given[] = [
  ["same", 0, "all", 5, [9, 6, 2, 7]],
  ["same", 0, "one", 8, [8, 2, 4, 10]],
  ["same", 0, 15, 6, [6, 5, 7, 2]],
  ["ends", 2, "all", 4, [9, 6, 2, 11]],
  ["ends", 2, "one", 5, [9, 7, 4, 4]],
  ["ends", 2, 18, 6, [7, 3, 7, 11]],
  ["alternate", 2, "all", 6, [8, 7, 5, 4]],
  ["alternate", 2, "one", 4, [7, 3, 6, 2]],
  ["alternate", 2, 15, 8, [7, 4, 10, 3]],
  ["rise", 1, "all", 8, [2, 11, 6, 7]],
  ["rise", 1, "one", 6, [4, 3, 9, 10]],
  ["rise", 1, 13, 5, [5, 2, 4, 11]],
];
const conclusion = (area: number, goal: Goal, counts: number[]) => {
  const what =
    goal === "all"
      ? "고친 학생"
      : goal === "one"
        ? "고치지 않은 학생"
        : "가운데 경계를 넘은 학생";
  return `가장 큰 넓이 $${area}$, ${what} ${counts.map((n) => `$${n}$명`).join(", ")}`;
};
function heights(shape: Shape, n: number, k: number) {
  switch (shape) {
    case "same": {
      const a = n / 4;
      return {
        condition: "네 직사각형의 넓이가 모두 같다.",
        target: [a, a, a, a],
        why: `가로의 길이가 같고 넓이도 같으므로 네 높이가 같다. 각 계급에 $${n}\\div4=${a}$명씩 남는다.`,
      };
    }
    case "ends": {
      const a = (n - 2 * k) / 4,
        b = a + k;
      return {
        condition: `양 끝의 높이는 같고 둘째는 첫째보다, 셋째는 넷째보다 각각 $${k}$만큼 크다.`,
        target: [a, b, b, a],
        why: `가운데 두 높이에서 각각 $${k}$를 빼면 모두 같아진다. $${k}\\times2=${2 * k}$를 뺀 합은 $${n}-${2 * k}=${n - 2 * k}$이다. 두 끝은 각각 $${n - 2 * k}\\div4=${a}$, 가운데는 각각 $${a}+${k}=${b}$이다.`,
      };
    }
    case "alternate": {
      const a = n / (2 + 2 * k),
        b = a * k;
      return {
        condition: `이웃한 두 직사각형의 넓이의 합은 일정하고 둘째 넓이는 첫째의 $${k}$배이다.`,
        target: [a, b, a, b],
        why: `첫째와 둘째의 넓이의 합에서 둘째 넓이를 빼면 첫째 넓이가 남는다. 둘째와 셋째의 합에서도 둘째를 빼면 셋째가 남으므로 첫째와 셋째의 넓이는 같다. 같은 방법으로 둘째와 넷째의 넓이도 같다. 가로가 같아 도수의 비도 같으므로 첫째의 도수를 한 몫으로 보면 전체는 $1+${k}+1+${k}=${2 + 2 * k}$몫이다. 한 몫은 $${n}\\div${2 + 2 * k}=${a}$명, 큰 쪽은 $${a}\\times${k}=${b}$명이다.`,
      };
    }
    case "rise": {
      const a = (n - 6 * k) / 4;
      return {
        condition: `왼쪽부터 높이가 매번 $${k}$씩 커진다.`,
        target: [a, a + k, a + 2 * k, a + 3 * k],
        why: `첫째보다 더 높은 부분은 둘째에서 $${k}$, 셋째에서 $${k}+${k}=${2 * k}$, 넷째에서 $${2 * k}+${k}=${3 * k}$이다. 합 $${k}+${2 * k}+${3 * k}=${6 * k}$를 빼면 $${n}-${6 * k}=${n - 6 * k}$이므로 첫째 높이는 $${n - 6 * k}\\div4=${a}$이다. 다음 높이는 차례로 $${a}+${k}=${a + k}$, $${a + k}+${k}=${a + 2 * k}$, $${a + 2 * k}+${k}=${a + 3 * k}$이다.`,
      };
    }
  }
}

function make([shape, k, goal, width, values]: Given): ReasoningCase {
  const n = total(values);
  const { condition, target, why } = heights(shape, n, k);
  const high = Math.max(...target);
  const net = [0, 1, 2].map(
    (i) => total(values.slice(0, i + 1)) - total(target.slice(0, i + 1)),
  );
  const mandatory = net.map(Math.abs),
    minimum = total(mandatory);
  const right = [...net.map((v) => Math.max(v, 0)), 0];
  const left = [0, ...net.map((v) => Math.max(-v, 0))];
  const stay = values.map((v, i) => v - left[i] - right[i]);
  const incoming = values.map(
    (_, i) => (right[i - 1] ?? 0) + (left[i + 1] ?? 0),
  );
  if (
    net.includes(0) ||
    stay.some((x, i) => x < 0 || x + incoming[i] !== target[i])
  )
    throw Error("계급별 이동 인원이 맞지 않습니다.");
  const balances = net.map((v, i) => {
    const part = values.slice(0, i + 1),
      to = target.slice(0, i + 1);
    const before = total(part),
      after = total(to);
    const detail =
      i === 0
        ? `첫 계급은 원래 $${before}$명이고 고친 뒤 $${after}$명이다.`
        : `앞의 $${i + 1}$개 계급은 원래 $${part.join("+")}=${before}$명이고 고친 뒤 $${to.join("+")}=${after}$명이다.`;
    return `${detail} 따라서 $${width * (i + 1)}$분을 경계로 ${v > 0 ? "오른쪽" : "왼쪽"}으로 간 학생이 반대로 간 학생보다 $${Math.max(before, after)}-${Math.min(before, after)}=${mandatory[i]}$명 더 많다.`;
  });
  const [a, b, c, d] = stay;
  const edge1 = goal === "one" ? 0 : Math.min(a, b),
    edge3 = Math.min(c, d);
  const center = Math.min(b - edge1, c - edge3);
  const maxPairs = edge1 + edge3 + center;
  const options: number[] = [],
    proof: string[] = [];
  let question: string,
    method: string,
    partial: string,
    other: string,
    error: string;
  if (typeof goal === "number") {
    const pairs = (goal - minimum) / 2;
    question = `기록을 고친 학생은 $${goal}$명이다. 둘째와 셋째 계급 사이를 어느 방향으로든 넘은 학생 수`;
    proof.push(
      `고친 학생 중 반드시 움직인 인원을 빼면 $${goal}-${minimum}=${goal - minimum}$명이다. 이들은 반대 방향으로 움직인 두 명씩 묶이므로 맞바꾼 쌍은 $${goal - minimum}\\div2=${pairs}$쌍이다.`,
      `가운데 경계에서 한 쌍을 만들 때마다 둘째와 셋째에 남은 학생이 한 명씩 줄어든다. 따라서 둘째의 $${b}$명과 셋째의 $${c}$명으로는 많아야 $${Math.min(b, c)}$쌍을 만들 수 있다. 전체가 $${pairs}$쌍이므로 가운데에서 만들 수 있는 쌍의 수는 $0$부터 $${Math.min(b, c, pairs)}$까지 조사하면 충분하다. 나머지는 양 끝에서 서로 겹치지 않게 만들어야 한다.`,
    );
    for (const m of range(0, Math.min(b, c, pairs))) {
      const L = Math.min(a, b - m),
        R = Math.min(c - m, d);
      const rest = pairs - m,
        hits = mandatory[1] + 2 * m;
      const explain = `가운데에서 $${m}$쌍을 만들면 둘째와 셋째에는 $${b}-${m}=${b - m}$명, $${c}-${m}=${c - m}$명이 남는다. 양 끝에서는 각각 최대 $${L}$쌍, $${R}$쌍이므로 합은 $${L}+${R}=${L + R}$쌍이다.`;
      if (rest > L + R) {
        proof.push(
          `${explain} 필요한 $${pairs}-${m}=${rest}$쌍보다 적어 불가능하다.`,
        );
      } else {
        const used = Math.min(rest, L);
        options.push(hits);
        proof.push(
          `${explain} 필요한 $${pairs}-${m}=${rest}$쌍 중 왼쪽에서 $${used}$쌍, 오른쪽에서 $${rest}-${used}=${rest - used}$쌍을 만들면 된다. 가운데를 넘은 학생은 $${mandatory[1]}+2\\times${m}=${mandatory[1]}+${2 * m}=${hits}$명이다.`,
        );
      }
    }
    method = `맞바꾼 $${pairs}$쌍을 세 경계로 나누되 양 끝에서 가능한 쌍의 한도를 따졌다.`;
    partial = `추가된 $${goal - minimum}$명은 서로 맞바꾼 $${pairs}$쌍임을 밝혔다.`;
    other = `양 끝에서 만들 쌍의 수를 먼저 정하고 $${pairs}$에서 그 합을 뺀 쌍을 가운데 배정했다.`;
    error = `양 끝에 필요한 학생 수를 확인하지 않고 가운데에서 $${Math.min(b, c)}$쌍을 모두 맞바꿀 수 있다고 보았다.`;
  } else {
    question =
      goal === "one"
        ? "첫째와 둘째 계급 사이에서는 한 방향으로만 이동했다. 기록을 고치지 않은 학생 수"
        : "기록을 고친 학생 수";
    if (goal === "one") {
      proof.push(
        `첫째와 둘째 사이에서는 한 방향으로만 움직였으므로 앞에서 센 $${mandatory[0]}$명 이외에 이 경계를 넘는 쌍은 없다. 따라서 추가하는 쌍마다 셋째에서 한 명, 둘째나 넷째에서 한 명씩 필요하다. 셋째에는 $${c}$명, 둘째와 넷째에는 $${b}+${d}=${b + d}$명이 남아 있으므로 많아야 $${maxPairs}$쌍이다.`,
      );
    } else if (b + c < Math.min(a + c, b + d)) {
      proof.push(
        `어느 경계에서 맞바꾸더라도 둘째나 셋째에 남은 학생을 적어도 한 명 써야 한다. 따라서 $${b}+${c}=${b + c}$쌍을 넘을 수 없다.`,
      );
    } else {
      proof.push(
        `이웃한 두 계급은 하나가 홀수 번째이고 하나가 짝수 번째이다. 첫째와 셋째에 $${a}+${c}=${a + c}$명, 둘째와 넷째에 $${b}+${d}=${b + d}$명이 남아 있으므로 양쪽에서 한 명씩 골라 많아야 $${maxPairs}$쌍이다.`,
      );
    }
    proof.push(
      `실제로 ${goal === "one" ? "첫째에서는 맞바꾸지 않고" : `첫째의 $${a}$명과 둘째의 $${b}$명 사이에서 $${edge1}$쌍을 만들고`} 셋째의 $${c}$명과 넷째의 $${d}$명 사이에서 $${edge3}$쌍을 만든다. 둘째와 셋째에는 $${b}-${edge1}=${b - edge1}$명과 $${c}-${edge3}=${c - edge3}$명이 남아 $${center}$쌍을 더 만들 수 있다.`,
      `이렇게 만든 $${edge1}+${edge3}+${center}=${maxPairs}$쌍은 학생이 겹치지 않는다. 이 중 몇 쌍만 골라도 각 계급의 도수는 그대로이다. 한 쌍마다 정확히 두 명이 더 움직이므로 중간에 빠지는 수는 불가능하다.`,
    );
    const optionsText = range(0, maxPairs).map((i) => {
      const moved = minimum + i * 2;
      options.push(goal === "one" ? n - moved : moved);
      return `$${minimum}+2\\times${i}=${minimum}+${2 * i}=${moved}$명`;
    });
    proof.push(`고친 학생은 차례로 ${optionsText.join(", ")}이다.`);
    if (goal === "one") {
      proof.push(
        `고치지 않은 학생은 차례로 ${options.map((v) => `$${n}-${n - v}=${v}$명`).join(", ")}이다.`,
      );
      options.reverse();
    }
    method = `남은 ${tuple(stay)}에서 ${goal === "one" ? "첫 경계를 빼고 " : ""}최대 $${maxPairs}$쌍이 가능함을 보이고 실제 학생을 짝지었다.`;
    partial = `셋째와 넷째에서 $${edge3}$쌍을 만들었다.`;
    other = `가운데에서 만들 쌍을 $0$부터 $${Math.min(b, c)}$까지 정하고 남은 양 끝에서 조건에 맞게 짝지었다.`;
    error =
      goal === "one"
        ? `첫 경계에서 $${mandatory[0]}$명에 한 쌍을 더해 양방향으로 이동시켰다.`
        : `남은 인원 ${tuple(stay)}에서 같은 학생을 두 쌍에 넣었다.`;
  }
  const answer = conclusion(width * high, goal, requireList(options));
  return {
    parameters: { width, values, shape, ...(k ? { k } : {}), goal },
    branch:
      typeof goal === "number"
        ? "정해진 수를 세 경계에 배분"
        : goal === "one"
          ? "한 방향의 경계를 제외하고 남은 인원 계산"
          : "서로 겹치지 않는 교환의 한도",
    figureSpec: chart("histogram", width, values),
    content: `학생들의 하루 운동 시간을 한 명당 한 번씩 기록한 히스토그램이다. 잘못된 기록을 고쳐 같은 네 계급으로 다시 그렸다. 고친 기록은 모두 바로 이웃한 계급으로 옮겨졌다. 새 그림에서 ${condition}\n\n고친 뒤 가장 큰 직사각형의 넓이를 구하시오. ${question}로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `계급의 크기는 $${width}-0=${width}$이고 원래 도수는 ${list(values)}이다. 전체는 $${values.join("+")}=${n}$명이다.`,
      `각 직사각형은 가로가 같으므로 넓이는 높이인 도수에 정비례한다. ${why} 따라서 왼쪽부터 도수는 ${tuple(target)}이고 가장 큰 넓이는 $${width}\\times${high}=${width * high}$이다.`,
      `고친 기록은 하나의 경계만 넘는다. 각 경계 왼쪽에 있는 인원이 얼마나 변했는지를 보면 반대 방향으로 움직인 두 인원수의 차를 알 수 있다.`,
      ...balances,
      `각 경계에서 더 많이 움직인 방향으로 방금 구한 차만큼은 반드시 이동한다. 한 학생이 두 경계를 넘을 수 없으므로 적어도 $${mandatory.join("+")}=${minimum}$명의 기록을 고쳐야 한다.`,
      `우선 이 인원만 옮긴다. 원래 도수에서 왼쪽과 오른쪽으로 나가는 인원을 빼면 각 계급에 그대로 있는 학생은 ${values.map((v, i) => `$${v}-${left[i]}-${right[i]}=${stay[i]}$명`).join(", ")}이다.`,
      `각 계급에 양쪽에서 오는 인원을 더하면 ${stay.map((v, i) => `$${v}+${right[i - 1] ?? 0}+${left[i + 1] ?? 0}=${target[i]}$명`).join(", ")}이므로 넓이 조건을 만족한다.`,
      `더 움직인 학생이 있다면 각 경계에서 같은 수가 두 방향으로 더 움직여야 앞에서 구한 차가 유지된다. 따라서 아직 움직이지 않은 학생 중 이웃한 두 계급에서 한 명씩 짝을 지어 맞바꾸는 경우가 전부이다.`,
      ...proof,
      `각 쌍은 서로 이웃한 두 계급에서 한 명씩 바꾸므로 각 계급의 도수는 여전히 ${tuple(target)}이다. 옮겨 갈 계급의 가운데 값으로 기록을 고치면 실제로 가능하다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `넓이와 높이의 관계로 새 도수 ${tuple(target)}와 가장 큰 넓이 $${width * high}$를 구했다.`,
        `원래 도수 ${tuple(values)}에서 전체 $${n}$명을 구했다.`,
        `넓이의 합 $${n * width}$를 먼저 구해 직사각형별로 나누고 $${width}$로 나누어 도수를 복원했다.`,
        `높이 $${high}$를 그대로 가장 큰 넓이라고 했다.`,
      ),
      mark(
        `세 경계에서 적어도 ${list(mandatory)}명이 각각 움직여야 하는 이유와 실제 이동 방향을 밝혔다.`,
        `첫 경계 양쪽으로 이동한 인원의 차가 $${mandatory[0]}$명임을 보였다.`,
        `오른쪽 끝의 $${values[3]}$명부터 거꾸로 누적하며 바뀐 인원을 비교했다.`,
        `$${width * 2}$분 경계에서 생긴 $${mandatory[1]}$명의 차를 따로 세지 않아 $${minimum - mandatory[1]}$명만 옮기면 된다고 보았다.`,
      ),
      mark(method, partial, other, error),
      mark(
        `가능한 인원 ${list(options)}명을 빠짐없이 구하고 실제 배정을 확인했다.`,
        `$${options[0]}$명이 가능한 예를 들었다.`,
        `처음 ${tuple(values)}에서 각 계급마다 이동할 인원을 하나씩 정하고 최종 도수 ${tuple(target)}와 다른 조건을 확인했다.`,
        `학생 한 명만 따로 더 움직일 수 있다고 보아 $${options[0] + 1}$명도 포함했다.`,
      ),
    ],
  };
}

export const neighbors = advanced({
  id: "reasoning-m1-statistics-neighbors",
  section: "히스토그램",
  title: "운동 시간 기록을 고친 학생 수",
  insight:
    "넓이 조건으로 각 계급의 도수를 복원하고 경계마다 양쪽으로 이동한 인원의 차를 구한다. 한 방향으로만 옮기거나 옮긴 총인원이 정해지면 남은 학생을 짝지을 수 있는 경계와 쌍의 수가 달라진다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [, ends, alternate, rise, what, prescribed] = read(
      content,
      undefined,
      /^학생들의 하루 운동 시간을 한 명당 한 번씩 기록한 히스토그램이다\. 잘못된 기록을 고쳐 같은 네 계급으로 다시 그렸다\. 고친 기록은 모두 바로 이웃한 계급으로 옮겨졌다\. 새 그림에서 (네 직사각형의 넓이가 모두 같다|양 끝의 높이는 같고 둘째는 첫째보다, 셋째는 넷째보다 각각 \$([1-9]\d?)\$만큼 크다|이웃한 두 직사각형의 넓이의 합은 일정하고 둘째 넓이는 첫째의 \$([2-9]|1[0-2])\$배이다|왼쪽부터 높이가 매번 \$([1-9]\d?)\$씩 커진다)\.\n\n고친 뒤 가장 큰 직사각형의 넓이를 구하시오\. (기록을 고친 학생 수|첫째와 둘째 계급 사이에서는 한 방향으로만 이동했다\. 기록을 고치지 않은 학생 수|기록을 고친 학생은 \$([1-9]\d?)\$명이다\. 둘째와 셋째 계급 사이를 어느 방향으로든 넘은 학생 수)로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const { width, values } = readChart(figure, "histogram", 4);
    const goal: Goal = prescribed
      ? Number(prescribed)
      : what.startsWith("첫째")
        ? "one"
        : "all";
    const n = total(values);
    // Solve the printed height relations by testing partitions of the class.
    // Do not use the author's target, cumulative differences or pair bound.
    let target: number[] = [];
    for (let a = 0; a <= n; a++)
      for (let b = 0; b <= n - a; b++)
        for (let c = 0; c <= n - a - b; c++) {
          const d = n - a - b - c;
          const fits = ends
            ? a === d && c === b && b - a === Number(ends)
            : alternate
              ? a + b === b + c &&
                b + c === c + d &&
                b === a * Number(alternate)
              : rise
                ? b - a === Number(rise) && c - b === b - a && d - c === b - a
                : a === b && b === c && c === d;
          if (fits) target = [a, b, c, d];
        }
    if (!target.length)
      throw Error("새 히스토그램의 도수가 정수가 되지 않습니다.");
    const filled = [0, 0, 0, 0],
      counts = new Set<number>();
    // At row i, the preceding destination has its last chance to be filled.
    function fill(i: number, moved: number, crossing: number) {
      if (i === 4) {
        if (!moved || filled.some((v, j) => v !== target[j])) return;
        if (typeof goal === "number") {
          if (moved === goal) counts.add(crossing);
        } else counts.add(goal === "one" ? n - moved : moved);
        return;
      }
      for (let l = 0; l <= (i ? values[i] : 0); l++) {
        if (i > 0 && filled[i - 1] + l !== target[i - 1]) continue;
        if (i === 1 && goal === "one" && filled[1] > 0 === l > 0) continue;
        for (let r = 0; r <= (i === 3 ? 0 : values[i] - l); r++) {
          const rest = values[i] - l - r;
          if (filled[i] + rest > target[i] || (i < 3 && r > target[i + 1]))
            continue;
          if (i > 0) filled[i - 1] += l;
          filled[i] += rest;
          if (i < 3) filled[i + 1] += r;
          fill(
            i + 1,
            moved + l + r,
            crossing + (i === 1 ? r : i === 2 ? l : 0),
          );
          if (i > 0) filled[i - 1] -= l;
          filled[i] -= rest;
          if (i < 3) filled[i + 1] -= r;
        }
      }
    }
    fill(0, 0, 0);
    return conclusion(
      width * Math.max(...target),
      goal,
      requireList([...counts]).sort((a, b) => a - b),
    );
  },
});
