import {
  area,
  cc,
  cm,
  cubeM,
  cuPerM,
  div,
  family,
  m,
  mark,
  meters,
  only,
  proof,
  range,
  requireCondition,
  solution,
  times,
} from "./shared";

const squareM = (value: string | number) => m(value + "\\,\\mathrm{m}^2");
const inCm = (meters: number) => Math.round(meters * 100);
const inCc = (cubicMeters: number) => Math.round(cubicMeters * cuPerM);
const factor = m("100\\times100\\times100=1000000");

const mixed = family({
  key: "mixed-dimension-labels",
  lesson: 3,
  title: "길이표와 부피표가 서로 다른 두 받침 비교하기",
  difficulty: "심화하",
  insight:
    "첫 물체의 길이 단위를 맞추어 부피를 구한 뒤 둘째 물체의 부피를 같은 단위로 읽는다.",
  prerequisites: ["e6-1-6-2-c4", "e4-2-3-7-c1"],
  prompt: `직육면체 받침 가의 가로는 ${meters("@")}, 세로는 ${meters("@")}, 높이는 ${cm("@")}입니다. 받침 나에는 부피만 ${cc("@")}로 적혀 있습니다. 두 받침 중 부피가 더 큰 쪽을 고르고, 두 부피의 차를 세제곱미터로 구하세요. 비교에 필요한 단위를 어떻게 맞췄는지 설명하세요.`,
  editions: [
    [2, 1.5, 40, 1050000],
    [1.5, 1.2, 60, 1280000],
    [2.4, 1.5, 50, 1460000],
    [2.5, 1.2, 70, 2370000],
  ],
  explain([w, d, h, b]) {
    const a = inCm(w) * inCm(d) * h,
      gap = Math.abs(a - b),
      larger = a > b ? "가" : "나";
    return solution(
      mixedAnswer(larger, gap),
      mark(
        `가의 세 길이를 센티미터로 나타내면 ${cm(inCm(w))}, ${cm(inCm(d))}, ${cm(h)}이다. 따라서 가의 부피는 ${cc(`${inCm(w)}${times}${inCm(d)}${times}${h}=${a}`)}이다.`,
        "가의 세 길이를 센티미터로 맞췄다.",
        "높이를 미터로 바꾸어 부피를 세제곱미터로 구해도 된다.",
        "미터와 센티미터를 맞추지 않고 길이의 수만 곱했다.",
      ),
      mark(
        `한 변이 ${cm(100)}인 정육면체의 부피가 ${cubeM(1)}이므로, ${factor}에 따라 ${cubeM(1)}는 ${cc(cuPerM)}이다. 두 부피를 세제곱센티미터로 비교하면 ${cc(a)}인 가와 ${cc(b)}인 나 중 ${larger}가 더 크다.`,
        "두 부피를 같은 단위로 비교했다.",
        "두 부피를 모두 세제곱미터로 바꿔 대소를 비교해도 된다.",
        "길이의 단위와 똑같이 백으로 나눴다.",
      ),
      mark(
        `두 부피의 큰 수에서 작은 수를 빼면 ${cc(`${Math.max(a, b)}-${Math.min(a, b)}=${gap}`)}이다. 세제곱미터로 나타내면 ${cubeM(`${gap}${div}${cuPerM}=${gap / cuPerM}`)}이다.`,
        "같은 단위의 두 부피에서 차를 구했다.",
        "부피를 먼저 각각 세제곱미터로 바꾼 뒤 차를 구해도 된다.",
        "세제곱센티미터로 구한 차에 세제곱미터 단위를 바로 붙였다.",
      ),
    );
  },
  check([w, d, h, b]) {
    const a = inCc(w * d * (h / 100));
    requireCondition(a !== b);
    const gap = Math.abs(a - b);
    return proof(
      mixedAnswer(a > b ? "가" : "나", gap),
      cc(`=${a}`).slice(1),
      [cc(a), cc(b)],
      cubeM(`=${gap / cuPerM}`).slice(1),
    );
  },
});

function mixedAnswer(name: string, gap: number) {
  return `${name}의 부피가 ${cubeM(gap / cuPerM)} 더 큼`;
}

