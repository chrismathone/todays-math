import { lcm, simplify } from "@/lib/elementary/math";
import {
  credit,
  f,
  family,
  m,
  proof,
  proportion,
  range,
  ratio,
  requireCondition,
  simplest,
  solution,
} from "./shared";

const conclusion = (
  a: number,
  b: number,
  c: number,
  d: number,
  yes: boolean,
) =>
  yes
    ? proportion(a, b, c, d)
    : `비례식이 성립하지 않는다. 두 비는 ${ratio(a, b)}와 ${ratio(c, d)}이다.`;

export const proportionMeaning = [
  family({
    key: "zero-rate-records",
    lesson: 3,
    difficulty: "심화하",
    title: "성공이 없었던 기록과 시도가 없었던 기록 구별하기",
    insight:
      "비교하는 양이 영인 경우와 기준량이 영인 경우를 따로 판단하여 값이 영인 비율끼리만 비례식으로 연결한다.",
    prerequisites: ["e6-1-4-3-c4", "e6-2-4-1-c4"],
    prompt:
      "안내 단말을 가에서는 $@$번 눌렀지만 연결된 적이 없습니다. 나에서는 $@$번 눌렀지만 모두 연결에 실패했습니다. 다에서는 단말을 한 번도 누르지 않았습니다. 라에서는 $@$번 눌러 $@$번 연결됐습니다. 누른 횟수에 대한 연결 횟수의 비를 가와 비교할 때, 나, 다, 라 중 가와 비례식을 이룰 수 있는 기록을 고르고 그 식을 쓰시오. 나머지 기록도 각각 그 이유를 설명하시오.",
    editions: [
      [7, 12, 9, 3],
      [8, 18, 12, 4],
      [9, 16, 10, 2],
      [13, 20, 14, 6],
    ],
    explain([a, b, c, k]) {
      const same = proportion(0, a, 0, b);
      return solution(
        `나 기록, ${same}`,
        credit(
          `비교하는 연결 횟수를 앞에, 기준인 누른 횟수를 뒤에 놓는다. 가 기록은 ${ratio(0, a)}이고 나 기록은 ${ratio(0, b)}이다. 두 기준량 모두 영보다 크고 그 수로 영을 나누면 각각 ${m(0)}이다.`,
          "가와 나 중 한 기록에서 기준량을 바르게 정하고 비율을 구했다.",
          "두 기록을 각각 같은 양의 누른 횟수로 맞춰도 연결 수가 영임을 보여도 된다.",
          "연결이 한 번도 안 되었다는 이유로 누른 횟수도 영이라고 봄",
        ),
        credit(
          `다 기록은 ${ratio(0, 0)}이다. 누른 횟수가 ${m(0)}이면 그 수로 나눌 수 없어 연결 비율이 정해지지 않는다.`,
          "다 기록의 기준량이 영임을 밝혔다.",
          "뒤에 놓인 기준량은 비율을 구할 때 나누는 수라는 점을 밝혀도 된다.",
          "누르지 않은 때의 연결 비율도 영으로 정함",
        ),
        credit(
          `라 기록에서 연결 비율은 ${f(k, c)}으로 영보다 크므로 가와 같은 비율이 아니다. 비율이 영으로 같은 기록은 가와 나이므로 비례식 ${same}이 성립한다.`,
          "나와 라 중 하나라도 가와 비교해 정확히 판단했다.",
          "가, 나, 다, 라의 비율을 표에 적고 값이 같으면서 계산 가능한 두 기록을 찾아도 된다.",
          "가와 라의 누른 횟수만 비교해 비례식을 정함",
        ),
      );
    },
    check([a, b, c, k]) {
      const records = [
        { label: "가", trials: a, hits: 0 },
        { label: "나", trials: b, hits: 0 },
        { label: "다", trials: 0, hits: 0 },
        { label: "라", trials: c, hits: k },
      ];
      requireCondition(a > 0 && b > 0 && c > k && k > 0);
      const valid = records.filter(
        ({ trials, hits }) => trials > 0 && hits / trials === 0,
      );
      requireCondition(valid.length === 2 && valid[1].label === "나");
      const same = proportion(0, a, 0, b);
      return proof(
        `나 기록, ${same}`,
        [ratio(0, a), ratio(0, b), 0],
        [ratio(0, 0), "정해지지 않는다"],
        [f(k, c), same],
      );
    },
  }),
  family({
    key: "part-of-all",
    lesson: 3,
    difficulty: "심화하",
    title: "찬성과 반대가 아닌 찬성과 전체의 비례식",
    insight:
      "전체를 기준으로 삼으려면 찬성과 반대를 합쳐야 하므로 반대 수를 그대로 뒤에 적어서는 안 된다.",
    prerequisites: ["e6-1-4-3-c1", "e6-2-4-2-c1"],
    prompt:
      "가 동아리의 투표 결과가 찬성 $@$명, 반대 $@$명이고, 나 동아리는 찬성 $@$명, 반대 $@$명입니다. 모두 찬성과 반대 중 하나에 표를 던졌습니다. 각 동아리에서 전체 투표자 수에 대한 찬성 수의 비를 쓰시오. 두 비를 비례식으로 연결할 수 있으면 그 식을 쓰고, 연결할 수 없으면 두 비율이 어떻게 다른지 풀이 과정과 답을 쓰시오.",
    editions: [
      [5, 7, 15, 21],
      [7, 9, 12, 20],
      [4, 11, 16, 44],
      [6, 7, 21, 28],
    ],
    explain([a, b, c, d]) {
      const x = a + b,
        y = c + d,
        yes = a * y === c * x,
        answer = yes
          ? proportion(a, x, c, y)
          : `${conclusion(a, x, c, y, false)} ${a * y > c * x ? "가" : "나"} 동아리의 찬성 비율이 더 크다.`;
      return solution(
        answer,
        credit(
          `가 동아리의 전체 투표자는 ${m(`${a}+${b}=${x}`)}명이다. 나 동아리의 전체 투표자는 ${m(`${c}+${d}=${y}`)}명이다.`,
          "한 동아리의 전체 투표자 수를 구했다.",
          "찬성과 반대에 해당하는 인원을 한 묶음으로 모아 세어도 된다.",
          "전체 투표자 수로 반대 수를 사용함",
        ),
        credit(
          `찬성을 앞에, 전체 투표자를 뒤에 쓰면 두 비는 ${ratio(a, x)}와 ${ratio(c, y)}이다. 각각의 비율은 ${f(a, x)}과 ${f(c, y)}이다.`,
          "한 동아리에서 찬성과 전체의 비를 바르게 적었다.",
          "두 비를 가장 간단한 자연수의 비로 나타내어도 된다.",
          "찬성과 전체의 순서를 뒤집음",
        ),
        credit(
          `두 비율의 분모를 ${m(lcm(x, y))}로 맞춰 분자를 비교한다. ${yes ? `분자가 같으므로 비례식 ${answer}이 성립한다.` : `분자가 서로 달라 비례식으로 연결할 수 없다. ${a * y > c * x ? "가" : "나"} 동아리의 찬성 비율이 더 크다.`}`,
          "비례식의 등호는 비율이 같을 때 쓴다고 설명했다.",
          "두 비율을 통분해 같거나 어느 쪽이 더 큰지 비교해도 된다.",
          "찬성 수가 더 많은 곳의 비율이 항상 크다고 함",
        ),
      );
    },
    check([a, b, c, d]) {
      const x = a + b,
        y = c + d,
        yes = simplify(a, x).join() === simplify(c, y).join();
      return proof(
        yes
          ? proportion(a, x, c, y)
          : `${conclusion(a, x, c, y, false)} ${a * y > c * x ? "가" : "나"} 동아리의 찬성 비율이 더 크다.`,
        [m(`${a}+${b}=${x}`), m(`${c}+${d}=${y}`)],
        [ratio(a, x), ratio(c, y), f(a, x), f(c, y)],
        yes
          ? proportion(a, x, c, y)
          : `${a * y > c * x ? "가" : "나"} 동아리의 찬성 비율이 더 크`,
      );
    },
  }),
  family({
    key: "isolate-delivery",
    lesson: 3,
    difficulty: "심화중",
    title: "덧붙인 화물을 빼고 확인하는 원래 적재 비",
    insight:
      "같은 차량에 실린 추가 화물이 비교 대상에서 빠져야 하며, 두 종류에 섞인 양이 달라 각 항을 따로 복원한다.",
    prerequisites: ["e6-1-4-2-c1", "e6-2-4-2-c1"],
    prompt:
      "가 차의 첫 적재에는 가 상자 $@$개와 나 상자 $@$개가 있습니다. 나 차에는 첫 적재와 추가 적재를 합쳐 가 상자 $@$개, 나 상자 $@$개가 있고, 이 중 추가 적재는 가 상자 $@$개, 나 상자 $@$개입니다. 두 차의 첫 적재에서 가 상자 수와 나 상자 수의 비를 각각 쓰고, 비례식으로 연결할 수 있는지 풀이 과정과 답을 쓰시오.",
    editions: [
      [3, 8, 19, 38, 7, 6],
      [4, 9, 22, 38, 6, 3],
      [5, 6, 29, 34, 4, 4],
      [7, 11, 34, 52, 6, 6],
    ],
    explain([a, b, x, y, u, v]) {
      const p = x - u,
        q = y - v,
        first = simplest(a, b),
        second = simplest(p, q),
        yes = a * q === b * p,
        answer = conclusion(a, b, p, q, yes);
      return solution(
        answer,
        credit(
          `비교하는 대상은 두 차의 첫 적재이다. 나 차의 합계에서 추가 적재를 덜어 내면 첫 적재의 가 상자는 ${m(`${x}-${u}=${p}`)}개이고 나 상자는 ${m(`${y}-${v}=${q}`)}개이다.`,
          "한 종류에서 나 차의 첫 적재 수를 바르게 구했다.",
          "추가 적재와 첫 적재를 나란히 놓고 합계로부터 비어 있는 쪽을 채워도 된다.",
          "추가 적재 수만 비교 대상으로 삼음",
        ),
        credit(
          `가 상자를 앞에 놓으면 가 차의 비는 ${ratio(a, b)}, 나 차의 첫 적재 비는 ${ratio(p, q)}이다. 두 비를 간단히 하면 ${first}과 ${second}이다.`,
          "두 차 중 한 곳에서 첫 적재의 비를 바르게 썼다.",
          "두 비에서 앞 수를 뒤 수로 나누어 비율로 나타내도 된다.",
          "차량마다 다른 순서로 비를 씀",
        ),
        credit(
          `${yes ? "같은 비율을 나타내므로" : "비율이 서로 다르므로"} ${answer}${yes ? "." : ""}`,
          "비율이 같은지 확인해야 한다고 밝혔다.",
          "가 차의 두 항에 같은 배를 곱해 나 차의 첫 적재가 되는지 확인해도 된다.",
          "전체 적재와 비교하여 판단함",
        ),
      );
    },
    check([a, b, x, y, u, v]) {
      const p = range(1, x).find((n) => n + u === x)!,
        q = range(1, y).find((n) => n + v === y)!;
      requireCondition(p > 0 && q > 0 && u > 0 && v > 0);
      const first = simplest(a, b),
        second = simplest(p, q),
        yes = first === second;
      return proof(
        conclusion(a, b, p, q, yes),
        [m(`${x}-${u}=${p}`), m(`${y}-${v}=${q}`)],
        [ratio(a, b), ratio(p, q), first, second],
        yes ? proportion(a, b, p, q) : "비율이 서로 다르므로",
      );
    },
  }),
  family({
    key: "round-trip-rate",
    lesson: 3,
    difficulty: "심화중",
    title: "왕복 거리를 복원해 두 이동 속도 비교하기",
    insight:
      "편도 길이와 왕복 횟수에서 각 로봇이 움직인 전체 거리를 복원한 뒤 서로 다른 시간의 비를 한 분 기준으로 비교한다.",
    prerequisites: ["e6-1-4-3-c4", "e6-2-4-2-c1"],
    prompt:
      "가 로봇은 편도 $@$ m인 길을 $@$번 왕복하는 데 $@$분이 걸렸습니다. 나 로봇은 편도 $@$ m인 길을 $@$번 왕복하는 데 $@$분이 걸렸습니다. 각 로봇의 걸린 시간에 대한 전체 이동 거리의 비를 쓰고, 두 비가 비례식이 되는지 풀이 과정과 답을 쓰시오.",
    editions: [
      [12, 4, 8, 20, 3, 10],
      [15, 3, 6, 18, 4, 10],
      [16, 3, 8, 21, 4, 14],
      [14, 5, 10, 17, 4, 8],
    ],
    explain([a, k, x, b, l, y]) {
      const p = 2 * a * k,
        q = 2 * b * l,
        yes = p * y === q * x;
      const answer = conclusion(p, x, q, y, yes);
      return solution(
        answer,
        credit(
          `한 번 왕복하면 같은 길을 갔다가 돌아오므로 편도 길이의 두 배를 움직인다. 가 로봇의 한 번 왕복은 ${m(2 * a)} m이고, 나 로봇의 한 번 왕복은 ${m(2 * b)} m이다.`,
          "왕복 거리가 편도 길이의 두 배임을 밝혔다.",
          "오가는 편도 이동을 각각 세어도 된다.",
          "왕복을 한 번의 편도 이동으로 셈",
        ),
        credit(
          `왕복 횟수를 각각 곱하면 가 로봇의 전체 이동 거리는 ${m(p)} m, 나 로봇은 ${m(q)} m이다. 이동 거리를 앞에, 전체 이동 시간을 뒤에 두면 두 비는 ${ratio(p, x)}와 ${ratio(q, y)}이다.`,
          "한 로봇의 왕복 전체 거리를 구했다.",
          "시간 한 번에 해당하는 거리를 구하기 전에 오간 거리를 모두 더해도 된다.",
          "전체 이동 거리를 한 번의 왕복 거리로 삼음",
        ),
        credit(
          `한 분 동안 평균적으로 움직인 거리는 각각 ${f(p, x)} m와 ${f(q, y)} m이다. ${yes ? "한 분을 기준으로 한 거리가 같으므로" : "한 분을 기준으로 한 거리가 다르므로"} ${answer}${yes ? "." : ""}`,
          "걸린 시간으로 전체 거리를 나누어 비교해야 한다고 밝혔다.",
          "두 비를 각각 가장 간단한 자연수의 비로 줄여 같거나 다른지 확인해도 된다.",
          "서로 다른 시간 동안 움직인 거리만 비교함",
        ),
      );
    },
    check([a, k, x, b, l, y]) {
      const p = range(1, 2 * k).reduce((sum) => sum + a, 0);
      const q = range(1, 2 * l).reduce((sum) => sum + b, 0);
      requireCondition(k > 1 && l > 1 && x !== y);
      const yes = simplest(p, x) === simplest(q, y);
      return proof(
        conclusion(p, x, q, y, yes),
        [2 * a, 2 * b],
        [p, q, ratio(p, x), ratio(q, y)],
        [f(p, x), f(q, y), yes ? proportion(p, x, q, y) : "거리가 다르므로"],
      );
    },
  }),
  family({
    key: "bridge-three-counts",
    lesson: 3,
    difficulty: "심화상",
    title: "가운데 수를 맞춘 두 비례식과 전시 수량 범위",
    insight:
      "두 비의 공통 항을 같은 수로 맞춰 두 비례식을 동시에 성립시키는 기본 묶음을 만들고 서로 다른 색의 하한과 상한을 함께 적용한다.",
    prerequisites: ["e6-2-4-1-c5", "e6-2-4-2-c1", "e5-1-2-5-c1"],
    prompt:
      "전시할 가 카드와 나 카드 수의 비는 $@:@$, 나 카드와 다 카드 수의 비는 $@:@$입니다. 가 카드는 $@$장 이상, 다 카드는 $@$장 이하입니다. 가, 나, 다 카드의 수가 될 수 있는 세 수의 짝을 순서대로 모두 쓰고, 짝마다 주어진 두 비와 연결한 비례식을 쓰시오.",
    editions: [
      [2, 3, 4, 5, 17, 68],
      [3, 4, 5, 7, 16, 90],
      [3, 5, 2, 7, 13, 145],
      [4, 7, 3, 8, 17, 191],
    ],
    explain([a, b, c, d, lo, hi]) {
      const base = lcm(b, c),
        p = (a * base) / b,
        q = (d * base) / c;
      const low = Math.ceil(lo / p),
        high = Math.floor(hi / q),
        ks = range(low, high);
      const entries = ks.map((k) => m(`(${p * k},${base * k},${q * k})`));
      const equalities = ks.map(
        (k) =>
          `${proportion(a, b, p * k, base * k)}와 ${proportion(c, d, base * k, q * k)}`,
      );
      const answer = entries
        .map((e, i) => `${e}에서 ${equalities[i]}`)
        .join(", ");
      return solution(
        answer,
        credit(
          `나 카드가 양쪽 비에 공통으로 들어간다. 두 비의 각 항에 같은 자연수를 곱해 나 카드 수를 ${m(b)}와 ${m(c)}의 최소공배수인 ${m(base)}로 맞추면 기본 묶음의 가, 나, 다 수는 ${m(`(${p},${base},${q})`)}이다.`,
          "나 카드 수에 적용할 공배수 조건을 밝혔다.",
          "나 카드의 후보 수를 늘려 가며 두 비가 모두 정수 카드 수를 주는 처음 값을 찾아도 된다.",
          "가 카드와 다 카드 쪽의 수를 서로 맞춤",
        ),
        credit(
          `두 비의 각 항은 처음에 서로소이므로 나 카드 수는 ${m(base)}의 배수여야 한다. 따라서 기본 묶음만 반복하면 된다. 가 카드 수가 ${m(lo)}장 이상이려면 적어도 ${m(low)}묶음, 다 카드 수가 ${m(hi)}장 이하려면 많아도 ${m(high)}묶음이다.`,
          "두 수량 한도 중 한쪽이 정하는 묶음 수의 경계를 구했다.",
          "나 카드의 배수를 차례로 시험하면서 가 카드와 다 카드의 두 범위를 확인해도 된다.",
          "두 범위에 모두 같은 카드 종류를 대입함",
        ),
        credit(
          `이 범위의 묶음 수를 모두 적용한 결과는 ${answer}이다. 각 식의 양쪽 비는 같은 비율을 나타낸다.`,
          "가능한 짝 하나에 대해 두 비례식을 바르게 썼다.",
          "각 수의 짝을 얻은 뒤 양쪽 비를 각각 가장 간단한 자연수의 비로 되돌려 확인해도 된다.",
          "어느 한 비례식만 성립한 짝을 남김",
        ),
      );
    },
    check([a, b, c, d, lo, hi]) {
      requireCondition(
        simplest(a, b) === ratio(a, b) && simplest(c, d) === ratio(c, d),
      );
      const base = lcm(b, c),
        p = (a * base) / b,
        q = (d * base) / c,
        cases = range(1, Math.floor((hi * c) / d)).flatMap((y) => {
          const x = (a * y) / b,
            z = (d * y) / c;
          return Number.isInteger(x) &&
            Number.isInteger(z) &&
            x >= lo &&
            z <= hi
            ? [[x, y, z]]
            : [];
        });
      requireCondition(cases.length >= 2);
      const entries = cases.map(
        ([x, y, z]) =>
          `${m(`(${x},${y},${z})`)}에서 ${proportion(a, b, x, y)}와 ${proportion(c, d, y, z)}`,
      );
      return proof(
        entries.join(", "),
        [base, m(`(${p},${base},${q})`)],
        [cases[0][1] / base, cases.at(-1)![1] / base],
        cases.flatMap(([x, y, z]) => [
          m(`(${x},${y},${z})`),
          proportion(a, b, x, y),
          proportion(c, d, y, z),
        ]),
      );
    },
  }),
  family({
    key: "one-classification-fault",
    lesson: 3,
    difficulty: "심화상",
    title: "어느 쪽 집계의 분류가 뒤바뀌었는지 찾기",
    insight:
      "두 집계 중 한쪽의 앞 항만 늘거나 줄어드는 네 경우를 비교하고, 어느 위치와 어느 방향에서만 비례식이 회복되는지 판정한다.",
    prerequisites: ["e6-1-4-2-c3", "e6-2-4-2-c1"],
    prompt:
      "가 조사에서는 표본 $@$개 중 줄무늬가 있는 것이 $@$개, 나 조사에서는 표본 $@$개 중 줄무늬가 있는 것이 $@$개로 기록됐습니다. 실제로는 두 조사에서 전체에 대한 줄무늬 표본 수의 비율이 같았습니다. 한 조사에서만 표본 $@$개를 줄무늬가 있는 쪽 또는 없는 쪽 중 같은 한쪽으로 잘못 분류했습니다. 전체 표본 수는 맞습니다. 어느 조사에서 줄무늬 표본 수를 얼마나 늘리거나 줄여야 하는지와 수정한 비례식을 구하는 풀이 과정과 답을 쓰시오.",
    editions: [
      [24, 9, 30, 15, 3],
      [28, 17, 24, 12, 3],
      [30, 12, 40, 18, 2],
      [32, 16, 40, 17, 3],
    ],
    explain([a, x, b, y, k]) {
      const xTarget = (a * y) / b,
        yTarget = (b * x) / a,
        editA = Math.abs(xTarget - x) === k;
      const edit = editA ? xTarget - x : yTarget - y,
        which = editA ? "가" : "나",
        verb = edit > 0 ? "늘린다" : "줄인다";
      const correct = editA
        ? proportion(x + edit, a, y, b)
        : proportion(x, a, y + edit, b);
      return solution(
        `${which} 조사에서 ${m(k)}개 ${verb}. ${correct}`,
        credit(
          `표본의 분류만 바뀌었으므로 전체 표본 수는 각각 ${m(a)}개와 ${m(b)}개 그대로이다. 줄무늬 표본 수에만 ${m(k)}를 더하거나 뺀다.`,
          "전체 수는 바뀌지 않는다고 밝혔다.",
          "줄무늬 없는 쪽으로 옮긴 표본을 다시 줄무늬 쪽으로 옮기는 상황을 그려도 된다.",
          "줄무늬 표본 수와 전체 표본 수를 함께 바꿈",
        ),
        credit(
          `가 조사만 고치면 가의 비를 간단히 한 값은 늘릴 때 ${simplest(x + k, a)}, 줄일 때 ${simplest(x - k, a)}이다. 나의 기록은 ${simplest(y, b)}이다. 나 조사만 고치면 나의 비를 간단히 한 값은 늘릴 때 ${simplest(y + k, b)}, 줄일 때 ${simplest(y - k, b)}이고 가의 기록은 ${simplest(x, a)}이다.`,
          "한 조사를 고치는 두 경우를 바르게 비교했다.",
          "각 조사에서 상대 조사와 같은 비율을 주는 줄무늬 수를 구하고 실제 수정 폭을 대조해도 된다.",
          "두 조사의 수를 모두 고친 경우를 비교함",
        ),
        credit(
          `기록 그대로인 조사와 비율이 같아지는 경우는 ${which} 조사를 고칠 때 한 가지뿐이다. 줄무늬 표본 수를 ${m(k)}개 ${verb}. 따라서 수정한 비례식은 ${correct}이다.`,
          "고쳐야 할 조사 또는 수정 방향 중 하나를 바르게 찾았다.",
          "고친 두 비를 같은 분모의 분수로 바꾸어 등호가 맞는 이유를 확인해도 된다.",
          "수정 방향을 반대로 답함",
        ),
      );
    },
    check([a, x, b, y, k]) {
      const candidates = [
        { which: "가", edit: k, p: x + k, q: y },
        { which: "가", edit: -k, p: x - k, q: y },
        { which: "나", edit: k, p: x, q: y + k },
        { which: "나", edit: -k, p: x, q: y - k },
      ];
      requireCondition(x > k && y > k && x + k < a && y + k < b);
      const hits = candidates.filter((e) => f(e.p, a) === f(e.q, b));
      requireCondition(hits.length === 1 && f(x, a) !== f(y, b));
      const { which, edit, p, q } = hits[0],
        verb = edit > 0 ? "늘린다" : "줄인다",
        correct = proportion(p, a, q, b);
      return proof(
        `${which} 조사에서 ${m(k)}개 ${verb}. ${correct}`,
        [a, b, k],
        [
          ...candidates.map((e) =>
            e.which === "가" ? simplest(e.p, a) : simplest(e.q, b),
          ),
          simplest(y, b),
          simplest(x, a),
        ],
        [`${which} 조사`, verb, correct],
      );
    },
  }),
];
