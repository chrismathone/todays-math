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
} from "./shared";

const componentNames = ["천", "끈", "고리"];

const completeKits = family({
  key: "complete-kits",
  lesson: 3,
  difficulty: "심화하",
  title: "세 막대에서 꾸러미 수를 제한하는 재료",
  insight:
    "막대가 가장 짧은 재료와 꾸러미 수를 먼저 제한하는 재료가 다를 수 있으므로 재료마다 만들 수 있는 묶음 수를 비교한다.",
  prerequisites: [prior.grouping, prior.remainder],
  chart: { labels: componentNames, unit: "(개)", labelEvery: 4 },
  prompt:
    "수리 꾸러미 한 개에는 천 $@$개, 끈 $@$개, 고리 $@$개가 필요하다. 그래프는 지금 있는 재료 수이다. 재료를 더 가져오지 않고 꾸러미를 가장 많이 만들 때 몇 개까지 만들 수 있는지와 꾸러미 수를 정하는 재료를 설명하시오.",
  editions: [
    [1, 18, 20, 12, 3, 5, 2],
    [1, 16, 22, 24, 2, 3, 7],
    [1, 22, 18, 20, 4, 2, 3],
    [1, 28, 21, 30, 4, 3, 5],
  ],
  explain(needs, { values }) {
    const possible = values.map((value, i) => Math.floor(value / needs[i]));
    const kits = Math.min(...possible);
    const index = possible.indexOf(kits);
    const rem = values[index] - kits * needs[index];
    return explain(
      `꾸러미 ${m(kits)}개, ${componentNames[index]}`,
      "꾸러미마다 세 종류의 재료가 모두 있어야 한다.",
      [
        mark(
          `각 막대의 끝을 읽으면 천, 끈, 고리는 각각 ${list(values, "개")}이다.`,
          "재료 두 종류 이상의 개수를 읽었다.",
          "같은 시작점에서 재료별 눈금 높이를 따라 읽어도 된다.",
          "그래프의 눈금 숫자를 재료가 필요한 개수라고 생각했다.",
        ),
        mark(
          values
            .map(
              (value, i) =>
                `${componentNames[i]}은 ${m(needs[i])}개씩 ${m(possible[i])}묶음에 쓸 수 있다. ${m(`${needs[i]}\\times${possible[i]}=${needs[i] * possible[i]}`)}개를 쓰고 ${m(`${value}-${needs[i] * possible[i]}=${value - needs[i] * possible[i]}`)}개가 남아 한 묶음을 더 만들 수 없다.`,
            )
            .join(" "),
          "재료 한 종류 이상의 온전한 묶음 수를 구했다.",
          "재료마다 한 꾸러미에 드는 양을 거듭 더하며 재료 수를 넘지 않는 지점을 찾아도 된다.",
          "나머지가 있으면 꾸러미 하나가 더 완성된다고 했다.",
        ),
        mark(
          `${list(possible, "묶음")} 중 ${m(kits)}묶음이 가장 적다. ${componentNames[index]}이 ${m(rem)}개 남아 꾸러미 한 개에 필요한 ${m(needs[index])}개보다 적고 나머지 두 재료는 ${m(kits)}묶음을 모두 채울 수 있다.`,
          "가장 적은 묶음 수와 그 재료를 찾았다.",
          "한 꾸러미씩 만들며 처음 어느 재료가 부족해지는지 살펴도 된다.",
          "막대가 가장 짧다는 이유만으로 재료를 골랐다.",
        ),
      ],
      `따라서 완성할 수 있는 꾸러미는 최대 ${m(kits)}개이다.`,
    );
  },
  check(needs, { values }) {
    const limits = values.map(
      (value, i) => range(1, value).filter((n) => n * needs[i] <= value).length,
    );
    const kits = range(1, Math.max(...values)).filter((n) =>
      values.every((x, i) => n * needs[i] <= x),
    ).length;
    const i = only(
      range(0, 2).filter((i) => (kits + 1) * needs[i] > values[i]),
    );
    return proof(
      `꾸러미 ${m(kits)}개, ${componentNames[i]}`,
      values,
      ends(limits.map((n, i) => values[i] - n * needs[i])),
      kits,
    );
  },
});

