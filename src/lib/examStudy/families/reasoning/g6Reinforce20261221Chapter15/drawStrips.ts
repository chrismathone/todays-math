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
  sum,
  text,
} from "./shared";

const cuts = (a: number, b: number) => `왼쪽부터 ${q(a)}, ${q(b)} 눈금`;
const votesAnswer = (a: number, b: number, c: number) =>
  `요리 ${p(a)}, 목공 ${p(b)}, 사진 ${p(c)}, 경계 ${p(a)}와 ${p(a + b)}`;
const labelAnswer = (a: number[], n: number) =>
  `들어가는 항목은 ${a.map((i) => ["물감", "색종이", "붓"][i]).join(", ")}, 공통 최대 너비 ${q(n)}밀리미터`;
const gridAnswer = (n: number, a: number, b: number) =>
  `최소 ${q(n)}칸, ${cuts(a, b)}`;
const ticksAnswer = (a: number, b: number, c: number) =>
  `조각은 차례로 ${list([a, b, c])}칸, ${cuts(a, a + b)}`;
const additionAnswer = (added: number, a: number, b: number) =>
  `${q(added)}장 추가, 경계는 ${p(a)}와 ${p(b)}`;
const correctionAnswer = (x: number, y: number, a: number, b: number) =>
  `가에서 나로 ${q(x)}장, 나에서 다로 ${q(y)}장, ${cuts(a, b)}`;

