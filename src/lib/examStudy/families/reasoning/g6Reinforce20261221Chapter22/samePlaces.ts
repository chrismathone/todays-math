import {
  credit,
  d,
  div,
  exact,
  family,
  floor,
  list,
  m,
  only,
  proof,
  range,
  requireCondition,
  solution,
  ten,
  times,
  u,
} from "./shared";

export const samePlaces = [
  family(1, {
    key: "fraction-of-turn",
    title: "마지막 바퀴에서 돌아간 부분",
    difficulty: "심화하",
    insight:
      "같은 소수 단위로 온 바퀴를 센 뒤 남은 길이를 한 바퀴의 분수로 읽어 전체 회전 수를 나타낸다.",
    prerequisites: ["e6-2-1-1-c2"],
    prompt:
      "모형차가 한 바퀴에 $@$미터인 원형 레일에서 출발하여 $@$미터를 달렸습니다. 멈췄을 때 온전히 돈 바퀴 수와 마지막 바퀴에서 돈 부분을 각각 구하고, 전체 회전 수를 소수로 나타내시오. 마지막 부분은 기약분수로 나타내고 풀이를 쓰시오.",
    editions: [
      [0.6, 2.7],
      [0.8, 3.4],
      [0.4, 2.3],
      [1.2, 4.2],
    ],
    explain([lap, distance]) {
      const n = floor(ten(distance), ten(lap));
      const left = ten(distance) - n * ten(lap);
      const quarters = exact(left * 4, ten(lap));
      const fraction =
        quarters === 2 ? "\\frac{1}{2}" : `\\frac{${quarters}}{4}`;
      const turns = n + quarters / 4;
      return solution(
        `${u(n, "바퀴")}, ${m(fraction)}, ${u(turns, "바퀴")}`,
        credit(
          `거리를 ${u(0.1, "미터")} 단위로 세면 전체는 ${m(ten(distance))}칸, 한 바퀴는 ${m(ten(lap))}칸이다. ${m(n + 1)}바퀴에는 ${u(d((n + 1) * ten(lap)), "미터")}가 필요하므로 온 바퀴는 ${u(n, "바퀴")}이다.`,
          "같은 단위로 바꾸었으나 끝까지 완성한 바퀴 수를 구하지 못했다.",
          "한 바퀴의 길이를 거듭 더하여 전체 거리 이하인 마지막 완전한 바퀴까지 센다.",
          "다 돌지 못한 바퀴를 온 바퀴로 센다.",
        ),
        credit(
          `온 바퀴에 해당하는 ${u(d(n * ten(lap)), "미터")}를 빼면 ${u(d(left), "미터")}가 남는다. 한 바퀴의 ${m(ten(lap))}칸 중 ${m(left)}칸을 지난 것이므로 마지막 바퀴에서 돈 부분은 ${m(fraction)}이다.`,
          "남은 거리를 구했으나 한 바퀴를 기준으로 분수를 만들지 못했다.",
          "한 바퀴를 넷으로 똑같이 나눈 길이와 멈춘 지점까지의 남은 길이를 비교한다.",
          "전체 이동 거리를 분수의 기준으로 삼는다.",
        ),
        credit(
          `마지막 바퀴의 분수를 소수 ${m(quarters / 4)}로 고쳐 온 바퀴 수에 더하면 전체는 ${u(turns, "바퀴")}이다.`,
          "분수를 소수로 고쳤으나 온 바퀴 수를 더하지 않았다.",
          "전체 거리를 한 바퀴의 길이로 직접 나눈 뒤 몫의 자연수 부분과 나머지 부분을 읽는다.",
          "남은 거리를 바퀴 수에 그대로 더한다.",
        ),
        `한 바퀴의 길이는 회전 수를 세는 기준이고 달린 거리는 그 기준이 몇 번 들어 있는지를 나타낸다.`,
        `온 바퀴의 거리와 마지막 부분의 거리를 더한 ${u(d(n * ten(lap) + left), "미터")}는 실제로 달린 거리와 같다.`,
      );
    },
    check([lap, distance]) {
      const q = exact(4 * ten(distance), ten(lap));
      const n = floor(q, 4),
        tail = q % 4;
      requireCondition(tail > 0);
      const fraction = tail === 2 ? "\\frac{1}{2}" : `\\frac{${tail}}{4}`;
      return proof(
        `${u(n, "바퀴")}, ${m(fraction)}, ${u(q / 4, "바퀴")}`,
        [n, n + 1],
        [ten(distance) % ten(lap), m(fraction)],
        [tail / 4, q / 4],
      );
    },
  }),
  family(1, {
    key: "offset-index",
    title: "영점에서 시작하지 않는 눈금의 번호",
    difficulty: "심화하",
    insight:
      "두 표시의 차에서 간격을 찾고, 같은 단위로 눈금의 시작값을 뺀 거리의 몫과 표시 번호를 구분한다.",
    prerequisites: ["e6-1-3-1-c1"],
    prompt:
      "온도 시험 장치에는 번호를 첫째부터 매긴 표시가 있고 이웃한 표시 사이의 온도 차는 늘 같습니다. 첫째 표시는 $@$도, 둘째 표시는 $@$도입니다. $@$도는 이 장치에서 몇 번째 표시인지 구하고 풀이를 쓰시오.",
    editions: [
      [0.3, 0.9, 3.9],
      [0.4, 1.2, 4.4],
      [0.7, 1.4, 5.6],
      [0.2, 1.1, 7.4],
    ],
    explain([first, second, target]) {
      const step = ten(second) - ten(first),
        change = ten(target) - ten(first);
      const gaps = exact(change, step);
      return solution(
        `${m(gaps + 1)}번째`,
        credit(
          `한 간격의 온도 차는 둘째 표시에서 첫째 표시를 뺀 ${u(`${second}-${first}=${d(step)}`, "도")}이다.`,
          "어느 두 온도의 차가 한 간격인지 짚었다.",
          "첫째 표시와 둘째 표시를 수직선에 적어 그 사이의 거리를 구한다.",
          "둘째 표시의 온도를 곧 한 간격의 크기로 생각한다.",
        ),
        credit(
          `찾는 표시와 첫째 표시의 차는 ${u(`${target}-${first}=${d(change)}`, "도")}이다. ${u(0.1, "도")}씩을 한 단위로 세면 ${div(change, step, gaps)}이므로 첫째 표시에서 ${u(gaps, "간격")}을 지난다.`,
          "첫째 표시부터의 온도 차를 구했으나 간격 수를 구하지 못했다.",
          "첫째 표시의 온도부터 같은 차를 차례로 더하며 간격을 센다.",
          "영점에서부터 떨어진 온도를 한 간격의 크기로 나눈다.",
        ),
        credit(
          `시작 표시가 이미 첫째이므로 ${m(gaps)}에 ${m(1)}을 더해 ${m(gaps + 1)}번째임을 알 수 있다.`,
          "간격과 표시가 다른 수임을 설명했으나 번호를 구하지 못했다.",
          "첫째 표시의 번호와 찾은 표시의 번호 차이가 간격 수와 같음을 이용한다.",
          "간격 수를 그대로 표시 번호로 쓴다.",
        ),
        `표시의 번호는 표시가 놓인 순서를 나타내고, 온도는 그 표시가 있는 위치를 나타낸다.`,
        `검산하면 첫째 표시의 온도에 한 간격의 차를 ${m(gaps)}번 더한 ${u(d(ten(first) + gaps * step), "도")}가 찾는 온도와 같다.`,
      );
    },
    check([first, second, target]) {
      const gap = ten(second - first),
        rise = ten(target - first);
      const number = only(
        range(2, 100).filter((i) => ten(first) + (i - 1) * gap === ten(target)),
      );
      return proof(
        `${m(number)}번째`,
        m(`${second}-${first}=${d(gap)}`),
        div(rise, gap, number - 1),
        [number - 1, number],
      );
    },
  }),
  family(1, {
    key: "joined-water-jets",
    title: "두 물줄기가 함께 흐른 시간",
    difficulty: "심화중",
    insight:
      "한 곳만 흐른 양을 시간에 따라 빼고, 함께 흐를 때의 두 양을 한 단위로 묶어 공통 시간을 복원한다.",
    prerequisites: ["e5-2-4-1-c1", "e6-1-3-1-c1"],
    prompt:
      "가 수도는 한 분에 $@$리터, 나 수도는 한 분에 $@$리터의 물을 냅니다. 빈 수조에 가 수도만 $@$분 동안 틀어 놓은 뒤 나 수도도 틀었습니다. 그 뒤에는 두 수도를 함께 같은 시간 동안 틀다가 동시에 잠갔습니다. 수조에 모인 물이 $@$리터일 때 두 수도를 함께 튼 시간과 나 수도가 낸 물의 양을 각각 구하고 풀이를 쓰시오.",
    editions: [
      [0.4, 0.3, 3, 4.7],
      [0.6, 0.5, 2, 7.8],
      [0.7, 0.2, 4, 9.1],
      [0.8, 0.5, 2, 13.3],
    ],
    explain([a, b, alone, total]) {
      const first = ten(a) * alone,
        rest = ten(total) - first,
        rate = ten(a) + ten(b);
      const minutes = exact(rest, rate),
        second = minutes * ten(b);
      return solution(
        `${u(minutes, "분")}, ${u(d(second), "리터")}`,
        credit(
          `가 수도만 낸 물은 ${times(a, alone, d(first))}에서 ${u(d(first), "리터")}이다. 두 수도가 함께 낸 양은 ${u(`${total}-${d(first)}=${d(rest)}`, "리터")}이다.`,
          "가 수도가 먼저 낸 양을 구했다.",
          "전체 물을 한 수도만 낸 부분과 두 수도가 함께 낸 부분으로 나눈 다음 먼저 받은 양을 뺀다.",
          "먼저 튼 시간을 전체 물의 양에서 뺀다.",
        ),
        credit(
          `함께 틀면 한 분에 ${u(d(rate), "리터")}가 모인다. ${u(0.1, "리터")} 단위로 바꾸어 ${div(rest, rate, minutes)}이므로 함께 튼 시간은 ${u(minutes, "분")}이다.`,
          "함께 틀었을 때 한 분에 나오는 양을 구했다.",
          "두 수도가 한 분 동안 내는 물을 한 묶음으로 보고 남은 양에서 그 묶음을 센다.",
          "함께 받은 양을 가 수도 한 곳의 양으로 나눈다.",
        ),
        credit(
          `나 수도는 함께 튼 동안에만 물을 냈다. 따라서 나 수도가 낸 물은 ${times(b, minutes, d(second))}에서 ${u(d(second), "리터")}이다.`,
          "나 수도가 흐른 시간을 바르게 썼으나 물의 양을 구하지 못했다.",
          "가 수도가 처음부터 끝까지 낸 양을 구하고 전체에서 빼 나 수도의 양을 구한다.",
          "나 수도에 가 수도만 튼 시간까지 적용한다.",
        ),
        `수도 두 곳에서 물을 낸 전체 시간은 서로 다르다. 가 수도만 물을 낸 부분과 함께 낸 부분을 가른다.`,
        `검산하면 가 수도가 처음부터 끝까지 낸 ${u(d(ten(a) * (alone + minutes)), "리터")}와 나 수도가 낸 ${u(d(second), "리터")}를 합한 양이 전체와 같다.`,
      );
    },
    check([a, b, alone, total]) {
      const x = ten(a),
        y = ten(b),
        water = ten(total);
      const n = only(
        range(1, water).filter((k) => x * (alone + k) + y * k === water),
      );
      return proof(
        `${u(n, "분")}, ${u(d(n * y), "리터")}`,
        u(d(x * alone), "리터"),
        div(water - x * alone, x + y, n),
        times(b, n, d(n * y)),
      );
    },
  }),
  family(1, {
    key: "all-small-ledger",
    title: "작은 통으로만 적은 무게 장부",
    difficulty: "심화중",
    insight:
      "전부 작은 통으로 본 기준에서 늘어난 무게를 한 통 교체가 늘리는 양으로 나누어 두 종류를 구분한다.",
    prerequisites: ["e5-2-4-1-c1", "e6-1-3-1-c1"],
    prompt:
      "준비실에 가득 채운 통이 모두 $@$개 있습니다. 작은 통은 하나에 내용물이 $@$킬로그램, 큰 통은 하나에 $@$킬로그램 들어 있습니다. 장부에는 모두 작은 통으로 적었지만 실제 내용물의 무게는 모두 $@$킬로그램입니다. 작은 통과 큰 통은 각각 몇 개인지 풀이와 함께 구하시오.",
    editions: [
      [12, 0.4, 0.9, 6.8],
      [14, 0.5, 0.8, 9.1],
      [17, 0.6, 1.3, 15.1],
      [18, 0.7, 1.1, 16.2],
    ],
    explain([count, small, large, total]) {
      const estimate = count * ten(small),
        excess = ten(total) - estimate,
        extra = ten(large) - ten(small);
      const big = exact(excess, extra);
      return solution(
        `작은 통 ${u(count - big, "개")}, 큰 통 ${u(big, "개")}`,
        credit(
          `모든 통을 작은 통으로 세면 ${times(small, count, d(estimate))}에서 ${u(d(estimate), "킬로그램")}이다. 실제로는 이보다 ${u(d(excess), "킬로그램")} 무겁다.`,
          "모두 작은 통으로 셌을 때의 무게를 구했다.",
          "작은 통의 무게를 전체 통 수만큼 더하고 실제 무게와 비교한다.",
          "실제 무게가 모두 작은 통을 채운 무게라고 본다.",
        ),
        credit(
          `작은 통을 큰 통 하나로 바꿀 때마다 ${u(`${large}-${small}=${d(extra)}`, "킬로그램")} 늘어난다. ${u(0.1, "킬로그램")} 단위의 초과량 ${m(excess)}을 한 통의 차 ${m(extra)}로 나누면 ${div(excess, extra, big)}이다.`,
          "한 통을 바꿀 때의 무게 차를 구했다.",
          "작은 통만 있을 때부터 무게를 한 통의 차만큼 늘려 실제 무게에 닿는 차례를 찾는다.",
          "초과량을 큰 통 하나의 무게로 나눈다.",
        ),
        credit(
          `따라서 큰 통은 ${u(big, "개")}, 작은 통은 ${u(`${count}-${big}=${count - big}`, "개")}이다. 두 무게를 더하면 ${u(total, "킬로그램")}으로 실제 기록과 같다.`,
          "큰 통 수를 구했지만 작은 통 수나 검산을 쓰지 않았다.",
          "큰 통의 무게를 실제 무게에서 빼고 남은 양을 작은 통의 무게로 나눈다.",
          "두 종류의 통에 각각 전체 통 수를 적용한다.",
        ),
        `장부와 실제에서 달라지는 것은 통의 개수가 아니라 통에 든 내용물의 무게다.`,
        `큰 통 하나가 늘 때마다 같은 만큼 무거워지므로 실제 무게와 같아지는 큰 통 수는 하나로 정해진다.`,
      );
    },
    check([count, small, large, total]) {
      const s = ten(small),
        l = ten(large),
        w = ten(total);
      const big = only(
        range(1, count - 1).filter((n) => l * n + s * (count - n) === w),
      );
      return proof(
        `작은 통 ${u(count - big, "개")}, 큰 통 ${u(big, "개")}`,
        [d(s * count), d(w - s * count)],
        [m(`${large}-${small}=${d(l - s)}`), div(w - s * count, l - s, big)],
        [big, m(`${count}-${big}=${count - big}`), total],
      );
    },
  }),
  family(1, {
    key: "frame-factor-pair",
    title: "정사각 칸의 수와 틀의 둘레로 복원한 배열",
    difficulty: "심화상",
    insight:
      "둘레를 소수 길이의 칸 수로 바꾸어 가로와 세로의 합을 얻고, 전체 칸 수의 약수 짝을 좁혀 배열의 유일성을 보인다.",
    prerequisites: ["e5-1-2-2-c2", "e5-1-6-1-c3", "e6-1-3-1-c1"],
    prompt:
      "직사각형 틀 안에 한 변이 $@$미터인 정사각형 칸 $@$개가 빈틈없이 들어 있습니다. 자른 칸은 없고, 모두 틀의 변에 맞추어 가로세로 반듯하게 놓였습니다. 틀의 둘레는 $@$미터이며 가로는 세로보다 깁니다. 가로와 세로에 칸을 각각 몇 개씩 놓았는지 구하고, 다른 배열이 불가능한 이유를 설명하시오.",
    editions: [
      [0.4, 28, 8.8],
      [0.6, 32, 14.4],
      [0.3, 36, 7.8],
      [0.7, 55, 22.4],
    ],
    explain([side, count, perimeter]) {
      const edges = exact(ten(perimeter), ten(side)),
        sum = exact(edges, 2);
      const factors = range(1, count).filter(
        (n) => count % n === 0 && n <= count / n,
      );
      const short = only(
        factors.filter((n) => n < count / n && n + count / n === sum),
      );
      const long = count / short;
      return solution(
        `가로 ${u(long, "개")}, 세로 ${u(short, "개")}`,
        credit(
          `둘레는 칸의 변 ${m(side)}미터가 이어진 길이이다. ${u(0.1, "미터")} 단위로 세면 ${div(ten(perimeter), ten(side), edges)}개의 변이다. 가로와 세로가 각각 두 번씩 들어 있으므로 가로와 세로의 칸 수의 합은 ${div(edges, 2, sum)}에서 ${m(sum)}이다.`,
          "둘레에 있는 칸의 변 수를 구했으나 가로와 세로 각각이 두 번 들어 있음을 반영하지 않았다.",
          "둘레를 먼저 반으로 나누고 그 길이를 한 칸의 변으로 나눈다.",
          "틀의 둘레에 들어 있는 칸 변 수를 곧 가로와 세로의 칸 수의 합으로 쓴다.",
        ),
        credit(
          `전체 칸 수는 가로와 세로 칸 수의 곱이다. ${m(count)}의 약수 중 짝이 되는 수보다 작거나 같은 수는 ${list(factors)}이다. 그보다 큰 약수는 작은 쪽에서 이미 짝지었으므로 다시 세지 않는다. 각 짝의 합은 차례로 ${list(factors.map((n) => n + count / n))}이다.`,
          "약수 짝을 찾았으나 일부를 빠뜨렸거나 합을 비교하지 않았다.",
          "세로 칸 수를 작은 수부터 늘려 전체 칸 수가 나누어떨어질 때 가로와의 합을 확인한다.",
          "칸 수의 곱 대신 둘레의 변 수로 약수 짝을 만든다.",
        ),
        credit(
          `합이 ${m(sum)}인 짝은 ${m(short)}와 ${m(long)}뿐이다. 가로가 더 길므로 가로에 ${u(long, "개")}, 세로에 ${u(short, "개")}를 놓는다. ${times(long, short, count)}이고 ${times((long + short) * 2, side, perimeter)}이므로 두 기록을 모두 만족한다.`,
          "맞는 약수 짝을 골랐지만 가로와 세로를 구분하지 못했다.",
          "칸 수의 합에 맞는 짝을 만든 뒤 곱이 전체 칸 수인 짝 하나를 고른다.",
          "칸 수가 적은 변을 가로로 쓴다.",
        ),
        `틀의 가장자리에서 칸의 변을 세면, 그 수로 칸이 가로와 세로에 몇 줄 놓였는지 판단할 수 있다.`,
        `가로와 세로를 서로 바꾼 배열은 곱과 둘레는 같지만 가로가 더 길어야 한다는 조건을 만족하지 않는다.`,
      );
    },
    check([side, count, perimeter]) {
      const s = ten(side),
        p = ten(perimeter);
      const short = only(
        range(1, count - 1).filter((n) => {
          const long = p / (2 * s) - n;
          return long > n && long * n === count;
        }),
      );
      const long = exact(count, short);
      return proof(
        `가로 ${u(long, "개")}, 세로 ${u(short, "개")}`,
        [div(p, s, p / s), long + short],
        [
          count,
          list(
            range(1, count).filter((n) => n <= count / n && count % n === 0),
          ),
        ],
        [short, long, times((long + short) * 2, side, perimeter)],
      );
    },
  }),
  family(1, {
    key: "minimum-boost-time",
    title: "마감에 맞추는 빠른 운전의 최소 시간",
    difficulty: "심화상",
    insight:
      "전부 느리게 갔을 때와 비교해 빠른 일 분마다 늘어나는 거리로 하한을 정하고 경계의 앞뒤와 실제 운행을 확인한다.",
    prerequisites: ["e5-2-4-1-c1", "e5-2-1-1-c1"],
    prompt:
      "점검 수레는 빠른 운전으로 한 분에 $@$미터, 느린 운전으로 한 분에 $@$미터를 갑니다. 출발할 때부터 빠르게 가다가, 출발 후 자연수 분이 지난 순간에 한 번만 느린 운전으로 바꿉니다. 멈추거나 되돌아가지 않고 $@$미터 앞의 표시에 $@$분 이내에 도착해야 합니다. 빠른 운전에 쓰는 최소 시간과 이때 속도를 바꾼 곳이 출발점에서 몇 미터 떨어져 있는지 구하고, 더 짧게 빠른 운전을 할 수 없는 이유를 설명하시오.",
    editions: [
      [0.9, 0.4, 6.3, 12],
      [1.2, 0.5, 7.3, 9],
      [1.4, 0.8, 9.4, 8],
      [0.8, 0.3, 6.6, 12],
    ],
    explain([fast, slow, length, limit]) {
      const baseline = ten(slow) * limit,
        gap = ten(length) - baseline,
        increment = ten(fast) - ten(slow);
      const n = exact(gap, increment),
        at = d(n * ten(fast));
      return solution(
        `${u(n, "분")}, ${u(at, "미터")}`,
        credit(
          `정해진 시간 내내 느리게 간다고 생각하면 ${times(slow, limit, d(baseline))}에서 ${u(d(baseline), "미터")}를 간다. 도착하려면 이보다 ${u(d(gap), "미터")}를 더 가야 한다.`,
          "정해진 시간 동안 느린 운전만 했을 때의 거리를 구했다.",
          "느린 운전으로는 도착하지 못하는 길이를 전체 거리와 비교하여 구한다.",
          "수레의 목표 거리를 느린 운전의 한 분 거리와 바로 뺀다.",
        ),
        credit(
          `느린 운전 한 분을 빠른 운전 한 분으로 바꿀 때마다 ${u(`${fast}-${slow}=${d(increment)}`, "미터")}를 더 간다. ${u(0.1, "미터")} 단위로 부족한 거리와 이 차를 세어 ${div(gap, increment, n)}을 얻는다.`,
          "빠른 운전 한 분이 늘리는 거리를 구했다.",
          "모두 느리게 갔을 때의 거리부터 한 분씩 빠르게 바꾼 거리를 더한다.",
          "부족한 거리를 빠른 운전의 한 분 거리로 나눈다.",
        ),
        credit(
          `${u(n - 1, "분")}만 빠르게 가면 제한 시간까지 ${u(d(ten(length) - increment), "미터")}밖에 못 가며, 더 짧게 빠르게 가면 거리는 더 줄어든다. ${u(n, "분")} 동안 빠르게 가면 ${times(fast, n, at)}에서 ${u(at, "미터")}인 곳에서 속도를 바꾼다. 남은 ${u(limit - n, "분")} 동안 느리게 가면 거리의 합이 ${u(length, "미터")}이다.`,
          "바꾸는 위치를 구했으나 한 분 덜 빠르게 가는 경우를 확인하지 않았다.",
          "빠른 운전 시간 후보마다 남은 시간에 느린 운전으로 갈 수 있는 거리까지 더해 처음 도착하는 경우를 찾는다.",
          "빠른 운전을 한 분 줄이면 그 한 분 동안 전혀 움직이지 않는다고 본다.",
        ),
        `빠른 운전 시간을 늘려도 제한 시간은 그대로이므로 그만큼 느린 운전 시간이 줄어든다.`,
        `이 방법에서는 느린 운전 시간이 ${u(limit - n, "분")} 남는다. 따라서 출발해서 빠르게 간 뒤 한 번만 운전을 바꾼다는 조건도 만족한다.`,
      );
    },
    check([fast, slow, length, limit]) {
      const f = ten(fast),
        s = ten(slow),
        goal = ten(length);
      const n = range(1, limit - 1).find(
        (minutes) => f * minutes + s * (limit - minutes) >= goal,
      );
      requireCondition(n !== undefined && f * n + s * (limit - n) === goal);
      return proof(
        `${u(n, "분")}, ${u(d(f * n), "미터")}`,
        [d(s * limit), d(goal - s * limit)],
        [m(`${fast}-${slow}=${d(f - s)}`), div(goal - s * limit, f - s, n)],
        [d(f * (n - 1) + s * (limit - n + 1)), d(f * n), length],
      );
    },
  }),
];
