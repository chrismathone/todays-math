import {
  chapter12Family,
  mark,
  markMethods,
  proof,
  integer as num,
  equalityResult as result,
  prismName,
  cm,
  numbers,
  range,
  solid,
  solidBaseSides,
} from "./shared";

const wireRims = chapter12Family({
  key: "wire-classes",
  lesson: 2,
  difficulty: "심화하",
  title: "각기둥 뼈대에서 같은 길이의 세로 막대",
  prerequisites: ["e4-2-6-1-c6", "e5-2-3-2-c2"],
  insight:
    "두 밑면의 모서리 길이를 한 묶음씩 덜어 내고 나머지를 서로 같은 높이의 막대로 나눈다.",
  prompt:
    "그림과 같은 각기둥 모형의 꼭짓점이 모두 $@$개이다. 점 $\\mathrm{A}$가 있는 밑면의 둘레는 $@\\,\\mathrm{cm}$이고, 모든 모서리를 따라 빈틈없이 붙인 막대 길이의 합은 $@\\,\\mathrm{cm}$이다. 모형의 이름과 높이를 구하고 풀이를 쓰시오. 그림은 모서리 길이의 비를 나타내지 않는다.",
  editions: [
    [10, 20, 75],
    [12, 30, 108],
    [14, 21, 105],
    [16, 32, 112],
  ],
  figure: ([v]) => solid("prism", v / 2),
  explain([v, p, all]) {
    const n = v / 2,
      rest = all - 2 * p,
      h = rest / n;
    const answer = `${prismName(n)}, ${cm(h)}`;
    return {
      answer,
      ...markMethods(
        "각기둥의 꼭짓점은 모두 두 밑면 위에 있고, 두 밑면은 합동이다.",
        [
          mark(
            `한 밑면에는 꼭짓점이 ${num(`${v}\\div2=${n}`)}개 있다. 꼭짓점과 변의 수가 같으므로 밑면이 ${num(n)}각형인 ${prismName(n)}이다.`,
            "꼭짓점이 두 밑면에 똑같이 나뉨을 설명했다.",
            "두 밑면에 대응하는 꼭짓점을 한 쌍씩 세어도 된다.",
            "전체 꼭짓점 수를 한 밑면의 변 수로 보았다.",
          ),
          mark(
            `두 밑면의 모서리 길이를 합하면 ${cm(`${p}\\times2=${2 * p}`)}이다. 두 밑면을 잇는 모서리 길이의 합은 ${cm(`${all}-${2 * p}=${rest}`)}이다.`,
            "밑면 둘레를 두 번 세었다.",
            "한 밑면의 둘레를 전체에서 두 번 빼도 된다.",
            "한 밑면의 둘레만 빼고 남은 막대를 세로 막대로 보았다.",
          ),
          mark(
            `한 밑면의 꼭짓점마다 다른 밑면의 대응하는 꼭짓점으로 한 모서리가 이어진다. 길이가 모두 높이와 같으므로 높이는 ${cm(`${rest}\\div${n}=${h}`)}이다.`,
            "두 밑면을 잇는 막대 수를 바르게 정했다.",
            "두 밑면 사이의 막대를 높이별로 같은 길이씩 더해 보아도 된다.",
            "한 모서리의 위아래 끝점을 따로 세어 두 배로 나누었다.",
          ),
        ],
        `따라서 모형은 ${prismName(n)}이고 높이는 ${cm(h)}이다.`,
      ),
    };
  },
  check([v, p, all], diagram) {
    const [n] = range(3, 8).filter(
      (s) => s + s === v && solidBaseSides(diagram) === s,
    );
    const [h] = range(1, all).filter((t) => p + t * n + p === all);
    return proof(
      `${prismName(n)}, ${cm(h)}`,
      prismName(n),
      result(cm(all - p - p)),
      result(cm(h)),
    );
  },
});

