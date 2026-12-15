import { gcd, lcm } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "이차방정식의 활용";
const integers = (low: number, high: number) =>
  Array.from({ length: high - low + 1 }, (_, index) => low + index);

const rodCases = integers(45, 360).flatMap((length) => {
  const legs = integers(1, length - 1).flatMap((distance) => {
    const height = Math.sqrt(length ** 2 - distance ** 2);
    return Number.isInteger(height) ? [{ distance, height }] : [];
  });
  return legs.flatMap(({ distance: a, height: h }) =>
    legs.flatMap(({ distance: b, height: k }) => {
      if (b <= a) return [];
      const farther = b - a;
      const dropped = h - k;
      const slope = farther / dropped;
      if (
        farther >= a ||
        !Number.isInteger(slope) ||
        slope < 2 ||
        slope > 8 ||
        new Set([a, b, h, k, a - farther]).size !== 5
      )
        return [];
      return [{ length, a, h, b, k, farther, dropped, slope }];
    }),
  );
});

const coprimeSplits = (sum: number) =>
  integers(1, sum - 1).flatMap((first) => {
    const second = sum - first;
    return gcd(first, second) === 1 ? [[first, second]] : [];
  });

const signalCases = integers(2, 12).flatMap((u) =>
  integers(3, 14).flatMap((v) => {
    if (gcd(u, v) !== 1) return [];
    const sum = u + v;
    const product = u * v;
    const sameCount = coprimeSplits(sum);
    const sameProduct = integers(1, product).flatMap((first) => {
      const second = product / first;
      return Number.isInteger(second) && gcd(first, second) === 1
        ? [[first, second]]
        : [];
    });
    return integers(2, 18).flatMap((interval) => {
      const first = interval * u;
      const second = interval * v;
      const again = interval * product;
      return integers(2, v - 1).flatMap((multiple) => {
        const observed = multiple * first;
        const distractors = [second, observed, interval, u] as const;
        if (observed > 320 || new Set([first, ...distractors]).size !== 5)
          return [];
        const alternativeSeen = (c: number, d: number, spacing: number) =>
          c * spacing !== first &&
          observed % (c * spacing) === 0 &&
          observed % (d * spacing) !== 0 &&
          observed < c * d * spacing;
        if (
          !sameCount.some(([c, d]) => {
            const spacing = again / (c * d);
            return Number.isInteger(spacing) && alternativeSeen(c, d, spacing);
          }) ||
          !sameCount.some(([c, d]) => alternativeSeen(c, d, interval)) ||
          !sameProduct.some(([c, d]) => alternativeSeen(c, d, interval))
        )
          return [];
        return [
          {
            first,
            second,
            again,
            observed,
            interval,
            flashes: sum - 2,
            distractors,
          },
        ];
      });
    });
  }),
);

export const M3_QUADRATIC_APPLICATIONS_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "quadratic-applications-sliding-rod-two-pythagorean-equations",
    title: "막대 양끝의 이동에서 원래 벽과의 거리 복원",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\mathrm{cm}`,
    basis:
      "같은 빗변을 가진 이동 전후의 피타고라스 식을 빼서 두 길이의 관계를 구하고, 이차방정식의 두 근을 실제 거리와 대조한다.",
    make(rng) {
      const base = pick(rng, rodCases);
      const scale = intBetween(rng, 1, 3);
      const { slope } = base;
      const length = base.length * scale;
      const a = base.a * scale;
      const b = base.b * scale;
      const h = base.h * scale;
      const k = base.k * scale;
      const farther = base.farther * scale;
      const dropped = base.dropped * scale;
      const displacementSquares = farther ** 2 + dropped ** 2;
      const intercept = displacementSquares / (2 * dropped);
      const coefficient = slope ** 2 + 1;
      const constant = length ** 2 - intercept ** 2;
      return {
        parameters: { length, farther, dropped },
        stem: tex`수평인 바닥과 수직인 벽에 길이가 $${length}\,\mathrm{cm}$인 곧은 막대의 양끝을 각각 댔다. 두 끝을 바닥과 벽에서 떼지 않고 움직였더니, 바닥 쪽 끝은 벽에서 $${farther}\,\mathrm{cm}$ 더 멀어지고 벽 쪽 끝은 $${dropped}\,\mathrm{cm}$ 내려갔다. 움직이기 전과 움직인 후에 두 끝은 모두 벽과 바닥이 만나는 곳에서 떨어져 있다. 움직이기 전 바닥 쪽 끝과 벽 사이의 거리를 구하시오.`,
        answer: a,
        distractors: [b, h, k, a - farther],
        solution: tex`움직이기 전 바닥 쪽 끝과 벽 사이의 거리를 $x\,\mathrm{cm}$, 벽 쪽 끝의 높이를 $y\,\mathrm{cm}$라 하자. $x>0$이고 움직인 뒤에도 벽 쪽 끝이 바닥보다 높으므로 $y>${dropped}$이다. 움직인 뒤의 두 길이는 각각 $(x+${farther})\,\mathrm{cm}$와 $(y-${dropped})\,\mathrm{cm}$이다.

