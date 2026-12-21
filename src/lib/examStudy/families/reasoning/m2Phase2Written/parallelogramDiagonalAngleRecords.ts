import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { angle, criteria, deg, segment, triangle } from "../m2Plane/common";
import { point } from "../m2Medium/geometry";
import { readGivens } from "./readGivens";

const shape = point("ABCD");
const diagonal = segment("AC");
const [bac, cad, acb, dca, bad, bcd, abc, cda] = [
  "BAC",
  "CAD",
  "ACB",
  "DCA",
  "BAD",
  "BCD",
  "ABC",
  "CDA",
].map(angle);
const [ABC, ACD] = ["ABC", "ACD"].map(triangle);

function prompt(first: number, second: number) {
  return `두 제작안에서 각각 볼록사각형 $${shape}$의 대각선 $${diagonal}$를 긋는다. 두 제작안 모두 $${bac}$는 $${first}$도, $${cad}$는 $${second}$도이다. 두 각 $${acb}$, $${dca}$의 크기는 가안에서 각각 $${bac}$, $${cad}$와 같고, 나안에서는 각각 $${cad}$, $${bac}$와 같다. 각 제작안의 $${abc}$와 $${cda}$의 크기를 구하고, 대각의 크기를 비교하여 어느 제작안이 평행사변형을 만드는지 설명하시오.`;
}

function answerFor(a: number, d: number, equal: number) {
  return `가안은 $${abc}=${deg(a)}$, $${cda}=${deg(d)}$이고, 나안은 두 각이 모두 $${deg(equal)}$이다. 나안만 평행사변형을 만든다.`;
}

function make(first: number, second: number) {
  const both = first + second;
  const a = 180 - 2 * first;
  const d = 180 - 2 * second;
  const equal = 180 - both;
  const answer = answerFor(a, d, equal);
  return {
    parameters: { first, second },
    branch: "대각선 양쪽의 각 배치 검토",
    content: prompt(first, second),
    ...response(
      answer,
      `대각선 $${diagonal}$가 나눈 두 삼각형에서 점 $${point("B")}$와 점 $${point("D")}$에 있는 각은 나뉘지 않은 원래 내각이다.`,
      mark(
        `어느 제작안에서나 $${bad}$는 $${bac}$와 $${cad}$의 합이고, $${bcd}$는 $${acb}$와 $${dca}$의 합이다. 두 합은 같은 두 각을 더한 것이므로 두 제작안 모두 $${bad}=${bcd}=${deg(both)}$이다.`,
        "대각선이 각을 나누므로 한 꼭짓점의 내각은 각 조각의 합임을 설명했다.",
        "대각선 양 끝에서 각각 두 각의 합을 따로 계산하여 같음을 보여도 된다.",
        "순서가 다른 두 각의 합도 다르다고 보았다.",
      ),
      mark(
        `가안에서는 $${ABC}$에서 $${bac}=${acb}=${deg(first)}$이다. 따라서 $${abc}=${deg(180)}-${deg(first)}-${deg(first)}=${deg(a)}$이다. $${ACD}$에서는 $${cad}=${dca}=${deg(second)}$이므로 $${cda}=${deg(180)}-${deg(second)}-${deg(second)}=${deg(d)}$이다. 두 각의 크기가 서로 달라 가안에는 크기가 다른 대각 한 쌍이 있다.`,
        "가안의 두 삼각형 중 하나에서 대각선이 만든 두 각을 알맞게 골라 나머지 각을 구했다.",
        "한쪽 대각을 구한 뒤 사각형의 내각 합에서 이미 구한 세 각을 빼어 다른 쪽 대각을 구할 수 있다.",
        "가안에서 한 삼각형 안에 서로 다른 두 각 조각이 있다고 보았다.",
      ),
      mark(
        `나안에서는 $${ABC}$와 $${ACD}$에서 주어진 두 각의 크기가 각각 $${deg(first)}$와 $${deg(second)}$이므로 $${abc}=${cda}=${deg(180)}-${deg(first)}-${deg(second)}=${deg(equal)}$이다. 따라서 나안은 두 쌍의 대각의 크기가 각각 같아서 평행사변형이다. 가안은 이와 달리 한 쌍만 같으므로, 두 쌍의 대각이 각각 같은 평행사변형의 성질을 만족하지 않는다.`,
        "나안에서 대각선의 같은 쪽에 놓인 각의 짝을 올바르게 골라 남은 대각 한 쌍의 크기를 구했다.",
        "사각형의 내각 합과 두 삼각형 중 한 삼각형의 내각 합을 함께 이용해도 된다.",
        "두 제작안에서 한 쌍의 대각이 같다는 사실만으로 둘 다 평행사변형이라고 판단했다.",
      ),
      `가안에서는 대각선 양 끝의 각만 서로 같고, 나안에서는 나머지 두 각도 크기가 같으므로 조건에 맞는 제작안은 나안이다.`,
    ),
  };
}

