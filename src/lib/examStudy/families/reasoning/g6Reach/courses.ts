import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt, range, requireResults, tuples } from "../upper/shared";
import { printed } from "../g6Depth/print";

type Survey = [
  students: number,
  part: number,
  whole: number,
  partner: "다" | "라",
];
const surveys: Survey[] = [
  [32, 1, 16, "다"],
  [42, 1, 14, "다"],
  [52, 1, 13, "다"],
  [68, 2, 17, "다"],
  [70, 1, 10, "다"],
  [48, 1, 12, "다"],
  [42, 1, 14, "라"],
  [60, 1, 10, "라"],
  [96, 1, 8, "라"],
  [36, 1, 12, "라"],
  [54, 1, 9, "라"],
  [90, 2, 15, "라"],
];
const people = (values: number[]) => values.map((n) => `$${n}$명`).join(", ");

function ranking([students, p, q, partner]: Survey): ReasoningCase {
  const third = partner === "다";
  const e = (students * p) / q,
    total = students - e;
  const cTimes = third ? 2 : 1,
    dTimes = third ? 1 : 2;
  const loss = cTimes + 2 * dTimes;
  const lower = Math.ceil((total + loss) / 5);
  const minimum = (e + 2) * cTimes + (e + 1) * dTimes;
  const upper = Math.floor((total - minimum) / 2);
  const accepted: number[] = [];
  const rows: number[][] = [];
  const trials = range(lower, upper).map((b) => {
    const r = total - 2 * b;
    const start = `나 강좌가 $${b}$명이면 다와 라를 정해진 횟수만큼 센 수는 $${total}-${b}\\times2=${r}$이다.`;
    let c: number, d: number, why: string;
    if (third) {
      const remaining = r - e - 1,
        half = Math.floor(remaining / 2);
      c = Math.min(b - 1, half);
      d = r - 2 * c;
      why = `라가 적어도 $${e + 1}$명이므로 다를 두 번 센 수는 $${r}-${e + 1}=${remaining}$ 이하이다. $${remaining}=${half}\\times2${remaining % 2 ? "+1" : ""}$이므로 다는 많아야 $${half}$명이다. 또 나보다 적어야 하므로 $${b}-1=${b - 1}$명을 넘을 수 없다. 두 조건에 맞는 가장 큰 수 $${c}$명을 다에 놓으면 라는 $${r}-${c}\\times2=${d}$명이다.`;
    } else {
      const remaining = r - b + 1,
        half = Math.ceil(remaining / 2);
      d = Math.max(e + 1, half);
      c = r - 2 * d;
      why = `다 강좌가 많아야 $${b}-1=${b - 1}$명이므로 라를 두 번 센 수는 $${r}-${b - 1}=${remaining}$ 이상이다. $${half - 1}\\times2=${2 * (half - 1)}<${remaining}$이므로 라는 적어도 $${half}$명이어야 한다. 또 마보다도 많아야 하므로 $${e + 1}$명 이상이다. 두 조건에 맞는 가장 작은 수 $${d}$명을 라에 놓으면 다는 $${r}-${d}\\times2=${c}$명이다.`;
    }
    if (c <= d)
      return `${start} ${why} $${c}${c === d ? "=" : "<"}${d}$이므로 다가 라보다 많지 않다. ${third ? "다를 줄이면 라는 더 늘어나므로" : "라를 늘리면 다는 더 줄어드므로"} 이 인원은 불가능하다.`;
    const a = b + (third ? c : d);
    const row = [a, b, c, d, e];
    accepted.push(b);
    rows.push(row);
    return `${start} ${why} 가는 $${b}+${third ? c : d}=${a}$명이다. $${row.join(">")}$이고 $${row.join("+")}=${students}$이므로 실제로 가능하다.`;
  });
  const answer = people(accepted);
  const relation = third
    ? "나 두 번, 다 두 번, 라 한 번"
    : "나 두 번, 다 한 번, 라 두 번";
  return printed({
    parameters: { students, smallest: [p, q], partner },
    branch: third ? "셋째 조각이 두 번" : "넷째 조각이 두 번",
    content: `학생 $${students}$명이 방학 강좌 가, 나, 다, 라, 마 중 하나씩 골랐다. 결과를 원그래프로 나타내니 다섯 조각의 넓이가 모두 다르고 넓은 것부터 가, 나, 다, 라, 마 순이다. 마의 넓이는 원 전체의 $\\frac{${p}}{${q}}$이고 가의 넓이는 나와 ${partner}의 넓이를 합한 것과 같다.\n\n나 강좌를 고른 학생 수로 가능한 값을 모두 구하시오. 각 값이 가능한 예를 들고 다른 값이 나올 수 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `같은 원에서는 학생 한 명을 나타내는 넓이가 일정하다. 따라서 조각이 넓은 순서가 곧 학생 수가 많은 순서이고, 가의 학생 수는 나와 ${partner}의 학생 수의 합이다.`,
      `마는 $${students}\\times\\frac{${p}}{${q}}=${students}\\div${q}\\times${p}=${e}$명이다. 마를 뺀 $${students}-${e}=${total}$명을 셀 때 가 대신 나와 ${partner}를 넣으면 ${relation}을 센 것과 같다.`,
      `이렇게 센 다섯 수를 모두 나와 같은 수로 바꾸어 생각한다. 다는 나보다 적어도 한 명, 라는 나보다 적어도 두 명 적다. 따라서 $${cTimes}\\times1+${dTimes}\\times2=${loss}$명 이상 늘어난다. 나를 다섯 번 센 수는 $${total}+${loss}=${total + loss}$ 이상이어야 한다.`,
      `나 강좌가 $${lower - 1}$명이면 $${lower - 1}\\times5=${(lower - 1) * 5}<${total + loss}$이므로 모자란다. $${lower}\\times5=${lower * 5}$부터 이 조건에 맞으므로 나 강좌의 학생 수는 적어도 $${lower}$명이다.`,
      `반대로 마가 $${e}$명이므로 라는 적어도 $${e}+1=${e + 1}$명, 다는 적어도 $${e + 1}+1=${e + 2}$명이다. 다와 라를 정해진 횟수만큼 세면 적어도 $${e + 2}\\times${cTimes}+${e + 1}\\times${dTimes}=${minimum}$명이다. 나를 두 번 센 수는 $${total}-${minimum}=${total - minimum}$ 이하이다.`,
      `$${upper}\\times2=${2 * upper}$이고 $${upper + 1}\\times2=${2 * (upper + 1)}$부터는 한계를 넘는다. 따라서 나의 학생 수를 $${lower}$명부터 $${upper}$명까지 하나씩 확인하면 충분하다. 나를 두 번 센 만큼을 빼면 ${third ? "다를 두 번, 라를 한 번" : "다를 한 번, 라를 두 번"} 센 수가 남는다.`,
      ...trials,
      `가능한 예에서 가부터 마까지의 인원은 차례로 ${tuples(rows)}이다. 각 예에서 한 명당 같은 넓이로 원을 나누면 마의 몫은 $\\frac{${e}}{${students}}=\\frac{${p}}{${q}}$이고 가의 넓이는 나와 ${partner}의 넓이의 합이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `마가 $${e}$명임을 구하고 나머지 $${total}$명을 ${relation}으로 세는 까닭을 보인다.`,
        partial: `마가 $${students}$명의 $\\frac{${p}}{${q}}$이므로 $${e}$명임을 구한다.`,
        alternative: `원 전체를 $${students}$등분하여 넓이가 같은 작은 조각으로 만든 뒤 가를 나와 ${partner}의 두 묶음으로 표시한다.`,
        error: `가를 빼고 나, 다, 라만 한 번씩 더해 $${total}$명이라고 본다.`,
      },
      {
        full: `다섯 수를 모두 나로 바꿀 때의 차 $${loss}$명 이상과 다와 라가 차지하는 $${minimum}$명 이상을 써서 $${lower}$명부터 $${upper}$명까지로 좁힌다.`,
        partial: `마에서 거꾸로 세어 다와 라가 적어도 $${e + 2}$명, $${e + 1}$명임을 보인다.`,
        alternative: `나의 인원을 고정하고 다와 라를 나보다 한 명과 두 명 적게 두었을 때의 합과 마보다 두 명과 한 명 많게 두었을 때의 합을 비교한다.`,
        error: `다섯 조각의 넓이가 모두 다르다는 조건을 놓쳐 다와 라가 똑같이 $${e + 1}$명인 경우까지 넣는다.`,
      },
      {
        full: `남은 수에서 ${partner}를 두 번 세는 조건과 순서를 함께 따져 ${answer}만 가능함을 보인다.`,
        partial: `나 강좌가 $${accepted[0]}$명일 때 ${tuples([rows[0]])}의 인원을 찾는다.`,
        alternative: `나를 하나씩 정한 뒤 라의 학생 수를 $${e + 1}$명부터 늘리고 다의 학생 수가 나보다 적고 라보다 많은 자연수인지 살핀다.`,
        error: `나 강좌가 $${accepted[0]}$명인 예만 찾고 다른 인원은 살피지 않는다.`,
      },
      {
        full: `나의 인원별로 ${tuples(rows)}처럼 원을 나눌 수 있는 예를 들어 합, 순서와 넓이 관계를 검산한다.`,
        partial: `적어도 한 예에서 학생 수의 합이 $${students}$명임을 확인한다.`,
        alternative: `각 예에서 학생 수를 $${students}$로 나눈 분수로 원의 몫을 표시해 마의 비율과 나머지 네 조각의 관계를 확인한다.`,
        error: `총원만 $${students}$명으로 맞고 가 강좌의 인원이 나와 ${partner}의 합과 다른 예도 받아들인다.`,
      },
    ],
  });
}
export const courses: ReasoningFamily = {
  id: "reasoning-g6-reach-courses",
  grade: "초6",
  difficulty: "심화상",
  section: "1-5-3 원그래프",
  title: "방학 강좌의 원그래프",
  insight:
    "조각의 넓이 순서와 합을 실제 인원으로 바꾸고, 적어도 한 명씩 차이가 나는 조건으로 양쪽 한계를 찾은 뒤 그 안의 수가 실제로 가능한지 확인해야 한다.",
  cases: surveys.map(ranking),
  solve(content, figure) {
    const [all, p, q, partner] = readPrompt(
      content,
      /^학생 \$([1-9]\d?)\$명이 방학 강좌 가, 나, 다, 라, 마 중 하나씩 골랐다\. 결과를 원그래프로 나타내니 다섯 조각의 넓이가 모두 다르고 넓은 것부터 가, 나, 다, 라, 마 순이다\. 마의 넓이는 원 전체의 \$\\frac\{([1-9])\}\{([1-9]\d?)\}\$이고 가의 넓이는 나와 (다|라)의 넓이를 합한 것과 같다\.\n\n나 강좌를 고른 학생 수로 가능한 값을 모두 구하시오\. 각 값이 가능한 예를 들고 다른 값이 나올 수 없는 까닭을 설명하시오\.$/,
      figure,
    );
    const n = +all,
      e = (n * +p) / +q;
    if (!Number.isInteger(e)) throw Error("마의 학생 수가 자연수가 아닙니다.");
    // Rebuild each circle from its three smallest pieces and the residual
    // second piece. The answer only requests distinct numbers of students.
    const hits = new Set<number>();
    for (let d = e + 1; d < n; d++)
      for (let c = d + 1; c + d + e < n; c++) {
        for (let b = c + 1; b + c + d + e < n; b++) {
          const a = n - b - c - d - e;
          if (a > b && a === b + (partner === "다" ? c : d)) hits.add(b);
        }
      }
    return people(requireResults([...hits].sort((a, b) => a - b)));
  },
};