벽과 바닥은 수직이고 막대의 길이는 일정하다. 따라서 피타고라스 정리에 의해 $x^2+y^2=${length ** 2}$이고 $(x+${farther})^2+(y-${dropped})^2=${length ** 2}$이다. 뒤의 식을 전개하고 앞의 식을 빼면 $${2 * farther}x-${2 * dropped}y+${displacementSquares}=0$이다. $${2 * dropped}y=${2 * farther}x+${displacementSquares}$의 양변을 $${2 * dropped}$로 나누면 $y=${slope}x+${intercept}$이다.

이를 처음 식에 대입하면 $x^2+(${slope}x+${intercept})^2=${length ** 2}$이다. 전개하여 정리하면 $${coefficient}x^2+${2 * slope * intercept}x-${constant}=0$이다. 양변을 $${coefficient}$로 나눈 식 $x^2+${farther}x-${a * b}=0$은 $(x-${a})(x+${b})=0$으로 인수분해된다. 따라서 $x=${a}$ 또는 $x=-${b}$이다.

거리는 양수이므로 $x=-${b}$는 제외한다. $x=${a}$이면 처음 두 길이는 $${a}\,\mathrm{cm}$와 $${h}\,\mathrm{cm}$이고, 나중의 두 길이는 $${b}\,\mathrm{cm}$와 $${k}\,\mathrm{cm}$로 모두 양수이다. 또한 $${a}^2+${h}^2=${b}^2+${k}^2=${length ** 2}$이므로 막대의 길이가 두 위치에서 같다. 따라서 구하는 거리는 $${a}\,\mathrm{cm}$이다.`,
      };
    },
    solve(stem) {
      const [length, farther, dropped] = readNumbers(
        stem,
        /길이가 \$(\d+)\\,\\mathrm\{cm\}\$인.*벽에서 \$(\d+)\\,\\mathrm\{cm\}\$ 더 멀어지고.*\$(\d+)\\,\\mathrm\{cm\}\$ 내려/,
      );
      if (length < 1 || length > 1080 || farther < 1 || dropped < 1) return NaN;
      // The height obtained by equating the lengths increases with distance,
      // so there can be at most one positive real solution. Check each integer
      // distance against the geometric model, without using the factorization.
      for (let x = 1; x + farther < length; x++) {
        const y = Math.sqrt(length ** 2 - x ** 2);
        if (!Number.isInteger(y) || y <= dropped) continue;
        if ((x + farther) ** 2 + (y - dropped) ** 2 === length ** 2) return x;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "quadratic-applications-periods-from-common-flash-and-count",
    title: "공통 점등 시각과 점등 횟수로 두 신호의 주기 복원",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    choiceUnit: tex`\,\text{초}`,
    basis:
      "공약수와 공배수에서 두 주기의 곱을, 점등 횟수의 합에서 주기의 합을 얻고, 한 신호만 켜졌다는 관측으로 두 근의 역할을 정한다.",
    make(rng) {
      const { first, second, again, flashes, interval, observed, distractors } =
        pick(rng, signalCases);
      const sum = first + second;
      const product = first * second;
      return {
        parameters: { again, flashes, interval, observed },
        stem: tex`가 신호와 나 신호는 시작 시각에 함께 한 번씩 켜지고, 그 뒤로는 각자의 주기마다 순간적으로 한 번씩 켜진다. 두 주기는 초 단위의 자연수이다. 다시 함께 켜진 첫 시각은 시작하고 $${again}$초 후이다. 시작 시각과 그 첫 재회 시각을 제외하면 그동안 두 신호가 켜진 횟수의 합은 $${flashes}$회이다. 시작 시각부터 자연수 초 간격으로 사진을 찍어 두 신호가 켜지는 모든 시각을 빠짐없이 찍을 수 있는 가장 긴 촬영 간격은 $${interval}$초이다. 시작하고 $${observed}$초 후에는 가 신호만 켜졌다. 가 신호의 주기를 구하시오.`,
        answer: first,
        distractors,
        solution: tex`가 신호의 주기를 $x$초, 나 신호의 주기를 $y$초라 하자. 각 신호가 켜지는 시각은 그 주기의 배수이다. 정해진 간격으로 모든 점등 시각을 찍으려면 촬영 간격이 두 주기를 모두 나누어야 한다. 따라서 $x$와 $y$의 최대공약수는 $${interval}$이다. 두 신호가 처음 다시 함께 켜진 시각으로부터 최소공배수는 $${again}$이다. 두 자연수의 곱은 최대공약수와 최소공배수의 곱이므로 $xy=${interval}\times${again}=${product}$이다.