const correctEnd =
  "나머지 세 각의 기록을 고정하고 한 각의 기록만 고쳐 평행사변형이 되게 하려면, 어느 각을 몇 도로 바꾸어야 하는지 설명하시오.";
const correctPrompt = (first: number, second: number, measured: number) =>
  `볼록사각형 $${shape}$에서 대각선 $${diagonal}$를 긋고 두 삼각형의 각을 각각 재었다. $${bac}$는 $${first}$도, $${cad}$는 $${second}$도, $${acb}$는 $${measured}$도이고 $${dca}$는 $${bac}$와 같다. 현재 기록에서 서로 평행하다고 확인할 수 있는 대변 한 쌍을 찾으시오. ${correctEnd}`;
const correctAnswer = (second: number, measured: number) =>
  `현재는 $${segment("AB")}$와 $${segment("CD")}$가 평행하다. $${acb}$를 $${deg(second)}$로 바꾸거나 $${cad}$를 $${deg(measured)}$로 바꾸면 된다.`;

function makeCorrection(first: number, second: number, measured: number) {
  const known = `대각선 $${diagonal}$를 가로지르는 두 선분 $\\overline{\\mathrm{AB}}$와 $\\overline{\\mathrm{CD}}$에서 나온 엇각 $${bac}$와 $${dca}$가 모두 $${deg(first)}$이므로 두 선분은 평행하다.`;
  const wrong = `나머지 대변이 평행하려면 대각선을 사이에 둔 엇각 $${cad}$와 $${acb}$가 같아야 한다. 현재 두 각은 각각 $${deg(second)}$와 $${deg(measured)}$로 다르므로 그 두 변은 평행하지 않다.`;
  const fix = `처음 평행한 두 대변에 대응하는 각을 하나만 바꾸면 그 두 변이 더 이상 평행하지 않다. 따라서 다른 엇각 쌍에서 하나만 바꿔야 한다. $${acb}=${deg(second)}$로 맞추거나 $${cad}=${deg(measured)}$로 맞추면 두 쌍이 각각 평행해진다.`;
  const answer = correctAnswer(second, measured);
  return {
    parameters: { first, second, measured, correctRecord: true },
    branch: "이미 평행한 쌍은 보존하고 다른 대변의 엇각을 고침",
    content: correctPrompt(first, second, measured),
    ...response(
      answer,
      "대각선을 가로지르는 각에서 대변이 평행할 조건을 각각 확인할 수 있다.",
      mark(
        known,
        "이미 크기가 같은 두 엇각 중 한 쌍의 이름을 바르게 적었다.",
        "대응하는 두 각을 그림에 표시해 한 쌍의 대변이 평행함을 보였다.",
        "대각선 양끝의 같은 쪽에 놓인 각들을 엇각으로 짝지었다.",
      ),
      mark(
        wrong,
        "나머지 대변의 엇각을 정확히 찾아 그 크기가 다름을 확인했다.",
        "두 각의 크기를 따로 확인하여 이 두 직선이 평행할 수 없음을 설명했다.",
        "크기가 다른 엇각이 있어도 두 변은 평행하다고 판단했다.",
      ),
      mark(
        fix,
        "바꿀 각 하나와 새로운 크기를 맞게 썼다.",
        "두 수정안을 각각 그려 두 쌍의 대변이 모두 평행함을 확인했다.",
        "이미 평행한 두 대변의 엇각 중 하나만 고쳤다.",
      ),
      answer,
    ),
  };
}

