import { eulReul, iGa, waGwa } from "@/lib/middle/m2Josa";
import { read, root, times } from "../m3Depth/shared";
import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { radicals } from "./shared";

// Width, height and perimeter increase are each coefficient × √radicand.
// Radicand 1 denotes a printed integer. The last given is the contact rule.
const givens = [
  [6, 1, 1, 28, 8, 7, true],
  [4, 1, 1, 48, 12, 3, false],
  [6, 1, 4, 3, 8, 3, true],
  [4, 1, 5, 2, 12, 2, false],
  [7, 1, 2, 3, 8, 1, true],
  [8, 1, 4, 2, 36, 1, false],
  [6, 1, 1, 32, 16, 1, true],
  [12, 1, 1, 32, 36, 1, false],
  [1, 48, 2, 5, 8, 3, true],
  [1, 32, 5, 3, 12, 3, false],
  [1, 63, 1, 8, 4, 7, true],
  [1, 32, 1, 48, 24, 3, false],
] as const;

function term(c: number, d: number) {
  return d === 1 ? String(c) : times(c, root(d));
}

function simplify(coef: number, inside: number) {
  let factor = Math.floor(Math.sqrt(inside));
  while (inside % (factor * factor)) factor--;
  const a = coef * factor,
    d = inside / (factor * factor);
  return {
    a,
    d,
    txt: term(a, d),
    square: a * a * d,
    work:
      factor === 1
        ? ""
        : `$${root(inside)}=${root(`${factor}^2\\times ${d}`)}=${term(factor, d)}$이다. `,
  };
}

