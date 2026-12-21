import {
  ends,
  explain,
  family,
  labels,
  list,
  m,
  mark,
  only,
  prior,
  proof,
  range,
  requireCondition,
  sum,
} from "./shared";

const sharedVisitors = family({
  key: "shared-visitors",
  lesson: 1,
  difficulty: "심화하",
  title: "두 체험 막대의 겹친 인원",
  insight:
    "두 막대가 각각 맞아도 같은 사람이 양쪽에 세어졌으면 합계에서 겹친 인원을 덜어야 한다.",
  prerequisites: [prior.total],
  chart: { labels: ["목공", "염색", "둘 다"], unit: "(명)", labelEvery: 2 },
  prompt:
    "체험 마당에 온 학생은 목공과 염색 중 적어도 한 가지에 참여했다. 그래프에는 목공에 참여한 학생, 염색에 참여한 학생, 두 가지에 모두 참여한 학생의 수를 그렸다. 두 체험의 인원을 더한 수와 실제 참가 인원을 각각 구하고, 두 수가 다른 까닭을 설명하시오.",
  editions: [
    [2, 14, 18, 6],
    [3, 12, 21, 9],
    [2, 16, 22, 8],
    [4, 20, 28, 12],
  ],
  explain(_, { values: [a, b, c] }) {
    const total = a + b,
      unique = total - c;
    return explain(
      `막대 두 개의 합 ${m(total)}명, 실제 ${m(unique)}명`,
      "어느 한 체험에 참여했으면 그 체험의 막대에 한 번 들어간다.",
      [
        mark(
          `목공은 ${m(a)}명, 염색은 ${m(b)}명이므로 두 막대의 합은 ${m(`${a}+${b}=${total}`)}명이다.`,
          "두 체험의 인원을 바르게 읽었다.",
          "두 막대를 이어 전체 칸 수를 읽어도 된다.",
          "두 체험의 막대 길이를 뺐다.",
        ),
        mark(
          `둘 다 막대의 ${m(c)}명은 이미 목공과 염색에 한 번씩 들어 있으므로 합계에서 ${m(c)}명을 한 번 덜어야 한다.`,
          "두 체험에 참여한 학생이 두 번 세어졌음을 밝혔다.",
          "학생을 목공만, 염색만, 둘 다의 세 모둠으로 나누어도 된다.",
          "둘 다 막대를 합계에 다시 더했다.",
        ),
        mark(
          `따라서 실제 참가 인원은 ${m(`${total}-${c}=${unique}`)}명이다.`,
          "목공과 염색의 합에서 겹친 인원을 덜어야 함을 밝혔다.",
          "염색 막대에서 목공에도 참여한 학생을 먼저 덜고 목공 인원과 더해도 된다.",
          "겹친 학생을 두 번 빼서 어느 쪽에도 세지 않았다.",
        ),
      ],
      "적어도 한 가지 체험에 참여했으므로 이 합계에서 빠지는 참가자는 없다.",
    );
  },
  check(_, { values: [a, b, c] }) {
    requireCondition(c < Math.min(a, b));
    const differentStudents = a - c + (b - c) + c;
    return proof(
      `막대 두 개의 합 ${m(a + b)}명, 실제 ${m(differentStudents)}명`,
      ends([a + b]),
      c,
      ends([differentStudents]),
    );
  },
});