const fractional = family({
  key: "fraction-of-cubic-stock",
  lesson: 3,
  title: "전체의 분수와 부피표로 남은 재료 구하기",
  difficulty: "심화하",
  insight:
    "전체를 분모만큼 등분하여 몇 몫이 쓰였는지 구하고, 별도로 적힌 사용량을 같은 부피 단위로 더한다.",
  prerequisites: ["e6-1-1-1-c1", "e5-2-2-2-c1"],
  prompt: `작업장에 재료가 ${cubeM("@")} 있었습니다. 오전에는 처음 부피의 ${m("\\frac{@}{@}")}를 쓰고, 오후에는 ${cc("@")}를 더 썼습니다. 그날 쓰고 남은 재료의 부피를 세제곱미터로 구하세요. 분수에 해당하는 오전 사용량과 오후 사용량을 어떻게 합했는지 설명하세요.`,
  editions: [
    [2, 2, 5, 480000],
    [3, 1, 4, 900000],
    [4, 3, 8, 1250000],
    [5, 3, 10, 1640000],
  ],
  explain([whole, number, den, afternoon]) {
    const all = inCc(whole),
      one = all / den,
      morning = one * number;
    const used = morning + afternoon,
      left = all - used;
    return solution(
      cubeM(left / cuPerM),
      mark(
        `${cubeM(1)}는 가로, 세로, 높이가 각각 ${cm(100)}인 정육면체 한 개의 부피다. ${factor}이므로 처음 부피는 ${cc(`${whole}${times}${cuPerM}=${all}`)}이다.`,
        "세 방향을 고려하여 세제곱미터와 세제곱센티미터 사이의 관계를 찾았다.",
        "오후 사용량을 처음부터 세제곱미터로 바꾸어도 된다.",
        "가로 방향만 센티미터 단위로 바꿨다.",
      ),
      mark(
        `처음 부피를 ${m(den)}등분한 한 몫은 ${cc(`${all}${div}${den}=${one}`)}이다. 오전에는 그런 몫을 ${m(number)}개 썼으므로 ${cc(`${one}${times}${number}=${morning}`)}를 썼다.`,
        "분모로 나누어 한 몫을 구했다.",
        "오전에 쓰고 남긴 분수만큼 먼저 구해도 된다.",
        "분모만 곱하거나 분자로 전체를 나눴다.",
      ),
      mark(
        `오전과 오후에 쓴 부피의 합은 ${cc(`${morning}+${afternoon}=${used}`)}이다. 남은 ${cc(`${all}-${used}=${left}`)}를 세제곱미터로 나타내면 ${cubeM(left / cuPerM)}이다.`,
        "오후 사용량까지 합해 처음 부피에서 뺐다.",
        "같은 단위에서 두 사용량을 차례로 빼도 된다.",
        "오후에 쓴 부피만 처음 부피에서 뺐다.",
      ),
    );
  },
  check([whole, number, den, afternoon]) {
    const all = inCc(whole),
      afterMorning = (all * (den - number)) / den;
    const left = afterMorning - afternoon;
    requireCondition(left > 0 && number < den);
    return proof(
      cubeM(left / cuPerM),
      cc(`=${all}`).slice(1),
      cc(`=${all - afterMorning}`).slice(1),
      [cc(`=${left}`).slice(1), cubeM(left / cuPerM)],
    );
  },
});

