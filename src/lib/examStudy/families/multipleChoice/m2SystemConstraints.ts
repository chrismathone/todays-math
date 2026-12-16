import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M2_SYSTEM_CONSTRAINTS_MCQ = [
  nativeNumericChoice({
    key: "repair-proportional-system-with-fixed-total",
    title: "두 우변의 합을 보존하며 모순되는 조건 고치기",
    grade: "중2",
    section: "연립방정식의 풀이",
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 식의 좌변을 같게 만들어 모순을 확인하고, 우변의 합을 보존하는 조건에서 두 식이 같은 제약이 되도록 고친다.",
    make(rng) {
      const a = intBetween(rng, 2, 7);
      const b = intBetween(rng, 2, 9);
      const scale = intBetween(rng, 2, 7);
      const fixed = intBetween(rng, 16, 45);
      const transfer = intBetween(rng, 2, 12);
      const shift = pick(rng, [-1, 1]) * transfer;
      const first = fixed + shift;
      const second = scale * fixed - shift;
      const left = `${a}x+${b}y`;
      const copy = `${a * scale}x+${b * scale}y`;
      const discrepancy = Math.abs(second - scale * first);
      return {
        parameters: { a, b, scale, first, second },
        stem: `두 방정식 $${left}=${first}$, $${copy}=${second}$가 있다. 좌변은 그대로 두고 한 식의 우변에서 어떤 양의 정수를 빼서 다른 식의 우변에 그만큼 더한다. 이렇게 바꾼 두 식을 동시에 만족하는 해가 생기려면, 한쪽에서 다른 쪽으로 옮겨야 할 수는?`,
        answer: transfer,
        distractors: [0, transfer - 1, transfer + 1, discrepancy],
        solution: `첫째 식의 양변을 $${scale}$배 하면 $${copy}=${scale * first}$이다. 둘째 식과 좌변은 같지만 두 우변의 값이 다르므로 원래 두 식을 동시에 만족하는 해는 없다. 바꾼 뒤 두 식에 공통해가 있으면 첫째 식의 양변을 $${scale}$배 했을 때 둘째 식과 같아야 한다. 따라서 바꾼 첫째 식의 우변이 $u$라면 둘째 식의 우변은 $${scale}u$이어야 한다.\n\n한쪽에서 뺀 수를 다른 쪽에 더하므로 우변의 합은 $${first}+${second}=${first + second}$이다. 따라서 $u+${scale}u=${first + second}$, 즉 $${scale + 1}u=${first + second}$이므로 $u=${fixed}$이다. 둘째 식의 우변은 $${scale * fixed}$이다. 이때 두 식은 같은 조건으로 정리된다. 예를 들어 $y=0$, $x=\\dfrac{${fixed}}{${a}}$이면 둘 다 성립한다. 따라서 ${first > fixed ? "첫째" : "둘째"} 식의 우변에서 다른 쪽으로 옮기는 수는 $${Math.max(first, fixed)}-${Math.min(first, fixed)}=${transfer}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, first, c, d, second] = readNumbers(
        stem,
        /\$(\d+)x\+(\d+)y=(\d+)\$, \$(\d+)x\+(\d+)y=(\d+)\$/,
      );
      if (!stem.includes("다른 식의 우변에 그만큼 더한다") || a * d !== b * c)
        return NaN;
      const matches: number[] = [];
      for (
        let adjustment = -first - second;
        adjustment <= first + second;
        adjustment++
      ) {
        if (
          adjustment !== 0 &&
          c * (first + adjustment) === a * (second - adjustment)
        )
          matches.push(Math.abs(adjustment));
      }
      return matches.length === 1 ? matches[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "recover-shared-total-from-integer-solution-gap",
    title: "공통으로 바뀌는 우변과 두 미지수의 차로 가능한 값 복원",
    grade: "중2",
    section: "연립방정식의 풀이",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "두 우변에 공통으로 들어간 수를 소거한 후, 두 미지수의 차를 한 문자로 놓아 해와 우변을 복원하고 두 범위의 교집합을 확인한다.",
    make(rng) {
      const m = intBetween(rng, 2, 5);
      const a = intBetween(rng, 2, 7);
      const b = m + intBetween(rng, 1, 6);
      const gap = intBetween(rng, 3, 7);
      const h = intBetween(rng, 1, m);
      const c = m * gap - h;
      const p = a + m + 1;
      const q = b - m;
      const count = intBetween(rng, 3, 5);
      const step = p * m + q * (m + 1);
      const intercept = (p + q) * c;
      const prior = step * gap - intercept;
      const floor = prior + intBetween(rng, 1, step - 1);
      const maxGap = gap + count;
      const totals = Array.from(
        { length: count },
        (_, i) => prior + (i + 1) * step,
      );
      const answer = totals.reduce((sum, total) => sum + total, 0);
      const last = totals.at(-1)!;
      return {
        parameters: { a, b, c, p, q, floor, maxGap },
        stem: `자연수 $k$에 대하여 연립방정식 $${a}x+${b}y=k+${c}$, $${p}x+${q}y=k$를 생각하자. 해 $x,y$가 모두 자연수이고 $y-x\\leq ${maxGap}$일 때, $k\\geq ${floor}$인 가능한 $k$의 값을 모두 더하면?`,
        answer,
        distractors: [
          answer - totals[0],
          answer + prior,
          answer + last,
          answer + last + step,
        ],
        solution: `둘째 식에서 첫째 식을 빼면 $${m + 1}x-${m}y=-${c}$이다. $d=y-x$라 두고 $y=x+d$를 대입하면 $${m + 1}x-${m}(x+d)=x-${m}d=-${c}$이다. 따라서 $x=${m}d-${c}$, $y=${m + 1}d-${c}$이다. 이 두 값을 둘째 식에 넣으면 $k=${p}(${m}d-${c})+${q}(${m + 1}d-${c})=${step}d-${intercept}$이다.\n\n$k\\geq ${floor}$에서 $${step}d\\geq ${floor + intercept}$이다. 이때 $${step}\\times ${gap}=${step * gap}<${floor + intercept}<${step * (gap + 1)}=${step}\\times ${gap + 1}$이므로 정수 $d$는 $${gap + 1}$ 이상이어야 한다. 또 $d\\leq ${maxGap}$이므로 $d$는 $${gap + 1}$부터 $${maxGap}$까지이다. 이때 $x$는 가장 작은 $d$에서도 $${m * (gap + 1) - c}$로 양수이며 $y=x+d$도 양수이다. 두 식의 차를 만족하고 둘째 식에도 맞으므로 첫째 식에도 맞는다. 가능한 $k$는 $${totals.join(", ")}$이고, 그 합은 $${totals.join("+")}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, p, q, maxGap, floor] = readNumbers(
        stem,
        /\$(\d+)x\+(\d+)y=k\+(\d+)\$, \$(\d+)x\+(\d+)y=k\$.*\$y-x\\leq (\d+)\$.*\$k\\geq (\d+)\$/,
      );
      // Combining the rows and the gap bound gives (p + q - a - b)x ≤ (b - q)maxGap - c.
      const drift = p + q - a - b;
      if (drift <= 0 || b <= q) return NaN;
      const maxX = Math.floor(((b - q) * maxGap - c) / drift);
      const totals = new Set<number>();
      for (let x = 1; x <= maxX; x++) {
        for (let y = 1; y <= x + maxGap; y++) {
          const k = p * x + q * y;
          if (k >= floor && a * x + b * y === k + c) totals.add(k);
        }
      }
      return [...totals].reduce((sum, total) => sum + total, 0);
    },
  }),
];
