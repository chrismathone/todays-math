import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_INCIDENCE_MCQ = [
  nativeNumericChoice({
    key: "inner-collinear-gap-from-all-six-distances",
    title: "네 점 사이의 거리 합에서 가운데 선분의 길이 찾기",
    grade: "중1",
    section: "점, 선, 면",
    difficulty: "심화하",
    basis:
      "이웃한 점 사이의 세 길이가 가능한 모든 두 점 사이의 거리에 각각 몇 번 들어가는지 파악한다.",
    make(rng) {
      const middle = intBetween(rng, 4, 13);
      const whole = middle + intBetween(rng, 8, 23);
      const sum = 3 * whole + middle;
      return {
        parameters: { whole, sum },
        stem: `한 직선 위에 네 점 $\\mathrm{A,B,C,D}$가 이 순서대로 있다. 선분 $\\overline{\\mathrm{AD}}$의 길이는 $${whole}$이다. 네 점에서 두 점을 고르는 여섯 가지 경우마다 두 점 사이의 거리를 쟀더니 모두 자연수였고, 거리의 합이 $${sum}$이었다. 선분 $\\overline{\\mathrm{BC}}$의 길이는?`,
        answer: middle,
        distractors: [middle - 2, middle + 1, whole + 1, whole],
        solution: `여섯 선분 중 $\\overline{\\mathrm{AB}}$를 포함하는 것은 $\\overline{\\mathrm{AB}},\\overline{\\mathrm{AC}},\\overline{\\mathrm{AD}}$의 세 개이다. $\\overline{\\mathrm{CD}}$도 세 개에 포함되지만, 가운데의 $\\overline{\\mathrm{BC}}$는 $\\overline{\\mathrm{AC}},\\overline{\\mathrm{AD}},\\overline{\\mathrm{BC}},\\overline{\\mathrm{BD}}$의 네 개에 포함된다. 따라서 전체 거리의 합은 $\\overline{\\mathrm{AD}}$를 세 번 세고 $\\overline{\\mathrm{BC}}$를 한 번 더 센 것이다. $\\overline{\\mathrm{BC}}=${sum}-3\\times${whole}=${middle}$이다.`,
      };
    },
    solve(stem) {
      const [whole, total] = readNumbers(
        stem,
        /길이는 \$(\d+)\$이다.*거리의 합이 \$(\d+)\$/,
      );
      const gaps = new Set<number>();
      for (let b = 1; b < whole - 1; b++) {
        for (let c = b + 1; c < whole; c++) {
          const points = [0, b, c, whole];
          const sum = points.reduce(
            (subtotal, point, index) =>
              subtotal +
              points
                .slice(index + 1)
                .reduce((n, other) => n + other - point, 0),
            0,
          );
          if (sum === total) gaps.add(c - b);
        }
      }
      return gaps.size === 1 ? [...gaps][0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "new-point-lines-excluding-existing-secants",
    title: "점을 하나 더 표시한 뒤 새로 생기는 직선",
    grade: "중1",
    section: "점, 선, 면",
    difficulty: "심화하",
    basis:
      "새 점을 지나는 직선 중 두 점 이상을 지나던 직선은 이전에도 정해져 있었음을 이용한다.",
    make(rng) {
      const a = intBetween(rng, 4, 8);
      const b = intBetween(rng, 5, 9);
      const old = intBetween(rng, 2, Math.min(a, b) - 1);
      const total = a + b + 1;
      const answer = total - 2 * old;
      return {
        parameters: { a, b, old },
        stem: `두 직선의 교점에 점 $\\mathrm{O}$를 표시하고, 두 직선 위에 $\\mathrm{O}$를 제외한 점을 각각 $${a}$개, $${b}$개 표시했다. 표시한 두 점을 지나는 직선을 모두 그었다. 처음의 두 직선 밖에 새 점 $\\mathrm{P}$를 표시했다. 앞서 그린 직선 중 $\\mathrm{P}$를 지나는 것은 $${old}$개이다. 처음에 표시했던 점과 $\\mathrm{P}$를 한 점씩 짝지어 직선을 더 그릴 때, 새로 생기는 서로 다른 직선은 몇 개인가?`,
        answer,
        distractors: [answer - 1, total - old, total, total + 1],
        solution: `새 점 $\\mathrm{P}$가 처음의 두 직선 밖에 있으므로 $\\mathrm{P}$를 지나는 직선은 처음의 각 직선을 한 점에서만 만날 수 있다. 따라서 앞서 그린 직선 중 $\\mathrm{P}$를 지나는 $${old}$개는 각각 처음의 표시점 두 개를 지나고, 이 두 점은 $\\mathrm{O}$가 아니다. 이처럼 이미 그린 직선에 있는 $${2 * old}$개의 표시점을 빼면 나머지 표시점마다 서로 다른 새 직선이 생긴다. 따라서 $\\mathrm{O}$를 포함한 처음 표시점 가운데 $${a}+${b}+1-${2 * old}=${answer}$개가 새 직선을 하나씩 만든다.`,
      };
    },
    solve(stem) {
      const [a, b, old] = readNumbers(
        stem,
        /점을 각각 \$(\d+)\$개, \$(\d+)\$개.*앞서 그린 직선 중.*\$(\d+)\$개이다/,
      );
      const first = Array.from({ length: a }, (_, i) => i);
      const second = Array.from({ length: b }, (_, i) => (i < old ? i : a + i));
      const throughNewPoint = [...first, ...second, -1];
      return [...new Set(throughNewPoint)].filter(
        (line) =>
          throughNewPoint.filter((candidate) => candidate === line).length ===
          1,
      ).length;
    },
  }),
];