function make([
  w,
  u,
  h,
  v,
  k,
  t,
  whole,
]: (typeof givens)[number]): ReasoningCase {
  const width = term(w, u),
    height = term(h, v),
    gain = term(k, t);
  const first = simplify(w, u),
    second = simplify(h, v);
  const f = whole ? 2 : 1,
    c = 4 - f;
  const loss = times(f, "y");
  const base = first.d * second.d,
    coeff = first.a * second.a;
  const original = term(coeff, base);
  const candidate = term(k / c, t),
    trialSquare = (k / c) ** 2 * t;
  function attach(name: string, { a, d, txt, square }: typeof first) {
    const cmp = trialSquare > square ? ">" : trialSquare < square ? "<" : "=";
    const longer = trialSquare > square;
    const mixed = longer && d !== t;
    const amount = term(f * a, d);
    const i = longer ? (k + (mixed ? 0 : f * a)) / 4 : k / c;
    const j = mixed ? (f * a) / 4 : 0;
    const left = term(i, t),
      right = term(j, d);
    const x = mixed ? `${left}+${right}` : left;
    const rational = i * i * t + j * j * d;
    const cross = 2 * i * j;
    const area = `${rational}+${term(coeff + cross, base)}`;
    const compare = `${name}에 붙이면 $y=${txt}$이다. $${trialSquare}${cmp}${square}=y^2$이므로`;
    const fit = longer
      ? `${compare} $x>y$인 경우이다. $4x=${gain}+${amount}$에서 각 항을 $4$로 나누면 $x=${x}$이다.`
      : `${compare} $x${cmp} y$인 경우이다. $x=${candidate}$${eulReul(t === 1 ? k / c : t)} 대입하면 둘레는 $${c}\\times ${candidate}=${gain}$만큼 늘어난다.`;
    const squareStep = mixed
      ? `분배법칙으로 $x^2=(${left})^2+2(${left})(${right})+(${right})^2$이다. 두 항의 제곱은 각각 $${i * i * t}$, $${j * j * d}$이고 두 항의 곱은 $${term(i * j, base)}$이다. 따라서 $x^2=${rational}+${term(cross, base)}$이다.`
      : `정사각형의 넓이는 $x^2=(${x})^2=${rational}$이다.`;
    const verify = longer
      ? `$4x=${mixed ? `${term(4 * i, t)}+${term(4 * j, d)}` : term(4 * i, t)}$에서 $${loss}=${amount}$${eulReul(d === 1 ? f * a : d)} 빼면 실제로 $${gain}$${iGa(t === 1 ? k : t)} 남는다. `
      : "";
    return {
      area,
      x,
      longer,
      mixed,
      steps: [
        fit,
        `${verify}${squareStep} 직사각형의 넓이 $${original}$${eulReul(base)} 더하면 $${area}$이다.`,
      ],
    };
  }
  const along = attach("가로", first),
    across = attach("세로", second);
  const mix = along.mixed ? along : across;
  const answer = `가로에 붙일 때 $${along.area}$, 세로에 붙일 때 $${across.area}$`;
  return {
    parameters: { w, u, h, v, k, t, whole },
    branch:
      along.longer && across.longer
        ? "어느 쪽에 붙여도 정사각형의 변이 더 김"
        : first.square === trialSquare || second.square === trialSquare
          ? "한쪽에 붙이면 두 변의 길이가 같음"
          : "붙이는 방향에 따라 짧은 쪽이 바뀜",
    content: `가로와 세로가 각각 $${width}$, $${height}$인 직사각형의 바깥에 정사각형을 붙였다. 맞닿은 길이는 두 변 중 짧은 쪽 길이의 ${whole ? "전부" : "절반"}이고, 둘레는 처음보다 $${gain}$만큼 늘었다. 두 변의 길이가 같으면 그 길이를 기준으로 한다. 가로와 세로에 붙인 경우의 전체 넓이를 각각 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `정사각형의 한 변을 $x$, 맞댄 직사각형의 변의 길이를 $y$라 한다. 맞닿은 부분은 두 도형의 둘레에서 한 번씩 빠지므로 둘레가 늘어난 길이는 $4x$에서 맞닿은 길이의 두 배를 뺀 값이다.`,
      `$x\\le y$이면 맞닿은 길이는 $${whole ? "x" : "\\frac{x}{2}"}$이므로 $4x-${times(f, "x")}=${c}x$이다. 따라서 $${c}x=${gain}$에서 $x=${candidate}$이고 이 값의 제곱은 $${trialSquare}$이다.`,
      `$x>y$이면 맞닿은 길이는 $${whole ? "y" : "\\frac{y}{2}"}$이므로 $4x-${loss}=${gain}$이다. 양변에서 $${c}y$를 빼면 $4(x-y)=${gain}-${c}y$이다. 이 차가 양수일 조건은 $${candidate}>y$이다.`,
      `따라서 $${candidate}$${waGwa(t === 1 ? k / c : t)} $y$를 각각 제곱해 비교하면 어느 식을 쓸지 정해진다. ${first.work}${second.work}직사각형의 넓이는 $${first.txt}\\times ${second.txt}=${first.d === 1 ? "" : `${first.a * second.a}${root(`${first.d}\\times ${second.d}`)}=`}${original}$이다.`,
      ...along.steps,
      ...across.steps,
      whole
        ? "두 도형을 맞댄 변의 양쪽에 두고 두 변의 한쪽 끝을 맞추면 짧은 쪽 전체가 맞닿는다. 구한 두 배치 모두 가능하다."
        : "두 도형을 맞댄 변의 양쪽에 두고 긴 쪽의 끝이 짧은 쪽의 중점에 오게 밀면 짧은 쪽의 절반만 맞닿는다. 길이가 같아도 이렇게 붙일 수 있다.",
      `마주 보는 두 변의 길이는 같아 다른 넓이는 나오지 않는다. 따라서 전체 넓이는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `접한 길이를 두 번 빼서 $${c}x=${gain}$ 또는 $4x-${loss}=${gain}$${eulReul(t === 1 ? k : t)} 얻었다.`,
        partial: `둘레가 $${gain}$만큼 늘 때 두 도형에서 맞닿은 부분은 빼야 함을 설명했다.`,
        alternative: `정사각형의 노출된 부분에서 직사각형이 잃은 부분을 빼서 증가량 $${gain}$${eulReul(t === 1 ? k : t)} 나타냈다.`,
        error: `정사각형의 둘레 $4x$가 그대로 $${gain}$${waGwa(t === 1 ? k : t)} 같다고 보았다.`,
      },
      {
        full: `$${trialSquare}$와 $${first.square}$, $${second.square}$를 비교해 두 방향의 한 변을 모두 결정했다.`,
        partial: `$x\\le y$일 때의 후보 $${candidate}$${eulReul(t === 1 ? k / c : t)} 구했다.`,
        alternative: `$y=${first.txt}$, $y=${second.txt}$에서 두 식을 각각 풀어 짧은 쪽이 가정과 맞는 값만 골랐다.`,
        error: `$y^2=${Math.min(first.square, second.square)}$인 경우에도 $x=${candidate}$${eulReul(t === 1 ? k / c : t)} 썼다.`,
      },
      {
        full: `$x=${mix.x}$일 때 두 항의 곱을 두 번 더하고 원래 넓이 $${original}$까지 더해 두 넓이를 확인했다.`,
        partial: `직사각형의 넓이 $${original}$${eulReul(base)} 구했다.`,
        alternative: `한 변이 $${mix.x}$인 정사각형을 작은 정사각형 둘과 같은 크기의 직사각형 둘로 나누었다.`,
        error: `$(${mix.x})^2$에서 두 항을 각각 제곱한 값만 더했다.`,
      },
    ],
  };
}

