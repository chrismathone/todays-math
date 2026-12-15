import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_POLYGON_ANGLE_MCQ = [
  nativeNumericChoice({
    key: "regular-polygon-entry-count-after-mixing-interior-and-exterior",
    title: "정다각형에서 내각과 외각을 섞어 적은 기록",
    grade: "중1",
    section: "다각형의 내각과 외각",
    difficulty: "심화하",
    basis:
      "외각의 합을 기준으로 내각을 대신 쓸 때마다 늘어나는 양을 계산해 내각을 선택한 꼭짓점 수를 복원한다.",
    make(rng) {
      const sides = pick(rng, [6, 8, 9, 10, 12, 15, 18, 20, 24]);
      const interiors = intBetween(rng, 3, sides - 2);
      const exterior = 360 / sides;
      const interior = 180 - exterior;
      const difference = interior - exterior;
      const sum = 360 + interiors * difference;
      return {
        parameters: { sides, sum },
        stem: `정$${sides}$각형의 각 꼭짓점에서 내각과 외각 중 하나만 골라 그 크기를 기록했다. 기록한 각의 크기의 합은 $${sum}^\\circ$이다. 내각의 크기를 적은 꼭짓점은 몇 개인가?`,
        answer: interiors,
        distractors: [interiors - 2, interiors - 1, interiors + 1, sides],
        solution: `외각은 하나에 $360^\\circ\\div${sides}=${exterior}^\\circ$이고, 내각은 하나에 $180^\\circ-${exterior}^\\circ=${interior}^\\circ$이다. 전부 외각으로 기록하면 합은 $360^\\circ$이다. 한 꼭짓점에서 외각 대신 내각을 기록할 때마다 합이 $${interior}^\\circ-${exterior}^\\circ=${difference}^\\circ$ 늘어난다. 실제로 늘어난 양은 $${sum}^\\circ-360^\\circ=${sum - 360}^\\circ$이므로 내각을 기록한 꼭짓점은 $${sum - 360}\\div${difference}=${interiors}$개이다.`,
      };
    },
    solve(stem) {
      const [sides, sum] = readNumbers(
        stem,
        /정\$(\d+)\$각형.*크기의 합은 \$(\d+)\^\\circ\$/,
      );
      for (let k = 0; k <= sides; k++) {
        // The unknown split must account for all recorded angles.
        const scaledInteriors = k * (180 * sides - 360);
        const scaledExteriors = (sides - k) * 360;
        if (scaledInteriors + scaledExteriors === sum * sides) return k;
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "polygon-diagonal-split-from-difference-of-interior-angle-sums",
    title: "대각선으로 나뉜 두 다각형의 내각 합 차와 변의 수",
    grade: "중1",
    section: "다각형의 내각과 외각",
    difficulty: "심화하",
    basis:
      "나뉜 두 도형에서 대각선이 각각 변으로 한 번씩 들어감을 알아내고, 내각 합 차로 두 변의 개수 차를 구한다.",
    make(rng) {
      const small = intBetween(rng, 5, 10);
      const difference = intBetween(rng, 2, 7);
      const large = small + difference;
      const original = small + large - 2;
      const angleDifference = 180 * difference;
      return {
        parameters: { original, angleDifference },
        stem: `볼록한 $${original}$각형을 대각선 하나로 두 다각형으로 나누었다. 나뉜 두 다각형의 내각의 크기의 합은 서로 $${angleDifference}^\\circ$ 차이 난다. 내각의 크기의 합이 더 작은 다각형의 변은 몇 개인가?`,
        answer: small,
        distractors: [small - 2, small - 1, small + 1, large],
        solution: `원래의 변 $${original}$개는 둘 중 한쪽에만 남고, 새 대각선은 양쪽에 각각 변 하나로 들어간다. 따라서 두 다각형의 변의 수를 더하면 $${original}+2=${original + 2}$이다. 다각형의 변이 하나 늘면 내각의 합이 $180^\\circ$씩 늘어나므로, 두 다각형의 변의 수의 차는 $${angleDifference}\\div180=${difference}$이다. 더 작은 쪽의 변을 두 번 센 수는 $${original + 2}-${difference}=${2 * small}$이므로 변은 $${2 * small}\\div2=${small}$개이다.`,
      };
    },
    solve(stem) {
      const [original, angleDifference] = readNumbers(
        stem,
        /볼록한 \$(\d+)\$각형.*내각의 크기의 합은 서로 \$(\d+)\^\\circ\$/,
      );
      // Try each diagonal from one corner by the number of edges on one arc.
      for (let arc = 2; arc <= original - 2; arc++) {
        const trianglesA = arc - 1;
        const trianglesB = original - arc - 1;
        if (Math.abs(trianglesA - trianglesB) * 180 === angleDifference)
          return Math.min(arc, original - arc) + 1;
      }
      return NaN;
    },
  }),
];
