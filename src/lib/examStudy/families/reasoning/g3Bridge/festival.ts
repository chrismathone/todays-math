import type { ReasoningCase } from "../types";
import { bridge, list, mark, minus, only, plus, read } from "./common";
import {
  bigMark,
  graph,
  line,
  pictureValues,
  rowPattern as row,
  rowSum,
  smallMark,
  type Rows,
} from "./pictures";

type Given = readonly [large: number, small: number, rows: Rows];
// No two lines have the same icon counts, even in a tie. Fewer
// pictures do not identify the least popular activity.
const givens: readonly Given[] = [
  [
    9,
    3,
    [
      [1, 3],
      [3, 2],
      [2, 1],
    ],
  ],
  [
    6,
    3,
    [
      [3, 2],
      [1, 6],
      [5, 2],
    ],
  ],
  [
    5,
    1,
    [
      [3, 1],
      [4, 3],
      [2, 3],
    ],
  ],
  [
    6,
    3,
    [
      [2, 2],
      [2, 4],
      [1, 4],
    ],
  ],
  [
    8,
    2,
    [
      [3, 1],
      [1, 6],
      [5, 1],
    ],
  ],
  [
    6,
    2,
    [
      [3, 4],
      [3, 2],
      [2, 5],
    ],
  ],
  [
    9,
    3,
    [
      [1, 6],
      [2, 5],
      [3, 3],
    ],
  ],
  [
    4,
    2,
    [
      [2, 1],
      [1, 3],
      [2, 2],
    ],
  ],
  [
    5,
    1,
    [
      [4, 3],
      [4, 2],
      [1, 6],
    ],
  ],
  [
    8,
    2,
    [
      [2, 2],
      [2, 5],
      [1, 6],
    ],
  ],
  [
    9,
    3,
    [
      [3, 4],
      [1, 4],
      [3, 1],
    ],
  ],
  [
    4,
    2,
    [
      [3, 4],
      [3, 1],
      [1, 5],
    ],
  ],
  [
    10,
    2,
    [
      [1, 3],
      [2, 3],
      [2, 1],
    ],
  ],
  [
    10,
    2,
    [
      [2, 1],
      [1, 6],
      [3, 4],
    ],
  ],
  [
    9,
    3,
    [
      [2, 2],
      [3, 2],
      [1, 4],
    ],
  ],
  [
    8,
    2,
    [
      [2, 2],
      [4, 1],
      [1, 6],
    ],
  ],
];
const events = ["연극", "요리", "공예"];
const pairs = ["요리·공예", "연극·공예", "연극·요리"];
const result = (people: number, best: string[], count: number) =>
  `전체 $${people}$명, ${best.join(", ")} ${best.length > 1 ? "각 " : ""}$${count}$명`;