const separateShortfalls = family({
  key: "separate-shortfalls",
  lesson: 3,
  difficulty: "심화하",
  title: "바꿔 쓸 수 없는 두 물품의 부족분",
  insight:
    "가진 양을 먼저 합하면 한 항목의 여유분이 다른 항목의 부족분을 가린다. 각 막대를 목표선과 비교한 뒤 부족분만 합친다.",
  prerequisites: [prior.total],
  chart: {
    labels: ["가 수건", "가 매트", "나 수건", "나 매트"],
    unit: "(개)",
    labelEvery: 2,
  },
  prompt:
    "가와 나 체육실이 가진 수건과 매트의 수를 그래프로 그렸다. 두 체육실 모두 수건과 매트가 각각 $@$개 이상 있어야 한다. 여유가 있는 물품으로 다른 물품을 대신하거나 체육실끼리 옮길 수 없다. 각 체육실이 추가로 마련할 물품의 총개수를 구하고 더 많이 마련해야 할 체육실을 설명하시오.",
  editions: [
    [1, 6, 14, 9, 10, 10],
    [1, 12, 8, 5, 17, 11],
    [2, 8, 22, 10, 14, 14],
    [2, 20, 14, 12, 18, 16],
  ],
  explain([target], { values }) {
    const needs = values.map((n) => Math.max(0, target - n));
    const A = needs[0] + needs[1],
      B = needs[2] + needs[3];
    const winner = A > B ? "가" : "나";
    const explainNeed = (i: number) =>
      values[i] >= target
        ? `${i % 2 === 0 ? "수건" : "매트"}는 ${m(values[i])}개로 이미 충분하여 부족분이 ${m(0)}개이다`
        : `${i % 2 === 0 ? "수건" : "매트"}는 ${m(`${target}-${values[i]}=${needs[i]}`)}개 더 마련한다`;
    return explain(
      `가 ${m(A)}개, 나 ${m(B)}개, ${winner} 체육실이 더 많이 마련함`,
      "수건 막대와 매트 막대를 하나씩 목표에 맞추어 살펴야 한다.",
      [
        mark(
          `가 체육실의 ${explainNeed(0)}. ${explainNeed(1)}. 그러므로 모두 ${m(`${needs[0]}+${needs[1]}=${A}`)}개를 더 마련한다.`,
          "가 체육실의 물품 한 종류에서 부족분을 바르게 구했다.",
          "가의 두 막대를 목표선까지 늘리는 칸 수를 따로 세어도 된다.",
          "가의 남는 물품을 부족한 물품 개수에서 뺐다.",
        ),
        mark(
          `나 체육실의 ${explainNeed(2)}. ${explainNeed(3)}. 그러므로 모두 ${m(`${needs[2]}+${needs[3]}=${B}`)}개를 더 마련한다.`,
          "나 체육실의 물품 한 종류에서 부족분을 바르게 구했다.",
          "나의 그래프에서 목표에 못 이른 막대의 빈 부분만 세어도 된다.",
          "목표에 이미 도달한 물품을 더 마련해야 한다고 했다.",
        ),
        mark(
          `${winner} 체육실의 부족분 ${m(Math.max(A, B))}개가 다른 체육실의 ${m(Math.min(A, B))}개보다 많다.`,
          "두 체육실의 부족분을 비교했다.",
          "두 부족분의 차를 구해 어느 쪽이 큰지 밝혀도 된다.",
          "처음 가진 물품의 합이 적은 쪽만 골랐다.",
        ),
      ],
      "이미 충분한 물품을 덜어도 부족한 다른 종류의 물품으로 쓸 수 없으므로 처음 합계로 판단할 수 없다.",
    );
  },
  check([target], { values }) {
    const [a, b, c, d] = values.map((n) => range(n + 1, target).length);
    const A = a + b,
      B = c + d;
    requireCondition(A !== B);
    return proof(
      `가 ${m(A)}개, 나 ${m(B)}개, ${A > B ? "가" : "나"} 체육실이 더 많이 마련함`,
      ends([A]),
      ends([B]),
      [A, B],
    );
  },
});

