import {
  allIntegers,
  deg,
  family,
  list,
  mark,
  p,
  proof,
  q,
  range,
  requireCondition,
  solution,
  sum,
  text,
} from "./shared";

const angles = (values: readonly number[]) => values.map(deg).join(", ");
const timeAnswer = (v: number[]) => `낭독, 토론, 만들기 순으로 ${angles(v)}`;
const directionAnswer = (a: number, b: number) =>
  `시계 방향 눈금 번호 ${q(a)}, ${q(b)}`;
const ringsAnswer = (n: number, a: number, b: number) =>
  `안쪽 ${q(n)}칸 눈금, 바깥쪽 활동 사이의 경계 ${list([a, n, b])}칸 눈금`;
const activities = ["요리", "연극", "스포츠", "목공", "합창", "기타"];
const nameAngles = (items: readonly { i: number; size: number }[]) =>
  items.map(({ i, size }) => `${activities[i]} ${deg(size)}`).join(", ");
const circleNames = ["관찰", "만들기", "공연", "독서"];
const orderAnswer = (order: readonly number[], positions: number[]) =>
  `${order.map((i) => circleNames[i]).join(", ")} 순, 경계 ${list(positions)}칸 눈금`;
const roundingAnswer = (x: number, y: number, max: number) =>
  `경계 ${deg(x)}, ${deg(y)}, 가장 큰 조각 각도 차 ${deg(max)}`;

