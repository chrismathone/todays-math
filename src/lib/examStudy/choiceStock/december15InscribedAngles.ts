import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const angles = "원주각";
const applications = "원주각의 활용";

export const DECEMBER_15_INSCRIBED_ANGLE_CONSTRUCTIONS = [
  construction({
    key: "infer-two-nonadjacent-arcs-from-overlapping-inscribed-angle-readings",
    title: "겹치는 호에서 떨어진 두 원주각의 차 구하기",
    grade: "중3",
    section: angles,
    difficulty: "심화중",
    basis:
      "서로 다른 꼭짓점에서 잰 각마다 바라보는 호를 확인하고, 주어진 호의 합에서 필요한 호의 크기를 정한다.",
    stem: tex`원 위에 서로 다른 다섯 점 $A,B,C,D,E$가 이 순서대로 놓여 있다. $\angle AEC=60^{\circ}$, $\angle CBE=49^{\circ}$, $\angle ACD=90^{\circ}$이고 $\angle BDA$는 $\angle CAB$의 두 배이다. $\angle BEC$와 $\angle DBE$ 중 큰 각에서 작은 각을 빼면 몇 도인가?`,
    answer: 1,
    distractors: [2, 9, 11, 19],
    solution: tex`이웃한 두 점 사이의 호는 다른 점을 포함하지 않는 쪽을 뜻한다고 하자. $\angle AEC=60^{\circ}$이므로 호 $AB$와 $BC$의 중심각의 합은 $120^{\circ}$이다. $\angle BDA$는 호 $AB$, $\angle CAB$는 호 $BC$를 보므로 호 $BC$의 중심각은 $40^{\circ}$이다. $\angle ACD=90^{\circ}$이므로 $AD$는 지름이다. 따라서 호 $AB$, $BC$, $CD$의 중심각의 합은 $180^{\circ}$이고 호 $CD$의 중심각은 $60^{\circ}$이다. $\angle CBE=49^{\circ}$에 대응하는 호는 $CD$와 $DE$를 합친 것이므로 호 $DE$의 중심각은 $98^{\circ}-60^{\circ}=38^{\circ}$이다. 따라서 $\angle BEC=20^{\circ}$이고 $\angle DBE=19^{\circ}$이므로 두 각의 차는 $1^{\circ}$이다.`,
    solve(stem) {
      const [aToC, cToE, dToA] = readNumbers(
        stem,
        /\\angle AEC=(\d+)\^\{\\circ\}.*, \$\\angle CBE=(\d+)\^\{\\circ\}.*, \$\\angle ACD=(\d+)\^\{\\circ\}/,
      );
      const results = new Set<number>();
      for (let bc = 1; bc < 2 * aToC; bc++) {
        const ab = 2 * aToC - bc;
        if (ab !== 2 * bc) continue;
        const cd = 360 - 2 * dToA - ab - bc;
        const de = 2 * cToE - cd;
        const ea = 2 * dToA - de;
        if (cd > 0 && de > 0 && ea > 0) results.add(Math.abs(bc - de) / 2);
      }
      return results.size === 1 ? [...results][0] : NaN;
    },
  }),
  construction({
    key: "count-ordered-viewpoint-pairs-with-directed-inscribed-angle-constraints",
    title: "같은 현을 보는 각의 차와 두 관찰점 사이의 각으로 순서쌍 세기",
    grade: "중3",
    section: angles,
    difficulty: "심화상",
    basis:
      "같은 현에 대한 두 원주각의 차로 각 관찰점이 놓인 호를 정하고, 두 관찰점의 간격을 별도의 각으로 제한한다.",
    stem: tex`원둘레를 같은 간격으로 나눈 표시점이 $18$개 있다. 그중 하나가 $A$이고, $A$에서 시계 방향으로 $6$칸 떨어진 표시점이 $B$이다. 나머지 표시점에서 서로 다른 $P,Q$를 골랐을 때 $\angle APB-\angle AQB=60^{\circ}$이고 $\angle PAQ=50^{\circ}$이다. 가능한 순서쌍 $(P,Q)$는 몇 개인가?`,
    answer: 4,
    distractors: [3, 5, 8, 10],
    solution: tex`한 칸에 대응하는 중심각은 $20^{\circ}$이다. $AB$의 짧은 호는 $6$칸이라 여기서 바라보는 원주각은 $120^{\circ}$이다. 긴 호에서는 $60^{\circ}$이다. 차가 $60^{\circ}$이려면 $P$가 짧은 호, $Q$가 긴 호에 있어야 한다. 따라서 $A$를 $0$번이라 하면 $P$는 $1$번부터 $5$번까지, $Q$는 $7$번부터 $17$번까지의 점이다. $\angle PAQ=50^{\circ}$이므로 $A$를 지나지 않는 호 $PQ$는 $5$칸이다. 이를 만족하는 번호 쌍은 $(2,7),(3,8),(4,9),(5,10)$이므로 $4$개이다.`,
    solve(stem) {
      const [marks, endpoint, gap, between] = readNumbers(
        stem,
        /표시점이 \$(\d+)\$개.*시계 방향으로 \$(\d+)\$칸.*\\angle APB-\\angle AQB=(\d+)\^\{\\circ\}.*\\angle PAQ=(\d+)\^\{\\circ\}/,
      );
      const lookingAtAB = (index: number) =>
        index < endpoint ? marks - endpoint : endpoint;
      let count = 0;
      for (let p = 1; p < marks; p++)
        for (let q = 1; q < marks; q++) {
          if (p === endpoint || q === endpoint || p === q) continue;
          if (
            180 * (lookingAtAB(p) - lookingAtAB(q)) === marks * gap &&
            180 * Math.abs(q - p) === marks * between
          )
            count++;
        }
      return count;
    },
  }),
  construction({
    key: "combine-interior-and-exterior-intersections-of-the-same-four-circle-points",
    title: "같은 네 점에서 생긴 안쪽 각과 바깥쪽 각으로 원주각 구하기",
    grade: "중3",
    section: applications,
    difficulty: "심화중",
    basis:
      "같은 두 호가 현의 안쪽 교차각에는 합으로, 할선의 바깥쪽 교차각에는 차로 나타나는 점을 이용한다.",
    stem: tex`원 위에 서로 다른 네 점 $A,B,C,D$가 이 순서대로 놓여 있다. 현 $AC$와 $BD$의 교점은 $E$이다. 직선 $AD$와 $BC$는 원 밖의 점 $P$에서 만나고, 각 직선 위에 $P,A,D$와 $P,B,C$가 각각 이 순서대로 놓인다. $\angle AEB=80^{\circ}$, $\angle APB=20^{\circ}$일 때 $\angle CAD$의 크기는 몇 도인가?`,
    answer: 50,
    distractors: [30, 40, 60, 100],
    solution: tex`$\angle CAD=u$, $\angle ADB=v$라 하자. 삼각형 $AED$의 꼭짓점 $E$에서 $\angle AEB$가 외각이므로 $u+v=80^{\circ}$이다. $\angle BCA$와 $\angle ADB$는 같은 호 $AB$를 보므로 크기가 같다. 삼각형 $PAC$에서 $\angle CAD$는 꼭짓점 $A$의 외각이다. 따라서 $u=\angle APC+\angle PCA=20^{\circ}+v$이다. 두 식을 더해 $2u=100^{\circ}$를 얻으므로 $\angle CAD=50^{\circ}$이다.`,
    solve(stem) {
      const [inside, outside] = readNumbers(
        stem,
        /\\angle AEB=(\d+)\^\{\\circ\}.*, \$\\angle APB=(\d+)\^\{\\circ\}/,
      );
      const nearArc = inside - outside;
      const farArc = nearArc + 2 * outside;
      return nearArc > 0 && nearArc + farArc < 360 ? farArc / 2 : NaN;
    },
  }),
  construction({
    key: "infer-a-length-from-the-incenter-and-the-opposite-arc-midpoint",
    title: "두 각의 이등분선으로 내심과 호의 중점 사이 길이 알아내기",
    grade: "중3",
    section: applications,
    difficulty: "심화중",
    basis:
      "이등분선과 같은 호의 원주각을 이용해 두 각이 같은 삼각형을 찾고, 길이 합으로 원하는 변을 구한다.",
    stem: tex`삼각형 $ABC$의 외접원을 그렸다. $\angle BAC$와 $\angle ABC$의 이등분선이 만나는 점을 $I$라 하고, $\angle BAC$의 이등분선이 외접원과 다시 만나는 점을 $D$라 한다. $AI=16$이고 $AD+BD=40$일 때, $BD$의 길이는?`,
    answer: 12,
    distractors: [8, 16, 24, 28],
    solution: tex`$A,I,D$가 이 순서로 놓이므로 삼각형 $ABI$에서 $\angle BID=\angle BAI+\angle ABI$이다. $D$와 $I$는 직선 $BC$의 반대쪽에 있으므로 $\angle DBI=\angle DBC+\angle CBI$이다. 같은 호 $CD$를 보는 $\angle DBC$와 $\angle CAD$는 같다. 이등분선 때문에 $\angle CAD=\angle BAI$이고 $\angle CBI=\angle ABI$이다. 따라서 $\angle BID=\angle DBI$이므로 $BD=ID$이다. $AD+BD=AI+ID+BD=16+2BD=40$에서 $BD=12$이다.`,
    solve(stem) {
      const [center, sum] = readNumbers(
        stem,
        /\$AI=(\d+)\$이고 \$AD\+BD=(\d+)\$/,
      );
      return center > 0 && sum > center ? (sum - center) / 2 : NaN;
    },
  }),
];
