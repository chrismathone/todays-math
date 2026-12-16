import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const values = "삼각비의 값";
const applications = "삼각비의 활용";

export const DECEMBER_15_SPECIAL_ANGLE_AND_USE_CONSTRUCTIONS = [
  construction({
    key: "infer-the-invariant-angle-sum-from-a-product-of-special-tangents",
    title: "일곱 특수각의 탄젠트 곱에서 각도의 합 결정하기",
    grade: "중3",
    section: values,
    difficulty: "심화상",
    basis:
      "30도와 60도의 탄젠트가 서로 역수라서 곱으로는 두 각의 개수 차만 결정되고 그 차로 각도의 합을 구할 수 있다.",
    stem: tex`$7$장의 카드 각각에 $30^{\circ}$, $45^{\circ}$, $60^{\circ}$ 중 한 각을 적었다. 중복해서 적어도 된다. 카드에 적힌 각들의 탄젠트를 모두 곱했더니 $9$가 되었다. 카드에 적힌 각을 모두 더하면 몇 도인가?`,
    answer: 375,
    distractors: [315, 345, 360, 405],
    solution: tex`$30^{\circ}$의 탄젠트는 $1/\sqrt{3}$, $45^{\circ}$의 탄젠트는 $1$, $60^{\circ}$의 탄젠트는 $\sqrt{3}$이다. $60^{\circ}$ 카드의 수에서 $30^{\circ}$ 카드의 수를 뺀 값을 $d$라 하면 곱은 $(\sqrt{3})^d$이다. $9=(\sqrt{3})^4$이므로 $d=4$이다. 모든 카드가 $45^{\circ}$일 때의 합 $315^{\circ}$에서 $30^{\circ}$ 카드마다 $15^{\circ}$를 빼고 $60^{\circ}$ 카드마다 $15^{\circ}$를 더한다. 따라서 각도의 합은 $315^{\circ}+60^{\circ}=375^{\circ}$이다.`,
    solve(stem) {
      const [count, low, middle, high, product] = readNumbers(
        stem,
        /\$(\d+)\$장의.*\$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$.*곱했더니 \$(\d+)\$/,
      );
      const tangent = (degrees: number) => Math.tan((degrees * Math.PI) / 180);
      const sums = new Set<number>();
      for (let a = 0; a <= count; a++)
        for (let c = 0; c <= count - a; c++) {
          const b = count - a - c;
          const value =
            tangent(low) ** a * tangent(middle) ** b * tangent(high) ** c;
          if (Math.abs(value - product) < 1e-9)
            sums.add(a * low + b * middle + c * high);
        }
      return sums.size === 1 ? [...sums][0] : NaN;
    },
  }),
  construction({
    key: "optimize-a-special-angle-expression-with-complement-and-order-constraints",
    title: "여각 관계와 각의 순서를 적용해 삼각비 식의 최댓값 찾기",
    grade: "중3",
    section: values,
    difficulty: "심화중",
    basis:
      "같은 사인과 코사인을 갖는 서로 다른 두 각을 연결하고, 남은 각에서 사인과 코사인의 합을 비교한다.",
    stem: tex`$0^{\circ},30^{\circ},45^{\circ},60^{\circ},90^{\circ}$ 중 서로 다른 세 각 $A,B,C$를 고른다. $\sin A=\cos B$이고, $\tan B$를 계산할 수 있고, $C>A$이다. 가능한 경우 중 $\cos A(\sin C+\cos C)$가 가장 클 때, $B+C$는 몇 도인가?`,
    answer: 105,
    distractors: [75, 90, 120, 150],
    solution: tex`표에서 $\sin A=\cos B$일 때 $A$와 $B$의 합은 $90^{\circ}$이다. $A=0^{\circ}$이면 $B=90^{\circ}$의 탄젠트를 구할 수 없고, $A=90^{\circ}$이면 $C>A$를 만족할 수 없다. $A=45^{\circ}$이면 $B$와 같으므로 제외한다. $A=30^{\circ}$이면 $B=60^{\circ}$, $C=45^{\circ}$ 또는 $90^{\circ}$이다. $A=60^{\circ}$이면 $B=30^{\circ}$, $C=90^{\circ}$이다. 이 세 경우에 식의 값은 차례로 $\sqrt{6}/2$, $\sqrt{3}/2$, $1/2$이다. 첫 경우가 가장 크고 $B+C=105^{\circ}$이다.`,
    solve(stem) {
      const angles = readNumbers(
        stem,
        /\$(\d+)\^\{\\circ\},(\d+)\^\{\\circ\},(\d+)\^\{\\circ\},(\d+)\^\{\\circ\},(\d+)\^\{\\circ\}\$/,
      );
      const radians = (degrees: number) => (degrees * Math.PI) / 180;
      const sums: { score: number; sum: number }[] = [];
      for (const a of angles)
        for (const b of angles)
          for (const c of angles) {
            if (new Set([a, b, c]).size !== 3 || c <= a) continue;
            const cosB = Math.cos(radians(b));
            if (
              Math.abs(cosB) < 1e-9 ||
              Math.abs(Math.sin(radians(a)) - cosB) > 1e-9
            )
              continue;
            sums.push({
              score:
                Math.cos(radians(a)) *
                (Math.sin(radians(c)) + Math.cos(radians(c))),
              sum: b + c,
            });
          }
      sums.sort((a, b) => b.score - a.score);
      return sums.length >= 2 && sums[0].score - sums[1].score > 1e-9
        ? sums[0].sum
        : NaN;
    },
  }),
  construction({
    key: "choose-a-hinged-cover-angle-under-independent-width-and-height-limits",
    title: "가로와 높이 제한을 모두 지키는 덮개의 열림 각도",
    grade: "중3",
    section: applications,
    difficulty: "심화중",
    basis:
      "같은 덮개에서 각도가 커질수록 수평 폭은 줄고 끝의 높이는 커지므로 두 설치 제한을 함께 확인한다.",
    stem: tex`길이 $24$ cm인 곧은 덮개의 한쪽 끝은 바닥에서 $20$ cm 높이의 경첩에 고정되어 있다. 덮개는 수평인 닫힌 상태에서 반대쪽 끝을 위로 올려 연다. 경첩에서 반대쪽 끝까지의 수평 거리가 $19$ cm 이하이고, 그 끝의 바닥으로부터의 높이가 $39$ cm 이하이어야 한다. 덮개와 수평선이 이루는 각을 $0^{\circ}$, $30^{\circ}$, $45^{\circ}$, $60^{\circ}$, $90^{\circ}$ 중에서 선택할 때, 두 제한을 모두 지키는 각은 몇 도인가?`,
    answer: 45,
    distractors: [0, 30, 60, 90],
    solution: tex`각을 $t$라 하면 수평 거리는 $24\cos t$, 바닥부터 끝까지의 높이는 $20+24\sin t$이다. $0^{\circ}$와 $30^{\circ}$에서 수평 거리는 각각 $24$, $12\sqrt3$으로 모두 $19$를 넘는다. $60^{\circ}$와 $90^{\circ}$에서는 끝의 높이가 각각 $20+12\sqrt3$, $44$로 모두 $39$를 넘는다. $45^{\circ}$에서 수평 거리와 경첩에서 오른 높이는 각각 $12\sqrt2$이며, $(12\sqrt2)^2=288<19^2$이다. 따라서 두 제한을 지키는 각은 $45^{\circ}$이다.`,
    solve(stem) {
      const [length, hinge, width, height, ...angles] = readNumbers(
        stem,
        /길이 \$(\d+)\$ cm.*바닥에서 \$(\d+)\$ cm.*수평 거리가 \$(\d+)\$ cm 이하.*높이가 \$(\d+)\$ cm 이하.*\$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$, \$(\d+)\^\{\\circ\}\$/,
      );
      const fitting = angles.filter((angle) => {
        const t = (angle * Math.PI) / 180;
        return (
          length * Math.cos(t) <= width &&
          hinge + length * Math.sin(t) <= height
        );
      });
      return fitting.length === 1 ? fitting[0] : NaN;
    },
  }),
  construction({
    key: "place-a-sloped-load-under-a-cable-with-a-vertical-clearance",
    title: "기울기가 다른 짐과 케이블 사이에 필요한 여유 확보하기",
    grade: "중3",
    section: applications,
    difficulty: "심화중",
    basis:
      "두 직선의 기울기가 달라 수직 간격이 변하므로 물체 양 끝의 높이를 따로 확인한다.",
    stem: tex`평평한 바닥에서 수평으로 $24$ m 떨어진 두 기둥 사이에 케이블이 곧게 걸려 있다. 왼쪽 기둥에서 케이블의 높이는 $5$ m이고, 케이블이 오른쪽으로 올라가며 수평선과 이루는 예각의 탄젠트는 $\dfrac27$이다. 기둥 사이에 가로 폭이 $7$ m인 짐을 놓는다. 짐의 왼쪽 끝 높이는 $6$ m, 오른쪽 끝 높이는 $9$ m이며 윗면은 곧게 기울어져 있다. 짐 위에서 케이블까지의 수직 간격이 어디서나 $1$ m 이상이어야 한다. 왼쪽 기둥에서 짐의 왼쪽 끝까지 수평 거리가 자연수 m일 때, 그 거리의 최솟값은 몇 m인가?`,
    answer: 11,
    distractors: [7, 10, 14, 17],
    solution: tex`왼쪽 기둥에서 오른쪽으로 $x$ m인 곳의 케이블 높이는 $5+2x/7$ m이다. 짐의 왼쪽 끝까지 거리를 $d$ m라 하면 양 끝에서 수직 간격은 각각 $5+2d/7-6=2d/7-1$ m와 $5+2(d+7)/7-9=2d/7-2$ m이다. 두 높이는 직선으로 바뀌므로 간격은 끝 중 한 곳에서 가장 작다. 더 작은 오른쪽 간격이 $1$ m 이상이려면 $d\ge10.5$이다. $d=11$이면 짐의 오른쪽 끝은 $18$ m인 곳에 있어 두 기둥 사이에 놓을 수 있다. 따라서 최솟값은 $11$ m이다.`,
    solve(stem) {
      const [span, start, rise, run, width, low, high, clearance] = readNumbers(
        stem,
        /수평으로 \$(\d+)\$ m.*높이는 \$(\d+)\$ m.*\\dfrac(\d)(\d).*폭이 \$(\d+)\$ m.*높이는 \$(\d+)\$ m, 오른쪽 끝 높이는 \$(\d+)\$ m.*간격이 어디서나 \$(\d+)\$ m 이상/,
      );
      for (let distance = 1; distance + width <= span; distance++) {
        const chord = start * run + rise * distance;
        if (
          chord >= (low + clearance) * run &&
          chord + width * rise >= (high + clearance) * run
        )
          return distance;
      }
      return NaN;
    },
  }),
  construction({
    key: "maximize-a-point-lamp-height-under-complete-shadow-containment",
    title: "뒤 기둥의 그림자를 전부 가리는 점광원의 최대 높이",
    grade: "중3",
    section: applications,
    difficulty: "심화상",
    basis:
      "같은 점광원에서 두 기둥의 꼭대기로 향하는 빛의 탄젠트를 비교해 두 그림자 끝의 순서를 정한다.",
    stem: "평평한 바닥의 기준점 바로 위에 점광원이 있다. 기준점에서 같은 방향으로 수평 거리 $8$ m와 $13$ m인 곳에 높이 $6$ m와 $4$ m의 가느다란 수직 기둥이 각각 서 있다. 두 기둥이 각각 혼자 서 있을 때 바닥에 생기는 그림자를 비교한다. 뒤 기둥의 그림자 전체가 앞 기둥의 그림자에 들어가야 한다. 점광원의 높이가 두 기둥보다 높고 자연수 m일 때, 가능한 높이의 최댓값은 몇 m인가?",
    answer: 9,
    distractors: [7, 8, 10, 12],
    solution: tex`높이를 $h$ m라 하자. 점광원에서 앞과 뒤 기둥 꼭대기로 향하는 빛이 수평선과 이루는 예각의 탄젠트는 각각 $(h-6)/8$, $(h-4)/13$이다. 각 빛이 바닥에 닿을 때까지 수직으로 내려간 높이는 $h$ m이다. 앞 그림자의 시작점은 더 가깝고, 뒤 그림자 전체를 덮으려면 앞 그림자의 끝이 뒤 그림자의 끝 이상으로 멀어야 한다. 따라서 앞 방향의 탄젠트가 뒤 방향의 탄젠트 이하여야 한다. $(h-6)/8\le(h-4)/13$에서 $5h\le46$이다. $h>6$이고 자연수이므로 가능한 최대 높이는 $9$ m이다.`,
    solve(stem) {
      const [near, far, front, back] = readNumbers(
        stem,
        /수평 거리 \$(\d+)\$ m와 \$(\d+)\$ m인 곳에 높이 \$(\d+)\$ m와 \$(\d+)\$ m/,
      );
      if (far <= near || front <= back) return NaN;
      // Above this height, the farther pole has the farther intersection.
      const upper = front * far;
      // Compare the intersections of the two rays with the ground.
      for (let lamp = upper + 1; lamp > front; lamp--) {
        const nearEnd = (near * lamp) / (lamp - front);
        const farEnd = (far * lamp) / (lamp - back);
        if (nearEnd >= farEnd) return lamp;
      }
      return NaN;
    },
  }),
];
