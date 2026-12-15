import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { factor, signed } from "./m2Depth/shared";
import type { ReasoningFamily } from "./types";

const section = "해가 특수한 연립방정식";
const tex = String.raw;

function replaceAnswer(x: number, y: number) {
  return `$(x,y)=(${x},${y})$는 바뀐 연립방정식의 해이지만 원래 연립방정식의 해는 아니다.`;
}

function readReplacement(content: string) {
  const [a, b, c, secondX, secondY, d, fixedKey, fixedText] = read(
    content,
    /^연립방정식의 첫째 식은 \$(\d+)x\+(\d+)y=(-?\d+)\$이고, 둘째 식은 \$(\d+)x\+(\d+)y=(-?\d+)\$이다\. 서준이는 둘째 식의 양변에 \$0\$을 곱해 \$0=0\$으로 바꾸었다\. 첫째 식과 바뀐 둘째 식을 함께 만족하는 해 중 \$([xy])=(-?\d+)\$인 순서쌍을 구하시오\. 그 순서쌍이 원래 연립방정식의 해인지 두 식으로 확인하고, 둘째 식을 그렇게 바꾸면 해가 달라지는 이유를 설명하시오\.$/,
  );
  const [m, n, first, second, fixed] = [a, b, c, d, fixedText].map(Number);
  requireCondition(
    m > 0 &&
      n > 0 &&
      first !== second &&
      m === Number(secondX) &&
      n === Number(secondY),
  );
  const x = fixedKey === "x" ? fixed : (first - n * fixed) / m;
  const y = fixedKey === "y" ? fixed : (first - m * fixed) / n;
  requireCondition(Number.isInteger(2 * x) && Number.isInteger(2 * y));
  return { x, y, first, second, fixedKey };
}