const stackedSections = chapter12Family({
  key: "parallel-slice-edges",
  lesson: 2,
  difficulty: "심화하",
  title: "평행하게 자른 각기둥에서 새로 생긴 모서리",
  prerequisites: ["e6-1-2-1-c2", "e5-2-5-1-c2"],
  insight:
    "밑면과 평행한 한 번의 절단은 모서리 여러 개를 나누고 양쪽에 새 밑면 둘레를 하나씩 만든다.",
  prompt:
    "각기둥을 두 밑면에 평행한 면으로 잘라 작은 각기둥 $@$개로 나누었다. 작은 각기둥들을 서로 떨어뜨려 세어 보니 모든 꼭짓점 수의 합이 $@$개이다. 처음 각기둥의 이름과, 자르기 전보다 모서리 수가 모두 몇 개 늘었는지 구하고 풀이를 쓰시오.",
  editions: [
    [2, 20],
    [3, 36],
    [4, 56],
    [5, 80],
  ],
  explain([pieces, vs]) {
    const v = vs / pieces,
      n = v / 2,
      cut = pieces - 1,
      delta = cut * n * 3;
    const answer = `${prismName(n)}, ${num(delta)}개`;
    return {
      answer,
      ...markMethods(
        "밑면과 평행하게 자르면 잘린 곳의 모양과 크기가 처음 밑면과 같아서 작은 각기둥들의 밑면도 모두 합동이다.",
        [
          mark(
            `작은 각기둥 하나의 꼭짓점 수는 ${num(`${vs}\\div${pieces}=${v}`)}이다. 두 밑면에 나누어 세면 한 밑면의 꼭짓점 수는 ${num(`${v}\\div2=${n}`)}이다. 처음 모형은 ${prismName(n)}이다.`,
            "작은 각기둥 하나의 꼭짓점 수를 구했다.",
            "모든 작은 각기둥에 밑면이 몇 장 있는지 먼저 세어도 된다.",
            "작은 각기둥들의 전체 꼭짓점 수를 처음 모형의 수로 보았다.",
          ),
          mark(
            `한 번 자르면 두 밑면을 잇는 ${num(n)}개 모서리가 각각 둘이 되어 ${num(n)}개 늘고, 잘린 양쪽에 새 밑면의 둘레가 하나씩 생겨 ${num(2 * n)}개 더 늘어난다.`,
            "늘어난 두 종류의 모서리 중 한 가지를 셌다.",
            "자르기 전 모서리 한 묶음과 자른 뒤 두 묶음의 차로 구해도 된다.",
            "잘린 양쪽에서 생긴 둘레를 한 번만 셌다.",
          ),
          mark(
            `한 번 자를 때 늘어나는 수는 ${num(`${n}+${2 * n}=${3 * n}`)}이다. ${num(pieces)}조각을 만들려면 ${num(cut)}번 잘라야 하므로 늘어난 모서리는 ${num(`${3 * n}\\times${cut}=${delta}`)}개이다.`,
            "자른 곳의 수가 조각 수보다 하나 적음을 구했다.",
            "밑면 모서리와 두 밑면을 잇는 모서리를 자르기 전후 모두 세어 차를 구해도 된다.",
            "조각 수만큼 잘랐다고 보았다.",
          ),
        ],
        `따라서 처음 모형은 ${prismName(n)}이고 모서리는 모두 ${num(delta)}개 늘었다.`,
      ),
    };
  },
  check([k, v]) {
    const [n] = range(3, 10).filter(
      (s) =>
        Array.from({ length: k }, () => s + s).reduce((a, b) => a + b, 0) === v,
    );
    const all = k * (2 * n + n),
      original = 3 * n;
    return proof(
      `${prismName(n)}, ${num(all - original)}개`,
      prismName(n),
      num(2 * n),
      result(all - original),
    );
  },
});

