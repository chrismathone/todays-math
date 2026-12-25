import { eulReul, eunNeun, euroRo, iGa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import { carry, fail, m, mark, need, readAll, type Case } from "./shared";

/** 일차방정식 ax+b=cx+k+d — 해는 (k+s)/D, D=a-c, s=d-b. */
const SPECS = [
  { a: 59, b: 2, c: 3, d: 7 }, // 56 = 2³×7
  { a: 55, b: 2, c: 3, d: 6 }, // 52 = 2²×13
  { a: 50, b: 5, c: 2, d: 6 }, // 48 = 2⁴×3
  { a: 93, b: 1, c: 3, d: 3 }, // 90 = 2×3²×5 — 3 의 배수만 보면 틀린다
] as const;

const prompt = (a: number, b: number, c: number, d: number) =>
  m`$x$에 대한 일차방정식 $${a}x+${b}=${c}x+k+${d}$의 해를 유한소수로 나타낼 수 있도록 하는 한 자리의 자연수 $k$의 값을 모두 구하고, 나머지 $k$에서는 해가 순환소수가 되는 까닭을 설명하시오.`;
const PATTERN =
  /^\$x\$에 대한 일차방정식 \$(\d+)x\+(\d+)=(\d+)x\+k\+(\d+)\$의 해를 유한소수로 나타낼 수 있도록 하는 한 자리의 자연수 \$k\$의 값을 모두 구하고, 나머지 \$k\$에서는 해가 순환소수가 되는 까닭을 설명하시오\.$/;

/** 소인수분해 `2^{3}\times 7` */
function factorTex(n: number): string {
  const out: string[] = [];
  let x = n;
  for (let p = 2; x > 1; p += 1) {
    let e = 0;
    while (x % p === 0) {
      x /= p;
      e += 1;
    }
    if (e) out.push(e === 1 ? `${p}` : `${p}^{${e}}`);
  }
  return out.join("\\times ");
}
/** 소인수분해 식 뒤의 «로/으로» — 거듭제곱으로 끝나면 «제곱»이라 «으로» */
function factorRo(n: number): string {
  const tex = factorTex(n);
  return tex.endsWith("}") ? "으로" : euroRo(Number(tex.split(" ").at(-1)));
}
/** 2 와 5 를 걷어 낸 나머지 */
function oddPart(n: number): number {
  let x = n;
  while (x % 2 === 0) x /= 2;
  while (x % 5 === 0) x /= 5;
  return x;
}
const list = (ks: readonly number[]) => ks.map((k) => `$${k}$`).join(", ");
const COUNT = ["", "한", "두", "세", "네"];

function make({ a, b, c, d }: (typeof SPECS)[number]): Case {
  const D = a - c;
  const s = d - b;
  const odd = oddPart(D);
  const ks = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const fin = ks.filter((k) => (k + s) % odd === 0);
  const answer = m`$k=${fin.join(", ")}$`;
  const finText = fin
    .map((k) => m`$k=${k}$일 때 $x=\dfrac{${k + s}}{${D}}$`)
    .join(", ");
  const multiples = fin.map((k) => k + s);
  const p = smallestPrime(odd); // 분모에 남는 소인수 — 9 면 3
  const nine = odd !== p;
  // 9 를 3 으로 본 실수 — 분자가 3 의 배수면 된다고 본 k
  const threeKs = ks.filter((k) => (k + s) % p === 0);
  return {
    parameters: { a, b, c, d },
    branch: `분자가 ${odd}의 배수여야 하는 경우 · 값 ${COUNT[fin.length]} 개`,
    content: prompt(a, b, c, d),
    answer,
    steps: [
      m`$${a}x+${b}=${c}x+k+${d}$에서 $${D}x=k+${s}$이므로 $x=\dfrac{k+${s}}{${D}}$이다.`,
      m`$${D}=${factorTex(D)}$이다. 기약분수로 고친 분모의 소인수가 $2$나 $5$뿐이어야 유한소수로 나타낼 수 있으므로, 분자 $k+${s}$${iGa(s)} $${odd}$의 배수여야 분모의 ${nine ? m`$${p}^{2}$이` : m`$${odd}$${iGa(odd)}`} 약분된다.${nine ? m` 분모의 $${p}^{2}$이 모두 약분되어야 하므로 $${p}$의 배수로는 부족하다.` : ""}`,
      m`$k$가 한 자리의 자연수이면 $k+${s}$${eunNeun(s)} $${1 + s}$부터 $${9 + s}$까지이고, 그중 $${odd}$의 배수는 ${list(multiples)}이다.`,
      m`${finText}이므로 ${fin.length === 1 ? "이 값은" : "이 값들은"} 유한소수로 나타낼 수 있고, 분자가 분모보다 작아 정수가 되는 경우는 없다.`,
      m`나머지 $k$에서는 $k+${s}$${iGa(s)} $${odd}$의 배수가 아니어서 약분한 분모에 소인수 $${p}$${iGa(p)} 남으므로 순환소수가 된다.`,
      m`따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        m`방정식을 풀어 $x=\dfrac{k+${s}}{${D}}$로 나타내고 $${D}=${factorTex(D)}$${factorRo(D)} 소인수분해한다.`,
        m`해를 $k$에 대한 분수로 바르게 나타냈다.`,
        m`$k$에 $1$부터 $9$까지 차례로 넣어 해를 분수로 쓴 뒤 하나씩 약분해도 된다.`,
        m`분모 $${D}$에 $2$나 $5$가 있으므로 해가 언제나 유한소수라고 보았다.`,
      ),
      mark(
        m`분자 $k+${s}$${iGa(s)} $${odd}$의 배수인 경우 ${list(multiples)}${eulReul(multiples.at(-1)!)} 찾아 유한소수가 되는 $k$를 모두 쓰고, 나머지 $k$에서는 분모에 소인수 $${p}$${iGa(p)} 남음을 설명한다.`,
        carry(
          m`유한소수가 되는 $k$를 일부만 찾았거나 나머지 $k$가 순환소수가 되는 까닭을 쓰지 않았다.`,
        ),
        m`각 $k$마다 기약분수의 분모를 소인수분해하여 $2$와 $5$ 밖의 소인수가 남는지 확인해도 된다.`,
        nine
          ? m`$${p}$의 배수면 된다고 보아 $k=${threeKs.join(", ")}$${euroRo(threeKs.at(-1)!)} 답했다.`
          : m`분모의 소인수만 보고 약분하지 않아 모든 $k$에서 순환소수가 된다고 했다.`,
      ),
    ],
  };
}

export const finiteDecimalReasoning: ReasoningFamily = {
  id: "reasoning-m2-gap4-finite-decimal-condition",
  grade: "중2",
  section: "유리수와 소수",
  directSelectionOnly: true,
  title: "일차방정식의 해를 유한소수로 나타낼 수 있도록 하는 값",
  difficulty: "심화중",
  insight:
    "해를 문자가 든 분수로 나타낸 뒤, 약분할 때 분자가 분모의 $2$와 $5$가 아닌 소인수를 지울 수 있는지로 유한소수와 순환소수를 가른다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const [a, b, c, d] = readAll(content, PATTERN).map(Number);
    need(content === prompt(a, b, c, d));
    const D = a - c;
    const s = d - b;
    need(D > 9 + s && s > 0 && b > 0 && c > 0);
    const out: number[] = [];
    for (let k = 1; k <= 9; k += 1) {
      // x = (k+s)/D 를 약분하고 분모에서 2 와 5 를 걷어 낸다
      const g = gcdOf(k + s, D);
      let den = D / g;
      need(den !== 1);
      while (den % 2 === 0) den /= 2;
      while (den % 5 === 0) den /= 5;
      if (den === 1) out.push(k);
    }
    if (out.length === 0 || out.length === 9) fail();
    return m`$k=${out.join(", ")}$`;
  },
  methodEvidence(content) {
    const [a, b, c, d] = readAll(content, PATTERN).map(Number);
    const D = a - c;
    const s = d - b;
    const odd = oddPart(D);
    const multiples = [];
    for (let k = 1; k <= 9; k += 1)
      if ((k + s) % odd === 0) multiples.push(k + s);
    return [
      [m`x=\dfrac{k+${s}}{${D}}`, m`${D}=${factorTex(D)}`],
      [list(multiples)],
    ];
  },
};

function smallestPrime(n: number): number {
  for (let p = 2; p * p <= n; p += 1) if (n % p === 0) return p;
  return n;
}

function gcdOf(x: number, y: number): number {
  return y ? gcdOf(y, x % y) : x;
}
