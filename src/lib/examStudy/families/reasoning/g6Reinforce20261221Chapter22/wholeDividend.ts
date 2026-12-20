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

export const wholeDividend = [
  family(3, {
    key: "measuring-strip-area",
    title: "넓이로 되찾은 전시 띠의 사용 길이",
    difficulty: "심화하",
    insight:
      "직사각형의 넓이와 소수 너비에서 전체 길이를 되찾고, 가운데에 쓰는 부분과 양끝의 접는 부분을 구분한다.",
    prerequisites: ["e5-1-6-2-c2", "e6-2-2-2-c3"],
    prompt:
      "직사각형 전시 띠의 넓이가 $@$제곱미터이고 너비가 $@$미터입니다. 양쪽 끝에서 각각 $@$미터씩 안으로 들어간 곳에 경계를 표시하고, 두 경계 사이에만 글을 씁니다. 띠의 전체 길이와 글을 쓸 수 있는 가운데 부분의 길이를 구하고 풀이를 쓰시오.",
    editions: [
      [4, 0.8, 0.3],
      [6, 1.2, 0.4],
      [9, 0.6, 0.8],
      [7, 1.4, 0.2],
    ],
    explain([area, width, fold]) {
      const length = exact(10 * area, ten(width)),
        unusable = 2 * ten(fold),
        middle = d(ten(length) - unusable);
      return solution(
        `${u(length, "미터")}, ${u(middle, "미터")}`,
        credit(
          `직사각형의 넓이는 전체 길이와 너비를 곱한 값이므로 전체 길이는 ${m(`${area}\\div${width}`)}로 구한다.`,
          "넓이와 너비가 쓰인 관계를 적었으나 구해야 하는 길이를 나눗셈으로 나타내지 못했다.",
          "너비에 전체 길이를 곱해 넓이가 되는 관계를 거꾸로 읽는다.",
          "넓이에 너비를 한 번 더 곱한다.",
        ),
        credit(
          `나누는 수를 자연수로 만들려고 두 수에 모두 ${m(10)}을 곱한다. ${div(10 * area, ten(width), length)}이므로 전체 길이는 ${u(length, "미터")}이다.`,
          "두 수를 같은 배로 바꾸었으나 몫을 구하지 못했다.",
          "전체 넓이를 소수 끝에 영이 붙은 수로 쓰고 두 수의 소수점을 한 자리씩 옮긴다.",
          "너비에만 십을 곱한다.",
        ),
        credit(
          `글을 쓰지 않는 부분은 양쪽에 하나씩 있어 합하면 ${u(d(unusable), "미터")}이다. 전체 길이에서 그만큼 빼면 가운데 길이는 ${u(middle, "미터")}이다.`,
          "글을 쓰지 않는 양끝의 길이를 더했으나 가운데 길이를 구하지 못했다.",
          "전체 길이에서 한쪽 끝부분의 길이를 뺀 뒤 다른 쪽 끝부분의 길이를 한 번 더 뺀다.",
          "글을 쓰지 않는 두 끝부분 중 한쪽만 뺀다.",
        ),
        `띠의 전체 길이는 넓이로 먼저 정하고 글을 쓰는 길이는 양쪽 끝부분을 빼서 구한다.`,
        `가운데 길이 ${u(middle, "미터")}에 양끝의 길이 ${u(d(unusable), "미터")}를 합하면 띠의 전체 길이가 된다.`,
      );
    },
    check([area, width, fold]) {
      const length = only(
        range(1, 10 * area).filter((n) => ten(width) * n === area * 10),
      );
      const left = d(ten(length) - 2 * ten(fold));
      requireCondition(left > 0);
      return proof(
        `${u(length, "미터")}, ${u(left, "미터")}`,
        m(`${area}\\div${width}`),
        div(10 * area, ten(width), length),
        [d(2 * ten(fold)), left],
      );
    },
  }),
  family(3, {
    key: "double-period-sensor",
    title: "한 번 건너뛰는 센서의 기록 수",
    difficulty: "심화하",
    insight:
      "전체 시간을 소수 간격으로 나눈 뒤 이웃한 두 기록을 한 쌍으로 보아, 간격과 기록 수의 반대 변화를 설명한다.",
    prerequisites: ["e6-2-2-1-c3", "e5-2-4-1-c1"],
    prompt:
      "센서가 시작한 순간에는 기록하지 않고 이후 $@$초가 지날 때마다 기록을 하나씩 남깁니다. 시작 직후부터 $@$초가 되는 순간까지 기록한 수를 셉니다. 절전 모드에서는 원래 기록할 때의 두 번째, 네 번째, 여섯 번째처럼 한 번 건너뛴 순간에만 기록합니다. 두 모드의 기록 수를 각각 구하고 절전 모드에서 연달아 기록하는 사이의 시간도 구하시오.",
    editions: [
      [0.4, 4],
      [0.5, 6],
      [0.3, 9],
      [0.8, 16],
    ],
    explain([period, end]) {
      const n = exact(end * 10, ten(period)),
        eco = exact(n, 2),
        gap = d(ten(period) * 2);
      return solution(
        `원래 ${u(n, "개")}, 절전 ${u(eco, "개")}, ${u(gap, "초")}`,
        credit(
          `기록의 한 간격은 ${u(period, "초")}이며 시작한 순간은 세지 않는다. 두 시간을 ${u(0.1, "초")} 단위로 바꾸면 ${div(end * 10, ten(period), n)}에서 원래 기록 수가 ${u(n, "개")}임을 알 수 있다.`,
          "시작 순간을 제외하고 나눗셈을 세웠으나 기록 수를 구하지 못했다.",
          "시작 후 첫 간격부터 같은 시간 차가 몇 번 들어가는지 센다.",
          "시작 시각에 기록한 것으로 보아 한 개를 더한다.",
        ),
        credit(
          `이웃한 두 차례를 한 쌍으로 보아 그중 둘째 때만 남기면 된다. ${div(n, 2, eco)}이므로 절전 모드의 기록은 ${u(eco, "개")}이다.`,
          "한 쌍에 하나를 남기는 규칙은 설명했다.",
          "원래 기록에서 짝수 번째인 기록만 빠짐없이 센다.",
          "절전으로 빠진 기록 수를 한 개로 생각한다.",
        ),
        credit(
          `절전 모드에서 연달아 남는 기록 사이에는 원래 간격이 두 번 들어 있다. 따라서 연달아 기록하는 동안의 시간은 ${u(gap, "초")}이다.`,
          "간격이 늘어난다는 점은 알았으나 구체적인 시간을 구하지 못했다.",
          "첫 절전 기록과 두 번째 절전 기록 시각을 각각 구해 차를 낸다.",
          "횟수가 절반이므로 시간 간격도 절반이라고 판단한다.",
        ),
        `기록하는 순간마다 직전 기록에서 지난 시간을 센다. 시작 순간의 기록은 개수에 들어가지 않는다.`,
        `절전은 첫 기록에서부터 원래 간격을 두 번 사용하므로 마지막까지 지난 시간은 ${times(gap, eco, end)}로 주어진 시간과 맞는다.`,
      );
    },
    check([period, end]) {
      const p = ten(period),
        stop = end * 10;
      const times = range(1, stop)
        .map((k) => k * p)
        .filter((time) => time <= stop);
      const saved = times.filter((_, index) => index % 2 === 1);
      const gap = d(saved[1] - saved[0]);
      return proof(
        `원래 ${u(times.length, "개")}, 절전 ${u(saved.length, "개")}, ${u(gap, "초")}`,
        div(stop, p, times.length),
        div(times.length, 2, saved.length),
        u(gap, "초"),
      );
    },
  }),
  family(3, {
    key: "breaks-before-finish",
    title: "마지막 정지에서는 쉬지 않는 이동 장치",
    difficulty: "심화중",
    insight:
      "자연수 거리에서 이동 횟수를 구한 뒤 움직이는 시간과 도착 전의 정지 시간만을 따로 합산한다.",
    prerequisites: ["e6-2-2-2-c3", "e5-1-1-2-c3"],
    prompt:
      "이동 장치는 $@$미터 앞의 표시에 닿을 때까지 한 번에 $@$미터씩 앞으로 갑니다. 움직임 한 번에는 $@$초가 걸립니다. 출발 후 움직임이 $@$번 끝날 때마다 $@$초씩 쉽니다. 표시까지 온전한 움직임만 하며, 표시에 닿자마자 작업을 끝내므로 그 순간에는 쉬지 않습니다. 작업이 끝날 때까지 쉰 횟수와 걸린 전체 시간을 구하시오.",
    editions: [
      [6, 0.4, 2, 5, 3],
      [9, 0.5, 3, 4, 2],
      [8, 0.4, 2, 4, 4],
      [12, 0.8, 3, 6, 5],
    ],
    explain([length, step, duration, every, rest]) {
      const n = exact(10 * length, ten(step)),
        breaks = floor(n - 1, every);
      const moving = n * duration,
        pausing = breaks * rest;
      return solution(
        `${u(breaks, "번")}, ${u(moving + pausing, "초")}`,
        credit(
          `길이와 한 번 나아가는 거리를 ${u(0.1, "미터")} 단위로 맞추면 ${div(10 * length, ten(step), n)}이므로 전체 움직임은 ${u(n, "번")}이다. 실제로 움직이는 시간은 ${u(moving, "초")}이다.`,
          "움직임 수를 구했으나 움직이는 시간을 합하지 않았다.",
          "한 번의 거리를 되풀이해 더해 전체 거리에 이르는 횟수와 걸린 시간을 구한다.",
          "자연수로 적힌 전체 거리만 단위를 바꾸지 않고 나눈다.",
        ),
        credit(
          `쉬는 시점은 ${m(every)}의 배수 번째 움직임 뒤이다. 도착 직전까지 ${u(n - 1, "번")}의 움직임만 고려하면 쉬는 때는 ${list(range(1, breaks).map((i) => i * every))}번째 뒤로 모두 ${u(breaks, "번")}이다.`,
          "쉬는 시점을 정했으나 도착할 때의 정지 여부를 잘못 처리했다.",
          "도착을 포함해 쉬는 시점을 세어 보고, 도착 시점이 정지 규칙과 겹치면 한 번을 뺀다.",
          "나누어떨어지면 도착 순간에도 반드시 쉰다고 생각한다.",
        ),
        credit(
          `쉰 시간은 ${times(rest, breaks, pausing)}에서 ${u(pausing, "초")}이다. 움직인 시간과 더하면 ${u(`${moving}+${pausing}=${moving + pausing}`, "초")}이다.`,
          "쉬는 시간만 구하거나 실제 움직인 시간만 답했다.",
          "움직임과 휴식이 모두 들어간 작업 묶음의 시간에 마지막 작업 시간만 더한다.",
          "움직임 한 번이 끝날 때마다 쉬는 시간을 더한다.",
        ),
        `작업에 걸린 시간에는 실제로 움직인 시간과 도착 전에 쉰 시간이 모두 들어 있다.`,
        `마지막 움직임에서 일을 끝낸 뒤에는 다음 움직임이 없으므로 그 뒤의 정지 시간은 더하지 않는다.`,
      );
    },
    check([length, step, duration, every, rest]) {
      const n = exact(10 * length, ten(step));
      const stops = range(1, n - 1).filter((i) => i % every === 0);
      const total = range(1, n).reduce(
        (time, k) => time + duration + (stops.includes(k) ? rest : 0),
        0,
      );
      return proof(
        `${u(stops.length, "번")}, ${u(total, "초")}`,
        [n, n * duration],
        [n - 1, stops.length],
        [
          stops.length * rest,
          m(`${n * duration}+${stops.length * rest}=${total}`),
        ],
      );
    },
  }),
  family(3, {
    key: "nested-inspections",
    title: "두 검사를 모두 받은 시료와 한 번만 받은 시료",
    difficulty: "심화중",
    insight:
      "자연수 총량을 소수 한 병 분량으로 나누고, 전체의 분수와 한 검사 집단의 분수를 구별해 한 번만 확인한 시료를 센다.",
    prerequisites: ["e6-2-2-2-c3", "e5-2-2-3-c3"],
    prompt:
      "시료 $@$리터를 한 병에 $@$리터씩 정확히 나누었습니다. 전체 병의 $\\frac{@}{@}$는 가 검사를, 전체 병의 $\\frac{@}{@}$는 나 검사를 받았습니다. 가 검사를 받은 병의 $\\frac{@}{@}$는 나 검사도 받았습니다. 두 검사를 모두 받은 병은 몇 병이고, 두 검사 중 하나만 받은 병은 모두 몇 병인지 구하시오.",
    editions: [
      [6, 0.2, 2, 5, 1, 2, 1, 3],
      [8, 0.25, 1, 2, 5, 8, 1, 4],
      [9, 0.3, 3, 5, 1, 2, 1, 3],
      [12, 0.3, 3, 4, 3, 8, 1, 5],
    ],
    explain([litres, unit, ap, aq, bp, bq, cp, cq]) {
      const p = Math.round(unit * 100),
        n = exact(100 * litres, p);
      const a = exact(n * ap, aq),
        b = exact(n * bp, bq),
        both = exact(a * cp, cq),
        one = a + b - 2 * both;
      return solution(
        `${u(both, "병")}, ${u(one, "병")}`,
        credit(
          `전체 양과 한 병의 양을 모두 ${u(0.01, "리터")} 단위로 바꾸면 ${div(100 * litres, p, n)}에서 병이 모두 ${u(n, "병")}임을 알 수 있다.`,
          "같은 단위로 바꾸었으나 병 수를 구하지 못했다.",
          "한 병의 양을 소수점을 옮겨 자연수로 만들고 전체에도 같은 배를 곱한다.",
          "총 리터 수를 그대로 병 수로 사용한다.",
        ),
        credit(
          `전체 병 수 ${m(n)}에 가 검사의 분수와 나 검사의 분수를 각각 곱하면 ${u(a, "병")}과 ${u(b, "병")}이다. 두 검사를 모두 받은 병의 분수는 가 검사를 받은 ${u(a, "병")}을 기준으로 한다. ${m(String.raw`${a}\times\frac{${cp}}{${cq}}=${both}`)}이므로 겹치는 병은 ${u(both, "병")}이다.`,
          "두 검사 집단의 크기를 구했으나 겹치는 병의 수를 계산하지 못했다.",
          "가 검사에 해당하는 전체의 분수에 두 검사를 모두 받은 분수를 곱한 뒤 병 수에 적용한다.",
          "겹치는 병의 분수를 전체 병 수에 곱한다.",
        ),
        credit(
          `가 검사만 받은 것은 ${u(`${a}-${both}=${a - both}`, "병")}, 나 검사만 받은 것은 ${u(`${b}-${both}=${b - both}`, "병")}이다. 이 두 수를 더하면 ${u(one, "병")}이다.`,
          "어느 한 검사만 받은 병 수는 구했다.",
          "두 검사에 들어 있는 병 수를 더한 뒤 양쪽에 한 번씩 들어간 공통 병 수를 두 번 뺀다.",
          "겹치는 병을 한 번만 빼서 검사 하나만 받은 병 수로 답한다.",
        ),
        `어떤 병은 두 검사 집단에 모두 속한다. 따라서 두 집단의 병 수를 그대로 더하면 같은 병을 두 번 세게 된다.`,
        `두 번 검사를 받은 병과 한 번만 받은 병을 모으면 적어도 한 번 검사한 병은 ${u(both + one, "병")}이다. 이 수는 처음의 전체 병 수를 넘지 않는다.`,
      );
    },
    check([litres, unit, ap, aq, bp, bq, cp, cq]) {
      const p = Math.round(unit * 100);
      const n = exact(litres * 100, p),
        a = exact(n * ap, aq),
        b = exact(n * bp, bq);
      const shared = exact(n * ap * cp, aq * cq);
      requireCondition(shared <= b && a + b - shared <= n);
      const onlyOne = n - (n - a - b + shared) - shared;
      return proof(
        `${u(shared, "병")}, ${u(onlyOne, "병")}`,
        [n, div(litres * 100, p, n)],
        [a, b, shared],
        [
          m(`${a}-${shared}=${a - shared}`),
          m(`${b}-${shared}=${b - shared}`),
          onlyOne,
        ],
      );
    },
  }),
  family(3, {
    key: "limited-long-bands",
    title: "큰 조각의 재고 안에서 조각 수 줄이기",
    difficulty: "심화상",
    insight:
      "자연수 전체를 소수 길이의 공통 단위로 읽고, 긴 조각의 재고 수 안에서 정확히 채울 수 있는 경우만 골라 최소 조각 수를 정한다.",
    prerequisites: ["e6-2-2-2-c3", "e5-1-2-1-c1", "e5-2-1-1-c2"],
    prompt:
      "바닥의 직선 표시 $@$미터를 짧은 띠 $@$미터짜리와 긴 띠 $@$미터짜리를 이어서 빈틈이나 겹침 없이 정확히 덮습니다. 띠를 자를 수 없고 두 종류를 적어도 하나씩 써야 합니다. 짧은 띠는 충분하지만 긴 띠는 $@$개까지만 쓸 수 있습니다. 쓸 띠의 전체 개수를 가장 적게 하려면 두 종류를 각각 몇 개 써야 하는지 구하고 이유를 설명하시오.",
    editions: [
      [7, 0.3, 0.7, 5],
      [11, 0.4, 0.9, 7],
      [17, 0.5, 1.1, 11],
      [22, 0.7, 1.2, 10],
    ],
    explain([length, short, long, cap]) {
      const all = length * 10,
        s = ten(short),
        l = ten(long);
      const options = range(1, cap).filter(
        (k) => all - k * l > 0 && (all - k * l) % s === 0,
      );
      const longCount = options.at(-1);
      requireCondition(longCount !== undefined);
      const shortCount = exact(all - longCount * l, s),
        total = longCount + shortCount;
      return solution(
        `짧은 띠 ${u(shortCount, "개")}, 긴 띠 ${u(longCount, "개")}, 모두 ${u(total, "개")}`,
        credit(
          `길이를 모두 ${u(0.1, "미터")} 단위로 바꾸면 전체는 ${m(all)}, 짧은 띠와 긴 띠는 각각 ${m(s)}과 ${m(l)}이다. 긴 띠를 ${m(1)}개부터 ${m(cap)}개까지 놓고 남은 길이가 ${m(0)}보다 크면서 ${m(s)}로 나누어떨어지는 경우를 찾는다.`,
          "전체와 두 띠를 같은 단위로 읽었으나 가능한 경우를 가리는 조건을 세우지 못했다.",
          "긴 띠 하나를 놓을 때마다 남은 길이를 적고 짧은 띠를 반복해서 놓을 수 있는지 확인한다.",
          "짧은 띠를 자르거나 일부 겹쳐도 된다고 생각한다.",
        ),
        credit(
          `긴 띠 수를 작은 것부터 차례로 넣으면 남는 단위 수는 ${list(range(1, cap).map((k) => all - k * l))}이다. 그중 짧은 띠로 정확히 채울 수 있는 경우의 긴 띠 수는 ${list(options)}이다. 차례대로 짧은 띠 수는 ${list(options.map((k) => (all - k * l) / s))}이다.`,
          "맞는 경우를 하나 찾았으나 재고 안에 있는 나머지 경우를 다 확인하지 않았다.",
          "짧은 띠 수를 찾아 남은 길이가 긴 띠로 정확히 채워지며 재고를 넘지 않는 짝을 모두 고른다.",
          "큰 띠를 재고만큼 쓰는 경우만 확인한다.",
        ),
        credit(
          `가능한 짝에서 전체 띠 수는 차례로 ${list(options.map((k) => k + (all - k * l) / s))}이다. 가장 작은 것은 ${u(total, "개")}이므로 짧은 띠 ${u(shortCount, "개")}와 긴 띠 ${u(longCount, "개")}를 쓴다.`,
          "전체 띠 수를 바르게 비교했으나 두 종류의 수를 빠뜨렸다.",
          "가능한 두 경우에서 더 긴 띠를 쓰면 그 길이를 짧은 띠로 채울 때보다 띠 개수가 줄어드는 점을 이용한다.",
          "전체 개수 대신 짧은 띠와 긴 띠의 길이 차가 작은 경우를 고른다.",
        ),
        `긴 띠를 많이 쓸수록 남는 길이는 줄지만, 남은 길이에 짧은 띠가 정확히 들어가야 한다.`,
        `선택한 두 종류의 길이를 더하면 ${u(d(shortCount * s + longCount * l), "미터")}로 전체를 덮으며 긴 띠도 재고 수를 넘지 않는다.`,
      );
    },
    check([length, short, long, cap]) {
      const all = length * 10,
        s = ten(short),
        l = ten(long);
      const options = range(1, floor(all, s)).flatMap((small) =>
        range(1, cap)
          .filter((large) => s * small + l * large === all)
          .map((large) => ({ small, large, total: small + large })),
      );
      requireCondition(options.length >= 2);
      const minimum = Math.min(...options.map((o) => o.total));
      const { small, large, total } = only(
        options.filter((o) => o.total === minimum),
      );
      return proof(
        `짧은 띠 ${u(small, "개")}, 긴 띠 ${u(large, "개")}, 모두 ${u(total, "개")}`,
        [all, s, l, cap],
        [
          list(options.map((o) => o.large).reverse()),
          list(options.map((o) => o.small).reverse()),
        ],
        [total, small, large],
      );
    },
  }),
  family(3, {
    key: "carton-divisor-filter",
    title: "작업 횟수와 상자 조건을 모두 만족하는 용기",
    difficulty: "심화상",
    insight:
      "정수 단위로 환산해 나누어떨어지는 소수 용량을 열거하고, 병 수의 두 경계와 상자에 나누어떨어지는 조건을 순서대로 적용한다.",
    prerequisites: ["e6-2-2-2-c3", "e5-1-2-1-c1", "e5-2-1-3-c2"],
    prompt:
      "물감 $@$리터를 같은 병에 가득 담아 남김없이 포장합니다. 고를 수 있는 병 하나의 용량은 $@$리터 이상 $@$리터 이하에서 $0.1$리터 눈금에 맞는 값뿐입니다. 작업 기록에 따르면 병 수는 $@$병 이상 $@$병 이하였습니다. 병은 모두 한 상자에 $@$병씩 빈자리 없이 포장했습니다. 병 하나의 용량과 상자 수를 구하고, 다른 용량이 불가능한 이유를 설명하시오.",
    editions: [
      [4, 0.3, 0.8, 8, 20, 4],
      [6, 0.3, 0.8, 11, 18, 4],
      [8, 0.3, 0.8, 12, 25, 5],
      [9, 0.3, 0.8, 8, 20, 5],
    ],
    explain([litres, min, max, least, most, pack]) {
      const all = litres * 10;
      const capacities = range(ten(min), ten(max)).filter((k) => all % k === 0);
      const inRange = capacities.filter(
        (k) => least <= all / k && all / k <= most,
      );
      const unit = only(inRange.filter((k) => (all / k) % pack === 0)),
        n = exact(all, unit),
        boxes = exact(n, pack);
      return solution(
        `${u(d(unit), "리터")}, ${u(boxes, "상자")}`,
        credit(
          `전체는 ${u(0.1, "리터")}짜리 ${m(all)}단위이고 한 병의 크기는 ${m(ten(min))}단위부터 ${m(ten(max))}단위까지의 자연수로 나타낼 수 있다. 전체 단위 수가 병의 단위 수로 나누어떨어지는 용량은 리터 단위로 ${list(capacities.map((k) => d(k)))}이다.`,
          "두 양을 같은 단위로 바꾸었으나 나누어떨어지는 용량을 모두 찾지 못했다.",
          "각 후보 용량으로 온전한 병을 채운 뒤 물감이 남지 않는 경우를 찾는다.",
          "몫의 자연수 부분만 맞으면 물감이 남아도 후보에 넣는다.",
        ),
        credit(
          `그 용량들의 병 수는 차례로 ${list(capacities.map((k) => all / k))}이다. ${m(least)} 이상 ${m(most)} 이하에 드는 병 수는 ${list(inRange.map((k) => all / k))}뿐이다.`,
          "각 몫을 구했으나 정해진 병 수의 범위를 적용하지 않았다.",
          "병 수의 최대와 최소를 각각 용량 범위로 돌려 놓은 뒤 해당하는 용량을 가려낸다.",
          "병 수의 범위를 병 한 개의 용량에 그대로 적용한다.",
        ),
        credit(
          `빈자리 없는 상자에 넣으려면 병 수가 ${m(pack)}의 배수여야 한다. 남은 병 수 중 ${m(n)}만 이 조건을 만족한다. 따라서 한 병은 ${u(d(unit), "리터")}이고 ${div(n, pack, boxes)}에서 상자는 ${u(boxes, "개")}이다.`,
          "상자 조건으로 맞는 병 수를 찾았으나 용량이나 상자 수를 구하지 못했다.",
          "상자 수의 후보에 상자 한 개의 병 수를 곱해 가능한 병 수와 일치하는 경우만 찾는다.",
          "상자를 마지막에 일부 채우는 경우도 허용한다.",
        ),
        `가능한 병은 물감이 남지 않아야 하고, 채운 병 수와 상자 조건도 맞아야 한다.`,
        `검산하면 한 병의 용량을 ${m(n)}배 한 양은 ${u(litres, "리터")}이고, ${u(boxes, "상자")}에 넣는 병도 모두 ${u(n, "병")}이다.`,
      );
    },
    check([litres, min, max, least, most, pack]) {
      const all = litres * 10;
      const candidates = range(1, all)
        .filter(
          (count) =>
            all % count === 0 &&
            ten(min) <= all / count &&
            all / count <= ten(max),
        )
        .reverse();
      const viable = candidates.filter(
        (count) => least <= count && count <= most,
      );
      const count = only(viable.filter((n) => n % pack === 0));
      const unit = d(exact(all, count)),
        boxes = exact(count, pack);
      requireCondition(viable.length > 1 && candidates.length > viable.length);
      return proof(
        `${u(unit, "리터")}, ${u(boxes, "상자")}`,
        [all, list(candidates.map((n) => d(all / n)))],
        [list(candidates), list(viable)],
        [count, unit, div(count, pack, boxes)],
      );
    },
  }),
];
