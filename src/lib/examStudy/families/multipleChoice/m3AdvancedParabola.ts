import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "이차함수 y=ax^2+bx+c의 그래프";
const tex = String.raw;
const shifts = [
  { span: 2, crossingOffset: 2 },
  { span: 2, crossingOffset: 3 },
  { span: 4, crossingOffset: 3 },
];

export const M3_ADVANCED_PARABOLA_MCQ = [
  nativeNumericChoice({
    key: "translated-parabola-crossing-select-an-intercept",
    title: "평행이동한 포물선과의 교점으로 한 절편 고르기",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "두 포물선의 공통 교점을 일반형에 대입하여 계수를 복원하고, 이차항이 소거된 높이 차의 부호로 두 x절편 중 한 점을 선택한다.",
    make(rng) {
      const { span, crossingOffset } = pick(rng, shifts);
      const a = intBetween(rng, 2, 4);
      const h = intBetween(rng, 2, 6);
      const radius = intBetween(rng, 4, 6);
      const m = h + crossingOffset;
      const height = a * (crossingOffset ** 2 - radius ** 2);
      const rise = a * span * (2 * crossingOffset - span);
      const absB = 2 * a * h;
      const k = a * radius ** 2;
      const c = a * h ** 2 - k;
      const axisLeft = h - radius;
      const answer = h + radius;
      const base = a * span * (2 * m - span);
      return {
        parameters: { a, span, rise, m, height },
        stem: tex`이차함수 $f(x)=${a}x^2+bx+c$와 $g(x)=f(x-${span})+${rise}$의 그래프는 한 점 $(${m},${height})$에서 만난다. $y=f(x)$의 그래프와 $x$축의 두 교점 중, 같은 $x$좌표에서 $y=g(x)$의 그래프보다 위에 있는 점의 $x$좌표를 구하시오.`,
        answer,
        distractors: [axisLeft, h, m, m + radius],
        solution: tex`교점에서 $f(${m})=g(${m})=${height}$이다. $g(${m})=f(${m - span})+${rise}$이므로 $f(${m})-f(${m - span})=${rise}$이다. 일반형을 대입하고 두 식에서 같은 상수항을 빼면 $${a}\bigl(${m}^2-${m - span}^2\bigr)+\bigl(${m}-${m - span}\bigr)b=${rise}$이다. 따라서 $${base}+${span}b=${rise}$, $b=-${absB}$이다. $f(${m})=${height}$에 대입하면 $c=${height}-${a}\times${m}^2+${absB}\times${m}=${c}$이다.

이제 $f(x)=${a}(x-${h})^2+${c}-${a}\times${h}^2=${a}(x-${h})^2-${k}$이다. $x$축 위에서는 $f(x)=0$이므로 $(x-${h})^2=${radius ** 2}$이다. $\bigl((x-${h})-${radius}\bigr)\bigl((x-${h})+${radius}\bigr)=0$이므로 두 교점의 $x$좌표는 $${h}-${radius}=${axisLeft}$와 $${h}+${radius}=${answer}$이다.

같은 $x$에서 어느 그래프가 위에 있는지는 $f(x)-g(x)$의 부호로 결정된다. $f(x)-g(x)=f(x)-f(x-${span})-${rise}$에서 $f(x)-f(x-${span})=${a}(2\times${span}x-${span ** 2})-${absB}\times${span}$이므로 이차항이 소거된다. 이 차는 기울기가 $${2 * a * span}$인 일차식이고 $x=${m}$일 때 $0$이므로 $f(x)-g(x)=${2 * a * span}(x-${m})$이다. 기울기가 양수이므로 $f(x)>g(x)$인 쪽은 $x>${m}$이다. $${axisLeft}<${m}<${answer}$이므로 조건에 맞는 교점의 $x$좌표는 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, span, rise, m, height] = readNumbers(
        stem,
        /f\(x\)=(\d+)x\^2\+bx\+c.*g\(x\)=f\(x-(\d+)\)\+(\d+).*\$\((\d+),(-?\d+)\)\$/,
      );
      const earlier = m - span;
      const b = (rise - a * (m ** 2 - earlier ** 2)) / span;
      const c = height - (a * m + b) * m;
      const rootWidth = Math.sqrt(b ** 2 - 4 * a * c);
      const f = (x: number) => (a * x + b) * x + c;
      const roots = [-1, 1]
        .map((sign) => (-b + sign * rootWidth) / (2 * a))
        .filter((x) => f(x) > f(x - span) + rise);
      return roots.length === 1 ? roots[0]! : NaN;
    },
  }),
  nativeNumericChoice({
    key: "parabola-and-line-recover-chord-from-two-axes",
    title: "원래 대칭축과 교점의 가운데로 교점 사이 간격 복원",
    grade: "중3",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "원래 포물선의 축과 직선을 뺀 식의 축을 구별해 이차항 계수를 복원하고, 중앙의 높이 차로 두 교점의 가로 간격을 계산한다.",
    make(rng) {
      const a = intBetween(rng, 1, 3);
      const h = intBetween(rng, 4, 7);
      const offset = pick(rng, [-3, -2, 2, 3]);
      const radius = intBetween(rng, 2, 4);
      const center = h + offset;
      const slope = 2 * a * offset;
      const gap = a * radius ** 2;
      const answer = 2 * radius;
      const wrong = [
        ...new Set([
          radius,
          4 * radius,
          2 * gap,
          2 * (radius + Math.abs(offset)),
          answer + 1,
          answer - 1,
        ]),
      ].filter((n) => n !== answer);
      return {
        parameters: { h, center, slope, gap },
        stem: tex`이차함수 $f(x)=ax^2+bx+c$ ($a>0$)의 그래프의 대칭축은 $x=${h}$이다. 이 그래프와 직선 $y=${slope}x+5$가 만나는 서로 다른 두 점의 $x$좌표의 평균은 $${center}$이다. $x=${center}$에서 $y=f(x)$의 그래프가 이 직선보다 $${gap}$만큼 아래에 있을 때, 두 교점의 $x$좌표의 차의 절댓값을 구하시오.`,
        answer,
        distractors: [wrong[0]!, wrong[1]!, wrong[2]!, wrong[3]!],
        solution: tex`직선의 식을 뺀 함수 $H(x)=f(x)-(${slope}x+5)$를 생각하자. $H(x)=0$을 만족하는 $x$가 두 교점의 $x$좌표이다. 이 두 값은 포물선 $y=H(x)$에서 높이가 모두 $0$인 서로 다른 두 점의 $x$좌표이므로, 그 평균 $${center}$가 $y=H(x)$의 대칭축의 $x$좌표이다. 또 $H(${center})=-${gap}$이고 직선을 빼도 이차항의 계수는 $a$이므로 $H(x)=a(x-${center})^2-${gap}$이다.

처음 포물선의 대칭축은 $x=${h}$이므로 $f(x)=a(x-${h})^2+k$로 쓸 수 있다. 이를 전개하면 일차항의 계수는 $-${2 * h}a$이다. 따라서 직선의 식을 뺀 $H(x)$의 일차항의 계수는 $-${2 * h}a-(${slope})$이다. 한편 $a(x-${center})^2-${gap}$을 전개한 일차항의 계수는 $-${2 * center}a$이다. 두 계수가 같으므로 $2(${center}-${h})a=${slope}$, $a=\dfrac{${slope}}{${2 * offset}}=${a}$이다.

따라서 $H(x)=0$은 $${a}(x-${center})^2-${gap}=0$, 즉 $(x-${center})^2=${radius ** 2}$이다. 두 해는 $${center}-${radius}=${center - radius}$와 $${center}+${radius}=${center + radius}$이다. 두 점의 $x$좌표의 차의 절댓값은 $(${center}+${radius})-(${center}-${radius})=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [h, slope, center, printedCenter, gap] = readNumbers(
        stem,
        /대칭축은 \$x=(\d+)\$.*y=(-?\d+)x\+5.*평균은 \$(\d+)\$이다\. \$x=(\d+)\$.*\$(\d+)\$만큼 아래/,
      );
      if (center !== printedCenter || center === h) return NaN;
      const twiceA = slope / (center - h);
      if (twiceA <= 0) return NaN;
      return Math.sqrt((8 * gap) / twiceA);
    },
  }),
];
