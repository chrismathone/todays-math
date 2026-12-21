import {
  eq,
  family,
  list,
  m,
  mark,
  only,
  prerequisites as p,
  range,
  times,
  verified,
} from "./shared";

const lesson = 6;

export const skipCounting = [
  family({
    key: "offset-readings-in-parallel",
    lesson,
    difficulty: "심화하",
    title: "출발점이 다른 두 계수기의 차",
    insight:
      "같은 간격으로 한 번씩 커지면 처음의 차가 보존된다는 점을 써서 두 번째 계수기의 도착값을 추론한다.",
    prerequisites: [p.places, p.subtract],
    prompt:
      "계수기 가는 $@$에서, 계수기 나는 $@$에서 시작한다. 두 계수기 모두 버튼을 한 번 누를 때마다 $@$씩 더해지며, 두 버튼을 언제나 함께 누른다. 가의 표시가 $@$가 되었을 때 나의 수와 두 표시의 차를 구하고, 도중에 만의 자리 숫자가 바뀌어도 차가 유지되는 까닭을 설명하시오.",
    editions: [
      [197400, 198900, 300, 200400],
      [298200, 300000, 600, 301800],
      [396100, 399600, 700, 402400],
      [496500, 501400, 700, 503500],
    ],
    answer: ([b, gap]) =>
      `나는 ${m(b)}를 표시하고 두 표시의 차는 ${m(gap)}이다.`,
    model([a, b, step, end]) {
      const diff = b - a,
        move = end - a,
        destination = end + diff;
      return [
        [destination, diff],
        mark(
          `처음 두 표시의 차는 ${eq(`${b}-${a}`, diff)}이다.`,
          "같은 자리를 맞추어 시작 수의 차를 구한다.",
          "가에서 나의 시작 수까지 얼마나 더해야 하는지 찾아도 된다.",
          "두 시작 수를 더해 차를 구한다.",
        ),
        mark(
          `한 번씩 함께 누르면 두 표시가 모두 ${m(step)}만큼 늘어 차가 그대로이다. 가가 늘어난 양 ${m(move)}만큼 나도 늘며, 만의 자리에서 받아올림이 생겨도 각각 더해지는 양은 같다.`,
          "둘 다 같은 간격만큼 커짐을 설명한다.",
          "가는 몇 번 뛰었는지 구해 나도 같은 횟수만큼 뛰게 계산해도 된다.",
          "만의 자리가 먼저 바뀌는 쪽에서 간격도 달라진다고 본다.",
        ),
        mark(
          `가의 수 ${m(end)}에 처음 차 ${m(diff)}를 더하면 나의 수 ${eq(`${end}+${diff}`, destination)}가 된다.`,
          "처음 차를 마지막 가의 수에 더한다.",
          "나의 처음 수에 가와 같은 양을 더해 확인한다.",
          "나의 처음 수에 두 수의 차만 한 번 더한다.",
        ),
      ];
    },
    check([a, b, step, end]) {
      const moves = only(range(1, 30).filter((n) => a + n * step === end));
      const after = b + moves * step;
      return verified([after, after - end], [after - end, moves * step, after]);
    },
  }),
  family({
    key: "out-and-back-counts",
    lesson,
    difficulty: "심화하",
    title: "오른쪽과 왼쪽으로 센 최종 표시",
    insight:
      "오른쪽과 왼쪽의 같은 크기 한 쌍을 소거해 이동 횟수와 순 이동량을 구별한다.",
    prerequisites: [p.places, p.subtract, p.multiply],
    prompt:
      "수판의 $@$에서 출발한다. 오른쪽이나 왼쪽으로 한 번 이동할 때 표시가 $@$씩 커지거나 작아진다. 오른쪽으로 $@$번 간 뒤 왼쪽으로 $@$번 갔다. 시작 수보다 커졌는지 작아졌는지 밝히고 도착한 수를 구하시오. 같은 간격으로 오른쪽과 왼쪽을 한 번씩 가면 어떻게 되는지도 설명하시오.",
    editions: [
      [89900, 300, 6, 2],
      [100600, 500, 3, 7],
      [298900, 800, 7, 3],
      [500300, 700, 2, 6],
    ],
    answer: ([n, direction]) =>
      `시작 수보다 ${direction > 0 ? "커졌고" : "작아졌고"}, 도착 수는 ${m(n)}이다.`,
    model([start, step, right, left]) {
      const moves = right - left,
        change = Math.abs(moves) * step;
      const end = start + moves * step;
      return [
        [end, moves],
        mark(
          `오른쪽 한 번은 ${m(step)}을 더하고 왼쪽 한 번은 그만큼 뺀다. 두 이동을 한 쌍씩 짝지으면 수가 처음 상태로 돌아간다.`,
          "반대 방향에서 같은 간격만큼 바뀜을 설명한다.",
          "오른쪽으로 간 뒤 왼쪽으로 직접 하나씩 수를 적어도 된다.",
          "두 방향 모두 같은 부호로 계산한다.",
        ),
        mark(
          `반대 방향을 짝짓고 나면 ${moves > 0 ? "오른쪽" : "왼쪽"} 이동이 ${m(Math.abs(moves))}번 남는다. 시작과 도착의 차는 ${eq(`${Math.abs(moves)}${times}${step}`, change)}이다.`,
          "더 많이 간 방향과 남은 이동 횟수 중 하나를 찾는다.",
          "오른쪽으로 움직인 전체와 왼쪽으로 움직인 전체의 차를 구한다.",
          "오른쪽과 왼쪽 이동 횟수를 합쳐 변화량을 계산한다.",
        ),
        mark(
          `시작 수에서 ${m(change)}만큼 ${moves > 0 ? "더하면" : "빼면"} 도착 수는 ${eq(`${start}${moves > 0 ? "+" : "-"}${change}`, end)}이다.`,
          "변화량을 더할지 뺄지 옳게 결정한다.",
          "도착 수에서 반대 방향으로 되돌아가 시작 수를 확인한다.",
          "옳은 변화량을 반대 방향으로 반영한다.",
        ),
      ];
    },
    check([start, step, right, left]) {
      let value = start;
      for (const n of range(1, right + left))
        value += n <= right ? step : -step;
      return verified(
        [value, right - left],
        [step, Math.abs(value - start), value],
      );
    },
  }),
  family({
    key: "one-window-counted-values",
    lesson,
    difficulty: "심화중",
    title: "창의 양 끝을 지나는 표지 세기",
    insight:
      "한 줄에서 창에 들어가는 첫 표지와 끝 표지를 각각 찾고, 이동 횟수와 표지 개수를 구별한다.",
    prerequisites: [p.places, p.remainder, p.subtract],
    prompt:
      "$@$에서 시작하여 $@$씩 계속 커지게 뛰어 센다. $@$ 이상 $@$ 미만인 수만 기록한다. 기록하는 첫 수와 마지막 수, 그리고 기록에 들어가는 수의 개수를 구하고 경계에 걸린 수를 어떻게 처리했는지 설명하시오.",
    editions: [
      [94900, 700, 97000, 100500],
      [187600, 900, 191000, 195800],
      [296300, 1400, 300000, 307500],
      [486100, 2300, 491000, 500000],
    ],
    answer: ([first, last, n]) =>
      `첫 수 ${m(first)}, 마지막 수 ${m(last)}, 모두 ${m(n)}개`,
    model([start, step, lo, hi]) {
      const a = Math.ceil((lo - start) / step);
      const b = Math.ceil((hi - start) / step) - 1;
      const first = start + a * step,
        last = start + b * step,
        n = b - a + 1;
      return [
        [first, last, n],
        mark(
          `${m(first - step)}은 아래 경계 ${m(lo)}보다 작다. 한 번 더 뛰어 ${m(first)}가 되면 아래 경계와 같거나 크므로 이 수부터 기록한다.`,
          "아래 경계와 비교하여 처음 기록할 수를 구한다.",
          "아래 경계까지의 차를 간격으로 나누어 필요한 횟수를 찾는다.",
          "아래 경계와 같은 표시를 후보에서 제외한다.",
        ),
        mark(
          `${m(last)}는 위 경계 ${m(hi)}보다 작지만 다음 수 ${m(last + step)}는 그보다 작지 않다. 위 경계와 같은 수는 기록하지 않으므로 마지막 수는 ${m(last)}이다.`,
          "위 경계보다 작은 마지막 표시를 찾는다.",
          "위 경계에 닿거나 처음 넘을 때의 바로 전 수를 써도 된다.",
          "위 경계와 같으면 기록에 넣는다.",
        ),
        mark(
          `첫 기록은 출발에서 ${m(a)}번 뛴 수이고 마지막은 ${m(b)}번 뛴 수이다. 첫 기록도 하나로 세므로 개수는 ${eq(`${b}-${a}+1`, n)}개이다.`,
          "기록될 뛰기 횟수의 처음과 끝을 맞게 구한다.",
          "첫 수부터 마지막 수까지 실제 표시를 모두 쓰고 센다.",
          "두 수 사이의 간격 수만 세고 첫 수를 빼먹는다.",
        ),
      ];
    },
    check([start, step, lo, hi]) {
      const recorded = range(0, 50)
        .map((n) => start + n * step)
        .filter((n) => n >= lo && n < hi);
      return verified(
        [recorded[0], recorded.at(-1)!, recorded.length],
        [recorded[0], recorded.at(-1)!, recorded.length],
      );
    },
  }),
  family({
    key: "alternating-counter-recovery",
    lesson,
    difficulty: "심화중",
    title: "두 번씩 묶은 버튼으로 출발값 찾기",
    insight:
      "두 간격이 번갈아 나타날 때 완성된 두 번의 묶음과 남은 한 번을 분리해 거꾸로 계산한다.",
    prerequisites: [p.places, p.multiply, p.subtract],
    prompt:
      "계수기는 처음 누를 때 $@$만큼, 다음에 누를 때 $@$만큼 더한다. 그다음부터 이 순서를 두 번씩 되풀이한다. 모두 $@$번 눌렀을 때 $@$가 되었다. 처음 수와, 바로 다음에 한 번 더 눌렀을 때 표시될 수를 구하고 설명하시오.",
    editions: [
      [800, 2100, 5, 109700],
      [1600, 400, 7, 204600],
      [2300, 500, 9, 512900],
      [1900, 1100, 7, 710200],
    ],
    answer: ([start, next]) =>
      `처음 수는 ${m(start)}, 다음 표시 수는 ${m(next)}이다.`,
    model([a, b, count, end]) {
      const pairs = Math.floor(count / 2),
        paired = pairs * (a + b),
        added = paired + a;
      const start = end - added;
      return [
        [start, end + b],
        mark(
          `처음 두 번을 묶으면 ${eq(`${a}+${b}`, a + b)}만큼 커진다. ${m(count)}번을 두 번씩 묶으면 ${m(pairs)}묶음이며 맨 끝에 한 번이 남는다.`,
          "두 번의 합이나 완성된 두 번 묶음의 수를 맞게 구한다.",
          "누른 차례를 적어 두 증가량이 각각 몇 번 등장하는지 센다.",
          "홀수 차례에 작은 수가 항상 더해진다고 가정한다.",
        ),
        mark(
          `남은 한 번은 되풀이의 첫 차례여서 ${m(a)}만큼 더한다. 늘어난 전체는 ${eq(`${paired}+${a}`, added)}이고, 이를 마지막 수에서 빼면 ${eq(`${end}-${added}`, start)}이다.`,
          "남은 한 번에 더하는 수를 정한다.",
          "마지막 수부터 실제 누른 차례를 거꾸로 따라 빼도 된다.",
          "짝이 완성된 묶음만 빼고 마지막 한 번을 무시한다.",
        ),
        mark(
          `바로 다음은 되풀이의 둘째 차례이므로 현재 수에 ${m(b)}를 더한 ${eq(`${end}+${b}`, end + b)}가 표시된다.`,
          "다음 누름이 두 번째 간격을 사용함을 쓴다.",
          "한 번 더 눌렀을 때 두 번 묶음이 완성됨을 이용한다.",
          "현재 수에 첫 간격을 한 번 더 더한다.",
        ),
      ];
    },
    check([a, b, count, end]) {
      const jumps = range(1, count).map((n) => (n % 2 ? a : b));
      const start = [...jumps]
        .reverse()
        .reduce<number>((value, step) => value - step, end);
      return verified([start, end + b], [a + b, start, end + b]);
    },
  }),
  family({
    key: "common-labels-two-number-lines",
    lesson,
    difficulty: "심화상",
    title: "두 기계가 함께 인쇄할 수 있는 번호",
    insight:
      "간격과 시작점이 다른 두 목록을 같은 범위에서 교차 확인하고, 양 끝의 포함 여부를 지켜 공통 번호의 전체를 구한다.",
    prerequisites: [p.places, p.remainder, p.subtract],
    prompt:
      "가 기계는 $@$부터 $@$씩 커지게, 나 기계는 $@$부터 $@$씩 커지게 번호를 인쇄한다. 두 기계 모두 $@$ 이상 $@$ 이하의 번호만 제출할 수 있다. 각각의 기계가 자기 차례에 인쇄할 수 있고 두 기계에 공통으로 있는 번호를 모두 구하고, 그 밖에 가능한 번호가 없는 까닭을 설명하시오.",
    editions: [
      [87300, 1200, 87900, 1800, 90000, 101500],
      [191500, 1500, 192500, 2000, 195000, 211100],
      [297200, 1400, 298600, 2100, 300000, 314500],
      [497000, 1800, 498200, 2400, 500000, 518500],
    ],
    answer: (values) => `공통으로 인쇄할 수 있는 번호는 ${list(values)}이다.`,
    model([a, da, b, db, lo, hi]) {
      const candidates = range(
        Math.ceil((lo - a) / da),
        Math.floor((hi - a) / da),
      ).map((n) => a + n * da);
      const matches = candidates.filter((n) => n >= b && (n - b) % db === 0);
      return [
        matches,
        mark(
          `가의 범위 안 첫 번호는 ${m(candidates[0])}이다. 여기서 ${m(da)}씩 더해 위 경계를 넘기 전까지 적으면 ${list(candidates)}이다. 공통 번호라면 이 목록 안에 있어야 한다.`,
          "가의 범위 안 첫 번호와 간격을 찾는다.",
          "나의 목록을 먼저 만들고 가의 번호인지 비교해도 된다.",
          "범위의 아래 경계부터 무조건 간격을 더한다.",
        ),
        mark(
          `각 후보에서 나의 첫 번호 ${m(b)}를 뺀 값은 차례로 ${list(candidates.map((n) => n - b))}이다. 나가 인쇄하려면 이 차가 ${m(db)}씩 더해 만들 수 있는 수여야 한다.`,
          "나의 시작 번호를 빼어 필요한 이동량을 구한다.",
          "나가 인쇄하는 번호를 범위 안에서 모두 적어 대조한다.",
          "시작 번호를 빼지 않고 후보 번호 자체를 간격으로 나눈다.",
        ),
        mark(
          `두 조건이 맞는 번호는 ${list(matches)}이다. 가의 범위 안 번호를 빠짐없이 목록에 넣고 나의 간격도 적용했으므로 다른 공통 번호는 없다.`,
          "두 기계에서 모두 나오는 번호를 하나 이상 찾는다.",
          "두 번호 목록을 작은 수부터 대조하면서 공통인 것만 표시한다.",
          "두 목록 중 어느 한쪽에만 있는 번호도 쓴다.",
        ),
      ];
    },
    check([a, da, b, db, lo, hi]) {
      const fromA = range(0, 100)
        .map((n) => a + n * da)
        .filter((n) => n >= lo && n <= hi);
      const fromB = new Set(
        range(0, 100)
          .map((n) => b + n * db)
          .filter((n) => n >= lo && n <= hi),
      );
      const both = fromA.filter((n) => fromB.has(n));
      return verified(both, [fromA[0], fromA[0] - b, both[0]]);
    },
  }),
  family({
    key: "third-jump-override",
    lesson,
    difficulty: "심화상",
    title: "세 번째마다 다른 간격의 고장 기록",
    insight:
      "같은 묶음 안에서 간격이 다른 위치를 분리하고, 표시 변화량과 중간 기록을 함께 사용해 감춰진 간격과 횟수를 확정한다.",
    prerequisites: [p.places, p.remainder, p.multiply, p.subtract],
    prompt:
      "계수기는 $@$부터 시작해 처음 두 번은 한 번에 $@$씩 뛰며, 세 번째에는 다른 간격으로 뛴다. 같은 세 번 묶음을 되풀이한다. 다른 간격은 $@$ 또는 $@$이고, 어느 때 $@$가 표시되었다. 멈췄을 때 $@$가 표시됐으며 누른 횟수는 $@$ 이상 $@$ 이하이다. 다른 간격과 멈출 때까지의 횟수를 구하고 중간 표시가 필요한 이유를 설명하시오.",
    editions: [
      [96000, 1000, 2000, 4000, 103000, 108000, 6, 9],
      [194000, 1500, 3000, 6000, 201500, 212000, 6, 9],
      [295900, 700, 1400, 2800, 300800, 305000, 7, 10],
      [495200, 1200, 2400, 4800, 506000, 510800, 7, 10],
    ],
    answer: ([step, count]) =>
      `다른 간격은 ${m(step)}이고 모두 ${m(count)}번 눌렀다.`,
    model([start, regular, a, b, middle, stop, lo, hi]) {
      const scales = [a, b];
      const candidates = scales.flatMap((size) =>
        range(lo, hi).flatMap((n) =>
          start +
            Math.floor(n / 3) * (2 * regular + size) +
            (n % 3) * regular ===
          stop
            ? [[size, n]]
            : [],
        ),
      );
      const found = (size: number, n: number) =>
        range(1, n - 1).some(
          (k) =>
            start +
              Math.floor(k / 3) * (2 * regular + size) +
              (k % 3) * regular ===
            middle,
        );
      const values = only(candidates.filter(([size, n]) => found(size, n)));
      const table = candidates
        .map(([size, n]) => `다른 간격 ${m(size)}일 때는 ${m(n)}번이다.`)
        .join(" ");
      const preceding = candidates
        .map(
          ([size, n]) =>
            `${m(size)}의 경우 멈추기 전 표시는 ${list(range(1, n - 1).map((k) => start + Math.floor(k / 3) * (2 * regular + size) + (k % 3) * regular))}이다.`,
        )
        .join(" ");
      return [
        values,
        mark(
          `세 번을 묶으면 보통 간격 ${m(regular)}이 두 번 들어가므로 작은 후보를 쓸 때는 ${m(2 * regular + a)}, 큰 후보를 쓸 때는 ${m(2 * regular + b)}씩 커진다. 남은 한 번이나 두 번에는 보통 간격만 더한다.`,
          "세 번마다 더해지는 두 양 중 하나를 구한다.",
          "두 경우의 표시를 처음부터 적어 세 번 주기의 길이를 찾아도 된다.",
          "세 번째의 특별 간격을 한 묶음에서 두 번 사용한다.",
        ),
        mark(
          `각 간격으로 ${m(lo)}번부터 ${m(hi)}번까지 확인해 ${m(stop)}에 닿는 후보만 남긴다. ${table}`,
          "마지막 표시를 맞추는 후보 하나를 찾는다.",
          "세 번 단위의 몫과 남은 횟수를 각각 구해 마지막 표시를 검산한다.",
          "마지막 표시가 맞더라도 횟수가 허용된 범위를 벗어나는 경우를 넣는다.",
        ),
        mark(
          `${preceding} 따라서 ${m(middle)}가 들어 있는 경우는 다른 간격 ${m(values[0])}으로 ${m(values[1])}번 누른 경우이다. 마지막 표시만 맞춘 후보 중에서도 중간 표시가 맞는 것을 골라야 한다.`,
          "한 후보에서 중간 표시가 있었는지 확인한다.",
          "처음부터 두 표시가 나타나는 차례를 각각 기록해 일치하는 간격을 찾는다.",
          "끝 표시만 맞으면 중간 기록도 맞았다고 간주한다.",
        ),
      ];
    },
    check([start, regular, a, b, middle, stop, lo, hi]) {
      const options = [a, b].flatMap((size) => {
        let value = start;
        const seen = new Set<number>();
        return range(1, hi).flatMap((n) => {
          value += n % 3 ? regular : size;
          const matches = n >= lo && value === stop && seen.has(middle);
          seen.add(value);
          return matches ? [[size, n]] : [];
        });
      });
      const values = only(options);
      return verified(values, [regular * 2 + a, values[1], middle]);
    },
  }),
];
