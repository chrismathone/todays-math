import {
  allIntegers,
  family,
  list,
  mark,
  p,
  proof,
  q,
  range,
  requireCondition,
  solution,
  text,
} from "./shared";

const pictureAnswer = (a: number, b: number) =>
  `가 ${q(a)}개 증가, 나 ${q(b)}개 증가, ${a > b ? "가" : "나"} 모둠이 ${q(Math.abs(a - b))}개 더 늘었다`;
const axisAnswer = (a: number, b: number) =>
  `첫날 ${q(a)}권, 둘째 날 ${q(b)}권, 차이 ${q(b - a)}권, 두 배가 아니다`;
const days = ["월요일", "화요일", "수요일", "목요일"];
const cumulativeAnswer = (v: number[], peak: number) =>
  `날짜별 ${list(v)}개, ${days[peak]} ${q(v[peak])}개로 가장 많다`;
const interval = (i: number) => (i === 0 ? "앞 구간" : "뒤 구간");
const rateAnswer = (r: number, g: number, x: number, y: number) =>
  `변화량이 큰 곳은 ${interval(g)}, 십 분당 ${q(x)}밀리미터와 ${q(y)}밀리미터여서 더 빠른 곳은 ${interval(r)}`;
const orderAnswer = (v: number[]) => `월요일부터 차례로 ${list(v)}대`;
const reversalAnswer = (n: number, a: number, b: number) =>
  `나의 오전 신청은 최소 ${q(n)}명, 그때 택한 수는 가 ${q(a)}명, 나 ${q(b)}명`;

