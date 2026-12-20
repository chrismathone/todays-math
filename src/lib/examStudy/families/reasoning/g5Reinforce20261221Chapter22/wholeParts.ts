import {
  bounds,
  family,
  fractionForm,
  list,
  m,
  mark,
  mixedForm,
  multiples,
  only,
  proof,
  range,
  raw,
  requireCondition,
  response,
  tex,
} from "./shared";

const division = "e3-1-3-1-c1";
const remainder = "e3-2-2-3-c3";
const complement = "e3-1-6-1-c2";
const addThenSubtract = "e5-1-1-1-c1";
const difference = "e3-1-1-3-c2";
const part = (n: number, p: number, d: number) => (n / d) * p;
const product = (n: number, p: number, d: number) =>
  m(tex`${n}\times${raw(p, d)}=${n}\div${d}\times${p}=${part(n, p, d)}`);
const report = (x: number, y: number) =>
  x === y
    ? `두 배분 모두 ${m(x)}장`
    : `${x > y ? "가" : "나"}가 ${m(Math.abs(x - y))}장 더 받음`;
const freeSeats = (rest: number, group: number) =>
  `빈자리 ${m(rest)}개, ${rest === group ? "빈자리 없이 모두 앉음" : rest > group ? `모두 앉고 ${m(rest - group)}개 남음` : `${m(group - rest)}개 부족`}`;
const printAnswer = (all: number, packs: number, left: number) =>
  `처음 ${m(all)}장, ${m(packs)}봉투, 남는 것 ${m(left)}장`;
const moved = (n: number, equal: number) =>
  `옮기는 표 ${m(n)}장, 각각 전시하는 표 ${m(equal)}장`;
const badgeAnswer = (small: number, large: number) =>
  `최소 ${m(small)}명, 최대 ${m(large)}명`;