const counter = family({
  key: "cumulative-counter-audit",
  lesson: 3,
  title: "네 번의 같은 투입량으로 부피 기록 고치기",
  difficulty: "심화중",
  insight:
    "처음과 마지막 기록으로 한 번에 늘어난 양을 구하고, 그 양을 누적한 값과 단위가 섞인 기록을 각각 대조한다.",
  prerequisites: ["e6-1-1-1-c1", "e4-2-3-7-c1"],
  prompt: `통에 재료를 같은 부피씩 네 번 넣었고 그 사이에 재료를 빼내거나 흘린 양은 없습니다. 넣기 전 부피는 ${cubeM("@")}입니다. 첫 번째, 두 번째, 세 번째로 넣은 직후의 기록은 차례로 ${cc("@")}, ${cubeM("@")}, ${cc("@")}입니다. 네 번째로 넣은 직후의 부피는 ${cubeM("@")}입니다. 넣기 전과 네 번째 직후의 기록은 정확하고, 그 사이의 세 기록 중 하나만 잘못되었습니다. 한 번에 넣은 부피를 구하고 몇 번째 기록이 바른 값보다 얼마나 크거나 작은지 설명하세요. 고친 기록과 부피 차는 세제곱센티미터로 나타내세요.`,
  editions: [
    [1.2, 1500000, 1.71, 2100000, 2.4],
    [2.4, 2900000, 3.15, 3525000, 3.9],
    [0.8, 1150000, 1.5, 1790000, 2.2],
    [1.75, 1975000, 2.2, 2510000, 2.65],
  ],
  explain([start, entryOne, entryTwo, entryThree, end]) {
    const first = inCc(start),
      last = inCc(end),
      added = (last - first) / 4;
    const entries = [entryOne, inCc(entryTwo), entryThree];
    const correct = entries.map((_, i) => first + (i + 1) * added);
    const wrong = only([0, 1, 2].filter((i) => entries[i] !== correct[i]));
    const found = entries[wrong],
      fixed = correct[wrong];
    const diff = Math.abs(found - fixed),
      tooHigh = found > fixed;
    return solution(
      counterAnswer(added, wrong + 1, fixed, diff, tooHigh),
      mark(
        `${cubeM(1)}는 ${cm(100)}인 모서리 세 방향을 모두 곱한 ${cc(cuPerM)}이다. 처음과 마지막 부피를 같은 단위로 나타내면 ${cc(first)}와 ${cc(last)}이다.`,
        "처음과 마지막 중 한 기록을 세제곱센티미터로 바꾸었다.",
        "처음과 마지막의 차를 세제곱미터에서 구한 뒤 환산해도 된다.",
        "한 세제곱미터를 백 세제곱센티미터로 넣었다.",
      ),
      mark(
        `네 번 넣은 부피를 합하면 ${cc(`${last}-${first}=${last - first}`)}이다. 네 번에 같은 부피를 넣었으므로 한 번에 넣은 양은 ${cc(`${last - first}${div}4=${added}`)}이다.`,
        "처음과 마지막 기록의 차를 구했다.",
        "두 번째 직후의 부피를 처음과 마지막의 가운데 값으로 먼저 구한 뒤, 처음부터 두 번의 증가량을 써도 된다.",
        "마지막 기록을 네 번에 넣은 양으로 해석했다.",
      ),
      mark(
        `처음 부피에 한 번 넣은 양을 차례로 더하면 첫 번째 직후는 ${cc(`${first}+${added}=${correct[0]}`)}, 두 번째 직후는 ${cc(`${correct[0]}+${added}=${correct[1]}`)}, 세 번째 직후는 ${cc(`${correct[1]}+${added}=${correct[2]}`)}이다. 두 번째 기록을 세제곱센티미터로 나타내면 ${cc(entries[1])}이다. 세 기록을 비교하면 ${m(wrong + 1)}번째 기록인 ${cc(found)}만 바른 값 ${cc(fixed)}와 다르며, 그 값은 바른 값보다 ${cc(`${Math.max(found, fixed)}-${Math.min(found, fixed)}=${diff}`)} 더 ${tooHigh ? "크다" : "작다"}.`,
        "넣은 횟수에 맞춰 한 기록의 바른 값을 구했다.",
        "마지막 부피에서 한 번 넣은 양을 차례로 빼며 거슬러 가도 된다.",
        "한 번 넣은 부피를 넣은 직후의 전체 부피와 혼동했다.",
      ),
    );
  },
  check([start, a, b, c, end]) {
    const first = inCc(start),
      last = inCc(end),
      added = (last - first) / 4;
    requireCondition(added > 0);
    const matches = [a, inCc(b), c].map((read, index) => ({
      row: index + 1,
      read,
      expected: last - (3 - index) * added,
    }));
    const { row, read, expected } = only(
      matches.filter((item) => item.read !== item.expected),
    );
    const diff = Math.abs(expected - read);
    return proof(
      counterAnswer(added, row, expected, diff, read > expected),
      [cc(first), cc(last)],
      cc(`=${added}`).slice(1),
      [
        m(row) + "번째",
        ...matches.map((item) => cc(`=${item.expected}`).slice(1)),
        cc(`=${diff}`).slice(1),
      ],
    );
  },
});

