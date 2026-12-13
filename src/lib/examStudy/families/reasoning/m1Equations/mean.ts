import { eulReul, waGwa } from "@/lib/middle/m2Josa";
import { expression } from "../m1Depth/linear";
import { operand } from "../m1Depth/shared";
import { mark, medium, read } from "../m1Medium/shared";
import { fraction, gcd } from "../middle/shared";
import type { ReasoningCase } from "../types";

// Two equations (x+p)/a=(x+q)/b, then (x+r)/c=(x+s)/d.
// In particular, equal roots do not guarantee that their combination
// still has a nonzero coefficient.
const givens = [
  [5, 6, 4, 5, 4, 9, 2, 1],
  [6, 8, 4, 7, 6, 7, 2, 3],
  [4, 7, 6, 10, 2, 5, 3, 10],
  [4, 5, 6, 10, 2, 4, 4, 9],
  [4, 5, 2, 4, 8, 7, 4, 4],
  [2, 1, 4, 7, 2, 7, 3, 10],
  [8, 6, 4, 4, 2, 9, 4, 10],
  [4, 2, 8, 8, 4, 6, 3, 3],
  [3, 7, 2, 6, 2, 6, 6, 10],
  [4, 3, 6, 8, 4, 9, 2, 1],
  [6, 2, 8, 3, 3, 5, 2, 3],
  [6, 7, 8, 9, 6, 4, 2, 2],
  [2, 4, 6, 10, 4, 5, 8, 9],
  [6, 6, 4, 3, 4, 7, 2, 2],
  [5, 8, 3, 4, 3, 2, 6, 6],
  [3, 7, 2, 6, 6, 7, 8, 8],
] as const;

const equation = (a: number, p: number, b: number, q: number) =>
  `$\\frac{x+${p}}{${a}}=\\frac{x+${q}}{${b}}$`;

const conclusion = (target: string, except: boolean, k?: number) => {
  const answer =
    k === undefined
      ? except
        ? "모든 자연수"
        : "없음"
      : except
        ? `$${k}$${eulReul(k)} 제외한 모든 자연수`
        : `$${k}$`;
  return `평균 $${target}$, 가능한 $k$의 값은 ${answer}`;
};