export const wholeParts = [
  family({
    key: "larger-share-smaller-base",
    lesson: 2,
    difficulty: "심화하",
    title: "배수만 보고 더 많이 받는다고 한 배분",
    insight:
      "분수의 대소와 실제 받는 장수의 대소를 구별하고 기준량이 다른 두 곱을 실제 장수로 비교한다.",
    prerequisites: [division, difference],
    prompt: tex`도화지를 나누어 줄 때 가 모둠의 기준량은 $@$장, 나 모둠의 기준량은 $@$장이다. 가 모둠은 자기 기준량의 ${mixedForm}배, 나 모둠은 자기 기준량의 ${fractionForm}배를 창고에서 받는다. 기준량에 곱하는 수가 더 큰 가 모둠이 반드시 더 많이 받는다고 한다. 이번에는 어느 모둠이 몇 장 더 받는지 구하시오. 같다면 각각 몇 장인지 쓰고, 곱하는 수만 비교해서는 안 되는 까닭을 설명하시오.`,
    editions: [
      [9, 35, 1, 1, 3, 2, 5],
      [15, 32, 1, 1, 5, 1, 2],
      [12, 45, 1, 1, 2, 2, 5],
      [16, 33, 1, 1, 8, 1, 3],
    ],
    explain([a, b, w, p, d, q, e]) {
      const aNumerator = w * d + p;
      const x = part(a, aNumerator, d),
        y = part(b, q, e);
      return response(
        report(x, y),
        mark(
          `가 모둠의 기준량은 ${m(a)}장이다. 곱하는 대분수를 가분수 ${m(raw(aNumerator, d))}로 바꾸면, 기준량을 ${m(d)}묶음으로 등분한 것과 같은 크기의 묶음을 ${m(aNumerator)}개 받는다. 따라서 ${product(a, aNumerator, d)}장을 받는다.`,
          "가의 기준이 되는 도화지 장수를 골랐다.",
          "가 기준량 한 배에 그 기준량의 진분수 배를 더해도 된다.",
          "대분수에서 자연수 부분을 빠뜨렸다.",
        ),
        mark(
          `나 모둠에는 ${m(b)}장이 기준이다. ${m(e)}묶음 중 ${m(q)}묶음을 받으므로 ${product(b, q, e)}장이다.`,
          "나의 기준이 되는 도화지 장수를 골랐다.",
          "등분한 한 묶음의 수를 필요한 묶음만큼 더해도 된다.",
          "나의 분수도 가 모둠의 기준량에 곱했다.",
        ),
        mark(
          `두 기준량이 다르면 등분해서 만든 한 묶음의 장수도 달라질 수 있다. 이번에 받은 장수를 비교하면 ${x === y ? `두 모둠 모두 ${m(x)}장으로 같다.` : `차는 ${m(`${Math.max(x, y)}-${Math.min(x, y)}=${Math.abs(x - y)}`)}장이므로 ${x > y ? "가" : "나"} 모둠이 더 많이 받는다.`}`,
          "두 장수를 비교했다.",
          "두 기준량과 실제 받는 장수를 표로 정리해 비교해도 된다.",
          "분수가 더 큰 모둠이 언제나 실제로 더 많이 받는다고 판단했다.",
        ),
      );
    },
    check([a, b, w, p, d, q, e]) {
      const aNumerator = w * d + p;
      const x = only(
          range(0, a * (w + 1)).filter((n) => n * d === a * aNumerator),
        ),
        y = only(range(0, b).filter((n) => n * e === b * q));
      requireCondition(p < d && q < e && aNumerator * e > q * d);
      return proof(
        report(x, y),
        product(a, aNumerator, d),
        product(b, q, e),
        x === y
          ? m(x)
          : m(`${Math.max(x, y)}-${Math.min(x, y)}=${Math.abs(x - y)}`),
      );
    },
  }),
  family({
    key: "free-seats-after-two-reservations",
    lesson: 2,
    difficulty: "심화하",
    title: "두 예약 뒤의 극장 빈자리",
    insight:
      "한 기준량에 대한 서로 겹치지 않는 두 예약을 자리 수로 바꾸고, 남은 좌석과 새 단체의 인원을 비교한다.",
    prerequisites: [addThenSubtract],
    prompt: tex`작은 극장에 좌석이 $@$개 있다. 가 모둠은 전체 좌석의 ${fractionForm}, 나 모둠은 전체 좌석의 ${fractionForm}을 같은 공연에 예약했다. 두 모둠이 예약한 좌석은 하나도 겹치지 않는다. 아직 예약하지 않은 $@$명이 같은 공연을 함께 보러 왔다. 예약되지 않은 좌석은 몇 개이며, 새로 온 사람이 모두 앉고 나면 몇 자리가 남는지 구하시오. 모두 앉을 수 없다면 몇 자리가 모자라는지 쓰시오.`,
    editions: [
      [40, 1, 4, 2, 5, 13],
      [48, 3, 8, 1, 3, 16],
      [36, 1, 3, 1, 4, 15],
      [60, 1, 5, 1, 4, 30],
    ],
    explain([n, p, d, q, e, group]) {
      const x = part(n, p, d),
        y = part(n, q, e),
        rest = n - x - y,
        delta = Math.abs(rest - group);
      return response(
        freeSeats(rest, group),
        mark(
          `두 예약의 기준은 모두 극장 좌석 ${m(n)}개 전체이다. 가 모둠은 ${product(n, p, d)}개, 나 모둠은 ${product(n, q, e)}개를 예약했다.`,
          "두 예약 중 한 모둠의 좌석 수를 구했다.",
          "예약 분수를 먼저 더한 뒤 전체 좌석 수를 곱해도 된다.",
          "나는 가의 예약을 빼고 남은 좌석에서 분수를 골랐다고 했다.",
        ),
        mark(
          `예약이 서로 겹치지 않으므로 예약된 좌석은 ${m(`${x}+${y}=${x + y}`)}개이다. 따라서 예약되지 않은 좌석은 ${m(`${n}-${x + y}=${rest}`)}개이다.`,
          "예약 좌석을 겹치지 않게 합했다.",
          "예약한 좌석 수를 전체에서 하나씩 빼도 된다.",
          "나중 예약만 전체 좌석에서 뺐다.",
        ),
        mark(
          `새로 온 사람은 ${m(group)}명이다. 사람마다 자리 하나가 필요하므로, ${rest === group ? `빈자리 ${m(rest)}개에 모두 앉고 남는 자리는 없다.` : `두 수의 차는 ${m(`${Math.max(rest, group)}-${Math.min(rest, group)}=${delta}`)}이다. ${rest > group ? `모두 앉을 수 있으며 ${m(delta)}자리가 남는다.` : `모두 앉을 수 없으며 ${m(delta)}자리가 모자란다.`}`}`,
          "빈자리와 새 단체 인원을 비교했다.",
          "한 사람에게 좌석 하나씩 표시하면서 남거나 모자란 것을 세어도 된다.",
          "남는 자리와 모자라는 자리의 뜻을 뒤바꾸었다.",
        ),
      );
    },
    check([n, p, d, q, e, group]) {
      const a = (n * p) / d,
        b = (n * q) / e,
        r = (n * (d * e - p * e - q * d)) / (d * e);
      requireCondition(Number.isInteger(a) && Number.isInteger(b) && r > 0);
      return proof(
        freeSeats(r, group),
        [product(n, p, d), product(n, q, e)],
        m(`${n}-${n - r}=${r}`),
        [
          m(group),
          r === group
            ? m(r)
            : m(
                `${Math.max(group, r)}-${Math.min(group, r)}=${Math.abs(group - r)}`,
              ),
        ],
      );
    },
  }),
  family({
    key: "packing-from-a-printed-share",
    lesson: 2,
    difficulty: "심화중",
    title: "견본 기록으로 되찾은 인쇄물과 봉투 수",
    insight:
      "견본 수를 분자의 묶음 수로 읽어 전체 장수를 복원한 뒤 남은 인쇄물을 봉투에 담는다.",
    prerequisites: [division, remainder],
    prompt: tex`인쇄한 초대장을 같은 장수씩 묶어 놓고, 인쇄한 전체의 ${fractionForm}을 견본으로 뺐다. 견본은 $@$장이었다. 남은 초대장은 봉투 한 개에 $@$장씩 가득 채워 보내고, 가득 채울 수 없는 장은 따로 보관한다. 처음 인쇄한 장수, 가득 채운 봉투 수, 따로 보관한 장수를 구하시오. 견본 기록에서 처음 장수를 어떻게 알아냈는지 설명하시오.`,
    editions: [
      [2, 5, 12, 4],
      [3, 7, 18, 5],
      [4, 9, 20, 6],
      [2, 9, 14, 7],
    ],
    explain([p, d, sample, capacity]) {
      const one = sample / p,
        all = one * d,
        rest = all - sample,
        count = Math.floor(rest / capacity),
        left = rest % capacity;
      return response(
        printAnswer(all, count, left),
        mark(
          `견본 ${m(sample)}장은 전체를 ${m(d)}등분한 것 중 ${m(p)}묶음이다. 한 묶음은 ${m(tex`${sample}\div${p}=${one}`)}장이다. 처음 인쇄한 수는 같은 묶음 ${m(d)}개에 해당하는 ${m(tex`${one}\times${d}=${all}`)}장이다.`,
          "견본 수를 분자만큼의 묶음으로 보아 한 묶음의 수를 구했다.",
          "같은 장수의 칸을 그린 뒤 전체 칸을 채워도 된다.",
          "견본 수를 분모로 나누어 한 묶음을 구했다.",
        ),
        mark(
          `확인하면 전체의 견본 몫은 ${product(all, p, d)}장으로 기록과 같다. 견본을 빼면 ${m(`${all}-${sample}=${rest}`)}장이 봉투에 들어갈 수 있다.`,
          "처음 장수에서 견본을 뺐다.",
          "남은 묶음의 수에 한 묶음의 장수를 곱해도 된다.",
          "견본을 빼기 전 장수를 봉투에 넣는다고 했다.",
        ),
        mark(
          `${m(rest)}장을 봉투 하나에 ${m(capacity)}장씩 담으면 ${m(`${rest}=${capacity}${tex`\times`}${count}+${left}`)}이다. 남은 ${m(left)}장은 봉투 한 개를 더 채울 수 없으므로 봉투 ${m(count)}개를 채우고 ${m(left)}장을 보관한다.`,
          "봉투에 가득 담는 장수나 나머지 중 하나를 구했다.",
          "봉투 한 개 분량을 계속 빼어 더 뺄 수 없을 때 멈추어도 된다.",
          "남는 초대장을 담은 봉투도 가득 찬 봉투로 셌다.",
        ),
      );
    },
    check([p, d, sample, cap]) {
      const all = only(
        range(sample, sample * d).filter((n) => n * p === sample * d),
      );
      const r = all - sample;
      const packages = range(0, r)
        .filter((k) => k * cap <= r)
        .at(-1)!;
      const left = r - packages * cap;
      return proof(
        printAnswer(all, packages, left),
        [
          m(tex`${sample}\div${p}=${sample / p}`),
          m(tex`${sample / p}\times${d}=${all}`),
        ],
        product(all, p, d),
        [packages, left],
      );
    },
  }),
  family({
    key: "same-display-after-moving-tickets",
    lesson: 2,
    difficulty: "심화중",
    title: "전시 장수가 같아지도록 옮긴 표",
    insight:
      "분자가 모두 하나인 전시량이 같으면 양쪽의 한 묶음 크기가 같다. 전체 표를 두 분모를 더한 수만큼 같은 묶음으로 나누어 이동량을 구한다.",
    prerequisites: [division, addThenSubtract],
    prompt: tex`가 서랍에 전시용 종이표 $@$장, 나 서랍에 $@$장이 있다. 가에서 나로 몇 장을 옮긴 다음, 가에는 남은 표의 $\frac{1}{@}$, 나에는 옮겨 받은 뒤 들어 있는 표의 $\frac{1}{@}$을 각각 골라 전시한다. 두 서랍에서 고른 전시용 표의 장수가 같았다. 옮긴 표와 한 서랍에서 고른 표는 각각 몇 장인지 구하시오.`,
    editions: [
      [30, 15, 2, 3],
      [32, 16, 3, 5],
      [50, 34, 4, 3],
      [28, 44, 2, 4],
    ],
    explain([a, b, d, e]) {
      const sum = a + b,
        groups = d + e,
        same = sum / groups,
        finalA = same * d,
        finalB = same * e,
        send = a - finalA;
      return response(
        moved(send, same),
        mark(
          `가에서 고른 표는 옮긴 뒤 가의 표를 ${m(d)}등분한 한 묶음이다. 나에서 고른 표도 나의 표를 ${m(e)}등분한 한 묶음이다. 전시 장수가 같으므로 가의 ${m(d)}묶음과 나의 ${m(e)}묶음은 모두 같은 크기이다.`,
          "양쪽에서 각각 한 묶음을 전시한다는 점을 밝혔다.",
          "두 서랍을 칸으로 나누어 전시하는 칸을 표시해도 된다.",
          "두 서랍에 든 전체 장수가 같다고 보았다.",
        ),
        mark(
          `옮겨도 전체 장수는 ${m(`${a}+${b}=${sum}`)}장이다. 이를 ${m(`${d}+${e}=${groups}`)}개의 같은 묶음으로 나누므로 한 묶음은 ${m(tex`${sum}\div${groups}=${same}`)}장이다.`,
          "옮겨도 전체 표의 장수는 보존됨을 이용했다.",
          "한 묶음이 몇 장일 때 전체 장수가 되는지 배수를 써도 된다.",
          "옮긴 수만큼 전체 표에서 빼었다.",
        ),
        mark(
          `가에는 옮긴 뒤 ${m(tex`${same}\times${d}=${finalA}`)}장이 있어야 하므로 ${m(`${a}-${finalA}=${send}`)}장을 나로 옮겼다. 그러면 나에는 ${m(`${b}+${send}=${finalB}`)}장이 있다. 전시 장수는 가가 ${product(finalA, 1, d)}장, 나가 ${product(finalB, 1, e)}장으로 서로 같다.`,
          "서랍 하나의 옮긴 뒤 장수를 구했다.",
          "나 서랍에 늘어난 수를 빼서 이동량을 얻어도 된다.",
          "옮긴 표의 수와 전시할 표의 수를 같은 것으로 보았다.",
        ),
      );
    },
    check([a, b, d, e]) {
      const send = only(
        range(1, a - 1).filter(
          (n) => (a - n) * e === (b + n) * d && (a - n) % d === 0,
        ),
      );
      const same = (a - send) / d;
      return proof(
        moved(send, same),
        [d, e],
        m(tex`${a + b}\div${d + e}=${same}`),
        [product(a - send, 1, d), product(b + send, 1, e)],
      );
    },
  }),
  family({
    key: "two-sampling-days",
    lesson: 2,
    difficulty: "심화상",
    title: "물건 수가 달라진 이틀의 검사 기록",
    insight:
      "각 날의 검사 수를 분자만큼씩 늘어나는 자연수로 거르고, 그날의 전체 수를 첫날 전체 수로 바꾸어 교집합을 구한다.",
    prerequisites: [multiples, bounds, division],
    prompt: tex`첫날 상자에 든 물건을 검사했다. 그날은 물건 수의 ${fractionForm}만 검사하여 검사한 수가 $@$개 이상 $@$개 이하였다. 둘째 날 검사 전에는 첫날 검사한 물건까지 모두 상자에 그대로 두고 새 물건 $@$개를 넣었다. 이제 전체의 ${fractionForm}을 검사했더니 $@$개 이상 $@$개 이하였다. 물건을 쪼개어 세지 않는다. 첫날 상자에 든 물건 수로 가능한 것을 모두 구하시오. 발문에 나온 두 분수는 모두 기약분수이다.`,
    editions: [
      [1, 3, 4, 12, 2, 1, 4, 5, 12],
      [2, 5, 4, 14, 1, 1, 3, 5, 14],
      [1, 4, 3, 16, 3, 2, 7, 6, 20],
      [3, 8, 6, 24, 1, 1, 5, 4, 14],
    ],
    explain([p, d, lo, hi, add, q, e, start, end]) {
      const first = range(Math.ceil(lo / p), Math.floor(hi / p)).map(
        (n) => n * d,
      );
      const second = range(Math.ceil(start / q), Math.floor(end / q)).map(
        (n) => n * e - add,
      );
      const valid = first.filter((n) => second.includes(n));
      return response(
        `${list(valid)}개`,
        mark(
          `첫날 검사한 물건은 전체를 ${m(d)}묶음으로 등분한 것 중 ${m(p)}묶음의 수이다. ${m(raw(p, d))}가 기약분수이고 검사 수가 자연수이므로 한 묶음의 물건 수도 자연수여야 한다. 검사 범위 ${m(lo)}개 이상 ${m(hi)}개 이하에서는 한 묶음이 ${m(first[0] / d)}개부터 ${m(first.at(-1)! / d)}개까지 가능하다. 묶음마다 ${m(d)}를 곱한 첫날 전체 수 후보는 ${list(first)}개이다.`,
          "첫날의 한 묶음이 될 수 있는 물건 수를 구했다.",
          "전체 수 후보를 기약분모의 배수로 먼저 제한해도 된다.",
          "검사 수를 처음 전체 수로 보았다.",
        ),
        mark(
          `둘째 날에도 한 묶음의 수는 자연수이다. 검사 범위 ${m(start)}개 이상 ${m(end)}개 이하에서 검사한 ${m(q)}묶음은 한 묶음이 ${m((second[0] + add) / e)}개부터 ${m((second.at(-1)! + add) / e)}개까지일 수 있다. 한 묶음의 수에 ${m(e)}를 곱하면 둘째 날 전체 수이고 거기서 새 물건 ${m(add)}개를 빼면 첫날 전체 수 후보는 ${list(second)}개이다.`,
          "둘째 날의 한 묶음 후보나 둘째 날 전체 수 후보를 구했다.",
          "첫날 후보에 새 물건을 더한 후 둘째 날 검사 수를 직접 확인해도 된다.",
          "둘째 날 전체 수를 그대로 첫날 수와 비교했다.",
        ),
        mark(
          `두 목록에 모두 나오는 수는 ${list(valid)}개이다. ${valid.map((n) => `처음 ${m(n)}개이면 첫날 ${product(n, p, d)}개, 둘째 날에는 ${product(n + add, q, e)}개를 검사한다.`).join(" ")} 나머지는 어느 한 날에는 물건을 온전히 세는 조건이나 검사한 수의 범위를 만족하지 않는다.`,
          "두 목록에서 공통으로 들어 있는 수를 일부 찾았다.",
          "각 후보에 두 날의 분수를 모두 곱해 비교해도 된다.",
          "첫날과 둘째 날 중 한쪽 범위만 맞는 수를 포함했다.",
        ),
      );
    },
    check([p, d, lo, hi, add, q, e, start, end]) {
      const all = range(1, Math.max(hi * d, end * e));
      const a = all.filter(
        (n) => (n * p) % d === 0 && n * p >= lo * d && n * p <= hi * d,
      );
      const b = all.filter(
        (n) =>
          ((n + add) * q) % e === 0 &&
          (n + add) * q >= start * e &&
          (n + add) * q <= end * e,
      );
      const both = a.filter((n) => b.includes(n));
      requireCondition(both.length === 2 && a.length > 2 && b.length > 2);
      return proof(`${list(both)}개`, list(a), list(b), list(both));
    },
  }),
  family({
    key: "two-badges-after-swapping",
    lesson: 2,
    difficulty: "심화상",
    title: "이름을 바꾼 명단에서 두 배지를 받는 인원",
    insight:
      "전체 인원과 두 분수로 네 집단을 복원한다. 뺄 이름과 새로 넣을 이름을 독립적으로 골라 교집합의 양쪽 극값을 실제로 만든다.",
    prerequisites: [complement, addThenSubtract, bounds],
    prompt: tex`캠프의 학생은 모두 $@$명이다. 가와 나 명단에 올라 있으면 각각 가 배지와 나 배지를 받는다. 가 명단에는 전체의 ${fractionForm}, 나 명단에는 전체의 ${fractionForm}이 올라 있다. 어느 명단에도 없는 학생은 $@$명이다. 가 명단의 이름 $@$개를 빼고, 처음부터 가 명단에 없던 학생 중에서 같은 수만큼 골라 가 명단에 넣는다. 나 명단은 그대로이다. 바꾼 뒤 두 배지를 모두 받는 학생 수의 가장 작은 값과 가장 큰 값을 구하고, 각각 어떻게 이루는지 설명하시오.`,
    editions: [
      [24, 1, 2, 1, 3, 8, 7],
      [30, 2, 5, 1, 2, 10, 9],
      [36, 1, 2, 1, 3, 11, 15],
      [40, 3, 5, 1, 2, 9, 14],
    ],
    explain([n, p, d, q, e, none, k]) {
      const a = part(n, p, d),
        b = part(n, q, e),
        outside = n - a,
        onlyB = outside - none,
        both = b - onlyB,
        onlyA = a - both;
      const dropMax = Math.min(k, both),
        dropMin = Math.max(0, k - onlyA),
        addMax = Math.min(k, onlyB),
        addMin = Math.max(0, k - none);
      return response(
        badgeAnswer(both - dropMax + addMin, both - dropMin + addMax),
        mark(
          `가 명단에는 ${product(n, p, d)}명, 나 명단에는 ${product(n, q, e)}명이 있다. 가 명단 밖의 ${m(`${n}-${a}=${outside}`)}명 중 어느 명단에도 없는 ${m(none)}명을 빼면 나에만 있는 학생은 ${m(`${outside}-${none}=${onlyB}`)}명이다. 따라서 양쪽에 있는 학생은 ${m(`${b}-${onlyB}=${both}`)}명, 가에만 있는 학생은 ${m(`${a}-${both}=${onlyA}`)}명이다.`,
          "분수를 실제 인원으로 바꾸고 네 집단 중 일부의 수를 구했다.",
          "전체 인원을 명단 포함 여부에 따라 네 칸에 나누어도 된다.",
          "가와 나의 인원 합을 참여 인원이라고 했다.",
        ),
        mark(
          `두 배지 인원을 가장 적게 하려면 양쪽에 있는 학생을 ${m(dropMax)}명으로 최대한 많이 빼고, 나머지 ${m(k - dropMax)}명은 가에만 있는 학생으로 채워 뺀다. 넣을 때에는 어느 명단에도 없는 학생부터 ${m(k - addMin)}명 넣고, 모자라는 ${m(addMin)}명만 나에만 있는 학생에서 넣는다. 그렇게 하면 두 배지 인원은 ${m(`${both}-${dropMax}+${addMin}=${both - dropMax + addMin}`)}명이다.`,
          "가장 적게 할 때 뺄 이름이나 넣을 이름의 종류 중 하나를 밝혔다.",
          "두 배지 인원이 줄어드는 선택과 유지되는 선택을 나누어도 된다.",
          "처음 가 명단에 있다가 뺀 학생을 다시 넣었다.",
        ),
        mark(
          `반대로 두 배지 인원을 가장 많게 하려면 가에만 있는 학생을 ${m(k - dropMin)}명 먼저 빼고 양쪽에 있는 학생은 나머지 ${m(dropMin)}명만 뺀다. 새로 넣을 때는 나에만 있는 학생을 최대한 ${m(addMax)}명 넣고, 나머지 ${m(k - addMax)}명은 어느 명단에도 없는 학생에서 넣는다. 처음 가 명단 안에서 빼는 선택과 처음 가 명단 밖에서 넣는 선택은 서로 겹치지 않아 함께 할 수 있다. 따라서 가장 많을 때는 ${m(`${both}-${dropMin}+${addMax}=${both - dropMin + addMax}`)}명이다.`,
          "가장 많게 할 때 뺄 이름이나 넣을 이름의 종류 중 하나를 밝혔다.",
          "양쪽에 모두 있는 학생이 줄어드는 수와 늘어나는 수를 별도로 비교해도 된다.",
          "가 명단에 없는 학생이면 누구나 두 배지를 받게 된다고 했다.",
        ),
      );
    },
    check([n, p, d, q, e, none, k]) {
      const a = (n * p) / d,
        b = (n * q) / e,
        both = a + b - (n - none),
        onlyA = a - both,
        onlyB = b - both;
      requireCondition(
        Number.isInteger(a) &&
          Number.isInteger(b) &&
          [both, onlyA, onlyB, none].every((x) => x > 0) &&
          k <= Math.min(a, n - a),
      );
      const outcomes = range(0, k)
        .filter((drop) => drop <= both && k - drop <= onlyA)
        .flatMap((drop) =>
          range(0, k)
            .filter((add) => add <= onlyB && k - add <= none)
            .map((add) => both - drop + add),
        );
      const small = Math.min(...outcomes),
        large = Math.max(...outcomes);
      return proof(
        badgeAnswer(small, large),
        [
          product(n, p, d),
          product(n, q, e),
          m(`${b}-${onlyB}=${both}`),
          m(`${a}-${both}=${onlyA}`),
        ],
        `=${small}$`,
        `=${large}$`,
      );
    },
  }),
];