function counterAnswer(
  added: number,
  row: number,
  correct: number,
  diff: number,
  tooHigh: boolean,
) {
  return `한 번에 ${cc(added)}를 넣음. ${m(row)}번째의 바른 기록은 ${cc(correct)}이고, 적힌 값은 ${cc(diff)} 더 ${tooHigh ? "큼" : "작음"}`;
}

const balance = family({
  key: "equal-volume-different-depth",
  lesson: 3,
  title: "두 통에 같은 부피를 맞춘 뒤의 높이 비교",
  difficulty: "심화중",
  insight:
    "옮긴 양만큼 한쪽은 줄고 다른 쪽은 늘어 차의 절반만 옮기며, 같은 부피라도 밑면이 다르면 높이가 다르다.",
  prerequisites: ["e6-1-6-2-c4", "e5-1-6-3-c2", "e6-1-1-1-c1"],
  prompt: `안쪽이 직육면체인 통 두 개가 있습니다. 통 가에는 물이 ${cubeM("@")}, 통 나에는 ${cc("@")} 있습니다. 통 가와 나의 안쪽 바닥 넓이는 각각 ${squareM("@")}, ${area("@")}입니다. 더 많이 담긴 통에서 다른 통으로 물을 옮겨 두 물의 부피를 같게 합니다. 물이 넘치거나 새지는 않습니다. 어느 통에서 몇 세제곱센티미터를 옮기는지 구하고, 옮긴 뒤 어느 통의 물 높이가 더 높은지 두 높이를 센티미터로 구하여 비교하세요.`,
  editions: [
    [1.4, 840000, 0.8, 7000],
    [0.9, 1500000, 1, 12000],
    [2.2, 1400000, 1.2, 15000],
    [1.6, 2300000, 1.5, 13000],
  ],
  explain([volumeA, b, baseA, baseB]) {
    const a = inCc(volumeA),
      diff = Math.abs(a - b),
      moved = diff / 2,
      common = Math.max(a, b) - moved;
    const aBase = Math.round(baseA * 10000);
    const hA = common / aBase,
      hB = common / baseB;
    const from = a > b ? "가" : "나";
    return solution(
      balanceAnswer(from, moved, hA, hB),
      mark(
        `한 변 ${cm(100)}인 정육면체의 부피는 ${cc(cuPerM)}이므로 가의 물은 ${cc(`${volumeA}${times}${cuPerM}=${a}`)}이다. 통 나의 물은 ${cc(b)}이므로 가와 나 중 ${from}에 더 많이 담겼다.`,
        "가에 담긴 부피를 세제곱센티미터로 바꿨다.",
        "나에 담긴 부피를 세제곱미터로 바꾸어 비교해도 된다.",
        "바닥 넓이의 단위 환산을 그대로 부피에 적용했다.",
      ),
      mark(
        `더 많이 담긴 통에서 물을 옮기면 그 통에서 줄어드는 만큼 다른 통에서 늘어난다. 따라서 두 부피의 차 ${cc(diff)}의 절반인 ${cc(`${diff}${div}2=${moved}`)}를 옮겨야 한다. 옮긴 뒤 두 통의 부피는 각각 ${cc(`${Math.max(a, b)}-${moved}=${common}`)}이다.`,
        "양쪽에서 차가 함께 줄어든다고 설명했다.",
        "두 부피를 합해 반으로 나눈 뒤 각 통의 처음 부피와 비교해도 된다.",
        "큰 통에서 두 부피 차에 해당하는 물을 전부 옮겼다.",
      ),
      mark(
        `바닥 넓이 ${squareM(1)}는 ${area(`100${times}100=10000`)}이므로 가의 바닥은 ${area(`${baseA}${times}10000=${aBase}`)}이다. 같은 부피를 각 바닥 넓이로 나누면 물 높이는 가가 ${cm(`${common}${div}${aBase}=${hA}`)}, 나가 ${cm(`${common}${div}${baseB}=${hB}`)}이다. 따라서 ${hA > hB ? "가" : "나"}의 물 높이가 더 높다.`,
        "두 바닥의 단위를 맞추거나 한 통의 물 높이를 구했다.",
        "두 바닥 넓이를 세제곱미터에 맞게 제곱미터로 바꾸고 높이를 구한 뒤 센티미터로 환산해도 된다.",
        "부피가 같아 높이도 같다고 보았다.",
      ),
    );
  },
  check([volumeA, b, baseA, baseB]) {
    const a = inCc(volumeA),
      common = (a + b) / 2;
    const hA = inCm(common / cuPerM / baseA),
      hB = common / baseB;
    const moved = Math.max(a, b) - common;
    requireCondition(a !== b && hA !== hB);
    return proof(
      balanceAnswer(a > b ? "가" : "나", moved, hA, hB),
      cc(`=${a}`).slice(1),
      [cc(`=${moved}`).slice(1), cc(`=${common}`).slice(1)],
      [cm(`=${hA}`).slice(1), cm(`=${hB}`).slice(1)],
    );
  },
});

