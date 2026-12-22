/**
 * 공통수학1 2차의 대체 유형 셋 (2026-12-23) — 새 판으로 고칠 수 없는 세 발문을 대신한다.
 *
 *  - H1-903 ← H1-007 v6(같은 유형 v3 과 문자만 다름): 두 수의 곱을 완전제곱식에서 찾고 부호로 가린다.
 *  - H1-904 ← H1-078 v3(교과서 문항의 식에 -1 만 더함): 그래프를 가로지른 두 선분의 길이로 직선을 정한다.
 *  - H1-905 ← H1-086 v6(v4 와 같은 다항식): 제곱의 차로 인수분해하고 값이 소수가 될 조건을 쓴다.
 *
 * 🔴 아직 등록부에 없다. 문제은행에 나가려면 고등 공통 담당이 등록해야 한다.
 */
import type { Rng } from "../../elementary/types";
import { eul } from "../josa";
import { pickOne, randInt } from "../pick";
import { factorTex, paren, polyTex } from "../poly";
import type { RevisedProblem } from "./common1";
import { buildReplacement, type Made, type Replacement } from "./common1New";

// ── H1-903 완전제곱식에서 찾는 두 수의 곱 ──
function productFromSquare(rng: Rng, variant: number): Made {
  const cube = variant % 2 === 1;
  const s = randInt(rng, 2, 5) * pickOne(rng, [1, -1]);
  const m = cube ? -randInt(rng, 3, 6) : -randInt(rng, 2, 6);
  const e = cube ? 1 : -1; // (ab+e)²
  const square = (m + e) ** 2;
  const root = Math.abs(m + e);
  const V = cube ? square - s * s : square + s * s;
  const other = root - e;
  const answer = cube ? s ** 3 - 3 * m * s : s * s - 2 * m;
  const sg = cube ? "-" : "+";
  const inner = cube ? "ab+1" : "ab-1";
  const left = `(a^{2}${sg}1)(b^{2}${sg}1)`;
  const ask = cube ? "a^{3}+b^{3}" : "a^{2}+b^{2}";
  const cubeOf = (p: number) => s ** 3 - 3 * p * s;
  const squareOf = (p: number) => s * s - 2 * p;
  const f = cube ? cubeOf : squareOf;
  return {
    branch: cube ? "빼기 꼴 · 세제곱의 합" : "더하기 꼴 · 제곱의 합",
    content: `부호가 서로 다른 두 실수 $a$, $b$에 대하여 $a+b=${s}$, $${left}=${V}$일 때, $${ask}$의 값을 구하시오.`,
    answer: `$${answer}$`,
    solution: [
      `$${left}$${eul("1")} 전개하면 $${cube ? "a^{2}b^{2}-a^{2}-b^{2}+1" : "a^{2}b^{2}+a^{2}+b^{2}+1"}$이다.`,
      `$a^{2}+b^{2}=(a+b)^{2}-2ab$이므로`,
      cube
        ? `$${left}=a^{2}b^{2}+2ab+1-(a+b)^{2}$\n$=(ab+1)^{2}-(a+b)^{2}$`
        : `$${left}=a^{2}b^{2}-2ab+1+(a+b)^{2}$\n$=(ab-1)^{2}+(a+b)^{2}$`,
      `$a+b=${s}$${eul(String(s))} 대입하면 $(${inner})^{2}${cube ? "-" : "+"}${s * s}=${V}$이므로`,
      `$(${inner})^{2}=${square}$`,
      `따라서 $${inner}=${root}$ 또는 $${inner}=${-root}$이므로 $ab=${other}$ 또는 $ab=${m}$이다.`,
      `두 실수 $a$, $b$의 부호가 서로 다르므로 $ab<0$이고, $ab=${m}$이다.`,
      cube
        ? `$a^{3}+b^{3}=(a+b)^{3}-3ab(a+b)=${paren(s)}^{3}-3\\times ${paren(m)}\\times ${paren(s)}=${answer}$`
        : `$a^{2}+b^{2}=(a+b)^{2}-2ab=${paren(s)}^{2}-2\\times ${paren(m)}=${answer}$`,
    ].join("\n"),
    difficulty: "심화하",
    facts: { s, m, V, cube: Number(cube) },
    mistakes: cube
      ? [
          [f(other), "두 수의 부호가 다르다는 조건을 쓰지 않고 곱을 정했다"],
          [f(m + 1), "ab+1의 값을 ab의 값으로 보았다"],
          [s ** 3 + 3 * m * s, "합의 세제곱에서 빼야 할 것을 더했다"],
          [s ** 3 - m * s, "두 수의 곱에 곱할 3을 빠뜨렸다"],
          [s ** 3, "세제곱의 합을 합의 세제곱과 같다고 보았다"],
        ]
      : [
          [f(m - 1), "ab-1의 값을 ab의 값으로 보았다"],
          [f(m - 2), "완전제곱식을 (ab+1)²으로 잘못 묶었다"],
          [s * s - m, "두 수의 곱을 2배 하지 않고 뺐다"],
          [V - 1, "전개식에서 두 수의 곱의 제곱을 빠뜨렸다"],
          [s * s, "제곱의 합을 합의 제곱과 같다고 보았다"],
        ],
  };
}