const switchedColumns = chapter12Family({
  key: "switch-and-digit",
  lesson: 2,
  difficulty: "심화중",
  title: "자리 바뀐 각기둥 관찰표와 어긋난 한 수",
  prerequisites: ["e6-1-2-1-c2", "e5-2-5-1-c5"],
  insight:
    "면·모서리·꼭짓점의 크기 순서를 복원하고 맞는 기록 둘이 가리키는 동일한 밑면을 찾아 오기를 고친다.",
  prompt:
    "밑면이 오각형 이상인 각기둥의 면, 모서리, 꼭짓점 수를 표에 하나씩 적고 표를 오려 섞었다. 수는 작은 것부터 $@$개, $@$개, $@$개이고, 세 수 중 하나만 실제보다 정확히 $@$만큼 크다. 나머지 두 수는 맞다. 잘못 적은 수를 찾고 각기둥 이름과 면, 모서리, 꼭짓점 수를 이 순서로 쓰시오. 어떤 경우를 빼고 남겼는지 설명하시오.",
  editions: [
    [8, 10, 15, 1],
    [8, 13, 18, 1],
    [9, 14, 23, 2],
    [11, 16, 24, 1],
  ],
  explain([a, b, c, extra]) {
    const proposals = [
      [a - extra, b, c],
      [a, b - extra, c],
      [a, b, c - extra],
    ];
    const [valid] = proposals.filter(
      ([f, v, e]) => v === 2 * (f - 2) && e === 3 * (f - 2),
    );
    const [f, v, e] = valid,
      n = f - 2;
    const wrong = [a, b, c].find((x, i) => x !== valid[i])!;
    const answer = `${num(wrong)}개가 잘못됨, ${prismName(n)}, ${numbers([f, e, v])}개`;
    return {
      answer,
      ...markMethods(
        "각기둥에서 한 밑면의 변 수를 알면 세 가지 구성 요소의 수도 함께 정해진다.",
        [
          mark(
            `밑면의 변이 다섯 개 이상이면 밑면의 변 수에 ${num(2)}를 더한 면 수, ${num(2)}배인 꼭짓점 수, ${num(3)}배인 모서리 수의 순으로 크다. 이 문제에서 기록의 이웃한 두 수의 차는 각각 ${num(b - a)}와 ${num(c - b)}로, 고칠 양 ${num(extra)}보다 모두 크다. 고친 뒤에도 기록의 순서는 그대로이다.`,
            "세 구성 요소의 실제 크기 순서를 설명했다.",
            "가능한 차시의 입체를 표에 넣어 각 열의 순서를 확인해도 된다.",
            "가장 큰 기록을 꼭짓점 수로 보았다.",
          ),
          mark(
            `잘못 적은 수 하나를 줄이면 면, 꼭짓점, 모서리 수의 후보는 차례대로 ${proposals.map((r) => num(`(${r.join(",")})`)).join(", ")}이다.`,
            "한 수를 줄인 후보를 두 개 구했다.",
            "두 기록을 그대로 두고 세 번째만 고치는 경우를 각각 써도 된다.",
            "세 수 모두에서 고칠 양을 빼었다.",
          ),
          mark(
            `각 후보에서 면 수보다 ${num(2)} 작은 수가 한 밑면의 변 수이다. 그 수를 두 배 한 값이 꼭짓점 수, 세 배 한 값이 모서리 수인 후보는 ${num(`(${valid.join(",")})`)}뿐이다. 따라서 ${num(wrong)}개라고 적힌 기록을 고쳐야 한다.`,
            "올바른 후보를 대입해 일치함을 확인했다.",
            "꼭짓점 수를 둘로 나누거나 모서리 수를 셋으로 나누어 나머지 값을 점검해도 된다.",
            "면 수와 꼭짓점 수만 맞고 모서리 수는 맞지 않는 후보를 남겼다.",
          ),
        ],
        `이 모형은 ${prismName(n)}이고 면, 모서리, 꼭짓점은 차례로 ${numbers([f, e, v])}개이다.`,
      ),
    };
  },
  check([a, b, c, k]) {
    const [record] = range(5, 10).flatMap((n) =>
      [n + 2, 2 * n, 3 * n].flatMap((value, i) => {
        const counts = [n + 2, 2 * n, 3 * n].map((v, j) =>
          i === j ? v + k : v,
        );
        return counts.sort((x, y) => x - y).join() === [a, b, c].join()
          ? [{ n, wrong: value + k }]
          : [];
      }),
    );
    const { n, wrong } = record;
    const valid = [n + 2, 2 * n, 3 * n];
    return proof(
      `${num(wrong)}개가 잘못됨, ${prismName(n)}, ${numbers([n + 2, 3 * n, 2 * n])}개`,
      num(k),
      num(`(${valid.join(",")})`),
      num(wrong),
    );
  },
});