function make([
  a,
  p,
  b,
  q,
  c,
  r,
  d,
  s,
]: (typeof givens)[number]): ReasoningCase {
  const scale = [a, b, c, d].reduce<number>((n, t) => (n / gcd(n, t)) * t, 1);
  const work: string[] = [];
  function simplify(name: string, m: number, u: number, n: number, v: number) {
    const l = scale / m,
      h = scale / n;
    const slope = l - h,
      term = l * u - h * v;
    const root = -term / slope;
    const leftInput = root + u,
      rightInput = root + v;
    work.push(
      `${name} 방정식에서는 $${scale}\\div${m}=${l}$, $${scale}\\div${n}=${h}$이므로 $${l}(x+${u})=${h}(x+${v})$이다. 분배법칙을 쓰면 $${expression([l, 0])}+${l}\\times${u}=${expression([h, 0])}+${h}\\times${v}$, 곧 $${expression([l, l * u])}=${expression([h, h * v])}$이다.`,
      `오른쪽 항을 모두 왼쪽으로 이항하면 $(${l}-${h})x+(${l * u}-${h * v})=0$이므로 $${expression([slope, term])}=0$이다. 따라서 $${expression([slope, 0])}=${-term}$이고 $x=${-term}\\div${operand(slope)}=${root}$이다.`,
      `원래 식에 넣으면 왼쪽은 $\\frac{${root}+${u}}{${m}}=\\frac{${leftInput}}{${m}}$, 오른쪽은 $\\frac{${root}+${v}}{${n}}=\\frac{${rightInput}}{${n}}$이다. 두 분수는 $${leftInput}\\times${n}=${leftInput * n}$, $${rightInput}\\times${m}=${rightInput * m}$이므로 서로 같다.`,
    );
    return { slope, term, root };
  }
  const one = simplify("첫째", a, p, b, q),
    two = simplify("둘째", c, r, d, s);
  const u = one.slope,
    v = two.slope;
  const f = expression([u, one.term]),
    g = expression([v, two.term]);
  const target = (one.root + two.root) / 2;
  const atOne = u * target + one.term,
    atTwo = v * target + two.term;
  work.push(
    `두 해의 평균은 $(${one.root}+${operand(two.root)})\\div2=${2 * target}\\div2=${target}$이다. 두 방정식에서 우변을 왼쪽으로 모두 옮기고 같은 수를 곱해 두었다. 첫째 식의 양변을 $k$배 한 뒤 둘째 식의 양변과 각각 더하면 $k(${f})+(${g})=k\\times0+0=0$이다.`,
    `$x=${target}$을 넣으면 첫 괄호의 값은 $${u}\\times${operand(target)}+${operand(one.term)}=${u * target}+${operand(one.term)}=${atOne}$, 둘째 괄호의 값은 $${v}\\times${operand(target)}+${operand(two.term)}=${v * target}+${operand(two.term)}=${atTwo}$이다.`,
  );
  const equal = one.root === two.root;
  // If both evaluations vanish, the remaining test is whether the new
  // equation lost x. Otherwise solve the actual substitution for k.
  const lhs = equal ? u : atOne;
  const rhs = equal ? -v : -atTwo;
  if (equal) {
    work.push(
      `평균을 넣으면 $k\\times0+0=0$이므로 어느 $k$에서도 참이다. 다만 일차방정식이려면 $x$의 계수 $${expression([u, v]).replace("x", "k")}$가 $0$이면 안 된다. 이 계수가 $0$이면 평균에서 이미 참이므로 상수항도 $0$이고 모든 수에서 참이 된다.`,
    );
  }
  const left = expression([lhs, 0]).replace("x", "k");
  work.push(
    `${equal ? "계수가 사라질 때는" : "평균이 해가 되려면"} $${left}+${operand(-rhs)}=0$이므로 $${left}=${rhs}$이다.`,
  );
  const quotient = rhs / lhs;
  const possible = quotient > 0 && Number.isInteger(quotient);
  if (quotient < 0) {
    work.push(
      `두 수의 부호가 다르므로 $k=${rhs}\\div${operand(lhs)}=-\\frac{${Math.abs(rhs)}}{${Math.abs(lhs)}}$이다. 이 몫은 음수이다. 자연수로는 이 등식이 성립하지 않는다.`,
    );
  } else if (!Number.isInteger(quotient)) {
    const num = Math.abs(rhs),
      den = Math.abs(lhs);
    work.push(
      `$k=${rhs}\\div${operand(lhs)}${rhs < 0 ? `=${num}\\div${den}` : ""}$이다. $${num}=${den}\\times${Math.floor(num / den)}+${num % den}$이므로 자연수인 몫을 얻을 수 없다.`,
    );
  } else {
    work.push(
      `따라서 $k=${rhs}\\div${operand(lhs)}=${quotient}$이다. 이때 $x$의 계수는 $${quotient}\\times${operand(u)}+${operand(v)}=${quotient * u}+${operand(v)}=${quotient * u + v}$이다.`,
    );
    work.push(
      equal
        ? `실제로 상수항도 $${quotient}\\times${operand(one.term)}+${operand(two.term)}=${quotient * one.term}+${operand(two.term)}=0$이다. 따라서 이때는 $0=0$만 남고 나머지 자연수에서는 문자항이 남아 평균만 해가 된다.`
        : `이 계수는 $0$이 아니고 평균을 넣은 값도 $${quotient}\\times${operand(atOne)}+${operand(atTwo)}=${quotient * atOne}+${operand(atTwo)}=0$이다. 따라서 새 등식은 평균을 유일한 해로 갖는 일차방정식이다.`,
    );
  }
  if (!possible)
    work.push(
      equal
        ? "그러므로 모든 자연수에서 문자항이 남고 평균을 대입하면 참이므로 그 해는 평균뿐이다."
        : "그러므로 어떤 자연수를 곱해도 평균을 대입한 식이 거짓이다.",
    );
  const answer = conclusion(
    String(target),
    equal,
    possible ? quotient : undefined,
  );
  return {
    parameters: { a, p, b, q, c, r, d, s },
    branch: equal
      ? possible
        ? "한 자연수에서 항등식"
        : "항상 같은 해"
      : possible
        ? "한 자연수에서 성립"
        : quotient < 0
          ? "부호가 어긋남"
          : "나누어떨어지지 않음",
    content: `두 방정식 ${equation(a, p, b, q)}, ${equation(c, r, d, s)}의 해의 평균을 구하시오. 첫째 방정식의 양변에 자연수 $k$를 곱한 뒤 둘째 방정식과 좌변끼리, 우변끼리 더한다. 새 등식이 그 평균을 해로 갖는 일차방정식이 되도록 하는 $k$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 방정식을 따로 풀 때에는 각각 다른 수를 곱해도 되지만, 두 식을 더할 때 곱한 수가 다르면 원래의 덧셈과 달라질 수 있다. 네 분모의 공배수 $${scale}$을 두 방정식의 양변에 똑같이 곱하면 새 등식 전체에 $${scale}$을 곱한 것과 같다.`,
      ...work,
      `따라서 답은 ‘${answer}’이다.`,
    ],
    methods: [
      mark(
        `분모를 없앤 두 식의 해 $${one.root}$, $${two.root}$를 구해 평균 $${target}$을 얻었다.`,
        `첫째 식에서 $${f}=0$을 얻었다.`,
        `각 식에서 양변의 분모를 서로 바꾸어 분자에 곱했다. $${b}(x+${p})=${a}(x+${q})$${waGwa(q)} $${d}(x+${r})=${c}(x+${s})$의 해를 구하고 평균을 계산했다.`,
        `첫째 식에서 $${scale}$을 분자에 곱하고도 분모 $${a}$로 나누지 않았다.`,
      ),
      mark(
        `두 식에 공통으로 $${scale}$을 곱하고 $x=${target}$에서 두 괄호의 값이 $${atOne}$, $${atTwo}$임을 구했다.`,
        `분모를 없앤 두 식을 $k(${f})+(${g})=0$으로 합쳤다.`,
        `원래 두 방정식에서 $x=${target}$을 대입한 뒤 각각 좌변에서 우변을 뺐다. 첫째 차의 $k$배와 둘째 차의 합이 $0$인지 확인했다.`,
        `분모를 없앤 후 둘째 식까지 $k$배 하여 두 괄호의 합 전체에 $k$를 곱했다.`,
      ),
      mark(
        `$${left}=${rhs}$가 ${equal ? "문자항이 없어지는 조건" : "평균을 대입했을 때 참이 되는 조건"}임을 이용하여 ${answer}임을 보였다.`,
        `새 등식에서 $x$의 계수가 $${expression([u, v]).replace("x", "k")}$임을 구했다.`,
        `새 등식의 양변을 정리한 뒤 $x$의 계수가 $0$인지 먼저 조사하고, 남는 경우 그 계수에 $${target}$을 곱한 값이 상수항의 부호를 바꾼 값과 같은지 확인했다.`,
        equal
          ? `평균 $${target}$을 넣으면 참이므로 $x$의 계수에 관계없이 무조건 일차방정식이라고 했다.`
          : `$${left}=${rhs}$에서 부호를 한쪽만 바꾸어 $k=${-rhs}\\div${operand(lhs)}$라고 했다.`,
      ),
    ],
  };
}

