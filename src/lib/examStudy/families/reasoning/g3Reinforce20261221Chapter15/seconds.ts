import {
  add,
  div,
  duration,
  family,
  mark,
  mul,
  n,
  only,
  prerequisite as p,
  range,
  requireCondition,
  seconds,
  sub,
} from "./shared";

export const secondFamilies = [
  family({
    key: "working-time-and-paused-time",
    lesson: 4,
    difficulty: "심화하",
    title: "멈춰 있던 초를 따로 떼는 녹음",
    insight:
      "진행분과 멈춘 때를 구별해 초 단위로 모으고 각각을 분과 초로 다시 묶는다.",
    prerequisites: [p.add, p.subtract],
    prompt:
      "녹음 버튼을 누른 때부터 마칠 때까지 모두 $@$분 $@$초가 지났다. 그동안 녹음을 정확히 두 번 멈췄고, 멈춘 시간은 각각 $@$초와 $@$초이다. 이 기기는 멈춘 동안에는 녹음하지 않는다. 녹음한 시간과 멈춘 시간의 합을 각각 몇 분 몇 초로 쓰고 설명하시오.",
    editions: [
      [3, 15, 27, 38],
      [3, 8, 36, 47],
      [4, 3, 55, 31],
      [3, 41, 34, 27],
    ],
    answer: ([live, stopped]) =>
      `녹음 ${duration(live)}, 멈춤 ${duration(stopped)}`,
    explain([m, s, a, b]) {
      const total = 60 * m + s,
        stopped = a + b,
        live = total - stopped;
      return [
        [live, stopped],
        mark(
          `한 분이 ${seconds(60)}이므로 지난 시간의 분 부분은 ${mul(m, 60)}이고, 초 부분을 합한 시간은 ${add(m * 60, s)}, 곧 ${seconds(total)}이다.`,
          "전체의 분 몫을 초로 바꾸었다.",
          "몇 분 몇 초에서 멈춘 시간을 차례로 빼도 된다.",
          "한 분을 백 초로 보았다.",
        ),
        mark(
          `멈춘 때끼리 더하면 ${add(a, b)}, 곧 ${seconds(stopped)}이다. ${seconds(60)}를 한 묶음으로 떼면 ${sub(stopped, 60)}이 남으므로 멈춘 시간은 ${duration(stopped)}이다.`,
          "두 멈춤의 초를 더했다.",
          "첫 멈춤에 얼마를 보태면 한 분인지 세고 남은 몫을 구해도 된다.",
          "멈춘 것 중 긴 시간만 골랐다.",
        ),
        mark(
          `지나간 시간에는 멈춤도 들어 있으므로 실제 녹음 시간은 ${sub(total, stopped)}, 곧 ${seconds(live)}이다. ${seconds(60)}씩 ${n(Math.floor(live / 60))}묶음이 들어가고 ${sub(live, Math.floor(live / 60) * 60)}초가 남아 ${duration(live)}이다.`,
          "전체에서 멈춘 시간을 뺐다.",
          "실제 녹음 시간과 멈춘 시간을 더하여 전체와 맞는지 확인해도 된다.",
          "멈춘 시간까지 녹음 시간으로 셌다.",
        ),
      ];
    },
    solve([m, s, a, b]) {
      const live = 60 * m + s - a - b;
      requireCondition(live > 0 && a + b >= 60 && a + b < 120);
      return [
        [live, a + b],
        [[seconds(60 * m + s)], [duration(a + b)], [duration(live)]],
      ];
    },
  }),
  family({
    key: "one-minute-clips-from-tails",
    lesson: 4,
    difficulty: "심화하",
    title: "두 음원의 남은 초가 만드는 한 분",
    insight:
      "온 일 분 부분을 먼저 보존하고 따로 남던 초를 이어 온 일 분을 더 만들 수 있는지 판단한다.",
    prerequisites: [p.add, p.subtract],
    prompt:
      "소리 가는 $@$초, 소리 나는 $@$초 길이이다. 온 $1$분짜리 파일만 따로 보관하고 각 소리의 남은 부분은 지운다. 두 소리를 따로 보관하는 경우와 두 소리를 이어 붙인 다음 같은 방법으로 보관하는 경우를 비교하시오. 보관할 파일 수는 몇 개 늘고 이어 붙였을 때 마지막에 몇 초가 남는지 설명하시오.",
    editions: [
      [95, 93],
      [112, 146],
      [133, 111],
      [109, 108],
    ],
    answer: ([extra, left]) => `${n(extra)}개 늘고 ${seconds(left)} 남음`,
    explain([a, b]) {
      const qa = Math.floor(a / 60),
        qb = Math.floor(b / 60),
        ra = a % 60,
        rb = b % 60,
        sum = ra + rb;
      return [
        [1, sum - 60],
        mark(
          `온 한 분은 ${seconds(60)}이다. 가에서는 ${mul(60, qa)}만큼 ${n(qa)}파일을 만들고 ${sub(a, qa * 60)}초가, 나에서는 ${mul(60, qb)}만큼 ${n(qb)}파일을 만들고 ${sub(b, qb * 60)}초가 남는다.`,
          "한 소리에서 온 일 분 파일의 수와 나머지를 구했다.",
          "두 소리 각각에 육십 초를 묶어 표시해도 된다.",
          "남은 초도 일 분 파일 하나로 보관했다.",
        ),
        mark(
          `이어 붙이면 온 일 분 부분은 그대로 보관할 수 있고 남은 부분도 합하여 쓸 수 있다. 합쳐 쓸 수 있는 부분은 ${add(ra, rb)}, 곧 ${seconds(sum)}이다.`,
          "각 소리의 남은 초를 더했다.",
          "이어 붙인 전체에서 따로 보관할 수 있던 일 분 몫을 먼저 빼도 된다.",
          "온 일 분 몫을 더하고 남은 초들은 이전처럼 버렸다.",
        ),
        mark(
          `이 합은 한 분보다 길고 두 분보다는 짧다. 한 분을 떼면 보관할 파일은 딱 하나 늘고 ${sub(sum, 60)}, 곧 ${seconds(sum - 60)}가 남는다.`,
          "남은 부분을 합쳐 파일 하나를 더 만들 수 있음을 밝혔다.",
          "이어 붙이기 전후의 전체 파일 수를 각각 구해 차를 내도 된다.",
          "남은 부분 각각에서 일 분 파일이 하나씩 늘었다고 했다.",
        ),
      ];
    },
    solve([a, b]) {
      const combined = a + b;
      const increase =
        Math.floor(combined / 60) - Math.floor(a / 60) - Math.floor(b / 60);
      requireCondition(increase === 1 && combined % 60 > 0);
      return [
        [increase, combined % 60],
        [
          [sub(a, a - (a % 60)), sub(b, b - (b % 60))],
          [seconds((a % 60) + (b % 60))],
          [seconds(combined % 60)],
        ],
      ];
    },
  }),
  family({
    key: "two-delayed-minute-labels",
    lesson: 4,
    difficulty: "심화중",
    title: "나중에 켠 시계의 온 분 표시",
    insight:
      "두 표시의 끝을 같은 출발 기준으로 옮기고 함께 성립하는 초의 범위만 남긴다.",
    prerequisites: [p.add, p.subtract],
    prompt:
      "두 초시계는 시작할 때 $0$을 표시하고 $60$초가 다 지날 때마다 표시된 분의 수만 하나 늘어난다. 가를 먼저 켜고 정확히 $@$초 뒤 나를 켰다. 같은 순간 두 기기를 보니 가는 $@$분, 나는 $@$분을 표시했다. 가를 켠 뒤 그 순간까지 지났을 수 있는 가장 짧은 시간과 가장 긴 시간을 몇 분 몇 초로 쓰고 설명하시오. 지난 시간은 온 초 단위이다.",
    editions: [
      [35, 2, 1],
      [81, 3, 2],
      [22, 1, 0],
      [73, 2, 1],
    ],
    answer: ([low, high]) =>
      `가장 짧게 ${duration(low)}, 가장 길게 ${duration(high)}`,
    explain([delay, a, b]) {
      const aLow = 60 * a,
        aHigh = 60 * (a + 1) - 1,
        bLow = 60 * b,
        bHigh = 60 * (b + 1) - 1;
      const low = Math.max(aLow, bLow + delay),
        high = Math.min(aHigh, bHigh + delay);
      return [
        [low, high],
        mark(
          `가가 표시한 온 분은 ${mul(a, 60)}초부터 나타난다. 다음 분으로 바뀌는 때는 ${mul(a + 1, 60)}초이므로 바로 전까지인 ${sub(aHigh + 1, 1)}초가 마지막이다. 가만 보면 ${seconds(aLow)}부터 ${seconds(aHigh)}까지이다.`,
          "가의 표시가 처음 나타나는 초를 구했다.",
          "가에 표시된 분을 바탕으로 나머지가 영 초부터 쉰아홉 초임을 써도 된다.",
          "다음 분으로 바뀐 순간도 포함했다.",
        ),
        mark(
          `나의 표시로는 나를 켜고 ${mul(b, 60)}초부터 다음 분 바로 전인 ${sub(60 * (b + 1), 1)}초까지이다. 가를 켰을 때부터 세려면 먼저 지나간 초를 양쪽에 더한다. ${add(bLow, delay)}와 ${add(bHigh, delay)}이므로 나의 조건은 ${seconds(bLow + delay)}부터 ${seconds(bHigh + delay)}까지이다.`,
          "나의 시간을 가의 출발 기준으로 옮기기 위해 더했다.",
          "가가 켜진 뒤 나의 표시가 바뀌는 순간을 순서대로 써도 된다.",
          "나의 시작이 늦었다는 이유로 가 기준 시간에서 늦은 분량을 또 뺐다.",
        ),
        mark(
          `두 표시를 모두 만족하는 곳은 두 범위가 겹치는 ${seconds(low)}부터 ${seconds(high)}까지이다. 가장 짧은 쪽은 ${mul(Math.floor(low / 60), 60)}초와 남은 ${sub(low, low - (low % 60))}초이고, 가장 긴 쪽은 ${mul(Math.floor(high / 60), 60)}초와 남은 ${sub(high, high - (high % 60))}초이다. 따라서 양 끝은 ${duration(low)}와 ${duration(high)}이다.`,
          "두 범위가 겹치는 곳에서 한쪽 끝을 구했다.",
          "두 시계 표시를 초마다 맞춰 보며 처음과 마지막을 찾는 방법도 된다.",
          "두 범위 모두에 들지 않는 초까지 포함했다.",
        ),
      ];
    },
    solve([delay, a, b]) {
      const candidates = range(delay, 60 * (a + 1)).filter(
        (elapsed) =>
          Math.floor(elapsed / 60) === a &&
          Math.floor((elapsed - delay) / 60) === b,
      );
      requireCondition(candidates.length > 1);
      const low = candidates[0],
        high = candidates[candidates.length - 1];
      return [
        [low, high],
        [
          [seconds(a * 60), seconds(a * 60 + 59)],
          [seconds(delay + b * 60), seconds(delay + b * 60 + 59)],
          [duration(low), duration(high)],
        ],
      ];
    },
  }),
  family({
    key: "hidden-seconds-between-photos",
    lesson: 4,
    difficulty: "심화중",
    title: "사진 장수로 메우는 가려진 초의 기록",
    insight:
      "시작 순간 사진도 포함된 기록의 장수와 흐른 초의 차이를 이용해 가려진 구간의 양 끝을 복원한다.",
    prerequisites: [p.add, p.subtract],
    prompt:
      "관찰 장치가 시작 순간부터 매초 사진을 한 장 찍었고 끝나는 순간 사진도 찍었다. 시작부터 끝까지 $@$분 $@$초가 걸렸다. 찍힌 사진 중 처음 $@$장과 마지막 $@$장은 물체가 보였고, 그 사이 사진은 모두 물체가 가려져 보이지 않았다. 가려진 사진은 몇 장이며 처음과 마지막 가려진 사진은 시작 뒤 각각 몇 분 몇 초에 찍혔는지 구하고 설명하시오.",
    editions: [
      [2, 12, 47, 41],
      [2, 27, 63, 29],
      [1, 52, 33, 27],
      [2, 5, 69, 24],
    ],
    answer: ([count, first, last]) =>
      `${n(count)}장, 처음 ${duration(first)}, 마지막 ${duration(last)}`,
    explain([m, s, before, after]) {
      const time = 60 * m + s,
        photos = time + 1,
        missing = photos - before - after,
        last = time - after;
      return [
        [missing, before, last],
        mark(
          `시간을 초로 바꾸면 ${mul(m, 60)}과 ${add(60 * m, s)}에 따라 ${seconds(time)}이다. 시작 순간에도 한 장 찍었으므로 끝나는 때까지는 ${add(time, 1)}장이다.`,
          "흐른 시간을 초로 바꾸거나 시작 사진을 따로 세었다.",
          "시작을 영 초로 두고 마지막 초까지 세면 된다.",
          "흐른 시간의 초 수를 사진 장수와 같다고 했다.",
        ),
        mark(
          `물체가 보이는 사진은 처음과 끝에 따로 있고 겹치지 않는다. 보이는 사진은 ${add(before, after)}장이다. 이들을 전체에서 빼면 가려진 사진은 ${sub(photos, before + after)}장이다.`,
          "처음과 끝의 보이는 사진 수를 합했다.",
          "처음과 끝 사진 수를 전체에서 각각 빼도 된다.",
          "보이는 사진 중 한쪽만 뺐다.",
        ),
        mark(
          `처음 ${n(before)}장이 영 초에 시작하므로 마지막으로 보인 사진은 ${sub(before, 1)}초이고 다음 ${seconds(before)} 사진부터 가려졌다. 끝 사진에서 마지막에 보인 사진 수만큼 되짚으면 ${sub(time, after)}초에 마지막 가려진 사진이 있다. 육십 초씩 묶어 각각 ${duration(before)}와 ${duration(last)}이다.`,
          "가려진 사진이 시작하거나 끝날 때의 초 수를 구했다.",
          "첫 가려진 사진에 그 뒤 가려진 사진 수만큼 초를 더해 마지막을 구해도 된다.",
          "가려진 사진 수 전체를 처음 가려진 시각에 더했다.",
        ),
      ];
    },
    solve([m, s, before, after]) {
      const time = 60 * m + s;
      const hidden = range(0, time).slice(before, time + 1 - after);
      requireCondition(hidden.length > 1 && before > 0 && after > 0);
      return [
        [hidden.length, hidden[0], hidden[hidden.length - 1]],
        [
          [seconds(time)],
          [sub(time + 1, before + after)],
          [duration(hidden[0]), duration(hidden[hidden.length - 1])],
        ],
      ];
    },
  }),
  family({
    key: "whole-minute-meets-offset-click",
    lesson: 4,
    difficulty: "심화상",
    title: "정각 초 눈금과 딱 맞는 첫 효과음",
    insight:
      "온 분 후보를 범위로 좁힌 뒤 시작 클릭부터 같은 간격씩 갈 수 있는지 차례로 확인한다.",
    prerequisites: [p.subtract, p.groups],
    prompt:
      "초시계를 켜고 $@$초가 지난 때 첫 효과음이 나고, 그 뒤로 $@$초마다 효과음이 한 번씩 난다. 켠 뒤 $@$초가 되는 순간을 포함해 그때부터 $@$초가 되는 순간까지를 살핀다. 그 범위에서 초시계의 초 부분이 $0$이 되는 순간과 효과음이 나는 순간이 처음 겹치는 것은 켠 뒤 몇 분 몇 초인지, 그때 효과음은 몇 번째인지 설명하시오.",
    editions: [
      [12, 24, 65, 385],
      [6, 18, 70, 365],
      [10, 25, 65, 390],
      [14, 22, 140, 430],
    ],
    answer: ([time, number]) => `${duration(time)}, ${n(number)}번째`,
    explain([offset, period, lower, upper]) {
      const candidates = range(
        Math.ceil(lower / 60),
        Math.floor(upper / 60),
      ).map((m) => 60 * m);
      const when = candidates.find(
        (x) => x >= offset && (x - offset) % period === 0,
      )!;
      const tested = candidates.filter((x) => x <= when);
      const gaps = (when - offset) / period;
      return [
        [when, gaps + 1],
        mark(
          `초 부분이 영인 때는 켠 뒤 육십 초씩 온전히 지난 때이다. 주어진 범위에서 가능한 때는 ${candidates.map((x) => mul(x / 60, 60)).join(", ")}이므로 ${candidates.map(seconds).join(", ")}이다.`,
          "범위 안 온 분 후보를 둘 이상 찾았다.",
          "일 분씩 더해 범위에 들어오고 나가는 때를 확인해도 된다.",
          "초 부분이 영인 때를 십 초 단위로 잡았다.",
        ),
        mark(
          `첫 효과음부터 온 분 후보까지의 차를 효과음 간격으로 꼭 나눌 수 있어야 한다. 차례로 ${tested
            .map((x) => {
              const elapsed = x - offset,
                q = Math.floor(elapsed / period),
                r = elapsed % period;
              return `${seconds(x)}에는 ${sub(x, offset)}이고 ${mul(q, period)} 뒤에 ${sub(elapsed, q * period)}초가 남아 ${r ? "맞지 않는다" : "맞는다"}`;
            })
            .join(
              ". ",
            )}. 따라서 처음 겹치는 때는 ${seconds(when)}, 곧 ${duration(when)}이다.`,
          "효과음의 후보에서 첫 효과음까지의 차를 구했다.",
          "첫 효과음에 간격씩 반복하여 더한 때들을 온 분 후보와 대조해도 된다.",
          "초시계를 켜자마자 첫 효과음이 난 것으로 셌다.",
        ),
        mark(
          `첫 효과음부터 그때까지 간격은 ${div(when - offset, period)}개이다. 간격보다 효과음의 횟수는 처음 한 번만큼 많으므로 ${add(gaps, 1)}에 따라 ${n(gaps + 1)}번째이다.`,
          "간격 수에 첫 효과음도 더해 세어야 함을 밝혔다.",
          "첫 효과음부터 한 번씩 번호를 붙여 세어도 된다.",
          "간격 수를 효과음 번호로 그대로 썼다.",
        ),
      ];
    },
    solve([offset, period, lower, upper]) {
      const clicks = range(0, Math.floor((upper - offset) / period)).map(
        (i) => ({ time: offset + period * i, number: i + 1 }),
      );
      const [{ time, number }] = clicks.filter(
        ({ time }) => time >= lower && time % 60 === 0,
      );
      requireCondition(time > Math.ceil(lower / 60) * 60);
      return [
        [time, number],
        [
          [seconds(Math.ceil(lower / 60) * 60)],
          [duration(time)],
          [div(time - offset, period)],
        ],
      ];
    },
  }),
  family({
    key: "extra-laps-across-two-legs",
    lesson: 4,
    difficulty: "심화상",
    title: "두 구간에 나누어 들어간 온 바퀴",
    insight:
      "세 초 눈금에서 가장 짧은 두 간격을 구하고 전체에서 남는 온 바퀴를 구간별 상하한으로 배분한다.",
    prerequisites: [p.subtract, p.groups],
    prompt:
      "시계 방향으로 계속 움직이는 초침을 보고 출발, 중간 통과, 도착 때의 눈금을 적었더니 각각 $@$초, $@$초, $@$초였다. 출발부터 도착까지 $@$초가 걸렸다. 출발부터 중간까지는 $@$초보다 길고 도착까지의 나머지 시간은 $@$초 이상이었다. 출발부터 중간, 중간부터 도착에 걸린 시간을 각각 몇 분 몇 초로 구하고 설명하시오.",
    editions: [
      [52, 17, 8, 256, 95, 100],
      [44, 13, 41, 237, 81, 100],
      [48, 21, 7, 259, 100, 95],
      [36, 9, 42, 246, 102, 80],
    ],
    answer: ([first, last]) =>
      `출발부터 중간 ${duration(first)}, 중간부터 도착 ${duration(last)}`,
    explain([from, mid, to, total, lower, tailMin]) {
      const forward = (a: number, b: number) => (b >= a ? b - a : 60 - a + b);
      const a = forward(from, mid),
        b = forward(mid, to),
        extra = total - (a + b),
        turns = extra / 60;
      const rows = range(0, turns).map((t) => ({
        t,
        first: a + 60 * t,
        last: b + 60 * (turns - t),
      }));
      const { first, last } = only(
        rows.filter((row) => row.first > lower && row.last >= tailMin),
      );
      const movement = (start: number, end: number) =>
        end >= start
          ? sub(end, start)
          : `${sub(60, start)}초로 영 눈금에 가고 다시 ${seconds(end)}를 가는 ${add(60 - start, end)}`;
      return [
        [first, last],
        mark(
          `초침은 작은 눈금 하나를 일 초에 간다. 온 바퀴를 더 돌지 않고 다음 눈금까지 가는 시간은 출발부터 중간이 ${movement(from, mid)}, 곧 ${seconds(a)}이고 중간부터 도착은 ${movement(mid, to)}, 곧 ${seconds(b)}이다.`,
          "한 구간에서 정방향으로 이동하는 최소 초를 구했다.",
          "영 눈금을 지나는 구간은 시계의 눈금을 따라 하나씩 세어도 된다.",
          "영 눈금을 지날 때 눈금 수를 큰 수에서 작은 수로 그냥 뺐다.",
        ),
        mark(
          `가장 짧은 두 시간을 합하면 ${add(a, b)}이다. 실제로 더 지난 시간은 ${sub(total, a + b)}초이다. 더 간 부분은 온 바퀴뿐이고 한 바퀴에 육십 초가 들므로 ${div(extra, 60)}바퀴를 두 구간에 나누어 넣는다.`,
          "전체에서 두 최소 시간의 합을 뺐다.",
          "각 구간의 최소값부터 육십 초씩 더하여 합이 맞는 경우를 모아도 된다.",
          "남은 시간을 두 구간에 무조건 똑같이 나누었다.",
        ),
        mark(
          `앞 구간에 넣는 온 바퀴 수를 작은 수부터 모두 따져 뒤에는 나머지를 넣는다. ${rows.map(({ t }) => `${n(t)}바퀴면 앞은 ${mul(t, 60)}을 더한 ${add(a, t * 60)}초, 뒤는 ${mul(turns - t, 60)}을 더한 ${add(b, (turns - t) * 60)}초`).join(", ")}이다. 앞이 ${seconds(lower)}보다 길고 뒤가 ${seconds(tailMin)} 이상인 것은 ${seconds(first)}와 ${seconds(last)}뿐이다. 육십 초씩 묶으면 ${duration(first)}와 ${duration(last)}이다.`,
          "앞 또는 뒤 시간의 한도를 적용해 후보를 가렸다.",
          "각 한도에서 가능한 온 바퀴 수를 먼저 구하고 두 바퀴 수의 합을 맞춰도 된다.",
          "두 시간의 합만 맞추고 구간별 조건을 가리지 않았다.",
        ),
      ];
    },
    solve([from, mid, to, total, lower, tailMin]) {
      const first = only(
        range(lower + 1, total - tailMin).filter(
          (x) => (from + x) % 60 === mid && (mid + total - x) % 60 === to,
        ),
      );
      const a = (mid + 60 - from) % 60,
        b = (to + 60 - mid) % 60;
      requireCondition(
        (total - a - b) % 60 === 0 && total - a - b >= 120 && lower >= a,
      );
      return [
        [first, total - first],
        [
          [seconds(a), seconds(b)],
          [div(total - a - b, 60)],
          [duration(first), duration(total - first)],
        ],
      ];
    },
  }),
];
