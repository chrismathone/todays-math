import { mark, requireCondition } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import type { ReasoningFamily } from "../types";
import { boxFigure, list, readBox, type Five } from "./boxFigure";

function prompt(minimum: number, center: number, repeats = false) {
  return (
    (repeats
      ? "가와 나가 정수 점수 $7$개짜리 자료를 각각 조사했다. 같은 점수를 받은 사람이 있을 수 있다. "
      : "가와 나가 서로 다른 정수 점수 $7$개짜리 자료를 각각 조사했다. ") +
    "그림에서 두 자료의 최솟값은 모두 $" +
    minimum +
    "$점이고 중앙값은 모두 $" +
    center +
    "$점이다. 가는 정렬한 자료에서 가운데 한 값을 빼고 아래쪽 세 값과 위쪽 세 값의 중앙값으로 상자의 양 끝을 그렸다. 나는 정렬한 자료에서 가운데 값을 양쪽에 넣어 아래쪽 네 값과 위쪽 네 값의 중앙값으로 상자의 양 끝을 그렸다. 두 사람 모두 전체의 중앙값에 상자 안 세로선을, 최솟값과 최댓값에 수염 끝을 그렸다. 가와 나의 그림이 같은 일곱 점수에서 나올 수 있는지 판단하시오. 가능하면 그 점수들을 모두 쓰고, 불가능하면 어느 쪽 절반에서 조건이 어긋나는지 모두 설명하시오."
  );
}

function answerFor(records: number[], lowerBad: boolean, upperBad: boolean) {
  if (!lowerBad && !upperBad)
    return "같은 일곱 점수는 " + list(records) + "이다.";
  const conflict =
    lowerBad && upperBad
      ? "아래쪽 절반과 위쪽 절반에서 모두"
      : lowerBad
        ? "아래쪽 절반에서"
        : "위쪽 절반에서";
  return (
    "같은 일곱 점수에서 나올 수 없다. " + conflict + " 점수의 순서가 어긋난다."
  );
}

function lowerEquation(b: number, q: number) {
  return "$" + b + "+x=" + 2 * q + "$";
}

function upperEquation(d: number, q: number) {
  return "$y+" + d + "=" + 2 * q + "$";
}

function make(a: Five, b: Five, repeats = false) {
  const [minimum, second, center, sixth, maximum] = a;
  const x = 2 * b[1] - second;
  const y = 2 * b[3] - sixth;
  const lowerBad = repeats
    ? second > x || x > center
    : !(second < x && x < center);
  const upperBad = repeats
    ? center > y || y > sixth
    : !(center < y && y < sixth);
  const records = [minimum, second, x, center, y, sixth, maximum];
  const answer = answerFor(records, lowerBad, upperBad);
  return {
    parameters: { a, b, ...(repeats && { repeats }) },
    branch: repeats
      ? "같은 점수가 허용되어 복원값이 이웃과 같아도 가능"
      : lowerBad || upperBad
        ? "복원한 자리가 순서에 어긋남"
        : "일곱 자리 모두 복원됨",
    content: prompt(minimum, center, repeats),
    figureSpec: boxFigure(a, b),
    ...response(
      answer,
      "두 그림을 같은 자료에서 그렸다고 놓고 상자의 끝을 정하는 자리를 비교한다.",
      mark(
        "가의 그림에서 다섯 수는 " +
          list(a) +
          "이고 나의 그림에서 다섯 수는 " +
          list(b) +
          "이다. 가는 양쪽에서 세 값씩 사용하므로 상자 끝은 둘째와 여섯째이다. 같은 자료였다면 일곱 자리 중 첫째, 둘째, 넷째, 여섯째, 일곱째가 가의 다섯 수로 정해진다.",
        "두 그림 중 하나의 다섯 수를 바르게 읽었거나, 가의 상자 끝이 둘째와 여섯째에 해당함을 설명했다.",
        "일곱 자리를 표시하고 가의 두 절반에서 가운데만 표시해도 된다.",
        "가의 상자 끝을 둘째와 셋째의 평균, 다섯째와 여섯째의 평균으로 읽었다.",
      ),
      mark(
        "셋째를 $x$, 다섯째를 $y$로 나타낸다. 나는 아래쪽 네 값에서 둘째와 셋째를 평균 내고, 위쪽 네 값에서 다섯째와 여섯째를 평균 낸다. 따라서 " +
          lowerEquation(second, b[1]) +
          ", " +
          upperEquation(sixth, b[3]) +
          "이므로 $x=" +
          x +
          "$, $y=" +
          y +
          "$이다. 두 평균에 들어가는 다른 한 자리가 이미 정해졌으므로 각각 후보가 하나뿐이다.",
        "앞에서 읽은 상자 끝을 사용해 두 평균 중 하나를 식으로 나타내고 빈 자리 하나를 복원했다.",
        "평균을 기준으로 두 점수가 같은 거리만큼 떨어진다는 성질로 다른 한 값을 구해도 된다.",
        "나의 세로선을 상자의 양 끝을 계산하는 가운데 두 값 중 하나로 사용했다.",
      ),
      mark(
        repeats
          ? `같은 값도 허용하므로 셋째는 $${second}$ 이상 $${center}$ 이하이고 다섯째는 $${center}$ 이상 $${sixth}$ 이하일 수 있다. 셋째 후보 $${x}$와 다섯째 후보 $${y}$는 이 조건에 맞는다. ${list(records)}을 차례로 놓고 두 방법으로 다시 상자 양끝을 계산하면 각각 ${list(a)}와 ${list(b)}의 기록을 얻는다.`
          : "서로 다른 값을 작은 것부터 적으므로 셋째는 $" +
              second +
              "$보다 크고 $" +
              center +
              "$보다 작아야 하며, 다섯째는 $" +
              center +
              "$보다 크고 $" +
              sixth +
              "$보다 작아야 한다. 셋째 후보 $" +
              x +
              "$는 " +
              (lowerBad ? "첫 조건에서 제외된다." : "첫 조건을 만족한다.") +
              " 다섯째 후보 $" +
              y +
              "$는 " +
              (upperBad ? "둘째 조건에서 제외된다." : "둘째 조건을 만족한다.") +
              " " +
              (lowerBad || upperBad
                ? "정해진 후보의 자리를 바꿀 수 없으므로 같은 일곱 점수는 존재하지 않는다."
                : "일곱 점수는 " +
                  list(records) +
                  "이다. 이 자료에서 가의 방법으로 둘째와 여섯째를 읽고, 나의 방법으로 가운데 두 값씩 평균을 내면 각각 두 그림의 상자 끝과 같다."),
        "앞에서 복원한 두 자리 중 하나가 이웃 값 사이에 들어가는지 확인했다.",
        "가능한 경우에는 복원한 원자료를 각각의 방법으로 다시 요약하여 확인해도 된다.",
        "복원한 값들의 순서를 다시 바꾸어도 이미 정해진 자리와 평균이 그대로일 것으로 보았다.",
      ),
      answer,
    ),
  };
}