// Independent area arithmetic. A term [p, n, q] means p√n/q.
// Collect just the terms that can be simplified to a common radical.
function sumTerms(terms: number[][]) {
  const result = new Map<number, [number, number]>();
  for (const [p, n, q] of terms) {
    let rest = n,
      num = p;
    for (let i = 2; i * i <= rest; i++)
      while (rest % (i * i) === 0) {
        rest /= i * i;
        num *= i;
      }
    const [a, b] = result.get(rest) ?? [0, 1];
    result.set(rest, [a * q + b * num, b * q]);
  }
  return [...result]
    .sort(([a], [b]) => a - b)
    .map(([d, [a, b]]) => {
      if (d === 1) return fraction(a, b);
      if (a % b === 0) return term(a / b, d);
      return fraction(a, b) + root(d);
    })
    .join("+");
}

export const joinedSquare = radicals({
  id: "reasoning-m3-joined-square",
  difficulty: "심화중",
  title: "맞닿은 변과 늘어난 둘레로 두 도형의 넓이 복원하기",
  insight:
    "맞닿은 부분이 둘레에서 두 번 빠진다. 어느 변이 더 짧은지에 따라 정사각형의 한 변을 다시 구한 뒤 근호가 섞인 곱을 전개해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [integer, radical, coefficient, base, contact, scale, inside] = read(
      content,
      figure,
      /^가로와 세로가 각각 \$(?:([1-9]\d?)|\\sqrt\{([1-9]\d{0,2})\})\$, \$([2-9]|[1-9]\d)?\\sqrt\{([1-9]\d{0,2})\}\$인 직사각형의 바깥에 정사각형을 붙였다\. 맞닿은 길이는 두 변 중 짧은 쪽 길이의 (전부|절반)이고, 둘레는 처음보다 \$([1-9]\d?)(?:\\sqrt\{([1-9]\d?)\})?\$만큼 늘었다\. 두 변의 길이가 같으면 그 길이를 기준으로 한다\. 가로와 세로에 붙인 경우의 전체 넓이를 각각 구하고 그 이유를 설명하시오\.$/,
    );
    const w = integer ? Number(integer) ** 2 : Number(radical);
    const h = Number(coefficient || 1) ** 2 * Number(base);
    const inc = Number(scale) ** 2 * Number(inside || 1);
    const g = contact === "전부" ? 1 : 2;
    // Unknown contact z satisfies gz = min(side, (√inc + 2z)/4).
    // Try the two contact lengths. Square only nonnegative comparisons.
    function area(side: number) {
      const rectangle = [1, w * h, 1];
      if (g * g * inc <= (4 * g - 2) ** 2 * side)
        return sumTerms([rectangle, [g * g * inc, 1, (4 * g - 2) ** 2]]);
      // z = √side/g. The square has side (g√inc+2√side)/(4g).
      return sumTerms([
        rectangle,
        [g * g * inc + 4 * side, 1, 16 * g * g],
        [1, inc * side, 4 * g],
      ]);
    }
    return `가로에 붙일 때 $${area(w)}$, 세로에 붙일 때 $${area(h)}$`;
  },
});
