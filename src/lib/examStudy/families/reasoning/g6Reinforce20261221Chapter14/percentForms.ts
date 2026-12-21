import {
  calculation,
  family,
  list,
  math,
  only,
  percent,
  range,
  requireCondition,
  result,
} from "./shared";

export const percentForms = [
  family({
    key: "two-length-standards",
    guide: [
      "기준 띠를 백만큼으로 볼 때 맞은편 띠가 몇만큼에 해당하는지 구한다.",
      "기준 띠의 길이가 바뀌면 같은 두 띠를 놓고도 백 퍼센트가 뜻하는 실제 길이가 달라진다.",
    ],
    lesson: 5,
    level: 0,
    title: "서로를 기준으로 한 두 장식 띠",
    insight:
      "비교 방향을 바꿀 때 뒤집히는 분수와 한쪽이 백 퍼센트를 넘는 까닭을 연결한다.",
    prerequisites: ["e6-1-4-2-c3", "e6-1-4-3-c4"],
    prompt:
      "짧은 장식 띠의 길이는 $@$센티미터, 긴 장식 띠의 길이는 $@$센티미터이다. 긴 띠를 기준으로 한 짧은 띠의 길이와 짧은 띠를 기준으로 한 긴 띠의 길이를 각각 백분율로 쓰시오. 두 값 가운데 어느 쪽이 백 퍼센트를 넘는지 기준 길이와 연결해 설명하시오.",
    editions: [
      [16, 20],
      [18, 45],
      [28, 56],
      [12, 48],
    ],
    solve([short, long]) {
      const a = percent((100 * short) / long),
        b = percent((100 * long) / short);
      requireCondition(short < long);
      return result(
        `긴 띠 기준 ${a}, 짧은 띠 기준 ${b}`,
        [
          math(short),
          `긴 띠를 기준으로 할 때는 ${math(long)}으로 ${math(short)}을 나눈다. 짧은 띠를 기준으로 바꾸면 두 수의 자리가 서로 바뀐다.`,
          "두 기준 중 한 경우의 나누는 수를 제대로 정한다.",
          "비교하는 길이와 기준 길이를 각각 분자와 분모에 나누어 적는다.",
          "두 계산에서 모두 긴 띠를 나누는 수로 둔다.",
        ],
        [
          a,
          `긴 띠를 ${math(100)}으로 맞추면 짧은 띠는 그보다 작다. 긴 띠로 나눈 비율에 ${math(100)}을 곱해 백분율로 쓰면 ${a}이다.`,
          "긴 띠를 기준으로 한 비율을 구한다.",
          "기준 길이가 백이 되도록 비교 길이도 같은 배로 바꾼다.",
          "두 띠 길이의 차를 백분율이라고 쓴다.",
        ],
        [
          b,
          `짧은 띠를 ${math(100)}으로 맞추면 긴 띠는 그보다 크다. 짧은 띠로 나눈 비율에 ${math(100)}을 곱하면 ${b}가 되어 ${percent(100)}를 넘는다 (${calculation`${long}\div ${short}\times 100=${(100 * long) / short}`}).`,
          "짧은 띠를 기준으로 한 비율을 구한다.",
          "백 퍼센트가 짧은 띠 길이와 같은 양임을 보여 긴 띠의 백분율을 계산한다.",
          "백분율은 백 퍼센트보다 클 수 없다고 생각한다.",
        ],
      );
    },
  }),
  family({
    key: "area-after-resize",
    lesson: 5,
    level: 0,
    title: "가로와 세로가 다르게 바뀐 표지",
    insight:
      "가로와 세로가 서로 반대 방향으로 바뀔 때 넓이를 직접 구해 원래 넓이의 백분율을 판단한다.",
    guide: [
      "가로와 세로의 변화에 따라 넓이도 달라지므로, 기준이 되는 원래 넓이부터 계산한다.",
      "원래와 바뀐 넓이의 단위는 모두 제곱센티미터이다. 두 넓이는 직접 나누어 비교할 수 있다.",
    ],
    prerequisites: ["e5-1-6-2-c2", "e6-1-4-3-c4"],
    prompt:
      "직사각형 표지의 가로와 세로는 처음에 각각 $@$, $@$센티미터였다. 새 표지는 가로와 세로가 각각 $@$, $@$센티미터이다. 원래 넓이에 대한 새 넓이를 백분율로 구하시오. 가로가 길어졌다는 사실만으로 새 넓이가 더 크다고 판단할 수 있는지도 두 길이의 변화로 설명하시오.",
    editions: [
      [10, 8, 12, 6],
      [12, 10, 15, 9],
      [16, 10, 20, 8],
      [10, 10, 14, 8],
    ],
    solve([width, height, newWidth, newHeight]) {
      const initial = width * height;
      const resized = newWidth * newHeight;
      const p = (100 * resized) / initial;
      const order = p < 100 ? "작다" : p === 100 ? "같다" : "크다";
      requireCondition(newWidth > width && newHeight < height);
      return result(
        `${percent(p)}, 원래 넓이와 비교하면 ${order}.`,
        [
          math(initial),
          `처음 가로에 처음 세로를 곱하면 원래 넓이는 ${math(initial)}제곱센티미터이다. 이 넓이가 백 퍼센트에 해당한다.`,
          "원래 가로와 세로를 곱하는 식을 세운다.",
          "처음 표지의 가로만큼 놓인 단위 정사각형을 세로 줄 수만큼 센다.",
          "처음 가로 길이만을 새 넓이의 기준으로 삼는다.",
        ],
        [
          math(resized),
          `가로는 ${math(width)}에서 ${math(newWidth)}센티미터로 길어졌지만, 세로는 ${math(height)}에서 ${math(newHeight)}센티미터로 짧아졌다. 새 가로와 새 세로를 곱한 넓이는 ${math(resized)}제곱센티미터이다 (${calculation`${newWidth}\times ${newHeight}=${resized}`}).`,
          "새 가로와 새 세로를 함께 사용한다.",
          "가로를 늘렸을 때 덧붙이는 넓이와 세로를 줄였을 때 잘라 내는 넓이를 차례로 반영한다.",
          "늘어난 가로 길이만 보고 새 넓이가 크다고 판단한다.",
        ],
        [
          percent(p),
          `새 넓이를 원래 넓이로 나눈 뒤 백을 곱하면 ${percent(p)}이다. 원래 넓이에 해당하는 ${percent(100)}와 비교하면 새 넓이는 ${order}. 길이 두 방향이 넓이를 정하므로 가로의 변화만으로 판단할 수 없다.`,
          "새 넓이를 원래 넓이로 나눈다.",
          "두 넓이의 비를 기약분수로 읽고 기준량이 백인 값으로 바꾼다.",
          "새 가로를 원래 가로로 나눈 백분율을 넓이의 백분율로 쓴다.",
        ],
      );
    },
  }),
  family({
    key: "full-credit-and-points",
    guide: [
      "영 점 문항은 받은 총점에 아무 양도 더하지 않는다. 받은 총점은 만점 문항에서 얻은 점수와 부분 점수로 나뉜다.",
      "모든 문항의 만점이 같아서 만점 문항만으로 받은 점수의 몫은 만점 문항 수의 몫과 같다.",
    ],
    lesson: 5,
    level: 1,
    title: "문항 수와 점수의 완성 기록",
    insight:
      "별도로 기록한 부분 점수를 총점에서 분리하고 문항 수와 점수라는 서로 다른 기준의 백분율을 구한다.",
    prerequisites: ["e6-1-4-3-c4", "e5-1-3-3-c2"],
    prompt:
      "연습장은 $@$문항이고 각 문항의 만점은 $@$점이다. 수아는 총 $@$점을 받았다. 만점을 못 받은 문항 중 $@$문항에서는 각각 $@$점씩 받았고 나머지는 모두 영 점이었다. 전체 문항 중 만점 받은 문항의 백분율과 전체 만점에 대한 수아 점수의 백분율을 각각 구하고 두 값의 차를 설명하시오.",
    editions: [
      [20, 5, 64, 2, 2],
      [25, 4, 71, 3, 1],
      [25, 8, 130, 5, 2],
      [20, 10, 117, 7, 1],
    ],
    solve([tasks, score, got, partly, part]) {
      const partial = partly * part,
        full = (got - partial) / score,
        maximum = tasks * score;
      const complete = percent((100 * full) / tasks),
        points = percent((100 * got) / maximum);
      requireCondition(
        Number.isInteger(full) &&
          full > 0 &&
          full + partly <= tasks &&
          part < score,
      );
      return result(
        `만점 문항 ${complete}, 점수 ${points}`,
        [
          math(full),
          `부분 점수의 합은 ${math(partial)}점이다. 받은 점수에서 부분 점수를 빼면 만점 문항에서 나온 ${math(got - partial)}점만 남는다. 문항당 만점 ${math(score)}점으로 나누면 만점 문항은 ${math(full)}개이다 (${calculation`(${got}-${partly}\times ${part})\div ${score}=${full}`}).`,
          "부분 점수의 합이나 만점 문항에서 얻은 점수의 합을 구한다.",
          "총점과 부분 점수의 차를 만점짜리 묶음으로 나눈다.",
          "부분 점수를 포함한 총점을 문항 만점으로 바로 나눈다.",
        ],
        [
          complete,
          `문항 수 ${math(tasks)}개를 기준으로 만점 문항 ${math(full)}개를 견준다. 비교하는 수를 기준 수로 나누고 백을 곱한 백분율은 ${complete}이다.`,
          "만점 문항 수를 전체 문항 수로 나눈다.",
          "문항을 백 개로 본 경우 같은 몫의 문항 수를 쓴다.",
          "부분 점수를 얻은 문항도 만점 문항 수에 넣는다.",
        ],
        [
          points,
          `점수의 기준은 전체 만점인 ${math(maximum)}점이다. 받은 ${math(got)}점의 백분율은 ${points}이다. 점수에는 부분 점수가 더해지므로 만점 문항의 몫만 센 백분율보다 크다.`,
          "전체 만점을 올바르게 구한다.",
          "만점 문항의 백분율에 전체 만점 중 부분 점수의 백분율을 보탠다.",
          "받은 점수의 백분율에서 부분 점수를 제외한다.",
        ],
      );
    },
  }),
  family({
    key: "duplicate-checkins",
    guide: [
      "처음 백분율은 학생 수가 아니라 등록표 장수를 세어 만든 기록이다.",
      "중복표를 뺀 뒤에는 학생마다 표가 한 장씩 남으므로 두 고친 장수가 실제 인원을 나타낸다.",
    ],
    lesson: 5,
    level: 1,
    title: "중복표를 바로잡은 출석률",
    insight:
      "이미 백으로 환산된 중복 기록에서 처음 장수를 복원해 실제 참가자 수와 기준 인원을 각각 바로잡는다.",
    prerequisites: ["e6-1-4-3-c1", "e6-1-4-3-c4"],
    prompt: String.raw`체험 수업 등록 명부에서 등록표 $@$장 가운데 출석 표시가 된 장수의 백분율은 $@\%$였다. 한 학생이 등록표를 두 장 낸 경우마다 중복표 한 장을 가려냈다. 출석 표시가 있는 중복표가 $@$장, 출석 표시가 없는 중복표가 $@$장이다. 중복표를 모두 뺀 실제 등록자 수와 출석자 수를 구하고, 정확한 출석률을 백분율로 쓰시오.`,
    editions: [
      [50, 64, 4, 6],
      [60, 70, 8, 2],
      [90, 60, 2, 8],
      [100, 65, 5, 15],
    ],
    solve([records, rate, marked, unmarked]) {
      const initial = (records * rate) / 100;
      const total = records - marked - unmarked,
        attended = initial - marked,
        fixed = (100 * attended) / total;
      requireCondition(
        Number.isInteger(initial) &&
          Number.isInteger(fixed) &&
          fixed !== rate &&
          attended > 0 &&
          attended < total,
      );
      return result(
        `실제 등록 ${math(total)}명 중 출석 ${math(attended)}명, ${percent(fixed)}`,
        [
          math(initial),
          `처음 백분율 ${percent(rate)}는 등록표를 백 장으로 보았을 때의 출석 표시 수이다. 실제 등록표는 ${math(records)}장이므로 처음 출석 표시가 된 표는 ${math(initial)}장이다.`,
          "원래 백분율을 분모가 백인 분수로 바꾼다.",
          "등록표 한 장 몫으로 환산한 뒤 실제 장수만큼 모은다.",
          "백분율에 적힌 숫자를 처음 출석 표시 장수로 본다.",
        ],
        [
          math(attended),
          `등록표 전체에서 중복표를 모두 빼면 ${math(total)}명이다. 출석 표시 수에서는 표시가 있었던 중복표만 빼야 하므로 출석한 사람은 ${math(attended)}명이다.`,
          "등록자 수와 출석자 수 중 한 수를 올바르게 고친다.",
          "출석표와 결석표를 나누어 각각 중복분을 제거한 뒤 합한다.",
          "출석 표시가 없는 중복표도 출석자 수에서 뺀다.",
        ],
        [
          percent(fixed),
          `실제 출석자 ${math(attended)}명을 실제 등록자 ${math(total)}명으로 나눈 비율을 백으로 환산하면 ${percent(fixed)}이다 (${calculation`${attended}\div ${total}\times 100=${fixed}`}).`,
          "바로잡은 두 실제 수를 나눗셈에서 알맞게 놓는다.",
          "실제 등록자가 백 명일 때에 해당하는 출석자 수로 환산한다.",
          "중복표를 뺀 뒤에도 처음 등록표 수를 기준으로 쓴다.",
        ],
      );
    },
  }),
  family({
    key: "dual-integer-percent",
    guide: [
      "표시된 양을 전체로 나눈 뒤 백을 곱한 값이 자연수이면, 표시된 수의 백 배가 전체 수로 나누어떨어진다.",
      "처음과 나중의 기준량은 다르므로 나중 후보도 처음 전체 수로 환산한 뒤 겹치는 곳을 찾는다.",
    ],
    lesson: 5,
    level: 2,
    title: "정수 퍼센트만 찍힌 두 기록",
    insight:
      "자연수 백분율은 비교량을 백 배 한 수가 기준량으로 나누어떨어지는 조건임을 찾아 두 후보 집합을 겹친다.",
    prerequisites: ["e6-1-4-3-c4", "e5-1-2-1-c1"],
    prompt:
      "처음에 표본이 $@$개 이상 $@$개 이하 있었고 그중 표시된 것은 $@$개였다. 그 뒤 표시된 표본을 $@$개, 표시되지 않은 표본을 $@$개 더 넣고 기존 표본은 한 개도 빼지 않았다. 처음과 나중에 각각 전체에 대한 표시된 수의 백분율을 계산했더니 두 번 모두 어림하지 않고 백분율의 수가 자연수였다. 처음 전체 표본 수와 두 백분율을 찾고 유일한 까닭을 설명하시오.",
    editions: [
      [20, 60, 8, 3, 7],
      [20, 60, 9, 3, 11],
      [20, 60, 12, 2, 4],
      [20, 60, 16, 2, 6],
    ],
    solve([lo, hi, initial, added, unmarked]) {
      const growth = added + unmarked,
        marks = initial + added;
      const afterScaled = 100 * marks;
      const all = range(lo, hi);
      const before = all.filter((n) => (100 * initial) % n === 0);
      const after = all.filter((n) => afterScaled % (n + growth) === 0);
      const total = only(before.filter((n) => after.includes(n)));
      requireCondition(before.length > 1 && after.length > 1);
      const p1 = percent((100 * initial) / total),
        p2 = percent(afterScaled / (total + growth));
      return result(
        `처음 ${math(total)}개, 처음 ${p1}, 나중 ${p2}`,
        [
          list(before),
          `처음에 표시된 ${math(initial)}개를 백 배 한 수 ${math(100 * initial)}을 처음 전체 수로 나누었을 때 나머지가 없어야 한다. 범위 안의 약수는 ${list(before)}이다.`,
          "처음 전체 수가 비교하는 양을 백 배 한 수의 약수임을 밝힌다.",
          "처음 범위의 수마다 나누어떨어지는지 검사한다.",
          "처음 전체 수가 백의 약수여야 한다고 본다.",
        ],
        [
          list(after),
          `나중에는 비교하는 수가 ${math(marks)}개, 전체는 처음보다 ${math(growth)}개 늘어난다. 따라서 ${math(afterScaled)}의 약수에서 늘어난 수를 빼고 처음 범위에 맞는 수만 남기면 ${list(after)}이다.`,
          "나중 백분율의 두 양을 모두 고친다.",
          "처음 후보별로 나중 전체를 구해 나중 표시 수의 정확한 백분율을 검사한다.",
          "늘어난 표본 수를 나중 비교하는 수에 모두 더한다.",
        ],
        [
          p2,
          `두 기록에 모두 맞는 처음 전체는 ${math(total)}개뿐이다. 나중 전체는 ${math(total + growth)}개이며 두 백분율은 차례로 ${p1}, ${p2}이다 (${calculation`${afterScaled}\div ${total + growth}=${afterScaled / (total + growth)}`}).`,
          "두 후보 집합의 공통 수를 찾는다.",
          "후보를 기록별로 표시하여 두 표시가 모두 있는 수를 고른 다음 백분율로 확인한다.",
          "한쪽 기록에서만 자연수 백분율이 나오는 수도 포함한다.",
        ],
      );
    },
  }),
  family({
    key: "expanded-display-tasks",
    guide: [
      "합친 완성률에는 두 구역에서 완성한 설명문이 모두 들어 있다.",
      "계획을 늘린 뒤에도 완성한 수는 그대로여서 새로운 기준량으로 목표 장수를 다시 정해야 한다.",
    ],
    lesson: 5,
    level: 2,
    title: "범위가 늘어난 전시 설명문 진행표",
    insight:
      "공통 기준에서 완성 수를 분리해 작은 구역의 백분율을 복원하고, 범위가 바뀌면 같은 백분율의 실제 목표를 다시 잡는다.",
    prerequisites: ["e6-1-4-3-c5", "e5-2-2-2-c1"],
    prompt: String.raw`전시 설명문은 처음에 가 구역 $@$장, 나 구역 $@$장을 만들 계획이었다. 현재 나 구역 설명문의 $@\%$를 완성했고, 두 구역을 합친 완성률은 $@\%$이다. 완성된 장수는 그대로인데 나 구역의 계획만 $@$장 늘어났다. 처음 가 구역의 완성률을 구하고, 늘어난 계획에서 두 구역 전체의 완성률을 원래 합친 완성률 이상으로 회복하는 데 필요한 최소 추가 완성 장수를 설명하시오.`,
    editions: [
      [20, 30, 60, 56, 7],
      [25, 50, 54, 60, 8],
      [40, 60, 45, 58, 9],
      [50, 75, 52, 56, 16],
    ],
    solve([a, b, rateB, rateTotal, added]) {
      const allDone = ((a + b) * rateTotal) / 100,
        bDone = (b * rateB) / 100;
      const aRate = (100 * (allDone - bDone)) / a;
      const total = a + b + added;
      const needed = Math.ceil((total * rateTotal) / 100) - allDone;
      requireCondition(
        Number.isInteger(allDone) &&
          Number.isInteger(bDone) &&
          aRate > 0 &&
          aRate < 100 &&
          needed > 0 &&
          (total * rateTotal) % 100 !== 0,
      );
      return result(
        `가 구역 ${percent(aRate)}, 최소 ${math(needed)}장 추가 완성`,
        [
          math(allDone - bDone),
          `각 보고에서 기준량이 다르다. ${math(a + b)}장의 ${percent(rateTotal)}는 ${math(allDone)}장이고 나 구역 ${math(b)}장의 ${percent(rateB)}는 ${math(bDone)}장이다. 전체 완성 수에서 나 구역 분량을 빼면 가는 ${math(allDone - bDone)}장을 완성했다.`,
          "두 완성 장수 중 하나를 실제 양으로 환산한다.",
          "각 백분율을 분수로 바꾸어 해당하는 계획 장수와 곱한다.",
          "두 백분율을 그대로 빼서 가의 완성률로 쓴다.",
        ],
        [
          percent(aRate),
          `가 구역의 기준량은 ${math(a)}장이므로 완성한 장수를 ${math(a)}로 나눈 뒤 백으로 환산하면 ${percent(aRate)}이다.`,
          "가 구역의 기준량을 알맞게 정한다.",
          "가 구역을 백 장으로 보았을 때 완성 장수를 구한다.",
          "처음 두 구역의 합을 가 구역 완성률의 기준량으로 쓴다.",
        ],
        [
          math(needed),
          `늘어난 계획은 ${math(total)}장이다. 이 계획의 ${percent(rateTotal)}에 해당하는 양은 ${math((total * rateTotal) / 100)}장이어서 설명문은 온장으로 ${math(allDone + needed)}장 이상 완성해야 한다. 현재 ${math(allDone)}장이므로 최소 ${math(needed)}장 더 해야 한다. 한 장 적으면 기준에 미치지 못한다 (${calculation`${allDone + needed - 1}<${(total * rateTotal) / 100}\le ${allDone + needed}`}).`,
          "늘어난 전체 계획에 이전 완성률을 적용한다.",
          "현재 완성 수를 하나씩 늘려 새 계획을 기준으로 처음 목표에 닿을 때를 찾는다.",
          "늘어난 계획을 반영하지 않고 예전 완성 장수로 충분하다고 본다.",
        ],
      );
    },
  }),
];
