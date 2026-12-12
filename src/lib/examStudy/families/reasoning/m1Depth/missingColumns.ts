import { eulReul, euroRo, iGa, waGwa } from "@/lib/middle/m2Josa";
import { fraction, tuples } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { proportionSection, read } from "./shared";

// The two visible ratios agree. Same-column erasure and repeated inputs
// would therefore both admit spurious completions. Integrality prunes at
// least one of the remaining four completions on every printed page.
const rows = [
  [3, 6, 2, 4],
  [6, 9, 12, 18],
  [12, 16, 9, 12],
  [8, 20, 4, 10],
  [3, 9, 2, 6],
  [45, 75, 15, 25],
  [4, 6, 16, 24],
  [7, 28, 4, 16],
  [20, 25, 40, 50],
  [25, 30, 30, 36],
  [14, 49, 4, 14],
  [20, 50, 12, 30],
  [9, 21, 21, 49],
  [56, 98, 28, 49],
  [36, 48, 9, 12],
  [5, 25, 3, 15],
] as const;

function make([a, b, c, d]: (typeof rows)[number]): ReasoningCase {
  const ratio = fraction(b, a),
    reciprocal = fraction(a, b);
  function scale(n: number, by: number) {
    return { value: fraction(n * n, by), whole: (n * n) % by === 0 };
  }
  const smallX = scale(a, b),
    largeX = scale(b, a);
  const smallY = scale(c, d),
    largeY = scale(d, c);
  // Once an intact column is chosen, the observed ratio forces both
  // missing entries. Keep the exact fractions for the rejected columns.
  function option(x: number, y: number, u: typeof smallX, v: typeof smallY) {
    return {
      x,
      y,
      missingX: u.value,
      missingY: v.value,
      possible: u.whole && v.whole,
    };
  }
  const direct = [option(a, d, smallX, largeY), option(b, c, largeX, smallY)];
  const inverse = [option(a, c, smallX, smallY), option(b, d, largeX, largeY)];
  function show(choices: typeof direct) {
    return choices
      .map(
        ({ x, y, missingX, missingY, possible }) =>
          `온전한 열이 $(${x},${y})$이면 지운 값은 $(${missingX},${missingY})$${possible ? "이다." : "인데 자연수가 아닌 값이 있어 제외한다."}`,
      )
      .join(" ");
  }
  const checks: string[] = [];
  function finish(options: typeof direct, reverse: boolean) {
    const accepted = options.filter((o) => o.possible);
    for (const { x, y, missingX, missingY } of accepted) {
      const otherX = x === a ? b : a,
        otherY = y === c ? d : c;
      const columns = `$(${x},${y}),(${otherX},${missingY}),(${missingX},${otherY})$`;
      const equality = reverse
        ? `$${x}\\times${y}=${otherX}\\times${missingY}=${missingX}\\times${otherY}=${x * y}$`
        : `$${y}\\div${x}=${missingY}\\div${otherX}=${otherY}\\div${missingX}=${fraction(y, x)}$`;
      checks.push(
        `세 열을 ${columns}${euroRo(otherY)} 복원하면 $x$의 값이 모두 다르고 ${equality}이므로 ${reverse ? "반비례" : "정비례"}한다.`,
      );
    }
    return (
      accepted
        .map(({ missingX, missingY }) => `$(${missingX},${missingY})$`)
        .join(", ") || "없음"
    );
  }
  const dAnswer = finish(direct, false),
    iAnswer = finish(inverse, true);
  const answer = `정비례 ${dAnswer}, 반비례 ${iAnswer}`;
  const trap = [...direct, ...inverse].find((o) => !o.possible)!;
  return {
    parameters: { a, b, c, d },
    branch: !direct.some((o) => o.possible)
      ? "only-inverse"
      : !inverse.some((o) => o.possible)
        ? "only-direct"
        : "both-relations",
    content: `서로 다른 세 자연수 $x$에 대응하는 $y$도 모두 자연수이고, $y$는 $x$에 정비례하거나 반비례한다. 세 열로 된 표에서 한 열의 $x$와 다른 열의 $y$를 지웠다. 남은 값을 원래 짝을 알 수 없게 줄별로 모으니 $x$는 $${a},${b}$이고 $y$는 $${c},${d}$이다. 지워진 두 값을 $(x,y)$ 순서로 짝지어 정비례와 반비례의 경우로 나누어 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `서로 다른 두 열에서 한 값씩 지웠으므로 두 값이 다 남은 열은 하나뿐이다. 이 열이 정해지면 남은 $x$와 남은 $y$는 서로 다른 열에 놓인다. 온전한 열의 후보는 ${tuples(
        [
          [a, c],
          [a, d],
          [b, c],
          [b, d],
        ],
      )}이다.`,
      `두 줄에서 큰 수를 작은 수로 나누면 $${b}\\div${a}=${ratio}$, $${d}\\div${c}=${ratio}$이므로 두 비가 같다. 정비례하면 $x$가 변한 배율만큼 $y$도 변하고, 반비례하면 한쪽이 $${ratio}$배가 될 때 다른 쪽은 $${reciprocal}$배가 된다.`,
      `정비례에서 $(${a},${c})$${iGa(c)} 온전하면 나머지 두 열은 모두 $(${b},${d})$${iGa(d)} 된다. $(${b},${d})$${iGa(d)} 온전해도 두 열이 모두 $(${a},${c})$${iGa(c)} 된다. 두 경우 모두 $x$가 겹친다.`,
      `반비례에서는 $(${a},${d})$${iGa(d)} 온전하면 나머지 두 열이 모두 $(${b},${c})$이고, $(${b},${c})$${iGa(c)} 온전하면 모두 $(${a},${d})$이다. 이 두 경우도 제외한다.`,
      `나머지 경우에는 각 줄의 양쪽 끝에서 한 번 더 같은 비율로 커지거나 작아진 값을 구한다. 이미 보이는 수와 같아지면 앞에서 제외한 것처럼 두 열이 겹치기 때문이다. 지워진 $x$는 작은 수에 역수를 곱한 $${a}\\times${reciprocal}=${smallX.value}$ 또는 큰 수에 그 비율을 곱한 $${b}\\times${ratio}=${largeX.value}$이다. 같은 방법으로 지워진 $y$는 $${c}\\times${reciprocal}=${smallY.value}$ 또는 $${d}\\times${ratio}=${largeY.value}$이다.`,
      `정비례에서는 온전한 열과 비교하여 남은 $y$가 작으면 지운 $x$도 작고, 남은 $y$가 크면 지운 $x$도 크다. 남은 $x$에서 지운 $y$를 정할 때도 마찬가지이다. ${show(direct)}`,
      `반비례이면 온전한 열과 비교하여 한 수가 커지는 열에서는 다른 수가 작아진다. ${show(inverse)}`,
      ...checks,
      `온전한 열과 비례 관계의 모든 경우를 따졌으므로 지워진 값은 ‘${answer}’이다.`,
    ],
    methods: [
      {
        full: `두 값을 함께 읽을 수 있는 열이 하나뿐임을 이용해 네 후보를 만들고 $${b}\\div${a}=${d}\\div${c}$임을 확인했다.`,
        partial: `$x$와 $y$가 모두 남아 있는 열이 하나라는 점을 밝혔다.`,
        alternative: `남은 $${a},${b}$ 중 하나에 $${c}$ 또는 $${d}$${eulReul(d)} 짝지어 가능한 정비례의 몫과 반비례의 곱을 각각 구했다.`,
        error: `$${a}$${waGwa(a)} $${c}$${iGa(c)} 작다는 이유만으로 두 수를 반드시 같은 열에 놓았다.`,
      },
      {
        full: `각 규칙에서 $x$가 중복되는 두 경우를 지우고 남은 네 경우의 빠진 두 수를 모두 계산했다.`,
        partial: `정비례일 때 $(${a},${c})$${iGa(c)} 온전하면 $x=${b}$${iGa(b)} 두 번 생긴다는 점을 확인했다.`,
        alternative: `지워진 $x$가 $${smallX.value}$ 또는 $${largeX.value}$인 표를 각각 만들고, 남은 $y$의 순서를 바꾸어 두 규칙을 검사했다.`,
        error: `반비례일 때도 $${a}$에서 $${b}$${iGa(b)} 되는 비율을 $y$에 그대로 곱했다.`,
      },
      {
        full: `자연수 조건을 적용해 가능한 표 $${checks.length}$개를 남기고 각각의 몫이나 곱을 확인했다.`,
        partial: `$(${trap.missingX},${trap.missingY})$에 자연수가 아닌 수가 있어 제외했다.`,
        alternative: `완성한 표에서 서로 다른 두 열의 값을 하나씩 지워 $${a},${b}$ 및 $${c},${d}$${iGa(d)} 정확히 남는지와 규칙에 맞는지를 확인했다.`,
        error: `비례 관계만 맞으면 된다고 보고 $(${trap.missingX},${trap.missingY})$까지 답에 넣었다.`,
      },
    ],
  };
}

export const missingColumns: ReasoningFamily = {
  id: "reasoning-m1-missing-columns",
  grade: "중1",
  section: proportionSection,
  title: "서로 다른 열에서 지워진 두 자연수",
  difficulty: "심화상",
  insight:
    "값을 둘 다 읽을 수 있는 열을 정한 뒤 정비례의 몫과 반비례의 곱을 이용해 두 열을 복원한다. 입력의 중복과 자연수가 아닌 값은 서로 다른 이유로 제외한다.",
  cases: rows.map(make),
  solve(content, figure) {
    const [a, b, c, d] = read(
      content,
      figure,
      /^서로 다른 세 자연수 \$x\$에 대응하는 \$y\$도 모두 자연수이고, \$y\$는 \$x\$에 정비례하거나 반비례한다\. 세 열로 된 표에서 한 열의 \$x\$와 다른 열의 \$y\$를 지웠다\. 남은 값을 원래 짝을 알 수 없게 줄별로 모으니 \$x\$는 \$([1-9]\d*),([1-9]\d*)\$이고 \$y\$는 \$([1-9]\d*),([1-9]\d*)\$이다\. 지워진 두 값을 \$\(x,y\)\$ 순서로 짝지어 정비례와 반비례의 경우로 나누어 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (a === b || c === d)
      throw new Error("두 줄에 서로 다른 값이 필요합니다.");
    // Check individual complete columns by cross multiplication. Each
    // missing factor divides a product of two printed entries, whether
    // or not the observed rows have equal ratios.
    const answers = [false, true].map((inverse) => {
      const solutions = new Map<string, number[]>();
      for (const x of [a, b])
        for (const y of [c, d]) {
          const otherX = x === a ? b : a,
            otherY = y === c ? d : c;
          const fits = (u: number, v: number) =>
            inverse ? u * v === x * y : u * y === x * v;
          let u = 1,
            v = 1;
          const limit = Math.max(a, b) * Math.max(c, d);
          while (u <= limit && !fits(u, otherY)) u++;
          while (v <= limit && !fits(otherX, v)) v++;
          if (u > limit || v > limit || u === a || u === b) continue;
          solutions.set(`${u},${v}`, [u, v]);
        }
      const pairs = [...solutions.values()].sort(
        ([x, y], [u, v]) => x - u || y - v,
      );
      return tuples(pairs) || "없음";
    });
    if (answers.every((x) => x === "없음"))
      throw new Error("복원할 수 있는 표가 없습니다.");
    return `정비례 ${answers[0]}, 반비례 ${answers[1]}`;
  },
};
