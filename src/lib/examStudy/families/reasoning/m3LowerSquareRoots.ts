import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "제곱근의 뜻과 성질";
const tex = String.raw;

function squareAt(center: number) {
  return tex`(x${center < 0 ? "+" : "-"}${Math.abs(center)})^2`;
}

function countPrompt(center: number) {
  return tex`실수 $x$에 대하여 가 카드에는 $x$, 나 카드에는 $${squareAt(center)}$을 적었다. 카드마다 적힌 수의 실수인 제곱근이 몇 개인지 센다. 가의 개수가 더 많은 경우, 두 개수가 같은 경우, 나의 개수가 더 많은 경우에 해당하는 $x$의 범위를 각각 구하시오. 해당하는 값이 없는 경우에는 그 이유를 설명하시오.`;
}

function countAnswer(exception: number | null) {
  const first =
    exception === null
      ? "가의 개수가 더 많은 경우는 없다."
      : `가의 개수가 더 많은 경우는 $x=${exception}$일 때이다.`;
  const same =
    exception === null ? "$x>0$" : tex`$x>0$이면서 $x\ne${exception}$`;
  return tex`${first} 두 개수가 같은 경우는 ${same}일 때이다. 나의 개수가 더 많은 경우는 $x\le0$일 때이다.`;
}

function readCountCenter(content: string) {
  const match = /나 카드에는 \$\(x([+-])(\d+)\)\^2\$을 적었다\./.exec(content);
  requireCondition(match !== null);
  const center = Number(match[2]) * (match[1] === "+" ? -1 : 1);
  requireCondition(center !== 0 && content === countPrompt(center));
  return center;
}