export const mean = medium({
  id: "reasoning-m1-equations-mean",
  section: "일차방정식의 풀이",
  title: "두 방정식에서 얻은 등식",
  insight:
    "두 식에 어떤 수를 곱했는지가 더한 결과에 영향을 준다. 평균을 넣은 등식이 참이 되는 조건과 문자항이 끝까지 남는 조건을 구별해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [p, a, q, b, r, c, s, d] = read(
      content,
      figure,
      /^두 방정식 \$\\frac\{x\+([1-9]\d?)\}\{([2-9])\}=\\frac\{x\+([1-9]\d?)\}\{([2-9])\}\$, \$\\frac\{x\+([1-9]\d?)\}\{([2-9])\}=\\frac\{x\+([1-9]\d?)\}\{([2-9])\}\$의 해의 평균을 구하시오\. 첫째 방정식의 양변에 자연수 \$k\$를 곱한 뒤 둘째 방정식과 좌변끼리, 우변끼리 더한다\. 새 등식이 그 평균을 해로 갖는 일차방정식이 되도록 하는 \$k\$를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (a === b || c === d)
      throw Error("처음 방정식의 해가 하나씩이어야 합니다.");
    // At the midpoint of two distinct roots the signed displacements
    // from the roots cancel. The two original coefficients must match
    // after weighting. For equal roots only the opposite ratio is forbidden.
    const t = (b - a) * c * d,
      u = (d - c) * a * b;
    const h = (a * q - b * p) * (d - c),
      j = (c * s - d * r) * (b - a);
    const divisor = 2 * (b - a) * (d - c);
    const average = fraction((h + j) * Math.sign(divisor), Math.abs(divisor));
    const match = (h === j ? -u : u) / t;
    return conclusion(
      average,
      h === j,
      match > 0 && Number.isInteger(match) ? match : undefined,
    );
  },
});