function balanceAnswer(from: string, moved: number, hA: number, hB: number) {
  return `${from}에서 ${cc(moved)}를 옮김. 물 높이는 가 ${cm(hA)}, 나 ${cm(hB)}로 ${hA > hB ? "가" : "나"}가 더 높음`;
}

const replacements = family({
  key: "replacement-load-range",
  lesson: 3,
  title: "총부피 범위 안에서 큰 포장 상자 수 정하기",
  difficulty: "심화상",
  insight:
    "모두 작은 상자로 본 값에 교체할 때의 부피 증가를 누적해 두 경계에 맞는 정수 범위를 찾는다.",
  prerequisites: ["e6-1-6-2-c4", "e5-2-1-1-c3", "e5-1-2-1-c2"],
  prompt: `작은 상자와 큰 상자를 합하여 ${m("@")}개 보냅니다. 작은 상자 한 개의 바깥 부피는 ${cc("@")}입니다. 직육면체 모양인 큰 상자의 바깥 가로는 ${cm("@")}, 세로는 ${cm("@")}, 높이는 ${meters("@")}입니다. 보내는 상자의 바깥 부피를 모두 더한 값이 ${cubeM("@")} 이상 ${cc("@")} 이하가 되어야 합니다. 가능한 큰 상자 개수를 모두 구하고, 그중 가장 큰 개수에서 두 종류의 상자 수와 부피 합을 설명하세요.`,
  editions: [
    [10, 80000, 50, 40, 0.6, 0.94, 995000],
    [12, 90000, 60, 50, 0.5, 1.27, 1470000],
    [9, 120000, 60, 60, 0.5, 1.26, 1390000],
    [14, 100000, 50, 50, 0.8, 1.8, 2200000],
  ],
  explain([n, small, w, d, h, low, high]) {
    const large = w * d * inCm(h),
      minimum = inCc(low),
      start = n * small,
      gain = large - small;
    const first = Math.ceil((minimum - start) / gain),
      last = Math.floor((high - start) / gain);
    const at = (count: number) => start + gain * count;
    return solution(
      replacementAnswer(first, last, n, at(last)),
      mark(
        `큰 상자는 높이를 ${cm(inCm(h))}로 고치면 부피가 ${cc(`${w}${times}${d}${times}${inCm(h)}=${large}`)}이다. ${cubeM(1)}는 ${cc(cuPerM)}이므로 부피 합의 범위는 ${cc(minimum)} 이상 ${cc(high)} 이하이다.`,
        "한 상자의 부피와 범위 중 적어도 한 부분의 단위를 맞췄다.",
        "두 상자 부피와 부피 합의 범위를 모두 세제곱미터로 나타내도 된다.",
        "길이의 단위와 부피의 단위를 같은 배수로 환산했다.",
      ),
      mark(
        `처음에 모두 작은 상자로 생각하면 부피의 합이 ${cc(`${n}${times}${small}=${start}`)}이다. 한 개를 큰 상자로 바꿀 때마다 개수는 그대로이고 부피가 ${cc(`${large}-${small}=${gain}`)}씩 늘어난다.`,
        "모두 작은 상자라고 가정한 부피나 한 개를 교체할 때의 증가량을 구했다.",
        "큰 상자만 보낼 때부터 시작해 작은 상자로 하나씩 바꿔도 된다.",
        "작은 상자를 빼지 않고 큰 상자를 추가했다.",
      ),
      mark(
        `큰 상자가 ${m(first - 1)}개일 때 ${cc(at(first - 1))}로 아래 기준에 못 미치고, ${m(first)}개일 때 ${cc(at(first))}로 기준에 이른다. ${m(last)}개일 때는 ${cc(at(last))}로 위 기준을 넘지 않지만 ${m(last + 1)}개일 때는 ${cc(at(last + 1))}로 넘는다. 부피가 일정한 양씩 늘어나므로 처음과 마지막 사이의 개수가 모두 가능하다. 가장 많이 보낼 때 큰 상자는 ${m(last)}개, 작은 상자는 ${m(`${n}-${last}=${n - last}`)}개이다.`,
        "부피의 위아래 기준 중 한쪽을 만족하는 개수의 경계를 찾았다.",
        "큰 상자 개수를 하나씩 써서 두 기준에 모두 맞는 부피를 표시해도 된다.",
        "부피가 위 기준과 정확히 같은 경우를 제외했다.",
      ),
    );
  },
  check([n, small, w, d, h, low, high]) {
    const large = w * d * inCm(h),
      minimum = inCc(low);
    const cases = range(0, n).map((big) => ({
      big,
      sum: big * large + (n - big) * small,
    }));
    const feasible = cases.filter(({ sum }) => minimum <= sum && sum <= high);
    const first = feasible.at(0)?.big;
    const last = feasible.at(-1)?.big;
    requireCondition(first !== undefined && last !== undefined);
    requireCondition(first > 0 && last < n && first <= last && large > small);
    const total = cases[last].sum;
    return proof(
      replacementAnswer(first, last, n, total),
      [cc(`=${large}`).slice(1), cc(minimum)],
      [cc(`=${n * small}`).slice(1), cc(`=${large - small}`).slice(1)],
      [
        cc(cases[first - 1].sum),
        cc(cases[first].sum),
        cc(total),
        cc(cases[last + 1].sum),
      ],
    );
  },
});