const leastSurplus = family({
  key: "least-surplus",
  lesson: 3,
  difficulty: "심화중",
  title: "두 구역에서 한 곳씩 골라 남는 양 줄이기",
  insight:
    "구역 조건을 먼저 적용해 가능한 쌍만 만든 뒤 목표를 채우지 못하는 쌍과 목표를 넘기는 양을 구분한다.",
  prerequisites: [prior.total, "e4-1-5-1-c3"],
  chart: { labels, unit: "(개)", labelEvery: 2 },
  prompt:
    "공동 부엌에 보낼 감자를 고른다. 그래프의 가와 나는 동쪽 밭, 다와 라는 서쪽 밭의 수확량이다. 두 구역에서 밭 하나씩 골라 그 밭의 감자를 모두 가져온다. $@$개 이상을 가져오되 쓰고 남는 수가 가장 적으려면 어느 두 밭을 골라야 하는지와 남는 감자 수를 설명하시오.",
  editions: [
    [1, 7, 11, 9, 14, 19],
    [1, 8, 13, 10, 16, 23],
    [1, 9, 15, 8, 12, 21],
    [1, 8, 12, 7, 15, 20],
  ],
  explain([target], { values }) {
    const trials = [0, 1].flatMap((i) =>
      [2, 3].map((j) => ({ i, j, total: values[i] + values[j] })),
    );
    const fits = trials.filter((row) => row.total >= target);
    const best = only(
      fits.filter((row) => fits.every((f) => row.total <= f.total)),
    );
    const amount = best.total - target;
    const answer = `${labels[best.i]}와 ${labels[best.j]} 밭, ${m(amount)}개 남음`;
    return explain(
      answer,
      "동쪽과 서쪽에서 하나씩 골라야 하므로 같은 구역의 두 밭은 함께 고를 수 없다.",
      [
        mark(
          `가, 나, 다, 라의 감자는 ${list(values, "개")}이다. 가능한 짝은 가와 다, 가와 라, 나와 다, 나와 라뿐이다.`,
          "네 밭 중 세 곳 이상의 개수를 읽거나 조건에 맞는 짝을 둘 이상 찾았다.",
          "동쪽과 서쪽의 각 밭을 선으로 연결해 가능한 짝을 나타내어도 된다.",
          "같은 구역에서 밭 두 곳을 골랐다.",
        ),
        mark(
          trials
            .map(
              ({ i, j, total }) =>
                `${labels[i]}와 ${labels[j]}를 고르면 ${m(`${values[i]}+${values[j]}=${total}`)}개로 목표를 ${total >= target ? "채운다" : "채우지 못한다"}.`,
            )
            .join(" "),
          "조건에 맞는 두 쌍의 감자 수를 구했다.",
          "동쪽 밭을 하나씩 고른 뒤 필요한 나머지 수 이상인 서쪽 밭을 찾아도 된다.",
          "목표에 못 이르는 수를 남는 양이 작다고 골랐다.",
        ),
        mark(
          `목표를 채우는 ${list(
            fits.map((row) => row.total),
            "개",
          )} 중 ${m(best.total)}개가 가장 적다. 남는 수는 ${m(`${best.total}-${target}=${amount}`)}개이다.`,
          "목표를 만족하는 후보 중 감자 수가 가장 적은 짝을 골랐다.",
          "목표를 채우는 짝마다 남는 양을 구해 비교해도 된다.",
          "가장 많은 감자를 가져오는 짝을 골랐다.",
        ),
      ],
      `따라서 ${labels[best.i]} 밭과 ${labels[best.j]} 밭을 고른다.`,
    );
  },
  check([target], { values }) {
    const [a, b, c, d] = values;
    const feasible = [a + c, a + d, b + c, b + d].filter((x) => x >= target);
    requireCondition(feasible.length >= 2);
    const closest = Math.min(...feasible);
    const [i, j] = only(
      range(0, 1).flatMap((i) =>
        range(2, 3)
          .filter((j) => values[j] === closest - values[i])
          .map((j) => [i, j]),
      ),
    );
    return proof(
      `${labels[i]}와 ${labels[j]} 밭, ${m(closest - target)}개 남음`,
      values,
      ends([a + c, a + d, b + c, b + d]),
      ends([closest - target]),
    );
  },
});