function make([large, small, rows]: Given): ReasoningCase {
  const readings = rows.map(([a, b]) => large * a + small * b);
  const total = readings.reduce((a, b) => a + b);
  const people = total / 2;
  const omissions = readings.map((t) => people - t);
  const least = Math.min(...readings);
  const best = pairs.filter((_, i) => readings[i] === least);
  const check = events.map((name, i) => {
    const [a, b] = omissions.filter((_, j) => j !== i);
    return `${name} 신청자는 ${plus(a, b)}명`;
  });
  const answer = result(people, best, people - least);
  return {
    parameters: { large, small, rows },
    branch: `${best.length === 1 ? "한 짝만" : "두 짝이 함께"} 가장 많음`,
    content: `축제에서 학생마다 연극, 요리, 공예 중 서로 다른 두 가지를 신청했습니다. 신청한 학생 수를 나타낸 그림그래프에서 큰 그림 ${bigMark} 한 개는 ${large}명, 작은 그림 ${smallMark} 한 개는 ${small}명입니다. 연극은 ${line(rows[0])}, 요리는 ${line(rows[1])}, 공예는 ${line(rows[2])}입니다. 전체 학생 수와 가장 많은 학생이 함께 신청한 두 활동의 짝, 그 짝의 학생 수를 모두 구하고, 그 이유를 써 보세요.`,
    answer,
    steps: [
      `큰 그림 한 개가 ${large}명, 작은 그림 한 개가 ${small}명이므로 그림 수만 비교할 수 없다. 활동마다 두 종류가 나타내는 학생 수를 더한다.`,
      ...rows.map(
        (r, i) => `${events[i]}에서 ${rowSum(r, large, small)}명이다.`,
      ),
      `세 줄을 합하면 $${readings.join("+")}=${total}$명이다. 학생마다 서로 다른 두 줄에 한 번씩 들어 있으므로 한 명을 두 번씩 센 셈이다. 따라서 전체 학생은 $${total}\\div2=${people}$명이다.`,
      `두 활동을 함께 신청한 학생은 나머지 한 활동을 신청하지 않았다. 거꾸로 어느 한 활동을 신청하지 않은 학생은 나머지 두 활동을 모두 신청해야 한다. 그래서 전체에서 한 줄의 수를 빼면 다른 두 활동을 함께 신청한 학생 수가 나온다.`,
      `${pairs.map((pair, i) => `${pair}는 ${events[i]} 신청자를 뺀 ${minus(people, readings[i])}명`).join(", ")}이다. 같은 수 ${people}에서 가장 작은 수 ${least}을 뺄 때 가장 많이 남으므로 ${best.join(", ")}${best.length === 1 ? "가 가장 많다" : "가 똑같이 가장 많다"}.`,
      `학생 한 명은 세 짝 중 하나에만 들어가므로 합이 $${omissions.join("+")}=${people}$명으로 맞는다. 각 활동이 들어간 두 짝씩 다시 더하면 ${check.join(", ")}으로 그림그래프의 ${list(readings, "명")}과도 차례로 맞는다.`,
      `따라서 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `큰 그림과 작은 그림의 값을 따로 적용하여 세 줄을 차례로 ${list(readings, "명")}으로 읽는다.`,
        `연극에서 큰 그림 ${rows[0][0]}개와 작은 그림 ${rows[0][1]}개를 나누어 센다.`,
        `그림 아래에 각각 ${large}와 ${small}을 적고 같은 줄의 수를 차례로 더한다.`,
        `연극 줄의 그림 개수 ${rows[0][0] + rows[0][1]}개를 그대로 연극을 신청한 학생 수로 읽는다.`,
      ),
      mark(
        `세 줄의 합 ${total}명에서 한 학생을 두 번씩 셌으므로 실제 학생은 ${people}명임을 보인다.`,
        `서로 다른 활동 두 곳에 같은 학생이 들어 있음을 설명한다.`,
        `학생 한 명에게 신청표 두 장씩 준 그림으로 신청표 ${total}장을 두 장씩 묶으면 ${people}명임을 보인다.`,
        `신청 횟수 ${total}을 전체 학생 수로 본다.`,
      ),
      mark(
        `각 짝을 신청한 학생과 남은 활동을 신청하지 않은 학생이 같음을 설명하고 가장 많은 ${best.length}가지 짝을 확인한다.`,
        `연극을 신청하지 않은 ${omissions[0]}명이 요리와 공예를 함께 신청했음을 보인다.`,
        `두 활동의 신청 수를 더하면 그 짝을 고른 학생만 두 번 세므로 전체 ${people}명을 빼서 짝별 인원을 구한다.`,
        `같은 학생이 두 활동을 골랐는데도 두 줄의 수를 더해 그 짝의 학생 수라고 한다.`,
      ),
    ],
  };
}

export const festival = bridge({
  id: "reasoning-g3-bridge-festival-pairs",
  title: "그림그래프에서 가장 많이 함께 신청한 두 활동 찾기",
  section: graph,
  difficulty: "심화중",
  insight:
    "세 줄의 합은 한 학생을 두 번씩 센 수이다. 한 활동을 신청하지 않은 학생이 나머지 두 활동을 함께 신청한 학생임을 알아야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [big, small, a, b, c] = read(
      content,
      figure,
      new RegExp(
        String.raw`^축제에서 학생마다 연극, 요리, 공예 중 서로 다른 두 가지를 신청했습니다\. 신청한 학생 수를 나타낸 그림그래프에서 큰 그림 \$\\blacksquare\$ 한 개는 \$([1-9]\d?)\$명, 작은 그림 \$\\bullet\$ 한 개는 \$([1-9]\d?)\$명입니다\. 연극은 ${row}, 요리는 ${row}, 공예는 ${row}입니다\. 전체 학생 수와 가장 많은 학생이 함께 신청한 두 활동의 짝, 그 짝의 학생 수를 모두 구하고, 그 이유를 써 보세요\.$`,
      ),
    );
    const [play, cook, craft] = [a, b, c].map((s) =>
      pictureValues(s, +big, +small).reduce((u, v) => u + v),
    );
    const answers: string[] = [];
    // Assign pairs directly. Once the first two rows are filled, the
    // third row independently checks how many chose both of those rows.
    for (let playCook = 0; playCook <= Math.min(play, cook); playCook++) {
      const playCraft = play - playCook,
        cookCraft = cook - playCook;
      if (playCraft + cookCraft !== craft) continue;
      const counts = [cookCraft, playCraft, playCook],
        biggest = Math.max(...counts);
      answers.push(
        result(
          playCook + playCraft + cookCraft,
          pairs.filter((_, i) => counts[i] === biggest),
          biggest,
        ),
      );
    }
    return only(answers);
  },
});