// ── H1-904 그래프가 잘라 낸 두 선분의 길이 ──
function cutLengths(rng: Rng, variant: number): Made {
  if (variant % 2 === 0) {
    const h = randInt(rng, 1, 4) * pickOne(rng, [1, -1]);
    const n = pickOne(rng, [2, 3, 5, 6, 7]);
    const r = pickOne(rng, [2, 3]);
    const c = h * h - n;
    const k = (r * r - 1) * n;
    const f = polyTex([c, -2 * h, 1]);
    return {
      branch: "길이의 비",
      content: `이차함수 $y=${f}$의 그래프가 $x$축과 만나는 두 점을 $A$, $B$라 하고, 직선 $y=k$와 만나는 두 점을 $C$, $D$라 하자. $\\overline{CD}=${r}\\overline{AB}$일 때, 상수 $k$의 값을 구하시오.`,
      answer: `$${k}$`,
      solution: [
        `이차함수의 그래프가 $x$축과 만나는 두 점의 $x$좌표를 $\\alpha$, $\\beta$라 하면 $\\alpha$, $\\beta$는 이차방정식 $${f}=0$의 두 근이다.`,
        `근과 계수의 관계에서 $\\alpha+\\beta=${2 * h}$, $\\alpha\\beta=${c}$이므로`,
        `$\\overline{AB}^{2}=(\\alpha-\\beta)^{2}=(\\alpha+\\beta)^{2}-4\\alpha\\beta=${paren(2 * h)}^{2}-4\\times ${paren(c)}=${4 * n}$`,
        `직선 $y=k$와 만나는 두 점의 $x$좌표를 $\\gamma$, $\\delta$라 하면 $\\gamma$, $\\delta$는 이차방정식 $${f}-k=0$의 두 근이다.`,
        `같은 방법으로 $\\gamma+\\delta=${2 * h}$, $\\gamma\\delta=${c === 0 ? "" : c}-k$이므로`,
        `$\\overline{CD}^{2}=(\\gamma-\\delta)^{2}=${paren(2 * h)}^{2}-4(${c === 0 ? "" : c}-k)=${4 * n}+4k$`,
        `$\\overline{CD}=${r}\\overline{AB}$에서 $\\overline{CD}^{2}=${r * r}\\overline{AB}^{2}$이므로 $${4 * n}+4k=${r * r}\\times ${4 * n}=${r * r * 4 * n}$`,
        `따라서 $4k=${4 * k}$이므로 $k=${k}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { h, c, r, branch: 0 },
      mistakes: [
        [(r - 1) * n, "길이의 비를 제곱하지 않고 식을 세웠다"],
        [r * r * n, "처음 길이의 제곱을 옮기지 않았다"],
        [4 * k, "k에 곱해진 4로 나누지 않았다"],
        [-k, "괄호를 풀 때 k의 부호를 바꾸지 않았다"],
        [(r * r + 1) * n, "처음 길이의 제곱을 옮길 때 부호를 바꾸지 않았다"],
      ],
    };
  }
  const L = pickOne(rng, [2, 3]);
  const p = randInt(rng, 1, 4);
  const d = p + 2 * randInt(rng, 1, 2);
  const diff = d * d - p * p;
  const k = (L * diff) / 4;
  return {
    branch: "두 길이로 직선 정하기",
    content: `두 상수 $a$, $b$에 대하여 이차함수 $y=${L}x^{2}+ax+b$의 그래프가 $x$축과 만나는 두 점 사이의 거리가 $${p}$이고, 직선 $y=k$와 만나는 두 점 사이의 거리가 $${d}$이다. 상수 $k$의 값을 구하시오.`,
    answer: `$${k}$`,
    solution: [
      `이차함수의 그래프가 $x$축과 만나는 두 점의 $x$좌표를 $\\alpha$, $\\beta$라 하면 $\\alpha$, $\\beta$는 이차방정식 $${L}x^{2}+ax+b=0$의 두 근이다.`,
      `근과 계수의 관계에서 $\\alpha+\\beta=-\\dfrac{a}{${L}}$, $\\alpha\\beta=\\dfrac{b}{${L}}$이므로`,
      `$(\\alpha-\\beta)^{2}=(\\alpha+\\beta)^{2}-4\\alpha\\beta=\\dfrac{a^{2}-${4 * L}b}{${L * L}}=${p * p}$ ㉠`,
      `직선 $y=k$와 만나는 두 점의 $x$좌표는 이차방정식 $${L}x^{2}+ax+b-k=0$의 두 근이므로 ㉠에서 $b$ 대신 $b-k$를 넣으면`,
      `$\\dfrac{a^{2}-${4 * L}(b-k)}{${L * L}}=${d * d}$ ㉡`,
      `㉡에서 ㉠을 변끼리 빼면 $\\dfrac{${4 * L}k}{${L * L}}=${d * d}-${p * p}=${diff}$`,
      `따라서 $${4 * L}k=${diff}\\times ${L * L}=${diff * L * L}$이므로 $k=${k}$`,
    ].join("\n"),
    difficulty: "심화하",
    facts: { L, p, d, branch: 1 },
    mistakes: [
      [diff / 4, "두 근의 곱을 이차항의 계수로 나누지 않았다"],
      [L * diff, "두 근의 곱에 곱해진 4를 빠뜨렸다"],
      [
        (L * L * diff) / 4,
        "통분할 때 두 근의 곱의 분자에 이차항의 계수를 곱하지 않았다",
      ],
      [-k, "괄호를 풀 때 k의 부호를 바꾸지 않았다"],
      [(L * (d * d + p * p)) / 4, "두 식을 변끼리 빼지 않고 더했다"],
      [(L * d * d) / 4, "x축과 만나는 두 점 사이의 거리를 쓰지 않았다"],
    ].filter(
      (x): x is [number, string] =>
        typeof x[0] === "number" && Number.isInteger(x[0]),
    ),
  };
}

// ── H1-905 제곱의 차로 인수분해해 소수 찾기 ──
const isPrime = (n: number) => {
  for (let d = 2; d * d <= n; d += 1) if (n % d === 0) return false;
  return n > 1;
};
function primeValue(_: Rng, variant: number): Made {
  const u = [2, 3, 4][variant % 3]!;
  const [e, d] = [u * u + u + 1, 2 * u + 1];
  const [c2, c0] = [2 * e - d * d, e * e];
  const poly = polyTex([c0, 0, c2, 0, 1], "n");
  const minus = polyTex([e, -d, 1], "n");
  const plus = polyTex([e, d, 1], "n");
  const value = (n: number) => n * n + d * n + e;
  const [good, bad] = isPrime(value(u)) ? [u, u + 1] : [u + 1, u];
  if (isPrime(value(bad))) throw new Error("소수가 되는 값이 둘이다");
  const prime = value(good);
  const composite = value(bad);
  const factor = [2, 3, 5, 7].find((x) => composite % x === 0)!;
  const show = (n: number) => {
    const v = value(n);
    const base = `$n=${n}$이면 $${plus}=${n * n}+${d * n}+${e}=${v}$이고`;
    return n === good
      ? `${base} 이 수는 소수이다.`
      : `${base} $${composite}=${factor}\\times ${composite / factor}$이므로 소수가 아니다.`;
  };
  return {
    branch: "소수가 될 조건",
    content: `자연수 $n$에 대하여 $${poly}$의 값이 소수 $p$일 때, $n+p$의 값을 구하시오.`,
    answer: `$${good + prime}$`,
    solution: [
      `$n^{4}+${c0}=(n^{2}+${e})^{2}-${2 * e}n^{2}$임을 이용하여 제곱의 차의 꼴로 고치면`,
      `$${poly}=(n^{2}+${e})^{2}-${d * d}n^{2}$`,
      `$=(n^{2}+${e})^{2}-(${d}n)^{2}$`,
      `$=(${minus})(${plus})$`,
      `$n$이 자연수이면 $${plus}>1$이고, 두 수의 곱이 양수이므로 $${minus}$도 자연수이다. 두 자연수의 곱이 소수이려면 둘 중 하나가 $1$이어야 하므로 $${minus}=1$이다.`,
      `$${polyTex([e - 1, -d, 1], "n")}=0$에서 $(${factorTex(u).replace("x", "n")})(${factorTex(u + 1).replace("x", "n")})=0$이므로 $n=${u}$ 또는 $n=${u + 1}$`,
      show(u),
      show(u + 1),
      `따라서 $n=${good}$, $p=${prime}$이므로 $n+p=${good + prime}$`,
    ].join("\n"),
    difficulty: "심화하",
    facts: { u, c2, c0 },
    mistakes: [
      [
        bad + composite,
        "구한 값이 소수인지 확인하지 않고 다른 n의 값을 골랐다",
      ],
      [prime, "소수 p만 답하고 n의 값을 더하지 않았다"],
      [prime - good, "n의 값을 더하지 않고 뺐다"],
      [prime + bad, "소수가 되게 하는 n의 값을 다른 해로 잘못 골랐다"],
      [2 * u + 1 + prime, "두 해를 모두 더했다"],
    ],
  };
}

/** 유형 번호 → [차시, 유형 이름, 만드는 함수] */
export const REPLACEMENT_ROUND2: Record<
  string,
  readonly [section: string, branches: number, ...Replacement]
> = {
  "H1-903": [
    "곱셈공식의 변형",
    2,
    "완전제곱식에서 찾는 두 수의 곱",
    productFromSquare,
  ],
  "H1-904": [
    "이차방정식과 이차함수의 관계",
    2,
    "그래프가 잘라 낸 두 선분의 길이",
    cutLengths,
  ],
  "H1-905": [
    "복잡한 식의 인수분해(1)",
    1,
    "값이 소수가 되는 사차식",
    primeValue,
  ],
};

export function generateHighGapReplacementRound2(
  id: string,
  seed: number,
  variant = 0,
): RevisedProblem {
  const entry = REPLACEMENT_ROUND2[id];
  if (!entry) throw new Error(`대체 유형이 아닙니다: ${id}`);
  const [section, , title, make] = entry;
  return buildReplacement(id, section, [title, make], seed, variant);
}
