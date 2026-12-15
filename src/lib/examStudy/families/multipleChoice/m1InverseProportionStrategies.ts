import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_INVERSE_PROPORTION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "inverse-proportion-ordinate-ratio-by-branch",
    title: "두 반비례 그래프에서 세로좌표의 비와 대소 함께 적용",
    grade: "중1",
    section: "반비례 관계 y=a/x의 그래프",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "두 반비례 값을 절댓값의 비로 연결해 일차방정식의 두 해를 얻고, 세로좌표의 부호와 대소로 알맞은 해를 고른다.",
    make(rng) {
      const p = intBetween(rng, 2, 6);
      const q = p + intBetween(rng, 1, 5);
      const scale = intBetween(rng, 2, 5);
      const multiplier = intBetween(rng, 2, 4);
      const j = intBetween(rng, 2, 6);
      const shift = (p + q) * scale;
      const unit = scale * (p + q) * j;
      const a = multiplier * p * unit;
      const b = q * unit;
      const validInput = -p * scale;
      const answer = (p + q) * j;
      return {
        parameters: { p, q, scale, multiplier, a, b, shift },
        stem: `점 $\\mathrm{P}$는 반비례 그래프 $y=-\\dfrac{${a}}{x}$ 위에 있고, 점 $\\mathrm{Q}$는 반비례 그래프 $y=\\dfrac{${b}}{x}$ 위에 있다. 두 점의 가로좌표는 각각 $t$, $t+${shift}$이다. $\\mathrm{P}$의 세로좌표는 $\\mathrm{Q}$의 세로좌표보다 크고, 그 절댓값은 $\\mathrm{Q}$의 세로좌표의 절댓값의 $${multiplier}$배이다. $\\mathrm{Q}$의 세로좌표는?`,
        answer,
        distractors: [(q - p) * j, -answer, answer * multiplier, answer + 1],
        solution: `두 세로좌표는 $-\\dfrac{${a}}{t}$와 $\\dfrac{${b}}{t+${shift}}$이므로 $t$의 값이 $0$ 또는 $-${shift}$인 경우는 제외한다. 절댓값의 조건에서 $\\dfrac{${a}}{|t|}=${multiplier}\\times\\dfrac{${b}}{|t+${shift}|}$이다. 두 분모를 곱하면 $${a}|t+${shift}|=${multiplier * b}|t|$이다. 공통 인수 $${multiplier * unit}$로 양변을 나누면 $${p}|t+${shift}|=${q}|t|$이다. $t<-${shift}$이면 $|t+${shift}|<|t|$이고 $${p}<${q}$여서 식이 성립하지 않는다. $-${shift}<t<0$이면 $${p}(t+${shift})=-${q}t$이므로 $${p + q}t=-${p * shift}$, 즉 $t=${validInput}$이다. $t>0$이면 $${p}(t+${shift})=${q}t$이므로 $t=\\dfrac{${p * shift}}{${q - p}}$이다.\n\n양수인 $t$에서는 $\\mathrm{P}$의 세로좌표가 음수이고 $\\mathrm{Q}$의 세로좌표가 양수이므로 크기 조건에 맞지 않는다. $t=${validInput}$일 때에는 두 세로좌표가 모두 양수이고, $\\mathrm{P}$의 세로좌표가 $${multiplier}$배 크므로 조건에 맞는다. 따라서 $\\mathrm{Q}$의 세로좌표는 $${b}\\div(${validInput}+${shift})=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, b, shift, multiplier] = readNumbers(
        stem,
        /y=-\\dfrac\{(\d+)\}\{x\}.*y=\\dfrac\{(\d+)\}\{x\}.*\$t\+(\d+)\$이다\..*절댓값의 \$(\d+)\$배/,
      );
      const solutions = new Set<number>();
      for (const sign of [-1, 1]) {
        const coefficient = a - sign * multiplier * b;
        if (!coefficient) continue;
        const input = (-a * shift) / coefficient;
        if (input && input + shift && -a / input > b / (input + shift))
          solutions.add(b / (input + shift));
      }
      return solutions.size === 1 ? [...solutions][0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "inverse-proportion-shared-target-axis-shifts",
    title: "서로 다른 축 방향 이동이 만든 같은 반비례식 복원",
    grade: "중1",
    section: "반비례 관계 y=a/x의 그래프",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "같은 점에서 한 좌표씩 바꾼 두 점의 좌표 곱을 비교해 비례식을 세우고, 원래 두 좌표의 차를 일차방정식에 사용한다.",
    make(rng) {
      const right = intBetween(rng, 2, 9);
      const down = intBetween(rng, 3, 10);
      const factor = intBetween(rng, 2, 8);
      const gap = (right + down) * factor;
      const x = -right * factor;
      const y = down * factor;
      const a = x * y;
      const b = (x + right) * y;
      const answer = a + b;
      return {
        parameters: { right, down, gap },
        stem: `점 $\\mathrm{P}(x,y)$는 반비례 그래프 $y=\\dfrac{a}{x}$ 위에 있다. $\\mathrm{P}$에서 오른쪽으로 $${right}$만큼 옮긴 점을 $\\mathrm{Q}$, 같은 $\\mathrm{P}$에서 아래쪽으로 $${down}$만큼 옮긴 점을 $\\mathrm{R}$이라 한다. $\\mathrm{Q}$와 $\\mathrm{R}$은 모두 같은 반비례 그래프 $y=\\dfrac{b}{x}$ 위에 있다. 점 $\\mathrm{P}$에서 $y-x=${gap}$일 때 $a+b$의 값은?`,
        answer,
        distractors: [a, b, -answer, b - a],
        solution: `$\\mathrm{Q}$의 좌표는 $(x+${right},y)$이고 $\\mathrm{R}$의 좌표는 $(x,y-${down})$이다. 두 점이 같은 반비례 그래프에 있으므로 두 좌표의 곱은 모두 $b$이다. 따라서 $(x+${right})y=x(y-${down})$이고, 양변에서 $xy$를 빼면 $${right}y=-${down}x$이다.\n\n$y-x=${gap}$이므로 $y=x+${gap}$을 대입한다. $${right}(x+${gap})=-${down}x$이므로 $(${right}+${down})x=-${right * gap}$, 즉 $x=${x}$이다. 따라서 $y=${x}+${gap}=${y}$이다. 원래 점의 곱은 $a=(${x})\\times${y}=${a}$이고, $\\mathrm{Q}$의 곱은 $b=(${x}+${right})\\times${y}=${b}$이다. $\\mathrm{R}$에서도 $(${x})\\times(${y}-${down})=${b}$이므로 같은 값이 나온다. 따라서 $a+b=${a}+(${b})=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [right, down, gap] = readNumbers(
        stem,
        /오른쪽으로 \$(\d+)\$만큼.*아래쪽으로 \$(\d+)\$만큼.*y-x=(\d+)/,
      );
      const y = (down * gap) / (right + down);
      const x = y - gap;
      const productP = x * y;
      const productQ = (x + right) * y;
      const productR = x * (y - down);
      return productP && productQ && productQ === productR
        ? productP + productR
        : NaN;
    },
  }),
];