const loadingRounds = family({
  key: "loading-rounds",
  lesson: 3,
  difficulty: "심화중",
  title: "남은 한 묶음까지 싣는 데 걸리는 시간 비교",
  insight:
    "막대에서 읽은 양을 서로 다른 싣기 용량으로 묶고, 남는 짐이 있으면 마지막 한 번과 출발 지연을 포함한다.",
  prerequisites: [prior.remainder, prior.grouping, "e4-1-5-2-c2"],
  chart: { labels: ["가", "나"], unit: "(상자)", labelEvery: 5 },
  prompt:
    "가와 나 창고가 보낼 상자 수를 막대그래프로 나타냈다. 가는 한 번에 최대 $@$상자, 나는 한 번에 최대 $@$상자를 보낼 수 있다. 각 창고는 한 번 보낼 때마다 $@$분이 걸리며 남은 상자가 더 적어도 시간은 같다. 가가 바로 시작하고 나는 가보다 $@$분 늦게 시작한다. 가능한 한 많이씩 보낼 때 어느 창고가 먼저 끝나는지와 몇 분 차이인지 설명하시오.",
  editions: [
    [1, 18, 23, 8, 6, 3, 5],
    [1, 25, 19, 9, 7, 4, 5],
    [1, 17, 24, 5, 9, 5, 3],
    [1, 30, 24, 10, 7, 4, 6],
  ],
  explain([p, q, time, delay], { values: [a, b] }) {
    const [nA, nB] = [Math.ceil(a / p), Math.ceil(b / q)];
    const [tA, tB] = [nA * time, nB * time + delay];
    const winner = tA < tB ? "가" : "나";
    const gap = Math.abs(tA - tB);
    const details = (name: string, n: number, cap: number, runs: number) => {
      const full = Math.floor(n / cap);
      const rest = n - full * cap;
      return `${name}의 상자는 ${m(n)}개이다. ${m(cap)}개씩 ${m(full)}번 보내면 ${m(`${cap}\\times${full}=${cap * full}`)}개이고, ${m(`${n}-${cap * full}=${rest}`)}개가 남는다. ${rest ? "남은 상자를 한 번 더 보내므로" : "남은 상자가 없으므로"} 모두 ${m(runs)}번 보낸다.`;
    };
    return explain(
      `${winner} 창고가 ${m(gap)}분 먼저 끝남`,
      "두 창고의 막대 길이는 보내야 할 상자 수를 뜻한다.",
      [
        mark(
          details("가", a, p, nA),
          "가 상자의 수와 가득 채워 보내는 횟수를 구했다.",
          "상자를 회차마다 필요한 자리 수만큼 그려도 된다.",
          "가득 찬 횟수까지만 세고 남은 상자를 빼먹었다.",
        ),
        mark(
          details("나", b, q, nB),
          "나 상자의 수와 가득 채워 보내는 횟수를 구했다.",
          "한 번 보낼 때의 상자 수를 누적해 처음으로 전체에 이르는 횟수를 세어도 된다.",
          "나에도 가의 한 번 최대량을 적용했다.",
        ),
        mark(
          `가가 시작한 때부터 가는 ${m(`${nA}\\times${time}=${tA}`)}분에 끝나고, 나는 ${m(`${delay}+${nB}\\times${time}=${tB}`)}분에 끝난다. 차는 ${m(`${Math.max(tA, tB)}-${Math.min(tA, tB)}=${gap}`)}분이다.`,
          "보내는 시간은 구했지만 출발 시각 차이까지 비교하지 못했다.",
          "같은 출발점을 기준으로 두 완료 시각을 시간선에 표시해도 된다.",
          "나가 늦게 시작한 시간을 마지막 비교에서 빠뜨렸다.",
        ),
      ],
      `따라서 ${winner} 창고가 먼저 보낼 일을 마친다.`,
    );
  },
  check([p, q, time, delay], { values: [a, b] }) {
    const done = (n: number, cap: number) =>
      range(1, n).find((i) => i * cap >= n)!;
    const [u, v] = [done(a, p), done(b, q)];
    const A = u * time,
      B = v * time + delay;
    requireCondition(A !== B);
    return proof(
      `${A < B ? "가" : "나"} 창고가 ${m(Math.abs(A - B))}분 먼저 끝남`,
      [a, `${m(u)}번 보낸다`],
      [b, `${m(v)}번 보낸다`],
      ends([A, B, Math.abs(A - B)]),
    );
  },
});

