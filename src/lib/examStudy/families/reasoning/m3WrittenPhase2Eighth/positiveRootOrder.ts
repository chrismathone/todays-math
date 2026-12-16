import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

function root(b: number, radicand: number) {
  return `\\frac{-${b}+\\sqrt{${radicand}}}{2}`;
}

function answerFor(
  b: number,
  d: number,
  first: number,
  second: number,
  order: string,
) {
  return `$u=${root(b, first)}$, $v=${root(d, second)}$이고 $${order}$이다.`;
}

function make(b: number, d: number, t: number, offset: number) {
  const k = 2 * t ** 2 + offset;
  const c = 2 * b * t + k;
  const f = 2 * d * t + k;
  const first = b ** 2 + 2 * c;
  const second = d ** 2 + 2 * f;
  const below = offset < 0;
  const order = below ? "u<v" : "u>v";
  const gap = 2 * (d - b);
  const answer = answerFor(b, d, first, second, order);
  return {
    parameters: { b, d, c, f },
    branch: below ? "두 양의 근이 기준보다 작음" : "두 양의 근이 기준보다 큼",
    content: `이차방정식 $2x^2+${2 * b}x-${c}=0$의 양의 근을 $u$, $2x^2+${2 * d}x-${f}=0$의 양의 근을 $v$라 한다. 근의 공식으로 $u$와 $v$를 정확히 구하고, 근삿값 없이 두 수의 대소를 설명하시오.`,
    ...response(
      answer,
      "각 방정식의 양의 근을 구한 뒤, 두 좌변의 값이 같아지는 곳을 이용해 대소를 판단한다.",
      mark(
        `일차항 계수의 절반을 이용한 근의 공식으로 첫째 식의 근은 $\\frac{-${b}\\pm\\sqrt{${first}}}{2}$, 둘째 식의 근은 $\\frac{-${d}\\pm\\sqrt{${second}}}{2}$이다. $${first}>${b}^2$이고 $${second}>${d}^2$이므로 각 식에서 더하는 부호를 취한 근만 양수이다. 따라서 $u=${root(b, first)}$, $v=${root(d, second)}$이다.`,
        "한 식의 양의 근을 정확히 구했으나 다른 식에서는 공식이나 부호를 바르게 적용하지 못했다.",
        "두 방정식에 일반 근의 공식을 써서 분자와 분모를 각각 이로 나누어도 된다.",
        "일차항 계수의 절반을 공식에 넣고 분모에도 다시 이차항 계수의 두 배를 썼다.",
      ),
      mark(
        `첫째 좌변을 $F(x)$, 둘째 좌변을 $G(x)$라 하면 $G(x)-F(x)=${gap}(x-${t})$이다. $F(${t})=${-offset}$이고 $F(u)=0$이다. $F(u)-F(${t})=(u-${t})(2(u+${t})+${2 * b})$에서 두 번째 인수는 양수이다. 따라서 $u-${t}$의 부호는 $F(u)-F(${t})$의 부호와 같으므로 $u${below ? "<" : ">"}${t}$이다.`,
        "두 좌변의 차에서 기준값을 구했으나 첫째 양의 근이 기준값의 어느 쪽에 있는지 증명하지 못했다.",
        `첫째 근의 식에서 $\\sqrt{${first}}$를 $${b + 2 * t}$와 제곱으로 비교해도 된다.`,
        "근호 안의 수만 비교하여 두 양의 근의 대소를 판단했다.",
      ),
      mark(
        `$F(u)=0$이므로 $G(u)=${gap}(u-${t})$이다. 따라서 $G(u)$는 ${below ? "음수" : "양수"}이다. $G(v)=0$이고 $G(u)-G(v)=(u-v)(2(u+v)+${2 * d})$이다. 두 번째 인수는 양수이므로 $u-v$의 부호도 ${below ? "음수" : "양수"}이다. 따라서 $${order}$이다.`,
        "둘째 좌변에 첫째 양의 근을 넣은 값의 부호를 구했으나 그 부호와 두 근의 대소를 연결하지 못했다.",
        "두 근의 정확한 식에서 양변이 양수임을 확인한 뒤 제곱을 이용해 대소를 판단해도 된다.",
        "둘째 좌변에 첫째 양의 근을 넣은 값과 둘째 근을 직접 비교했다.",
      ),
      answer,
    ),
  };
}

export const positiveRootOrder = written({
  id: "reasoning-m3-medium-quadratic-positive-root-order",
  grade: "중3",
  section: "이차방정식의 근의 공식과 응용",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c3", "m3-02-02-c6"],
  title: "근의 공식과 두 좌변의 차로 양의 근 비교하기",
  insight:
    "서로 다른 근호가 있는 양의 근을 근의 공식으로 표현한다. 두 좌변의 차와 양수 범위에서의 식값 차를 이용해 근호의 근삿값 없이 두 근을 정렬한다.",
  cases: [
    [2, 5, 2, -1],
    [2, 5, 2, 1],
    [1, 4, 3, -3],
    [1, 4, 3, 3],
    [3, 7, 2, -3],
    [3, 7, 2, 3],
    [2, 7, 4, -3],
    [2, 7, 4, 5],
  ].map(([b, d, t, offset]) => make(b, d, t, offset)),
  inspect(content) {
    const [linearFirst, c, linearSecond, f] = read(
      content,
      /^이차방정식 \$2x\^2\+(\d+)x-(\d+)=0\$의 양의 근을 \$u\$, \$2x\^2\+(\d+)x-(\d+)=0\$의 양의 근을 \$v\$라 한다\. 근의 공식으로 \$u\$와 \$v\$를 정확히 구하고, 근삿값 없이 두 수의 대소를 설명하시오\.$/,
    ).map(Number);
    const b = linearFirst / 2;
    const d = linearSecond / 2;
    const t = (f - c) / (linearSecond - linearFirst);
    requireCondition(
      Number.isInteger(b) &&
        Number.isInteger(d) &&
        b > 0 &&
        d > b &&
        c > 0 &&
        f <= 100 &&
        Number.isInteger(t) &&
        t > 0,
    );
    const first = b ** 2 + 2 * c;
    const second = d ** 2 + 2 * f;
    // Compare sqrt(second) to sqrt(first) + (d-b). Both are positive.
    const gap = d - b;
    const twiceSquareGap = second - first - gap ** 2;
    const difference = twiceSquareGap ** 2 - 4 * gap ** 2 * first;
    requireCondition(twiceSquareGap > 0 && difference !== 0);
    const order = difference > 0 ? "u<v" : "u>v";
    return proof(
      answerFor(b, d, first, second, order),
      [`$u=${root(b, first)}$`, `$v=${root(d, second)}$`],
      `$G(x)-F(x)=${linearSecond - linearFirst}(x-${t})$`,
      [`$G(u)=${linearSecond - linearFirst}(u-${t})$`, `$${order}$`],
    );
  },
});
