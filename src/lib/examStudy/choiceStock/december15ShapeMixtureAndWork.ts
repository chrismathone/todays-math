import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const section = "일차방정식의 활용(도형, 농도, 일)";

export const DECEMBER_15_SHAPE_MIXTURE_AND_WORK_CONSTRUCTIONS = [
  construction({
    key: "recover-a-rectangular-notch-area-from-the-change-in-outer-perimeter",
    title: "가장자리를 파낸 종이에서 둘레로 남은 넓이 구하기",
    grade: "중1",
    section,
    difficulty: "심화중",
    basis:
      "파낸 곳의 입구가 사라진 자리에 같은 길이의 안쪽 변이 생기므로 깊이 두 개만 둘레에 더해진다.",
    stem: tex`가로 $16\,\mathrm{cm}$, 세로 $10\,\mathrm{cm}$인 직사각형 종이의 위쪽 가장자리 한가운데에서 직사각형 모양으로 파냈다. 파낸 부분의 입구는 위쪽 가장자리의 양 끝에 닿지 않고, 안쪽으로 파인 깊이는 입구 너비보다 $2\,\mathrm{cm}$ 짧다. 종이에 남은 부분의 둘레는 $62\,\mathrm{cm}$이다. 남은 넓이는 몇 $\mathrm{cm}^2$인가?`,
    answer: 125,
    distractors: [111, 135, 140, 153],
    solution: tex`처음 둘레는 $2(16+10)=52\,\mathrm{cm}$이다. 파인 입구 길이만큼 위쪽 변이 없어지지만 파인 곳의 가장 안쪽에는 같은 길이의 변이 생긴다. 따라서 깊이를 $d\,\mathrm{cm}$라 하면 남은 둘레는 $52+2d=62$이다. $d=5$이므로 입구 너비는 $7\,\mathrm{cm}$이고, 남은 넓이는 $16\cdot10-7\cdot5=125\,\mathrm{cm}^2$이다.`,
    solve(stem) {
      const [width, height, difference, perimeter] = readNumbers(
        stem,
        /가로 \$(\d+)\\,\\mathrm\{cm\}\$, 세로 \$(\d+)\\,\\mathrm\{cm\}\$.*너비보다 \$(\d+)\\,\\mathrm\{cm\}\$ 짧다.*둘레는 \$(\d+)\\,\\mathrm\{cm\}\$/,
      );
      const depth = perimeter / 2 - width - height;
      const opening = depth + difference;
      if (depth <= 0 || depth >= height || opening >= width) return NaN;
      return width * (height - depth) + (width - opening) * depth;
    },
  }),
  construction({
    key: "infer-rejected-prints-from-an-uninterrupted-two-machine-schedule",
    title: "인쇄 속도와 재인쇄 시간을 함께 써서 불량 장수 구하기",
    grade: "중1",
    section,
    difficulty: "심화중",
    basis:
      "첫 기계의 인쇄 장수와 쓸 수 있는 장수를 구분해 둘째 기계가 처리할 일의 양을 정한다.",
    stem: tex`서로 다른 내용의 인쇄물 $300$장이 필요하다. 인쇄기 가는 분당 $20$장을 인쇄하지만 이번에 인쇄한 것의 $\dfrac14$은 쓸 수 없었다. 가를 멈춘 뒤 바로 인쇄기 나를 사용했다. 나는 쓸 수 없는 장과 가가 아직 인쇄하지 않은 장을 모두 분당 $10$장씩 문제없이 인쇄했다. 가를 시작한 때부터 나를 마칠 때까지 $24$분 걸렸다면, 가가 인쇄한 장 중 쓸 수 없는 것은 몇 장인가?`,
    answer: 60,
    distractors: [45, 50, 75, 120],
    solution: tex`가를 $t$분 사용하면 총 $20t$장을 인쇄하고 쓸 수 있는 것은 그중 $15t$장이다. 나가 인쇄할 장수는 불량을 다시 인쇄하는 것까지 포함해 $300-15t$장이다. 두 기계의 시간이 합해서 $24$분이므로 $t+(300-15t)/10=24$이다. 이를 풀면 $t=12$이다. 가가 인쇄한 $240$장 중 $1/4$인 $60$장을 쓸 수 없다.`,
    solve(stem) {
      const [total, firstRate, num, den, secondRate, minutes] = readNumbers(
        stem,
        /인쇄물 \$(\d+)\$장.*분당 \$(\d+)\$장을.*\\dfrac(\d)(\d).*분당 \$(\d+)\$장씩.*\$(\d+)\$분/,
      );
      const rejectedPerMinute = (firstRate * num) / den;
      const slope = firstRate - secondRate - rejectedPerMinute;
      const printedMinutes = (total - secondRate * minutes) / slope;
      return printedMinutes > 0 && printedMinutes < minutes
        ? printedMinutes * rejectedPerMinute
        : NaN;
    },
  }),
  construction({
    key: "solve-a-split-when-water-is-added-to-one-part-and-evaporates-from-the-other",
    title: "한쪽에는 물을 더하고 다른 쪽에서는 증발시킨 뒤 처음 배분량 구하기",
    grade: "중1",
    section,
    difficulty: "심화상",
    basis:
      "두 부분을 다시 섞어도 소금량은 그대로이며, 더한 물과 증발한 물의 기준이 다르다.",
    stem: tex`$20\%$ 소금물 $280\,\mathrm{g}$을 가 통과 나 통에 나누어 담았다. 가 통에는 그 통에 담은 소금물 무게의 $\dfrac12$만큼 물을 넣었다. 나 통에서는 그 통에 담은 소금물에 들어 있던 물 무게의 $\dfrac14$만 증발시켰다. 두 통의 액체를 남김없이 섞었더니 농도가 $16\%$였다. 처음에 나 통에 담은 소금물은 몇 $\mathrm{g}$인가?`,
    answer: 100,
    distractors: [56, 70, 90, 180],
    solution: tex`처음 소금은 $280\cdot0.2=56\,\mathrm{g}$이고 끝까지 그대로이다. 마지막 농도가 $16\%$이므로 전체 소금물은 $56/0.16=350\,\mathrm{g}$이다. 처음 나 통에 $x\,\mathrm{g}$을 담았다면 가 통에는 $(280-x)/2\,\mathrm{g}$의 물을 더했다. 나 통에서 증발한 것은 그 통의 소금물 무게의 $80\%$인 물 중 $1/4$, 즉 $0.2x\,\mathrm{g}$이다. $280+(280-x)/2-0.2x=350$을 풀면 $x=100$이다.`,
    solve(stem) {
      const [first, total, p, q, r, s, last] = readNumbers(
        stem,
        /\$(\d+)\\%\$ 소금물 \$(\d+)\\,\\mathrm\{g\}\$.*\\dfrac(\d)(\d)\$만큼 물을 넣었다.*\\dfrac(\d)(\d)\$만 증발.*농도가 \$(\d+)\\%\$/,
      );
      const waterLeft = (n: number) =>
        (total - n) * (100 + (100 * p) / q) +
        n * (100 - ((100 - first) * r) / s);
      const finalMass100 = (100 * total * first) / last;
      const n = (finalMass100 - waterLeft(0)) / (waterLeft(1) - waterLeft(0));
      return n > 0 && n < total ? n : NaN;
    },
  }),
  construction({
    key: "restore-a-divider-height-from-compartments-with-a-partially-blocked-cross-section",
    title: "칸막이 너머에서 물에 잠긴 고체를 고려해 높이 복원",
    grade: "중1",
    section,
    difficulty: "심화상",
    basis:
      "두 수면의 높이 차를 칸막이 높이와 연결하고, 나 칸의 물이 고체를 덮었는지 부피로 판단한다.",
    stem: tex`밑바닥 높이가 같고 벽이 수직인 물통의 두 칸 가, 나가 있다. 바닥 넓이는 각각 $120\,\mathrm{cm}^2$, $180\,\mathrm{cm}^2$이다. 두 칸 사이의 칸막이는 바깥 벽보다 낮다. 나 칸의 바닥에는 밑면 넓이 $60\,\mathrm{cm}^2$, 높이 $4\,\mathrm{cm}$인 직육면체 고체가 고정돼 있다. 처음에 가는 비어 있고 나에는 물이 $120\,\mathrm{cm}^3$ 있다. 가에 물을 $1500\,\mathrm{cm}^3$ 부었더니 가의 수면은 칸막이 꼭대기에 닿고 나의 수면은 그보다 $3\,\mathrm{cm}$ 낮았다. 물이 통 바깥으로 넘치지 않았을 때 칸막이의 높이는 몇 $\mathrm{cm}$인가?`,
    answer: 8,
    distractors: [5, 6, 7, 9],
    solution: tex`최종 물 부피는 $120+1500=1620\,\mathrm{cm}^3$이다. 나의 수심이 $4\,\mathrm{cm}$ 이하라면 가의 수심은 $7\,\mathrm{cm}$ 이하이고 나에서는 고체가 차지한 바닥을 제외한 넓이가 $120\,\mathrm{cm}^2$이다. 그때 물은 최대 $120\cdot7+120\cdot4=1320\,\mathrm{cm}^3$이어서 실제보다 작다. 따라서 고체는 모두 물에 잠겼다. 칸막이 높이를 $h\,\mathrm{cm}$라 하면 두 칸의 물 부피를 더한 값은 $120h+180(h-3)-60\cdot4$이다. 이것이 $1620$이므로 $300h=2400$에서 $h=8$이다.`,
    solve(stem) {
      const [areaA, areaB, solidArea, solidHeight, start, poured, difference] =
        readNumbers(
          stem,
          /각각 \$(\d+)\\,\\mathrm\{cm\}\^2\$, \$(\d+)\\,\\mathrm\{cm\}\^2\$.*밑면 넓이 \$(\d+)\\,\\mathrm\{cm\}\^2\$, 높이 \$(\d+)\\,\\mathrm\{cm\}\$.*물이 \$(\d+)\\,\\mathrm\{cm\}\^3\$.*물을 \$(\d+)\\,\\mathrm\{cm\}\^3\$ 부었더니.*그보다 \$(\d+)\\,\\mathrm\{cm\}\$ 낮았다/,
        );
      const total = start + poured;
      const heights = [];
      for (const area of [areaB - solidArea, areaB]) {
        const fullyCovered = area === areaB;
        const offset = fullyCovered ? solidHeight * solidArea : 0;
        const height = (total + area * difference + offset) / (areaA + area);
        const other = height - difference;
        if (
          other >= 0 &&
          (fullyCovered ? other > solidHeight : other <= solidHeight)
        )
          heights.push(height);
      }
      return heights.length === 1 ? heights[0] : NaN;
    },
  }),
];