const matchingPacks = family({
  key: "matching-packs",
  lesson: 3,
  difficulty: "심화상",
  title: "다른 포장 단위로 두 막대를 처음 맞추기",
  insight:
    "두 항목의 시작량에서 서로 다른 수씩 늘려 처음 겹치는 눈금을 찾고, 더 낮은 높이에서는 포장 조건을 만족할 수 없음을 보인다.",
  prerequisites: [prior.grouping, prior.remainder, "e4-1-5-1-c3"],
  chart: { labels: ["가", "나"], unit: "(장)", labelEvery: 4 },
  prompt:
    "그래프는 가와 나 작업대에 있는 종이 수이다. 가에는 $@$장 묶음, 나에는 $@$장 묶음만 추가할 수 있다. 처음 있던 종이를 빼거나 묶음을 쪼개지 않는다. 두 작업대의 종이 수를 같게 하면서 각각 $@$장을 넘지 않게 한다. 두 막대가 같아지는 가장 낮은 높이에서의 종이 수와 각 작업대에 더할 묶음 수를 설명하시오.",
  editions: [
    [1, 10, 13, 4, 3, 40],
    [1, 12, 16, 3, 5, 50],
    [1, 14, 15, 5, 4, 55],
    [1, 18, 14, 4, 5, 56],
  ],
  explain([p, q, cap], { values: [a, b] }) {
    const as = range(0, Math.floor((cap - a) / p)).map((i) => a + i * p);
    const bs = range(0, Math.floor((cap - b) / q)).map((i) => b + i * q);
    const joint = as.filter((n) => bs.includes(n));
    requireCondition(joint.length >= 2);
    const first = joint[0];
    const u = as.indexOf(first),
      v = bs.indexOf(first);
    return explain(
      `각각 ${m(first)}장, 가 ${m(u)}묶음, 나 ${m(v)}묶음`,
      "같은 눈금의 두 막대가 같은 높이라면 종이 수가 같다.",
      [
        mark(
          `가의 막대 끝은 ${m(a)}장이므로 ${m(p)}장씩 더하면, 최고 ${m(cap)}장까지 가능한 수는 ${list(as, "장")}이다.`,
          "가의 처음 수부터 묶음 크기만큼 세었다.",
          "종이 묶음을 더할 때마다 가의 막대를 같은 길이만큼 늘려 표시해도 된다.",
          "가에 더하는 양을 낱장 수로 바꾸어 아무 수나 더했다.",
        ),
        mark(
          `나의 막대 끝은 ${m(b)}장이므로 ${m(q)}장씩 더한다. 최고 ${m(cap)}장까지 가능한 수는 ${list(bs, "장")}이다. 두 목록에 함께 있는 수는 ${list(joint, "장")}이므로 처음으로 높이가 같아지는 값은 ${m(first)}장이다.`,
          "나의 가능한 값을 고른 뒤 두 목록에 모두 있는 수를 하나 찾았다.",
          "가에서 가장 낮은 값부터 나올 때마다 나에서 만들 수 있는지 확인해도 된다.",
          "가나 나 중 하나의 목록에만 있는 높이를 선택했다.",
        ),
        mark(
          `가에 더할 양은 ${m(`${first}-${a}=${first - a}`)}장으로 ${m(`${first - a}\\div${p}=${u}`)}묶음이다. 나에 더할 양은 ${m(`${first}-${b}=${first - b}`)}장으로 ${m(`${first - b}\\div${q}=${v}`)}묶음이다.`,
          "한 작업대에 더해야 할 묶음 수를 구했다.",
          "처음 수에서 공통 높이까지 뛰어 센 횟수를 이용해도 된다.",
          "공통 높이 전체를 묶음 크기로 나누었다.",
        ),
      ],
      "두 작업대에서 더 낮은 공통 높이는 나오지 않으므로 이때의 종이 수가 가장 적다.",
    );
  },
  check([p, q, cap], { values: [a, b] }) {
    const candidates = range(Math.max(a, b), cap).filter(
      (n) => (n - a) % p === 0 && (n - b) % q === 0,
    );
    requireCondition(candidates.length >= 2);
    const first = candidates[0],
      u = (first - a) / p,
      v = (first - b) / q;
    return proof(
      `각각 ${m(first)}장, 가 ${m(u)}묶음, 나 ${m(v)}묶음`,
      a,
      candidates,
      ends([u, v]),
    );
  },
});

