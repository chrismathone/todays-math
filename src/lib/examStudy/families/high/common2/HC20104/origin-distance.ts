/**
 * 4-12★ 무게중심과 원점 사이의 거리가 주어질 때 (응용 · 단답형 · 그림 없음). 설계 §4(원 #14 — 공통수학1 HC10206 근의 공식).
 *
 * 판단: 문자 a 가 두 꼭짓점의 서로 다른 좌표에 있어 무게중심의 두 좌표가 모두 a 의 일차식이다. 원점까지의 거리의 제곱으로
 * a 에 대한 이차방정식을 세우고 근의 공식으로 푼 뒤, 양수인 근을 고른다(두 근의 곱이 음수라 양수인 근은 하나).
 * 갈래: a 가 정수 / a 에 근호가 남는다.
 *
 * 흔한 오류(모두 정답과 다르게 거른다): 무게중심의 좌표를 3 으로 나누지 않고 거리를 잼 · 거리를 제곱하지 않음 · 음수인 근을 고름.
 *
 * 같은 수: 갈래와 주어진 수의 절댓값의 목록.
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { P, gcd, hashOf, mix, rootParts, rootText, wr } from "./kit";

const KEY = "origin-distance";
/** A(a, p), B(q, a), C(r, s), 원점까지의 거리 √k */
type Args = [p: number, q: number, r: number, s: number, k: number];

/** 무게중심 ((a + X)/3, (a + Y)/3), X = q + r, Y = p + s → (a+X)² + (a+Y)² = 9k → a² + (X+Y)a + (X² + Y² − 9k)/2 = 0 */
const coeffs = (...[p, q, r, s, k]: Args) => {
  const [X, Y] = [q + r, p + s];
  return { X, Y, b: X + Y, c: (X * X + Y * Y - 9 * k) / 2 };
};
/** (−b + √D)/2 의 글과 값 */
function halfRoot(b: number, D: number): { text: string; value: number } {
  const [m, rr] = rootParts(D);
  const value = (-b + Math.sqrt(D)) / 2;
  if (rr === 1) return { text: `${(-b + m) / 2}`, value };
  const g = gcd(gcd(Math.abs(b), m), 2);
  const [bb, mm, dd] = [-b / g, m / g, 2 / g];
  const rad = `${mm === 1 ? "" : mm}\\sqrt{${rr}}`;
  const head = bb === 0 ? rad : `${bb}+${rad}`;
  return { text: dd === 1 ? head : `\\dfrac{${head}}{${dd}}`, value };
}
/** 이차식 a² + ba + c 의 글(계수 1 · 0 을 적지 않는다) */
const quad = (b: number, c: number) =>
  `a^2${b === 0 ? "" : b === 1 ? "+a" : b === -1 ? "-a" : b > 0 ? `+${b}a` : `${b}a`}${c === 0 ? "" : c > 0 ? `+${c}` : `${c}`}`;
const lin = (c: number) => (c === 0 ? "a" : c > 0 ? `a+${c}` : `a${c}`);

function bad(...x: Args): string | false {
  const [p, q, r, s, k] = x;
  const { X, Y, b, c } = coeffs(...x);
  const D = b * b - 4 * c;
  const sq = Math.round(Math.sqrt(k)) ** 2 === k;
  // 3 으로 나누지 않은 풀이: (a+X)² + (a+Y)² = k
  const c3 = (X * X + Y * Y - k) / 2;
  const D3 = b * b - 4 * c3;
  return (
    (sq && "거리가 자연수이다(근호 없이 적힌다)") ||
    (!Number.isInteger(c) && "계수가 정수가 아니다") ||
    (c >= 0 && "양수인 근이 하나가 아니다") ||
    (X === Y && "무게중심이 y = x 위에 있어 식이 쉽다") ||
    (X === 0 || Y === 0 ? "무게중심의 한 좌표가 a/3 이다" : false) ||
    (b === 0 && "일차항이 없다") ||
    (D <= 0 && "근이 없다") ||
    (rootParts(D)[0] > 6 && "근호 밖의 수가 크다") ||
    (Number.isInteger(c3) &&
      D3 > 0 &&
      Math.abs((-b + Math.sqrt(D3)) / 2 - halfRoot(b, D).value) < 1e-9 &&
      "3 으로 나누지 않아도 같다") ||
    (new Set([p, q, r, s].map(Math.abs)).size < 3 && "같은 수가 여럿이다") ||
    (k > 60 && "거리가 크다")
  );
}
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const K = [
  2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24, 26,
  27, 28, 29, 30, 31, 32, 33, 34, 35, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46,
  47, 48, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60,
];
function candidates(): Args[] {
  const out: Args[] = [];
  for (const p of R)
    for (const q of R)
      for (const r of R)
        for (const s of R) {
          const k = K[hashOf([p, q, r, s], K.length)];
          out.push([p, q, r, s, k]);
        }
  return out;
}
const branchOf = (...x: Args) => {
  const { b, c } = coeffs(...x);
  return rootParts(b * b - 4 * c)[1] === 1 ? "a 가 정수" : "a 에 근호가 남는다";
};
const keyOf = (...x: Args) =>
  `odist:${[x[0], x[1], x[2], x[3]]
    .map(Math.abs)
    .sort((u, v) => u - v)
    .join(",")}:${x[4]}`;

