import type { ReasoningCase } from "../types";
import {
  algebra,
  coefficient,
  mark,
  operand,
  ratio,
  read,
  signed,
} from "./shared";

// Two leading coefficients need not agree. In particular a nonintegral
// translation can eliminate either of the two possible target roots.
const givens = [
  [2, 2, -1, 2, 2, -13],
  [2, 4, 1, 2, 4, -7],
  [3, 6, 1, 3, 12, -38],
  [6, 2, -1, 2, 2, -31],
  [6, 6, 1, 3, 6, -1],
  [6, 12, 5, 3, 6, -29],
  [3, 2, -2, 3, 10, -1],
  [3, 4, -3, 3, 2, -17],
  [4, 14, 7, 4, 18, -27],
  [5, 2, -2, 5, 18, -19],
  [6, 8, 1, 3, 14, -37],
  [3, 2, -3, 3, 16, -32],
  [3, 4, -1, 3, 16, -37],
  [5, 2, -1, 5, 2, -19],
  [5, 8, 2, 5, 12, -36],
  [6, 10, 3, 3, 8, -32],
] as const;

function make([a, b, c, p, q, r]: (typeof givens)[number]): ReasoningCase {
  const h = b / 2,
    k = q / 2;
  const d = h * h - a * c,
    e = k * k - p * r;
  const t = Math.sqrt(e / d),
    scale = a / p;
  const mAbs = t * scale,
    num = k * scale;
  const root = `\\sqrt{${d}}`;
  const lo = Math.floor(Math.sqrt(d));
  const options = [mAbs, -mAbs].map((m) => ({
    m,
    n: num - h * m,
    kind: m > 0 ? "큰" : "작은",
    sgn: m > 0 ? "+" : "-",
  }));
  const good = options.filter((o) => o.n % a === 0);
  const answer = good
    .map((o) => `$(${o.m},${o.n / a})$이면 ${o.kind} 근`)
    .join(", ");
  const v = `\\frac{${k}\\pm ${t}${root}}{${p}}`;
  return {
    parameters: { a, b, c, p, q, r },
    branch:
      good.length === 2
        ? "두 근 모두 가능"
        : good[0].m > 0
          ? "작은 근의 정수 조건 탈락"
          : "큰 근의 정수 조건 탈락",
    content: `이차방정식 $${a}x^2-${b}x${signed(c)}=0$의 큰 근을 $u$라 한다. $mu+n$이 방정식 $${p}x^2-${q}x${signed(r)}=0$의 근이 되는 정수의 순서쌍 $(m,n)$을 모두 구하고 각각 어느 쪽 근을 얻는지 설명하시오.`,
    answer,
    steps: [
      `$mu+n$에서 정수 $n$을 더해도 근호가 있는 부분은 그대로이다. 두 방정식의 근을 같은 근호로 나타내면 어떤 정수 $m$이 필요한지 알 수 있다.`,
      `일차항의 계수가 짝수이므로 그 절반을 쓰는 근의 공식을 적용한다. 첫째 식에서는 $-${b}\\div 2=-${h}$이고 $${h}^2-${a}\\times ${operand(c)}=${d}$이다. 분모 $${a}$가 양수이므로 큰 근은 $u=\\frac{${h}+${root}}{${a}}$이다.`,
      `둘째 식에서는 $-${q}\\div 2=-${k}$이고 $${k}^2-${p}\\times ${operand(r)}=${e}$이다. $${e}=${t}^2\\times ${d}$이므로 두 근은 $${v}$이다. 더한 쪽이 큰 근이다.`,
      `$${lo}^2<${d}<${lo + 1}^2$이므로 제곱해서 $${d}$이 되는 정수는 없다. 기약분수의 분자와 분모를 각각 제곱해도 공통인 소인수가 없다. 따라서 제곱이 정수인 기약분수는 분모가 $1$이어야 하므로 $${root}$의 값은 무리수이다.`,
      `$mu+n=\\frac{${coefficient(h)}m+${a}n+m${root}}{${a}}$이다. ${scale === 1 ? "두 식의 분모가 이미 같다." : `둘째 식의 근도 분모와 분자에 $${scale}$을 곱하면 $\\frac{${num}\\pm ${mAbs}${root}}{${a}}$이다.`} 근호의 계수가 다르면 이항한 뒤 그 차로 나누어 무리수인 $${root}$의 값이 유리수가 되어 모순이다. 따라서 근호의 계수도, 근호가 없는 항도 각각 같아야 한다.`,
      ...options.map(({ m, n, kind }) => {
        const printed = ratio(n, a);
        return `${kind} 근을 얻으려면 $m=${m}$이고 $${h * m}+${a}n=${num}$이어야 한다. $${a}n=${num}-${operand(h * m)}=${n}$이므로 $n=${printed}$이다. ${n % a === 0 ? "정수이므로 남긴다." : `$${Math.abs(n)}$이 $${a}$의 배수가 아니므로 제외한다.`}`;
      }),
      ...good.map(
        ({ m, n, kind, sgn }) =>
          `$(${m},${n / a})$를 넣으면 분자의 근호 없는 부분은 $${h * m}+${operand(n)}=${num}$이다. 따라서 $mu+n=\\frac{${num}${sgn}${mAbs}${root}}{${a}}$이다. ${scale === 1 ? "이 값은 앞에서 구한" : `분모와 분자를 $${scale}$로 나누면`} 둘째 식의 ${kind} 근 $\\frac{${k}${sgn}${t}${root}}{${p}}$이다.`,
      ),
      `두 근을 모두 고려했으므로 $(m,n)$이 ${answer}을 얻는다.`,
    ],
    methods: [
      mark(
        `$u$에 맞는 근호 앞 부호를 고르고 둘째 식의 두 근이 $${v}$임을 보였다.`,
        `첫째 식의 근의 공식에서 $${h}^2-${a}\\times ${operand(c)}=${d}$을 얻었다.`,
        `상수항을 옮겨 양변에 이차항의 계수를 곱한 뒤 각각 $${h}^2$, $${k}^2$을 더해 제곱을 만들었다.`,
        `$${e}$의 제곱근에서 $${t}$을 근호 밖으로 꺼내지 않고 계수를 비교했다.`,
      ),
      mark(
        `$${root}$의 무리수 성질로 $m=\\pm ${mAbs}$ 외의 경우를 배제했다.`,
        `두 근의 분모를 $${a}$로 통일했다.`,
        `정수 $n$이 되려면 둘째 식의 근에서 $mu$를 뺄 때 근호가 사라짐을 보였다.`,
        `근호의 계수만 맞으면 $n$은 언제나 정수라고 보았다.`,
      ),
      mark(
        `$${coefficient(h)}m+${a}n=${num}$에서 정수 조건을 검사하고 근의 크기를 확인했다.`,
        `$m=${good[0].m}$에 대응하는 $n$을 구했다.`,
        `남긴 순서쌍을 둘째 방정식에 대입하고 근의 공식의 두 부호와 대조했다.`,
        good.length === 2
          ? `$m=-${mAbs}$일 때도 정수인 $n$이 나오는 경우를 놓쳤다.`
          : `$n=${ratio(options.find((o) => o.n % a !== 0)!.n, a)}$도 정수로 보았다.`,
      ),
    ],
  };
}

