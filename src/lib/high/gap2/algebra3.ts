/**
 * 고등 보강 2차에 이은 대수 한 유형 (2026-12-24) — 2025년 중간고사 스캔본을 읽고 나서
 * «자주 나온 유형»에 새로 든 것. 번호는 101번부터다.
 */
import type { Rng } from "../../elementary/types";
import { distractorsByValue, type Valued } from "../gap/algebraCalculusB";
import { type GapBody, gapEntry } from "../gap/shared";
import { ira } from "../josa";
import { $, attempt, pickOne } from "../pick";
import type { HighTypeEntry } from "../types";

/** `t^{n}` — 지수 1 은 적지 않는다. */
const power = (t: number, n: number) => (n === 1 ? `${t}` : `${t}^{${n}}`);

/**
 * `a^{2x}-Sa^{x}+P=0` 의 두 근 α, β 에서 `a^{α}=t^{m}`, `a^{β}=t^{n}` 이 되게 짓는다.
 * 그러면 `(t^{k})^{1/α}=a^{k/m}` 이라 밑이 `t^{k}` 인 두 거듭제곱의 합이 정수로 떨어진다.
 */
const EXPONENTS: readonly (readonly [number, number, number])[] = [
  [1, 2, 2],
  [1, 2, 4],
  [1, 3, 3],
  [2, 3, 6],
  [1, 4, 4],
];

function reciprocalRoots(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const a = pickOne(rng, [2, 3, 5, 6, 7]);
    const t = pickOne(rng, [2, 3, 5, 6, 7]);
    if (a === t) return null;
    const [m, n, k] = pickOne(rng, EXPONENTS);
    const [u, v, c] = [t ** m, t ** n, t ** k];
    if (u + v > 60 || c > 100) return null;
    const [p, r] = [a ** (k / m), a ** (k / n)];
    const product = rng() < 0.3;
    if (p > 400 || (product && p * r > 1000)) return null;
    const S = u + v;
    const P = u * v;
    // 밑이 4 · 9 · 25 인 꼴로도 적는다.
    const square = a <= 5 && rng() < 0.4;
    const first = square ? `${a * a}^{x}` : `${a}^{2x}`;
    const equation = `${first}-${S}\\times ${a}^{x}+${P}=0`;
    const sign = product ? "\\times " : "+";
    const target = `${c}^{\\frac{1}{\\alpha}}${sign}${c}^{\\frac{1}{\\beta}}`;
    const ans = product ? p * r : p + r;
    const cands: Valued[] = [
      product ? p + r : p * r,
      u + v,
      p + r + a,
      product ? p * r * a : p + a * r,
      product ? (p * r) / a : p - r,
      p,
      ans + a,
      ans + t,
    ]
      .filter((x) => Number.isInteger(x) && x > 0)
      .map((x) => [String(x), x] as const);
    const distractors = distractorsByValue(rng, String(ans), ans, cands);
    if (!distractors) return null;
    const raise = (e: number, root: string) =>
      e === 1
        ? `$${a}^{${root}}=${c}$에서 $${c}^{\\frac{1}{${root}}}=${a}$`
        : `$${a}^{${root}}=${t ** (k / e)}$에서 $${c}=${t ** (k / e)}^{${e}}=${a}^{${e}${root}}$이므로 $${c}^{\\frac{1}{${root}}}=${power(a, e)}=${a ** e}$`;
    return {
      content: `방정식 $${equation}$의 두 실근을 $\\alpha$, $\\beta$라 할 때, $${target}$의 값을 구하시오.`,
      answer: $(ans),
      distractors,
      solution: [
        `$${a}^{x}=t$로 놓으면 $t>0$이고 $t^{2}-${S}t+${P}=0$이다.`,
        `$(t-${u})(t-${v})=0$에서 $t=${u}$ 또는 $t=${v}$`,
        `$${a}^{\\alpha}=${u}$, $${a}^{\\beta}=${v}$${ira(String(v))} 하자.`,
        raise(k / m, "\\alpha"),
        raise(k / n, "\\beta"),
        `따라서 $${target}=${p}${sign}${r}=${ans}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { a, t, m, n, k, product: Number(product) },
    };
  }, 2000);
}

export const GAP2_ALGEBRA_3: HighTypeEntry[] = [
  gapEntry(
    "대수",
    "지수방정식",
    "AL-101",
    "지수방정식의 두 근의 역수가 지수에 있는 식의 값",
    reciprocalRoots,
  ),
];
