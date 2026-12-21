import {
  cm,
  circumference,
  cylinderHeight,
  diameter,
  diskArea,
  divisor,
  factorPairs,
  forLesson,
  inverseCircumference,
  m,
  mark,
  numbers,
  only,
  proof,
  range,
  rectangleArea,
  requireCondition,
  response,
  square,
  tex,
} from "./shared";

const family = forLesson(4);
const pi = " 계산에서는 원주율을 $3$으로 사용하시오.";
const pairList = (pairs: readonly (readonly number[])[]) =>
  pairs.map(([a, b]) => `(${m(a)}, ${m(b)})`).join(", ");
const binsAnswer = (small: number, mid: number, large: number) =>
  `작은 통 ${m(small)}개, 가운데 통 ${m(mid)}개, 큰 통 ${m(large)}개`;

export const spheres = [
  family({
    key: "packing-two-equal-pads",
    difficulty: "심화하",
    title: "구의 양쪽을 받치는 두 완충재",
    insight:
      "중심을 지난 단면의 반지름을 구의 양끝 길이로 바꾸어, 상자에 남는 길이를 양쪽에 균등하게 배분한다.",
    prerequisites: [diameter, inverseCircumference],
    prompt:
      "유리구의 중심을 지나는 평면으로 맞춘 단면 모형이 있다. 이 원의 둘레는 계산에서 $@$ cm이다. 구를 상자에 넣고 중심을 지나는 가로 방향에서 양쪽 벽과 구 사이에 같은 두께의 완충재를 하나씩 빈틈없이 끼운다. 마주 보는 상자 벽 사이의 거리는 $@$ cm이고, 다른 방향에는 공간이 충분하다. 완충재 하나의 두께와 구의 반지름을 구하시오." +
      pi,
    editions: [
      [30, 18],
      [36, 22],
      [42, 26],
      [48, 30],
    ],
    explain([c, w]) {
      const d = c / 3,
        p = (w - d) / 2;
      return response(
        `완충재 ${cm(p)}, 구의 반지름 ${cm(d / 2)}`,
        mark(
          `중심을 지나는 단면은 구와 반지름이 같은 원이다. 둘레를 원주율로 나누면 단면의 지름은 ${cm(tex`${c}\div3=${d}`)}이다.`,
          "단면이 구와 반지름이 같은 원임을 설명한다.",
          "단면 원의 한 바퀴 길이를 지름의 세 배로 보고 지름을 찾는다.",
          "단면의 둘레를 구의 가로 길이로 사용한다.",
        ),
        mark(
          `구의 반지름은 단면 지름의 절반인 ${cm(tex`${d}\div2=${d / 2}`)}이다. 중심을 가로질러 보면 반지름 두 개가 이어지므로 구가 차지하는 길이는 ${cm(d)}이다.`,
          "구의 반지름을 구한다.",
          "단면의 양쪽 끝에서 중심까지 거리가 같음을 이용한다.",
          "반지름 하나만 상자에서 빼면 된다고 생각한다.",
        ),
        mark(
          `상자 안에서 구가 차지하는 길이를 제외하면 ${cm(`${w}-${d}=${w - d}`)}가 남는다. 이를 두 완충재의 두께로 똑같이 나누면 하나가 ${cm(tex`${w - d}\div2=${p}`)}이다.`,
          "구를 빼고 남는 길이를 구한다.",
          "상자 너비의 절반에서 구의 반지름을 뺀다.",
          "남은 길이 전체를 완충재 하나에 준다.",
        ),
      );
    },
    check([c, w]) {
      const r = c / 6,
        p = w / 2 - r;
      requireCondition(p > 0);
      return proof(
        `완충재 ${cm(p)}, 구의 반지름 ${cm(r)}`,
        `=${2 * r}`,
        `=${r}`,
        `=${p}`,
      );
    },
  }),
  family({
    key: "sphere-cylinder-section-card",
    difficulty: "심화하",
    title: "원과 직사각형으로 만든 단면 도장",
    insight:
      "같은 너비를 가진 구와 원기둥의 중심 단면을 서로 다른 평면도형으로 읽어 넓이를 비교한다.",
    prerequisites: [cylinderHeight, diameter, diskArea, rectangleArea],
    prompt:
      "반지름이 $@$ cm인 구와, 밑면 지름이 그 구의 지름과 같은 원기둥이 있다. 원기둥의 높이는 $@$ cm이다. 구는 중심을 지나도록 자르고 원기둥은 두 밑면의 중심을 모두 지나도록 자른다. 잘린 면에 물감을 묻혀 한 번씩 찍을 때 어느 자국이 더 넓은지와 넓이의 차를 구하시오." +
      pi,
    editions: [
      [4, 7],
      [6, 7],
      [8, 14],
      [10, 12],
    ],
    explain([r, h]) {
      const a = 3 * r * r,
        b = 2 * r * h;
      return response(
        `${a > b ? "구" : "원기둥"}의 자국, 차 ${square(Math.abs(a - b))}`,
        mark(
          `구의 중심을 지난 단면은 반지름이 구와 같은 원이다. 따라서 자국의 넓이는 ${square(tex`${r}\times${r}\times3=${a}`)}이다.`,
          "구의 중심을 지난 단면을 원으로 알아본다.",
          "단면 원에서 반지름을 표시한 뒤 원의 넓이를 구한다.",
          "구의 겉면 전체를 도장에 사용한다고 생각한다.",
        ),
        mark(
          `원기둥의 단면은 가로가 지름 ${cm(2 * r)}이고 세로가 높이 ${cm(h)}인 직사각형이다. 직사각형 자국의 넓이는 ${square(tex`${2 * r}\times${h}=${b}`)}이다.`,
          "원기둥 단면의 가로 또는 세로를 정한다.",
          "두 밑면에 생긴 지름을 높이 방향의 선으로 잇는다.",
          "원기둥의 밑면 원 넓이를 단면 넓이로 구한다.",
        ),
        mark(
          `두 자국의 넓이를 비교하면 ${a > b ? "구" : "원기둥"}에서 생긴 자국이 더 넓다. 그 차는 ${square(`${Math.max(a, b)}-${Math.min(a, b)}=${Math.abs(a - b)}`)}이다.`,
          "두 넓이 중 더 넓은 쪽을 판정한다.",
          "두 단면의 넓이를 나란히 적고 작은 값을 빼 본다.",
          "두 넓이를 더한 값을 차로 쓴다.",
        ),
      );
    },
    check([r, h]) {
      const circle = 3 * r * r,
        rect = 2 * r * h;
      requireCondition(circle !== rect);
      return proof(
        `${circle > rect ? "구" : "원기둥"}의 자국, 차 ${square(Math.abs(circle - rect))}`,
        `=${circle}`,
        `=${rect}`,
        `=${Math.abs(circle - rect)}`,
      );
    },
  }),
  family({
    key: "turned-semicircle-outline",
    difficulty: "심화중",
    title: "반원 판의 테두리로 알아낸 구의 단면",
    insight:
      "반원 둘레는 반원호와 지름을 함께 포함하므로 지름의 절반을 단위로 읽고 회전 시 생기는 구의 중심 단면을 구한다.",
    prerequisites: [circumference, diameter, diskArea],
    prompt:
      "곧은 모서리와 굽은 모서리를 모두 따라 한 바퀴 잰 길이가 계산에서 $@$ cm인 반원 판이 있다. 곧은 모서리를 고정하고 반원 판을 한 바퀴 돌려 입체를 만들었다. 생긴 입체의 반지름을 구하고, 곧은 모서리의 한가운데를 지나면서 그 모서리에 수직으로 자른 단면의 넓이를 구하시오." +
      pi,
    editions: [[25], [35], [45], [60]],
    explain([p]) {
      const r = p / 5,
        area = 3 * r * r;
      return response(
        `반지름 ${cm(r)}, 단면 넓이 ${square(area)}`,
        mark(
          `반원 판의 곧은 모서리는 지름이라 반지름의 두 배이다. 굽은 모서리는 원주의 절반이다. 계산에서 원주는 지름의 세 배이므로 굽은 모서리는 반지름의 세 배가 된다.`,
          "곧은 모서리가 지름이고 굽은 모서리가 원주의 절반임을 설명한다.",
          "굽은 부분 두 개를 이으면 완전한 원주가 됨을 이용한다.",
          "반원 전체의 테두리를 원주의 절반으로 생각한다.",
        ),
        mark(
          `두 모서리의 길이를 합하면 반지름의 ${m(5)}배가 된다. 따라서 반지름은 ${cm(tex`${p}\div5=${r}`)}이다. 반원호의 점들은 곧은 모서리의 한가운데에서 모두 이 거리만큼 떨어져 있다. 한 바퀴 돌리면 그 한가운데가 중심인 구가 생긴다.`,
          "두 모서리의 합에서 반지름을 구한다.",
          "곧은 모서리와 굽은 모서리의 길이 비를 반지름 두 몫과 세 몫으로 나눈다.",
          "반원의 테두리를 원주율로 바로 나눈다.",
        ),
        mark(
          `곧은 모서리의 한가운데는 구의 중심이므로 이곳을 지나게 자른 단면은 반지름 ${cm(r)}인 원이다. 넓이는 ${square(tex`${r}\times${r}\times3=${area}`)}이다.`,
          "중심을 지나는 단면이 원임을 설명한다.",
          "반원의 가장 볼록한 점이 한 바퀴 돌아 그리는 원을 찾는다.",
          "단면도 반원이므로 원 넓이를 반으로 나눈다.",
        ),
      );
    },
    check([p]) {
      const r = only(range(1, p).filter((r) => 2 * r + (2 * r * 3) / 2 === p));
      return proof(
        `반지름 ${cm(r)}, 단면 넓이 ${square(3 * r * r)}`,
        "원주의 절반",
        `=${r}`,
        `=${3 * r * r}`,
      );
    },
  }),
  family({
    key: "two-ring-sorting",
    difficulty: "심화중",
    title: "두 원형 고리로 구를 세 크기로 분류하기",
    insight:
      "중심을 지난 원의 둘레에서 구의 지름을 복원하고, 두 차례 검사에서 경계와 앞서 빠진 구를 모두 처리한다.",
    prerequisites: [inverseCircumference],
    prompt:
      "유리구 가, 나, 다의 중심을 지나는 단면의 원주는 계산에서 차례로 $@$ cm, $@$ cm, $@$ cm이다. 가는 $@$개, 나는 $@$개, 다는 $@$개 있다. 구를 먼저 안쪽 지름이 $@$ cm인 고리에 한 개씩 대어 통과한 것을 작은 통에 담는다. 남은 구만 안쪽 지름이 $@$ cm인 둘째 고리에 대어 통과한 것을 가운데 통에 담고, 나머지는 큰 통에 담는다. 실험 기준으로 구의 지름이 고리의 안쪽 지름보다 작을 때만 통과로 센다. 세 통에 담기는 구의 수를 풀이와 함께 쓰시오." +
      pi,
    editions: [
      [18, 24, 33, 4, 6, 9, 8, 11],
      [27, 15, 21, 8, 3, 7, 7, 10],
      [36, 18, 27, 9, 5, 6, 7, 9],
      [24, 42, 30, 7, 4, 8, 9, 13],
    ],
    explain([a, b, c, x, y, z, p, q]) {
      const ds = [a / 3, b / 3, c / 3],
        ns = [x, y, z];
      const groups = ns.reduce(
        (out, n, i) => {
          out[ds[i] < p ? 0 : ds[i] < q ? 1 : 2] += n;
          return out;
        },
        [0, 0, 0],
      );
      const label = (d: number) =>
        d < p ? "작은 통" : d < q ? "가운데 통" : "큰 통";
      return response(
        binsAnswer(groups[0], groups[1], groups[2]),
        mark(
          `구의 중심을 지나는 단면은 구에서 가장 넓게 지나가는 원이다. 이 원의 지름이 구의 지름이므로 원주를 원주율로 나누면 가, 나, 다의 지름은 차례로 ${cm(ds[0])}, ${cm(ds[1])}, ${cm(ds[2])}이다.`,
          "구의 지름 중 하나를 원주에서 구한다.",
          "각 단면 원에서 반지름을 구한 뒤 두 배 한다.",
          "단면의 원주를 고리 안쪽 지름과 바로 비교한다.",
        ),
        mark(
          `지름 ${cm(p)}보다 작은 구만 작은 통에 넣는다. 거기에 담기지 않은 구 중 지름 ${cm(q)}보다 작은 구만 가운데 통에 넣고, 고리와 같은 크기도 통과하지 않은 것으로 센다. 그러므로 가는 ${label(ds[0])}, 나는 ${label(ds[1])}, 다는 ${label(ds[2])}에 담긴다.`,
          "한 고리의 기준을 적용하거나 경계에서 통과하지 않음을 설명한다.",
          "지름을 작은 순서의 눈금에 적고 두 고리 지점에서 나눈다.",
          "둘째 고리를 통과할 구에 첫째에서 이미 빼낸 구도 넣는다.",
        ),
        mark(
          `세 종류의 개수 ${m(x)}개, ${m(y)}개, ${m(z)}개를 정해진 통에 각각 더한다. 결과는 ${binsAnswer(groups[0], groups[1], groups[2])}이다.`,
          "한 통에 담기는 구의 수를 정확히 센다.",
          "구를 종류별로 세어 고리를 통과하는 순서대로 이동해 본다.",
          "구의 종류를 셀 뿐 각 종류의 실제 개수를 반영하지 않는다.",
        ),
      );
    },
    check([a, b, c, x, y, z, p, q]) {
      requireCondition(p < q);
      const total = [
        [a, x],
        [b, y],
        [c, z],
      ];
      const countBelow = (d: number) =>
        total.filter(([c]) => c < 3 * d).reduce((sum, [, n]) => sum + n, 0);
      const small = countBelow(p),
        both = countBelow(q);
      return proof(
        binsAnswer(small, both - small, x + y + z - both),
        [cm(a / 3), cm(b / 3), cm(c / 3)],
        [cm(p), cm(q)],
        binsAnswer(small, both - small, x + y + z - both),
      );
    },
  }),
  family({
    key: "mixed-sphere-column",
    difficulty: "심화상",
    title: "길이를 꼭 채운 두 크기 구의 개수",
    insight:
      "구의 지름만큼 차지하는 단위를 이어 붙여 큰 구의 가능한 개수를 좁히고, 남은 길이에 작은 구가 정확히 맞는 경우를 남긴다.",
    prerequisites: [diameter, divisor],
    prompt:
      "반지름이 각각 $@$ cm, $@$ cm인 두 종류의 구가 있다. 두 번째 구가 더 크다. 선반의 가로 방향으로 두 벽 사이의 길이가 $@$ cm이고, 다른 방향의 공간은 충분하다. 구를 한 줄로 놓아 모든 중심이 같은 가로 직선 위에 오게 하고, 옆 구끼리 또는 양끝 구와 벽 사이에 틈이 없게 한다. 큰 구를 $@$개 이상, 작은 구도 한 개 이상 쓰려면 가능한 (작은 구, 큰 구)의 개수 짝을 모두 구하시오.",
    editions: [
      [3, 5, 90, 3],
      [4, 6, 132, 4],
      [5, 7, 148, 3],
      [6, 9, 174, 4],
    ],
    explain([r, s, length, low]) {
      const a = 2 * r,
        b = 2 * s,
        max = Math.floor((length - a) / b);
      const candidates = range(low, max).map((n) => ({
        n,
        left: length - b * n,
      }));
      const valid = candidates
        .filter(({ left }) => left % a === 0)
        .map(({ n, left }) => [left / a, n]);
      return response(
        pairList(valid),
        mark(
          `한 직선 위에서 구는 중심 양쪽으로 반지름 하나씩, 곧 지름만큼의 길이를 차지한다. 맞닿은 점에서는 차지하는 길이가 겹치지 않는다. 작은 구 하나는 ${cm(a)}, 큰 구 하나는 ${cm(b)}씩 선반 길이를 채운다.`,
          "작은 구 또는 큰 구가 차지하는 지름을 구한다.",
          "중심선을 따라 각 구의 지름을 한 구간으로 표시한다.",
          "구마다 반지름만큼의 자리만 주면 된다고 생각한다.",
        ),
        mark(
          `작은 구도 적어도 하나 필요하므로 큰 구에 쓸 수 있는 길이는 많아도 ${cm(`${length}-${a}=${length - a}`)}이다. ${cm(b)}씩 넣을 수 있는 큰 구는 최대 ${m(max)}개이다. 따라서 큰 구를 ${m(low)}개부터 ${m(max)}개까지 빠짐없이 살피면 된다.`,
          "큰 구의 개수 하한을 적용하거나 최대 후보를 구한다.",
          "큰 구를 하나씩 늘리다가 작은 구 하나도 놓을 수 없게 되는 직전에서 멈춘다.",
          "큰 구만으로 선반을 채우는 경우를 후보에 둔다.",
        ),
        mark(
          `큰 구를 ${m(low)}개부터 하나씩 늘리면 남는 길이는 차례로 ${numbers(candidates.map(({ left }) => left))} cm이다. 그중 ${cm(a)}로 나누어떨어지는 길이에만 작은 구가 빈틈없이 들어간다. 남은 길이를 지름으로 나누어 얻은 짝은 ${pairList(valid)}이다.`,
          "한 후보에서 남은 길이가 작은 구 지름으로 나누어지는지 확인한다.",
          "작은 구의 개수를 먼저 정하고 큰 구에 맞는 남은 길이를 거꾸로 확인한다.",
          "나머지가 생기는 길이에도 구를 하나 더 넣는다.",
        ),
      );
    },
    check([r, s, l, lo]) {
      const options = range(1, l)
        .flatMap((a) =>
          range(lo, Math.floor(l / (2 * s)))
            .filter((b) => 2 * r * a + 2 * s * b === l)
            .map((b) => [a, b]),
        )
        .sort(([, b], [, c]) => b - c);
      requireCondition(options.length > 0);
      return proof(
        pairList(options),
        [cm(2 * r), cm(2 * s)],
        [m(lo), m(Math.floor((l - 2 * r) / (2 * s)))],
        pairList(options),
      );
    },
  }),
  family({
    key: "square-ring-spheres",
    difficulty: "심화상",
    title: "정사각형 길을 빈틈없이 잇는 가장 큰 구",
    insight:
      "모서리에서 구를 중복해 세지 않으면 한 변의 같은 간격 수가 전체를 결정하므로 약수와 개수 제한을 함께 사용한다.",
    prerequisites: [diameter, factorPairs],
    prompt:
      "같은 크기의 구를 정사각형 테두리를 따라 둔다. 정사각형의 한 변은 $@$ cm이고, 각 꼭짓점에는 구의 중심이 하나씩 온다. 각 변에서 이웃한 구의 중심은 그 변 위에 있고, 그 구끼리는 한 점에서 맞닿아야 한다. 구의 반지름은 자연수 센티미터이다. 구는 적어도 $@$개, 많아도 $@$개 써야 한다. 사용할 수 있는 가장 큰 반지름과 그때의 구 개수를 구하시오.",
    editions: [
      [48, 15, 26],
      [60, 21, 42],
      [72, 25, 39],
      [84, 29, 58],
    ],
    explain([side, lo, hi]) {
      const min = Math.ceil(lo / 4),
        max = Math.floor(hi / 4);
      const counts = range(min, max).filter((n) => side % (2 * n) === 0);
      const n = counts[0],
        r = side / (2 * n);
      return response(
        `반지름 ${cm(r)}, 구 ${m(4 * n)}개`,
        mark(
          `이웃한 두 구가 맞닿으면 각 중심에서 맞닿는 점까지 반지름 하나씩이다. 따라서 한 변을 이웃한 중심 사이의 거리인 지름으로 빈틈없이 나눈다. 지름이 반지름의 두 배이므로 한 변을 반으로 나눈 ${cm(side / 2)}를 한 변의 간격 수로 나눈 몫이 반지름이다.`,
          "이웃한 구의 중심 간격이 지름임을 구한다.",
          "꼭짓점에서 다음 꼭짓점까지의 간격을 지름 단위로 셈한다.",
          "이웃한 구의 중심 사이를 반지름 하나로 센다.",
        ),
        mark(
          `한 변에서 시작 꼭짓점의 구부터 마지막 꼭짓점 바로 앞 구까지 세면 간격 하나에 구 하나가 대응한다. 다음 변이 마지막 꼭짓점의 구를 세므로 네 변을 합해도 겹치지 않는다. 전체 개수는 간격 수의 네 배라 한 변의 간격 수는 ${m(min)} 이상 ${m(max)} 이하이어야 한다.`,
          "네 꼭짓점의 구를 두 번씩 세면 안 된다고 설명한다.",
          "한 변의 구 수에서 끝 구 한 개를 빼고 네 배 한다.",
          "한 변의 양 끝 구를 모두 포함하여 네 배 한다.",
        ),
        mark(
          `반지름이 자연수여야 하므로 가능한 간격 수는 ${m(side / 2)}의 약수 중 범위 안에 있는 ${numbers(counts)}이다. 반지름을 가장 크게 하려면 간격을 가장 적게 나눈 ${m(n)}을 고른다. 반지름은 ${cm(tex`${side / 2}\div${n}=${r}`)}이고 구는 ${m(tex`4\times${n}=${4 * n}`)}개이다.`,
          "간격 수 하나를 나누어떨어지는지 확인한다.",
          "큰 자연수 반지름부터 지름 단위로 변을 나누어 보고 전체 개수까지 확인한다.",
          "간격이 가장 많은 경우에 구가 가장 크다고 생각한다.",
        ),
      );
    },
    check([s, lo, hi]) {
      const valid = range(1, s).filter(
        (r) => s % (2 * r) === 0 && lo <= (2 * s) / r && (2 * s) / r <= hi,
      );
      requireCondition(valid.length > 0);
      const r = Math.max(...valid);
      return proof(
        `반지름 ${cm(r)}, 구 ${m((2 * s) / r)}개`,
        cm(s / 2),
        [Math.ceil(lo / 4), Math.floor(hi / 4)],
        [`=${r}`, `=${(2 * s) / r}$`],
      );
    },
  }),
];
