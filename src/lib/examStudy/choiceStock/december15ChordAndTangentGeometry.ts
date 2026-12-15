import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const chords = "원과 현";
const tangents = "원의 접선";

export const DECEMBER_15_CHORD_AND_TANGENT_CONSTRUCTIONS = [
  construction({
    key: "infer-a-chord-whose-midpoint-lies-on-another-chord",
    title: "한 현 위에 다른 현의 중점이 있을 때 두 번째 현 복원",
    grade: "중3",
    section: chords,
    difficulty: "심화중",
    basis:
      "한 현 위에서 떨어진 두 중점과 중심이 만드는 직각삼각형으로 두 반현의 제곱 차를 구한다.",
    stem: "중심이 $O$인 원에 서로 다른 두 현 $AB$, $CD$가 있다. $AB$의 길이는 $10$이고 $AB$가 지름은 아니다. $AB$의 중점은 $M$, $CD$의 중점은 $N$이다. $N$이 선분 $AB$ 위에 있고 $MN=4$일 때, $CD$의 길이는?",
    answer: 6,
    distractors: [3, 4, 8, 9],
    solution:
      "원의 중심에서 현의 중점으로 그은 선분은 현과 수직이다. $OM$이 $AB$와 수직이고 $N$이 $AB$ 위에 있으므로 $ON^2=OM^2+4^2$이다. $AM=5$이고 반지름의 제곱은 $OM^2+5^2$이다. 또한 $ON$은 현 $CD$에 수직이므로 $CN^2=OM^2+5^2-ON^2=25-16=9$이다. 따라서 $CN=3$이고 $CD=6$이다.",
    solve(stem) {
      const [length, offset] = readNumbers(
        stem,
        /\$AB\$의 길이는 \$(\d+)\$.*\$MN=(\d+)\$/,
      );
      const quarter = (length / 2) ** 2 - offset ** 2;
      return quarter > 0 ? 2 * Math.sqrt(quarter) : NaN;
    },
  }),
  construction({
    key: "recover-a-common-chord-from-the-overlap-on-the-line-of-centers",
    title: "두 원이 중심선에서 겹치는 구간으로 공통인 현 복원",
    grade: "중3",
    section: chords,
    difficulty: "심화중",
    basis:
      "중심선 위의 겹치는 부분에서 실제 중심 간격을 구한 뒤 하나의 반현 길이를 두 원에서 각각 나타낸다.",
    stem: "반지름이 각각 $13$, $15$인 두 원이 서로 다른 두 점에서 만난다. 두 중심을 지나는 직선에서 두 원의 내부에 공통으로 들어가는 구간의 길이는 $14$이다. 두 교점을 잇는 공통인 현의 길이는?",
    answer: 24,
    distractors: [12, 18, 20, 26],
    solution:
      "두 원이 두 점에서 만나므로 중심선에서 두 지름 구간이 일부만 겹친다. 두 중심 사이의 거리는 반지름의 합에서 겹친 길이를 뺀 $13+15-14=14$이다. 공통인 현의 중점을 $H$라 하면 중심선은 현의 수직이등분선이다. 반지름이 $13$인 원의 중심에서 다른 중심 쪽을 양의 방향으로 두고 $H$까지의 길이를 방향을 포함해 $u$라 하자. 같은 반현 길이를 두 원에서 구하면 $13^2-u^2=15^2-(14-u)^2$이다. 이를 정리하면 $u=5$이다. 따라서 현의 반은 $12$이고 현의 길이는 $24$이다.",
    solve(stem) {
      const [small, large, overlap] = readNumbers(
        stem,
        /각각 \$(\d+)\$, \$(\d+)\$.*구간의 길이는 \$(\d+)\$/,
      );
      const span = small + large - overlap;
      if (span <= Math.abs(small - large) || span >= small + large) return NaN;
      const toCommon = (span ** 2 + small ** 2 - large ** 2) / (2 * span);
      return 2 * Math.sqrt((small - toCommon) * (small + toCommon));
    },
  }),
  construction({
    key: "find-both-circle-radii-from-equal-chords-and-their-intersection-angle",
    title: "길이가 같은 두 현의 교점에서 가능한 두 반지름 구하기",
    grade: "중3",
    section: chords,
    difficulty: "심화상",
    basis:
      "같은 길이의 두 현에서 중심까지의 거리가 같으므로 교점의 두 각 이등분선 위에 중심을 놓는 경우를 비교한다.",
    stem: tex`한 원에서 길이가 각각 $20$인 두 현이 원 안의 점 $P$에서 만난다. 두 현이 이루는 예각은 $60^{\circ}$이고, 원의 중심 $O$까지의 거리 $OP$는 $10$이다. 이 조건을 만족하는 서로 다른 반지름 값의 제곱을 모두 더하면?`,
    answer: 300,
    distractors: [125, 150, 175, 250],
    solution: tex`두 현의 길이가 같으므로 $O$에서 두 현이 놓인 직선까지의 거리가 같다. 따라서 $O$는 $P$에서 두 직선이 이루는 예각 또는 둔각의 이등분선 위에 있다. $O$에서 현에 내린 수선 길이는 각각 $10\sin30^{\circ}=5$ 또는 $10\sin60^{\circ}=5\sqrt3$이다. 반현은 $10$이므로 반지름의 제곱은 각각 $100+25=125$, $100+75=175$이다. 두 반지름은 모두 $OP$보다 크다. 각 이등분선에서 $P$와 거리가 $10$인 점을 중심으로 각 반지름의 원을 그리면 두 현의 길이가 모두 $20$이고 $P$는 원 안에 있다. 따라서 두 제곱의 합은 $300$이다.`,
    solve(stem) {
      const [chord, angle, centerToCrossing] = readNumbers(
        stem,
        /길이가 각각 \$(\d+)\$.*예각은 \$(\d+)\^\{\\circ\}\$.*거리 \$OP\$는 \$(\d+)\$/,
      );
      const halfAngle = (angle * Math.PI) / 360;
      const distances = [
        centerToCrossing * Math.sin(halfAngle),
        centerToCrossing * Math.cos(halfAngle),
      ];
      const squares = distances
        .map((distance) => (chord / 2) ** 2 + distance ** 2)
        .filter((square) => square > centerToCrossing ** 2);
      const total = squares.reduce((sum, square) => sum + square, 0);
      return Math.abs(total - Math.round(total)) < 1e-9
        ? Math.round(total)
        : NaN;
    },
  }),
  construction({
    key: "infer-an-incircle-radius-of-a-right-trapezoid-from-perimeter-and-short-base",
    title: "둘레와 짧은 밑변에서 직각사다리꼴의 내접원 반지름 복원",
    grade: "중3",
    section: tangents,
    difficulty: "심화상",
    basis:
      "한 꼭짓점에서 그은 접선 길이의 성질로 밑변과 옆변의 합을 연결하고 높이를 내접원의 지름으로 해석한다.",
    stem: "평행한 두 변과 수직인 한 변을 가진 사다리꼴이 있다. 이 사다리꼴의 안에 네 변 모두에 접하는 원이 있다. 짧은 밑변은 $12$이고 둘레는 $72$일 때, 원의 반지름은?",
    answer: 8,
    distractors: [6, 10, 12, 16],
    solution:
      "한 꼭짓점에서 인접한 두 접점까지의 거리는 같다. 따라서 두 밑변의 합과 두 옆변의 합이 각각 둘레의 절반인 $36$이다. 긴 밑변은 $24$이다. 높이를 $h$라 하면 수직인 옆변은 $h$, 기울어진 옆변은 $36-h$이다. 기울어진 옆변을 빗변으로 하는 직각삼각형에서 수평인 변의 길이는 $24-12=12$이므로 $(36-h)^2=h^2+12^2$이다. 따라서 $h=16$이다. 평행한 두 밑변에 원이 접하므로 두 밑변 사이의 거리는 지름이고, 반지름은 $8$이다.",
    solve(stem) {
      const [short, perimeter] = readNumbers(
        stem,
        /밑변은 \$(\d+)\$이고 둘레는 \$(\d+)\$/,
      );
      const sum = perimeter / 2;
      const long = sum - short;
      const overhang = long - short;
      if (overhang <= 0) return NaN;
      return ((sum - overhang) * (sum + overhang)) / (4 * sum);
    },
  }),
  construction({
    key: "connect-a-tangent-point-to-the-end-of-a-chord-parallel-to-a-radius",
    title: "접선이 이루는 각에서 반지름에 평행한 현의 끝 찾기",
    grade: "중3",
    section: tangents,
    difficulty: "심화상",
    basis:
      "두 접선이 만드는 각으로 반지름과 중심각을 알아낸 뒤, 주어진 평행 관계로 현의 나머지 끝점을 찾는다.",
    stem: tex`중심이 $O$인 원 밖의 점 $P$에서 접선 두 개를 긋고, 각각의 접점을 $A$, $B$라 한다. $PA=6$이고 $\angle APB=120^{\circ}$이다. $A$를 지나고 $OB$에 평행한 직선이 원과 다시 만나는 점을 $D$라 할 때, $BD$의 길이는?`,
    answer: 18,
    distractors: [6, 9, 12, 24],
    solution: tex`반지름과 접선은 접점에서 수직이다. 직각삼각형 $OAP$, $OBP$는 합동이므로 $OP$는 $\angle APB$를 이등분한다. $\angle APO=60^{\circ}$이므로 반지름은 $OA=6\sqrt3$이다. 사각형 $OAPB$에서 $\angle AOB=60^{\circ}$이다. $A$에서 직선 $OB$에 수선을 내리면 수선의 발은 선분 $OB$의 중점이다. 이것은 $O$에서 그 발까지의 거리가 $OA\cos60^{\circ}=OA/2$이기 때문이다. 현 $AD$의 수직이등분선은 $O$를 지나고 $OB$와 수직이므로 $A$와 $D$는 이 직선에 대해 대칭이다. 따라서 $D$에서 직선 $OB$에 내린 수선의 발은 $O$를 기준으로 $B$의 반대편에 있고 $O$에서 반지름의 절반만큼 떨어져 있다. 그러므로 높이 $OA\sin60^{\circ}$, 가로 길이 $3OA/2$인 직각삼각형에서 $BD=\sqrt3\cdot OA=18$이다.`,
    solve(stem) {
      const [tangent, angle] = readNumbers(
        stem,
        /\$PA=(\d+)\$이고 \$\\angle APB=(\d+)\^\{\\circ\}\$/,
      );
      const halfAngle = (angle * Math.PI) / 360;
      const radius = tangent * Math.tan(halfAngle);
      const central = Math.PI - 2 * halfAngle;
      const reflected = Math.PI - central;
      const chord = 2 * radius * Math.sin(reflected / 2);
      return Math.abs(chord - Math.round(chord)) < 1e-9
        ? Math.round(chord)
        : NaN;
    },
  }),
];