const markedColumns = chapter12Family({
  key: "paired-marker-edges",
  lesson: 2,
  difficulty: "심화중",
  title: "두 밑면의 연속한 점에서 양끝에 표시된 모서리",
  prerequisites: ["e5-2-3-2-c1", "e4-2-6-1-c6"],
  insight:
    "같은 밑면 안의 이웃 연결과 위아래 대응점 연결을 분리하고, 두 표시 구간의 겹침을 이용해 표시 수를 복원한다.",
  prompt:
    "한 밑면의 꼭짓점이 $@$개인 각기둥에서 위아래 밑면의 서로 대응하는 꼭짓점에 같은 번호를 붙였다. 번호는 각 밑면 둘레를 같은 방향으로 돌며 $1$번부터 붙였다. 위에서는 $1$번부터 $@$번까지, 아래에서는 어느 번호부터 마지막 번호까지 빠짐없이 표시했다. 양 끝에 표시가 모두 있는 모서리는 $@$개이다. 아래에서 표시한 첫 번호를 포함하여 표시한 아래 꼭짓점들을 쓰고, 양 끝에 모두 표시된 모서리 중 두 밑면을 잇는 모서리 수를 구하시오.",
  editions: [
    [6, 4, 8],
    [7, 3, 9],
    [8, 5, 10],
    [8, 6, 10],
  ],
  explain([n, u, total]) {
    const markedEdges = (first: number) =>
      u - 1 + n - first + Number(first === 1) + Math.max(0, u - first + 1);
    const first = range(1, n).find((s) => markedEdges(s) === total)!;
    const vertical = u - first + 1;
    const chosen = range(first, n);
    const answer = `${numbers(chosen)}번, ${num(vertical)}개`;
    return {
      answer,
      ...markMethods(
        "양 끝에 표시한 모서리는 모두 한 밑면 안에 있거나, 두 밑면의 같은 번호를 잇는다.",
        [
          mark(
            `위에서는 ${num(u)}개의 꼭짓점에 잇달아 표시하여 양쪽 끝이 표시된 윗밑면의 모서리가 ${num(u - 1)}개이다. 위의 표시 구간은 마지막 번호까지 닿지 않아 둘레의 마지막과 처음을 잇는 모서리는 여기에 들지 않는다.`,
            "윗밑면에서 표시한 꼭짓점의 수를 읽었다.",
            "윗밑면 번호 사이에 짧은 선을 그어 연결 수를 세어도 된다.",
            "연달아 표시한 꼭짓점 수를 그 사이의 모서리 수와 같다고 보았다.",
          ),
          mark(
            `아래에서도 ${num(1)}번부터 표시했다고 보면 모든 아랫밑면 모서리의 양 끝에 표시가 있다. 첫 번호를 ${num(2)}번으로 바꾸면 ${num(1)}번에 닿은 두 아랫밑면 모서리가 빠진다. 그 뒤에는 첫 번호를 한 칸 옮길 때마다 아랫밑면의 모서리가 하나씩 줄고, 지워진 번호가 위에도 있으면 두 밑면 사이의 모서리도 하나 준다. 첫 번호를 바꾸어 세면 ${range(
              1,
              n,
            )
              .map((s) => `${num(s)}번일 때 ${num(markedEdges(s))}개`)
              .join(", ")}이다.`,
            "아래 첫 번호를 한 가지 정해 모서리 수를 계산했다.",
            "한 밑면 안의 모서리와 같은 번호를 잇는 모서리를 따로 표에 적어도 된다.",
            "위와 아래에서 번호가 다른 두 점도 모서리로 이어진다고 보았다.",
          ),
          mark(
            `세 종류를 합해 ${num(total)}개가 되는 때는 ${num(first)}번에서 시작할 때뿐이다. 이 경우 두 밑면에서 모두 표시된 번호는 ${numbers(range(first, u))}번이므로 두 밑면 사이에 해당 모서리가 ${num(vertical)}개 있다.`,
            "아래에서 시작하는 번호를 바르게 정했다.",
            "후보를 거꾸로 대입하여 윗밑면, 아랫밑면과 두 밑면 사이의 모서리 수를 다시 더해도 된다.",
            "아래에서만 표시된 번호도 두 밑면의 공통 번호로 셌다.",
          ),
        ],
        `따라서 아래 꼭짓점은 ${numbers(chosen)}번에 표시했고 두 밑면을 잇는 묻는 모서리는 ${num(vertical)}개이다.`,
      ),
    };
  },
  check([n, u, total]) {
    const baseline = range(1, n);
    const rim = baseline.map((i) => [i, (i % n) + 1]);
    const top = baseline.slice(0, u);
    const [s] = range(1, n).filter((start) => {
      const bottom = baseline.slice(start - 1);
      const on = (target: number[]) =>
        rim.filter((edge) => edge.every((i) => target.includes(i))).length;
      return (
        on(top) + on(bottom) + top.filter((i) => bottom.includes(i)).length ===
        total
      );
    });
    const vertical = top.filter((i) => i >= s);
    return proof(
      `${numbers(range(s, n))}번, ${num(vertical.length)}개`,
      u - 1,
      `${num(s)}번일 때 ${num(total)}개`,
      numbers(vertical),
    );
  },
});