const sparseLabels = family({
  key: "sparse-labels",
  lesson: 1,
  difficulty: "심화하",
  title: "숫자가 없는 눈금선 사이의 두 막대",
  insight:
    "숫자가 적힌 두 눈금의 차를 그 사이 간격 수로 나누고, 막대 끝 사이의 간격으로 수량의 차를 읽는다.",
  prerequisites: [prior.legend, prior.grouping],
  chart: { labels: ["솔", "별"], unit: "(장)", labelEvery: 4 },
  prompt:
    "솔 모둠과 별 모둠이 만든 안내 카드 수를 나타낸 그래프이다. 눈금선에는 몇 곳에만 수를 썼다. 숫자가 적힌 이웃한 두 눈금 사이에 있는 칸을 세어 눈금 한 칸이 몇 장인지 구하고, 두 모둠이 만든 카드의 차를 설명하시오.",
  editions: [
    [2, 6, 14],
    [3, 21, 6],
    [4, 12, 20],
    [5, 35, 5],
  ],
  explain(_, { step, values: [a, b] }) {
    const gap = Math.abs(a - b),
      cells = gap / step;
    const winner = a > b ? "솔" : "별";
    return explain(
      `한 칸 ${m(step)}장, ${winner} 모둠이 ${m(gap)}장 더 많음`,
      "숫자가 붙지 않은 눈금선도 같은 간격으로 놓여 있다.",
      [
        mark(
          `${m(0)}장과 ${m(4 * step)}장이 적힌 두 눈금선 사이에는 ${m(4)}칸이 있다.`,
          "숫자가 적힌 두 눈금의 값을 읽었다.",
          "각 칸을 손가락으로 하나씩 짚어 세어도 된다.",
          "두 눈금선 자체의 개수를 칸 수로 세었다.",
        ),
        mark(
          `${m(4 * step)}장을 ${m(4)}칸으로 똑같이 나누므로 한 칸은 ${m(`${4 * step}\\div4=${step}`)}장이다.`,
          "두 숫자의 차를 칸 수로 나누어야 함을 밝혔다.",
          "네 번 더해 눈금에 적힌 값이 되는 수를 찾아도 된다.",
          "이웃한 두 숫자의 차를 한 칸의 값으로 보았다.",
        ),
        mark(
          `${winner} 모둠의 막대가 더 길고 두 끝은 ${m(cells)}칸 떨어져 있다. 카드 수의 차는 ${m(`${cells}\\times${step}=${gap}`)}장이다.`,
          "더 긴 막대와 두 끝 사이의 칸 수를 찾았다.",
          "막대 두 개의 끝 눈금을 각각 구하고 뺄 수도 있다.",
          "두 끝 사이 칸 수를 카드의 장수라고 했다.",
        ),
      ],
      "두 막대가 같은 곳에서 시작하므로 더 긴 부분만 세어도 수량의 차를 구할 수 있다.",
    );
  },
  check(_, { step, values: [a, b] }) {
    const smaller = Math.min(a, b);
    const larger = Math.max(a, b);
    const extra = range(1, 12).filter((i) => smaller + i * step <= larger);
    requireCondition(a !== b && smaller + extra.length * step === larger);
    return proof(
      `한 칸 ${m(step)}장, ${a > b ? "솔" : "별"} 모둠이 ${m(larger - smaller)}장 더 많음`,
      4 * step,
      ends([step]),
      ends([extra.length * step]),
    );
  },
});

const pairings = [
  [0, 1, 2, 3],
  [0, 2, 1, 3],
  [0, 3, 1, 2],
];
const pairingName = ([a, b, c, d]: readonly number[]) =>
  `${labels[a]}·${labels[b]}와 ${labels[c]}·${labels[d]}`;