export const parallelogramDiagonalAngleRecords = written({
  id: "reasoning-m2-lower-parallelogram-diagonal-angle-records",
  grade: "중2",
  section: criteria,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  prerequisites: ["m1-06-02-c1", "m2-05-05-c6"],
  title: "대각선으로 나눈 각의 순서와 평행사변형 판정",
  insight:
    "대각선 양 끝의 전체 각은 각 조각의 순서와 무관하지만, 반대쪽 두 꼭짓점의 각은 같은 삼각형에 묶이는 조각이 달라지면 바뀐다.",
  cases: [
    ...range(0, 7).flatMap((i) => [make(27 + i, 42 + i), make(56 + i, 31 + i)]),
    ...range(0, 7).flatMap((i) => [
      makeCorrection(24 + i, 40 + i, 46 + i),
      makeCorrection(52 + i, 33 + i, 29 + i),
    ]),
  ],
  inspect(content) {
    if (content.endsWith(correctEnd)) {
      const [first, second, measured] = readGivens(content, correctPrompt);
      requireCondition(
        first > 0 &&
          second > 0 &&
          measured > 0 &&
          second !== measured &&
          first + second < 180 &&
          first + measured < 180,
      );
      // Reconstruct opposite interior angles after each possible correction.
      const records = [first, second, measured, first];
      const repaired = records.flatMap((record, index) =>
        range(1, 179).flatMap((replacement) => {
          if (record === replacement) return [];
          const [a1, a2, c1, c2] = records.map((value, position) =>
            position === index ? replacement : value,
          );
          const b = 180 - a1 - c1;
          const d = 180 - a2 - c2;
          return b > 0 && b === d && a1 + a2 < 180 && a1 + a2 === c1 + c2
            ? [[index, replacement]]
            : [];
        }),
      );
      requireCondition(
        repaired.length === 2 &&
          repaired[0][0] === 1 &&
          repaired[0][1] === measured &&
          repaired[1][0] === 2 &&
          repaired[1][1] === second,
      );
      return {
        answer: correctAnswer(second, measured),
        methods: [
          [deg(first), "엇각", "평행"],
          [deg(second), deg(measured), "평행하지 않다"],
          [`${acb}=${deg(second)}`, `${cad}=${deg(measured)}`],
        ],
      };
    }
    const [first, second] = readGivens(content, prompt);
    requireCondition(
      first > 0 &&
        second > 0 &&
        first !== second &&
        first < 90 &&
        second < 90 &&
        first + second < 180,
    );
    // Place A and C at (0, 0) and (1, 0). Intersect the two rays on each
    // side, measure all corners geometrically, and independently test the
    // direction of each pair of opposite sides.
    type Position = readonly [number, number];
    const origin: Position = [0, 0];
    const endpoint: Position = [1, 0];
    function intersection(atA: number, atC: number, sign: number): Position {
      const riseA = Math.tan((atA * Math.PI) / 180);
      const riseC = Math.tan((atC * Math.PI) / 180);
      const x = riseC / (riseA + riseC);
      return [x, sign * riseA * x];
    }
    const vector = (from: Position, to: Position): Position => [
      to[0] - from[0],
      to[1] - from[1],
    ];
    function degrees(from: Position, center: Position, to: Position) {
      const [x, y] = vector(center, from);
      const [u, v] = vector(center, to);
      return Math.round(
        (Math.atan2(Math.abs(x * v - y * u), x * u + y * v) * 180) / Math.PI,
      );
    }
    function parallel([x, y]: Position, [u, v]: Position) {
      return Math.abs(x * v - y * u) < 1e-10;
    }
    function check(atC: number, oppositeAtC: number) {
      const b = intersection(first, atC, 1);
      const d = intersection(second, oppositeAtC, -1);
      return {
        a: degrees(b, origin, d),
        b: degrees(origin, b, endpoint),
        c: degrees(b, endpoint, d),
        d: degrees(endpoint, d, origin),
        parallelogram:
          parallel(vector(origin, b), vector(endpoint, d)) &&
          parallel(vector(b, endpoint), vector(d, origin)),
      };
    }
    const same = check(first, second);
    const swapped = check(second, first);
    requireCondition(
      same.a === same.c &&
        swapped.a === swapped.c &&
        !same.parallelogram &&
        same.b !== same.d &&
        swapped.parallelogram &&
        swapped.b === swapped.d,
    );
    return {
      answer: answerFor(same.b, same.d, swapped.b),
      methods: [
        [`${bad}=${bcd}=${deg(same.a)}`],
        [
          `${abc}=${deg(180)}-${deg(first)}-${deg(first)}=${deg(same.b)}`,
          `${cda}=${deg(180)}-${deg(second)}-${deg(second)}=${deg(same.d)}`,
        ],
        [
          `${abc}=${cda}=${deg(180)}-${deg(first)}-${deg(second)}=${deg(swapped.b)}`,
          "두 쌍의 대각의 크기가 각각 같아서",
          "한 쌍만 같으므로",
        ],
      ],
    };
  },
});