const longestShortest = chapter12Family({
  key: "longest-short-trip",
  lesson: 2,
  difficulty: "심화상",
  title: "각기둥 모서리 위의 가장 먼 도착점",
  prerequisites: ["e6-1-2-1-c2", "e5-2-3-2-c1"],
  insight:
    "밑면 둘레의 두 길을 비교하고 위아래를 더 오르내려도 짧아지지 않음을 따져 최단거리 가운데 최댓값을 구한다.",
  prompt:
    "그림과 같이 밑면이 정$@$각형인 각기둥이 있다. 밑면 모서리는 모두 $@\\,\\mathrm{cm}$이고, 두 밑면을 잇는 모서리는 모두 $@\\,\\mathrm{cm}$이다. 아랫밑면의 꼭짓점 $\\mathrm{A}$에서 출발하여 모서리만 따라 윗밑면의 한 꼭짓점까지 간다. 윗밑면의 각 꼭짓점까지 갈 수 있는 가장 짧은 길이를 하나씩 구해 비교할 때, 그중 가장 긴 길이와 그 길이가 되는 윗밑면의 꼭짓점 수를 구하고 까닭을 설명하시오. 그림은 모서리 길이의 비를 나타내지 않는다.",
  editions: [
    [5, 4, 7],
    [6, 5, 8],
    [7, 3, 9],
    [8, 4, 6],
  ],
  figure: ([n]) => solid("prism", n),
  explain([n, a, h]) {
    const far = Math.floor(n / 2),
      ways = n % 2 === 0 ? 1 : 2,
      distance = far * a + h;
    const answer = `${cm(distance)}, ${num(ways)}개`;
    return {
      answer,
      ...markMethods(
        "두 밑면의 서로 대응하는 꼭짓점에 같은 번호를 붙인다. 위아래로 오르내리는 동안에는 번호가 바뀌지 않는다.",
        [
          mark(
            `아랫밑면에서 윗밑면으로 가려면 두 밑면을 잇는 모서리를 적어도 한 번 지나므로 적어도 ${cm(h)}가 더해진다. 아랫밑면에서 먼저 필요한 번호까지 움직이고 한 번 올라가면 충분하다.`,
            "위아래를 잇는 모서리를 한 번 이상 써야 함을 설명했다.",
            "윗밑면에 먼저 올라간 뒤 움직여 같은 길이를 얻어도 된다.",
            "위아래를 여러 번 오가면 번호가 더 빨리 바뀐다고 보았다.",
          ),
          mark(
            `밑면의 둘레에서 두 꼭짓점 사이를 한 방향으로 갈 때 지나는 모서리와 반대 방향으로 갈 때 지나는 모서리를 합치면 밑면 둘레의 모서리가 모두 나온다. 짧은 쪽에서 지나는 수를 둘레 순서대로 적으면 ${numbers(range(0, n - 1).map((k) => Math.min(k, n - k)))}개이다. 도중에 방향을 바꾸면 이미 지난 모서리를 다시 지나므로 더 짧아질 수 없다.`,
            "둘레의 두 방향을 각각 비교했다.",
            "두 방향으로 한 칸씩 동시에 퍼져 나가며 먼저 도착하는 쪽을 표시해도 된다.",
            "한 방향으로만 돌아가 가장 짧은 길이를 정했다.",
          ),
          mark(
            `밑면에서 더 많이 가야 하는 꼭짓점은 모서리 ${num(far)}개만큼 가야 하는 곳으로 ${num(ways)}개이다. 길이는 ${cm(`${far}\\times${a}+${h}=${distance}`)}이다.`,
            "밑면에서 가장 긴 최단 경로에 들어 있는 모서리 수를 구했다.",
            "윗밑면의 꼭짓점별로 밑면과 위아래 모서리의 길이를 합해 최댓값을 찾아도 된다.",
            "같은 꼭짓점으로 가는 두 경로를 두 꼭짓점으로 셌다.",
          ),
        ],
        `따라서 가장 짧은 길이 가운데 가장 긴 것은 ${cm(distance)}이고, 그런 꼭짓점은 ${num(ways)}개이다.`,
      ),
    };
  },
  check([n, a, h], diagram) {
    const count = solidBaseSides(diagram);
    if (count !== n) throw Error("밑면 그림의 꼭짓점 수 불일치");
    const ring = range(0, n - 1);
    const levels = [ring, ring.map((i) => i + n)];
    const distances = Array<number>(2 * n).fill(Infinity);
    distances[0] = 0;
    const edges = levels
      .flatMap((layer) =>
        layer.map((v, i) => ({ x: v, y: layer[(i + 1) % n], w: a })),
      )
      .concat(ring.map((i) => ({ x: i, y: i + n, w: h })));
    for (const _ of range(1, 2 * n)) {
      void _;
      for (const { x, y, w } of edges) {
        distances[x] = Math.min(distances[x], distances[y] + w);
        distances[y] = Math.min(distances[y], distances[x] + w);
      }
    }
    const upper = distances.slice(n),
      largest = Math.max(...upper),
      m = upper.filter((d) => d === largest).length;
    return proof(
      `${cm(largest)}, ${num(m)}개`,
      cm(h),
      numbers(upper.map((d) => (d - h) / a)),
      result(cm(largest)),
    );
  },
});