const equalPairLoads = family({
  key: "equal-pair-loads",
  lesson: 1,
  difficulty: "심화중",
  title: "두 상자의 수가 같아지는 막대 짝",
  insight:
    "항목별 크기를 읽고 네 항목을 각각 한 번만 쓰는 짝을 빠짐없이 만들며 두 막대 합을 견준다.",
  prerequisites: [prior.total],
  chart: { labels, unit: "(개)", labelEvery: 2 },
  prompt:
    "가, 나, 다, 라 보관함의 천 조각 수를 막대그래프로 나타냈다. 보관함 두 곳의 천 조각을 한 상자에 모두 담고, 남은 두 곳의 천 조각은 다른 상자에 모두 담는다. 두 상자의 조각 수가 같아지는 짝과 한 상자에 든 조각 수를 구하고, 다른 짝으로는 같은 수가 되지 않는 까닭을 설명하시오.",
  editions: [
    [2, 6, 10, 14, 18],
    [3, 9, 24, 15, 18],
    [2, 8, 20, 16, 12],
    [4, 12, 20, 28, 36],
  ],
  explain(_, { values }) {
    const trials = pairings.map(([a, b, c, d]) => [
      values[a] + values[b],
      values[c] + values[d],
    ]);
    const good = only(pairings.filter((_, i) => trials[i][0] === trials[i][1]));
    const half = trials[pairings.indexOf(good)][0];
    const answer = `${pairingName(good)}를 각각 한 상자에 담고, 한 상자에 ${m(half)}개`;
    const trialsText = pairings.map((pair, i) => {
      const [a, b, c, d] = pair.map((j) => values[j]);
      const [left, right] = trials[i];
      return `${pairingName(pair)}를 짝지으면 ${m(`${a}+${b}=${left}`)}개와 ${m(`${c}+${d}=${right}`)}개가 되어 두 수가 ${left === right ? "같다" : "다르다"}.`;
    });
    return explain(
      answer,
      "각 보관함의 천 조각은 한 상자에만 들어간다.",
      [
        mark(
          `그래프에서 보관함의 조각 수를 읽으면 가, 나, 다, 라 차례로 ${list(values, "개")}이다.`,
          "보관함 두 곳 이상의 조각 수를 읽었다.",
          "같은 눈금으로 각 막대의 칸 수를 세어 바꾸어도 된다.",
          "막대 높이의 순서만 적고 수량을 읽지 않았다.",
        ),
        mark(
          `가와 함께 넣을 곳은 나, 다, 라뿐이다. 나머지 두 곳을 다른 상자에 넣으므로 짝은 ${m(3)}가지이다. ${trialsText.join(" ")}`,
          "가의 짝을 둘 이상 골라 각각 두 상자의 합을 확인했다.",
          "가와 함께 담을 곳을 정해 표를 만들어도 된다.",
          "한 조합에서 보관함을 두 번 사용했다.",
        ),
        mark(
          `합이 ${m(half)}개로 같은 ${pairingName(good)}만 조건에 맞는다.`,
          "같은 합이 되는 짝을 찾았다.",
          "전체의 절반이 되는 두 보관함을 찾고 나머지 조합도 제외해도 된다.",
          "한 상자의 개수 대신 두 상자의 합을 답했다.",
        ),
      ],
      "가의 짝을 모두 살폈으므로 같은 수가 되는 다른 방법은 없다.",
    );
  },
  check(_, { values }) {
    const half = sum(values) / 2;
    const mate = only(
      range(1, 3).filter((i) => values[i] === half - values[0]),
    );
    const remaining = range(1, 3).filter((i) => i !== mate);
    return proof(
      `${pairingName([0, mate, ...remaining])}를 각각 한 상자에 담고, 한 상자에 ${m(half)}개`,
      values,
      [3, ...ends([half])],
      half,
    );
  },
});