export const compareGraphs = [
  family({
    key: "unlike-picture-keys",
    lesson: 5,
    title: "범례가 다른 두 그림그래프의 증가 비교",
    difficulty: "심화하",
    insight:
      "그림 수의 증가를 그래프별 범례로 환산한 뒤 같은 단위의 막대에서 실제 변화량을 비교한다.",
    prerequisites: ["e3-2-6-1-c3", "e4-1-5-3-c2"],
    prompt: text`재활용 병 수를 그림그래프로 나타냈다. 가 모둠의 그림 하나는 병 $@$개이고 처음 $@$개, 다음 $@$개의 그림이 있다. 나 모둠의 그림 하나는 병 $@$개이고 처음 $@$개, 다음 $@$개의 그림이 있다. 그림 수를 더 많이 늘린 모둠이 실제 병 수도 더 많이 늘렸다고 할 수 있는지, 각 증가량과 그 차이를 계산해 판단하시오. 실제 병 수 증가량을 한 그래프에서 비교하려면 어떤 그래프와 눈금이 알맞은지 설명하시오.`,
    editions: [
      [8, 3, 6, 5, 2, 6],
      [9, 2, 4, 4, 3, 7],
      [4, 3, 8, 12, 2, 4],
      [6, 4, 10, 14, 3, 6],
    ],
    explain([u, a, b, v, c, d]) {
      const x = (b - a) * u,
        y = (d - c) * v;
      return solution(
        pictureAnswer(x, y),
        mark(
          `가 모둠의 그림 수는 ${q(b - a)}개 늘었다. 가의 범례에서는 그림 하나가 병 ${q(u)}개이므로 실제로 늘어난 병은 ${q(x)}개이다.`,
          "가에서 그림 수가 몇 개 늘었는지 구했다.",
          "가의 전후 그림을 각각 병 수로 바꿔 뺄 수도 있다.",
          "가의 그림 수 증가를 병 수 증가로 적었다.",
        ),
        mark(
          `나 모둠의 그림 수는 ${q(d - c)}개 늘고 그림 하나가 병 ${q(v)}개이므로 병은 ${q(y)}개 늘었다. 그림이 더 많이 늘어난 ${b - a > d - c ? "가" : "나"}와 달리 실제 병은 ${x > y ? "가" : "나"}가 ${q(Math.abs(x - y))}개 더 많이 늘었다.`,
          "나의 범례를 이용하여 나의 증가량을 구했다.",
          "두 증가량을 같은 수의 병을 나타내는 그림으로 바꾸어도 된다.",
          "두 그래프에 한 가지 범례를 공통으로 적용했다.",
        ),
        mark(
          `막대그래프에서 두 모둠의 실제 증가량을 같은 세로 눈금에 그리면 차이가 바로 보인다. 눈금은 둘 다 병 한 개 또는 같은 수의 병을 나타내고, 같은 영점에서 막대를 시작한다.`,
          "같은 막대그래프로 실제 병 수 증가량을 비교해야 함을 설명했다.",
          "병 수를 같은 눈금으로 바로 읽을 수 있는 막대그래프로 나타내면 된다.",
          "두 모둠의 막대에 서로 다른 세로 눈금을 붙였다.",
        ),
      );
    },
    check([u, a, b, v, c, d]) {
      const x = b * u - a * u,
        y = d * v - c * v;
      requireCondition(
        u > 0 && v > 0 && b > a && d > c && (b - a - (d - c)) * (x - y) < 0,
      );
      return proof(
        pictureAnswer(x, y),
        [b - a, u, x],
        [d - c, v, y, Math.abs(x - y)],
        ["막대그래프", "같은 세로 눈금"],
      );
    },
  }),
  family({
    key: "truncated-bar-multiples",
    lesson: 5,
    title: "막대의 아래를 생략했을 때 두 배로 보이는 까닭",
    difficulty: "심화하",
    insight:
      "잘린 높이는 기준 눈금에서부터의 차이다. 실제 수로 다시 바꿔 차이와 배가 생략에 각각 어떻게 달라지는지 판단한다.",
    prerequisites: ["e4-1-5-3-c2", "e4-2-5-2-c1", "e6-1-4-1-c2"],
    prompt: text`책을 대출한 권수를 나타낸 두 막대에서 $0$부터 $@$권까지의 아랫부분은 똑같이 생략했다. 생략한 곳 위로 드러난 높이는 첫날 $@$권에 해당하고 둘째 날 $@$권에 해당한다. 둘째 날의 보이는 부분이 첫날의 두 배이므로 실제 대출도 두 배라는 주장에 대해 판단하시오. 이틀의 대출 권수와 차이를 구하고, 실제 대출 권수의 배를 높이만으로 비교하려면 어떤 막대그래프를 쓰는 것이 알맞은지 설명하시오.`,
    editions: [
      [32, 8, 16],
      [24, 12, 24],
      [48, 18, 36],
      [56, 14, 28],
    ],
    explain([base, x, y]) {
      const a = base + x,
        b = base + y;
      return solution(
        axisAnswer(a, b),
        mark(
          `보이는 막대는 생략한 ${q(base)}권 위부터 잰 높이이다. 두 날에 모두 그 값을 되돌려 더하면 첫날 ${q(a)}권, 둘째 날 ${q(b)}권이다.`,
          "생략한 기준 권수를 더해 실제 권수를 하나 이상 구했다.",
          "막대 꼭대기의 눈금을 읽어 생략한 몫을 포함해도 된다.",
          "보이는 막대 높이를 그대로 실제 대출 권수로 읽었다.",
        ),
        mark(
          `둘째 날과 첫날의 차이는 ${q(b - a)}권이다. 두 날에 같은 권수를 더해도 차이는 유지된다. 하지만 첫날 실제 권수의 두 배는 ${q(2 * a)}권으로 둘째 날의 ${q(b)}권과 다르다.`,
          "실제 권수 차이 또는 두 배 비교를 정확히 구했다.",
          "같은 권수만큼 줄인 두 수에서는 원래의 배가 유지되지 않음을 보일 수 있다.",
          "같은 기준을 생략했으니 배도 그대로라고 했다.",
        ),
        mark(
          `두 높이를 곧바로 권수의 배로 비교하려면 같은 크기의 권수 눈금을 사용하고 두 막대를 모두 ${q(0)}권에서 시작한다. 그러면 생략된 권수 없이 각 막대의 전체 높이가 곧 실제 권수를 뜻한다.`,
          "한 그래프의 두 막대가 같은 영점에서 시작해야 함을 설명했다.",
          "실제 권수를 같은 범례의 그림 개수로 비교하는 방법도 가능하다.",
          "두 막대를 서로 다른 기준점에서 시작했다.",
        ),
      );
    },
    check([k, x, y]) {
      requireCondition(k > 0 && x > 0 && y === 2 * x);
      const a = k + x,
        b = 2 * a - k;
      return proof(
        axisAnswer(a, b),
        [k, a, b],
        [y - x, 2 * a, b],
        [0, "각 막대의 전체 높이"],
      );
    },
  }),
  family({
    key: "cumulative-versus-daily",
    lesson: 5,
    title: "누적 선에서 하루치 막대 되살리기",
    difficulty: "심화중",
    insight:
      "누적값이 가장 큰 날과 하루 증가량이 가장 큰 날을 구별하고, 이웃한 두 점의 높이 차를 막대 높이로 옮긴다.",
    prerequisites: ["e4-2-5-2-c2", "e4-1-5-3-c2"],
    prompt: text`봉사반은 월요일 아침에 빈 상자를 놓고 새로 모은 배지를 넣었다. 날마다 마칠 때 배지가 몇 개 쌓였는지 기록해 꺾은선그래프로 이었다. 월요일부터 목요일까지 누적값은 차례로 $@$개, $@$개, $@$개, $@$개이다. 배지는 빼지 않았다. 날짜별로 새로 넣은 개수와 가장 많이 넣은 날을 구하고, 하루치 개수를 바로 비교하려면 어떤 자료의 그래프를 그려야 하는지 설명하시오.`,
    editions: [
      [7, 21, 30, 36],
      [15, 23, 33, 42],
      [5, 14, 32, 44],
      [9, 17, 29, 46],
    ],
    explain([a, b, c, d]) {
      const v = [a, b - a, c - b, d - c];
      const peak = v.indexOf(Math.max(...v));
      return solution(
        cumulativeAnswer(v, peak),
        mark(
          `꺾은선의 점은 그날 하루치가 아니라 그날까지 모인 전체이다. 시작할 때 상자가 비어 있었으므로 월요일 하루치는 ${q(a)}개이고, 나머지 날은 전날 값과의 차이를 읽어야 한다.`,
          "누적값의 뜻과 월요일 하루치를 구분했다.",
          "월요일 아침에 누적값이 영인 점을 덧붙여 모든 날짜의 차로 계산해도 된다.",
          "가장 높은 점에 해당하는 날을 바로 골랐다.",
        ),
        mark(
          `하루치의 순서는 월요일부터 ${list(v)}개이다. 이 값 중 가장 큰 것은 ${days[peak]}의 ${q(v[peak])}개이다. 목요일에 누적값이 가장 커도 그날에 가장 많이 넣었다는 뜻은 아니다.`,
          "이웃한 누적값의 차로 두 날 이상 하루치를 구했다.",
          "꺾은선의 한 구간마다 늘어난 높이를 읽어 비교해도 된다.",
          "각 날짜에서 모두 월요일 값만 빼 하루치를 구했다.",
        ),
        mark(
          `날짜마다 새로 넣은 개수로 막대그래프를 그리면 막대 높이 자체가 하루치가 되어 가장 높은 막대가 가장 많이 넣은 날이다. 누적 꺾은선그래프에서는 점의 높이 대신 이웃한 점들의 높이 차를 비교해야 한다.`,
          "막대에 표시할 자료를 누적값과 구분했다.",
          "하루치만 세로축에 둔 그래프와 누적 그래프를 나란히 그려 비교해도 된다.",
          "누적값을 그대로 막대로 옮기면 하루치를 직접 볼 수 있다고 했다.",
        ),
      );
    },
    check([a, b, c, d]) {
      requireCondition(0 < a && a < b && b < c && c < d);
      const ends = [a, b, c, d];
      const v = ends.map(
        (e, i) =>
          range(1, d).filter(
            (badge) => badge <= e && ends.findIndex((k) => badge <= k) === i,
          ).length,
      );
      const peak = v
        .map((n, i) => ({ n, i }))
        .filter(({ n }) => n === Math.max(...v));
      requireCondition(peak.length === 1);
      return proof(
        cumulativeAnswer(v, peak[0].i),
        [a, "전날 값과의 차이"],
        [list(v), days[peak[0].i]],
        ["막대그래프", "새로 넣은 개수"],
      );
    },
  }),
  family({
    key: "unequal-time-spacing",
    lesson: 5,
    title: "회차 간격이 같은 선과 실제 시간의 변화율",
    difficulty: "심화중",
    insight:
      "측정 회차의 세로 변화와 같은 시간당 변화는 다르므로 구간 길이를 맞춰 읽고 그래프 축을 고른다.",
    prerequisites: ["e4-2-5-1-c1", "e4-2-5-2-c2", "e6-1-4-4-c1"],
    prompt: text`물을 받는 통의 높이를 세 번 잰 값은 $@$밀리미터, $@$밀리미터, $@$밀리미터이다. 처음에서 둘째까지 $@$분, 둘째에서 셋째까지 $@$분이 지났다. 구간 안에서는 높이가 일정한 빠르기로 늘었다. 측정 회차를 같은 간격으로 놓은 기록에서는 높이 변화량이 큰 구간이 더 가파르다. 변화량이 큰 구간과 같은 시간 동안 더 빠르게 높아진 구간을 구분하고, 십 분당 높이 증가와 함께 실제 빠르기 비교에 알맞은 가로축을 설명하시오.`,
    editions: [
      [10, 22, 42, 20, 50],
      [9, 30, 39, 70, 10],
      [14, 29, 53, 30, 80],
      [20, 46, 62, 130, 40],
    ],
    explain([a, b, c, t, u]) {
      const x = b - a,
        y = c - b,
        r = (10 * x) / t,
        s = (10 * y) / u;
      const gain = x > y ? 0 : 1,
        quick = r > s ? 0 : 1;
      return solution(
        rateAnswer(quick, gain, r, s),
        mark(
          `높이의 변화량은 앞 구간 ${q(x)}밀리미터, 뒤 구간 ${q(y)}밀리미터이다. 회차가 같은 간격이면 높이 변화가 큰 ${interval(gain)}의 선이 더 가파르게 보인다.`,
          "이웃한 측정값을 빼서 두 변화량을 비교했다.",
          "같은 회차 간격에서 두 선이 각각 세로로 몇 칸 올라가는지 세어도 된다.",
          "셋째의 높이를 뒤 구간의 변화량으로 보았다.",
        ),
        mark(
          `앞 구간은 ${q(t)}분, 뒤 구간은 ${q(u)}분이 걸렸다. 각 변화량을 걸린 시간에 맞추어 십 분당으로 바꾸면 ${q(r)}밀리미터와 ${q(s)}밀리미터이다. 따라서 같은 시간 동안의 증가가 더 큰 곳은 ${interval(quick)}이다.`,
          "한 구간의 증가량을 십 분당 값으로 바꾸었다.",
          "두 구간에서 실제 시간이 같아지도록 시간과 높이 증가를 같은 배로 늘려 비교해도 된다.",
          "시간이 서로 다른데 높이 증가량만 가지고 빠르기를 비교했다.",
        ),
        mark(
          `실제 빠르기를 선의 모습으로 비교하려면 가로축에 측정 회차가 아닌 경과 시간을 두고 같은 시간 간격에 같은 가로 길이를 준다. 세 점은 처음, ${q(t)}분 뒤, ${q(t + u)}분 뒤에 찍어 잇는다.`,
          "시간 간격이 실제 길이와 대응하는 그래프를 골랐다.",
          "처음을 영 분으로 놓고 누적 시간을 가로축에 쓰는 방법도 같다.",
          "가로축에 두 구간을 똑같은 간격으로 그린다.",
        ),
      );
    },
    check([a, b, c, t, u]) {
      const x = b - a,
        y = c - b;
      requireCondition(
        x > 0 && y > 0 && t > 0 && u > 0 && (x - y) * (u * x - t * y) < 0,
      );
      const scaled = [(x * 10) / t, (y * 10) / u];
      requireCondition(allIntegers(...scaled));
      return proof(
        rateAnswer(u * x > t * y ? 0 : 1, x > y ? 0 : 1, scaled[0], scaled[1]),
        [x, y, interval(x > y ? 0 : 1)],
        [t, u, ...scaled],
        [t, t + u, "경과 시간"],
      );
    },
  }),
  family({
    key: "recover-day-order",
    lesson: 5,
    title: "크기순 막대와 변화 기록으로 날짜 차례 복원하기",
    difficulty: "심화상",
    insight:
      "막대의 값 집합과 선의 오르내림을 교차해 가능한 순열을 좁히고, 두 상승량의 합과 차를 함께 적용한다.",
    prerequisites: ["e4-1-5-3-c1", "e4-2-5-2-c2", "e6-1-4-1-c1"],
    prompt: text`월요일부터 목요일까지 수리한 자전거 수를 날짜 이름 없이 작은 값부터 막대그래프로 그리니 $@$대, $@$대, $@$대, $@$대이다. 날짜 순서대로 이은 꺾은선그래프에서는 월요일에서 화요일로 늘고, 화요일에서 수요일로 줄고, 수요일에서 목요일로 늘었다. 두 번 늘어난 양의 합이 $@$대이고 첫 증가량이 두 번째보다 $@$대 크다. 월요일부터 목요일까지 수리한 수를 순서대로 구하고, 두 그래프의 정보로 순서를 어떻게 하나로 정할 수 있는지 설명하시오.`,
    editions: [
      [14, 19, 25, 32, 24, 2],
      [12, 15, 21, 29, 23, 5],
      [16, 22, 31, 43, 36, 6],
      [11, 17, 26, 38, 36, 6],
    ],
    explain([a, b, c, d, s, delta]) {
      const up1 = (s + delta) / 2,
        up2 = (s - delta) / 2;
      const vals = [a, b, c, d];
      const first = vals.flatMap((x) =>
        vals.filter((y) => y - x === up1).map((y) => [x, y]),
      );
      const late = vals.flatMap((x) =>
        vals.filter((y) => y - x === up2).map((y) => [x, y]),
      );
      const labels = (pairs: number[][]) =>
        pairs.map((v) => q(text`${v[0]}\to${v[1]}`)).join(", ");
      const serial = first.flatMap((p1) =>
        late.flatMap((p2) =>
          new Set([...p1, ...p2]).size === 4 && p1[1] > p2[0]
            ? [[...p1, ...p2]]
            : [],
        ),
      )[0];
      return solution(
        orderAnswer(serial),
        mark(
          `두 증가량의 합은 ${q(s)}대이다. 첫 증가량이 두 번째보다 ${q(delta)}대 크므로 먼저 합에서 그 차이를 빼고 둘로 나누면 두 번째 증가량 ${q(up2)}대를 얻는다. 첫 증가는 이에 차이를 더한 ${q(up1)}대이다.`,
          "합과 차를 이용해 두 증가량 중 하나를 구했다.",
          "합에 차이를 더하여 둘로 나눈 뒤 첫 증가량부터 구해도 된다.",
          "두 증가량이 서로 같다고 보고 단순히 합을 반으로 나누었다.",
        ),
        mark(
          `막대 높이로 가능한 값은 ${list(vals)}뿐이다. 첫 증가량이 되는 막대 값의 쌍은 ${labels(first)}이고, 뒤의 증가량이 되는 쌍은 ${labels(late)}이다. 같은 막대 값은 두 날짜에 한꺼번에 쓸 수 없다.`,
          "한 증가량과 맞는 막대 값의 짝을 찾았다.",
          "네 값의 짝마다 큰 값에서 작은 값을 빼 두 증가량에 맞는 짝을 골라도 된다.",
          "크기순으로 나열한 막대를 날짜순으로 해석했다.",
        ),
        mark(
          `겹치는 값이 없는 짝을 연결하되 첫 짝의 끝이 다음 짝의 시작보다 커야 화요일에서 수요일로 줄어든다. 이 조건을 함께 만족하는 차례는 ${list(serial)}대뿐이다. 따라서 막대그래프의 네 값과 꺾은선그래프의 변화가 모두 맞는 날짜 차례가 정해진다.`,
          "찾은 차례가 두 번의 증가와 중간 감소를 모두 만족함을 확인했다.",
          "시간 순서 후보를 모두 써서 두 증가량의 합과 차를 직접 검사해도 된다.",
          "가운데 구간이 증가하는 배치를 남겼다.",
        ),
      );
    },
    check([a, b, c, d, s, delta]) {
      const values = [a, b, c, d];
      requireCondition(
        a > 0 && a < b && b < c && c < d && s > delta && delta > 0,
      );
      const orders = values
        .flatMap((w) =>
          values.flatMap((x) =>
            values.flatMap((y) => values.map((z) => [w, x, y, z])),
          ),
        )
        .filter(
          (v) =>
            new Set(v).size === 4 && v[0] < v[1] && v[1] > v[2] && v[2] < v[3],
        );
      const found = orders.filter(
        ([w, x, y, z]) => x - w + z - y === s && x - w - (z - y) === delta,
      );
      requireCondition(found.length === 1);
      const [v] = found;
      const first = values.flatMap((n) =>
        values
          .filter((e) => e - n === v[1] - v[0])
          .map((e) => q(text`${n}\to${e}`)),
      );
      const late = values.flatMap((n) =>
        values
          .filter((e) => e - n === v[3] - v[2])
          .map((e) => q(text`${n}\to${e}`)),
      );
      return proof(
        orderAnswer(v),
        [v[1] - v[0], v[3] - v[2]],
        [...first, ...late],
        list(v),
      );
    },
  }),
  family({
    key: "composition-reversal",
    lesson: 5,
    title: "두 띠의 비교 결과가 하루 합계에서 뒤집히는 조건",
    difficulty: "심화상",
    insight:
      "시간대 안의 비율은 각각 낮지만 고정된 전체에서 비율이 높은 시간대에 묶음을 옮길 때 합계가 얼마나 증가하는지 따진다.",
    prerequisites: ["e6-1-5-1-c2", "e6-1-5-3-c2", "e6-1-4-6-c2", "e4-1-5-3-c1"],
    prompt: text`두 공연장 가와 나에서 각각 $@$명이 오전 공연 또는 오후 공연을 한 번씩 신청했다. 각 시간대에서 음성 안내를 함께 선택한 비율을 띠그래프로 나타냈다. 가의 오전 신청자는 $@$명이고, 가의 음성 안내 비율은 오전 $@\%$, 오후 $@\%$이다. 나의 비율은 오전 $@\%$, 오후 $@\%$이다. 나의 오전과 오후 신청자는 모두 $@$명씩의 묶음으로만 신청하며 두 시간대 모두 신청자가 있다. 시간대별로는 나의 음성 안내 비율이 모두 낮지만, 하루 전체에서 나의 음성 안내 선택 인원이 가보다 많아질 수 있다. 그러려면 나의 오전 신청자가 최소 몇 명이어야 하는가? 그때 두 곳의 하루 선택 인원과, 시간대별 띠그래프만 비교할 때 이 결과가 보이지 않는 까닭을 설명하시오.`,
    editions: [
      [100, 30, 60, 30, 50, 20, 10],
      [100, 40, 70, 25, 60, 20, 10],
      [120, 60, 65, 35, 60, 30, 10],
      [80, 20, 80, 30, 60, 20, 10],
    ],
    explain([n, m, ah, al, bh, bl, pack]) {
      const first = (m * ah) / 100,
        second = ((n - m) * al) / 100,
        a = first + second;
      const baseline = (n * bl) / 100,
        gain = (pack * (bh - bl)) / 100;
      const k = Math.floor((a - baseline) / gain) + 1;
      const x = k * pack,
        b = baseline + k * gain;
      return solution(
        reversalAnswer(x, a, b),
        mark(
          `가의 오전과 오후 띠는 각각 다른 시간대의 전체를 뜻한다. 오전 ${q(m)}명의 ${p(ah)}는 ${q(first)}명, 오후 ${q(n - m)}명의 ${p(al)}는 ${q(second)}명이므로 가에서 하루에 선택한 사람은 ${q(a)}명이다.`,
          "가의 한 시간대 선택 인원을 해당 시간대 신청 인원으로 구했다.",
          "음성 안내를 고르지 않은 인원을 구해 전체에서 빼도 된다.",
          "가의 두 백분율을 더해 하루 신청 인원에 바로 곱했다.",
        ),
        mark(
          `나에서 모두가 오후에 신청했다고 보는 계산의 출발값은 ${q(baseline)}명이다. 오후 묶음 하나를 오전으로 바꿀 때 전체 신청자는 그대로이고 선택 인원은 ${q(gain)}명씩 늘어난다. ${q(k - 1)}묶음이면 ${q(b - gain)}명으로 아직 가를 넘지 못하고, ${q(k)}묶음이면 ${q(b)}명으로 처음 넘는다.`,
          "묶음 하나가 오전으로 바뀔 때 늘어나는 인원을 구했다.",
          "오전 묶음을 하나부터 늘려 가며 두 시간대의 선택 인원 합을 표로 비교해도 된다.",
          "오전 묶음을 늘리면서 오후 묶음을 그대로 두었다.",
        ),
        mark(
          `따라서 나의 오전은 최소 ${q(x)}명이고 오후에 ${q(n - x)}명이 있어 두 시간대 모두 가능하다. 하루 인원 비교에는 ${q(a)}명과 ${q(b)}명을 같은 눈금의 막대로 그리는 것이 알맞다. 시간대별 띠의 길이는 각 시간대 안의 비율이라서, 비율이 높은 오전에 하루 신청 전체 중 얼마가 몰렸는지는 보여 주지 않는다.`,
          "오후에도 신청자가 남는지 확인하고 하루 인원을 비교했다.",
          "시간대별 신청 규모를 함께 표시해 비율과 실제 인원이 달리 움직이는 것을 설명해도 된다.",
          "시간대별 비율 순서가 하루 실제 인원 순서도 결정한다고 했다.",
        ),
      );
    },
    check([n, m, ah, al, bh, bl, pack]) {
      requireCondition(
        n > m &&
          m > 0 &&
          pack > 0 &&
          n % pack === 0 &&
          0 < bl &&
          bl < al &&
          al < ah &&
          bh < ah &&
          bh > bl &&
          ah < 100,
      );
      const a = (m * ah + (n - m) * al) / 100;
      const get = (k: number) => (k * bh + (n - k) * bl) / 100;
      const possible = range(1, n / pack - 1)
        .map((i) => i * pack)
        .filter((k) => get(k) > a);
      const x = possible[0];
      requireCondition(
        x > pack && x < n && allIntegers(a, get(x), get(x - pack)),
      );
      return proof(
        reversalAnswer(x, a, get(x)),
        [(m * ah) / 100, ((n - m) * al) / 100, a],
        [get(0), get(pack) - get(0), get(x - pack), get(x)],
        [x, n - x, "막대로"],
      );
    },
  }),
];
