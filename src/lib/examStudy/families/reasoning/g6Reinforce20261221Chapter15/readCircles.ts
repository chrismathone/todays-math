import {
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

const ratioAnswer = (a: number, b: number, c: number) =>
  `낮 ${p(a)}, 저녁 ${p(b)}, 야간 ${p(c)}`;
const areaAnswer = (a: number, b: number) =>
  `가 ${q(a)}제곱센티미터, 나 ${q(b)}제곱센티미터, ${a > b ? "가" : "나"} 조각이 ${q(Math.abs(a - b))}제곱센티미터 더 넓다`;
const roundedAnswer = (a: number, b: number) =>
  `제작 ${q(a)}명, 안내 ${q(b)}명`;
const nestedAnswer = (n: number) => `두 조각을 합하면 원 전체의 ${p(n)}`;
const populationAnswer = (n: number, a: number, b: number) =>
  `전체 ${q(n)}명, 그림 ${q(a)}명, 연극 ${q(b)}명`;
const recoveryAnswer = (a: number, b: number, c: number) =>
  `버스 ${q(a)}명, 걷기 ${q(b)}명, 자전거 ${q(c)}명`;

export const readCircles = [
  family({
    key: "rest-as-ratio-parts",
    lesson: 3,
    title: "한 조각을 읽고 나머지를 비로 나누기",
    difficulty: "심화하",
    insight:
      "별도로 아는 조각을 원 전체에서 빼고, 남은 영역 안의 두 넓이의 비를 전체에 대한 두 백분율로 바꾼다.",
    prerequisites: ["e6-1-5-1-c2", "e6-1-4-2-c3", "e6-1-4-5-c3"],
    prompt: text`도서관 이용 시간대는 낮, 저녁, 야간 중 하나로만 기록했다. 이를 나타낸 원그래프에서 야간은 $@\%$이고, 낮과 저녁 조각의 넓이의 비는 이 순서로 $@:@$이다. 각 시간대가 원 전체에서 차지하는 백분율을 구하고, 낮과 저녁의 비가 원 전체의 백분율과 어떻게 다른지 설명하시오.`,
    editions: [
      [22, 2, 1],
      [35, 2, 3],
      [36, 3, 5],
      [25, 1, 4],
    ],
    explain([c, u, v]) {
      const rest = 100 - c,
        unit = rest / (u + v),
        a = u * unit,
        b = v * unit;
      return solution(
        ratioAnswer(a, b, c),
        mark(
          `원 전체는 백 퍼센트이고 야간은 ${p(c)}이다. 나머지 ${p(rest)}가 낮과 저녁을 함께 나타낸다.`,
          "낮과 저녁을 합한 비율을 계산했다.",
          "원 전체에서 야간을 지운 부분을 하나의 조각으로 보아도 된다.",
          "야간을 두 항목 중 하나로 포함했다.",
        ),
        mark(
          `낮과 저녁의 넓이의 비 ${q(`${u}:${v}`)}는 남은 부분을 ${q(u + v)}몫으로 나눈다는 뜻이다. 남은 ${p(rest)}를 그 수로 나누면 한 몫은 원 전체의 ${p(unit)}이다.`,
          "낮과 저녁의 몫 수를 합했다.",
          `남은 부분에 각각 ${q(text`\frac{${u}}{${u + v}}`)}와 ${q(text`\frac{${v}}{${u + v}}`)}를 곱해도 된다.`,
          "남은 부분을 다시 원 전체인 백 퍼센트로 놓았다.",
        ),
        mark(
          `낮은 ${q(u)}몫이므로 ${p(a)}, 저녁은 ${q(v)}몫이므로 ${p(b)}이다. 야간 ${p(c)}까지 더하면 백 퍼센트이고 앞 두 조각의 비도 주어진 비와 일치한다.`,
          "한 몫에서 두 조각의 몫을 계산했다.",
          "남은 비율에서 낮의 비율을 빼 저녁을 구해도 된다.",
          "비에 나온 두 수에 퍼센트 기호만 붙였다.",
        ),
      );
    },
    check([c, u, v]) {
      const candidates = range(1, 99 - c).filter(
        (a) => a * v === (100 - c - a) * u,
      );
      requireCondition(
        0 < c && c < 100 && u > 0 && v > 0 && candidates.length === 1,
      );
      const a = candidates[0],
        b = 100 - c - a;
      return proof(
        ratioAnswer(a, b, c),
        p(a + b),
        [q(`${u}:${v}`), p(a / u)],
        [p(a), p(b), p(c)],
      );
    },
  }),
  family({
    key: "different-paper-areas",
    lesson: 3,
    title: "크기가 다른 원에서 잘라 낸 색종이 조각",
    difficulty: "심화하",
    insight:
      "원마다 전체 넓이가 달라 비율 순서와 잘라 낸 넓이의 순서가 달라질 수 있다.",
    prerequisites: ["e6-1-4-3-c1", "e6-1-4-6-c2"],
    prompt: text`가, 나 두 활동의 설문을 크기가 다른 색종이 원에 원그래프로 그렸다. 가 원 전체의 넓이는 $@$제곱센티미터이고 설명서 조각은 그중 $@\%$이다. 나 원 전체의 넓이는 $@$제곱센티미터이고 설명서 조각은 $@\%$이다. 두 조각을 잘라 붙일 때 각각 몇 제곱센티미터인지, 어느 조각이 얼마만큼 넓은지 구하시오. 백분율만 보고 넓이를 비교할 수 있는지도 설명하시오.`,
    editions: [
      [80, 35, 120, 25],
      [160, 25, 100, 35],
      [75, 36, 125, 24],
      [140, 30, 80, 45],
    ],
    explain([u, a, v, b]) {
      const x = (u * a) / 100,
        y = (v * b) / 100;
      return solution(
        areaAnswer(x, y),
        mark(
          `가의 ${p(a)}는 넓이 ${q(u)}제곱센티미터인 가 원을 기준으로 한다. 전체 넓이에 그 비율을 곱하면 가 조각의 넓이는 ${q(x)}제곱센티미터이다.`,
          "가 원의 전체 넓이를 기준으로 잡았다.",
          "가 원을 백 등분한 한 몫의 넓이에 백분율의 수를 곱해도 된다.",
          "비율의 수치만 넓이로 썼다.",
        ),
        mark(
          `나의 ${p(b)}는 넓이 ${q(v)}제곱센티미터인 나 원을 기준으로 한다. 나 조각의 넓이는 ${q(y)}제곱센티미터이다.`,
          "나의 기준 넓이를 가와 다르게 적용했다.",
          "비율을 분수로 바꾸어 나 원의 전체 넓이에 곱해도 된다.",
          "가 원의 전체를 나의 계산에도 썼다.",
        ),
        mark(
          `${a > b ? "가" : "나"}의 비율이 더 크지만 실제로는 ${x > y ? "가" : "나"} 조각이 ${q(Math.abs(x - y))}제곱센티미터 더 넓다. 원 전체의 넓이가 다른 두 그래프에서는 백분율만으로 잘라 낸 조각의 넓이를 정할 수 없다.`,
          "실제 넓이의 차와 넓은 쪽을 구했다.",
          "두 원을 각각 같은 넓이의 조각으로 나누어 실제 넓이의 단위를 통일해 비교해도 된다.",
          "백분율이 더 큰 조각이 무조건 넓다고 했다.",
        ),
      );
    },
    check([u, a, v, b]) {
      const x = range(1, u).find((n) => 100 * n === u * a);
      const y = range(1, v).find((n) => 100 * n === v * b);
      requireCondition(
        x !== undefined && y !== undefined && (a - b) * (x - y) < 0,
      );
      return proof(
        areaAnswer(x, y),
        [u, p(a), x],
        [v, p(b), y],
        [Math.abs(x - y), x > y ? "가 조각" : "나 조각"],
      );
    },
  }),
  family({
    key: "rounded-sector-headcounts",
    lesson: 3,
    title: "반올림한 두 조각에서 실제 인원 읽기",
    difficulty: "심화중",
    insight:
      "같은 반올림 결과를 갖는 실제 비율의 범위를 각각 인원 범위로 바꾸고 정확한 나머지 인원과 대조한다.",
    prerequisites: ["e6-1-5-1-c2", "e5-2-1-6-c3", "e6-1-4-5-c3"],
    prompt: text`축제 봉사를 신청한 $@$명은 제작, 안내, 정리 중 한 가지씩 골랐고, 정리를 고른 사람은 정확히 $@$명이다. 원그래프에 붙인 이름표는 각 항목의 정확한 백분율에서 퍼센트 앞 수를 가장 가까운 십의 배수로 반올림한 것이다. 제작은 $@\%$, 안내는 $@\%$로 적혀 있다. 제작과 안내의 실제 인원수를 구하고 두 표시를 모두 써야 하는 까닭을 설명하시오.`,
    editions: [
      [13, 3, 20, 50],
      [16, 7, 40, 10],
      [18, 6, 40, 30],
      [23, 4, 60, 30],
    ],
    explain([n, c, ra, rb]) {
      const t = n - c;
      const options = (r: number) =>
        range(1, t - 1).filter(
          (k) => n * (r - 5) <= 100 * k && 100 * k < n * (r + 5),
        );
      const aOptions = options(ra),
        bOptions = options(rb);
      const a = aOptions.find((k) => bOptions.includes(t - k))!,
        b = t - a;
      const band = (r: number) => `${p(r - 5)} 이상 ${p(r + 5)} 미만`;
      return solution(
        roundedAnswer(a, b),
        mark(
          `두 항목의 실제 인원수 합은 전체에서 정리를 뺀 ${q(t)}명이다. 제작 표시의 반올림 전 비율은 ${band(ra)}이고 안내는 ${band(rb)}이다. 아래쪽 끝은 표시된 십의 배수로 올라가지만 위쪽 끝은 다음 십의 배수로 올라간다.`,
          "반올림 전 범위 하나에서 양끝 포함 여부를 설명했다.",
          "두 기준 사이에서 일의 자리 수에 따라 올리거나 버리는 경우를 따로 보아도 된다.",
          "두 범위에 위쪽 끝을 모두 포함했다.",
        ),
        mark(
          `두 항목 각각에 대해 전체 ${q(n)}명에 범위의 양끝 비율을 적용하고, 그 구간에 들어오는 자연수만 고른다. 제작은 ${list(aOptions)}명, 안내는 ${list(bOptions)}명이 후보이다.`,
          "한 항목의 가능한 인원 후보를 정확히 찾았다.",
          "한 명씩 대입하여 두 표시로 반올림되는 인원을 표로 만들어도 된다.",
          "반올림한 백분율을 정확한 비율로 보고 인원을 반올림했다.",
        ),
        mark(
          `제작과 안내의 합이 ${q(t)}명인 후보 짝은 제작 ${q(a)}명과 안내 ${q(b)}명뿐이다. 각 표시만 따로 쓰면 자기 후보가 여러 개이지만, 두 표시와 인원 합을 함께 써야 한 짝으로 정해진다.`,
          "가능한 한 짝을 찾아 두 표시를 확인했다.",
          "제작 후보마다 안내에 남는 인원을 적고 안내 범위 밖의 것을 지워도 된다.",
          "제작의 후보 중 하나를 고른 뒤 안내 표시를 확인하지 않았다.",
        ),
      );
    },
    check([n, c, ra, rb]) {
      const t = n - c;
      requireCondition(
        n > c &&
          c > 0 &&
          ra >= 10 &&
          rb >= 10 &&
          ra <= 90 &&
          rb <= 90 &&
          ra % 10 === 0 &&
          rb % 10 === 0,
      );
      const label = (k: number) => 10 * Math.floor((20 * k + n) / (2 * n));
      const pairs = range(1, t - 1).map((k) => [k, t - k]);
      const aa = pairs.filter(([a]) => label(a) === ra);
      const bb = pairs.filter(([, b]) => label(b) === rb);
      const both = aa.filter(([, b]) => label(b) === rb);
      requireCondition(aa.length > 1 && bb.length > 1 && both.length === 1);
      const [[a, b]] = both;
      return proof(
        roundedAnswer(a, b),
        [t, p(ra - 5), p(rb + 5)],
        [list(aa.map(([x]) => x)), list(bb.map(([, y]) => y).reverse())],
        [a, b],
      );
    },
  }),
  family({
    key: "inside-two-sectors",
    lesson: 3,
    title: "두 조각 안의 빗금 부분을 한 원으로 읽기",
    difficulty: "심화중",
    insight:
      "두 조각의 내부 비율은 기준이 다르므로 각각을 원 전체의 몫으로 바꾼 뒤에만 더할 수 있다.",
    prerequisites: ["e6-1-5-1-c2", "e6-1-4-6-c2", "e5-2-2-3-c3"],
    prompt: text`학교 소식 조회를 종이, 휴대 전화, 컴퓨터 중 하나로만 기록해 원그래프로 그렸다. 종이는 전체의 $@\%$, 휴대 전화는 전체의 $@\%$이다. 종이 조각 안에서 가정통신문을 본 부분은 그 조각 넓이의 $\frac{@}{@}$이고, 휴대 전화 조각 안에서 가정통신문을 본 부분은 그 조각 넓이의 $\frac{@}{@}$이다. 두 부분에만 빗금을 그을 때 빗금 부분은 원 전체의 몇 퍼센트이며, 안쪽 두 분수를 그대로 더하면 왜 안 되는지 설명하시오.`,
    editions: [
      [32, 45, 3, 4, 2, 5],
      [28, 48, 1, 2, 5, 6],
      [36, 42, 5, 6, 1, 7],
      [24, 55, 1, 3, 3, 5],
    ],
    explain([a, b, m, n, u, v]) {
      const x = (a * m) / n,
        y = (b * u) / v;
      return solution(
        nestedAnswer(x + y),
        mark(
          `종이 조각은 원 전체의 ${p(a)}이다. 이 조각을 ${q(n)}등분하고 ${q(m)}몫을 고르면 원 전체를 기준으로 ${p(x)}가 빗금이다.`,
          "종이 조각을 분수의 기준으로 정했다.",
          "전체 백 칸 중 종이 몫을 따로 등분해도 된다.",
          "종이 조각 안의 분수를 그대로 원 전체에 적용했다.",
        ),
        mark(
          `휴대 전화 조각은 원 전체의 ${p(b)}이다. 그 조각을 ${q(v)}등분하여 ${q(u)}몫을 고르면 원 전체의 ${p(y)}가 빗금이다.`,
          "휴대 전화 조각에 해당하는 몫을 따로 구했다.",
          "가정통신문을 보지 않은 부분을 구하여 휴대 전화 전체 몫에서 빼도 된다.",
          "종이의 백분율에 휴대 전화 쪽 분수를 곱했다.",
        ),
        mark(
          `두 안쪽 분수에서 전체로 삼은 조각이 서로 다르다. 원 전체라는 같은 기준으로 고친 비율을 더하면 ${p(x)}와 ${p(y)}의 합인 ${p(x + y)}가 된다. 빗금 두 부분에는 겹침이 없다.`,
          "두 비율을 같은 기준에서 더해야 함을 설명했다.",
          "원 전체를 백 명으로 생각해 두 기기의 가정통신문 조회 인원을 더해도 된다.",
          "안쪽 분수부터 더하여 원 전체의 비율로 썼다.",
        ),
      );
    },
    check([a, b, m, n, u, v]) {
      requireCondition(
        a > 0 &&
          b > 0 &&
          a + b < 100 &&
          0 < m &&
          m < n &&
          0 < u &&
          u < v &&
          a % n === 0 &&
          b % v === 0,
      );
      const paper = range(0, a - 1).filter((i) => i % n < m).length;
      const phone = range(0, b - 1).filter((i) => i % v < u).length;
      return proof(
        nestedAnswer(paper + phone),
        [p(a), p(paper)],
        [p(b), p(phone)],
        [p(paper), p(phone), p(paper + phone)],
      );
    },
  }),
  family({
    key: "exact-sector-multiples",
    lesson: 3,
    title: "정확한 원 조각 두 개가 허용하는 조사 규모",
    difficulty: "심화상",
    insight:
      "각각 기약분수로 바꾼 두 비율에서 전체의 배수 조건을 얻고, 별도 인원 범위로 그 공배수를 거른다.",
    prerequisites: ["e6-1-5-1-c2", "e5-1-2-5-c2", "e5-2-1-3-c3", "e6-1-4-5-c3"],
    prompt: text`체험을 고른 사람은 $@$명 초과, $@$명 미만이며 모든 사람은 그림, 연극, 공예 중 하나만 골랐다. 원그래프에서 그림 $@\%$, 연극 $@\%$는 모두 반올림하지 않은 정확한 백분율이다. 그림을 고른 인원은 $@$명 이상 $@$명 이하다. 전체 인원과 그림, 연극의 인원을 구하시오. 다른 전체 인원이 가능하지 않은 까닭도 설명하시오.`,
    editions: [
      [35, 118, 20, 25, 13, 19],
      [71, 161, 25, 30, 27, 34],
      [35, 226, 25, 16, 17, 33],
      [43, 98, 50, 40, 32, 38],
    ],
    explain([l, h, a, b, gmin, gmax]) {
      const denom = (x: number) =>
        range(1, 100).find((k) => (x * k) % 100 === 0)!;
      const d = denom(a),
        e = denom(b);
      const step = range(1, 100).find((k) => k % d === 0 && k % e === 0)!;
      const candidates = range(l + 1, h - 1).filter((k) => k % step === 0);
      const n = candidates.find(
        (k) => gmin * 100 <= a * k && a * k <= gmax * 100,
      )!;
      return solution(
        populationAnswer(n, (n * a) / 100, (n * b) / 100),
        mark(
          `정확한 백분율을 약분하면 그림은 ${q(text`\frac{${a}}{100}=\frac{${(a * d) / 100}}{${d}}`)}, 연극은 ${q(text`\frac{${b}}{100}=\frac{${(b * e) / 100}}{${e}}`)}이다. 그림과 연극 인원이 모두 자연수이려면 전체가 분모 ${q(d)}와 ${q(e)}의 공배수, 곧 ${q(step)}의 배수여야 한다.`,
          "한 조각의 비율에서 전체의 배수 조건을 얻었다.",
          "그림과 연극 수가 모두 자연수가 되는 전체 인원을 하나씩 확인해도 된다.",
          "두 비율을 먼저 더한 분수 하나만 검사했다.",
        ),
        mark(
          `전체 인원의 양 끝값은 포함하지 않는다. 그 사이에 있는 ${q(step)}의 배수는 ${list(candidates)}명이다. 각각에 그림 비율을 적용한 결과는 차례로 ${list(candidates.map((k) => (a * k) / 100))}명이다.`,
          "주어진 범위에서 공배수 후보들을 추렸다.",
          "그림 인원 범위를 먼저 전체 범위로 바꾼 뒤 공배수를 골라도 된다.",
          "초과와 미만을 이상과 이하로 읽었다.",
        ),
        mark(
          `그림 인원이 ${q(gmin)}명 이상 ${q(gmax)}명 이하가 되는 전체는 ${q(n)}명뿐이다. 그때 그림은 ${q((n * a) / 100)}명, 연극은 ${q((n * b) / 100)}명이다. 각 후보에 조건을 적용했으므로 다른 전체는 가능하지 않다.`,
          "그림 인원의 조건으로 후보를 하나로 좁혔다.",
          "전체에서 두 인원을 빼 나머지 공예 인원도 자연수인지 확인할 수 있다.",
          "전체 범위에 들어간다는 이유만으로 후보를 그대로 남겼다.",
        ),
      );
    },
    check([l, h, a, b, gmin, gmax]) {
      requireCondition(
        l > 0 && l < h && a > 0 && b > 0 && a + b < 100 && gmin <= gmax,
      );
      const candidates = range(l + 1, h - 1).filter(
        (k) => (a * k) % 100 === 0 && (b * k) % 100 === 0,
      );
      const found = candidates.filter(
        (k) => gmin * 100 <= a * k && a * k <= gmax * 100,
      );
      requireCondition(candidates.length > 1 && found.length === 1);
      const n = found[0];
      const denominator = (x: number) =>
        100 /
        range(1, 100)
          .filter((k) => 100 % k === 0 && x % k === 0)
          .at(-1)!;
      const common = range(1, 100).find(
        (k) => (a * k) % 100 === 0 && (b * k) % 100 === 0,
      )!;
      return proof(
        populationAnswer(n, (n * a) / 100, (n * b) / 100),
        [denominator(a), denominator(b), common],
        list(candidates),
        [n, (n * a) / 100, (n * b) / 100],
      );
    },
  }),
  family({
    key: "two-conditional-circles",
    lesson: 3,
    title: "두 번 가려 그린 원그래프에서 전체 복원하기",
    difficulty: "심화상",
    insight:
      "서로 다른 집단을 제외한 두 원에서 공통인 버스 조각을 기준으로 통일해 세 인원의 비를 복원한다.",
    prerequisites: ["e6-1-5-1-c2", "e6-1-4-3-c5", "e6-1-4-5-c3"],
    prompt: text`이동 방법을 버스, 걷기, 자전거 중 하나로 고른 학생이 모두 $@$명이다. 자전거를 고른 학생만 빼고 그린 원그래프에서 버스 조각은 $@\%$이다. 걷기를 고른 학생만 빼고 그린 다른 원그래프에서 버스 조각은 $@\%$이다. 두 그래프에 이용한 원래 조사는 같고 비율은 정확하다. 버스, 걷기, 자전거를 고른 전체 인원을 각각 구하시오.`,
    editions: [
      [110, 25, 40],
      [90, 50, 20],
      [96, 20, 25],
      [70, 40, 50],
    ],
    explain([t, p1, p2]) {
      const walk = (100 - p1) * p2,
        bike = (100 - p2) * p1,
        bus = p1 * p2;
      const total = bus + walk + bike;
      const a = (t * bus) / total,
        b = (t * walk) / total,
        c = (t * bike) / total;
      const d = range(1, Math.min(bus, walk, bike))
        .filter((k) => [bus, walk, bike].every((v) => v % k === 0))
        .at(-1)!;
      return solution(
        recoveryAnswer(a, b, c),
        mark(
          `첫 원에는 버스와 걷기만 들어 있어 두 인원의 비는 ${q(`${p1}:${100 - p1}`)}이다. 둘째 원에는 버스와 자전거만 들어 있어 그 비는 ${q(`${p2}:${100 - p2}`)}이다. 두 원의 전체 인원은 다르지만 버스 인원은 같다.`,
          "한 그래프에서 나머지 조각의 뜻을 파악하고 비를 구했다.",
          "각 그래프의 두 조각을 백 칸의 비로 읽어도 된다.",
          "두 그래프의 비율을 같은 전체에 대한 값으로 해석했다.",
        ),
        mark(
          `첫 비를 ${q(p2)}배, 둘째 비를 ${q(p1)}배 하면 버스에 해당하는 몫 수가 같다. 이때 버스, 걷기, 자전거의 비는 ${q(`${bus}:${walk}:${bike}`)}이고 세 수를 공약수로 나누면 ${q(`${bus / d}:${walk / d}:${bike / d}`)}이다.`,
          "두 비의 공통 항목인 버스의 몫을 맞췄다.",
          "각각 걷기와 자전거를 버스 인원의 몇 배인지 나타내어 비교해도 된다.",
          "버스 몫을 같게 하지 않고 두 원의 나머지 수를 모았다.",
        ),
        mark(
          `세 몫의 합 ${q(total / d)}가 전체 ${q(t)}명에 해당하므로 한 몫은 ${q(t / (total / d))}명이다. 따라서 버스 ${q(a)}명, 걷기 ${q(b)}명, 자전거 ${q(c)}명이다. 두 비에서 공통인 버스 몫을 고정하였고 전체 인원도 정해져 있어 다른 나눔은 없다.`,
          "하나의 전체에서 세 몫을 실제 인원으로 바꿨다.",
          "구한 값을 각기 다른 두 기준에 대입해 원래 비율이 되는지 확인할 수 있다.",
          "두 작은 원의 전체 인원을 합하여 전체 조사 인원이라고 했다.",
        ),
      );
    },
    check([t, a, b]) {
      requireCondition(t > 2 && a > 0 && b > 0 && a < 100 && b < 100);
      const out = range(1, t - 2).flatMap((bus) =>
        range(1, t - bus - 1).flatMap((walk) => {
          const bike = t - bus - walk;
          return 100 * bus === a * (bus + walk) &&
            100 * bus === b * (bus + bike)
            ? [[bus, walk, bike]]
            : [];
        }),
      );
      requireCondition(out.length === 1);
      const [[x, y, z]] = out;
      return proof(
        recoveryAnswer(x, y, z),
        [q(`${a}:${100 - a}`), q(`${b}:${100 - b}`)],
        q(`${a * b}:${(100 - a) * b}:${(100 - b) * a}`),
        [t, x, y, z],
      );
    },
  }),
];