const thresholdBands = family({
  key: "threshold-bands",
  lesson: 1,
  difficulty: "심화중",
  title: "기준 이상을 센 막대에서 구간별 인원 읽기",
  insight:
    "더 높은 기준을 넘은 사람은 낮은 기준에도 들어가므로 이웃한 막대의 차로 구간별 인원을 분리한다.",
  prerequisites: [prior.total],
  chart: {
    labels: ["한 바퀴", "두 바퀴", "세 바퀴", "네 바퀴"],
    unit: "(명)",
    labelEvery: 2,
  },
  prompt:
    "걷기 행사에서 모든 참가자는 한 바퀴 이상 걸었다. 그래프의 각 막대는 표시한 바퀴 수 이상 걸은 사람을 세어 그렸다. 정확히 한 바퀴, 두 바퀴, 세 바퀴 걸은 인원과 네 바퀴 이상 걸은 인원 중 가장 많은 구간을 찾고, 네 구간의 인원을 각각 구해 까닭을 설명하시오.",
  editions: [
    [2, 22, 12, 8, 2],
    [2, 26, 20, 8, 4],
    [1, 21, 17, 12, 3],
    [2, 30, 24, 16, 12],
  ],
  explain(_, { values: [a, b, c, d] }) {
    const counts = [a - b, b - c, c - d, d];
    const groups = ["한 바퀴", "두 바퀴", "세 바퀴", "네 바퀴 이상"];
    const winner = groups[counts.indexOf(Math.max(...counts))];
    const answer = `차례로 ${list(counts, "명")}, ${winner} 구간이 가장 많음`;
    return explain(
      answer,
      "더 많이 걸은 참가자는 더 낮은 기준을 붙인 막대에도 들어간다.",
      [
        mark(
          `한 바퀴 이상 ${m(a)}명에서 두 바퀴 이상 ${m(b)}명을 빼면 정확히 한 바퀴는 ${m(`${a}-${b}=${a - b}`)}명이다.`,
          "두 바퀴 이상인 사람을 한 바퀴 이상인 사람에서 빼야 함을 밝혔다.",
          "두 막대의 끝 사이를 세어도 된다.",
          "한 바퀴 이상 막대 전체를 한 바퀴 인원으로 보았다.",
        ),
        mark(
          `같은 방법으로 정확히 두 바퀴는 ${m(`${b}-${c}=${b - c}`)}명, 세 바퀴는 ${m(`${c}-${d}=${c - d}`)}명이다. 네 바퀴 이상은 더 나누지 않으므로 끝 막대의 ${m(d)}명을 그대로 쓴다.`,
          "두 바퀴 또는 세 바퀴 구간 중 하나의 인원을 찾았다.",
          "맨 높은 기준의 막대부터 거꾸로 올라가며 인원을 분리해도 된다.",
          "두 바퀴 인원을 구할 때 네 바퀴 이상 인원만 뺐다.",
        ),
        mark(
          `구간별 인원 ${list(counts, "명")}을 비교하면 ${winner} 구간의 ${m(Math.max(...counts))}명이 가장 많다.`,
          "네 구간 중 가장 큰 인원을 찾았다.",
          "구간별 인원으로 막대 네 개를 새로 그려 비교해도 된다.",
          "처음 그래프에서 가장 긴 막대를 그대로 골랐다.",
        ),
      ],
      "이렇게 나눈 각 구간에는 같은 참가자가 두 번 들어가지 않는다.",
    );
  },
  check(_, { values }) {
    const counts = [0, 0, 0, 0];
    for (const rank of range(1, values[0])) {
      const band = values.filter((count) => rank <= count).length;
      counts[band - 1]++;
    }
    const winner = only(
      counts.map((n, i) => [n, i]).filter(([n]) => n === Math.max(...counts)),
    )[1];
    return proof(
      `차례로 ${list(counts, "명")}, ${["한 바퀴", "두 바퀴", "세 바퀴", "네 바퀴 이상"][winner]} 구간이 가장 많음`,
      ends(counts.slice(0, 1)),
      [...ends(counts.slice(1, 3)), m(counts[3])],
      counts,
    );
  },
});

