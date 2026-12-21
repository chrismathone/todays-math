import {
  add,
  family,
  grouped,
  list,
  mul,
  n,
  only,
  p,
  range,
  requireCondition,
  sub,
} from "./shared";

const teams = ["가", "나", "다"] as const;
const stands = [...teams, "라"] as const;
const stockRows = ["가 받음", "가 보냄", "나 받음", "나 보냄"];

function readRows(
  labels: readonly string[],
  amounts: readonly number[],
  unit: string,
) {
  return labels
    .map((label, i) => {
      const amount = amounts[i];
      const tens = Math.floor(amount / 10);
      const ones = amount % 10;
      return `「${label}」 줄은 큰 그림 ${n(tens)}개, 작은 그림 ${n(ones)}개이므로 ${n(`10\\times${tens}+${ones}=${amount}`)}${unit}이다.`;
    })
    .join(" ");
}

const more = (
  a: number,
  b: number,
  left: string,
  right: string,
  unit: string,
) => `${a > b ? left : right} ${n(Math.abs(a - b))}${unit} 더 많음`;

export const readGraphs = [
  family({
    key: "compare-loose-cans-after-packing",
    lesson: 1,
    difficulty: "심화하",
    title: "상자에 넣고 남는 캔이 가장 많은 모둠",
    insight:
      "그림그래프에서 읽은 처음 캔 수의 순위와 상자에 담은 뒤의 나머지 순위를 구별한다.",
    prerequisites: [p.tens, p.remainder, p.remainderBound],
    graph: {
      title: "모은 빈 캔",
      unitName: "개",
      labels: teams,
    },
    prompt:
      "그림그래프는 가, 나, 다 모둠이 모은 빈 캔의 수를 나타냅니다. 모둠마다 자기 캔을 $@$개씩 상자에 가득 담고, 상자를 더 채울 수 없을 때 남은 캔은 따로 둡니다. 남은 캔이 가장 많은 모둠과 그 모둠에 남은 캔 수를 구하고 까닭을 쓰시오.",
    editions: [
      [5, 21, 17, 9],
      [6, 17, 20, 21],
      [4, 16, 22, 29],
      [7, 23, 20, 31],
    ],
    marks: [
      [
        "두 크기의 범례를 확인하고 한 줄 이상을 정확히 읽는다.",
        "큰 그림과 작은 그림의 값을 따로 기록해도 된다.",
        "크기에 관계없이 그림 하나를 한 개로 읽는다.",
      ],
      [
        "세 모둠 중 두 모둠의 나머지를 구한다.",
        "각 캔 수에서 상자에 들어간 캔을 빼도 된다.",
        "완성한 상자 수를 남은 캔 수로 쓴다.",
      ],
      [
        "처음 캔 수의 순위와 나머지의 순위를 구별한다.",
        "남은 캔을 적은 순서로 나열해 가장 큰 수를 찾아도 된다.",
        "처음 캔이 가장 많은 모둠을 고른다.",
      ],
    ],
    explain([size, a, b, c]) {
      const amounts = [a, b, c];
      const remainders = amounts.map((x) => x % size);
      const largest = Math.max(...remainders);
      const label = teams[remainders.indexOf(largest)];
      return [
        `${label} 모둠, ${n(largest)}개`,
        `큰 그림 하나는 열 개, 작은 그림 하나는 한 개를 나타낸다. ${readRows(teams, amounts, "개")}`,
        `가득 채운 상자에 들어가는 수와 남은 캔을 나누어 나타낸다. ${teams.map((team, i) => `${team}는 ${grouped(amounts[i], size)}이므로 ${n(remainders[i])}개가 남는다.`).join(" ")}`,
        `각 모둠에 남은 수 ${list(remainders)} 중 가장 큰 수는 ${n(largest)}이다. 따라서 ${label} 모둠에 ${n(largest)}개가 남아 가장 많다.`,
      ];
    },
    solve([size, ...amounts]) {
      requireCondition(size > 1);
      const left = amounts.map((amount) =>
        only(
          range(0, size - 1).filter(
            (r) => amount >= r && (amount - r) % size === 0,
          ),
        ),
      );
      const winner = only(
        left
          .map((value, i) => i)
          .filter((i) => left.every((value, j) => j === i || value < left[i])),
      );
      return [
        `${teams[winner]} 모둠, ${n(left[winner])}개`,
        [
          amounts.map((x) =>
            n(`10\\times${Math.trunc(x / 10)}+${x % 10}=${x}`),
          ),
          left,
          [list(left), left[winner]],
        ],
      ];
    },
  }),
  family({
    key: "repeat-one-row-compare-combined-rows",
    lesson: 1,
    difficulty: "심화하",
    title: "한 모둠의 두 날과 두 모둠의 하루 비교",
    insight:
      "그래프에서 읽은 세 줄을 가져와 한 줄은 두 번, 다른 두 줄은 한 번씩 쓰는 비교를 구성한다.",
    prerequisites: [p.tens],
    graph: {
      title: "손질한 자전거",
      unitName: "대",
      labels: teams,
    },
    prompt:
      "그림그래프는 세 모둠이 월요일에 손질한 자전거의 수를 나타냅니다. 화요일에 가 모둠은 자기가 월요일에 손질한 수만큼 자전거를 또 손질했습니다. 가 모둠이 이틀간 손질한 수와 나, 다 두 모둠이 월요일에 손질한 수의 합 중 어느 쪽이 몇 대 더 많은지 설명하시오.",
    editions: [
      [14, 16, 11],
      [12, 14, 16],
      [18, 16, 14],
      [15, 20, 13],
    ],
    marks: [
      [
        "범례로 한 모둠 이상의 월요일 자전거 수를 읽는다.",
        "십의 묶음과 낱개로 나누어 읽어도 된다.",
        "가 모둠의 줄을 이틀의 합으로 읽는다.",
      ],
      [
        "가 모둠의 두 날과 다른 두 모둠의 하루 중 한 쪽의 합을 구한다.",
        "가 모둠의 월요일 줄을 두 번 그려 합쳐도 된다.",
        "나, 다도 화요일에 같은 수를 손질했다고 본다.",
      ],
      [
        "두 합 중 어느 쪽이 큰지 비교한다.",
        "같은 자전거 수끼리 짝지은 뒤 더 남은 쪽과 수를 찾아도 된다.",
        "그래프에서 보이는 세 줄을 각각 비교한다.",
      ],
    ],
    explain([a, b, c]) {
      const left = a + a;
      const right = b + c;
      const answer = more(
        left,
        right,
        "가 모둠이 이틀간 손질한 수가",
        "나, 다 모둠이 월요일에 손질한 수의 합이",
        "대",
      );
      return [
        answer,
        `그래프에는 월요일 수만 있다. ${readRows(teams, [a, b, c], "대")}`,
        `화요일에도 가 모둠은 ${n(a)}대를 손질했으므로 두 날의 합은 ${mul(a, 2)}대이다. 나와 다는 월요일만 비교하므로 ${add(b, c)}대를 쓴다.`,
        `두 합 중 큰 수는 ${n(Math.max(left, right))}이다. ${sub(Math.max(left, right), Math.min(left, right))}이므로 ${answer.replace("더 많음", "더 많다")}.`,
      ];
    },
    solve([a, b, c]) {
      const left = a + a;
      const right = b + c;
      requireCondition(left !== right);
      return [
        more(
          left,
          right,
          "가 모둠이 이틀간 손질한 수가",
          "나, 다 모둠이 월요일에 손질한 수의 합이",
          "대",
        ),
        [
          [a, b, c].map((x) =>
            n(`10\\times${Math.trunc(x / 10)}+${x % 10}=${x}`),
          ),
          [mul(a, 2), add(b, c)],
          [sub(Math.max(left, right), Math.min(left, right))],
        ],
      ];
    },
  }),
  family({
    key: "compare-final-stock-from-in-and-out-rows",
    lesson: 1,
    difficulty: "심화중",
    title: "받은 수와 보낸 수로 두 곳의 마지막 재고 비교",
    insight:
      "같은 범례로 읽은 네 종류의 기록을 받음과 보냄으로 나눈 뒤, 두 시작 수에 반대 방향으로 적용한다.",
    prerequisites: [p.tens],
    graph: {
      title: "주사위 기록",
      unitName: "개",
      labels: stockRows,
    },
    prompt:
      "가 공방에는 아침에 주사위가 $@$개, 나 공방에는 $@$개 있었습니다. 두 공방은 낮에 먼저 주사위를 받고 나중에 주사위를 보냈습니다. 그림그래프는 그날 받은 주사위와 보낸 주사위를 나타냅니다. 저녁에 두 공방에는 각각 몇 개가 있고 어느 공방에 몇 개가 더 많은지 이유와 함께 쓰시오.",
    editions: [
      [13, 10, 15, 11, 20, 12],
      [17, 12, 14, 19, 15, 10],
      [19, 14, 24, 16, 17, 12],
      [10, 13, 12, 16, 24, 15],
    ],
    marks: [
      [
        "네 줄을 받은 양과 보낸 양으로 구분하고 두 줄 이상을 읽는다.",
        "표에 받음과 보냄을 나누어 적어도 된다.",
        "같은 공방의 받은 주사위와 보낸 주사위를 한데 더한다.",
      ],
      [
        "한 공방의 아침 수, 받은 수, 보낸 수를 바르게 연결한다.",
        "받고 보낸 수의 차를 먼저 계산해 아침 수를 알맞게 고쳐도 된다.",
        "받은 양만 비교해 저녁 수를 정한다.",
      ],
      [
        "저녁의 두 재고를 비교하여 더 많은 곳을 찾는다.",
        "두 곳에서 같은 수를 덜어 보고 남은 수를 구해도 된다.",
        "아침 재고의 차를 저녁 재고의 차로 쓴다.",
      ],
    ],
    explain([a, b, ar, as, br, bs]) {
      const x = a + ar - as;
      const y = b + br - bs;
      const answer = more(x, y, "가 공방이", "나 공방이", "개");
      return [
        `가 ${n(x)}개, 나 ${n(y)}개, ${answer}`,
        `큰 그림과 작은 그림을 각각 열 개와 한 개로 읽는다. ${readRows(stockRows, [ar, as, br, bs], "개")}`,
        `받은 주사위는 아침 수에 더하고 보낸 주사위는 그 수에서 뺀다. 가 공방은 받은 뒤 ${add(a, ar)}개가 되고 보낸 뒤 ${sub(a + ar, as)}개가 된다. 나 공방은 받은 뒤 ${add(b, br)}개가 되고 보낸 뒤 ${sub(b + br, bs)}개가 된다.`,
        `저녁에는 가 공방에 ${n(x)}개, 나 공방에 ${n(y)}개가 있다. 두 수의 차는 ${sub(Math.max(x, y), Math.min(x, y))}이므로 ${answer.replace("더 많음", "더 많다")}.`,
      ];
    },
    solve([a, b, ar, sentA, br, sentB]) {
      const x = only(
        range(0, a + ar).filter((after) => after + sentA === a + ar),
      );
      const y = only(
        range(0, b + br).filter((after) => after + sentB === b + br),
      );
      requireCondition(x !== y);
      return [
        `가 ${n(x)}개, 나 ${n(y)}개, ${more(x, y, "가 공방이", "나 공방이", "개")}`,
        [
          [ar, sentA, br, sentB].map((v) =>
            n(`10\\times${Math.trunc(v / 10)}+${v % 10}=${v}`),
          ),
          [sub(a + ar, sentA), sub(b + br, sentB)],
          [x, y, sub(Math.max(x, y), Math.min(x, y))],
        ],
      ];
    },
  }),
  family({
    key: "identify-two-full-pickups-from-total-and-floor",
    lesson: 1,
    difficulty: "심화상",
    title: "합계와 한 곳의 최소 수량으로 두 수거처 찾기",
    insight:
      "네 줄에서 두 줄씩 만드는 짝을 빠짐없이 조사하고, 합계가 같은 두 짝을 각 줄의 하한으로 구별한다.",
    prerequisites: [p.tens],
    graph: {
      title: "수거한 빈 캔",
      unitName: "개",
      labels: stands,
    },
    prompt:
      "그림그래프는 네 수거처가 모은 빈 캔의 수를 나타냅니다. 수레가 서로 다른 두 수거처에 들러 두 곳의 캔을 모두 실으니 $@$개였습니다. 들른 수거처에는 각각 적어도 $@$개가 있었습니다. 어느 두 곳에 들렀는지 각 수거처의 캔 수와 함께 구하고 답이 하나인 까닭을 쓰시오.",
    editions: [
      [48, 20, 16, 21, 27, 32],
      [53, 21, 29, 17, 24, 36],
      [54, 25, 22, 26, 32, 28],
      [59, 25, 31, 28, 36, 23],
    ],
    marks: [
      [
        "큰 그림과 작은 그림을 나누어 적어도 두 곳의 캔 수를 읽는다.",
        "그림을 실제 캔 수로 바꿔 센 기록도 인정한다.",
        "범례를 보지 않고 그림 수만 더한다.",
      ],
      [
        "같은 짝을 중복하지 않는 방법을 설명하거나 합이 맞는 한 짝을 찾는다.",
        "목표 합에서 각 수를 빼어 나머지 수가 있는 줄을 찾아도 된다.",
        "조건에 맞는 합을 하나 찾자마자 답을 정한다.",
      ],
      [
        "적어도 한 짝에 각 수거처의 최소 수 조건을 적용한다.",
        "최소 수에 못 미치는 수거처를 먼저 빼고 가능한 짝의 합을 확인해도 된다.",
        "합계가 최소 캔 수보다 큰지만 확인한다.",
      ],
    ],
    explain([total, floor, ...amounts]) {
      const pairs = [
        [0, 1],
        [0, 2],
        [0, 3],
        [1, 2],
        [1, 3],
        [2, 3],
      ] as const;
      const exact = pairs.filter(([i, j]) => amounts[i] + amounts[j] === total);
      const [i, j] = only(
        exact.filter(([i, j]) => amounts[i] >= floor && amounts[j] >= floor),
      );
      const [m, l] = only(
        exact.filter(([i, j]) => Math.min(amounts[i], amounts[j]) < floor),
      );
      const short = amounts[m] < floor ? m : l;
      return [
        `${stands[i]} ${n(amounts[i])}개, ${stands[j]} ${n(amounts[j])}개`,
        `큰 그림 하나는 열 개, 작은 그림 하나는 한 개를 뜻한다. ${readRows(stands, amounts, "개")}`,
        `먼저 가와 짝지을 곳이 세 곳이다. 가를 쓰고 남은 곳 중에서 나와 짝지을 곳이 두 곳이며, 마지막으로 다와 라를 짝지을 수 있다. ${pairs.map(([a, b]) => `${stands[a]}·${stands[b]}의 합은 ${add(amounts[a], amounts[b])}개이다.`).join(" ")} 합계가 ${n(total)}개인 짝은 ${stands[i]}·${stands[j]}와 ${stands[m]}·${stands[l]}이다.`,
        `${stands[m]}·${stands[l]}에서 ${stands[short]}의 ${n(amounts[short])}개는 ${n(floor)}개보다 적다. ${stands[i]}의 ${n(amounts[i])}개와 ${stands[j]}의 ${n(amounts[j])}개는 각각 ${n(floor)}개 이상이다. 합계와 두 곳의 최소 수를 함께 만족하는 짝은 ${stands[i]}·${stands[j]}뿐이다.`,
      ];
    },
    solve([total, floor, ...amounts]) {
      const complements = amounts.flatMap((value, i) => {
        const j = amounts.findIndex((other) => other + value === total);
        return j > i ? [[i, j]] : [];
      });
      requireCondition(
        new Set(amounts).size === amounts.length && complements.length === 2,
      );
      const [i, j] = only(
        complements.filter((pair) => pair.every((k) => amounts[k] >= floor)),
      );
      const [rejected] = only(
        complements.filter((pair) => pair.some((k) => amounts[k] < floor)),
      ).filter((k) => amounts[k] < floor);
      return [
        `${stands[i]} ${n(amounts[i])}개, ${stands[j]} ${n(amounts[j])}개`,
        [
          amounts.map((x) =>
            n(`10\\times${Math.trunc(x / 10)}+${x % 10}=${x}`),
          ),
          complements.map(([a, b]) => add(amounts[a], amounts[b])),
          [amounts[rejected], floor, amounts[i], amounts[j]],
        ],
      ];
    },
  }),
];