재회 시각을 포함하고 시작 시각은 제외하면 가 신호는 $\dfrac{${again}}{x}$번, 나 신호는 $\dfrac{${again}}{y}$번 켜진다. 재회 시각에 두 신호가 한 번씩 켜지므로, 두 횟수의 합은 $${flashes}+2=${flashes + 2}$이다. 따라서 $\dfrac{${again}}{x}+\dfrac{${again}}{y}=${flashes + 2}$이고, 통분한 뒤 $xy=${product}$를 넣으면 $\dfrac{${again}(x+y)}{${product}}=\dfrac{x+y}{${interval}}=${flashes + 2}$이다. 곧 $x+y=${interval}\times${flashes + 2}=${sum}$이다.

$y=${sum}-x$이므로 $x(${sum}-x)=${product}$이다. 정리하면 $x^2-${sum}x+${product}=0$이고, $(x-${first})(x-${second})=0$이므로 $x=${first}$ 또는 $x=${second}$이다.

$${observed}$는 $${first}$의 배수이고 $${second}$의 배수가 아니다. 따라서 그때 가 신호만 켜지려면 가의 주기는 $${first}$초, 나의 주기는 $${second}$초이다. 이 두 주기의 최대공약수와 최소공배수는 각각 $${interval}$과 $${again}$이고, 재회 직전까지의 점등 횟수의 합도 $(${again / first}-1)+(${again / second}-1)=${flashes}$회이다. 그러므로 구하는 주기는 $${first}$초이다.`,
      };
    },
    solve(stem) {
      const [again, flashes, spacing, observed] = readNumbers(
        stem,
        /함께 켜진 첫 시각은 시작하고 \$(\d+)\$초 후.*횟수의 합은 \$(\d+)\$회.*가장 긴 촬영 간격은 \$(\d+)\$초.*시작하고 \$(\d+)\$초 후에는 가 신호만/,
      );
      if (again < 1 || again > 2808 || observed >= again || spacing < 1)
        return NaN;
      const periods = integers(1, again).filter((value) => again % value === 0);
      const matching = [];
      for (const first of periods) {
        if (observed % first !== 0) continue;
        for (const second of periods) {
          if (
            observed % second !== 0 &&
            gcd(first, second) === spacing &&
            lcm(first, second) === again &&
            again / first + again / second - 2 === flashes
          )
            matching.push(first);
        }
      }
      return matching.length === 1 ? matching[0] : NaN;
    },
  }),
];
