import {
  angleVertex,
  comparison,
  degree,
  degrees,
  division,
  family,
  num,
  only,
  proof,
  range,
  requireCondition,
  rightAngle,
  solution,
  tex,
} from "./shared";

const eq = (text: string) => num(text);
const origins = (left: number, right: number) =>
  `왼쪽 ${degree(left)}, 오른쪽 ${degree(right)}`;
const photos = ["가", "나", "다"] as const;

export const measurementFamilies = [
  family(2, {
    key: "center-before-reading",
    difficulty: "심화하",
    title: "각도기 사진에서 고를 기록",
    insight:
      "시작 눈금과 꼭짓점이 모두 맞은 기록을 가려 내고 같은 눈금의 두 숫자를 구별한다.",
    prerequisites: [angleVertex, comparison],
    prompt: tex`한 각을 잰 사진 세 장의 메모가 있다. 가에서는 중심을 꼭짓점에, 한 변을 $@$도 눈금에 맞추었다. 나에서는 중심을 꼭짓점이 아닌 변 위의 점에, 한 변을 $0^\circ$에 맞추었다. 다에서는 중심을 꼭짓점에, 한 변을 오른쪽 $0^\circ$에 맞추었다. 다 사진에서 다른 변이 닿은 곳에는 왼쪽에서 시작하는 줄에 $@^\circ$, 오른쪽에서 시작하는 줄에 $@^\circ$가 적혀 있다. 각도기의 영 눈금에서 바로 읽는 방법으로 각을 잴 수 있는 사진과 그 각도를 쓰고 나머지 두 사진을 쓰지 않는 이유를 설명하시오.`,
    editions: [
      [10, 139, 41],
      [15, 53, 127],
      [20, 107, 73],
      [5, 61, 119],
    ],
    explain([off, left, right]) {
      return solution(
        `다, ${degree(right)}`,
        [
          `가에서는 중심이 꼭짓점에 있지만 기준 변이 ${degree(off)}에 있어 영에서 바로 잴 수 없다. 다에서는 한 변이 오른쪽 영에 있어 그 줄에서 바로 읽을 수 있다.`,
          "기준 변이 영 눈금에 있는지 확인했다.",
          "영 눈금에서 눈금 줄을 따라가도 된다.",
          "가의 기준 변이 영에 있다고 읽었다.",
        ],
        [
          "나에서 각도기의 중심은 두 변이 함께 시작하는 꼭짓점에 놓이지 않았다. 변 위 다른 점에서는 각의 벌어진 정도를 읽을 수 없으므로 제외한다.",
          "나에서 중심 위치가 어긋났음을 밝혔다.",
          "각의 꼭짓점과 각도기의 중심을 각각 표시해도 된다.",
          "한 변이 영에 닿으면 중심은 어디에 있어도 된다고 했다.",
        ],
        [
          `다에서는 오른쪽 영과 같은 줄을 따라 다른 변이 가리키는 ${degree(right)}를 읽는다. ${degree(left)}는 왼쪽 영부터 읽은 값이므로 이 각의 크기가 아니다.`,
          "다에서 오른쪽 영의 눈금값을 골랐다.",
          "왼쪽 영을 기준으로 하는 다른 각의 눈금임을 확인해도 된다.",
          "왼쪽에서 시작하는 눈금을 답으로 썼다.",
        ],
      );
    },
    check([off, left, right]) {
      requireCondition(
        off > 0 &&
          off < 90 &&
          left + right === 180 &&
          left !== right &&
          left > 0 &&
          right > 0,
      );
      const photos = [
        { center: true, zero: off },
        { center: false, zero: 0 },
        { center: true, zero: 0 },
      ];
      const index = only(
        range(0, 2).filter((i) => photos[i].center && photos[i].zero === 0),
      );
      return proof(
        `${["가", "나", "다"][index]}, ${degree(180 - left)}`,
        [degree(off), "영"],
        ["나", "꼭짓점"],
        [degree(right), "오른쪽"],
      );
    },
  }),
  family(2, {
    key: "paired-origins",
    difficulty: "심화하",
    title: "두 영에서 같은 눈금을 본 기록",
    insight:
      "한 눈금의 두 값이 반원 전체를 이루는 점을 이용해 두 값의 차에서 양쪽 읽기를 복원한다.",
    prerequisites: [rightAngle, division],
    prompt: tex`반원 각도기의 중심에 꼭짓점을 맞추고, 한 변을 오른쪽 $0^\circ$에 놓았다. 다른 변이 닿은 눈금에는 두 값이 적혀 있었는데, 왼쪽 영부터 읽은 값이 오른쪽 영부터 읽은 값보다 $@^\circ$ 컸다는 메모만 남았다. 같은 자리에 적힌 두 값과 실제로 잰 각의 크기를 쓰고 까닭을 설명하시오.`,
    editions: [[26], [46], [64], [88]],
    explain([gap]) {
      const r = (180 - gap) / 2,
        l = r + gap;
      return solution(
        `${origins(l, r)}, 실제 각 ${degree(r)}`,
        [
          "다른 변이 가리킨 곳에서 반원 눈금이 양쪽으로 나뉜다. 왼쪽 영부터 잰 값과 오른쪽 영부터 잰 값을 붙이면 반원 전체인 $180^\\circ$이다.",
          "두 눈금의 합이 반원 각이라는 근거를 밝혔다.",
          "두 각이 직각 둘과 같은 크기임을 이용해도 된다.",
          "두 눈금이 같은 값이라고 보았다.",
        ],
        [
          `왼쪽에서 읽은 값에만 더 들어 있는 ${degree(gap)}를 전체에서 빼면 같은 크기인 작은 각 둘이 남는다. ${eq(tex`180^\circ-${gap}^\circ=${180 - gap}^\circ`)}이므로 오른쪽 값은 ${eq(tex`${180 - gap}^\circ\div2=${r}^\circ`)}이다.`,
          "두 값이 같아지도록 차를 한 번 빼었다.",
          "오른쪽 값을 두 번 적고 왼쪽 값의 더 큰 부분을 따로 그려도 된다.",
          "반원을 먼저 반으로 가르고 한쪽에 차 전체를 더했다.",
        ],
        [
          `왼쪽 값은 ${eq(tex`${r}^\circ+${gap}^\circ=${l}^\circ`)}이다. 한 변을 오른쪽 영에 놓았으므로 실제로 잰 각은 오른쪽 눈금 ${degree(r)}이다.`,
          "왼쪽 값을 복원하고 기준 변과 같은 줄을 골랐다.",
          "두 값의 합과 차를 다시 확인해도 된다.",
          "큰 눈금을 실제 각으로 골랐다.",
        ],
      );
    },
    check([gap]) {
      const r = only(range(1, 89).filter((x) => 180 - x === x + gap));
      return proof(
        `${origins(180 - r, r)}, 실제 각 ${degree(r)}`,
        "180^\\circ",
        [`=${r}^\\circ`, "\\div2"],
        [`=${180 - r}^\\circ`, "오른쪽"],
      );
    },
  }),
  family(2, {
    key: "hidden-baseline",
    difficulty: "심화중",
    title: "테이프 안에 가려진 시작 눈금",
    insight:
      "크기를 아는 각으로 가려진 기준 변의 눈금을 역으로 복원하고 다른 줄로 남긴 새 측정값을 같은 줄로 돌린다.",
    prerequisites: [comparison, rightAngle],
    prompt: tex`반원 각도기와 두 각의 꼭짓점은 한 점에 맞추었다. 두 각의 한 변은 같은 기울어진 기준 변이다. 테이프 때문에 기준 변이 가리키는 눈금은 보이지 않는다. 다른 두 변은 모두 기준 변에서 왼쪽 영의 숫자가 커지는 쪽에 있다. 시험용 각의 크기는 $@^\circ$이고, 그 각의 다른 변은 왼쪽 영에서 $@^\circ$를 가리킨다. 찾으려는 각의 다른 변은 오른쪽 영에서 $@^\circ$를 가리킨다. 가려진 왼쪽 눈금과 찾으려는 각을 구하시오.`,
    editions: [
      [26, 61, 69],
      [35, 82, 57],
      [18, 49, 81],
      [44, 105, 41],
    ],
    explain([known, mark, right]) {
      const start = mark - known,
        end = 180 - right,
        a = end - start;
      return solution(
        `기준 변 ${degree(start)}, 찾는 각 ${degree(a)}`,
        [
          `두 각의 출발 변은 같다. 시험용 각은 왼쪽 눈금이 커지는 쪽으로 ${degree(known)} 벌어졌으므로 출발 눈금은 ${eq(tex`${mark}^\circ-${known}^\circ=${start}^\circ`)}이다.`,
          "시험 각의 끝에서 각의 크기만큼 되돌렸다.",
          "처음 눈금부터 알려진 각도만큼 가면 끝 눈금에 닿는다고 확인해도 된다.",
          "기준 변을 영이라고 두었다.",
        ],
        [
          `한 곳의 왼쪽 눈금과 오른쪽 눈금을 더하면 반원인 $180^\\circ$이다. 찾는 각의 끝을 왼쪽 눈금으로 바꾸면 ${eq(tex`180^\circ-${right}^\circ=${end}^\circ`)}이다.`,
          "오른쪽 눈금을 같은 위치의 왼쪽 값으로 바꿨다.",
          "기준 변도 오른쪽 값으로 바꿔 모두 오른쪽 값을 써도 된다.",
          "서로 다른 눈금 줄의 값을 곧바로 뺐다.",
        ],
        [
          `두 눈금을 같은 줄에서 보았으므로 끝의 눈금에서 출발 눈금을 뺀다. 찾으려는 각은 ${eq(tex`${end}^\circ-${start}^\circ=${a}^\circ`)}이다.`,
          "같은 시작점에서 두 번째 각의 벌어진 양을 구했다.",
          "출발 눈금부터 도 눈금을 몇 칸 지나는지 세어도 된다.",
          "끝 눈금을 각의 크기로 그대로 썼다.",
        ],
      );
    },
    check([known, mark, right]) {
      const start = only(range(1, 179).filter((x) => x + known === mark));
      const angle = only(
        range(1, 179).filter((x) => 180 - (start + x) === right),
      );
      return proof(
        `기준 변 ${degree(start)}, 찾는 각 ${degree(angle)}`,
        `=${start}^\\circ`,
        `=${180 - right}^\\circ`,
        `=${angle}^\\circ`,
      );
    },
  }),
  family(2, {
    key: "unlabeled-eyelets",
    difficulty: "심화중",
    title: "눈금 줄 표시가 빠진 천공표",
    insight:
      "서로 반대 방향으로 커지는 두 줄을 구별하여 같은 줄에 속하는 값의 조합을 정한다.",
    prerequisites: [comparison, rightAngle],
    prompt: tex`반원 각도기의 중심에서 두 점을 향하는 반직선을 그었다. 왼쪽 영에서 각도기 가장자리를 따라가면 가 점, 나 점 순서로 나온다. 가 점에서는 $@^\circ$ 또는 $@^\circ$, 나 점에서는 $@^\circ$ 또는 $@^\circ$를 읽을 수 있다. 적힌 두 값의 줄 이름은 지워졌다. 가 점은 왼쪽 영보다 오른쪽 영에 각으로 잰 거리가 더 가깝다. 두 점의 왼쪽 눈금과 두 반직선 사이의 각을 구하시오.`,
    editions: [
      [25, 155, 164, 16],
      [48, 132, 155, 25],
      [145, 35, 159, 21],
      [119, 61, 138, 42],
    ],
    explain([a, b, c, d]) {
      const g = Math.max(a, b),
        n = Math.max(c, d);
      return solution(
        `왼쪽 눈금 가 ${degree(g)}, 나 ${degree(n)}, 사이 각 ${degree(n - g)}`,
        [
          `가 점에서 오른쪽 영까지의 각이 더 작으므로 ${degrees([a, b])} 중 작은 ${degree(Math.min(a, b))}가 오른쪽 눈금이다. 따라서 가 점의 왼쪽 눈금은 ${degree(g)}이다.`,
          "어느 영에 더 가깝다는 조건으로 가 점의 두 값을 구분했다.",
          "직각 눈금 뒤에 있는 점이라는 뜻으로 설명해도 된다.",
          "오른쪽 영에 가깝다는 말을 왼쪽 눈금이 작다는 뜻으로 읽었다.",
        ],
        [
          `왼쪽 영에서 가 점을 지나 나 점에 이르면 같은 줄의 숫자가 더 커진다. 나 점의 값 ${degrees([c, d])} 중 ${degree(g)}보다 큰 값은 ${degree(n)}뿐이다. 따라서 그 값이 나 점의 왼쪽 눈금이다.`,
          "가에서 나로 갈 때 왼쪽 눈금이 커짐을 이용했다.",
          "오른쪽 눈금은 작아지는 성질로 나의 오른쪽 값을 먼저 찾아도 된다.",
          "서로 다른 줄에서 큰 값과 작은 값을 가져왔다.",
        ],
        [
          `나 점까지 잰 각에는 가 점까지 잰 각과 두 반직선 사이의 각이 함께 들어 있다. 둘의 기준이 왼쪽 영으로 같으므로 사이 각은 ${eq(tex`${n}^\circ-${g}^\circ=${n - g}^\circ`)}이다.`,
          "같은 쪽 영을 기준으로 한 두 값을 뺐다.",
          "두 오른쪽 눈금의 차를 구해도 된다.",
          "두 점의 눈금을 더했다.",
        ],
      );
    },
    check([a, b, c, d]) {
      requireCondition(a + b === 180 && c + d === 180);
      const [g, n] = only(
        [a, b].flatMap((x) =>
          [c, d].filter((y) => x > 180 - x && x < y).map((y) => [x, y]),
        ),
      );
      return proof(
        `왼쪽 눈금 가 ${degree(g)}, 나 ${degree(n)}, 사이 각 ${degree(180 - g - (180 - n))}`,
        "오른쪽",
        [degree(g), degree(n)],
        `=${n - g}^\\circ`,
      );
    },
  }),
  family(2, {
    key: "mixed-scale-ledger",
    difficulty: "심화상",
    title: "낭독과 다른 각도기 장부",
    insight:
      "하나만 잘못된 두 줄 기록에서 한 줄을 뒤집는 세 후보를 만들고 서로 다른 두 관찰로 걸러 낸다.",
    prerequisites: [comparison, rightAngle],
    prompt: tex`서로 다른 각 가, 나, 다에서 꼭짓점을 중심에 맞추고 한 변을 왼쪽 영에 놓았다. 다른 변이 가리킨 눈금을 차례로 $@^\circ$, $@^\circ$, $@^\circ$라고 기록했다. 정확히 한 각에서 오른쪽 영의 줄을 잘못 읽었고 나머지는 바르다. 실제로 가는 다보다 작고, 나는 다보다 $@^\circ$를 넘게 더 크다. 잘못 기록한 각과 바른 세 값을 구하시오.`,
    editions: [
      [20, 40, 25, 10],
      [20, 106, 88, 10],
      [48, 150, 133, 10],
      [55, 150, 133, 10],
    ],
    explain([a, b, c, gap]) {
      const raw = [a, b, c];
      const rows = raw.map((x, i) =>
        raw.map((y, j) => (i === j ? 180 - x : y)),
      );
      const index = only(
        range(0, 2).filter(
          (i) => rows[i][0] < rows[i][2] && rows[i][1] > rows[i][2] + gap,
        ),
      );
      const good = rows[index];
      return solution(
        `${photos[index]}의 기록, 바른 값 가·나·다 순서 ${degrees(good)}`,
        [
          `오른쪽 줄의 값과 같은 곳에 있는 왼쪽 줄의 값은 합이 $180^\\circ$이다. 잘못된 한 곳만 바꾸므로 가만 고치면 ${degrees(rows[0])}, 나만 고치면 ${degrees(rows[1])}, 다만 고치면 ${degrees(rows[2])}이다.`,
          "각 후보에서 한 눈금만 반원의 나머지 값으로 고쳤다.",
          "각 이름마다 틀렸다고 가정한 뒤 한 줄씩 작성해도 된다.",
          "세 값 모두를 오른쪽 눈금에서 왼쪽 눈금으로 바꾸었다.",
        ],
        [
          `가가 다보다 작아야 한다. ${rows.map(([x, , z], i) => `${photos[i]}만 고치면 ${degree(x)}가 ${degree(z)}보다 ${x < z ? "작아 통과한다" : "작지 않아 제외된다"}`).join(". ")}.`,
          "가와 다의 대소 판단을 각 경우에 적용했다.",
          "가와 다의 눈금 위치를 같은 쪽에서 비교해도 된다.",
          "고치기 전 값만 비교했다.",
        ],
        [
          `나는 다보다 ${degree(gap)}를 넘게 더 커야 한다. ${rows
            .map((row, i) => ({ row, i }))
            .filter(({ row }) => row[0] < row[2])
            .map(
              ({ row: [, y, z], i }) =>
                `${photos[i]}만 고치면 ${degree(y)}가 ${degree(z)}에 ${degree(gap)}를 더한 ${degree(z + gap)}보다 ${y > z + gap ? "커서 남는다" : "크지 않아 빠진다"}`,
            )
            .join(
              ". ",
            )}. 따라서 ${photos[index]}의 기록만 고치면 두 조건을 모두 만족한다.`,
          "남은 줄의 각도 차를 둘째 조건으로 검사했다.",
          "나에서 다를 뺀 값이 기준을 넘는지 보아도 된다.",
          "주어진 차와 같은 경우도 통과시켰다.",
        ],
      );
    },
    check([a, b, c, gap]) {
      const raw = [a, b, c];
      const confirmed = range(1, 179).flatMap((x) =>
        range(1, 179).flatMap((y) => {
          const list = [c, 180 - c].filter(
            (z) =>
              x < z &&
              y - z > gap &&
              [x, y, z].filter((m, i) => m !== raw[i]).length === 1 &&
              [x, y, z].every((m, i) => m === raw[i] || m + raw[i] === 180),
          );
          return list.map((z) => [x, y, z]);
        }),
      );
      const values = only(confirmed),
        i = values.findIndex((x, j) => x !== raw[j]);
      return proof(
        `${photos[i]}의 기록, 바른 값 가·나·다 순서 ${degrees(values)}`,
        "180^\\circ",
        "가가 다보다",
        `${photos[i]}의 기록`,
      );
    },
  }),
  family(2, {
    key: "uniform-extra-ticks",
    difficulty: "심화상",
    title: "반원 각도기에 보탤 같은 간격의 눈금",
    insight:
      "기존 모든 구간을 같은 수로 쪼개야 하므로 필요한 두 위치를 함께 담을 수 있는 가장 성긴 간격을 찾는다.",
    prerequisites: [comparison, division, rightAngle],
    prompt: tex`양 끝에 영이 있는 반원 모양 각도기가 있다. 왼쪽 영에서 $@^\circ$ 간격으로 양 끝까지 큰 눈금을 그었다. 큰 눈금 사이마다 같은 수의 작은 눈금을 같은 간격으로 추가한다. 모든 칸의 간격은 같아야 한다. 왼쪽 영에서 $@^\circ$인 각과 오른쪽 영에서 $@^\circ$인 각을 정확한 눈금에 맞추어 그리려면 작은 눈금을 가장 적게 몇 개 추가해야 하는지 풀이를 쓰시오. 간격을 나눈 뒤의 한 칸은 자연수 도이다.`,
    editions: [
      [60, 40, 80],
      [60, 45, 75],
      [60, 48, 48],
      [60, 30, 40],
    ],
    explain([coarse, left, right]) {
      const other = 180 - right;
      const divisors = range(1, coarse)
        .filter((x) => coarse % x === 0)
        .reverse();
      const step = divisors.find((x) => left % x === 0 && other % x === 0)!;
      const intervals = 180 / coarse,
        per = coarse / step - 1,
        count = intervals * per;
      return solution(
        `추가 눈금 ${num(count)}개`,
        [
          `오른쪽 영에서 ${degree(right)}인 곳은 왼쪽 영에서 ${eq(tex`180^\circ-${right}^\circ=${other}^\circ`)}인 곳이다. 따라서 왼쪽 영부터 잰 ${degrees([left, other])}가 둘 다 새 눈금이 되어야 한다.`,
          "두 표시의 위치를 같은 영에서 읽은 값으로 바꿨다.",
          "오른쪽 영을 기준으로 두 표시를 같이 바꿔도 된다.",
          "오른쪽에서 읽은 값과 왼쪽에서 읽은 위치가 항상 같다고 보았다.",
        ],
        [
          `한 칸이 큰 눈금 사이 ${degree(coarse)}에 남김없이 들어가야 한다. 큰 간격부터 따지면 ${degrees(divisors.slice(0, divisors.indexOf(step) + 1))}이다. 이 가운데 ${divisors
            .slice(0, divisors.indexOf(step))
            .map(
              (x) =>
                `${degree(x)}는 ${degree(left % x !== 0 ? left : other)}에 남김없이 들어가지 않고`,
            )
            .join(
              ", ",
            )} ${degree(step)}만 두 표시의 각도에 모두 남김없이 들어간다. 이보다 큰 간격은 모두 제외했으므로 가능한 가장 큰 한 칸은 ${degree(step)}이다.`,
          "큰 눈금과 두 표시를 모두 나누어떨어지게 해야 한다고 판단했다.",
          "큰 눈금 한 구간을 둘, 셋, 넷으로 나누며 두 위치를 점검해도 된다.",
          "한 표시만 맞는 더 큰 칸을 골랐다.",
        ],
        [
          `큰 구간은 ${eq(tex`180\div${coarse}=${intervals}`)}개다. 큰 구간 하나를 ${eq(tex`${coarse}\div${step}=${per + 1}`)}칸으로 나누면 양 끝은 이미 있어 눈금은 ${eq(`${per + 1}-1=${per}`)}개만 더 그린다. 전체에는 ${eq(tex`${intervals}\times${per}=${count}`)}개를 보탠다.`,
          "큰 구간마다 양 끝을 제외하고 새로 생기는 눈금을 셌다.",
          "반원 전체의 새 칸 수에서 이미 있던 경계까지 고려해도 된다.",
          "칸 수를 새 눈금 수로 사용했다.",
        ],
      );
    },
    check([coarse, left, right]) {
      requireCondition(180 % coarse === 0);
      const pieces = range(1, coarse).find((n) => {
        const step = coarse / n;
        return (
          Number.isInteger(step) &&
          range(0, 180 / step)
            .map((i) => i * step)
            .includes(left) &&
          range(0, 180 / step)
            .map((i) => 180 - i * step)
            .includes(right)
        );
      });
      requireCondition(pieces !== undefined && pieces > 1);
      const count = 180 / (coarse / pieces) - 180 / coarse;
      return proof(
        `추가 눈금 ${num(count)}개`,
        degree(180 - right),
        degree(coarse / pieces),
        `=${count}`,
      );
    },
  }),
];
