import {
  mark,
  only,
  read,
  requireCondition,
  variants,
  written,
} from "./shared";

const square = written({
  id: "reasoning-m3-foundation-square",
  grade: "중3",
  section: "다항식의 곱셈",
  title: "두 항의 제곱에서 사라진 항 찾기",
  difficulty: "기본",
  insight:
    "같은 두 식을 곱하며 생기는 두 곱을 구별하고 한 값의 대입으로 잘못된 전개를 반박한다.",
  cases: variants((i, minus) => {
    const a = 2 + i,
      sign = minus ? "-" : "+",
      k = minus ? -a : a;
    const binomial = `(x${sign}${a})`;
    const expansion = `$${binomial}^2=x^2${sign}${a}x${sign}${a}x+${a * a}$`;
    const cross = `$${k}x${sign}${a}x=${2 * k}x$`;
    const answer = `$x^2${sign}${2 * a}x+${a * a}$`;
    const left = `$(1${sign}${a})^2=${(1 + k) ** 2}$`,
      right = `$1+${a * a}=${1 + a * a}$`;
    return {
      parameters: { k },
      branch: minus ? "difference" : "sum",
      content: `어떤 학생이 $${binomial}^2=x^2+${a * a}$이라고 썼다. 왼쪽을 같은 두 식의 곱으로 보고 분배법칙을 써서 빠진 항이 생기는 과정을 설명하시오. 바르게 전개한 식을 쓰고, $x=1$을 대입하여 학생의 식이 모든 $x$에서 성립한다는 주장을 반박하시오.`,
      answer,
      steps: [
        `같은 식을 두 번 곱하면 $${binomial}^2=${binomial}${binomial}$이다.`,
        `앞 괄호의 각 항을 뒤 괄호의 두 항에 각각 곱하면 ${expansion}이다.`,
        `학생이 빠뜨린 두 곱을 모으면 ${cross}이다. 이 항을 넣은 바른 전개식은 ${answer}이다.`,
        `$x=1$일 때 처음 식의 값은 ${left}이고 학생이 쓴 오른쪽의 값은 ${right}이다.`,
        "같은 값을 넣었을 때 두 결과가 다르다. 한 번이라도 값이 다르면 모든 수에서 성립하는 등식일 수 없다.",
      ],
      methods: [
        mark(
          `분배법칙으로 ${expansion}을 보이고 빠진 두 곱을 ${cross}로 모았다.`,
          "분배법칙에 따른 두 곱 중 하나를 찾거나 빠진 일차항만 구했다.",
          "곱셈 표의 네 칸을 채워 두 곱이 생기는 위치를 보여도 된다.",
          "두 항의 제곱만 썼다.",
        ),
        mark(
          `같은 수를 대입한 ${left}, ${right}을 비교해 반례 하나로 충분한 까닭을 밝혔다.`,
          "양쪽의 값을 모두 구했으나 반례의 뜻을 빠뜨렸거나 한쪽 값만 옳다.",
          "지정한 값에서 두 식의 차가 영이 아님을 보여도 된다.",
          "한 점에서 같으면 항상 같다고 보았다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [s, n, constant] = read(
      content,
      /^어떤 학생이 \$\(x([+-])(\d)\)\^2=x\^2\+(\d{1,2})\$이라고 썼다\. 왼쪽을 같은 두 식의 곱으로 보고 분배법칙을 써서 빠진 항이 생기는 과정을 설명하시오\. 바르게 전개한 식을 쓰고, \$x=1\$을 대입하여 학생의 식이 모든 \$x\$에서 성립한다는 주장을 반박하시오\.$/,
    );
    const v = s === "-" ? -Number(n) : Number(n);
    const at = (x: number) => (x + v) ** 2;
    const linear = (at(1) - at(-1)) / 2;
    requireCondition(
      v !== 0 && at(0) === +constant && at(1) !== 1 + Number(constant),
    );
    return {
      answer: `$x^2${s}${Math.abs(linear)}x+${at(0)}$`,
      methods: [
        [
          `$(x${s}${n})^2=x^2${s}${n}x${s}${n}x+${at(0)}$`,
          `$${v}x${s}${n}x=${linear}x$`,
        ],
        [`$(1${s}${n})^2=${at(1)}$`, `$1+${constant}=${1 + Number(constant)}$`],
      ],
    };
  },
});

const division = written({
  id: "reasoning-m3-foundation-division",
  grade: "중3",
  section: "이차방정식의 풀이",
  title: "공통인 식으로 나누면 언제 해가 빠질까",
  difficulty: "응용",
  insight:
    "영이 될 수 있는 인수로 나눈 절차와 실제 해의 누락 여부를 분리하여 판단한다.",
  cases: variants((i, repeated) => {
    const a = 2 + i,
      b = 3 + (i % 4),
      r = repeated ? a : a + 2,
      k = r + b;
    const reduction = `$${k}-${b}=${r}$`;
    const factor = `$(x-${a})(x-${r})=0$`;
    const zero = `$${a}-${a}=0$`;
    const conclusion = repeated
      ? `$x=${a}$ (중근), 빠진 해는 없다.`
      : `$x=${a}, ${r}$, 빠진 해는 $x=${a}$이다.`;
    return {
      parameters: { a, b, k },
      branch: repeated ? "double" : "lost",
      content: `방정식 $(x-${a})(x+${b})=${k}(x-${a})$에서 한 학생이 양변을 $x-${a}$로 나누고 $x=${r}$만 해라고 하였다. 이 나눗셈이 항상 가능한지 설명하시오. 인수분해로 모든 해를 구하고, 학생의 답에 실제로 빠진 해가 있는지 판단하여 원래 식으로 확인하시오.`,
      answer: conclusion,
      steps: [
        `$x=${a}$이면 ${zero}이므로 양변을 $x-${a}$로 나눌 수 없다. 이 경우를 따로 확인해야 한다.`,
        `오른쪽을 왼쪽으로 이항하면 $(x-${a})(x+${b})-${k}(x-${a})=0$이다. 공통인 인수 $x-${a}$로 묶으면 $(x-${a})(x+${b}-${k})=0$이다.`,
        `${reduction}이므로 둘째 인수는 $x-${r}$이다. 따라서 ${factor}이다.`,
        repeated
          ? `두 인수가 같으므로 $(x-${a})^2=0$이다. 제곱해서 영이 되는 수는 영뿐이므로 $x-${a}=0$에서 $x=${a}$이 중근이다.`
          : `두 수의 곱이 영이면 적어도 하나가 영이므로 $x=${a}$ 또는 $x=${r}$이다.`,
        `원래 식에 $x=${a}$을 넣으면 양변 모두 $0$이다.`,
        repeated
          ? "학생은 나눌 수 없는 경우를 확인하지 않았지만 답에는 빠진 해가 없다."
          : `$x=${r}$을 넣어도 왼쪽은 $${r - a}\\times${r + b}=${(r - a) * (r + b)}$, 오른쪽은 $${k}\\times${r - a}=${k * (r - a)}$이다. 학생의 답에는 $x=${a}$이 빠졌다.`,
      ],
      methods: [
        mark(
          `${zero}인 경우를 찾아 영으로 나눌 수 없고 원래 식의 양변은 모두 $0$임을 보였다.`,
          "나눗셈의 제한 또는 원래 식에서 양변이 영인 사실만 확인했다.",
          "영인 경우를 먼저 대입하여 해로 따로 남겨도 된다.",
          "문자가 든 같은 식은 항상 지울 수 있다고 했다.",
        ),
        mark(
          `${reduction}과 ${factor}으로 ${repeated ? "중근이므로 빠진 해가 없음" : "두 해가 다름"}을 설명하고 나머지 확인까지 마쳤다.`,
          "인수분해 또는 서로 다른 해의 판정 중 하나만 맞거나 대입 확인이 빠졌다.",
          "두 인수 중 어느 것이 영인지 나누어 확인해도 된다.",
          "중근과 서로 다른 두 해를 구별하지 않았다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [a, b, k, again, divisor, report] = read(
      content,
      /^방정식 \$\(x-(\d)\)\(x\+(\d)\)=(\d{1,2})\(x-(\d)\)\$에서 한 학생이 양변을 \$x-(\d)\$(?:으)?로 나누고 \$x=(\d{1,2})\$만 해라고 하였다\. 이 나눗셈이 항상 가능한지 설명하시오\. 인수분해로 모든 해를 구하고, 학생의 답에 실제로 빠진 해가 있는지 판단하여 원래 식으로 확인하시오\.$/,
    ).map(Number);
    requireCondition(a === again && a === divisor && report + b === k);
    // Recover the roots from the expanded coefficients by completing the square.
    const linear = b - a - k,
      constant = a * k - a * b;
    const half = -linear / 2,
      offset = Math.sqrt(half * half - constant);
    const roots = [...new Set([half - offset, half + offset])];
    requireCondition(
      roots.every((x) => (x - a) * (x + b) === k * (x - a)) &&
        roots.includes(report) &&
        roots[0] === a,
    );
    return {
      answer:
        roots.length === 1
          ? `$x=${roots[0]}$ (중근), 빠진 해는 없다.`
          : `$x=${roots.join(", ")}$, 빠진 해는 $x=${roots[0]}$이다.`,
      methods: [
        [`$${divisor}-${divisor}=0$`],
        [`$${k}-${b}=${report}$`, `$(x-${roots[0]})(x-${roots.at(-1)})=0$`],
      ],
    };
  },
});

const axis = written({
  id: "reasoning-m3-foundation-axis",
  grade: "중3",
  section: "이차함수와 그래프",
  title: "같은 높이의 두 점으로 축을 찾아 한쪽 해 고르기",
  difficulty: "심화하",
  insight:
    "서로 다른 두 입력의 함숫값이 같은 이유로 대칭축을 복원하고 축의 어느 쪽인지로 두 후보를 가른다.",
  cases: variants((i, right) => {
    const p = 5 + i,
      a = (right === (i % 2 === 0) ? 1 : -1) * (2 + (i % 3)),
      q = 2 + i,
      step = 2 + (i % 2),
      dist = step + 2;
    const u = p - step,
      v = p + step,
      y = q + a * step * step,
      target = q + a * dist * dist;
    const mid = `$p=(${u}+${v})\\div2=${p}$`;
    const scale = `$a=\\frac{${y}-${q}}{${step ** 2}}=${a}$`;
    const formula = `$y=${a}(x-${p})^2+${q}$`;
    const roots = `$x=${p}-${dist}=${p - dist}$, $x=${p}+${dist}=${p + dist}$`;
    const result = right ? p + dist : p - dist;
    return {
      parameters: { u, v, y, q, target, right },
      branch: right ? "right" : "left",
      content: `이차함수 $y=a(x-p)^2+${q}$의 그래프가 두 점 $(${u},${y})$, $(${v},${y})$을 지난다. 두 점을 이용해 대칭축을 찾는 이유와 $a$를 구하는 과정을 쓰시오. $y=${target}$인 두 점의 $x$좌표를 모두 구하고 그중 축의 ${right ? "오른쪽" : "왼쪽"}에 있는 값을 근거와 함께 고르시오.`,
      answer: `축 $x=${p}$, $a=${a}$, 두 값 $${p - dist}$, $${p + dist}$ 중 $x=${result}$`,
      steps: [
        `$a$가 영이 아니므로 두 점의 함숫값이 같으면 $(${u}-p)^2=(${v}-p)^2$이다.`,
        `$${u}$와 $${v}$가 달라 제곱하기 전의 두 값은 부호가 반대이다. $${u}-p=-(${v}-p)$에서 $2p=${u}+${v}$, 즉 ${mid}이므로 축은 $x=${p}$이다.`,
        `두 번째 점을 대입하면 $${y}=a(${v}-${p})^2+${q}$이다. $${v}-${p}=${step}$이므로 ${scale}이고 식은 ${formula}이다.`,
        `$y=${target}$을 넣고 양변에서 $${q}$을 뺀 뒤 $${a}$로 나누면 $(x-${p})^2=\\frac{${target}-${q}}{${a}}=${dist * dist}$이다.`,
        `제곱해서 $${dist * dist}$이 되는 수는 $-${dist}$와 $${dist}$이므로 ${roots}이다.`,
        `축의 ${right ? "오른쪽" : "왼쪽"}에서는 $x${right ? ">" : "<"}${p}$이므로 $x=${result}$을 고른다.`,
      ],
      methods: [
        mark(
          `같은 함숫값과 서로 다른 두 입력으로 부호가 반대임을 밝혀 ${mid}을 구했다.`,
          "축이 두 입력의 가운데임을 알았지만 근거나 계산이 빠졌다.",
          "포물선의 대칭을 이용해 두 점이 축을 기준으로 서로 대응함을 설명해도 된다.",
          "함숫값이 같은 두 점 중 한 점을 꼭짓점으로 보았다.",
        ),
        mark(
          `점을 대입하고 ${scale}을 구해 ${formula}을 세웠다.`,
          "점을 대입한 식은 맞으나 계수를 끝까지 구하지 못했다.",
          "첫 번째 점을 대입해도 된다.",
          "제곱한 값으로 나누지 않았다.",
        ),
        mark(
          `${roots}을 모두 구하고 $x${right ? ">" : "<"}${p}$로 한쪽을 골랐다.`,
          "제곱식을 바르게 얻거나 한 후보를 근거와 함께 구했다.",
          "같은 함숫값의 다른 한 점을 축을 기준으로 찾아도 된다.",
          "제곱근 중 양수만 생각했다.",
        ),
      ],
    };
  }),
  inspect(content) {
    const [z, x1, y1, x2, y2, t, side] = read(
      content,
      /^이차함수 \$y=a\(x-p\)\^2\+(\d)\$의 그래프가 두 점 \$\((\d+),(-?\d+)\)\$, \$\((\d+),(-?\d+)\)\$(?:을|를) 지난다\. 두 점을 이용해 대칭축을 찾는 이유와 \$a\$(?:을|를) 구하는 과정을 쓰시오\. \$y=(-?\d+)\$인 두 점의 \$x\$좌표를 모두 구하고 그중 축의 (오른쪽|왼쪽)에 있는 값을 근거와 함께 고르시오\.$/,
    );
    const values = Array.from({ length: 61 }, (_, i) => i - 30);
    const at = (x: number, p: number, a: number) =>
      a * (x - p) * (x - p) + Number(z);
    requireCondition(+x1 < +x2 && y1 === y2);
    const [p, a] = only(
      values.flatMap((h) =>
        values
          .filter(
            (k) => k !== 0 && at(+x1, h, k) === +y1 && at(+x2, h, k) === +y2,
          )
          .map((k) => [h, k]),
      ),
    );
    const roots = values.filter((x) => at(x, p, a) === +t);
    requireCondition(roots.length === 2);
    const picked = only(
      roots.filter((x) => (side === "오른쪽" ? x > p : x < p)),
    );
    return {
      answer: `축 $x=${p}$, $a=${a}$, 두 값 $${roots[0]}$, $${roots[1]}$ 중 $x=${picked}$`,
      methods: [
        [`$p=(${x1}+${x2})\\div2=${p}$`],
        [
          `$a=\\frac{${y2}-${z}}{${(+x2 - p) ** 2}}=${a}$`,
          `$y=${a}(x-${p})^2+${z}$`,
        ],
        [
          `$x=${p}-${p - roots[0]}=${roots[0]}$`,
          `$x=${p}+${roots[1] - p}=${roots[1]}$`,
          `$x${picked > p ? ">" : "<"}${p}$`,
        ],
      ],
    };
  },
});
export const m3Foundations = [square, division, axis];