export const drawCircles = [
  family({
    key: "duration-sector-angles",
    lesson: 4,
    title: "개설 횟수가 아닌 전체 활동 시간으로 원 그리기",
    difficulty: "심화하",
    insight:
      "횟수에 활동별 한 회 시간을 적용해 기준량을 바꾼 뒤 원 전체의 각도를 배분한다.",
    prerequisites: ["e6-1-5-3-c3", "e6-1-4-4-c1", "e4-1-2-2-c1"],
    prompt: text`낭독은 $@$회에 한 회 $@$시간, 토론은 $@$회에 한 회 $@$시간, 만들기는 $@$회에 한 회 $@$시간 진행했다. 전체 진행 시간에서 각 활동이 차지하는 몫을 원그래프로 나타낸다. 한 바퀴는 $360^{\circ}$이며 원의 중심에서 조각의 두 경계가 이루는 각도는 해당 활동의 시간 비율만큼 배정한다. 낭독, 토론, 만들기 조각의 각도를 이 순서로 구하고 설명하시오.`,
    editions: [
      [3, 4, 4, 2, 4, 5],
      [4, 3, 2, 3, 5, 6],
      [5, 3, 6, 2, 3, 3],
      [2, 5, 4, 3, 6, 3],
    ],
    explain([a, u, b, v, c, w]) {
      const times = [a * u, b * v, c * w],
        total = sum(times);
      const vals = times.map((n) => (360 * n) / total);
      return solution(
        timeAnswer(vals),
        mark(
          `각 활동의 횟수와 한 회의 시간을 곱하면 낭독, 토론, 만들기는 차례로 ${list(times)}시간 진행했다. 시간이 기준이므로 횟수 자체를 비교하지 않는다.`,
          "활동별 한 회 시간과 횟수를 함께 써서 총시간을 일부 구했다.",
          "활동이 열릴 때마다 시간을 같은 단위로 적어 모두 더해도 된다.",
          "열린 횟수만으로 조각 크기를 정했다.",
        ),
        mark(
          `모든 활동의 시간 ${q(total)}시간이 한 바퀴 ${deg(360)}에 해당한다. 각 조각에는 진행 시간을 전체 시간으로 나눈 몫을 그 각도에 곱해 배정한다.`,
          "전체 시간을 합해 한 바퀴와 연결했다.",
          "전체에서 한 시간이 차지하는 각도를 먼저 구해도 된다.",
          "각 활동의 한 회 시간을 원 전체에 직접 적용했다.",
        ),
        mark(
          `낭독, 토론, 만들기에 배정할 각도는 차례로 ${angles(vals)}이다. 이 각도들의 합은 ${deg(360)}이므로 겹침이나 빈틈 없이 원을 채운다.`,
          "하나 이상의 각도를 주어진 시간 비율로 정확히 구했다.",
          "시간의 비를 간단히 줄인 다음 전체 각도를 몫의 합으로 나누어도 된다.",
          "시간 뒤에 도 기호만 붙였다.",
        ),
      );
    },
    check([a, u, b, v, c, w]) {
      const times = [a * u, b * v, c * w],
        total = sum(times);
      const expected = times.map((n) =>
        range(1, 359).find((k) => k * total === 360 * n),
      );
      requireCondition(
        times.every((n) => n > 0) && expected.every((n) => n !== undefined),
      );
      return proof(
        timeAnswer(expected),
        list(times),
        [total, deg(360)],
        angles(expected),
      );
    },
  }),
  family({
    key: "reverse-clockwise-scale",
    lesson: 4,
    title: "눈금 번호를 거슬러 돌아가는 원그래프",
    difficulty: "심화하",
    insight:
      "한 칸의 인원을 계산하고 번호가 붙은 방향과 그리는 방향을 구별하여 처음 눈금을 지나는 경계를 적는다.",
    prerequisites: ["e6-1-5-3-c3", "e6-1-5-2-c2", "e6-1-4-3-c1"],
    prompt: text`시계 방향으로 $0$부터 번호를 붙인 원그래프용 둘레 눈금이 $@$칸 있다. 그림은 번호 $@$에서 시작하되 시계 반대 방향으로 구기, 달리기, 체조 순으로 그린다. 한 사람은 한 종목만 골랐고, 각 종목의 선택 인원은 차례로 $@$명, $@$명, $@$명이다. 구기와 달리기가 각각 끝나는 곳의 시계 방향 눈금 번호를 이 순서로 구하시오. 눈금 번호 $0$을 지나면 어떻게 계속 세는지 설명하시오.`,
    editions: [
      [20, 4, 14, 12, 14],
      [24, 8, 18, 15, 39],
      [25, 5, 18, 12, 20],
      [30, 13, 32, 24, 64],
    ],
    explain([w, start, a, b, c]) {
      const t = a + b + c,
        one = t / w,
        x = a / one,
        y = b / one;
      const wrap = (n: number) => (n + w) % w;
      const e1 = wrap(start - x),
        e2 = wrap(start - x - y);
      return solution(
        directionAnswer(e1, e2),
        mark(
          `전체 ${q(t)}명이 ${q(w)}칸이므로 한 칸은 ${q(one)}명이다. 구기, 달리기, 체조는 차례로 ${list([x, y, c / one])}칸을 차지한다.`,
          "한 칸이 뜻하는 인원을 정했다.",
          "각 인원이 전체의 몇 분의 몇인지 알아낸 뒤 전체 칸 수에 곱해도 된다.",
          "사람 수를 그대로 칸 수만큼 셌다.",
        ),
        mark(
          `그리는 방향은 번호가 붙는 방향의 반대이므로 번호를 줄여 가며 센다. ${q(0)}에서 한 칸 더 움직이면 마지막 번호 ${q(w - 1)}에 닿는다. 따라서 ${q(start)}에서 구기 몫을 거꾸로 센 경계는 ${q(e1)}이다.`,
          "번호가 작아지는 방향으로 세어야 함을 밝혔다.",
          "한 바퀴 칸 수를 더한 뒤 넘는 한 바퀴를 빼도 된다.",
          "시계 방향으로 번호를 늘렸다.",
        ),
        mark(
          `달리기는 구기의 끝 번호 ${q(e1)}에서 다시 ${q(y)}칸 거꾸로 가므로 ${q(e2)}에서 끝난다. 체조 몫만큼 그 방향으로 이어 가면 처음 번호 ${q(start)}에 돌아온다.`,
          "달리기 경계를 첫 경계에서 이어서 셌다.",
          "처음부터 구기와 달리기 칸을 합하여 한 번에 세어도 된다.",
          "달리기 조각만 처음 번호에서 새로 셌다.",
        ),
      );
    },
    check([w, start, a, b, c]) {
      const t = a + b + c;
      const counts = [a, b, c].map((n) => (n * w) / t);
      requireCondition(
        start > 0 &&
          start < w &&
          counts.every((n) => n > 0) &&
          allIntegers(...counts, t / w),
      );
      const scale = range(0, w - 1).reverse();
      const i = scale.indexOf(start);
      const order = [...scale.slice(i), ...scale.slice(0, i)];
      const x = order[counts[0]],
        y = order[counts[0] + counts[1]];
      requireCondition(x > start || y > start);
      return proof(
        directionAnswer(x, y),
        [t, t / w, list(counts)],
        [start, w - 1, x],
        [x, y],
      );
    },
  }),
  family({
    key: "nested-ring-boundaries",
    lesson: 4,
    title: "오전과 오후 안에 활동 경계를 나누어 표시하기",
    difficulty: "심화중",
    insight:
      "두 층에서 같은 원 둘레의 단위를 쓰고, 오후 안쪽의 비율을 오후에만 적용한 뒤 기준 눈금까지의 위치를 합한다.",
    prerequisites: ["e6-1-5-3-c3", "e6-1-5-2-c2", "e6-1-4-6-c2"],
    prompt: text`체험 신청을 오전과 오후로 나눈 원그래프를 그리고 바깥쪽 띠에는 각 시간대의 관찰, 제작을 이어 표시한다. 전체는 $@$명이고 오전은 $@$명이다. 오전 중 관찰은 $@\%$, 오후 중 관찰은 $@\%$이고 나머지는 각각 제작이다. 둘레를 같은 크기의 $@$칸으로 나누고 맨 위 $0$ 눈금부터 시계 방향으로 오전, 오후를 그리며 각 시간대 안에서는 관찰이 먼저이다. 안쪽의 오전 끝 눈금과 바깥쪽에서 이어지는 세 경계 눈금을 순서대로 구하시오.`,
    editions: [
      [40, 20, 30, 60, 20],
      [100, 40, 50, 40, 50],
      [80, 32, 25, 75, 40],
      [50, 20, 70, 40, 25],
    ],
    explain([t, m, a, b, w]) {
      const d = t / w,
        afternoon = t - m,
        n = m / d;
      const morningLook = (m * a) / 100,
        afternoonLook = (afternoon * b) / 100;
      const x = morningLook / d,
        z = n + afternoonLook / d;
      return solution(
        ringsAnswer(n, x, z),
        mark(
          `전체 ${q(t)}명이 ${q(w)}칸이므로 안쪽과 바깥쪽에서 한 칸은 ${q(d)}명이다. 오전 ${q(m)}명은 ${q(n)}칸이어서 안쪽 오전의 끝은 ${q(n)} 눈금이다.`,
          "안쪽 오전 경계를 바르게 정했다.",
          "오전의 전체에 대한 비율을 구해 눈금 칸 수에 곱해도 된다.",
          "각 시간대에 따로 원 한 바퀴를 주었다.",
        ),
        mark(
          `오전 관찰은 오전 ${q(m)}명의 ${p(a)}인 ${q(morningLook)}명이다. 오후 관찰은 오후 ${q(afternoon)}명의 ${p(b)}인 ${q(afternoonLook)}명이다. 두 비율은 각각 다른 시간대 인원에 적용한다.`,
          "한 시간대의 관찰 인원을 올바른 기준으로 구했다.",
          "시간대별 조각에 관찰이 들어가는 부분만 떼어 전체에 대한 몫으로 다시 구해도 된다.",
          "오전과 오후의 관찰 비율을 각각 전체 신청 인원에 곱했다.",
        ),
        mark(
          `오전 관찰은 처음부터 ${q(x)}칸에 그리므로 첫 경계는 ${q(x)} 눈금이다. 다음은 오전 제작이 끝나는 ${q(n)} 눈금이다. 오후 관찰은 여기서 ${q(afternoonLook / d)}칸 더 가므로 ${q(z)} 눈금에서 끝난다. 그 뒤부터는 오후 제작이다.`,
          "오후 관찰 길이를 오전 끝에서 이어 경계로 바꿨다.",
          "각 시간대의 제작 칸 수까지 구해 네 칸 수를 차례로 더해도 된다.",
          "오후 관찰의 길이를 맨 위에서 곧바로 표시했다.",
        ),
      );
    },
    check([t, m, a, b, w]) {
      const people = [
        (m * a) / 100,
        (m * (100 - a)) / 100,
        ((t - m) * b) / 100,
        ((t - m) * (100 - b)) / 100,
      ];
      const k = people.map((i) => (i * w) / t);
      requireCondition(
        people.every((i) => i > 0) && allIntegers(...people, ...k, t / w),
      );
      const color = k.flatMap((n, i) => Array.from({ length: n }, () => i));
      const [x, n, z] = [1, 2, 3].map((i) => color.indexOf(i));
      return proof(
        ringsAnswer(n, x, z),
        [t, t / w, n],
        [people[0], people[2]],
        [x, n, z],
      );
    },
  }),
  family({
    key: "small-sectors-as-other",
    lesson: 4,
    title: "작은 조각을 모아 기타로 붙이는 원그래프",
    difficulty: "심화중",
    insight:
      "각도로 주어진 크기 제한을 먼저 원래 항목마다 적용하고, 묶은 기타를 제외한 조각만 크기순으로 배치한다.",
    prerequisites: ["e6-1-5-3-c3", "e4-1-2-2-c1", "e5-2-1-2-c2"],
    prompt: text`신청을 하나씩만 받은 결과 요리, 연극, 스포츠, 목공, 합창이 차례로 $@$명, $@$명, $@$명, $@$명, $@$명이다. 원그래프에서는 한 바퀴 $360^{\circ}$를 인원에 비례해 나눈다. 각도가 $@^{\circ}$ 미만인 활동은 하나의 ‘기타’로 묶는다. 나머지 활동은 각도가 큰 것부터 시계 방향으로 그리고 기타는 맨 끝에 그린다. 그릴 순서대로 조각 이름과 각도를 쓰고, 왜 그 순서가 되는지 설명하시오.`,
    editions: [
      [14, 18, 3, 4, 21, 30],
      [17, 4, 22, 5, 12, 35],
      [4, 6, 20, 16, 14, 37],
      [20, 18, 16, 2, 4, 25],
    ],
    explain([a, b, c, d, e, limit]) {
      const counts = [a, b, c, d, e],
        total = sum(counts);
      const sizes = counts.map((n) => (360 * n) / total);
      const original = sizes.map((size, i) => ({ i, size }));
      const small = original.filter(({ size }) => size < limit);
      const other = sum(small.map(({ size }) => size));
      const main = original
        .filter(({ size }) => size >= limit)
        .sort((x, y) => y.size - x.size);
      const answer = nameAngles([...main, { i: 5, size: other }]);
      return solution(
        answer,
        mark(
          `전체 ${q(total)}명이 한 바퀴 ${deg(360)}에 해당한다. 인원에 비례해 나누면 요리부터 합창까지 각도는 차례로 ${angles(sizes)}이다.`,
          "전체 인원을 기준으로 하나 이상의 각도를 구했다.",
          "한 사람이 차지하는 각도를 찾아 각 항목의 인원에 곱해도 된다.",
          "활동별 인원을 각도로 그대로 바꿔 적었다.",
        ),
        mark(
          `${deg(limit)} 미만인 조각은 ${small.map(({ i }) => activities[i]).join(", ")}이다. 묶기 전 각도가 기준보다 작은지 검사한 결과이므로 이들을 합친 다음의 ${deg(other)}가 기준보다 크거나 같아도 기타로 둔다.`,
          "작은 조각을 빠짐없이 확인했다.",
          "한계 각도에 대응하는 인원을 먼저 구하여 활동별로 비교해도 된다.",
          "기타가 기준 이상이면 원래 항목으로 되돌렸다.",
        ),
        mark(
          `기타가 아닌 조각은 크기순으로 놓고 기타를 마지막에 붙인다. 따라서 ${answer} 순이다. 각도의 합은 여전히 한 바퀴이다.`,
          "큰 조각들을 정렬하고 기타를 마지막에 놓았다.",
          "기타를 제외한 상태로 먼저 원을 그린 뒤 남은 부분에 기타를 붙여 확인해도 된다.",
          "기타를 포함한 모든 조각을 각도순으로 놓았다.",
        ),
      );
    },
    check([a, b, c, d, e, limit]) {
      const counts = [a, b, c, d, e];
      const t = sum(counts);
      const sizes = counts.map((n) => (360 * n) / t);
      const kept = range(0, 4).filter((i) => counts[i] * 360 >= limit * t);
      const other = 360 - sum(kept.map((i) => sizes[i]));
      requireCondition(
        allIntegers(...sizes) &&
          counts.every((n) => n > 0) &&
          kept.length < 4 &&
          kept.length > 1 &&
          new Set(kept.map((i) => counts[i])).size === kept.length,
      );
      const answer = nameAngles([
        ...kept
          .sort((i, j) => counts[j] - counts[i])
          .map((i) => ({ i, size: sizes[i] })),
        { i: 5, size: other },
      ]);
      return proof(
        answer,
        [t, angles(sizes)],
        [deg(limit), deg(other)],
        answer,
      );
    },
  }),
  family({
    key: "sector-order-from-inside-marks",
    lesson: 4,
    title: "두 표지 눈금으로 원 조각 순서 정하기",
    difficulty: "심화상",
    insight:
      "고정된 첫 조각 뒤의 여섯 순서를 생성하여 두 표지의 포함 조건을 각각 적용하고 순서를 확정한다.",
    prerequisites: ["e6-1-5-3-c3", "e6-1-5-2-c2", "e5-2-1-2-c3"],
    prompt: text`관찰, 만들기, 공연, 독서를 신청한 인원은 차례로 $@$명, $@$명, $@$명, $@$명이다. 전체를 원으로 그리고 둘레를 같은 크기의 $@$칸으로 나눈다. 맨 위 $0$ 눈금부터 시계 방향으로 관찰을 먼저 그리고 나머지 세 조각의 순서는 정해져 있지 않다. 미리 찍어 둔 $@$칸 눈금은 독서 조각 안, $@$칸 눈금은 만들기 조각 안에 있어야 한다. 어느 표지도 경계에 놓을 수 없다. 조각을 그릴 순서와 세 경계 눈금을 모두 구하고 다른 순서가 불가능한 까닭을 설명하시오.`,
    editions: [
      [6, 8, 10, 16, 20, 4, 17],
      [9, 18, 12, 21, 20, 16, 6],
      [6, 14, 12, 16, 24, 14, 22],
      [10, 14, 8, 18, 25, 23, 15],
    ],
    explain([a, b, c, d, w, read, make]) {
      const t = a + b + c + d,
        one = t / w;
      const widths = [a, b, c, d].map((v) => v / one);
      const [first] = widths;
      const place = (order: number[]) => {
        const edges = [
          first,
          first + widths[order[0]],
          w - widths[order[2]],
          w,
        ];
        const r = order.indexOf(3);
        const m = order.indexOf(1);
        return {
          order,
          edges,
          readSpan: [edges[r], edges[r + 1]],
          makeSpan: [edges[m], edges[m + 1]],
        };
      };
      const trials = [
        [1, 2, 3],
        [1, 3, 2],
        [2, 1, 3],
        [2, 3, 1],
        [3, 1, 2],
        [3, 2, 1],
      ].map(place);
      const inside = ([start, end]: number[], tick: number) =>
        start < tick && tick < end;
      const reading = trials.filter((r) => inside(r.readSpan, read));
      const names = (order: number[]) =>
        order.map((i) => circleNames[i]).join(" → ");
      const { order, edges } = reading.find((r) => inside(r.makeSpan, make))!;
      const positions = edges.slice(0, 3);
      const spans = (rows: typeof trials, label: "readSpan" | "makeSpan") =>
        rows
          .map(
            (r) =>
              `${names(r.order)}에서는 ${q(r[label][0])}부터 ${q(r[label][1])}까지`,
          )
          .join(", ");
      return solution(
        orderAnswer([0, ...order], positions),
        mark(
          `전체 ${q(t)}명이 ${q(w)}칸이므로 한 칸은 ${q(one)}명이다. 관찰, 만들기, 공연, 독서의 길이는 차례로 ${list(widths)}칸이다. 관찰이 끝나는 위치는 어느 순서에서나 ${q(first)} 눈금이다.`,
          "한 칸이 뜻하는 인원을 구했다.",
          "인원수의 비를 같은 비의 칸 수로 나타내어도 된다.",
          "각 조각에 표지가 있는 눈금을 그 조각 길이로 썼다.",
        ),
        mark(
          `남은 세 조각은 첫 자리에 올 것이 세 가지이고, 나머지 두 조각의 순서가 두 가지씩이어서 모두 여섯 순서이다. 독서 앞 조각 길이를 합해 독서의 시작을 정하면 독서 범위는 ${spans(trials, "readSpan")}이다. 사이에 ${q(read)} 눈금이 들어가는 ${reading.map((r) => names(r.order)).join(" 또는 ")}만 남는다.`,
          "독서 표지를 적용해 가능한 순서를 일부 확인했다.",
          "독서가 끝이나 가운데인 경우로 나눠 시작점과 끝점을 비교해도 된다.",
          "독서 경계가 표지 눈금과 겹치는 경우도 남겼다.",
        ),
        mark(
          `남은 순서에서 만들기 범위는 ${spans(reading, "makeSpan")}이다. 사이에 만들기 표지 ${q(make)}가 들어가는 것은 ${names(order)} 뿐이다. 관찰 뒤에 이 순서를 붙이고 조각 길이를 누적하면 세 경계는 ${list(positions)}칸 눈금이다.`,
          "두 표지에 모두 맞는 순서를 찾아냈다.",
          "만들기에 맞는 순서 목록을 따로 써서 독서 목록과 대조해도 된다.",
          "독서 조건만 맞는 순서를 그대로 답으로 삼았다.",
        ),
      );
    },
    check([a, b, c, d, w, read, make]) {
      const counts = [a, b, c, d];
      const widths = counts.map((v) => (w * v) / sum(counts));
      requireCondition(
        widths.every((v) => v > 0) && allIntegers(...widths, sum(counts) / w),
      );
      const trials = [1, 2, 3].flatMap((i) =>
        [1, 2, 3].filter((j) => j !== i).map((j) => [0, i, j, 6 - i - j]),
      );
      const fits = (order: number[], tag: number, k: number) => {
        const i = order.indexOf(tag);
        const end = sum(order.slice(0, i + 1).map((v) => widths[v]));
        return 2 * (end - widths[tag]) < 2 * k && 2 * k < 2 * end;
      };
      const r = trials.filter((order) => fits(order, 3, read));
      const m = trials.filter((order) => fits(order, 1, make));
      const both = r.filter((order) => fits(order, 1, make));
      requireCondition(r.length > 1 && m.length > 1 && both.length === 1);
      const [order] = both;
      const positions = [1, 2, 3].map((i) =>
        sum(order.slice(0, i).map((v) => widths[v])),
      );
      return proof(
        orderAnswer(order, positions),
        [list(widths), widths[0]],
        [
          read,
          ...r.map((o) =>
            o
              .slice(1)
              .map((i) => circleNames[i])
              .join(" → "),
          ),
        ],
        [make, list(positions)],
      );
    },
  }),
  family({
    key: "least-worst-angle-error",
    lesson: 4,
    title: "가장 많이 어긋나는 원 조각의 오차 줄이기",
    difficulty: "심화상",
    insight:
      "가운데 조각은 두 경계의 이동을 모두 받으므로 각 경계를 따로 반올림하지 않고 네 배치의 조각 오차를 비교한다.",
    prerequisites: ["e6-1-5-3-c3", "e6-1-5-2-c2", "e4-1-2-4-c2"],
    prompt: text`구경, 체험, 휴식 신청이 각각 $@$명, $@$명, $@$명이다. 원그래프의 한 바퀴 $360^{\circ}$를 인원에 비례해 위에서부터 시계 방향으로 이 순서대로 나눈다. 인쇄할 때 두 안쪽 경계는 각각 정확한 위치 바로 앞과 바로 뒤의 $10^{\circ}$ 간격 눈금 중 하나에만 놓을 수 있다. 위를 $0^{\circ}$로 한다. 조각마다 정확한 각도와 인쇄 각도의 차의 크기를 재서, 셋 중 가장 큰 차가 최소가 되게 하려 한다. 이때 두 경계 눈금과 가장 큰 차를 구하시오.`,
    editions: [
      [23, 38, 59],
      [29, 27, 64],
      [44, 35, 41],
      [21, 51, 48],
    ],
    explain([a, b, c]) {
      const total = a + b + c,
        v = [a, b, c].map((n) => (360 * n) / total);
      const [first, second] = [v[0], v[0] + v[1]];
      const brackets = (n: number) => [
        10 * Math.floor(n / 10),
        10 * Math.ceil(n / 10),
      ];
      const choices = brackets(first).flatMap((x) =>
        brackets(second).map((y) => ({
          x,
          y,
          max: Math.max(
            ...[x, y - x, 360 - y].map((n, i) => Math.abs(n - v[i])),
          ),
        })),
      );
      const best = choices.toSorted((a, b) => a.max - b.max)[0];
      return solution(
        roundingAnswer(best.x, best.y, best.max),
        mark(
          `전체 ${q(total)}명을 기준으로 구경, 체험, 휴식에 배정할 정확한 각도는 ${angles(v)}이다. 따라서 정확한 경계는 위에서 ${deg(first)}와 ${deg(second)}이다.`,
          "정확한 조각 각도를 구하고 하나 이상의 경계를 찾았다.",
          "첫 경계는 구경 비율로, 둘째 경계는 구경과 체험의 합친 비율로 바로 구해도 된다.",
          "둘째 조각 각도를 위에서 센 둘째 경계로 썼다.",
        ),
        mark(
          `경계가 ${angles([choices[0].x, choices[0].y])}라면 세 조각은 ${angles([choices[0].x, choices[0].y - choices[0].x, 360 - choices[0].y])}이다. 가운데 조각 각도는 두 경계의 차이이므로 두 경계가 어느 쪽으로 움직이는지에 모두 영향을 받는다. 세 조각을 정확한 각도와 각각 비교한다.`,
          "경계 한 쌍에서 인쇄 각도 세 개를 제대로 구했다.",
          "각 경계가 이동한 방향과 양을 써 가운데 조각의 변화를 구해도 된다.",
          "인쇄할 두 눈금 각각의 오차만 비교했다.",
        ),
        mark(
          `두 경계에는 각각 두 선택이 있어 네 배치뿐이다. ${choices.map(({ x, y, max }) => `${deg(x)}와 ${deg(y)}에서는 ${deg(max)}`).join(", ")}가 가장 큰 조각 각도 차이다. 이 중 가장 작은 값은 ${deg(best.max)}이며 두 경계는 ${deg(best.x)}와 ${deg(best.y)}이다.`,
          "여러 배치의 가장 큰 조각 각도 차를 비교했다.",
          "각 배치의 세 오차를 표에 적고 행마다 가장 큰 값을 골라 비교해도 된다.",
          "개별 오차가 가장 작은 조각 하나를 기준으로 골랐다.",
        ),
      );
    },
    check([a, b, c]) {
      const t = a + b + c,
        expected = [a, b, c].map((n) => (n * 360) / t);
      const [l, m] = [expected[0], 360 - expected[2]];
      requireCondition(
        expected.every((n) => n > 0) &&
          allIntegers(...expected) &&
          l % 10 !== 0 &&
          m % 10 !== 0,
      );
      const options = range(0, 36).map((k) => 10 * k);
      const trials = options
        .filter((x) => Math.abs(x - l) < 10)
        .flatMap((x) =>
          options
            .filter((y) => Math.abs(y - m) < 10 && y > x && y < 360 && x > 0)
            .map((y) => {
              const da = x - l,
                db = y - m;
              return {
                x,
                y,
                error: Math.max(Math.abs(da), Math.abs(db - da), Math.abs(db)),
              };
            }),
        );
      requireCondition(trials.length === 4);
      const max = Math.min(...trials.map((r) => r.error));
      const best = trials.filter((r) => r.error === max);
      requireCondition(best.length === 1);
      const [{ x, y }] = best;
      const first = trials[0];
      return proof(
        roundingAnswer(x, y, max),
        [angles(expected), deg(l), deg(m)],
        angles([first.x, first.y - first.x, 360 - first.y]),
        [...trials.map((r) => deg(r.error)), deg(max)],
      );
    },
  }),
];
