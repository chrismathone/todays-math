import {
  decimalTask,
  h,
  hundredths as u,
  m,
  mark,
  paragraph,
  proof,
  range,
  sum,
  t,
  thousandths as v,
} from "./shared";

export const belowOne = [
  decimalTask(2, {
    key: "sealed-samples",
    title: "공동 시료를 남기는 병과 남기지 않는 병",
    difficulty: "심화하",
    insight:
      "보관용 양을 빼는 순서에 따라 전체가 일 리터씩 주는 기준을 넘는지 판단하고 실제 몫의 일의 자리를 확인한다.",
    prerequisites: ["e4-2-3-7-c1", "e4-2-3-2-c1"],
    prompt:
      "공동 실험에서 액체 $@$리터 중 $@$리터는 검사실에 따로 보관해야 한다. 나머지를 $@$개 모둠에 남김없이 똑같이 나눈다. 보관할 양을 빼지 않고 계산하면 한 모둠이 일 리터 이상을 받는다고 판단할 수 있다. 보관하기 전과 뒤를 각각 일 리터씩 주는 데 필요한 전체 양과 비교하고, 실제 한 모둠이 받을 양을 소수로 구하시오.",
    givens: [
      [4.12, 0.44, 4],
      [5.3, 0.65, 5],
      [8.14, 0.54, 8],
      [6.36, 0.72, 6],
    ],
    explain([gross, sample, n]) {
      const usable = u(gross) - u(sample),
        share = usable / n;
      return paragraph(
        `${m(h(share))}리터`,
        `한 모둠에 일 리터씩만 주어도 전체에 ${m(n)}리터가 필요하다.`,
        mark(
          `보관하기 전의 ${m(gross)}리터는 ${m(n)}리터보다 많으므로 처음 양을 그대로 나누면 한 모둠에 일 리터 이상 줄 수 있다.`,
          "일 리터씩 줄 때 필요한 전체 양을 밝혔다.",
          "각 모둠에 일 리터씩 준 뒤 보관 전 액체가 남는지 살핀다.",
          "보관 전 액체가 일 리터를 넘는지만 비교했다.",
        ),
        mark(
          `실제로 나누는 양은 ${m(`${gross}-${sample}=${h(usable)}`)}리터이고 ${m(n)}리터보다 적다. 각 모둠에 일 리터씩 돌아갈 수 없으므로 실제 몫의 일의 자리는 ${m(0)}이다.`,
          "보관용을 뺀 실제 총량을 구했다.",
          "한 모둠에 일 리터씩 준다고 가정하여 전체에 얼마가 모자라는지 구한다.",
          "보관 전 양으로 실제 몫의 일의 자리를 정했다.",
        ),
        mark(
          `${m(0.01)}리터 단위로 ${m(`${usable}\\div${n}=${share}`)}이므로 한 모둠의 몫은 ${m(h(share))}리터이다.`,
          "나누어 줄 양을 모둠 수로 나누었다.",
          "소수점을 자리별로 맞추어 액체 양을 세로로 나눈다.",
          "일의 자리의 영을 빼어 일 리터보다 큰 몫으로 썼다.",
        ),
        `이 양을 모둠 수만큼 모으고 보관용을 더하면 ${m(`${h(share)}\\times${n}+${sample}=${gross}`)}리터로 처음 양과 같다.`,
      );
    },
    check([gross, sample, n]) {
      const share = range(1, 99).find((k) => k * n + u(sample) === u(gross))!;
      return proof(
        `${m(h(share))}리터`,
        [m(gross), m(n)],
        m(`${gross}-${sample}=${h(n * share)}`),
        m(h(share)),
      );
    },
  }),
  decimalTask(2, {
    key: "lunch-servings",
    title: "먼저 따라 둔 양을 합친 한 사람의 몫",
    difficulty: "심화하",
    insight:
      "이미 준 양만큼 일 리터 기준에서 먼저 빼고 추가로 나누는 전체와 비교한다.",
    prerequisites: ["e4-2-3-7-c1", "e5-2-4-1-c2"],
    prompt:
      "시음회에서 $@$명에게 차를 $@$리터씩 먼저 따라 주었다. 남은 차 $@$리터를 같은 사람들에게 똑같이 더 따라 준다. 실제 몫을 계산하기 전에 한 사람이 받은 전체가 일 리터에 못 미치는지 밝히고, 한 사람이 처음과 나중에 받은 양의 합을 구하시오.",
    givens: [
      [4, 0.35, 2.44],
      [5, 0.48, 2.35],
      [6, 0.27, 4.2],
      [8, 0.45, 4.24],
    ],
    explain([n, first, extra]) {
      const complement = 100 - u(first),
        required = complement * n,
        second = u(extra) / n,
        total = u(first) + second;
      return paragraph(
        `${m(h(total))}리터`,
        "이미 따라 준 차가 있으므로 한 사람의 최종 몫을 판단할 때 남은 차에 대하여 일 리터씩 새로 마련할 필요는 없다.",
        mark(
          `한 사람의 양을 일 리터로 만들려면 ${m(`1-${first}=${h(complement)}`)}리터씩 더 있어야 한다. 모든 사람에게 필요한 추가분의 합은 ${m(`${h(complement)}\\times${n}=${h(required)}`)}리터이다.`,
          "한 사람에게 더 필요한 양을 구했다.",
          "처음 전체 양을 계산하여 일 리터씩 줄 때 필요한 전체 양에서 뺀다.",
          "지금 차가 필요한 사람마다 일 리터씩 더 주어야 한다고 보았다.",
        ),
        mark(
          `남은 ${m(extra)}리터가 그 기준인 ${m(h(required))}리터보다 적으므로 한 사람이 받은 전체는 일 리터보다 작다. 몫을 쓸 때 일의 자리는 ${m(0)}이다.`,
          "추가로 필요한 총량과 실제 남은 양을 비교했다.",
          "처음 양과 추가분을 모두 합하여 사람 수와 비교한다.",
          "남은 차가 일 리터보다 많은지만 확인했다.",
        ),
        mark(
          `남은 양은 ${m(0.01)}리터가 ${m(u(extra))}개이므로 한 사람이 더 받는 양은 ${m(h(second))}리터이다. 처음 받은 양과 합하면 ${m(`${first}+${h(second)}=${h(total)}`)}리터이다.`,
          "추가로 나눈 한 사람의 양을 구했다.",
          "처음에 나눈 차와 추가로 나눈 차를 합친 전체를 사람 수로 나눈다.",
          "처음 받은 양을 더하지 않았다.",
        ),
        "받은 전체가 일 리터보다 작다는 앞의 판단과 정확히 계산한 값이 서로 맞는다.",
      );
    },
    check([n, first, extra]) {
      const total = (n * u(first) + u(extra)) / n;
      return proof(
        `${m(h(total))}리터`,
        m(`${h(100 - u(first))}\\times${n}=${h(n * 100 - n * u(first))}`),
        [m(extra), 0],
        m(`${first}+${h(u(extra) / n)}=${h(total)}`),
      );
    },
  }),
  decimalTask(2, {
    key: "one-seat-switch",
    title: "두 실험실 사이에서 한 사람의 자리를 바꾸기",
    difficulty: "심화중",
    insight:
      "한 사람을 옮기면 받는 쪽 인원은 늘고 보내는 쪽 인원은 줄어드는 것을 두 전체 기준에 동시에 적용한다.",
    prerequisites: ["e4-2-3-2-c1", "e5-2-4-1-c2"],
    prompt:
      "가 실험실에는 $@$리터의 물과 $@$명의 학생이 있고, 나 실험실에는 $@$리터의 물과 $@$명의 학생이 있다. 물은 옮기지 않고 학생 한 명만 반대편 실험실로 자리를 바꾼다. 그 뒤 각 실험실의 물을 그곳에 있는 학생에게 남김없이 똑같이 나누었을 때, 두 곳 모두 한 명의 몫이 일 리터보다 작아야 한다. 어느 곳에서 어느 곳으로 이동해야 하는지 먼저 판단하고, 이동한 뒤 각 실험실에서 한 명이 받는 양을 구하시오.",
    givens: [
      [3.84, 3, 2.7, 6],
      [4.55, 4, 3.2, 5],
      [5.16, 5, 3.25, 6],
      [7.36, 7, 3.76, 5],
    ],
    explain([a, x, b, y]) {
      const ga = x + 1,
        na = y - 1,
        first = v(a) / ga,
        second = v(b) / na;
      return paragraph(
        `나에서 가로 이동, 가 ${m(t(first))}리터, 나 ${m(t(second))}리터`,
        "한 사람씩 일 리터를 주는 데 필요한 리터 수는 그 방에 남은 사람 수와 같다.",
        mark(
          `가의 처음 양 ${m(a)}리터는 처음 인원 ${m(x)}명으로 나눌 때 한 명에 일 리터보다 많다. 가에서 한 명이 나가면 가의 인원이 더 줄어서 조건을 만족할 수 없다.`,
          "가의 물과 처음 인원을 비교했다.",
          "가에 남는 인원이 하나 줄어든 경우 필요한 전체 물의 양을 직접 비교한다.",
          "가에서 한 명이 나가면 가의 몫이 줄어든다고 생각했다.",
        ),
        mark(
          `나에서 가로 옮기면 가의 인원은 ${m(ga)}명이고 나의 인원은 ${m(na)}명이다. ${m(a)}리터는 ${m(ga)}리터보다 적고 ${m(b)}리터도 ${m(na)}리터보다 적으므로 두 몫의 일의 자리는 모두 ${m(0)}이다.`,
          "옮긴 뒤 두 실험실의 인원을 정확히 구했다.",
          "두 이동 방향을 표에 놓고 각 인원에 필요한 양과 남은 물을 비교한다.",
          "받는 곳의 수만 고치고 보낸 곳의 수를 그대로 두었다.",
        ),
        mark(
          `각 물의 양을 바뀐 인원으로 나누면 가에서는 ${m(`${a}\\div${ga}=${t(first)}`)}, 나에서는 ${m(`${b}\\div${na}=${t(second)}`)}리터씩 받는다.`,
          "한 실험실에서 한 사람의 몫을 바른 인원으로 구했다.",
          "리터를 밀리리터로 바꾸어 학생별 양을 구한 뒤 리터로 되돌린다.",
          "처음 인원으로 나누거나 물도 따라 이동한다고 보았다.",
        ),
        "물을 옮기지 않고 학생 한 명만 이동하는 두 방향 중 조건에 맞는 것은 나에서 가로 옮기는 경우뿐이다.",
      );
    },
    check([a, x, b, y]) {
      const choices = [-1, 1].filter(
        (delta) => v(a) < 1000 * (x + delta) && v(b) < 1000 * (y - delta),
      );
      const i = choices[0];
      const first = v(a) / (x + i),
        second = v(b) / (y - i);
      return proof(
        `나에서 가로 이동, 가 ${m(t(first))}리터, 나 ${m(t(second))}리터`,
        [m(a), m(x)],
        [m(x + i), m(y - i)],
        [
          m(`${a}\\div${x + i}=${t(first)}`),
          m(`${b}\\div${y - i}=${t(second)}`),
        ],
      );
    },
  }),
  decimalTask(2, {
    key: "shared-attendance",
    title: "두 활동에 함께 참여한 학생의 시음 기록",
    difficulty: "심화중",
    insight:
      "한 활동씩의 몫은 모두 일 리터 미만이므로 두 활동에 참여한 학생에게만 두 몫을 합치고 중복 명단으로 그 인원수를 구한다.",
    prerequisites: ["e4-2-3-6-c1", "e4-2-3-2-c1"],
    prompt:
      "시음 행사에서 오전에는 $@$명이 차 $@$리터를, 오후에는 $@$명이 차 $@$리터를 각각 똑같이 나누어 마셨다. 오전과 오후 중 한 번이라도 참여한 학생은 모두 $@$명이다. 하루 동안 일 리터 이상 마신 학생은 몇 명이며, 그 학생들은 한 명에 몇 리터씩 마셨는지 설명하시오.",
    givens: [
      [5, 2.7, 4, 2, 7],
      [6, 3.42, 5, 2.25, 8],
      [4, 1.84, 8, 4.72, 8],
      [5, 2.3, 6, 3.6, 10],
    ],
    explain([a, x, b, y, total]) {
      const ga = u(x) / a,
        na = u(y) / b,
        both = ga + na,
        count = a + b - total;
      return paragraph(
        `${m(count)}명, 한 명에 ${m(h(both))}리터`,
        "하루의 총량은 오전에만 참여했는지, 오후에만 참여했는지, 모두 참여했는지에 따라 다르다.",
        mark(
          `오전의 ${m(x)}리터는 ${m(a)}명에게 일 리터씩 주는 양보다 적고, 오후의 ${m(y)}리터도 ${m(b)}명에게 일 리터씩 주는 양보다 적다. 한 번만 온 학생의 몫은 일의 자리가 ${m(0)}이므로 해당하지 않는다.`,
          "한 활동만 참여한 학생의 몫이 일 리터 미만임을 확인했다.",
          "두 활동의 한 사람 몫을 먼저 구하여 각각 일 리터 미만인지 확인한다.",
          "오전과 오후 인원을 합한 수로 물 전체를 나누었다.",
        ),
        mark(
          `오전 한 몫은 ${m(h(ga))}리터이고 오후 한 몫은 ${m(h(na))}리터이다. 두 번 참여한 학생은 ${m(`${h(ga)}+${h(na)}=${h(both)}`)}리터를 마셨으므로 일 리터 이상이다.`,
          "오전이나 오후 한 활동의 몫을 정확히 구했다.",
          "오전 몫이 일 리터가 되려면 필요한 차의 양과 오후 몫을 비교한다.",
          "두 활동의 한 몫 중 더 큰 값만 하루의 양으로 보았다.",
        ),
        mark(
          `오전 명단과 오후 명단의 인원수를 더하면 두 번 참여한 학생이 두 번씩 세어진다. 실제 학생 수를 한 번 빼면 ${m(`${a}+${b}-${total}=${count}`)}명이다.`,
          "두 명단의 인원을 합했다.",
          "전체 학생 수에서 오후 인원을 빼어 오전에만 참여한 학생을 찾고 오전 전체에서 뺀다.",
          "두 명단의 인원 합을 중복 없이 센 전체로 보았다.",
        ),
        `따라서 일 리터 이상 마신 학생은 두 번 참여한 ${m(count)}명이고 각자 ${m(h(both))}리터씩 마셨다.`,
      );
    },
    check([a, x, b, y, total]) {
      const morningOnly = total - b,
        count = a - morningOnly;
      const morning = range(1, 99).find((i) => i * a === u(x))!;
      const afternoon = range(1, 99).find((i) => i * b === u(y))!;
      const both = morning + afternoon;
      return proof(
        `${m(count)}명, 한 명에 ${m(h(both))}리터`,
        [m(a), m(b), 0],
        [
          m(h(morning)),
          m(h(afternoon)),
          m(`${h(morning)}+${h(afternoon)}=${h(both)}`),
        ],
        m(`${a}+${b}-${total}=${count}`),
      );
    },
  }),
  decimalTask(2, {
    key: "two-room-splits",
    title: "두 교실의 인원을 배치하는 모든 방법",
    difficulty: "심화상",
    insight:
      "방마다 한 명 몫이 일 리터 미만일 때의 최소 인원을 따로 구하고 전체 인원에서 두 최소 인원을 채운 나머지의 모든 배분을 찾는다.",
    prerequisites: ["e4-2-3-2-c1", "e5-2-1-2-c2"],
    prompt:
      "가 교실에는 물이 $@$리터, 나 교실에는 $@$리터 있다. 학생 $@$명을 두 교실에 배치한다. 물은 옮기지 않고 교실마다 학생에게 남김없이 똑같이 나누어 준다. 어느 교실에서도 한 명의 몫이 일 리터보다 크거나 같아서는 안 된다. 가능한 가, 나 교실의 학생 수를 모두 쓰고, 가 교실에 학생을 가장 많이 배치했을 때 가 교실 한 명이 받는 양을 구하시오.",
    givens: [
      [4.8, 3.25, 12],
      [5.6, 2.1, 11],
      [3.3, 4.75, 10],
      [6.12, 3.3, 13],
    ],
    explain([a, b, n]) {
      const ga = Math.floor(a) + 1,
        na = Math.floor(b) + 1,
        spare = n - ga - na;
      const pairs = range(0, spare)
        .map((i) => m(`(${ga + i}, ${n - ga - i})`))
        .join(", ");
      const largest = n - na,
        share = v(a) / largest;
      return paragraph(
        `가, 나 순서로 ${pairs}명, 가의 최대 인원에서 한 명 몫 ${m(t(share))}리터`,
        "어느 교실에서나 물의 리터 수가 학생 수보다 작으면 한 명 몫이 일 리터보다 작다.",
        mark(
          `가의 ${m(a)}리터를 나눌 때 최소 ${m(ga)}명, 나의 ${m(b)}리터를 나눌 때 최소 ${m(na)}명이 필요하다. 각 최소 인원보다 한 명만 적어도 한 명 몫이 일 리터 이상이다.`,
          "한 교실에서 일 리터 미만이 되는 최소 인원을 구했다.",
          "일 리터씩 나누어 줄 수 있는 최대 사람 수에 한 명을 더해 각 방의 최소 인원을 구한다.",
          "리터 수의 소수 부분을 버린 수를 최소 인원으로 정했다.",
        ),
        mark(
          `두 곳의 최소 인원을 채우고 남은 ${m(spare)}명을 가와 나 사이에 배치한다. 가에 남은 사람을 아무도 배치하지 않는 경우부터 모두 배치하는 경우까지 보니, 가능한 인원은 가, 나 순서로 ${pairs}명이다.`,
          "두 최소 인원을 제외한 학생 수를 구했다.",
          "가의 인원을 하나씩 늘려 보며 나가 최소 인원에 도달할 때까지 적는다.",
          "가에 더 배치한 학생 수만큼 나의 인원이 줄어드는 점을 빼먹었다.",
        ),
        mark(
          `가의 인원이 가장 많을 때는 나에 최소 인원 ${m(na)}명을 배치한다. 가는 ${m(largest)}명이므로 한 사람의 양은 ${m(`${a}\\div${largest}=${t(share)}`)}리터이다.`,
          "가의 최대 인원을 구했다.",
          "가능한 짝에서 가의 인원이 가장 큰 짝을 골라 그때의 몫을 구한다.",
          "가의 최소 인원으로 나누어 한 사람의 몫을 구했다.",
        ),
        "학생 수는 자연수이고 두 곳의 최소 인원을 먼저 채운 뒤 가능한 배치를 모두 확인했으므로 이 밖에 조건을 만족하는 배치는 없다.",
      );
    },
    check([a, b, n]) {
      const counts = range(1, n - 1).filter(
        (i) => 1000 * i > v(a) && 1000 * (n - i) > v(b),
      );
      const pairs = counts.map((i) => m(`(${i}, ${n - i})`)).join(", ");
      const largest = counts.at(-1)!;
      const share = t(v(a) / largest);
      return proof(
        `가, 나 순서로 ${pairs}명, 가의 최대 인원에서 한 명 몫 ${m(share)}리터`,
        [counts[0], n - largest],
        [counts.length - 1, pairs],
        [largest, m(`${a}\\div${largest}=${share}`)],
      );
    },
  }),
  decimalTask(2, {
    key: "best-small-share",
    title: "한 번만 옮겨 더 적은 몫을 높이기",
    difficulty: "심화상",
    insight:
      "옮기는 방향에 따라 더 작은 몫이 어떻게 변하는지 비교하고, 일 리터 미만 제한을 걸어 최소 몫의 최적값을 찾는다.",
    prerequisites: ["e4-2-3-2-c1", "e4-2-3-6-c1"],
    prompt:
      "가 모둠 $@$명에게 줄 물은 $@$리터, 나 모둠 $@$명에게 줄 물은 $@$리터 있다. 나누기 전에 한 번만, 한 모둠에서 다른 모둠으로 $@$리터를 옮길 수 있다. 물을 옮기지 않아도 된다. 그 뒤 각 모둠의 물을 그 모둠 사람끼리 똑같이 나누며 두 모둠의 한 사람 몫은 모두 일 리터보다 작아야 한다. 두 모둠의 몫 중 더 적은 몫을 가장 크게 하려면 어떻게 해야 하는지, 그때 두 몫과 함께 설명하시오.",
    givens: [
      [4, 3.8, 5, 3.6, 0.4],
      [4, 3.32, 5, 3.9, 0.4],
      [5, 3.5, 4, 3.56, 0.4],
      [5, 4.9, 4, 3.92, 0.4],
    ],
    explain([a, x, b, y, moved]) {
      const change = u(moved);
      const row = (shift: number) => [(u(x) - shift) / a, (u(y) + shift) / b];
      const unchanged = row(0),
        forward = row(change),
        back = row(-change);
      const outcomes = [unchanged, forward, back];
      const labels = [
        "옮기지 않는다",
        "가에서 나로 옮긴다",
        "나에서 가로 옮긴다",
      ];
      const choices = [
        "옮기지 않는 경우",
        "가에서 나로 옮기는 경우",
        "나에서 가로 옮기는 경우",
      ];
      const minima = outcomes.map((values) =>
        Math.max(...values) < 100 ? Math.min(...values) : -1,
      );
      const comparison = minima
        .map((value, i) =>
          value < 0
            ? `${choices[i]}는 일 리터 이상인 몫이 있어 제외한다.`
            : `${choices[i]}의 더 적은 몫은 ${m(h(value))}리터이다.`,
        )
        .join(" ");
      const best = minima.indexOf(Math.max(...minima)),
        [ga, na] = outcomes[best];
      const pair = (values: number[]) =>
        `${m(h(values[0]))}리터와 ${m(h(values[1]))}리터`;
      return paragraph(
        `${labels[best]}. 가 ${m(h(ga))}리터, 나 ${m(h(na))}리터`,
        "더 적은 몫을 비교하기 전에 두 곳 모두 한 사람 몫이 일 리터 미만인지 살핀다.",
        mark(
          `옮기지 않을 때 가와 나의 한 사람 몫은 차례로 ${pair(unchanged)}이다. 전체 물을 각 모둠의 사람 수로 나눈 값이다.`,
          "한 모둠에 대한 처음 몫을 구했다.",
          "각 물의 양을 소수 둘째 자리 단위로 바꿔 인원만큼 똑같이 나눈다.",
          "두 모둠의 물을 합하여 전체 인원으로 나누었다.",
        ),
        mark(
          `가에서 나로 옮기면 가의 물은 ${m(moved)}리터 줄고 나의 물은 그만큼 늘어 두 몫은 ${pair(forward)}이다. 반대로 옮기면 두 몫은 ${pair(back)}이다.`,
          "한 이동 방향에서 두 모둠의 새로운 물의 양을 구했다.",
          "각 방향에서 한 사람당 변하는 몫을 처음 몫에 더하거나 뺀다.",
          "한쪽에서 준 양만큼 다른 쪽에 더해야 함을 빠뜨렸다.",
        ),
        mark(
          `${comparison} 그러므로 ${choices[best]}의 더 적은 몫 ${m(h(Math.min(ga, na)))}리터가 가장 크다.`,
          "일 리터 이상인 몫이 있는 경우를 제외했다.",
          "가능한 경우의 작은 몫을 하나씩 표시해 가장 큰 표시를 고른다.",
          "두 몫 중 더 큰 몫을 비교하여 방법을 골랐다.",
        ),
        `이때 가와 나는 ${pair([ga, na])}씩 받는다. 물을 옮기지 않거나 두 방향 중 한 곳으로 한 번 옮기는 경우를 모두 살폈다.`,
      );
    },
    check([a, x, b, y, moved]) {
      const valid = [0, u(moved), -u(moved)]
        .map((k, i) => ({
          i,
          ga: (u(x) - k) / a,
          na: (sum([u(x), u(y)]) - (u(x) - k)) / b,
        }))
        .filter(({ ga, na }) => ga < 100 && na < 100);
      const { i, ga, na } = valid.reduce((best, value) =>
        Math.min(value.ga, value.na) > Math.min(best.ga, best.na)
          ? value
          : best,
      );
      const labels = [
        "옮기지 않는다",
        "가에서 나로 옮긴다",
        "나에서 가로 옮긴다",
      ];
      return proof(
        `${labels[i]}. 가 ${m(h(ga))}리터, 나 ${m(h(na))}리터`,
        [m(h(u(x) / a)), m(h(u(y) / b))],
        m(moved),
        m(h(Math.min(ga, na))),
      );
    },
  }),
];