export const originDistance = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "무게중심과 원점 사이의 거리가 주어질 때 문자의 값",
  ability: "reasoning",
  plan: "무게중심의 두 좌표를 a 로 나타내고, 원점까지의 거리의 제곱이 주어진 값과 같다는 이차방정식을 근의 공식으로 풀어 양수인 근을 고른다.",
  why: "무게중심의 공식 · 두 점 사이의 거리 · 이차방정식의 근의 공식을 잇는다. 두 근 가운데 조건에 맞는 것을 골라야 한다.",
  concepts: [1],
  pre: ["h2-01-01-c2", "h1-02-06-c1"],
  prompt: `세 점 $${P("A")}(a, @)$, $${P("B")}(@, a)$, $${P("C")}(@, @)$을 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심과 원점 사이의 거리가 $\\sqrt{@}$일 때, 양수 $a$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "주어진 좌표는 0 이 아닌 -6 ~ 6 의 정수, 거리의 제곱은 60 이하의 제곱수가 아닌 자연수",
    when: "이차방정식의 계수가 정수이고 두 근의 곱이 음수(양수인 근이 하나)이다. 무게중심의 두 좌표가 a 의 서로 다른 일차식이다. 3 으로 나누지 않은 풀이가 정답과 다르다.",
    branch: "a 가 정수 / a 에 근호가 남는다",
    load: "근호 밖의 수 6 이하",
    each: () =>
      mix(candidates(), KEY)
        .filter((x) => !bad(...x))
        .slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit(...x) {
      const { X, Y, b, c } = coeffs(...x);
      const a = halfRoot(b, b * b - 4 * c).value;
      const k = x[4];
      if (Math.abs(((a + X) / 3) ** 2 + ((a + Y) / 3) ** 2 - k) > 1e-9)
        return "구한 a 로 거리가 맞지 않는다";
      if (a <= 0) return "a 가 양수가 아니다";
      return false;
    },
  },
  make(...x) {
    const [p, q, r, s, k] = x;
    const { X, Y, b, c } = coeffs(...x);
    const D = b * b - 4 * c;
    const root = halfRoot(b, D);
    return {
      branch: branchOf(...x),
      slots: [p, q, r, s, k],
      answer: `$${root.text}$`,
      steps: [
        `무게중심의 좌표는 $\\left(\\dfrac{a+${wr(q)}+${wr(r)}}{3}, \\dfrac{${p}+a+${wr(s)}}{3}\\right)$, 즉 $\\left(\\dfrac{${lin(X)}}{3}, \\dfrac{${lin(Y)}}{3}\\right)$이다.`,
        `원점까지의 거리의 제곱이 $${k}$이므로 $\\left(\\dfrac{${lin(X)}}{3}\\right)^2+\\left(\\dfrac{${lin(Y)}}{3}\\right)^2=${k}$, 즉 $(${lin(X)})^2+(${lin(Y)})^2=${9 * k}$이다.`,
        `전개하여 정리하면 $2a^2${2 * b > 0 ? `+${2 * b}` : `${2 * b}`}a${2 * c > 0 ? `+${2 * c}` : `${2 * c}`}=0$, 즉 $${quad(b, c)}=0$이다.`,
        `근의 공식에서 $a=\\dfrac{${-b}\\pm\\sqrt{${wr(b)}^2-4\\times ${wr(c)}}}{2}=\\dfrac{${-b}\\pm\\sqrt{${D}}}{2}${rootText(D) === `\\sqrt{${D}}` ? "" : `=\\dfrac{${-b}\\pm ${rootText(D)}}{2}`}$이다.`,
        `두 근의 곱이 $${c}$로 음수이므로 양수인 근은 하나이고, $a=${root.text}$이다.`,
      ],
    };
  },
  check(slots) {
    const [p, q, r, s, k] = slots.map(int);
    // 다른 길: 무게중심 (u, v) 에서 u = (a + q + r)/3, v = (a + p + s)/3 이고 u² + v² = k.
    // a 에 대한 이차방정식 2a² + 2(X + Y)a + X² + Y² − 9k = 0 의 판별식으로 양수인 근을 고른다.
    const [X, Y] = [q + r, p + s];
    const [A2, B2, C2] = [2, 2 * (X + Y), X * X + Y * Y - 9 * k];
    const disc = B2 * B2 - 4 * A2 * C2;
    need(disc > 0, "근이 없습니다.");
    const roots = [
      (-B2 + Math.sqrt(disc)) / (2 * A2),
      (-B2 - Math.sqrt(disc)) / (2 * A2),
    ].filter((t) => t > 0);
    need(roots.length === 1, "양수인 근이 하나가 아닙니다.");
    // 글: 2a² + B2 a + C2 = 0 을 2 로 나눈 a² + (B2/2)a + C2/2 = 0 의 근
    need(C2 % 2 === 0, "계수가 정수가 아닙니다.");
    const text = halfRoot(B2 / 2, (B2 / 2) ** 2 - 2 * C2).text;
    return res(`$${text}$`, [E(text)]);
  },
});
