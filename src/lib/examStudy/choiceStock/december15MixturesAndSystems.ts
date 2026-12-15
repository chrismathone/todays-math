import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const mixtures = "일차부등식의 활용(농도)";
const systems = "연립방정식의 풀이";

export const DECEMBER_15_MIXTURE_AND_SYSTEM_CONSTRUCTIONS = [
  construction({
    key: "meet-two-final-concentration-limits-by-returning-some-of-the-mixed-liquid",
    title: "먼저 섞은 소금물의 일부를 되돌려 두 통의 농도 맞추기",
    grade: "중2",
    section: mixtures,
    difficulty: "심화중",
    basis:
      "되돌려 보내는 액체의 농도가 섞기 전과 다르므로 한 통의 최종 농도와 두 통의 소금량 보존을 함께 이용한다.",
    stem: tex`가 통에 $20\%$ 소금물 $150$ g, 나 통에 $10\%$ 소금물 $100$ g이 있다. 가에서 나로 $x$ g을 옮겨 잘 섞은 뒤, 나에서 가로 같은 무게 $x$ g을 되돌린다. 이때 가 통의 농도는 $18\%$ 이하, 나 통의 농도는 $14\%$ 이하이다. 가능한 양의 정수 $x$는 몇 개인가?`,
    answer: 24,
    distractors: [23, 25, 42, 66],
    solution: tex`나 통에서는 고르게 섞은 소금물을 덜어내므로 되돌리기 전후에 농도가 같다. 마지막에 나 통에 남는 소금은 $100(10+0.2x)/(100+x)$ g이다. 두 통을 합친 소금이 $40$ g이고 마지막에 가 통에 든 소금물은 $150$ g이므로, 가 통의 농도가 $18\%$ 이하이려면 가 통의 소금이 $27$ g 이하여야 한다. 따라서 나 통의 소금은 $13$ g 이상이고, 나 통의 농도가 $14\%$ 이하이므로 $14$ g 이하여야 한다. $13\le(1000+20x)/(100+x)\le14$에서 $300\le7x$, $6x\le400$이다. 따라서 $x$는 $43$부터 $66$까지 $24$개이다.`,
    solve(stem) {
      const [aRate, aMass, bRate, bMass, capA, capB] = readNumbers(
        stem,
        /\$(\d+)\\%\$ 소금물 \$(\d+)\$ g, 나 통에 \$(\d+)\\%\$ 소금물 \$(\d+)\$ g.*가 통의 농도는 \$(\d+)\\%\$ 이하, 나 통의 농도는 \$(\d+)\\%\$ 이하/,
      );
      let count = 0;
      for (let transfer = 1; transfer <= aMass; transfer++) {
        const mixedMass = bMass + transfer;
        const mixedSalt = bMass * bRate + transfer * aRate;
        const finalA =
          (aMass - transfer) * aRate * mixedMass + transfer * mixedSalt;
        if (finalA <= aMass * capA * mixedMass && mixedSalt <= capB * mixedMass)
          count++;
      }
      return count;
    },
  }),
  construction({
    key: "bound-evaporation-from-a-fixed-sample-that-is-later-diluted",
    title: "물을 증발시킨 뒤 일정량을 덜어 묽게 할 때 필요한 증발량",
    grade: "중2",
    section: mixtures,
    difficulty: "심화중",
    basis:
      "물만 증발한 용액에서 고정된 양을 덜 수 있는지 확인하고, 덜어낸 소금량으로 다시 물을 탄 뒤의 농도를 구한다.",
    stem: tex`$12\%$ 소금물 $200$ g에서 물만 $x$ g 증발시켰다. 잘 저은 뒤 남은 소금물에서 $140$ g을 덜어 다른 통에 옮기고, 그 통에 물 $20$ g을 더했다. 그 통의 마지막 소금물 농도가 $13\%$ 이상 $16\%$ 미만이 되도록 하는 양의 정수 $x$는 몇 개인가?`,
    answer: 22,
    distractors: [21, 23, 29, 30],
    solution: tex`증발 뒤 소금은 여전히 $24$ g이고 전체 무게는 $(200-x)$ g이다. $140$ g을 덜 수 있어야 하므로 $x\le60$이다. 그중 $140$ g에 포함된 소금은 $24\cdot140/(200-x)$ g이고, 물을 더한 뒤 무게는 $160$ g이다. 마지막 농도를 백분율로 나타내면 $2100/(200-x)$이다. $13\le2100/(200-x)<16$에서 $13x\ge500$이고 $16x<1100$이다. 이 조건과 $x\le60$을 함께 만족하는 양의 정수는 $39$부터 $60$까지 $22$개이다.`,
    solve(stem) {
      const [rate, mass, sample, water, lower, upper] = readNumbers(
        stem,
        /\$(\d+)\\%\$ 소금물 \$(\d+)\$ g.*\$(\d+)\$ g을 덜어.*물 \$(\d+)\$ g을 더했다.*\$(\d+)\\%\$ 이상 \$(\d+)\\%\$ 미만/,
      );
      let count = 0;
      for (let evaporated = 1; evaporated <= mass - sample; evaporated++) {
        const remaining = mass - evaporated;
        const saltTimes100 = rate * mass * sample;
        const weight = (sample + water) * remaining;
        if (lower * weight <= saltTimes100 && saltTimes100 < upper * weight)
          count++;
      }
      return count;
    },
  }),
  construction({
    key: "solve-two-linear-systems-from-an-unordered-distance-between-unknowns",
    title: "두 해의 차의 절댓값에서 나뉘는 연립방정식",
    grade: "중2",
    section: systems,
    difficulty: "심화중",
    basis:
      "절댓값으로 주어진 차의 두 방향을 별도 연립방정식으로 풀어 가능한 결과를 빠짐없이 구한다.",
    stem: "두 자연수 $x,y$가 $2x+3y=35$와 $|x-y|=5$를 만족한다. 가능한 $x^2+y^2$의 값을 모두 더하면?",
    answer: 222,
    distractors: [97, 125, 194, 236],
    solution:
      "$x$가 더 크면 $x-y=5$이다. $x=y+5$를 첫 식에 대입하면 $5y+10=35$이므로 $(x,y)=(10,5)$이다. $y$가 더 크면 $y-x=5$이다. $y=x+5$를 대입하면 $5x+15=35$이므로 $(x,y)=(4,9)$이다. 따라서 가능한 제곱의 합은 $125$와 $97$이고, 두 값의 합은 $222$이다.",
    solve(stem) {
      const [a, b, total, diff] = readNumbers(
        stem,
        /\$(\d+)x\+(\d+)y=(\d+)\$와 \$\|x-y\|=(\d+)\$/,
      );
      const results = new Set<number>();
      for (let x = 1; a * x < total; x++)
        for (let y = 1; a * x + b * y <= total; y++)
          if (a * x + b * y === total && Math.abs(x - y) === diff)
            results.add(x * x + y * y);
      return [...results].reduce((sum, value) => sum + value, 0);
    },
  }),
  construction({
    key: "isolate-two-object-weights-by-canceling-an-unweighed-common-bag",
    title: "공통으로 쓴 주머니의 무게를 없애고 다시 복원하기",
    grade: "중2",
    section: systems,
    difficulty: "심화중",
    basis:
      "세 측정에 공통으로 들어간 주머니 무게를 빼서 두 물건에 대한 연립방정식을 만든 뒤 주머니 무게를 구한다.",
    stem: "매번 같은 빈 주머니에 나무 구슬과 유리 구슬을 넣어 세 번 무게를 쟀다. 같은 종류의 구슬은 무게가 같다. 나무 구슬 $2$개와 유리 구슬 $1$개를 넣으면 전체가 $31$ g, 나무 구슬 $1$개와 유리 구슬 $3$개를 넣으면 전체가 $46$ g, 나무 구슬 $4$개와 유리 구슬 $2$개를 넣으면 전체가 $56$ g이다. 빈 주머니의 무게는 몇 g인가?",
    answer: 6,
    distractors: [5, 7, 11, 25],
    solution:
      "나무 구슬 한 개를 $x$ g, 유리 구슬 한 개를 $y$ g이라 하자. 둘째 측정과 첫째 측정의 차로 $-x+2y=15$, 셋째 측정과 첫째 측정의 차로 $2x+y=25$를 얻는다. 첫 식의 두 배를 둘째 식에 더하면 $5y=55$가 되어 $y=11$, $x=7$이다. 첫째 측정에서 구슬 무게 $2\\cdot7+11=25$ g을 빼면 빈 주머니는 $6$ g이다.",
    solve(stem) {
      const [a, b, w1, c, d, w2, e, f, w3] = readNumbers(
        stem,
        /나무 구슬 \$(\d+)\$개와 유리 구슬 \$(\d+)\$개.*전체가 \$(\d+)\$ g, 나무 구슬 \$(\d+)\$개와 유리 구슬 \$(\d+)\$개.*전체가 \$(\d+)\$ g, 나무 구슬 \$(\d+)\$개와 유리 구슬 \$(\d+)\$개.*전체가 \$(\d+)\$ g/,
      );
      const leftA = c - a;
      const leftB = e - a;
      const rightA = d - b;
      const rightB = f - b;
      const determinant = leftA * rightB - leftB * rightA;
      if (!determinant) return NaN;
      const wood = ((w2 - w1) * rightB - (w3 - w1) * rightA) / determinant;
      const glass = (leftA * (w3 - w1) - leftB * (w2 - w1)) / determinant;
      return wood > 0 && glass > 0 ? w1 - a * wood - b * glass : NaN;
    },
  }),
];
