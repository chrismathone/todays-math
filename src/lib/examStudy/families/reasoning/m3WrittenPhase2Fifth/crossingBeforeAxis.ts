import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { coefficient, signed } from "../m3Reach/shared";

function answerFor(lo: number, hi: number) {
  return `가능한 범위는 $${lo}<k<${hi}$이다.`;
}

function make(a: number, p: number, otherA: number, c: number) {
  const b = -2 * a * p;
  const difference = a - otherA;
  const edge = b + difference * p;
  const answer = answerFor(Math.min(b, edge), Math.max(b, edge));
  const axisForm = `$f(x)=${a}(x-${p})^2${signed(c - a * p ** 2)}$`;
  const secondX = `$x=\\frac{k${signed(-b)}}{${difference}}$`;
  return {
    parameters: { a, b, otherA, c },
    branch:
      difference > 0
        ? "매개변수가 커지면 교점이 오른쪽으로 이동"
        : "매개변수가 커지면 교점이 왼쪽으로 이동",
    content: `이차함수 $f(x)=${a}x^2${b}x+${c}$와 $g(x)=${otherA}x^2+kx+${c}$의 그래프는 $y$축 위에서 만난다. 두 그래프의 또 다른 교점이 $y$축과 $y=f(x)$의 대칭축 사이에 놓이도록 하는 실수 $k$의 범위를 구하시오. 두 축 위의 점은 포함하지 않으며 범위의 양 끝이 제외되는 이유를 설명하시오.`,
    ...response(
      answer,
      `두 함수에 $x=0$을 대입하면 공통인 $y$절편이 $${c}$임을 확인할 수 있다.`,
      mark(
        `완전제곱식으로 바꾸면 ${axisForm}이므로 대칭축은 $x=${p}$이다. 따라서 다른 교점의 $x$좌표는 $0<x<${p}$를 만족해야 한다.`,
        "대칭축을 바르게 구했으나 두 축 사이에 있는 교점의 가로 좌표 범위를 쓰지 못했다.",
        "이차항과 일차항을 묶어 괄호 안을 완전제곱으로 고치는 데 필요한 수에서 바로 축을 읽어도 된다.",
        "$y$절편이나 꼭짓점의 높이를 축의 가로 좌표로 썼다.",
      ),
      "두 축 사이에 있는 교점은 가로 좌표가 양수이므로 처음 확인한 교점과 서로 다르다.",
      mark(
        `두 그래프가 만나는 점에서는 $f(x)-g(x)=0$이다. 상수항이 사라진 식을 $x$로 묶으면 $x(${coefficient(difference)}x${b}-k)=0$이다. $x=0$은 이미 주어진 교점이므로 다른 교점이 있다면 가로 좌표는 ${secondX}이다.`,
        "두 함수의 차에서 상수항이 없어짐을 보였으나 영이 아닌 교점의 가로 좌표를 구하지 못했다.",
        "영이 아닌 교점에서만 양변을 $x$로 나누어 $k$와 $x$의 일차 관계를 구해도 된다.",
        "$x$인수를 나누면서 원래 두 그래프가 $y$축 위에서 만나는 사실까지 부정했다.",
      ),
      mark(
        `구한 가로 좌표를 $0<x<${p}$에 대입하고 각 변에 $${difference}$를 곱한다.${difference < 0 ? " 음수를 곱하므로 부등호 방향을 바꾼다." : " 양수를 곱하므로 부등호 방향은 유지된다."} ${answer} $k=${b}$이면 다른 후보의 가로 좌표가 $0$으로 겹치고, $k=${edge}$이면 교점이 $x=${p}$ 위에 놓인다.`,
        "교점의 가로 좌표를 부등식에 넣거나 양 끝의 $k$를 구했으나 범위나 양 끝 제외의 근거를 완성하지 못했다.",
        "가로 좌표와 $k$의 일차 관계에서 두 축에 해당하는 $k$를 구한 후 그 사이의 값만 남겨도 된다.",
        "교점이 축 위에 놓이는 경우까지 범위에 포함했다.",
      ),
    ),
  };
}

export const crossingBeforeAxis = written({
  id: "reasoning-m3-lower-general-quadratic-crossing-before-axis",
  grade: "중3",
  section: "이차함수 y=ax^2+bx+c의 그래프",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c3", "m2-02-01-c8", "m2-02-01-c9"],
  title: "이미 아는 교점을 빼고 두 축 사이의 다른 교점 제한하기",
  insight:
    "일반형에서 첫 포물선의 대칭축을 구하고, 두 식의 차에서 이미 아는 교점을 나타내는 인수를 분리한다. 남은 교점의 가로 좌표를 축 사이의 범위에 맞춘다.",
  cases: [
    [2, 3, 4, 5],
    [4, 2, 2, 7],
    [3, 5, 5, 6],
    [5, 3, 2, 11],
    [3, 4, 6, 10],
    [6, 3, 2, 9],
    [2, 7, 3, 8],
    [5, 6, 4, 12],
  ].map(([a, p, otherA, c]) => make(a, p, otherA, c)),
  inspect(content) {
    const [a, b, c, otherA, otherC] = read(
      content,
      /^이차함수 \$f\(x\)=(\d+)x\^2(-\d+)x\+(\d+)\$(?:와|과) \$g\(x\)=(\d+)x\^2\+kx\+(\d+)\$의 그래프는 \$y\$축 위에서 만난다\. 두 그래프의 또 다른 교점이 \$y\$축과 \$y=f\(x\)\$의 대칭축 사이에 놓이도록 하는 실수 \$k\$의 범위를 구하시오\. 두 축 위의 점은 포함하지 않으며 범위의 양 끝이 제외되는 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(a !== otherA && c === otherC && b % (2 * a) === 0);
    const p = -b / (2 * a);
    const edge = (a - otherA) * p + b;
    return proof(
      answerFor(Math.min(b, edge), Math.max(b, edge)),
      `$0<x<${p}$`,
      `$x=\\frac{k${signed(-b)}}{${a - otherA}}$`,
      [`$k=${b}$`, `$k=${edge}$`],
    );
  },
});