export const drawStrips = [
  family({
    key: "votes-not-voters",
    lesson: 2,
    title: "두 표씩 낸 설문의 올바른 기준",
    difficulty: "심화하",
    insight:
      "사람 기준으로 만든 비율은 한 사람의 두 표가 겹치므로, 항목별 표의 몫을 나타낼 때 표 전체를 기준으로 바꾼다.",
    prerequisites: ["e6-1-5-1-c2", "e6-1-4-5-c3"],
    prompt: text`동아리 조사에서 학생 $@$명이 서로 다른 두 활동에 한 표씩 냈다. 요리는 $@$표, 목공은 $@$표, 나머지 표는 사진에 갔다. 학생 수를 기준으로 각 항목의 백분율을 구해 붙이면 띠가 완성된다는 의견이 나왔다. 세 활동이 전체 표에서 차지하는 비율을 요리, 목공, 사진 순으로 왼쪽부터 나타낼 때 각 조각의 백분율과 두 경계를 구하고, 이 의견을 검토하시오.`,
    editions: [
      [20, 14, 16],
      [25, 18, 11],
      [10, 9, 6],
      [50, 33, 42],
    ],
    explain([n, a, b]) {
      const t = 2 * n,
        c = t - a - b,
        x = (100 * a) / t,
        y = (100 * b) / t,
        z = (100 * c) / t;
      return solution(
        votesAnswer(x, y, z),
        mark(
          `학생 한 명이 두 표씩 냈으므로 전체는 ${q(t)}표이고 사진은 ${q(c)}표이다. 학생 수를 기준으로 세 표의 비율을 더하면 이백 퍼센트가 되어, 한 띠를 세 항목으로 나누는 기준으로는 맞지 않는다.`,
          "전체 표 수가 학생 수의 두 배임을 설명했다.",
          "한 사람당 두 표를 그린 뒤 표를 항목별로 다시 묶어도 된다.",
          "학생 수에서 앞의 두 표 수를 빼 사진 표를 구했다.",
        ),
        mark(
          `전체 ${q(t)}표를 백 퍼센트로 두고 나누면 요리는 ${p(x)}, 목공은 ${p(y)}, 사진은 ${p(z)}이다. 세 비율을 합치면 백 퍼센트이다.`,
          "한 항목 이상을 전체 표 수로 나눴다.",
          "전체 표 수가 분모인 분수를 백분율로 고쳐도 된다.",
          "응답자 수로 각 표 수를 나눴다.",
        ),
        mark(
          `첫 경계는 요리가 끝나는 ${p(x)} 눈금이고, 둘째 경계는 요리와 목공을 모두 지난 ${p(x + y)} 눈금이다. 그 뒤부터 오른쪽 끝까지가 사진의 몫이다.`,
          "첫 경계를 맞게 표시했다.",
          "오른쪽 끝에서 사진 몫을 빼 둘째 경계를 정해도 된다.",
          "목공의 백분율만 둘째 경계에 적었다.",
        ),
      );
    },
    check([n, a, b]) {
      const counts = [a, b, 2 * n - a - b];
      const values = counts.map((k) => (k * 50) / n);
      requireCondition(
        counts.every((k) => k > 0 && k <= n) && allIntegers(...values),
      );
      const [x, y, z] = values;
      return proof(votesAnswer(x, y, z), [2 * n, counts[2]], values.map(p), [
        p(x),
        p(100 - z),
      ]);
    },
  }),
  family({
    key: "centered-labels",
    lesson: 2,
    title: "띠 안에 들어가는 가운데 맞춤 이름표",
    difficulty: "심화하",
    insight:
      "항목별 비율을 실제 길이로 바꾸고, 조각의 양쪽 여백을 동시에 빼야 이름표가 들어간다.",
    prerequisites: ["e6-1-5-1-c3", "e6-1-4-6-c2"],
    prompt: text`물감, 색종이, 붓을 고른 개수가 각각 전체의 $@\%$, $@\%$, 나머지이다. 길이 $@$밀리미터인 띠그래프에 이 순서로 그리고, 글자가 조각마다 정가운데 오도록 너비 $@$밀리미터의 이름표를 붙이려 한다. 이름표의 양끝과 해당 조각의 양끝 사이에는 각각 적어도 $@$밀리미터를 남겨야 한다. 이 이름표가 들어가는 항목을 모두 쓰고, 세 조각 모두에 붙일 수 있는 공통 이름표의 가장 큰 너비를 구하시오.`,
    editions: [
      [30, 45, 120, 29, 4],
      [36, 24, 150, 44, 5],
      [20, 52, 200, 48, 8],
      [28, 32, 175, 46, 6],
    ],
    explain([a, b, w, label, margin]) {
      const widths = [a, b, 100 - a - b].map((x) => (x * w) / 100);
      const capacities = widths.map((x) => x - 2 * margin);
      const fits = [0, 1, 2].filter((i) => capacities[i] >= label);
      const max = Math.min(...capacities);
      return solution(
        labelAnswer(fits, max),
        mark(
          `띠 전체 ${q(w)}밀리미터를 백 퍼센트로 두면 물감, 색종이, 붓 조각의 길이는 차례로 ${list(widths)}밀리미터이다. 붓은 앞의 두 항목을 제외한 나머지 비율로 계산했다.`,
          "두 항목 이상의 길이를 백분율과 연결했다.",
          "백분율 경계를 먼저 실제 위치로 바꾼 뒤 이웃한 경계의 차를 써도 된다.",
          "백분율을 밀리미터 길이로 그대로 읽었다.",
        ),
        mark(
          `조각마다 가운데에 놓으므로 양끝에서 ${q(margin)}밀리미터씩 확보한다. 이름표에 쓸 수 있는 너비는 차례로 ${list(capacities)}밀리미터이다. 그중 ${q(label)}밀리미터 이상인 조각에 주어진 이름표를 넣을 수 있다.`,
          "한 이름표에 양쪽 여백이 듦을 고려했다.",
          "이름표와 여백을 합한 길이를 조각 길이와 비교해도 된다.",
          "한쪽 여백만 뺐다.",
        ),
        mark(
          `세 곳에 모두 넣으려면 가장 좁은 곳에도 맞아야 한다. 사용할 수 있는 너비 중 가장 작은 값은 ${q(max)}밀리미터이다. 이 너비면 가장 좁은 곳의 두 여백도 지정된 값과 같아 붙일 수 있다.`,
          "가장 좁은 조각이 공통 너비를 제한함을 설명했다.",
          "세 곳에서 허용되는 너비의 공통 부분에서 가장 큰 값을 찾아도 된다.",
          "가장 긴 조각의 너비를 공통 너비로 했다.",
        ),
      );
    },
    check([a, b, w, label, margin]) {
      const widths = [a, b, 100 - a - b].map((v) => (w * v) / 100);
      requireCondition(
        allIntegers(...widths) &&
          widths.every((v) => v > 2 * margin) &&
          label > 0,
      );
      const ok = (width: number, i: number) =>
        (widths[i] - width) / 2 >= margin;
      const fits = [0, 1, 2].filter((i) => ok(label, i));
      const max = range(1, w)
        .filter((v) => [0, 1, 2].every((i) => ok(v, i)))
        .at(-1);
      requireCondition(max !== undefined && fits.length > 0 && fits.length < 3);
      return proof(
        labelAnswer(fits, max),
        list(widths),
        [list(widths.map((v) => v - 2 * margin)), label],
        max,
      );
    },
  }),
  family({
    key: "coarsest-strip-grid",
    lesson: 2,
    title: "세 조각이 모두 맞는 가장 성긴 눈금",
    difficulty: "심화중",
    insight:
      "가장 큰 묶음 단위가 세 개수를 모두 나누어야 하며, 이를 기준으로 각 경계를 놓는다.",
    prerequisites: ["e6-1-5-1-c3", "e5-1-2-3-c3"],
    prompt: text`동네 축제에서 배지, 엽서, 손수건을 각각 $@$개, $@$개, $@$개 만들었다. 띠를 같은 크기의 칸으로 나누어 왼쪽부터 배지, 엽서, 손수건 순으로 나타낸다. 세 조각의 길이는 개수에 정확히 비례하고 모든 경계는 눈금에 놓여야 한다. 필요한 최소 칸 수와 왼쪽 끝을 $0$으로 센 두 경계의 눈금을 설명하시오.`,
    editions: [
      [24, 36, 60],
      [28, 42, 56],
      [45, 75, 105],
      [36, 54, 108],
    ],
    explain([a, b, c]) {
      const d = range(1, Math.min(a, b, c))
        .filter((i) => [a, b, c].every((v) => v % i === 0))
        .at(-1)!;
      const gcdAB = range(1, Math.min(a, b))
        .filter((i) => a % i === 0 && b % i === 0)
        .at(-1)!;
      const n = (a + b + c) / d,
        x = a / d,
        y = b / d;
      return solution(
        gridAnswer(n, x, x + y),
        mark(
          `모든 경계가 눈금에 오려면 세 조각의 칸 수의 비가 ${q(`${a}:${b}:${c}`)}와 같아야 한다. 칸 수가 가장 적을 때는 이 비를 자연수로 나타내되 세 수에 공통으로 남는 약수를 모두 없앤 형태이다.`,
          "항목별 개수의 비가 칸 수의 비와 같음을 설명했다.",
          "각 항목의 분수를 만든 뒤 모든 조각이 정수 칸이 되도록 같은 단위분수를 찾아도 된다.",
          "조각마다 서로 다른 크기의 눈금을 썼다.",
        ),
        mark(
          `배지와 엽서 개수의 최대공약수는 ${q(gcdAB)}이고, 이것과 손수건 개수의 최대공약수는 ${q(d)}이다. 이 수로 모두 나누면 조각 길이는 차례로 ${list([x, y, c / d])}칸이다. 이보다 작은 정수 칸 수의 비로는 세 수를 정확히 나타낼 수 없다.`,
          "세 개수에서 공통 약수를 실제로 찾았다.",
          "세 개수의 약수를 나열해 가장 큰 공약수를 고를 수도 있다.",
          "앞 두 항목의 최대공약수만 사용했다.",
        ),
        mark(
          `세 길이를 더하면 전체는 ${q(n)}칸이다. 배지가 끝나는 첫 경계는 ${q(x)} 눈금이고, 엽서까지 끝나는 둘째 경계는 ${q(x + y)} 눈금이다.`,
          "세 칸 수를 합쳐 전체를 정했다.",
          "둘째 경계를 오른쪽 끝에서 손수건 칸 수만큼 되돌아와 정해도 된다.",
          "엽서 칸 수만 둘째 경계에 적었다.",
        ),
      );
    },
    check([a, b, c]) {
      requireCondition(a > 0 && b > 0 && c > 0);
      const total = a + b + c;
      const n = range(1, total).find((k) =>
        [a, b, c].every((v) => (v * k) % total === 0),
      )!;
      const x = (a * n) / total,
        y = (b * n) / total;
      return proof(
        gridAnswer(n, x, x + y),
        q(`${a}:${b}:${c}`),
        [total / n, list([x, y, (c * n) / total])],
        [n, x, x + y],
      );
    },
  }),
  family({
    key: "largest-residue-ticks",
    lesson: 2,
    title: "남는 칸을 소수 부분 순으로 배정하기",
    difficulty: "심화중",
    insight:
      "첫 배정에서 버린 소수 부분의 크기와 띠 전체에 남는 칸 수를 함께 적용한다.",
    prerequisites: ["e6-1-5-1-c3", "e5-2-1-5-c1", "e6-1-3-5-c1"],
    prompt: text`박물관의 문구, 엽서, 책갈피 판매 건수가 각각 $@$건, $@$건, $@$건이다. 같은 크기의 $@$칸에 왼쪽부터 이 순서로 띠그래프를 그린다. 먼저 정확한 칸 수에서 소수 부분을 버리고 그만큼 배정한다. 남은 칸은 처음 계산의 소수 부분이 큰 항목부터 서로 다른 항목에 한 칸씩 더 준다. 세 조각에 배정할 칸 수와 왼쪽 끝을 $0$으로 센 두 경계 눈금을 구하시오.`,
    editions: [
      [16, 19, 15, 20],
      [11, 9, 30, 21],
      [22, 13, 15, 20],
      [28, 17, 5, 20],
    ],
    explain([a, b, c, w]) {
      const total = a + b + c;
      const raw = [a, b, c].map((v) => (w * v) / total);
      const floors = raw.map(Math.floor);
      const left = w - sum(floors);
      const order = [0, 1, 2].sort(
        (i, j) => ((w * [a, b, c][j]) % total) - ((w * [a, b, c][i]) % total),
      );
      const counts = floors.map(
        (v, i) => v + Number(order.slice(0, left).includes(i)),
      );
      const [x, y, z] = counts;
      return solution(
        ticksAnswer(x, y, z),
        mark(
          `전체 판매 건수 ${q(total)}를 기준으로 각 판매 건수의 비율을 ${q(w)}칸에 적용한다. 정확한 칸 수는 문구, 엽서, 책갈피 순으로 ${list(raw)}칸이다.`,
          "정확한 칸 수 한 가지 이상을 전체 판매 건수로 계산했다.",
          "전체 건수와 띠 칸 수의 비로 한 건이 뜻하는 칸 수를 먼저 구해도 된다.",
          "판매 건수를 그대로 칸 수로 썼다.",
        ),
        mark(
          `소수 부분을 버린 뒤에는 차례로 ${list(floors)}칸이어서 ${q(left)}칸이 남는다. 소수 부분이 큰 ${order
            .slice(0, left)
            .map((i) => ["문구", "엽서", "책갈피"][i])
            .join(", ")}에 한 칸씩 배정한다.`,
          "처음 배정한 세 칸 수와 남은 칸 수를 정했다.",
          "정확한 칸 수를 계산할 때 나눗셈의 나머지가 큰 순으로 선택해도 된다.",
          "정수 칸 수가 가장 큰 항목부터 배정했다.",
        ),
        mark(
          `완성된 조각은 차례로 ${list(counts)}칸이다. 합이 ${q(w)}칸이므로 빈틈이 없다. 처음 한 조각과 처음 두 조각을 지난 자리에 각각 ${q(x)}, ${q(x + y)} 눈금을 표시한다.`,
          "마지막 배정을 반영해 세 조각의 칸 수를 구했다.",
          "오른쪽 끝에서 마지막 조각의 칸 수를 빼 둘째 눈금을 확인해도 된다.",
          "남은 칸을 더하기 전의 값을 경계에 썼다.",
        ),
      );
    },
    check([a, b, c, w]) {
      const total = a + b + c,
        numerators = [a, b, c].map((v) => v * w);
      const rem = numerators.map((v) => v % total);
      const bases = numerators.map((v, i) => (v - rem[i]) / total);
      const left = w - sum(bases);
      requireCondition(
        [a, b, c, w].every((v) => v > 0) && left > 0 && left < 3,
      );
      const scores = rem.map((v) => rem.filter((other) => other > v).length);
      requireCondition(rem.filter((_, i) => scores[i] < left).length === left);
      const [x, y, z] = bases.map((v, i) => v + Number(scores[i] < left));
      return proof(
        ticksAnswer(x, y, z),
        list(numerators.map((v) => v / total)),
        [list(bases), left],
        [list([x, y, z]), x + y],
      );
    },
  }),
  family({
    key: "smallest-extra-batch",
    lesson: 2,
    title: "두 안내 눈금을 지키는 최소 추가 배치",
    difficulty: "심화상",
    insight:
      "첫 조각만 늘리면 첫 경계와 둘째 경계가 각기 다른 속도로 오른쪽으로 움직여 두 조건이 서로 다른 한계를 정한다.",
    prerequisites: ["e6-1-5-1-c2", "e6-1-4-5-c3", "e5-2-1-1-c3"],
    prompt: text`가, 나, 다 분류의 스티커가 각각 $@$장, $@$장, $@$장 있다. 가 스티커만 $@$장짜리 묶음으로 추가할 수 있다. 추가한 뒤 가, 나, 다 순으로 띠그래프를 그릴 때 가의 끝 경계는 $@\%$ 이상이고 나의 끝 경계는 $@\%$ 이하여야 한다. 두 조건을 모두 만족하는 가장 적은 추가 장수와 이때의 두 경계 백분율을 구하시오.`,
    editions: [
      [10, 30, 40, 5, 28, 60],
      [15, 20, 40, 5, 38, 61],
      [10, 25, 30, 5, 44, 72],
      [10, 25, 40, 5, 47, 68],
    ],
    explain([a, b, c, pack, lo, hi]) {
      const total = a + b + c;
      const smallestTotal = (100 * (b + c)) / (100 - lo);
      const extra =
        Math.max(0, Math.ceil((smallestTotal - total) / pack)) * pack;
      const n = total + extra,
        x = (100 * (a + extra)) / n,
        y = (100 * (a + b + extra)) / n;
      const prev = extra - pack;
      return solution(
        additionAnswer(extra, x, y),
        mark(
          `첫 경계는 가 스티커의 비율, 둘째 경계는 가와 나를 합한 비율이다. 가만 추가하므로 첫 경계 오른쪽의 나와 다 ${q(b + c)}장, 둘째 경계 오른쪽의 다 ${q(c)}장은 그대로이다. 전체가 커질수록 각각의 오른쪽 몫이 작아져 두 경계 모두 오른쪽으로 움직인다.`,
          "두 경계의 뜻과 변하지 않는 장수를 설명했다.",
          "단계마다 남는 나와 다를 막대나 띠로 비교해서 이동 방향을 확인해도 된다.",
          "전체 장수는 그대로 두고 가의 장수만 바꾸었다.",
        ),
        mark(
          `${q(prev)}장을 추가하면 가는 전체 ${q(total + prev)}장 중 ${q(a + prev)}장이다. 이 장수는 전체의 ${p(lo)}에 해당하는 ${q((lo * (total + prev)) / 100)}장보다 적다. 더 적게 넣으면 첫 경계가 더 왼쪽이므로 한 묶음을 더한 ${q(extra)}장이 첫 조건을 만족할 수 있는 최소 추가량이다.`,
          "한 묶음 덜 넣었을 때 첫 경계 조건이 실패함을 보였다.",
          "가능한 묶음 수마다 전체와 첫 조각의 비율을 표로 대조해도 된다.",
          "스티커를 묶음 단위로만 추가할 수 있다는 조건을 빼먹었다.",
        ),
        mark(
          `${q(extra)}장을 추가한 전체는 ${q(n)}장이다. 가가 ${q(a + extra)}장이므로 첫 경계는 ${p(x)}, 가와 나는 ${q(a + b + extra)}장이므로 둘째 경계는 ${p(y)}이다. 첫 경계는 ${p(lo)} 이상, 둘째는 ${p(hi)} 이하이므로 두 조건이 모두 성립한다.`,
          "후보의 두 경계 중 하나를 올바른 새 전체를 기준으로 구했다.",
          "오른쪽에서 다의 비율을 빼 둘째 경계를 확인해도 된다.",
          "첫 경계만 확인하고 둘째 경계를 계산하지 않았다.",
        ),
      );
    },
    check([a, b, c, pack, lo, hi]) {
      requireCondition(
        a > 0 && b > 0 && c > 0 && pack > 0 && 0 < lo && lo < hi && hi < 100,
      );
      const good: number[] = [];
      for (const i of range(0, Math.ceil((100 * c) / (100 - hi) / pack))) {
        const n = i * pack;
        const total = a + b + c + n;
        if (
          100 * (b + c) <= (100 - lo) * total &&
          100 * c >= (100 - hi) * total
        )
          good.push(n);
      }
      const extra = good[0];
      requireCondition(extra > 0);
      const n = a + b + c + extra,
        x = 100 - (100 * (b + c)) / n,
        y = 100 - (100 * c) / n;
      requireCondition(allIntegers(x, y));
      return proof(
        additionAnswer(extra, x, y),
        [b + c, c],
        [extra - pack, extra, p(lo)],
        [p(x), p(y)],
      );
    },
  }),
  family({
    key: "directed-grid-corrections",
    lesson: 2,
    title: "방향이 정해진 오분류와 띠의 눈금",
    difficulty: "심화상",
    insight:
      "고정된 전체에서 양 끝 조각을 각각 가능한 가장 가까운 눈금으로 보내면 두 방향의 수정 횟수를 함께 최소화할 수 있다.",
    prerequisites: ["e6-1-5-1-c3", "e5-1-2-2-c1"],
    prompt: text`분류함 가, 나, 다의 카드가 각각 $@$장, $@$장, $@$장으로 기록되었다. 기록을 고칠 때에는 원래 가에 있던 카드를 나로, 원래 나에 있던 카드를 다로만 옮길 수 있고, 카드는 한 번만 옮긴다. 전체 카드 수는 그대로이다. 왼쪽부터 가, 나, 다 순으로 같은 크기의 $@$칸에 띠그래프를 그리며, 세 조각 모두 양의 길이이고 모든 경계가 눈금에 정확히 놓여야 한다. 옮기는 카드 수가 최소일 때 두 방향의 장수와 왼쪽 끝이 $0$일 때 두 경계 눈금을 구하시오.`,
    editions: [
      [17, 21, 22, 12],
      [26, 19, 27, 12],
      [31, 25, 24, 10],
      [24, 28, 32, 12],
    ],
    explain([a, b, c, w]) {
      const unit = (a + b + c) / w;
      const x = a % unit,
        y = (unit - (c % unit)) % unit;
      const start = (a - x) / unit,
        end = w - (c + y) / unit;
      return solution(
        correctionAnswer(x, y, start, end),
        mark(
          `전체 ${q(a + b + c)}장을 ${q(w)}칸에 나타내므로 한 칸은 ${q(unit)}장이다. 경계가 모두 눈금에 오려면 각 분류의 장수가 ${q(unit)}의 배수여야 한다.`,
          "한 칸에 해당하는 장수를 구했다.",
          "각 조각의 장수를 전체에 대한 분수로 나타내 정수 칸 조건을 써도 된다.",
          "칸마다 나타내는 장수가 다를 수 있다고 했다.",
        ),
        mark(
          `가는 나가는 쪽뿐이므로 ${q(a)}장 이하에서 가장 가까운 배수인 ${q(a - x)}장으로 줄인다. 그만큼 ${q(x)}장을 옮겨야 한다. 다는 들어오는 쪽뿐이므로 ${q(c)}장 이상에서 가장 가까운 배수 ${q(c + y)}장을 만들어 ${q(y)}장을 받는다. 이보다 적게 옮기면 각각 눈금에 맞지 않는다.`,
          "한 방향의 최소 장수만 구했다.",
          "가에서 남기는 장수와 다가 받는 장수의 경계를 수직선으로 찾을 수 있다.",
          "가는 올려 잡거나 다는 내려 잡았다.",
        ),
        mark(
          `다는 원래 나의 카드에서 받아야 하는데 ${q(b)}장 중 ${q(y)}장을 골라 보낼 수 있다. 나에는 ${q(b + x - y)}장이 남아 양의 정수 칸이 된다. 두 최소 횟수를 동시에 실현할 수 있으며, 가가 끝나는 자리는 ${q(start)}, 다가 시작하는 자리는 ${q(end)} 눈금이다.`,
          "나의 수정 뒤 장수와 눈금 하나를 맞게 구했다.",
          "양 끝의 조각 길이를 정하고 전체 칸 중 나의 길이가 남는지 확인해도 된다.",
          "가에서 옮긴 카드를 다시 다로 옮겼다.",
        ),
      );
    },
    check([a, b, c, w]) {
      const t = a + b + c;
      requireCondition(w > 0 && allIntegers(t / w));
      const options = range(0, a - 1).flatMap((x) =>
        range(0, b).flatMap((y) => {
          const values = [a - x, b + x - y, c + y];
          return values.every((v) => v > 0 && (v * w) % t === 0)
            ? [{ x, y, values }]
            : [];
        }),
      );
      const best = Math.min(...options.map(({ x, y }) => x + y));
      const optimal = options.filter(({ x, y }) => x + y === best);
      requireCondition(optimal.length === 1);
      const [{ x, y, values }] = optimal;
      const start = (values[0] * w) / t,
        end = ((values[0] + values[1]) * w) / t;
      return proof(
        correctionAnswer(x, y, start, end),
        [t, t / w],
        [values[0], values[2], x, y],
        [values[1], start, end],
      );
    },
  }),
];
