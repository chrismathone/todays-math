import {
  add,
  duration,
  family,
  hours,
  mark,
  mul,
  n,
  names,
  only,
  prerequisite as p,
  range,
  requireCondition,
  seconds,
  sub,
} from "./shared";

const secs = (m: number, s: number) => 60 * m + s;
const asSeconds = (m: number, s: number) =>
  `${mul(m, 60)}에 ${seconds(s)}를 더한 ${add(m * 60, s)}초`;
const carries = (a: number, b: number) => {
  const mins = Math.floor(a / 60) + Math.floor(b / 60),
    rest = (a % 60) + (b % 60);
  return `분의 합은 ${add(Math.floor(a / 60), Math.floor(b / 60))}, 초의 합은 ${add(a % 60, b % 60)}이다. ${seconds(60)}를 ${n(Math.floor(rest / 60))}분만큼 올리면 분의 수는 ${add(mins, Math.floor(rest / 60))}, 초의 수는 ${sub(rest, rest - (rest % 60))}이다.`;
};

export const additionFamilies = [
  family({
    key: "start-lag-versus-shorter-route",
    lesson: 5,
    difficulty: "심화하",
    title: "늦게 출발하는 관람 안내",
    insight:
      "출발을 기다린 시간까지 같은 기준에서 더해 먼저 도착하는 사람을 판단한다.",
    prerequisites: [p.seconds, p.subtract],
    prompt:
      "같은 곳을 출발하는 두 안내팀이 있다. 가 팀은 먼저 출발하여 $@$분 $@$초 동안 걷는다. 나 팀은 가 팀보다 $@$초 늦게 출발하지만 $@$분 $@$초만 걸으면 도착한다. 가 팀이 출발한 때를 기준으로 나 팀이 도착할 때까지의 시간과 누가 몇 초 먼저 도착하는지 설명하시오.",
    editions: [
      [3, 20, 43, 2, 45],
      [4, 4, 37, 3, 21],
      [2, 59, 28, 2, 43],
      [3, 15, 39, 2, 22],
    ],
    answer: ([b, aFirst, gap]) =>
      `나 팀이 도착하기까지 ${duration(b)}, ${aFirst ? "가" : "나"} 팀이 ${seconds(gap)} 먼저 도착`,
    explain([am, as, lag, bm, bs]) {
      const a = secs(am, as),
        walk = secs(bm, bs),
        b = walk + lag;
      return [
        [b, Number(a < b), Math.abs(a - b)],
        mark(
          `도착을 비교하는 출발점은 가 팀이 떠난 때이다. 가 팀이 도착할 때까지는 기다리지 않았으므로 걸은 ${duration(a)}가 그대로 걸린다. 나 팀은 걷기 전에 ${seconds(lag)}를 기다린다.`,
          "두 팀의 기록을 같은 출발 시점부터 비교해야 함을 밝혔다.",
          "가 팀이 떠난 순간을 영 초로 하여 표시해도 된다.",
          "걷는 시간끼리만 비교해 바로 도착 순서를 정했다.",
        ),
        mark(
          `나 팀이 도착할 때까지는 기다린 시간과 걸은 시간을 합한다. ${carries(walk, lag)} 따라서 ${duration(b)}에 도착한다.`,
          "나 팀의 걷는 시간에 출발 차를 더했다.",
          "분을 먼저 초로 바꾸고 그 합을 다시 분과 초로 나타내도 된다.",
          "늦게 출발했으므로 기다린 시간을 걷는 시간에서 뺐다.",
        ),
        mark(
          `같은 시점부터 모두 초로 바꾸면 가는 ${asSeconds(am, as)}이고 나는 걷는 ${asSeconds(bm, bs)}에 기다림을 보탠 ${add(walk, lag)}초이다. 더 짧은 ${a < b ? "가" : "나"} 팀이 먼저 도착한다. 차는 ${sub(Math.max(a, b), Math.min(a, b))}이므로 ${seconds(Math.abs(a - b))} 먼저이다.`,
          "먼저 도착한 팀 또는 두 도착의 차를 바르게 구했다.",
          "분이 같으면 초를 비교하고, 다르면 분을 풀어 차를 구해도 된다.",
          "늦게 출발한 팀은 반드시 늦게 도착한다고 보았다.",
        ),
      ];
    },
    solve([am, as, lag, bm, bs]) {
      const a = 60 * am + as,
        b = 60 * bm + bs + lag;
      requireCondition(lag > 0 && a !== b);
      return [
        [b, Number(a < b), Math.abs(a - b)],
        [[duration(a)], [duration(b)], [seconds(Math.abs(a - b))]],
      ];
    },
  }),
  family({
    key: "one-paused-transition-for-two-steps",
    lesson: 5,
    difficulty: "심화하",
    title: "같은 기다림을 두 번 적은 관찰표",
    insight:
      "이어지는 두 기록의 끝과 처음에 들어간 동일한 기다림을 하나로 정리한 뒤 전체 시간을 구한다.",
    prerequisites: [p.seconds, p.add],
    prompt:
      "한 관찰을 마치고 장치를 준비한 뒤 이어서 둘째 관찰을 한다. 첫째 관찰지는 관찰 $@$분 $@$초와 그 뒤 장치 준비 $@$초를 적었다. 둘째 관찰지는 바로 그 장치 준비 $@$초와 그 뒤 관찰 $@$분 $@$초를 적었다. 두 장치 준비 표시는 같은 한 번의 일이다. 첫째 관찰을 시작한 때부터 둘째 관찰을 끝낸 때까지 걸린 시간과, 두 관찰지의 시간을 각각 합한 뒤 더하면 실제보다 몇 초 길어지는지 설명하시오.",
    editions: [
      [2, 41, 29, 29, 3, 38],
      [4, 38, 35, 35, 2, 47],
      [3, 56, 18, 18, 2, 55],
      [2, 48, 37, 37, 4, 26],
    ],
    answer: ([total, extra]) =>
      `${duration(total)}, ${seconds(extra)} 더 길어짐`,
    explain([am, as, prep, repeat, bm, bs]) {
      const a = secs(am, as),
        b = secs(bm, bs),
        total = a + prep + b;
      return [
        [total, prep],
        mark(
          `실제로 일어난 순서는 첫째 관찰, 장치 준비 한 번, 둘째 관찰이다. 관찰에 걸린 시간은 각각 ${duration(a)}와 ${duration(b)}이며 그 사이에 ${seconds(prep)}가 한 번 들어간다.`,
          "실제로 장치를 준비한 횟수를 바르게 밝혔다.",
          "한 줄에 첫째 관찰과 둘째 관찰을 써서 그 사이에 준비를 표시해도 된다.",
          "관찰지 두 장에 적혔으므로 장치 준비도 두 번 했다고 보았다.",
        ),
        mark(
          `세 시간에서 분의 합은 ${add(am, bm)}, 초의 합은 ${add(as, prep, bs)}이다. ${seconds(60)}씩 ${n(Math.floor((as + prep + bs) / 60))}묶음을 분에 올리면 ${add(am + bm, Math.floor((as + prep + bs) / 60))}분이고, 그 몫을 초에서 뺀 ${sub(as + prep + bs, as + prep + bs - (total % 60))}초가 남는다. 실제로 걸린 시간은 ${duration(total)}이다.`,
          "실제 세 구간의 분과 초를 각각 모았다.",
          "각 시간을 초로 바꾸어 합하고 육십 초씩 묶어도 된다.",
          "초의 합이 육십 이상인데도 분으로 바꾸지 않았다.",
        ),
        mark(
          `관찰지의 시간을 그대로 더하면 사이의 준비가 한 번 더 들어간다. 실제보다 더해지는 양은 그 중복 하나인 ${seconds(repeat)}이다.`,
          "준비 하나가 중복된다고 설명했다.",
          "두 관찰지의 합과 실제 시간을 각각 구해서 차를 내도 된다.",
          "실제보다 길어진 시간을 관찰 시간에서 찾았다.",
        ),
      ];
    },
    solve([am, as, prep, repeat, bm, bs]) {
      requireCondition(prep === repeat && prep > 0);
      const sumOfCards = 60 * am + as + prep + (60 * bm + bs + repeat);
      return [
        [sumOfCards - repeat, repeat],
        [
          [duration(60 * am + as), duration(60 * bm + bs)],
          [duration(sumOfCards - repeat)],
          [seconds(repeat)],
        ],
      ];
    },
  }),
  family({
    key: "same-finish-from-two-programs",
    lesson: 5,
    difficulty: "심화중",
    title: "서로 다른 준비 뒤 같은 때 끝나는 방송",
    insight:
      "준비에 더 걸리는 시간만큼 본 방송은 짧아야 함을 이용해 여러 방송 짝에서 같은 총시간을 찾는다.",
    prerequisites: [p.seconds, p.subtract],
    prompt:
      "두 교실에서 같은 순간부터 방송을 준비하고, 각 교실은 준비가 끝나면 바로 방송한다. 가 교실은 준비에 $@$초가 걸리고 방송은 $@$분 $@$초, $@$분 $@$초, $@$분 $@$초 중 하나이다. 나 교실은 준비에 $@$초가 걸리고 방송은 $@$분 $@$초, $@$분 $@$초 중 하나이다. 두 방송이 같은 순간 끝나는 두 방송 길이의 짝과 준비부터 걸린 시간을 구하고 설명하시오.",
    editions: [
      [25, 2, 42, 3, 15, 3, 31, 37, 3, 3, 3, 5],
      [38, 2, 33, 2, 49, 3, 8, 24, 2, 58, 3, 3],
      [21, 3, 28, 3, 43, 3, 56, 40, 3, 9, 3, 32],
      [34, 2, 52, 3, 15, 3, 42, 49, 2, 49, 3, 27],
    ],
    answer: ([a, b, total]) =>
      `가 방송 ${duration(a)}, 나 방송 ${duration(b)}, 준비부터 ${duration(total)}`,
    explain([pa, m1, s1, m2, s2, m3, s3, pb, m4, s4, m5, s5]) {
      const aOptions = [secs(m1, s1), secs(m2, s2), secs(m3, s3)],
        bOptions = [secs(m4, s4), secs(m5, s5)];
      const [a, b] = only(
        aOptions.flatMap((x) =>
          bOptions.filter((y) => x + pa === y + pb).map((y) => [x, y]),
        ),
      );
      return [
        [a, b, a + pa],
        mark(
          `출발은 같고 끝도 같아야 하므로 준비와 방송의 합이 두 교실에서 같아야 한다. 준비가 더 긴 ${pa > pb ? "가" : "나"} 교실은 방송이 ${sub(Math.max(pa, pb), Math.min(pa, pb))}초만큼 짧아야 한다.`,
          "준비와 방송의 합이 두 곳에서 같아야 함을 밝혔다.",
          "두 교실의 모든 총시간을 따로 구한 뒤 공통값을 찾아도 된다.",
          "두 방송의 길이가 서로 같아야 한다고 했다.",
        ),
        mark(
          `두 교실의 방송 시간을 초로 통일한다. 가는 ${asSeconds(m1, s1)}, ${asSeconds(m2, s2)}, ${asSeconds(m3, s3)}이고 나는 ${asSeconds(m4, s4)}, ${asSeconds(m5, s5)}이다. 나의 방송에 준비 차만큼을 ${pb > pa ? "더하면" : "빼면"} 가의 방송이 되어야 한다. 나의 후보에서 차를 적용하면 각각 ${bOptions.map((x) => (pb > pa ? add(x, pb - pa) : sub(x, pa - pb))).join(", ")}이므로 가의 목록과 맞는 길이는 ${seconds(a)}뿐이다. 이때 나는 ${seconds(b)}이다.`,
          "방송 길이 후보에 알맞은 방향으로 준비의 차를 반영했다.",
          "나의 준비와 방송을 두 가지 모두 합한 뒤 가의 합과 대조해도 된다.",
          "준비가 더 긴 교실에 더 긴 방송을 짝지었다.",
        ),
        mark(
          `고른 짝에 각 준비 시간을 더하면 ${add(a, pa)}와 ${add(b, pb)}로 같다. 온 분으로 묶으면 준비부터 ${duration(a + pa)}가 걸린다.`,
          "어느 한 교실의 준비와 고른 방송을 더했다.",
          "시간의 분은 분끼리, 초는 초끼리 더한 뒤 육십 초를 분으로 바꾸어도 된다.",
          "방송만 센 시간을 준비부터 걸린 시간으로 썼다.",
        ),
      ];
    },
    solve([pa, m1, s1, m2, s2, m3, s3, pb, m4, s4, m5, s5]) {
      const a = [secs(m1, s1), secs(m2, s2), secs(m3, s3)],
        b = [secs(m4, s4), secs(m5, s5)];
      const total = only(
        a.map((x) => x + pa).filter((x) => b.some((y) => y + pb === x)),
      );
      return [
        [total - pa, total - pb, total],
        [
          [sub(Math.max(pa, pb), Math.min(pa, pb))],
          [seconds(total - pa), seconds(total - pb)],
          [duration(total)],
        ],
      ];
    },
  }),
  family({
    key: "equal-checks-under-two-time-limits",
    lesson: 5,
    difficulty: "심화중",
    title: "같은 점검 시간을 정하는 두 마감",
    insight:
      "첫 마감에는 점검이 한 번, 전체 마감에는 두 번 들어감을 반영해 허용 범위의 작은 끝을 고른다.",
    prerequisites: [p.convert, p.subtract, p.split],
    prompt:
      "나누어진 작업 두 개를 차례대로 한다. 첫 작업에는 $@$분 $@$초, 둘째 작업에는 $@$분 $@$초가 걸린다. 각 작업 바로 뒤에 같은 길이의 점검을 하고 그 밖의 쉬는 시간은 없다. 시작부터 첫 점검이 끝나기까지는 $@$분 $@$초 이내, 둘째 점검까지 모두 끝나기까지는 $@$분 $@$초 이내여야 한다. 한 번의 점검에 가장 길게 쓸 수 있는 온 초 수와 그때 둘째 점검까지 걸리는 시간을 구하고 설명하시오.",
    editions: [
      [2, 42, 3, 18, 3, 14, 7, 21],
      [3, 26, 2, 51, 4, 14, 7, 39],
      [2, 57, 3, 46, 3, 51, 8, 12],
      [3, 39, 2, 32, 4, 20, 7, 37],
    ],
    answer: ([reserve, total]) =>
      `한 번에 ${seconds(reserve)}, 모두 ${duration(total)}`,
    explain([am, as, bm, bs, fm, fs, lm, ls]) {
      const a = secs(am, as),
        b = secs(bm, bs),
        first = secs(fm, fs),
        last = secs(lm, ls);
      const firstMax = first - a,
        pair = last - (a + b),
        lastMax = Math.floor(pair / 2),
        reserve = Math.min(firstMax, lastMax);
      return [
        [reserve, a + b + reserve * 2],
        mark(
          `첫 작업은 ${asSeconds(am, as)}이고 첫 마감은 ${asSeconds(fm, fs)}이다. 이 마감 전에는 점검 한 번만 하므로 ${sub(first, a)}에 따라 점검 한 번은 많아야 ${seconds(firstMax)}이다.`,
          "첫 마감에서는 점검 한 번을 고려했다.",
          "첫 작업 시간에 점검 시간을 더해 첫 마감과 맞는지 확인해도 된다.",
          "첫 마감에 두 번의 점검을 넣었다.",
        ),
        mark(
          `둘째 작업은 ${asSeconds(bm, bs)}이고 끝 마감은 ${asSeconds(lm, ls)}이다. 두 작업의 합 ${add(a, b)}를 빼면 ${sub(last, a + b)}초가 두 점검에 남는다. ${mul(lastMax, 2)}초는 들어가고 ${mul(lastMax + 1, 2)}초는 남는 시간을 넘는다. 따라서 이 마감에서 점검 한 번은 많아야 ${seconds(lastMax)}이다.`,
          "전체 마감에서 작업 시간 두 개의 합을 빼었다.",
          "점검 시간 후보를 두 번 더해 전체 마감 안에 들어오는지 보아도 된다.",
          "두 점검에 남는 시간을 한 번에 모두 썼다.",
        ),
        mark(
          `두 한도를 모두 지켜야 하므로 그중 작은 ${seconds(reserve)}가 가장 길다. 그때 ${mul(reserve, 2)}초가 두 점검에 걸리고 ${add(a, b, reserve * 2)}초 만에 모두 끝난다. 육십 초씩 묶으면 ${duration(a + b + reserve * 2)}이다.`,
          "두 한도를 비교하여 작은 쪽을 택했다.",
          "선택한 시간과 일 초 더 긴 시간을 두 마감에 각각 비교해도 된다.",
          "다른 마감에 맞는지 살피지 않고 큰 한도를 골랐다.",
        ),
      ];
    },
    solve([am, as, bm, bs, fm, fs, lm, ls]) {
      const a = secs(am, as),
        b = secs(bm, bs),
        first = secs(fm, fs),
        last = secs(lm, ls);
      const feasible = range(1, first).filter(
        (x) => a + x <= first && a + b + x + x <= last,
      );
      requireCondition(feasible.length > 0);
      const reserve = feasible[feasible.length - 1];
      return [
        [reserve, a + b + reserve * 2],
        [
          [seconds(first - a)],
          [seconds(Math.floor((last - a - b) / 2))],
          [duration(a + b + reserve * 2)],
        ],
      ];
    },
  }),
  family({
    key: "order-with-conditional-cleaning-and-deadlines",
    lesson: 5,
    difficulty: "심화상",
    title: "닦는 시간과 마감이 정하는 작업 순서",
    insight:
      "교체 비용이 생기는 방향과 두 마감에 따라 여섯 작업 순서를 빠짐없이 검사한다.",
    prerequisites: [p.seconds, p.convert],
    prompt:
      "기계 한 대로 가, 나, 다 세 작업을 한 번씩 이어서 한다. 걸리는 시간은 가 $@$분 $@$초, 나 $@$분 $@$초, 다 $@$분 $@$초이다. 가 작업 뒤에 나 또는 다를 하게 되면 가를 끝낸 직후 $@$초 동안 기계를 닦고 다음 것을 한다. 그 밖의 때에는 닦지 않는다. 시작 뒤 $@$분 $@$초 이내에 나가 끝나고, 세 작업을 모두 $@$분 $@$초 이내에 끝내야 한다. 조건에 맞는 순서를 모두 구하고 각각 모두 끝나는 데 걸리는 시간도 설명하시오.",
    editions: [
      [1, 26, 2, 17, 1, 38, 32, 2, 40, 5, 42],
      [2, 18, 1, 23, 2, 11, 33, 1, 45, 5, 57],
      [2, 45, 1, 36, 1, 18, 27, 3, 2, 5, 50],
      [1, 46, 1, 57, 2, 14, 29, 2, 19, 6, 4],
    ],
    answer: ([total, ...orders]) =>
      `${orders.map((order) => [Math.floor(order / 9), Math.floor(order / 3) % 3, order % 3].map((i) => names[i]).join(" → ")).join(" 또는 ")}, 모두 끝나기까지 ${duration(total)}`,
    explain([am, as, bm, bs, cm, cs, clean, nm, ns, tm, ts]) {
      const times = [secs(am, as), secs(bm, bs), secs(cm, cs)],
        total = times[0] + times[1] + times[2];
      const nLimit = secs(nm, ns),
        limit = secs(tm, ts);
      requireCondition(
        total <= limit && limit < total + clean && times[1] <= nLimit,
      );
      const bAfterC = times[1] + times[2] <= nLimit;
      return [
        [total, 15, ...(bAfterC ? [21] : [])],
        mark(
          `세 작업을 초로 나타내면 가는 ${asSeconds(am, as)}, 나는 ${asSeconds(bm, bs)}, 다는 ${asSeconds(cm, cs)}이다. 모두 더하면 ${add(...times)}초이다. 가가 끝에 없으면 청소가 한 번 생겨 ${add(total, clean)}초가 된다.`,
          "세 작업의 시간 합을 구했거나 청소가 생기는 때를 밝혔다.",
          "분과 초를 따로 합하여 작업 시간의 합을 구해도 된다.",
          "가가 맨 끝에서도 닦는 시간을 넣었다.",
        ),
        mark(
          `전체 마감은 ${asSeconds(tm, ts)}이다. 청소한 총시간은 마감을 넘고, 작업 시간의 합 ${seconds(total)}는 마감 이내이다. 따라서 가는 맨 끝이어야 하며 처음 두 작업은 나와 다 또는 다와 나이다.`,
          "전체 마감으로 가가 맨 끝이어야 함을 보였다.",
          "여섯 순서를 모두 적고 청소가 든 네 순서를 먼저 지워도 된다.",
          "청소 시간은 다른 작업과 함께 진행할 수 있다고 보았다.",
        ),
        mark(
          `나의 마감은 ${asSeconds(nm, ns)}이다. 나를 먼저 하면 ${seconds(times[1])}에 끝나므로 마감에 맞는다. 다를 먼저 하면 나는 ${add(times[2], times[1])}초에 끝나 ${bAfterC ? "마감에 맞는다" : "늦는다"}. 따라서 나 → 다 → 가${bAfterC ? "와 다 → 나 → 가가" : "만"} 가능하고 모두 끝날 때까지 ${duration(total)}가 걸린다.`,
          "나의 마감으로 두 남은 순서의 가능성을 판정했다.",
          "다의 시간을 나의 마감에서 빼고 그 안에 나 작업이 끝나는지 비교해도 된다.",
          "나의 소요 시간만 보아 순서와 상관없이 마감에 맞는다고 했다.",
        ),
      ];
    },
    solve([am, as, bm, bs, cm, cs, clean, nm, ns, tm, ts]) {
      const work = [secs(am, as), secs(bm, bs), secs(cm, cs)],
        due = secs(nm, ns),
        endLimit = secs(tm, ts);
      const schedules = [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ];
      const feasible = schedules.flatMap((order) => {
        let elapsed = 0,
          doneB = 0;
        order.forEach((job, index) => {
          elapsed += work[job];
          if (job === 1) doneB = elapsed;
          if (job === 0 && index < order.length - 1) elapsed += clean;
        });
        return elapsed <= endLimit && doneB <= due
          ? [{ order, end: elapsed }]
          : [];
      });
      requireCondition(feasible.length > 0);
      const end = feasible[0].end;
      requireCondition(feasible.every((schedule) => schedule.end === end));
      const sum = work.reduce((total, value) => total + value, 0);
      return [
        [
          end,
          ...feasible.map(
            ({ order }) => order[0] * 9 + order[1] * 3 + order[2],
          ),
        ],
        [[add(sum, clean)], [seconds(sum)], [duration(end)]],
      ];
    },
  }),
  family({
    key: "paired-time-savings-after-setup",
    lesson: 5,
    difficulty: "심화상",
    title: "한 번의 준비를 갚는 빠른 작업 짝",
    insight:
      "준비 시간의 고정 비용과 짝마다 줄어드는 시간을 분리하여 마감에 필요한 최소 짝 수를 찾는다.",
    prerequisites: [p.seconds, p.convert, p.subtract, p.groups],
    prompt:
      "작업 전체에 보통 $@$분 $@$초가 걸린다. 그중 가 방식과 나 방식의 작업이 $@$번씩 있으며, 각각 같은 수의 작업을 빠른 방식으로 바꿀 수 있다. 빠르게 바꾸면 가 작업 한 번에서 $@$초, 나 작업 한 번에서 $@$초가 줄어든다. 빠른 방식으로 하나라도 바꾸면 공통 준비에 $@$초가 한 번 더 걸린다. 전체가 $1$시간 이내가 되게 하려면 가와 나의 작업을 각각 최소 몇 번 바꾸어야 하는지, 그때 전체 시간을 시, 분, 초로 쓰고 설명하시오.",
    editions: [
      [60, 28, 5, 12, 18, 25],
      [60, 55, 5, 18, 14, 36],
      [61, 10, 6, 26, 22, 16],
      [61, 21, 6, 14, 15, 64],
    ],
    answer: ([pairs, total]) => `각각 ${n(pairs)}번, 모두 ${hours(total)}`,
    explain([m, s, count, a, b, setup]) {
      const basic = secs(m, s),
        goal = 3600,
        needed = basic + setup - goal,
        saved = a + b;
      const pairs = Math.ceil(needed / saved),
        total = basic + setup - pairs * saved;
      return [
        [pairs, total],
        mark(
          `보통 전체를 초로 옮기면 ${asSeconds(m, s)}이다. 한 시간에는 십 분이 여섯 번 들어간다. 십 분은 ${mul(10, 60)}초이므로 한 시간은 ${mul(600, 6)}초이다. 아무것도 바꾸지 않으면 늦는다. 바꾸기 시작하면 공통 준비 ${seconds(setup)}가 한 번만 보태진다. 그때 마감까지 줄여야 할 양은 ${add(basic, setup)}초에서 한 시간을 뺀 ${sub(basic + setup, goal)}초이다.`,
          "보통 시간과 공통 준비를 합해 마감에 대조했다.",
          "처음 초과한 양에 준비 초를 더해 줄일 양을 구해도 된다.",
          "빠른 방법 하나마다 공통 준비를 되풀이했다.",
        ),
        mark(
          `가와 나에서 같은 횟수를 바꾸므로 한 번씩 짝으로 바꿀 때 ${add(a, b)}초가 줄어든다. ${n(pairs - 1)}짝이면 ${mul(saved, pairs - 1)}초만 줄어 모자라고 ${n(pairs)}짝이면 ${mul(saved, pairs)}초를 줄여 충분하다. ${n(count)}짝까지 바꿀 수 있으므로 이 횟수가 가능하며, 이보다 적게 바꾸면 마감을 넘는다.`,
          "한 짝이 줄이는 시간 또는 바로 아래 후보를 구했다.",
          "짝을 하나씩 늘려 줄이는 양이 필요한 양에 처음 닿을 때를 찾아도 된다.",
          "가만 바꾸거나 나만 바꾸어도 된다고 생각했다.",
        ),
        mark(
          `준비를 더한 양에서 절약하는 양을 빼면 ${sub(basic + setup, pairs * saved)}초이다. 육십 초씩 ${n(Math.floor(total / 60))}묶음과 ${sub(total, total - (total % 60))}초이고, 온 육십 분 묶음은 시간으로 쓰므로 ${hours(total)}이다.`,
          "준비를 포함한 시간에서 실제 절약 시간을 빼었다.",
          "시·분·초로 계산해 육십을 넘는 부분을 묶어도 된다.",
          "보통 전체 시간에서 절약만 빼고 공통 준비를 반영하지 않았다.",
        ),
      ];
    },
    solve([m, s, count, a, b, setup]) {
      const starting = secs(m, s);
      requireCondition(starting > 3600);
      const candidates = range(1, count).map((pairs) => ({
        pairs,
        total: starting - pairs * a - pairs * b + setup,
      }));
      const result = candidates.find(({ total }) => total <= 3600);
      requireCondition(result !== undefined && result.pairs > 1);
      return [
        [result.pairs, result.total],
        [
          [sub(starting + setup, 3600)],
          [mul(a + b, result.pairs)],
          [hours(result.total)],
        ],
      ];
    },
  }),
];
