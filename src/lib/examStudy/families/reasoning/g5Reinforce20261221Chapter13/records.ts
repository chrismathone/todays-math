import {
  addSubtract,
  family,
  inverse,
  list,
  m,
  mark,
  only,
  pair,
  pairs,
  proof,
  range,
  remainder,
  requireCondition,
  response,
  tex,
} from "./shared";

const reserveAnswer = (sent: number, stocked: number) =>
  `(보낸 수, 준비한 수) ${pair(sent, stocked)}`;
const bundleAnswer = (counts: readonly number[]) => `${list(counts)}개`;
const tallyAnswer = (early: number, late: number, middle: number) =>
  `첫 구간 ${m(early)}명, 둘째 구간 ${m(late)}명, 가운데 기록 ${m(middle)}명`;
const clubAnswer = (both: number, first: number, second: number) =>
  `두 반 모두 ${m(both)}명, 변경 뒤 (나무반, 꽃반) ${pair(first, second)}`;
const metersAnswer = (hour: number, first: number, second: number) =>
  `${m(hour)}시간 뒤, (가 기록, 나 기록) ${pair(first, second)}`;
const neighborAnswer = (counts: readonly number[]) =>
  `(가, 나, 다, 라) ${m(`(${counts.join(", ")})`)}`;

export const records = [
  family({
    key: "paired-reserve",
    lesson: 1,
    difficulty: "심화하",
    title: "두 수가 지워진 발송 기록",
    insight:
      "먼저 남은 열의 짝을 완성한 뒤 전체 합에서 빠진 한 열의 합을 구하고 일정한 차로 그 열을 나눈다.",
    prerequisites: [addSubtract, inverse],
    prompt:
      "자원봉사실에서는 매일 엽서를 보낼 만큼 준비하고 보낼 수보다 언제나 $@$장을 더 준비한다. 발송표의 각 칸에는 같은 날 보낸 수와 준비한 수를 함께 적는다. 월요일에 보낸 수는 $@$장이고 수요일에 준비한 수는 $@$장이다. 화요일의 두 수는 모두 지워졌다. 사흘 동안 표에 적은 여섯 수를 모두 더하면 $@$이다. 화요일에 보낸 수와 준비한 수를 구하고, 화요일 기록을 어떻게 알아냈는지 설명하시오.",
    editions: [
      [3, 8, 16, 67],
      [4, 11, 18, 84],
      [5, 7, 22, 83],
      [6, 9, 24, 98],
    ],
    explain([extra, monday, wednesday, total]) {
      const mondayStock = monday + extra;
      const wednesdaySent = wednesday - extra;
      const known = monday + mondayStock + wednesdaySent + wednesday;
      const tuesday = total - known;
      const sent = (tuesday - extra) / 2;
      return response(
        reserveAnswer(sent, sent + extra),
        mark(
          `월요일에는 ${m(`${monday}+${extra}=${mondayStock}`)}장을 준비했고, 수요일에는 ${m(`${wednesday}-${extra}=${wednesdaySent}`)}장을 보냈다. 각 칸에서 보낸 수보다 준비한 수가 ${m(extra)}장 더 많다.`,
          "월요일이나 수요일의 빠진 수 한 개를 구했다.",
          "두 날의 짝을 발송표에 먼저 적어도 된다.",
          "수요일의 준비한 수에 여분을 더했다.",
        ),
        mark(
          `월요일과 수요일의 네 수를 더하면 ${m(`${monday}+${mondayStock}+${wednesdaySent}+${wednesday}=${known}`)}이다. 따라서 화요일의 두 수의 합은 ${m(`${total}-${known}=${tuesday}`)}이다.`,
          "화요일 합을 구하기 위해 어떤 수를 빼야 하는지 밝혔다.",
          "월요일 합과 수요일 합을 따로 구해 차례로 빼도 된다.",
          "지워지지 않은 두 수만 전체 합에서 뺐다.",
        ),
        mark(
          `화요일 준비한 수에서 여분 ${m(extra)}장을 빼면 보낸 수와 같다. 따라서 같은 수 두 개의 합은 ${m(`${tuesday}-${extra}=${tuesday - extra}`)}이고, 보낸 수는 ${m(tex`${tuesday - extra}\div2=${sent}`)}장이다. 준비한 수는 ${m(`${sent}+${extra}=${sent + extra}`)}장이다.`,
          "두 수의 합에서 여분을 한 번 빼서 크기를 같게 했다.",
          "두 수의 합과 차가 모두 맞는 짝을 표에서 찾아도 된다.",
          "화요일의 합을 바로 반으로 나누었다.",
        ),
      );
    },
    check([extra, monday, wednesday, total]) {
      requireCondition(wednesday > extra);
      const known = 2 * (monday + wednesday);
      const sent = only(
        range(1, total).filter((n) => known + n + (n + extra) === total),
      );
      return proof(
        reserveAnswer(sent, sent + extra),
        [
          m(`${monday}+${extra}=${monday + extra}`),
          m(`${wednesday}-${extra}=${wednesday - extra}`),
        ],
        m(`${total}-${known}=${total - known}`),
        [
          m(tex`${2 * sent}\div2=${sent}`),
          m(`${sent}+${extra}=${sent + extra}`),
        ],
      );
    },
  }),
  family({
    key: "same-full-bundles",
    lesson: 1,
    difficulty: "심화하",
    title: "완성 묶음이 같은 홀수 기록",
    insight:
      "출력이 같은 입력이 여러 개임을 알고 몫이 바뀌는 두 경계 사이에서 홀수인 입력만 고른다.",
    prerequisites: [inverse, remainder],
    prompt:
      "수리실에서는 나사 $@$개가 모일 때마다 한 묶음으로 만들고 남은 나사는 낱개로 둔다. 처음 나사 수에 대응하는 기록은 완성한 묶음 수이다. 어느 날의 기록은 $@$묶음이었다. 처음 나사 수는 홀수였다고 한다. 가능했던 처음 나사 수를 모두 쓰고 나머지 범위를 이용해 설명하시오.",
    editions: [
      [4, 3],
      [5, 4],
      [6, 3],
      [7, 5],
    ],
    explain([size, count]) {
      const minimum = size * count;
      const next = minimum + size;
      const odd = range(minimum, next - 1).filter((n) => n % 2 === 1);
      return response(
        bundleAnswer(odd),
        mark(
          `${m(count)}묶음을 채우는 데 ${m(tex`${size}\times${count}=${minimum}`)}개가 필요하므로 처음 수는 적어도 ${m(minimum)}개이다.`,
          "완성 묶음에 들어 있는 나사 수를 곱셈으로 구했다.",
          "한 묶음씩 더해 적어도 필요한 수를 찾아도 된다.",
          "완성 묶음 수를 처음 나사 수로 썼다.",
        ),
        mark(
          `낱개가 ${m(size)}개에 이르면 한 묶음이 더 생긴다. 낱개는 ${m(0)}개부터 ${m(size - 1)}개까지 가능하므로 처음 수는 ${m(minimum)}개부터 ${m(next - 1)}개까지이다. ${m(next)}개부터는 ${m(count + 1)}묶음 이상이 된다.`,
          "낱개가 한 묶음보다 적어야 한다고 설명했다.",
          "두 묶음 수가 처음 나오는 나사 수를 비교해도 된다.",
          "다음 묶음이 완성되는 수까지 범위에 넣었다.",
        ),
        mark(
          `이 범위에서 두 개씩 짝지었을 때 하나가 남는 수를 고르면 ${list(odd)}이다. 이 수들만 홀수이면서 완성 묶음 수가 ${m(count)}이다.`,
          "범위에서 홀수를 골랐지만 하나를 빠뜨렸다.",
          "범위 안의 홀수를 작은 것부터 두 개씩 뛰어 세어도 된다.",
          "짝수도 답에 넣었다.",
        ),
      );
    },
    check([size, count]) {
      const next = size * (count + 1);
      const all = range(1, next).filter((n) => Math.floor(n / size) === count);
      const odd = all.filter((n) => n % 2 === 1);
      requireCondition(odd.length >= 2 && odd.length < all.length);
      return proof(bundleAnswer(odd), all[0], [all.at(-1)!, next], odd);
    },
  }),
  family({
    key: "two-tally-intervals",
    lesson: 1,
    difficulty: "심화중",
    title: "누적 방문표에서 가려진 가운데 칸",
    insight:
      "누적 수와 새로 온 수를 구별하고 두 구간의 배수 관계를 같은 크기의 증가량으로 바꿔 중간값을 복원한다.",
    prerequisites: [addSubtract, inverse],
    prompt:
      "전시 안내대는 확인 시각과 그때까지 들어온 사람의 누적 수를 짝으로 적는다. 첫 확인 때는 $@$명, 마지막 확인 때는 $@$명이었다. 첫 확인과 가운데 확인 사이를 첫 구간, 가운데 확인과 마지막 확인 사이를 둘째 구간이라고 한다. 둘째 구간에 새로 온 사람은 첫 구간에 새로 온 사람의 $@$배이다. 두 구간에 새로 온 사람 수를 각각 구하고, 가려진 가운데 확인의 누적 수를 설명하시오.",
    editions: [
      [8, 32, 2],
      [11, 39, 3],
      [13, 53, 4],
      [16, 70, 2],
    ],
    explain([start, end, factor]) {
      const added = end - start;
      const early = added / (1 + factor);
      const late = early * factor;
      return response(
        tallyAnswer(early, late, start + early),
        mark(
          `마지막 수에는 첫 확인까지 온 사람도 들어 있다. 두 구간에 새로 온 사람은 ${m(`${end}-${start}=${added}`)}명이다.`,
          "마지막 누적 수에서 첫 누적 수를 빼려고 했다.",
          "첫 기록과 마지막 기록의 차를 표에 표시해도 된다.",
          "마지막 누적 수를 두 구간에 새로 온 사람 수로 사용했다.",
        ),
        mark(
          `첫 구간을 한 몫으로 보면 둘째 구간은 ${m(factor)}몫이므로 두 구간을 합쳐 ${m(factor + 1)}몫이다. 한 몫은 ${m(tex`${added}\div${factor + 1}=${early}`)}명이어서 첫 구간에 ${m(early)}명, 둘째 구간에 ${m(tex`${early}\times${factor}=${late}`)}명이 왔다.`,
          "두 구간을 같은 크기인 몫으로 바꾸었으나 인원 계산에서 틀렸다.",
          "첫 구간 인원과 그 배수를 한 쌍으로 적어 합이 맞는 줄을 찾아도 된다.",
          "둘째 구간의 몫 수만으로 전체를 나누었다.",
        ),
        mark(
          `가운데 확인까지는 처음 ${m(start)}명에 첫 구간 ${m(early)}명이 더 들어왔으므로 ${m(`${start}+${early}=${start + early}`)}명이다. 여기에 둘째 구간의 ${m(late)}명을 더하면 ${m(end)}명으로 마지막 기록과 같다.`,
          "가운데 기록에 첫 누적 수와 첫 구간 인원을 더했다.",
          "마지막 기록에서 둘째 구간 인원을 빼 확인해도 된다.",
          "첫 구간 인원만 가운데에 적었다.",
        ),
      );
    },
    check([start, end, factor]) {
      const middle = only(
        range(start + 1, end - 1).filter(
          (n) => end - n === (n - start) * factor,
        ),
      );
      return proof(
        tallyAnswer(middle - start, end - middle, middle),
        m(`${end}-${start}=${end - start}`),
        [factor + 1, m(tex`${middle - start}\times${factor}=${end - middle}`)],
        [m(`${start}+${middle - start}=${middle}`), end],
      );
    },
  }),
  family({
    key: "overlapping-register",
    lesson: 1,
    difficulty: "심화중",
    title: "두 활동 명단에 중복된 이름",
    insight:
      "두 명단에 함께 들어간 사람을 합계 차로 찾고 한쪽에만 있는 인원의 이동이 두 대응값에 미치는 영향을 추적한다.",
    prerequisites: [addSubtract],
    prompt:
      "정원 모임에서는 날짜마다 (나무반 명단의 학생 수, 꽃반 명단의 학생 수)를 한 쌍으로 적는다. 누구나 적어도 한 반에 등록하며 두 반에 등록한 학생도 있다. 월요일에는 두 명단에 각각 $@$명, $@$명이 적혔고 등록한 학생은 중복 없이 모두 $@$명이었다. 화요일에는 월요일에 나무반에만 있던 학생 가운데 $@$명이 꽃반으로 옮겼다. 다른 등록은 바뀌지 않았다. 월요일 두 반 모두에 등록한 학생 수와 화요일의 기록을 구하고 설명하시오.",
    editions: [
      [16, 13, 23, 4],
      [23, 18, 32, 6],
      [19, 24, 34, 5],
      [28, 22, 38, 7],
    ],
    explain([trees, flowers, total, moved]) {
      const both = trees + flowers - total;
      return response(
        clubAnswer(both, trees - moved, flowers + moved),
        mark(
          `월요일 명단의 수를 더하면 ${m(`${trees}+${flowers}=${trees + flowers}`)}명으로 집계된다. 한 반에만 있는 학생은 한 번, 두 반에 등록한 학생은 두 번 들어간 합이다.`,
          "두 명단의 인원 합에서 두 번 세는 학생이 있음을 알아보았다.",
          "학생을 나무반만, 두 반 모두, 꽃반만으로 나누어도 된다.",
          "두 명단의 합을 서로 다른 학생의 수로 보았다.",
        ),
        mark(
          `월요일에 서로 다른 학생은 ${m(total)}명이므로 한 번 더 세어진 학생은 ${m(`${trees + flowers}-${total}=${both}`)}명이다. 따라서 두 반 모두에 등록한 학생은 ${m(both)}명이다.`,
          "두 명단 인원 합과 실제 전체의 차를 보았다.",
          "전체에서 꽃반을 뺀 뒤 나무반 명단과 비교해도 된다.",
          "두 반 명단의 인원끼리 뺐다.",
        ),
        mark(
          `옮긴 ${m(moved)}명은 나무반에서만 빠지고 꽃반에 들어간다. 화요일 나무반은 ${m(`${trees}-${moved}=${trees - moved}`)}명이고 꽃반은 ${m(`${flowers}+${moved}=${flowers + moved}`)}명이다. 두 반에 등록한 ${m(both)}명은 그대로이다.`,
          "옮긴 학생을 한쪽 명단에서만 빼거나 한쪽에만 더했다.",
          "나무반에만 있던 학생과 꽃반에만 있던 학생을 따로 바꾸어도 된다.",
          "옮긴 학생을 두 반 등록으로 처리했다.",
        ),
      );
    },
    check([trees, flowers, total, moved]) {
      const both = only(
        range(1, Math.min(trees, flowers)).filter(
          (n) => trees - n + n + (flowers - n) === total,
        ),
      );
      requireCondition(moved <= trees - both);
      const categories = [trees - both - moved, both, flowers - both + moved];
      return proof(
        clubAnswer(
          both,
          categories[0] + categories[1],
          categories[1] + categories[2],
        ),
        m(`${trees}+${flowers}=${trees + flowers}`),
        [total, both],
        [
          m(`${trees}-${moved}=${trees - moved}`),
          m(`${flowers}+${moved}=${flowers + moved}`),
          both,
        ],
      );
    },
  }),
  family({
    key: "two-reading-windows",
    lesson: 1,
    difficulty: "심화상",
    title: "두 기록 범위가 동시에 맞는 시각",
    insight:
      "기록별로 범위에 포함되는 시각을 좁히고, 서로 다른 두 시각 후보 집합을 겹쳐 한 시각과 그때의 두 기록을 확정한다.",
    prerequisites: [addSubtract, inverse],
    prompt:
      "가와 나 측정기의 시작 눈금은 각각 $@$, $@$이다. 한 시간이 지날 때마다 가는 $@$씩, 나는 $@$씩 커진다. 시작 때부터 한 시간 간격으로 두 눈금을 함께 기록한다. 같은 시각의 기록에서 가는 $@$ 이상 $@$ 이하이고, 나는 $@$ 이상 $@$ 이하이다. 시작한 지 몇 시간 뒤의 기록인지와 두 눈금을 구하고, 각 조건에 맞는 시각을 모두 밝혀 설명하시오.",
    editions: [
      [2, 4, 3, 5, 8, 15, 23, 30],
      [5, 1, 4, 6, 16, 25, 30, 43],
      [3, 7, 5, 4, 23, 36, 31, 40],
      [8, 6, 6, 3, 37, 51, 26, 34],
    ],
    explain([startA, startB, stepA, stepB, lowA, highA, lowB, highB]) {
      const hours = (start: number, step: number, low: number, high: number) =>
        range(
          Math.ceil((low - start) / step),
          Math.floor((high - start) / step),
        );
      const a = hours(startA, stepA, lowA, highA);
      const b = hours(startB, stepB, lowB, highB);
      const hour = only(a.filter((value) => b.includes(value)));
      const row = (
        name: string,
        start: number,
        step: number,
        low: number,
        high: number,
        times: number[],
      ) => {
        const left = times[0];
        const right = times[times.length - 1];
        return `${name} 측정기의 눈금은 한 시간에 ${m(step)}씩 커진다. ${m(left - 1)}시간 뒤에는 ${m(start + (left - 1) * step)}로 ${m(low)}보다 작고, ${m(right + 1)}시간 뒤에는 ${m(start + (right + 1) * step)}로 ${m(high)}보다 크다. 그 사이 ${list(times)}시간 뒤의 눈금은 차례로 ${list(times.map((n) => start + n * step))}이므로 이 시각들만 범위에 들어간다.`;
      };
      const first = startA + hour * stepA;
      const second = startB + hour * stepB;
      return response(
        metersAnswer(hour, first, second),
        mark(
          row("가", startA, stepA, lowA, highA, a),
          "가 기록에서 맞는 시각을 찾았지만 앞뒤 경계 중 하나를 확인하지 않았다.",
          "가상 눈금표를 시간별로 적고 양 끝을 확인해도 된다.",
          "가 눈금의 시작값을 빠뜨렸다.",
        ),
        mark(
          row("나", startB, stepB, lowB, highB, b),
          "나 기록에서 맞는 시각을 찾았지만 앞뒤 경계 중 하나를 확인하지 않았다.",
          "나 눈금에서 시작값을 빼고 증가량의 배수를 찾아도 된다.",
          "가 기록의 시간당 증가량을 나에도 적용했다.",
        ),
        mark(
          `두 목록에 모두 있는 시각은 ${m(hour)}시간 뒤뿐이다. 그때 가의 눈금은 ${m(tex`${startA}+${hour}\times${stepA}=${first}`)}, 나의 눈금은 ${m(tex`${startB}+${hour}\times${stepB}=${second}`)}이다.`,
          "두 목록에서 공통 시각을 골랐지만 눈금 하나만 구했다.",
          "시간별로 두 눈금을 짝지어 두 범위를 동시에 확인해도 된다.",
          "두 목록에 나온 시각을 모두 답에 넣었다.",
        ),
      );
    },
    check([a, b, p, q, loA, hiA, loB, hiB]) {
      const ticks = range(0, Math.max(hiA, hiB));
      const first = ticks.filter((t) => loA <= a + p * t && a + p * t <= hiA);
      const second = ticks.filter((t) => loB <= b + q * t && b + q * t <= hiB);
      const hour = only(first.filter((t) => second.includes(t)));
      requireCondition(first.length > 1 && second.length > 1);
      return proof(
        metersAnswer(hour, a + p * hour, b + q * hour),
        [loA, hiA, ...first],
        [loB, hiB, ...second],
        [
          hour,
          m(tex`${a}+${hour}\times${p}=${a + p * hour}`),
          m(tex`${b}+${hour}\times${q}=${b + q * hour}`),
        ],
      );
    },
  }),
  family({
    key: "neighboring-box-totals",
    lesson: 1,
    difficulty: "심화상",
    title: "이웃 상자의 합으로 찾아낸 개별 수량",
    insight:
      "이웃 합을 차례로 이어 자유롭게 고를 수 있는 한 수를 찾고, 가능한 양 끝의 짝에서 별도의 두 배 조건으로 하나를 고른다.",
    prerequisites: [addSubtract, inverse],
    prompt:
      "자료실의 가, 나, 다, 라 상자에는 종이가 한 장 이상씩 들어 있다. 가와 나의 합은 $@$장, 나와 다의 합은 $@$장, 다와 라의 합은 $@$장이다. 가에는 라의 두 배만큼 들어 있다. 각 상자의 종이 수를 가부터 차례대로 쓰고, 이웃 합에 맞는 가와 라의 짝을 모두 조사하여 설명하시오.",
    editions: [
      [9, 7, 7],
      [12, 10, 10],
      [14, 9, 10],
      [17, 10, 11],
    ],
    explain([ab, bc, cd]) {
      const gap = ab - bc;
      const a = (2 * (cd + gap)) / 3;
      const b = ab - a;
      const c = bc - b;
      const d = cd - c;
      const options = range(gap + 1, Math.min(ab - 1, gap + cd - 1)).map(
        (n) => [n, cd + gap - n] as const,
      );
      return response(
        neighborAnswer([a, b, c, d]),
        mark(
          `가와 나의 합에서 나와 다의 합을 빼면 나의 수가 빠진다. 따라서 가는 다보다 ${m(`${ab}-${bc}=${gap}`)}장 많다. 다가 한 장 이상이라 가는 ${m(gap + 1)}장 이상이다.`,
          "두 이웃 합에 나가 두 번 나타남을 찾아냈다.",
          "두 합을 나의 수가 같은 두 줄로 놓고 비교해도 된다.",
          "가와 다의 합이 두 이웃 합의 차라고 했다.",
        ),
        mark(
          `다와 라의 합은 ${m(cd)}장이므로 가와 라의 합은 ${m(`${cd}+${gap}=${cd + gap}`)}장이다. 나와 라에도 한 장 이상 있어야 하므로 가는 ${m(ab - 1)}와 ${m(cd + gap - 1)} 중 작은 수까지 가능하다. 따라서 (가, 라)의 짝은 ${pairs(options)}이다.`,
          "가와 라의 합을 구했지만 양 끝 중 하나가 범위를 벗어났다.",
          "가의 후보마다 나, 다, 라를 이어서 계산해도 된다.",
          "종이가 없는 상자를 후보에 넣었다.",
        ),
        mark(
          `목록에서 가가 라의 두 배인 짝은 ${pair(a, d)}뿐이다. 나는 ${m(`${ab}-${a}=${b}`)}장, 다는 ${m(`${bc}-${b}=${c}`)}장이다. 다와 라를 더해도 ${m(`${c}+${d}=${cd}`)}장으로 주어진 기록과 같다.`,
          "목록에서 두 배가 되는 짝을 골랐지만 가운데 두 수 중 하나만 구했다.",
          "라부터 거꾸로 이어서 다와 나를 구해도 된다.",
          "라가 가의 두 배인 짝을 골랐다.",
        ),
      );
    },
    check([ab, bc, cd]) {
      const possible = range(1, ab - 1).flatMap((a) => {
        const b = ab - a,
          c = bc - b,
          d = cd - c;
        return c > 0 && d > 0 ? [[a, b, c, d] as const] : [];
      });
      const right = only(possible.filter(([a, , , d]) => a === 2 * d));
      requireCondition(possible.length >= 3);
      return proof(
        neighborAnswer(right),
        m(`${ab}-${bc}=${ab - bc}`),
        [
          m(`${cd}+${ab - bc}=${cd + ab - bc}`),
          pairs(possible.map(([a, , , d]) => [a, d])),
        ],
        [
          pair(right[0], right[3]),
          m(`${ab}-${right[0]}=${right[1]}`),
          m(`${bc}-${right[1]}=${right[2]}`),
        ],
      );
    },
  }),
];