export const rootTransfer = algebra({
  id: "reasoning-m3-reach-root-transfer",
  section: "이차방정식의 근의 공식과 응용",
  title: "한 방정식의 큰 근으로 만드는 다른 방정식의 근",
  difficulty: "심화중",
  insight:
    "근의 공식으로 두 방정식의 근을 같은 근호로 나타내고, 무리수 부분이 일치한 뒤에도 남은 수가 정수인지 각 부호에서 판단해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, c, p, q, r] = read(
      content,
      figure,
      /^이차방정식 \$([2-9])x\^2-([1-9]\d?)x([+-][1-9]\d?)=0\$의 큰 근을 \$u\$라 한다\. \$mu\+n\$이 방정식 \$([2-9])x\^2-([1-9]\d?)x([+-][1-9]\d?)=0\$의 근이 되는 정수의 순서쌍 \$\(m,n\)\$을 모두 구하고 각각 어느 쪽 근을 얻는지 설명하시오\.$/,
    ).map(Number);
    if (b % 2 || q % 2) throw Error("일차항의 계수를 확인해야 합니다.");
    const rad = (b / 2) ** 2 - a * c,
      other = (q / 2) ** 2 - p * r;
    if ([rad, other].some((n) => n <= 0 || Number.isInteger(Math.sqrt(n))))
      throw Error("서로 다른 두 무리수 근이 필요합니다.");
    // Substitute m*u+n in the second polynomial and replace a*u² by b*u-c.
    // Both coefficients of the resulting linear expression must be zero.
    // A scale cannot exceed a*sqrt(other)/p since sqrt(rad) is at least 1.
    const out: string[] = [];
    const bound = Math.ceil((a * Math.sqrt(other)) / p);
    for (let m = bound; m >= -bound; m--) {
      if (!m) continue;
      const n = (a * q - p * m * b) / (2 * a * p);
      if (!Number.isInteger(n) || a * (p * n * n - q * n + r) !== p * m * m * c)
        continue;
      out.push(`$(${m},${n})$이면 ${m > 0 ? "큰" : "작은"} 근`);
    }
    if (!out.length) throw Error("정수의 순서쌍이 없습니다.");
    return out.join(", ");
  },
});