const minimumSensors = chapter12Family({
  key: "minimum-corner-sensors",
  lesson: 2,
  difficulty: "심화상",
  title: "모든 모서리가 표시되도록 고르는 꼭짓점",
  prerequisites: ["e6-1-2-1-c2", "e4-2-6-1-c6"],
  insight:
    "각 밑면의 둘레를 독립적으로 덮는 하한과, 위아래의 모서리도 모두 덮이게 하는 실제 배치를 함께 제시한다.",
  prompt:
    "그림과 같은 각기둥의 한 밑면에는 꼭짓점이 $@$개 있다. 그림에서 점 $\\mathrm{A}$가 있는 면은 아랫밑면이다. 꼭짓점 몇 곳에 스티커를 붙여 각 모서리의 양 끝 중 적어도 한 곳에 스티커가 있게 하려고 한다. 필요한 최소 스티커 수를 구하고, 더 적게 붙일 수 없는 이유와 실제로 붙이는 방법을 설명하시오.",
  editions: [[5], [6], [7], [8]],
  figure: ([n]) => solid("prism", n),
  explain([n]) {
    const needed = Math.ceil(n / 2);
    const top = range(1, n).filter((i) => i % 2 === 1);
    const bottom = range(1, n).filter((i) => i % 2 === 0 || i === n);
    const answer = `${num(2 * needed)}개`;
    return {
      answer,
      ...markMethods(
        "두 밑면에서 대응하는 꼭짓점에는 같은 번호를 붙인다. 번호는 한 자리에서 시작해 둘레를 따라 붙이고 마지막 번호는 첫 번호와 이웃한다.",
        [
          mark(
            `한 밑면에서 한 꼭짓점에 붙인 스티커는 그 밑면의 모서리 두 개에만 닿는다. 한 밑면의 모서리 ${num(n)}개를 모두 덮으려면 스티커가 적어도 ${num(needed)}개 있어야 한다.`,
            "한 스티커가 밑면 모서리 두 개에만 닿음을 밝혔다.",
            "서로 끝점을 공유하지 않는 밑면 모서리를 골라 스티커 수의 하한을 찾고, 홀수라면 남은 이웃 관계를 추가로 살펴도 된다.",
            "한 밑면의 스티커로 마주 보는 밑면의 모서리도 덮을 수 있다고 보았다.",
          ),
          mark(
            `두 밑면에 꼭짓점이 따로 있으므로 아무리 적어도 ${num(`${needed}\\times2=${2 * needed}`)}개가 필요하다. 위의 ${numbers(top)}번과 아래의 ${numbers(bottom)}번에 붙인다.`,
            "두 밑면을 합친 최소 필요 수를 구했다.",
            "윗밑면과 아랫밑면에서 홀수와 짝수의 역할을 서로 바꾸어도 된다.",
            "홀수일 때 마지막 번호와 첫 번호를 잇는 모서리를 빠뜨렸다.",
          ),
          mark(
            `각 밑면에서 이웃한 두 번호마다 적어도 하나를 골랐고, 마지막과 처음 사이도 덮였다. 두 밑면에서 고른 번호를 합치면 모든 번호가 나오므로 두 밑면을 잇는 ${num(n)}개 모서리도 모두 덮였다.`,
            "한 밑면의 고른 번호가 그 밑면의 모서리를 덮는지 확인했다.",
            "번호마다 위아래 중 하나가 반드시 선택되었다는 점부터 확인해도 된다.",
            "위아래에서 모두 고르지 않은 번호가 있는 배치를 답으로 냈다.",
          ),
        ],
        `필요한 수 ${num(2 * needed)}개로 실제 배치가 되므로 이것이 최솟값이다.`,
      ),
    };
  },
  check([n]) {
    const indices = range(0, n - 1);
    const edges = indices.flatMap((i) => [
      [i, (i + 1) % n],
      [i + n, ((i + 1) % n) + n],
      [i, i + n],
    ]);
    let best = 2 * n;
    for (let mask = 0; mask < 1 << (2 * n); mask++) {
      if (edges.every((edge) => edge.some((i) => (mask & (1 << i)) !== 0))) {
        const used = range(0, 2 * n - 1).filter(
          (i) => (mask & (1 << i)) !== 0,
        ).length;
        best = Math.min(used, best);
      }
    }
    return proof(`${num(best)}개`, best / 2, result(best), n);
  },
});

export const chapter12PrismElementFamilies = [
  wireRims,
  stackedSections,
  switchedColumns,
  markedColumns,
  longestShortest,
  minimumSensors,
];
