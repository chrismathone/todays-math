import { requireCondition } from "../foundations/shared";
import {
  add,
  chapterFamily,
  eq,
  list,
  m,
  mul,
  quotient,
  range,
  step,
  sub,
  times,
  worked,
} from "./shared";

const family = chapterFamily.bind(null, 2);

export const shapeRows = [
  family({
    key: "shared-stick",
    title: "정사각형 띠에서 함께 쓰는 변",
    difficulty: "심화하",
    insight:
      "정사각형 하나를 이어 놓을 때 맞댄 한 변을 함께 쓴다는 점을 반복 규칙으로 설명한다.",
    prerequisites: ["e3-1-2-5-c1", "e3-1-2-2-c3"],
    prompt:
      "길이가 같은 막대로 첫 정사각형 한 개를 만든다. 오른쪽 끝의 정사각형과 한 변 전체가 맞닿게 다음 정사각형을 한 번에 하나씩 붙인다. 맞닿은 변에는 막대 한 개를 두 정사각형이 함께 쓴다. 정사각형이 $@$개인 띠에 막대가 몇 개 필요한지, 따로따로 만들 때보다 몇 개 적은지, 그 까닭을 설명하시오.",
    editions: [[5], [7], [9], [12]],
    derive([squares]) {
      requireCondition(squares > 2);
      const extra = squares - 1;
      const sticks = 4 + 3 * extra;
      const separate = 4 * squares;
      return worked(
        `띠 ${m(sticks)}개, ${m(extra)}개 적다.`,
        step(
          `첫 정사각형은 네 변에 막대 ${m(4)}개가 필요하다. 그다음부터는 왼쪽 변을 앞 정사각형과 함께 써서 정사각형이 하나 붙을 때마다 ${sub(4, 1)}개만 더 놓는다.`,
          "첫 도형의 막대 수나 맞댄 변 한 개를 알아냈다.",
          "정사각형 두 개를 그려 양쪽에만 있는 변과 공통 변을 구분해도 된다.",
          "새 정사각형도 언제나 막대 네 개를 보탠다고 본다.",
          m(4),
          m(3),
        ),
        step(
          `첫 정사각형 뒤에 ${sub(squares, 1)}개를 붙인다. ${times(3, extra)}개를 추가하므로 띠에는 ${add(4, 3 * extra)}개가 필요하다.`,
          "붙이는 횟수나 더 놓는 막대 수를 맞게 구했다.",
          "정사각형 수와 막대 수를 표로 적으며 막대 개수를 세 개씩 늘릴 수 있다.",
          "처음부터 정사각형마다 막대 세 개씩만 센다.",
          m(sticks),
          m(extra),
        ),
        step(
          `따로 놓을 때는 매번 ${m(4)}개씩 써서 ${times(4, squares)}개이다. 띠에는 그보다 ${sub(separate, sticks)}개 적게 든다. 첫 정사각형을 뺀 나머지는 모두 변을 하나씩 함께 쓰므로 절약한 막대 수가 붙인 정사각형 수와 같다.`,
          "따로 놓을 때 쓸 막대 수를 맞게 구했다.",
          "이웃한 정사각형의 맞닿은 변 수를 직접 세어도 된다.",
          "공유한 변마다 막대 두 개를 절약했다고 센다.",
          m(separate),
          m(extra),
        ),
      );
    },
  }),
  family({
    key: "motif-stock",
    title: "두 모양의 재고로 정하는 완전한 무늬 수",
    difficulty: "심화하",
    insight:
      "반복 묶음에 필요한 모양별 개수로 각각 나누어, 먼저 부족해지는 모양이 묶음 수를 정함을 설명한다.",
    prerequisites: ["e3-1-3-1-c7", "e3-2-2-3-c1"],
    prompt:
      "동그라미, 세모, 동그라미, 세모, 세모를 이 순서로 놓는 무늬가 한 묶음이다. 동그라미 조각 $@$개와 세모 조각 $@$개로 이 무늬를 되풀이한다. 온전한 묶음을 가장 많이 만들면 몇 묶음이며, 두 모양은 각각 몇 개 남는지 구하시오.",
    editions: [
      [11, 20],
      [20, 16],
      [17, 27],
      [23, 22],
    ],
    derive([circles, triangles]) {
      const circleGroups = Math.floor(circles / 2);
      const triangleGroups = Math.floor(triangles / 3);
      const groups = Math.min(circleGroups, triangleGroups);
      const remCircle = circles - 2 * groups;
      const remTriangle = triangles - 3 * groups;
      requireCondition(groups > 0 && circleGroups !== triangleGroups);
      const circleLimit = circleGroups < triangleGroups;
      return worked(
        `${m(groups)}묶음, 동그라미 ${m(remCircle)}개, 세모 ${m(remTriangle)}개 남는다.`,
        step(
          "무늬 한 묶음에는 동그라미 두 개와 세모 세 개가 들어 있다. 따로 생각하면 동그라미 두 개와 세모 세 개가 모두 있어야 묶음을 하나 더 만들 수 있다.",
          "묶음 하나에 필요한 두 모양 중 하나의 개수를 찾았다.",
          "주어진 순서를 한 번 쓰고 같은 모양에 표시해서 세어도 된다.",
          "다섯 개 중 두 모양의 종류만 세고 각각의 개수를 무시한다.",
          "동그라미 두 개",
          "세모 세 개",
        ),
        step(
          `동그라미만 보면 ${m(circles)}개를 두 개씩 써서 ${m(circleGroups)}묶음까지, 세모만 보면 ${m(triangles)}개를 세 개씩 써서 ${m(triangleGroups)}묶음까지 만들 수 있다. ${circleLimit ? "동그라미" : "세모"}가 먼저 부족하므로 두 수 중 작은 ${m(groups)}묶음까지만 온전하다.`,
          "한 모양으로 만들 수 있는 묶음 수를 맞게 구했다.",
          "묶음마다 모양별로 조각을 덜어 내며 처음 부족한 때를 찾아도 된다.",
          "더 많이 만들 수 있는 한쪽의 묶음 수를 고른다.",
          m(circleGroups),
          m(triangleGroups),
          m(groups),
        ),
        step(
          `동그라미는 ${times(2, groups)}개, 세모는 ${times(3, groups)}개를 쓴다. 따라서 동그라미는 ${sub(circles, 2 * groups)}개, 세모는 ${sub(triangles, 3 * groups)}개 남는다. ${circleLimit ? "남은 동그라미로는 두 개를 채울 수 없다." : "남은 세모로는 세 개를 채울 수 없다."}`,
          "실제로 만든 묶음 수로 한 모양의 남은 조각을 구했다.",
          "놓인 조각과 남은 조각을 더해 원래 수가 되는지도 확인할 수 있다.",
          "각 모양을 따로 나눈 나머지 두 개를 그대로 쓴다.",
          m(remCircle),
          m(remTriangle),
        ),
      );
    },
  }),
  family({
    key: "border-corners",
    title: "모서리를 한 번만 세는 점 테두리",
    difficulty: "심화중",
    insight:
      "직사각형 테두리를 겹치지 않는 부분으로 잘라 가로 점 수를 복원하고, 한 열을 추가할 때 바뀌는 부분만 센다.",
    prerequisites: ["e3-1-2-4-c2", "e3-1-3-1-c7"],
    prompt:
      "직사각형 모양으로 점을 행과 열에 맞춰 놓되 맨 위아래 줄과 맨 왼쪽·오른쪽 열에만 점을 찍는다. 네 모서리에는 각각 한 점만 찍는다. 맨 왼쪽 열의 점은 모서리를 포함해 $@$개이고 테두리에 찍은 점은 모두 $@$개이다. 위쪽 줄의 점 수를 구하고, 높이를 그대로 두고 가로에 열을 $@$개 보태 같은 규칙으로 만들면 테두리 점이 몇 개가 되는지 설명하시오.",
    editions: [
      [5, 24, 2],
      [6, 30, 3],
      [4, 26, 4],
      [8, 32, 5],
    ],
    derive([height, total, added]) {
      const middle = height - 2;
      const ends = 2 * middle;
      const width = (total - ends) / 2;
      const newTotal = total + 2 * added;
      requireCondition(
        height > 2 && Number.isInteger(width) && width > 2 && added > 0,
      );
      return worked(
        `위쪽 ${m(width)}개, 바꾼 테두리 ${m(newTotal)}개`,
        step(
          `모서리 점 네 개는 위아래 줄에 넣어 센다. 왼쪽과 오른쪽 열에서 위아래 줄에 속하지 않은 점은 각각 ${sub(height, 2)}개이고, 둘을 합치면 ${times(2, middle)}개이다.`,
          "모서리가 두 줄에 겹친다는 점을 알아냈다.",
          "왼쪽과 오른쪽 열에 모서리를 넣고 위아래 줄에서 빼는 방법도 가능하다.",
          "모서리를 두 번 센다.",
          m(middle),
          m(ends),
        ),
        step(
          `나머지 ${sub(total, ends)}개가 위아래 줄에 있다. 두 줄의 점 수는 같으므로 위쪽 줄에는 ${quotient(total - ends, 2)}개가 있다.`,
          "테두리 점에서 두 옆 부분을 빼 위아래 점의 합을 구했다.",
          "한 줄에 놓이는 점을 후보로 두고 테두리 전체 점 수를 확인해도 된다.",
          "남은 점이 위쪽 한 줄에 다 들어간다고 본다.",
          m(total - ends),
          m(width),
        ),
        step(
          `열을 ${m(added)}개 보태면 위아래에 각각 ${m(added)}개가 더 생기고, 모서리를 뺀 두 옆 열의 점 수는 그대로이다. 늘어나는 점은 ${times(added, 2)}개이므로 새 테두리는 ${add(total, 2 * added)}개이다.`,
          "늘어나는 부분이 위쪽과 아래쪽임을 밝혔다.",
          "새 위아래 줄의 점 수부터 구해 옆 열의 점 수와 더해도 된다.",
          "추가한 열마다 높이만큼 점이 생긴다고 본다.",
          m(2 * added),
          m(newTotal),
        ),
      );
    },
  }),
  family({
    key: "mixed-motifs",
    title: "두 가지 타일 묶음의 개수 복원",
    difficulty: "심화중",
    insight:
      "같은 크기의 반복 단위가 바뀔 때 한 모양이 얼마나 늘어나는지 보고, 실제 개수와의 차에서 단위별 수를 복원한다.",
    prerequisites: ["e3-1-3-2-c1"],
    prompt:
      "한 줄을 서로 다른 두 무늬로 채운다. 가 묶음은 동그라미가 한 개, 세모가 세 개이고, 나 묶음은 동그라미가 세 개, 세모가 한 개이다. 가 묶음을 몇 개 놓은 뒤 나 묶음을 몇 개 놓았고, 모두 $@$묶음이다. 동그라미는 모두 $@$개이다. 가 묶음과 나 묶음은 각각 몇 개이며, 전체 세모는 몇 개인지 설명하시오.",
    editions: [
      [7, 13],
      [8, 18],
      [9, 13],
      [10, 22],
    ],
    derive([total, circles]) {
      const extra = circles - total;
      const b = extra / 2;
      const a = total - b;
      requireCondition(Number.isInteger(b) && b > 0 && a > 0);
      return worked(
        `가 ${m(a)}묶음, 나 ${m(b)}묶음, 세모 ${m(3 * a + b)}개`,
        step(
          `모두 가 묶음이라면 동그라미도 묶음마다 한 개씩 ${m(total)}개이다. 실제로는 ${m(circles)}개이므로 동그라미가 ${sub(circles, total)}개 더 있다.`,
          "가 묶음으로 전부 놓았을 때의 동그라미 수를 구했다.",
          "나 묶음만 놓은 모습을 기준으로 감소량을 따져도 된다.",
          "묶음 수를 두 모양을 합친 전체 조각 수로 본다.",
          m(total),
          m(extra),
        ),
        step(
          `가 대신 나 묶음을 한 개 놓을 때마다 동그라미는 ${sub(3, 1)}개씩 늘어난다. 따라서 나 묶음은 ${quotient(extra, 2)}개이고 가 묶음은 ${sub(total, b)}개이다. 늘어난 수를 맞추는 나 묶음 수는 이 값 하나로 정해진다.`,
          "한 묶음을 바꿀 때 늘어나는 동그라미 수를 밝혔다.",
          "나 묶음을 하나씩 늘려 가능한 동그라미 수를 표로 살펴도 된다.",
          "동그라미 증가량만큼 나 묶음이 생긴다고 본다.",
          m(b),
          m(a),
        ),
        step(
          `세모는 가 묶음에서 ${times(3, a)}개, 나 묶음에서 ${m(b)}개 나온다. 합하면 ${add(3 * a, b)}개이다. 동그라미 수도 ${eq(`${a}+${mul(3, b)}`, circles)}여서 기록과 맞는다.`,
          "한 종류의 묶음이 만드는 세모 수를 바르게 구했다.",
          "모든 묶음의 조각 수에서 동그라미 수를 빼도 된다.",
          "두 묶음의 세모 개수를 바꾸어 계산한다.",
          m(3 * a + b),
          m(circles),
        ),
      );
    },
  }),
  family({
    key: "cut-motif",
    title: "같은 길이로 잘라 얻을 수 있는 무늬",
    difficulty: "심화상",
    insight:
      "온전한 반복 묶음은 어디서부터 잘라도 개수가 같으므로, 남는 부분의 개수와 맨 끝 모양으로 시작 자리 후보를 차례로 거른다.",
    prerequisites: ["e3-2-2-3-c1", "e4-1-1-6-c1"],
    prompt:
      "왼쪽부터 동그라미, 동그라미, 세모, 네모, 네모를 되풀이하여 조각 $@$개를 한 줄로 놓았다. 이 줄에서 서로 이웃한 조각 $@$개를 이어서 골랐다. 그 안에 동그라미가 딱 $@$개 있고 고른 줄의 맨 오른쪽 조각은 네모이다. 맨 왼쪽에서 몇 번째 조각부터 고를 수 있는지 그 자리를 모두 쓰고 까닭을 설명하시오.",
    editions: [
      [14, 8, 3],
      [17, 9, 4],
      [18, 11, 4],
      [13, 8, 3],
    ],
    derive([stock, length, circles]) {
      const motif = ["동그라미", "동그라미", "세모", "네모", "네모"] as const;
      const blocks = Math.floor(length / 5);
      const remainder = length % 5;
      const lastStart = stock - length + 1;
      const phaseData = range(1, 5).map((phase) => ({
        phase,
        circles:
          2 * blocks +
          range(0, remainder - 1).filter(
            (offset) => motif[(phase - 1 + offset) % 5] === "동그라미",
          ).length,
        last: motif[(phase + length - 2) % 5],
      }));
      const countPhases = phaseData.filter((item) => item.circles === circles);
      const phases = countPhases
        .filter((item) => item.last === "네모")
        .map((item) => item.phase);
      const starts = range(1, lastStart).filter((start) =>
        phases.includes(((start - 1) % 5) + 1),
      );
      requireCondition(
        remainder > 0 &&
          countPhases.length > phases.length &&
          starts.length > 0,
      );
      return worked(
        `왼쪽에서 ${list(starts)}번째`,
        step(
          `연속한 다섯 조각에는 어디서부터 세어도 동그라미가 두 개 있다. ${m(length)}개를 다섯 개씩 ${m(blocks)}묶음과 나머지 ${m(remainder)}개로 나누면, 온전한 묶음에서 동그라미는 ${times(2, blocks)}개이다. 남는 부분에서 ${sub(circles, 2 * blocks)}개를 더 얻어야 한다.`,
          "온전한 묶음의 수와 남는 조각 수 중 하나를 구했다.",
          "처음 시작 자리를 하나 고르고 다섯 개씩 끊어 어떤 자리에서나 두 개씩 나온다는 것을 설명할 수 있다.",
          "왼쪽 끝에서만 다섯 조각 묶음을 셀 수 있다고 본다.",
          m(2 * blocks),
          m(remainder),
        ),
        step(
          `반복 순서의 다섯 자리에서 각각 시작해 남는 부분을 확인하면, 전체 동그라미 수는 차례로 ${list(phaseData.map((item) => item.circles))}개이다. 동그라미가 ${m(circles)}개인 첫 자리는 반복 순서 안에서 ${list(countPhases.map((item) => item.phase))}번째이다. 이때 맨 끝 모양은 차례로 ${countPhases.map((item) => item.last).join(", ")}이므로 ${list(phases)}번째에서 시작할 때만 맨 끝이 네모이다.`,
          "동그라미 조건에 맞는 반복 순서의 시작 자리를 찾았다.",
          "다섯 시작 자리에 대해 고른 줄 전체를 적고 모양 수와 마지막을 동시에 비교해도 된다.",
          "동그라미 수가 맞는 시작 자리 모두를 남긴다.",
          ...phases.map(m),
          "네모",
        ),
        step(
          `줄에서 ${m(length)}개를 끝까지 고르려면 시작 자리는 ${eq(`${stock}-${length}+1`, lastStart)}번째를 넘을 수 없다. ${m(5)}칸 뒤에는 같은 순서가 되풀이되므로, 이 범위 안에서 해당 시작 자리를 모두 세면 왼쪽에서 ${list(starts)}번째이다.`,
          "범위 안의 가능한 시작 자리 일부를 바르게 구했다.",
          "가능한 모든 실제 시작 자리의 조각을 직접 비교해도 된다.",
          "무늬 조건이 맞더라도 띠 밖까지 골라야 하는 자리를 넣는다.",
          m(lastStart),
          ...starts.map(m),
        ),
      );
    },
  }),
  family({
    key: "two-color-stairs",
    title: "두 색 재료로 끝까지 쌓는 도형 계단",
    difficulty: "심화상",
    insight:
      "한 줄씩 늘어나는 도형 배열을 두 모양의 누적 사용량으로 따로 추적하고, 마지막에 가능한 줄과 다음 불가능한 줄을 판정한다.",
    prerequisites: ["e4-1-1-6-c1", "e4-1-1-7-c2"],
    prompt:
      "첫 줄에는 동그라미 $@$개를 놓는다. 다음 줄마다 조각을 바로 위 줄보다 $@$개 더 놓되, 동그라미 줄과 세모 줄을 번갈아 놓는다. 한 줄에는 한 모양만 쓰고, 한 줄의 조각을 모두 채울 수 없으면 그 줄은 시작하지 않는다. 동그라미 $@$개, 세모 $@$개가 있을 때 가장 많이 몇 줄을 완성하며, 두 모양은 각각 몇 개 남는지 구하시오.",
    editions: [
      [2, 2, 22, 31],
      [3, 2, 36, 24],
      [1, 3, 48, 41],
      [4, 1, 46, 38],
    ],
    derive([start, growth, circleStock, triangleStock]) {
      requireCondition(start > 0 && growth > 0);
      const counts = [0, 0];
      const lines: { length: number; circles: number; triangles: number }[] =
        [];
      let next = start;
      while (
        counts[lines.length % 2] + next <=
        (lines.length % 2 === 0 ? circleStock : triangleStock)
      ) {
        counts[lines.length % 2] += next;
        lines.push({ length: next, circles: counts[0], triangles: counts[1] });
        next += growth;
      }
      const n = lines.length;
      const left = [circleStock - counts[0], triangleStock - counts[1]];
      const shape = n % 2 === 0 ? "동그라미" : "세모";
      requireCondition(n >= 5);
      return worked(
        `${m(n)}줄, 동그라미 ${m(left[0])}개, 세모 ${m(left[1])}개 남는다.`,
        step(
          `한 줄 내려갈 때 ${m(growth)}개씩 더 놓는다. 처음 두 줄은 동그라미 ${m(start)}개와 세모 ${add(start, growth)}개이다. 같은 모양의 줄까지는 두 줄을 내려가므로 같은 모양에 필요한 수는 ${times(2, growth)}개씩 늘어난다.`,
          "첫 두 줄의 길이 또는 같은 모양끼리의 증가 간격을 알아냈다.",
          "줄마다 길이를 차례로 적고 한 줄씩 건너 표시할 수 있다.",
          "같은 모양의 줄끼리도 한 줄 간격만큼 늘어난다고 본다.",
          m(2 * growth),
          m(start + growth),
        ),
        step(
          `줄마다 누적 사용량을 동그라미, 세모 순으로 쓰면 ${lines.map(({ circles, triangles }) => m(`(${circles},${triangles})`)).join(", ")}이다. 마지막 기록까지는 동그라미 ${m(circleStock)}개와 세모 ${m(triangleStock)}개를 각각 넘지 않는다.`,
          "두 모양의 누적 사용량 중 한쪽을 마지막 줄까지 맞게 적었다.",
          "줄을 완성할 때마다 해당 모양의 남은 수에서 그 줄의 길이를 빼도 된다.",
          "두 종류 재료를 합쳐서 필요한 수를 모두 충당할 수 있다고 본다.",
          m(`(${counts[0]},${counts[1]})`),
        ),
        step(
          `남은 수는 동그라미 ${sub(circleStock, counts[0])}개, 세모 ${sub(triangleStock, counts[1])}개이다. 다음 줄에는 ${shape}가 ${add(lines.at(-1)!.length, growth)}개 필요하지만 ${m(left[n % 2])}개만 남았다. 이 줄을 건너뛸 수 없으므로 최대 ${m(n)}줄이다.`,
          "다음 줄의 모양과 필요량을 알아냈지만 남는 조각이나 최대 줄 수가 빠졌다.",
          "다음 줄까지 놓을 때의 누적값을 해당 모양의 처음 재고와 비교할 수 있다.",
          "한쪽에 더 남아 있으면 모자란 모양을 바꾸어 써도 된다고 본다.",
          m(n),
          m(next),
          m(left[n % 2]),
        ),
      );
    },
  }),
];