const guaranteedLead = family({
  key: "guaranteed-lead",
  lesson: 3,
  difficulty: "심화상",
  title: "남은 표가 어디에 가도 단독으로 앞서는 기준",
  insight:
    "가에 주는 표를 고정한 다음 남은 표가 각 경쟁 후보에 몰리는 가장 불리한 경우를 따로 비교하고, 처음 통과한 표 수의 최소성을 보인다.",
  prerequisites: [prior.total, "e4-1-5-1-c3"],
  chart: { labels: ["가", "나", "다"], unit: "(표)", labelEvery: 4 },
  prompt:
    "포스터 가, 나, 다가 지금까지 받은 표를 그래프로 나타냈다. 추가 투표 $@$표를 모두 세 포스터에 나누어 준다. 나에 더할 수 있는 표는 최대 $@$표, 다에 더할 수 있는 표는 최대 $@$표이고 가에는 그런 제한이 없다. 나머지 표가 나와 다에 어떻게 나뉘어도 가가 두 포스터보다 각각 더 많은 표를 얻으려면 가가 추가로 최소 몇 표를 받아야 하는지 설명하시오.",
  editions: [
    [1, 12, 10, 15, 12, 6, 8],
    [1, 17, 17, 9, 13, 8, 5],
    [1, 20, 18, 21, 10, 4, 7],
    [1, 16, 14, 16, 11, 7, 3],
  ],
  explain([extra, capB, capC], { values: [a, b, c] }) {
    const first = Math.max(0, extra - capB - capC);
    const trials = range(first, extra).map((n) => ({
      n,
      rem: extra - n,
      A: a + n,
      B: b + Math.min(capB, extra - n),
      C: c + Math.min(capC, extra - n),
    }));
    const cut = trials.findIndex(({ A, B, C }) => A > B && A > C);
    requireCondition(cut > 0);
    const winner = trials[cut],
      close = trials[cut - 1];
    const room = capB + capC;
    const firstPossible = first
      ? `추가 투표 ${m(extra)}표 중 ${m(room)}표를 나와 다에 모두 주어도 ${m(`${extra}-${room}=${first}`)}표가 남으므로 가는 그만큼은 받아야 한다.`
      : `나와 다가 추가 투표 ${m(extra)}표를 모두 받을 수 있으므로 가에 ${m(0)}표를 주는 배분부터 살핀다.`;
    const comparison = (row: typeof winner) =>
      `가에 ${m(row.n)}표를 더 주면 가는 ${m(row.A)}표이고 남은 표는 ${m(row.rem)}표이다. 나의 최대는 ${m(`${b}+${row.B - b}=${row.B}`)}표, 다의 최대는 ${m(`${c}+${row.C - c}=${row.C}`)}표이다.`;
    return explain(
      `가에 최소 ${m(winner.n)}표`,
      `그래프에서 가, 나, 다는 각각 ${list([a, b, c], "표")}이다. 가는 나와 다 각각보다 엄격하게 많아야 한다.`,
      [
        mark(
          `나와 다에는 합쳐서 ${m(`${capB}+${capC}=${room}`)}표까지 줄 수 있다. ${firstPossible} 가의 추가 표가 정해지면 나와 다 각각이 받을 수 있는 가장 많은 표는 남은 표 전부와 자기 제한 중 작은 수이다. 남은 표가 그 포스터의 제한을 넘으면 넘는 표를 다른 포스터에 주면 된다.`,
          "남은 표와 추가 표 제한 중 작은 수를 확인할 필요를 밝혔다.",
          "나에게 남은 표를 가능한 한 몰아주는 경우와 다에게 몰아주는 경우를 따로 만들어도 된다.",
          "나와 다에 각각 제한 표만큼 무조건 들어간다고 보았다.",
        ),
        mark(
          `${comparison(close)} ${close.B >= close.C ? "나" : "다"}가 가장 많이 받는 경우에 가보다 적지 않다. 여기서 가의 추가 표를 더 줄이면 가의 총표는 줄고 나와 다에 남는 표는 늘어난다. 그러므로 이보다 적게 받아도 가가 두 포스터보다 더 많다고 할 수 없다.`,
          "선택한 수보다 한 표 적게 받는 경우에 비교할 값을 구했다.",
          "가능한 가장 작은 가의 추가 표부터 하나씩 늘려 보며 실패하는 경우를 써도 된다.",
          "다른 포스터와 표가 같아도 단독으로 앞섰다고 보았다.",
        ),
        mark(
          `${comparison(winner)} 가는 ${m(winner.A)}표로 두 최대보다 각각 많으므로 남은 표를 어느 쪽에 주어도 앞선다.`,
          "가의 최종 표와 두 포스터 중 하나의 최대 표를 정확히 비교했다.",
          "가의 표를 넘는 배분이 있는지 나와 다 각각에 대해 확인해도 된다.",
          "나와 다의 최대가 동시에 가능해야만 비교할 수 있다고 생각했다.",
        ),
      ],
      `따라서 가에는 최소 ${m(winner.n)}표를 더 주어야 한다.`,
    );
  },
  check([extra, capB, capC], { values: [a, b, c] }) {
    const options = range(0, extra)
      .map((n) => ({
        n,
        N: range(0, capB).filter(
          (x) => extra - n - x >= 0 && extra - n - x <= capC,
        ),
      }))
      .filter((row) => row.N.length > 0);
    const fit = options.filter(({ n, N }) =>
      N.every((x) => a + n > b + x && a + n > c + (extra - n - x)),
    );
    requireCondition(fit.length > 0);
    const winner = fit[0],
      loser = only(options.filter((row) => row.n === winner.n - 1));
    const extremes = ({ n, N }: typeof winner) => [
      b + Math.max(...N),
      c + extra - n - Math.min(...N),
    ];
    return proof(
      `가에 최소 ${m(winner.n)}표`,
      ends([capB + capC]),
      ends(extremes(loser)),
      ends(extremes(winner)),
    );
  },
});

export const useFamilies = [
  completeKits,
  separateShortfalls,
  leastSurplus,
  loadingRounds,
  matchingPacks,
  guaranteedLead,
];