const agreeingNotes = family({
  key: "agreeing-notes",
  lesson: 1,
  difficulty: "심화상",
  title: "세 기록 중 두 기록으로 원래 눈금 찾기",
  insight:
    "막대 높이의 합, 차, 한 막대의 높이가 각각 제시하는 눈금을 복원하고 맞는 두 기록으로 공통 단위를 정한다.",
  prerequisites: [prior.sameUnit, prior.total, prior.grouping],
  chart: { labels, unit: "(칸)", labelEvery: 2 },
  prompt:
    "가, 나, 다, 라의 씨앗 수를 한 막대그래프로 그렸다. 그림의 세로축에는 기준선 위의 칸 수만 적혀 있다. 한 칸이 나타내는 씨앗 수는 어느 막대에서나 같은 자연수이다. 메모에는 가와 나의 합이 $@$개, 다가 라보다 $@$개 더 많음, 나가 $@$개라고 적혀 있다. 세 메모 중 두 개만 맞다. 틀린 메모를 바르게 고치고 한 칸이 나타내는 씨앗 수를 구하시오.",
  editions: [
    [1, 3, 5, 9, 5, 32, 24, 20],
    [1, 4, 6, 9, 3, 50, 30, 18],
    [1, 3, 7, 8, 3, 40, 30, 42],
    [1, 2, 7, 9, 5, 63, 36, 49],
  ],
  explain([total, gap, bNote], { values: [a, b, c, d] }) {
    const each = [total / (a + b), gap / (c - d), bNote / b];
    const k = only(
      each
        .filter((unit) => each.filter((value) => value === unit).length === 2)
        .filter((unit, i, all) => all.indexOf(unit) === i),
    );
    const wrong = each.findIndex((value) => value !== k);
    const correct = [a + b, c - d, b][wrong] * k;
    const note = [
      `가와 나의 합은 ${m(correct)}개`,
      `다는 라보다 ${m(correct)}개 더 많음`,
      `나는 ${m(correct)}개`,
    ][wrong];
    return explain(
      `한 칸 ${m(k)}개, ${note}`,
      "맞는 기록을 이용하면 어떤 막대를 보더라도 눈금 한 칸의 크기는 같다.",
      [
        mark(
          `가와 나의 길이를 합하면 ${m(`${a}+${b}=${a + b}`)}칸이다. 합계 메모가 맞다면 한 칸은 ${m(`${total}\\div${a + b}=${each[0]}`)}개이다.`,
          "가와 나의 칸 수를 합했다.",
          "두 막대를 밑에서부터 이어 세어도 된다.",
          "합한 씨앗 수를 가의 칸 수로만 나누었다.",
        ),
        mark(
          `다와 라의 길이 차는 ${m(`${c}-${d}=${c - d}`)}칸이므로 차이 메모가 맞다면 한 칸은 ${m(`${gap}\\div${c - d}=${each[1]}`)}개이다. 나는 ${m(b)}칸이므로 나에 대한 메모가 맞다면 ${m(`${bNote}\\div${b}=${each[2]}`)}개이다.`,
          "차이 메모와 나에 대한 메모 중 하나로 한 칸의 수를 구했다.",
          "각 메모에 필요한 씨앗 수를 같은 수씩 더해 확인해도 된다.",
          "다와 라의 칸 수를 더해 차이 메모에 적용했다.",
        ),
        mark(
          `${m(k)}개가 두 메모에서 나왔으므로 이것이 실제 한 칸의 크기이다. 나머지 메모에 해당하는 ${m([a + b, c - d, b][wrong])}칸은 ${m(`${[a + b, c - d, b][wrong]}\\times${k}=${correct}`)}개이다.`,
          "같은 수가 나온 두 메모를 찾아 한 칸의 크기를 정했다.",
          "한 칸의 값을 후보마다 적용해 세 메모 중 두 개가 맞는지 확인해도 된다.",
          "서로 다른 눈금 후보의 가운데 값을 골랐다.",
        ),
      ],
      `따라서 틀린 메모에 ‘${note}’이라고 적는다.`,
    );
  },
  check([total, gap, bNote], { values: [a, b, c, d] }) {
    const k = only(
      range(1, Math.max(total, gap, bNote)).filter(
        (unit) =>
          [
            a * unit + b * unit === total,
            c * unit - d * unit === gap,
            b * unit === bNote,
          ].filter(Boolean).length === 2,
      ),
    );
    const results = [(a + b) * k, (c - d) * k, b * k];
    const wrong = results.findIndex(
      (value, i) => value !== [total, gap, bNote][i],
    );
    const correct = results[wrong];
    const correction = [
      `가와 나의 합은 ${m(correct)}개`,
      `다는 라보다 ${m(correct)}개 더 많음`,
      `나는 ${m(correct)}개`,
    ][wrong];
    return proof(
      `한 칸 ${m(k)}개, ${correction}`,
      ends([total / (a + b)]),
      ends([gap / (c - d), bNote / b]),
      ends([correct]),
    );
  },
});