function inspect(content: string, spec: Record<string, unknown> | undefined) {
  const { values: a, other: b } = readBox(spec);
  requireCondition(!!b);
  const [minimum, second, center, sixth, maximum] = a;
  const repeats = content.includes("같은 점수를 받은 사람이 있을 수 있다.");
  requireCondition(
    content === prompt(minimum, center, repeats) &&
      b[0] === minimum &&
      b[2] === center &&
      b[4] === maximum,
  );
  const lower = range(
    second + Number(!repeats),
    center - Number(!repeats),
  ).filter((x) => (second + x) / 2 === b[1]);
  const upper = range(
    center + Number(!repeats),
    sixth - Number(!repeats),
  ).filter((y) => (y + sixth) / 2 === b[3]);
  requireCondition(center - second > 1 && sixth - center > 1);
  const records = [minimum, second, lower[0], center, upper[0], sixth, maximum];
  return proof(
    answerFor(records, !lower.length, !upper.length),
    [list(a), list(b)],
    [lowerEquation(second, b[1]), upperEquation(sixth, b[3])],
    lower.length && upper.length
      ? list(records)
      : "정해진 후보의 자리를 바꿀 수 없으므로 같은 일곱 점수는 존재하지 않는다",
  );
}

export const quartileConventions: ReasoningFamily = {
  id: "reasoning-m3-medium-box-quartile-conventions",
  grade: "중3",
  section: "상자그림",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-08-01-c6"],
  title: "두 가지 상자 끝 규칙으로 요약한 일곱 점수 복원",
  insight:
    "가운데를 빼는 규칙이 알려 주는 자리와 가운데를 포함하는 규칙이 알려 주는 평균을 함께 사용한다. 빈 자리의 수를 복원하고 실제로 정렬 조건을 만족하는지 두 절반을 따로 확인한다.",
  cases: [
    ...(
      [
        [
          [1, 3, 8, 13, 16],
          [1, 4, 8, 12, 16],
        ],
        [
          [2, 4, 9, 14, 17],
          [2, 4, 9, 13, 17],
        ],
        [
          [3, 5, 10, 15, 18],
          [3, 6, 10, 15, 18],
        ],
        [
          [4, 6, 11, 16, 19],
          [4, 9, 11, 13, 19],
        ],
        [
          [5, 8, 14, 19, 21],
          [5, 10, 14, 18, 21],
        ],
        [
          [6, 9, 15, 20, 22],
          [6, 8, 15, 20, 22],
        ],
        [
          [7, 10, 16, 21, 23],
          [7, 12, 16, 20, 23],
        ],
        [
          [8, 11, 17, 22, 24],
          [8, 13, 17, 19, 24],
        ],
      ] as [Five, Five][]
    ).map(([a, b]) => make(a, b)),
    make([2, 5, 9, 14, 17], [2, 5, 9, 12, 17], true),
    make([3, 6, 10, 15, 18], [3, 8, 10, 15, 18], true),
  ],
  solve: (content, spec) => inspect(content, spec).answer,
  methodEvidence: (content, spec) => inspect(content, spec).methods,
};