const lostCondition: ReasoningFamily = {
  id: "reasoning-m2-basic-special-system-zero-multiplier",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "영을 곱해 사라진 조건과 새로 들어온 해",
  insight:
    "한 식의 양변에 영을 곱하면 그 식이 요구하던 조건이 사라진다. 바뀐 연립방정식의 해를 하나 구해 원래 두 식에 대입함으로써 이를 설명한다.",
  cases: range(1, 16).flatMap((i) =>
    [false, true].map((fixY) => {
      const knownWeight = 2 + (i % 3);
      const unknownWeight = 2;
      const m = fixY ? unknownWeight : knownWeight;
      const n = fixY ? knownWeight : unknownWeight;
      const fixed = (i % 3 === 0 ? -1 : 1) * (1 + (i % 4));
      const known = fixY ? "y" : "x";
      const unknown = fixY ? "x" : "y";
      const leftover = (i % 2 === 0 ? -1 : 1) * (i + 2);
      const value = leftover / unknownWeight;
      const first = knownWeight * fixed + leftover;
      const second = first + (i % 3 === 1 ? -3 : 2);
      const x = fixY ? value : fixed;
      const y = fixY ? fixed : value;
      const left = `${m}x+${n}y`;
      const inserted = fixY
        ? tex`${m}x+${n}\times${factor(fixed)}=${first}`
        : tex`${m}\times${factor(fixed)}+${n}y=${first}`;
      const answer = replaceAnswer(x, y);
      return {
        parameters: { m, n, first, second, known, fixed },
        branch: fixY ? "둘째 좌표를 먼저 대입" : "첫째 좌표를 먼저 대입",
        content: `연립방정식의 첫째 식은 $${left}=${first}$이고, 둘째 식은 $${left}=${second}$이다. 서준이는 둘째 식의 양변에 $0$을 곱해 $0=0$으로 바꾸었다. 첫째 식과 바뀐 둘째 식을 함께 만족하는 해 중 $${known}=${fixed}$인 순서쌍을 구하시오. 그 순서쌍이 원래 연립방정식의 해인지 두 식으로 확인하고, 둘째 식을 그렇게 바꾸면 해가 달라지는 이유를 설명하시오.`,
        ...response(
          answer,
          `바뀐 둘째 식 $0=0$은 모든 순서쌍에서 참이다. 따라서 바뀐 연립방정식에서 실제로 만족해야 할 조건은 첫째 식뿐이다.`,
          mark(
            `첫째 식에 $${known}=${fixed}$를 대입하면 $${inserted}$이다. 주어진 좌표가 들어 있는 항의 값을 양변에서 빼면 $${unknownWeight}${unknown}=${first}-${factor(knownWeight * fixed)}=${leftover}$이므로 $${unknown}=${value}$이다.`,
            "바뀐 둘째 식이 언제나 참임을 설명하거나 첫째 식에 주어진 좌표를 바르게 대입했다.",
            "첫째 식을 구하려는 문자에 대해 먼저 정리해도 된다.",
            "바뀐 둘째 식을 보고 두 좌표가 모두 영이라고 정했다.",
          ),
          mark(
            tex`구한 순서쌍에서 두 원래 식의 공통 좌변은 $${m}\times${factor(x)}+${n}\times${factor(y)}=${first}$이다. 첫째 식과는 맞지만 원래 둘째 식의 우변은 $${second}$이므로 맞지 않는다. 실제로 두 우변이 달라 원래 두 식을 함께 만족할 수 없다. 바꾼 둘째 식은 언제나 참이어서 원래 둘째 식의 조건을 확인하지 못한다.`,
            "구한 순서쌍을 대입하여 원래 두 식 중 한 식이 맞는지 바르게 판정했다.",
            "같은 좌변이 두 다른 값일 수 없음을 보이고, 구한 순서쌍이 첫째 식에 맞음을 확인해도 된다.",
            "바뀐 식에만 대입하여 원래 연립방정식의 해라고 판단했다.",
          ),
          `양변에 영을 곱하면 우변이 어떤 수였는지에 관계없이 $0=0$이 된다. 영으로 나눌 수 없어 이 식에서 원래 둘째 식을 되찾을 수 없다. 따라서 바꾼 뒤에는 둘째 식을 만족하지 않던 순서쌍도 해가 된다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { x, y } = readReplacement(content);
    return replaceAnswer(x, y);
  },
  methodEvidence(content) {
    const { x, y, first, second, fixedKey } = readReplacement(content);
    const knownIsX = fixedKey === "x";
    return [
      [`${knownIsX ? "y" : "x"}=${knownIsX ? y : x}`],
      [`=${first}$`, `$${second}$`],
    ];
  },
};

function sharedAnswer(fixedKey: string, fixed: number) {
  const pair = fixedKey === "x" ? `(${fixed},t)` : `(t,${fixed})`;
  return `$a=b=0$이고, 모든 해는 $t$가 임의의 수일 때 $(x,y)=${pair}$이다.`;
}

function readShared(content: string) {
  const [m, fixedKey, variable, n, secondKey, secondVariable, x1, y1, x2, y2] =
    read(
      content,
      /^상수 \$a,b,c,d\$에 대하여 첫째 식은 \$(-?\d+)([xy])\+a([xy])=c\$이고, 둘째 식은 \$(-?\d+)([xy])\+b([xy])=d\$이다\. 두 식의 공통해로 확인한 순서쌍은 \$\((-?\d+),(-?\d+)\)\$, \$\((-?\d+),(-?\d+)\)\$이다\. 이 두 순서쌍의 좌표를 비교해 \$a,b\$의 값을 구하고, 두 식을 함께 만족하는 모든 해를 \$\(x,y\)\$로 나타내시오\.$/,
    );
  const [leftX, leftY, rightX, rightY] = [x1, y1, x2, y2].map(Number);
  requireCondition(
    Number(m) !== 0 &&
      Number(n) !== 0 &&
      fixedKey === secondKey &&
      variable === secondVariable &&
      fixedKey !== variable,
  );
  const fixed = fixedKey === "x" ? leftX : leftY;
  const initial = fixedKey === "x" ? leftY : leftX;
  const next = fixedKey === "x" ? rightY : rightX;
  requireCondition(
    fixed === (fixedKey === "x" ? rightX : rightY) && initial !== next,
  );
  return { fixedKey, fixed, gap: next - initial };
}

const twoWitnesses: ReasoningFamily = {
  id: "reasoning-m2-basic-special-system-shared-coordinate-witnesses",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "두 공통해에서 고정되는 좌표 찾기",
  insight:
    "한 좌표는 같고 다른 좌표만 다른 두 해를 각 식에 대입한다. 대입 결과의 차를 보면 변한 좌표의 계수가 영이며 그 좌표를 자유롭게 정할 수 있음을 알 수 있다.",
  cases: range(1, 16).flatMap((i) =>
    [false, true].map((fixY) => {
      const m = 2 + (i % 3);
      const n = -(2 + (i % 4));
      const fixedKey = fixY ? "y" : "x";
      const variable = fixY ? "x" : "y";
      const fixed = i > 8 ? -i + 5 : i + 1;
      const initial = -(1 + (i % 4));
      const next = 1 + (i % 3);
      const gap = next - initial;
      const pair = (value: number) =>
        fixY ? `(${value},${fixed})` : `(${fixed},${value})`;
      const answer = sharedAnswer(fixedKey, fixed);
      return {
        parameters: { m, n, fixedKey, fixed, initial, next },
        branch: fixY ? "둘째 좌표가 같음" : "첫째 좌표가 같음",
        content: `상수 $a,b,c,d$에 대하여 첫째 식은 $${m}${fixedKey}+a${variable}=c$이고, 둘째 식은 $${n}${fixedKey}+b${variable}=d$이다. 두 식의 공통해로 확인한 순서쌍은 $${pair(initial)}$, $${pair(next)}$이다. 이 두 순서쌍의 좌표를 비교해 $a,b$의 값을 구하고, 두 식을 함께 만족하는 모든 해를 $(x,y)$로 나타내시오.`,
        ...response(
          answer,
          `두 순서쌍에서 $${fixedKey}$의 값은 모두 $${fixed}$이지만 $${variable}$의 값은 서로 다르다. 두 순서쌍이 모두 해이므로 각 식에 어느 순서쌍을 넣어도 같은 우변이 나와야 한다.`,
          mark(
            `첫째 식에 각각 대입하면 $${m * fixed}${signed(initial)}a=c$, $${m * fixed}${signed(next)}a=c$이다. 뒤의 등식에서 앞의 등식을 빼면 $${gap}a=0$이므로 $a=0$이다.`,
            "첫째 식에 두 순서쌍을 바르게 대입하거나, 같은 항을 소거하면 미지수의 계수가 영이어야 함을 설명했다.",
            "첫째 식에 대입한 두 좌변의 값을 같게 놓고 풀어도 된다.",
            "두 공통해에서 변하지 않은 좌표를 곱한 계수가 영이라고 보았다.",
          ),
          mark(
            `둘째 식에서도 $${n * fixed}${signed(initial)}b=d$, $${n * fixed}${signed(next)}b=d$이다. 뒤의 등식에서 앞의 등식을 빼면 $${gap}b=0$이므로 $b=0$이다. $a=b=0$을 넣으면 첫째 식은 $${m}${fixedKey}=${m * fixed}$, 둘째 식은 $${n}${fixedKey}=${n * fixed}$이다. 두 식은 모두 $${fixedKey}=${fixed}$만 요구한다.`,
            "둘째 식에 두 순서쌍을 대입하거나 두 등식의 차로 둘째 계수가 영임을 구했다.",
            "변한 좌표가 곱해진 항만 비교해 둘째 계수를 정해도 된다.",
            "한 식에서만 계수를 구하거나 주어진 두 순서쌍만 해라고 보았다.",
          ),
          `$${variable}$은 어느 식에도 남지 않으므로 어떤 수를 넣어도 두 식을 만족한다. 따라서 해는 무수히 많다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { fixedKey, fixed } = readShared(content);
    return sharedAnswer(fixedKey, fixed);
  },
  methodEvidence(content) {
    const { gap, fixedKey, fixed } = readShared(content);
    return [[`${gap}a=0`], [`${gap}b=0`, `${fixedKey}=${fixed}`]];
  },
};

export const m2BasicSpecialSystems = [lostCondition, twoWitnesses];