const compareRootCounts: ReasoningFamily = {
  id: "reasoning-m3-lower-roots-compare-squared-card-counts",
  grade: "중3",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 카드의 제곱근 개수가 바뀌는 범위 찾기",
  insight:
    "양수, 영, 음수의 실수 제곱근 개수를 구분하고 두 카드가 영이 되는 자리가 다르다는 점을 이용한다.",
  cases: range(2, 17).flatMap((magnitude) =>
    [magnitude, -magnitude].map((center) => {
      const answer = countAnswer(center > 0 ? center : null);
      return {
        parameters: { center },
        branch:
          center > 0
            ? "가의 제곱근 개수가 더 많을 수 있음"
            : "가의 제곱근 개수가 더 많을 수 없음",
        content: countPrompt(center),
        ...response(
          answer,
          "양수의 실수인 제곱근은 서로 반대 부호인 두 수이다. 영의 실수인 제곱근은 영 하나이고, 음수는 제곱한 값이 될 수 없으므로 실수인 제곱근이 없다.",
          mark(
            tex`가의 카드에 적힌 수는 $x$이다. 따라서 가의 제곱근 개수는 $x<0$이면 $0$개, $x=0$이면 $1$개, $x>0$이면 $2$개이다.`,
            "가 카드에서 영을 포함해 제곱근의 개수를 두 경우 이상 바르게 구분했다.",
            "제곱하여 카드에 적힌 수가 되는 실수가 몇 개인지 설명해도 된다.",
            "영의 제곱근에 부호를 두 번 붙여 두 개로 세었다.",
          ),
          mark(
            tex`나의 카드에 적힌 $${squareAt(center)}$은 $x=${center}$일 때만 영이고 그 밖에서는 양수이다. 따라서 나의 제곱근 개수는 $x=${center}$일 때 $1$개, $x\ne${center}$일 때 $2$개이다.`,
            "나 카드에 음수가 적힐 수 없다는 점을 밝혔거나, 나 카드가 영이 되는 값을 바르게 찾았다.",
            "나 카드의 제곱근 두 식을 구해 언제 같은 수가 되는지 설명해도 된다.",
            "괄호 안이 음수이면 제곱한 수의 제곱근도 존재하지 않는다고 했다.",
          ),
          mark(
            center > 0
              ? tex`$x=${center}>0$일 때 가는 $2$개, 나는 $1$개이다. 그 밖의 양수에서는 두 카드의 개수가 모두 $2$개이다. $x\le 0$이면 가는 많아야 $1$개이고 나는 항상 $2$개이다.`
              : tex`$x>0$이면 $x\ne${center}$이므로 두 카드의 개수는 모두 $2$개이다. $x=0$일 때 가는 $1$개, 나는 $2$개이다. $x<0$일 때 가는 $0$개이고 나는 $x=${center}$에서도 $1$개이므로, 음수인 모든 $x$에서 나의 개수가 더 많다. 따라서 가의 개수가 더 많은 경우는 없다.`,
            "두 카드의 개수를 바르게 비교한 범위를 하나 제시하고, 경계값이 그 범위에 들어가는지 확인했다.",
            "수직선을 두 경계에서 나누어 구간과 경계마다 두 카드의 개수를 대조해도 된다.",
            "두 카드가 동시에 영이 된다고 생각하거나 경계값을 빠뜨렸다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const center = readCountCenter(content);
    const squaredCount = (value: number) => Math.sign(value) + 1;
    const compare = (value: number) =>
      Math.sign(squaredCount(value) - squaredCount((value - center) ** 2));
    const left = Math.min(center, 0);
    const right = Math.max(center, 0);
    requireCondition(compare(left - 1) === -1 && compare(right + 1) === 0);
    const middle = compare((left + right) / 2);
    const atRight = compare(right);
    return countAnswer(atRight === 1 && middle === 0 ? right : null);
  },
  methodEvidence(content) {
    const center = readCountCenter(content);
    return [
      ["$x<0$이면 $0$개", "$x=0$이면 $1$개", "$x>0$이면 $2$개"],
      [tex`$x=${center}$일 때 $1$개`, tex`$x\ne${center}$일 때 $2$개`],
      center > 0
        ? [tex`$x=${center}>0$`, "두 카드의 개수가 모두"]
        : ["$x=0$일 때 가는 $1$개", "가의 개수가 더 많은 경우는 없다"],
    ];
  },
};

const readingNames = ["가", "나", "다"];

function readingPrompt(a: number, b: number, c: number, target: number) {
  return tex`실수 $x$에 대하여 가, 나, 다의 값은 차례로 $\sqrt{${squareAt(a)}}$, $\sqrt{${squareAt(b)}}$, $\sqrt{${squareAt(c)}}$이다. 세 값이 모두 다르고 ${readingNames[target]}의 값이 작은 것부터 나열할 때 두 번째가 되도록 하는 $x$의 범위를 구하시오. 경계값을 포함하는지도 이유를 써서 설명하시오.`;
}

function readReadings(content: string) {
  const matches = [...content.matchAll(/\\sqrt\{\(x([+-])(\d+)\)\^2\}/g)];
  const positions = matches.map(
    ([, sign, n]) => Number(n) * (sign === "+" ? -1 : 1),
  );
  const [a, b, c] = positions;
  const target = readingNames.findIndex((name) =>
    content.includes(`다르고 ${name}의 값이`),
  );
  requireCondition(
    a < b && b < c && target >= 0 && content === readingPrompt(a, b, c, target),
  );
  return { a, b, c, target };
}

function readingAnswer(target: number, ab: number, ac: number, bc: number) {
  const interval = [
    `$${ab}<x<${ac}$`,
    `$x<${ab}$ 또는 $x>${bc}$`,
    `$${ac}<x<${bc}$`,
  ][target];
  return `구하는 범위는 ${interval}이다.`;
}

const locateMiddleReading: ReasoningFamily = {
  id: "reasoning-m3-lower-roots-middle-distance-reading",
  grade: "중3",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "세 제곱근 중 지정한 값이 가운데 오는 범위 찾기",
  insight:
    "제곱 뒤 제곱근을 취한 세 값을 수직선의 거리로 읽고, 두 기준점 사이의 가운데를 지날 때마다 거리의 순서가 바뀐다는 점을 이용한다.",
  cases: range(0, 11).flatMap((i) =>
    [0, 1, 2].map((target) => {
      const a = -2 - 2 * (i % 4);
      const b = 2 + 2 * Math.floor(i / 4);
      const c = b + 4 + 2 * (i % 3);
      const ab = (a + b) / 2;
      const ac = (a + c) / 2;
      const bc = (b + c) / 2;
      const answer = readingAnswer(target, ab, ac, bc);
      return {
        parameters: { a, b, c, target },
        branch: [
          "왼쪽 기준점의 거리",
          "가운데 기준점의 거리",
          "오른쪽 기준점의 거리",
        ][target],
        content: readingPrompt(a, b, c, target),
        ...response(
          answer,
          tex`제곱 뒤 근호를 씌운 값은 괄호 안의 수의 절댓값이다. 따라서 가, 나, 다는 수직선 위에서 $x$가 각각 $${a}$, $${b}$, $${c}$까지 떨어진 거리이다.`,
          mark(
            tex`두 기준점까지의 거리는 가운데에서 같다. 가운데보다 왼쪽에서는 왼쪽 기준점이 더 가깝고 오른쪽에서는 오른쪽 기준점이 더 가깝다. 가와 나, 가와 다, 나와 다의 거리가 같아지는 값은 차례로 $x=${ab}$, $x=${ac}$, $x=${bc}$이다.`,
            "제곱근을 절댓값으로 읽어 두 거리 중 하나가 같아지는 가운데 값을 바르게 구했다.",
            "두 거리의 제곱을 비교하여 같아지는 값과 그 양옆의 순서를 구해도 된다.",
            "근호와 제곱을 없앤 뒤 괄호 안의 부호를 확인하지 않았다.",
          ),
          tex`가운데 값은 나머지 두 값 중 하나보다 크고 다른 하나보다 작아야 한다. 세 값이 모두 다르므로 거리 두 개가 같은 $x$는 제외한다.`,
          mark(
            target === 0
              ? tex`나보다 가가 크려면 $x>${ab}$이고 가보다 다가 크려면 $x<${ac}$이다. 두 조건은 함께 성립할 수 있다. 반대 순서인 다, 가, 나를 만들려면 $x>${ac}$와 $x<${ab}$가 함께 성립해야 하는데 $${ab}<${ac}$이므로 불가능하다.`
              : target === 1
                ? tex`가보다 나가 작으려면 $x>${ab}$이고 나보다 다가 작으려면 $x>${bc}$이다. $${ab}<${bc}$이므로 다, 나, 가의 순서는 $x>${bc}$에서 성립한다. 반대로 가, 나, 다의 순서는 $x<${ab}$와 $x<${bc}$를 모두 만족하는 $x<${ab}$에서 성립한다.`
                : tex`가보다 다가 작으려면 $x>${ac}$이고 다보다 나가 작으려면 $x<${bc}$이다. 두 조건은 함께 성립할 수 있다. 반대 순서인 가, 다, 나를 만들려면 $x<${ac}$와 $x>${bc}$가 함께 성립해야 하는데 $${ac}<${bc}$이므로 불가능하다.`,
            "원하는 거리 순서 중 하나를 놓고 그 순서에 필요한 비교 조건을 하나 이상 바르게 썼다.",
            "거리 두 개가 같아지는 자리를 기준으로 수직선을 나누어 각 구간에서 세 값을 비교해도 된다.",
            "한 쌍의 거리만 비교하고 그 조건을 전체 범위로 썼다.",
          ),
          tex`범위의 끝에서는 거리 두 개가 같으므로 끝값은 들어가지 않는다. ${answer}`,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { a, b, c, target } = readReadings(content);
    const ab = (a + b) / 2;
    const ac = (a + c) / 2;
    const bc = (b + c) / 2;
    const samples = [ab - 1, (ab + ac) / 2, (ac + bc) / 2, bc + 1];
    const windows = [
      tex`$x<${ab}$`,
      `$${ab}<x<${ac}$`,
      `$${ac}<x<${bc}$`,
      tex`$x>${bc}$`,
    ];
    const accepted = samples.flatMap((sample, index) => {
      const distances = [a, b, c].map((point) => (sample - point) ** 2);
      const middle = [...distances].sort((left, right) => left - right)[1];
      return distances[target] === middle ? [windows[index]] : [];
    });
    return `구하는 범위는 ${accepted.join(" 또는 ")}이다.`;
  },
  methodEvidence(content) {
    const { a, b, c, target } = readReadings(content);
    const ab = (a + b) / 2;
    const ac = (a + c) / 2;
    const bc = (b + c) / 2;
    return [
      [`$x=${ab}$`, `$x=${ac}$`, `$x=${bc}$`],
      [
        [`$x>${ab}$`, `$x<${ac}$`],
        [`$x<${ab}$`, `$x>${bc}$`],
        [`$x>${ac}$`, `$x<${bc}$`],
      ][target],
    ];
  },
};

export const m3LowerSquareRoots = [compareRootCounts, locateMiddleReading];