function replacementAnswer(
  first: number,
  last: number,
  n: number,
  total: number,
) {
  const counts =
    first === last ? `${m(first)}개` : `${m(first)}개부터 ${m(last)}개까지`;
  return `가능한 큰 상자 ${counts}. 최대일 때 큰 상자 ${m(last)}개, 작은 상자 ${m(n - last)}개, 부피 합 ${cc(total)}`;
}

const tank = family({
  key: "stepped-tank-fill",
  lesson: 3,
  title: "아랫칸을 채우고 윗칸의 눈금까지 올리기",
  difficulty: "심화상",
  insight:
    "단면 넓이가 바뀌는 높이에서 필요한 부피를 나누어 계산하고 통째 붓는 단위의 최초 도달점을 판별한다.",
  prerequisites: ["e6-1-6-2-c4", "e5-1-6-3-c2", "e5-2-1-1-c1"],
  prompt: `한 물통은 단이 진 모양입니다. 아랫부분은 밑면 넓이가 ${area("@")}, 높이가 ${cm("@")}인 직육면체이고, 바로 위에 연결된 윗부분은 밑면 넓이가 ${squareM("@")}, 높이가 ${cm("@")}인 더 좁은 직육면체입니다. 아랫부분이 가득 찬 뒤에야 물이 윗부분에 고입니다. 이음새에서 위로 ${cm("@")}인 곳에 표시가 있습니다. 처음에는 물이 ${cubeM("@")} 들어 있고, 한 번 부을 때마다 ${cc("@")}를 전부 넣습니다. 표시 이상에 처음 도달하려면 몇 번 부어야 하는지 구하고, 그때 이음새부터 잰 물 높이가 몇 센티미터인지 넘치는지도 확인하여 설명하세요.`,
  editions: [
    [10000, 80, 0.5, 50, 30, 0.62, 110000],
    [12000, 75, 0.6, 55, 25, 0.72, 126000],
    [15000, 60, 0.75, 60, 26, 0.75, 105000],
    [14000, 90, 0.7, 70, 40, 1.05, 126000],
  ],
  explain([base, lowerH, upperBase, upperH, markH, initial, bucket]) {
    const lower = base * lowerH,
      upper = Math.round(upperBase * 10000),
      start = inCc(initial);
    const target = lower + upper * markH,
      full = lower + upper * upperH;
    const missing = target - start,
      n = Math.ceil(missing / bucket);
    const final = start + bucket * n,
      after = (final - lower) / upper;
    return solution(
      tankAnswer(n, after),
      mark(
        `아랫부분은 ${cc(`${base}${times}${lowerH}=${lower}`)}까지 담긴다. ${squareM(1)}는 ${area(`100${times}100=10000`)}이므로 윗부분의 밑면은 ${area(`${upperBase}${times}10000=${upper}`)}이다. 표시까지 채우려면 아랫부분과 윗부분의 부피를 더한 ${cc(`${lower}+${upper}${times}${markH}=${target}`)}가 필요하다.`,
        "아랫부분이나 표시까지의 윗부분 부피를 구했다.",
        "두 부분의 길이와 넓이를 미터와 제곱미터로 바꾸고 부피를 더해도 된다.",
        "아랫부분의 밑면 넓이를 윗부분에도 그대로 썼다.",
      ),
      mark(
        `한 변 ${cm(100)}인 정육면체의 부피가 ${cc(cuPerM)}이므로 처음 물은 ${cc(`${initial}${times}${cuPerM}=${start}`)}이고 표시까지 ${cc(`${target}-${start}=${missing}`)}가 더 필요하다. ${m(n - 1)}번 부으면 추가량이 ${cc(`${bucket}${times}${n - 1}=${bucket * (n - 1)}`)}로 부족하다. ${m(n)}번 부으면 ${cc(`${bucket}${times}${n}=${bucket * n}`)}로 처음 표시 이상이 된다.`,
        "표시까지 필요한 추가량이나 가능한 횟수를 구했다.",
        "처음 부피에 한 번씩 더하며 표시에 처음 이르는 횟수를 찾아도 된다.",
        "나누어떨어지지 않아도 정수 몫만큼만 붓고 멈췄다.",
      ),
      mark(
        `그때 전체 물의 부피는 ${cc(`${start}+${bucket * n}=${final}`)}이다. 아랫부분을 채우고 윗부분에 놓인 부피를 윗부분의 밑면 넓이로 나누면 높이는 ${cm(`(${final}-${lower})${div}${upper}=${after}`)}이다. 이 높이는 윗부분 끝의 ${cm(upperH)} 이하이고, 전체 용량 ${cc(full)}도 넘지 않으므로 넘치지 않는다.`,
        "아랫부분에 담긴 부피를 뺀 뒤 윗부분 물 높이를 구하려 했다.",
        "전체 용량에서 남는 부피를 구한 뒤 이에 해당하는 높이를 윗부분 전체 높이에서 빼도 된다.",
        "물 전체의 부피를 윗부분의 밑면 넓이로 바로 나눴다.",
      ),
    );
  },
  check([base, lowerH, upperBase, upperH, markH, initial, bucket]) {
    const upper = Math.round(upperBase * 10000),
      lower = base * lowerH,
      start = inCc(initial);
    const capacity = lower + upper * upperH,
      target = lower + upper * markH;
    requireCondition(start < lower && markH <= upperH && target > start);
    const n = only(
      range(1, Math.floor((capacity - start) / bucket)).filter(
        (i) =>
          start + bucket * i >= target && start + bucket * (i - 1) < target,
      ),
    );
    const final = start + bucket * n,
      after = upperH - (capacity - final) / upper;
    return proof(
      tankAnswer(n, after),
      [cc(`=${lower}`).slice(1), cc(`=${target}`).slice(1)],
      [cc(`=${target - start}`).slice(1), cc(`=${bucket * n}`).slice(1)],
      [cc(`=${final}`).slice(1), cm(`=${after}`).slice(1)],
    );
  },
});

function tankAnswer(n: number, after: number) {
  return `${m(n)}번, 이음새 위 ${cm(after)}, 넘치지 않음`;
}

export const metricFamilies = [
  mixed,
  fractional,
  counter,
  balance,
  replacements,
  tank,
];