const oneGridError = family({
  key: "one-grid-error",
  lesson: 1,
  difficulty: "심화상",
  title: "합계와 두 짝의 차로 한 칸 틀린 막대 찾기",
  insight:
    "전체에서 고칠 방향을, 두 짝의 차에서 고칠 짝을, 짝 안의 길이 조건에서 고칠 막대를 결정한다.",
  prerequisites: [prior.total, prior.sameUnit],
  chart: { labels, unit: "(개)", labelEvery: 2 },
  prompt:
    "네 공방에서 모은 헝겊 수를 그래프로 옮기면서 막대 한 개의 끝을 한 칸 높게 또는 낮게 그렸다. 원래 헝겊은 모두 $@$개이다. 원래는 다와 라의 합이 가와 나의 합보다 $@$개 더 많고, 두 공방씩 묶은 두 짝 중 한 짝에서 두 공방의 헝겊 수가 같다. 잘못 그린 공방과 바른 헝겊 수를 구하고 이유를 설명하시오.",
  editions: [
    [2, 6, 8, 14, 16, 46, 14],
    [2, 10, 12, 16, 18, 54, 14],
    [3, 9, 12, 18, 21, 63, 21],
    [4, 8, 12, 24, 28, 68, 28],
  ],
  explain([total, gap], { step, values: [a, b, c, d] }) {
    const plotted = a + b + c + d,
      left = a + b,
      right = c + d;
    const delta = total - plotted;
    const add = delta > 0;
    const start = right - left;
    const leftGap = start - delta,
      rightGap = start + delta;
    const useLeft = leftGap === gap;
    const [lo, hi] = useLeft ? [a, b] : [c, d];
    const label = labels[(useLeft ? 0 : 2) + (add ? 0 : 1)];
    const real = add ? hi : lo;
    const answer = `${label} 공방, ${m(real)}개`;
    const op = add ? "+" : "-";
    return explain(
      answer,
      "자료표의 합계와 그래프에 옮긴 수의 합계를 먼저 비교한다.",
      [
        mark(
          `네 막대의 합은 ${m(`${a}+${b}+${c}+${d}=${plotted}`)}개이다. 원래의 ${m(total)}개가 ${m(step)}개 더 ${add ? "많으므로 한 칸을 높인다" : "적으므로 한 칸을 낮춘다"}.`,
          "그래프에 그려진 네 막대의 전체 합을 구했다.",
          "자료의 합계를 칸 수로 바꾸어 비교해도 된다.",
          "원래 합계보다 그래프의 합이 작은데도 막대를 낮춘다.",
        ),
        mark(
          `짝의 합은 가와 나 ${m(`${a}+${b}=${left}`)}개, 다와 라 ${m(`${c}+${d}=${right}`)}개이다. 가와 나를 고치면 차가 ${m(`${right}-(${left}${op}${step})=${leftGap}`)}개이고, 다와 라를 고치면 ${m(`(${right}${op}${step})-${left}=${rightGap}`)}개이다. 원래 차 ${m(gap)}개와 맞는 짝은 ${useLeft ? "가와 나" : "다와 라"}이다.`,
          "두 짝의 현재 합이나 고친 뒤의 차 하나를 바르게 구했다.",
          "현재 두 짝 차가 어떻게 변하는지 칸으로 비교해도 된다.",
          "어느 짝을 고쳐도 두 합의 차가 같은 방향으로 변한다고 했다.",
        ),
        mark(
          `고치지 않는 짝의 막대 두 개는 여전히 길이가 다르다. 따라서 선택한 짝의 ${m(lo)}개와 ${m(hi)}개가 같아져야 한다. ${add ? "짧은 막대를 높여" : "긴 막대를 낮춰"} ${label}의 끝을 ${m(real)}개에 맞춘다.`,
          "고쳐야 할 짝에서 두 길이가 같아져야 함을 밝혔다.",
          "선택한 짝 안에서 두 가지 수정 결과를 각각 그려도 된다.",
          "선택한 짝에서 길이 차가 더 벌어지는 쪽의 막대를 골랐다.",
        ),
      ],
      "이렇게 고치면 원래 합계와 두 짝의 차를 유지하면서 한 짝의 막대 길이가 같아진다.",
    );
  },
  check([total, gap], { step, values }) {
    const edits = values.flatMap((n, i) =>
      [-step, step].map((change) => ({
        i,
        result: values.map((x, j) => (i === j ? n + change : x)),
      })),
    );
    const [a, b, c, d] = values;
    const { i, result } = only(
      edits.filter(
        ({ result: [w, x, y, z] }) =>
          Math.min(w, x, y, z) > 0 &&
          w + x + y + z === total &&
          y + z - w - x === gap &&
          Number(w === x) + Number(y === z) === 1,
      ),
    );
    const diff = total - sum(values);
    return proof(
      `${labels[i]} 공방, ${m(result[i])}개`,
      ends([sum(values)]),
      ends([c + d - a - b - diff, c + d - a - b + diff]),
      result[i],
    );
  },
});

export const readFamilies = [
  sharedVisitors,
  sparseLabels,
  equalPairLoads,
  thresholdBands,
  agreeingNotes,
  oneGridError,
];
