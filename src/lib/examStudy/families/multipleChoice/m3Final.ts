import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const differenceCases = Array.from(
  { length: 70 },
  (_, i) => 32 + 4 * i,
).flatMap((area) => {
  const pairs: { m: number; n: number }[] = [];
  for (let m = 1; m < area / 2; m++) {
    const n = Math.sqrt(area + m * m);
    if (Number.isInteger(n)) pairs.push({ m, n });
  }
  return pairs.slice(0, -1).flatMap(({ m, n }, i) => {
    const next = pairs[i + 1];
    const lo = i === 0 ? 1 : pairs[i - 1].m + 1;
    const hi = next.m;
    const values = [n + m, n - m, n, m, next.n + next.m];
    return new Set(values).size === 5 ? [{ area, lo, hi, m, n, next }] : [];
  });
});

export const M3_FINAL_MCQ = [
  nativeNumericChoice({
    key: "two-squares-area-via-factor-pairs",
    title: "두 정사각형의 넓이 차에서 변의 합 찾기",
    grade: "중3",
    section: "인수분해의 응용",
    difficulty: "심화중",
    basis:
      "넓이의 차를 길이 차와 합의 곱으로 바꾸고 약수 짝을 길이의 범위에 대조한다.",
    make(rng) {
      const { area, lo, hi, m, n, next } = pick(rng, differenceCases);
      return {
        parameters: { area, lo, hi },
        stem: `한 변의 길이가 모두 자연수인 두 정사각형이 있다. 큰 정사각형에서 작은 정사각형의 넓이를 뺀 값이 $${area}$이고, 작은 정사각형의 한 변의 길이는 $${lo}$ 이상 $${hi}$ 미만이다. 두 정사각형의 한 변의 길이를 각각 더한 값은?`,
        answer: n + m,
        distractors: [n - m, n, m, next.n + next.m],
        solution: `큰 정사각형의 한 변을 $n$, 작은 정사각형의 한 변을 $m$이라 하면 $n^2-m^2=${area}$이다. 제곱의 차를 인수분해하면 $(n-m)(n+m)=${area}$이다. 약수의 짝을 만들 때 큰 인수에서 작은 인수를 뺀 값의 절반이 $m$이므로, 두 인수의 홀짝이 같고 그 절반이 $${lo}$ 이상 $${hi}$ 미만인 짝만 남긴다. 남는 인수의 짝은 $${n - m},${n + m}$이므로 구하려는 합 $n+m$은 $${n + m}$이다.`,
      };
    },
    solve(stem) {
      const [area, lo, hi] = readNumbers(
        stem,
        /뺀 값이 \$(\d+)\$이고.*한 변의 길이는 \$(\d+)\$ 이상 \$(\d+)\$ 미만/,
      );
      const found = [];
      for (let m = lo; m < hi; m++) {
        const n = Math.sqrt(area + m * m);
        if (Number.isInteger(n)) found.push(n + m);
      }
      return found.length === 1 ? found[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "special-angle-rational-irrational-coefficients",
    title: "특수각의 삼각비를 이용해 가능한 계수 조합 세기",
    grade: "중3",
    section: "삼각비의 값",
    difficulty: "심화상",
    basis:
      "특수각의 삼각비를 대입해 유리수 부분과 무리수 부분에서 독립된 조건을 얻고 정수 해를 센다.",
    make(rng) {
      const q = intBetween(rng, 3, 8);
      const count = intBetween(rng, 4, 9);
      const L = 2 * q + count;
      return {
        parameters: { q, L },
        stem: `자연수 $a,b,c$가 $a>c\\geq b$이고 $a\\sin30^\\circ+b\\cos30^\\circ+c\\tan45^\\circ=\\dfrac{${3 * L}}2+${q}\\tan60^\\circ$를 만족시킨다. 가능한 순서쌍 $(a,b,c)$는 몇 개인가?`,
        answer: count,
        distractors: [count + 1, L - 1, count + q, Math.floor((3 * L - 1) / 2)],
        solution: `$\\sin30^\\circ=\\dfrac12$, $\\cos30^\\circ=\\dfrac{\\sqrt3}2$, $\\tan45^\\circ=1$, $\\tan60^\\circ=\\sqrt3$이다. 등식에 대입하고 양변을 $2$배 하면 $a+2c+b\\sqrt3=${3 * L}+${2 * q}\\sqrt3$이다. $\\sqrt3$은 무리수이고 계수는 정수이므로 $b=${2 * q}$, $a+2c=${3 * L}$이다. $a>c$에서 $c<${L}$이고, $c\\geq b$이므로 $c$는 $${2 * q}$부터 $${L - 1}$까지이다. 각 $c$마다 $a$와 $b$가 하나씩 정해져 모두 $${count}$가지이다.`,
      };
    },
    solve(stem) {
      const [p, q] = readNumbers(
        stem,
        /\\dfrac\{(\d+)\}2\+(\d+)\\tan60\^\\circ/,
      );
      const cos = Math.cos(Math.PI / 6);
      const sin = Math.sin(Math.PI / 6);
      const target = p / 2 + q * Math.tan(Math.PI / 3);
      let count = 0;
      for (let c = 1; c < target; c++) {
        for (let b = 1; b <= c; b++) {
          const a = (target - b * cos - c) / sin;
          if (Math.round(a) > c && Math.abs(a - Math.round(a)) < 1e-9) count++;
        }
      }
      return count;
    },
  }),
];
