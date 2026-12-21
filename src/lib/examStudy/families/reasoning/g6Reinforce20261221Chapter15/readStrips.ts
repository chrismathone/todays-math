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

const windowAnswer = (a: number, b: number) => `모래 ${p(a)}, 자갈 ${p(b)}`;
const foldAnswer = (n: number) =>
  `같은 색이 포개지는 길이 ${q(n)}칸, 접힌 띠의 ${p(2 * n)}`;
const sameLengthAnswer = (a: number, b: number) =>
  `첫 띠 ${q(a)}밀리미터, 둘째 띠 ${q(b)}밀리미터`;
const pooledAnswer = (n: number) =>
  `합친 조사에서 걷기 ${p(n)}, 단순 평균은 맞지 않는다`;
const commonAnswer = (lo: number, hi: number) =>
  `가장 적게는 ${q(lo)}명, 가장 많게는 ${q(hi)}명`;
const balancedAnswer = (n: number, starts: number[]) =>
  `작은 쪽의 최대 길이 ${q(n)}칸, 왼쪽 끝에서 센 시작 눈금 ${list(starts)}`;

export const readStrips = [
  family({
    key: "inspection-window",
    lesson: 1,
    title: "가림판 창에 드러난 두 재료의 몫",
    difficulty: "심화하",
    insight:
      "창과 띠 조각의 공통 부분만 세고, 백분율의 기준은 창이 아니라 원래 띠 전체로 둔다.",
    prerequisites: ["e6-1-4-5-c3"],
    prompt: text`재료의 양을 같은 크기의 백 칸으로 된 띠그래프에 모래, 자갈, 흙 순으로 표시했다. 왼쪽 끝을 $0$으로 하여 모래가 끝나는 눈금은 $@$이고 자갈이 끝나는 눈금은 $@$이다. 가림판의 창을 왼쪽 끝에서 센 $@$ 눈금부터 오른쪽으로 $@$칸만 드러나도록 놓았다. 창에 드러난 모래와 자갈은 각각 원래 띠 전체의 몇 퍼센트인지 구하고, 창에 보이지 않는 부분을 어떻게 구별했는지 설명하시오.`,
    editions: [
      [34, 67, 25, 25],
      [43, 79, 30, 21],
      [28, 73, 20, 29],
      [51, 87, 35, 31],
    ],
    explain([a, b, s, w]) {
      const end = s + w,
        x = a - s,
        y = end - a;
      return solution(
        windowAnswer(x, y),
        mark(
          `창의 오른쪽 끝은 ${q(end)} 눈금이다. 창은 ${q(s)}에서 ${q(end)}까지 열려 있고, 그 사이에 모래와 자갈의 경계 ${q(a)}만 있다. 흙이 시작하는 ${q(b)}에는 이르지 않는다.`,
          "창의 오른쪽 끝을 구했다.",
          "세 경계를 수직선에 표시하고 창 가운데 들어오는 경계를 찾을 수 있다.",
          "창의 폭을 오른쪽 끝의 눈금으로 보았다.",
        ),
        mark(
          `모래가 보이는 길이는 처음부터 ${q(a)}까지가 아니라 창의 시작부터 경계까지의 ${q(x)}칸이다. 자갈은 그 경계부터 창의 끝까지 ${q(y)}칸만 보인다.`,
          "드러난 한 재료의 길이만 정확히 셌다.",
          "한쪽 길이만 센 다음 창의 폭에서 빼도 된다.",
          "자갈 조각 전체를 보이는 부분에 넣었다.",
        ),
        mark(
          `원래 띠 전체의 백 칸이 백 퍼센트이므로 한 칸은 일 퍼센트이다. 따라서 드러난 부분은 원래 띠의 모래 ${p(x)}, 자갈 ${p(y)}이다.`,
          "비교의 기준을 원래 띠 전체로 정했다.",
          "각각 백을 분모로 하는 분수로 나타내고 백분율로 읽어도 된다.",
          "창에 보이는 부분만 새로 백 퍼센트로 삼았다.",
        ),
      );
    },
    check([a, b, s, w]) {
      const cells = range(s, s + w - 1);
      requireCondition(s < a && a < s + w && s + w < b && b < 100);
      const sandy = cells.filter((i) => i < a).length;
      const rocky = cells.filter((i) => i >= a && i < b).length;
      return proof(
        windowAnswer(sandy, rocky),
        [s + w, b],
        [sandy, rocky],
        [p(sandy), p(rocky)],
      );
    },
  }),
  family({
    key: "folded-halves",
    lesson: 1,
    title: "반으로 접은 띠에서 색이 맞는 곳",
    difficulty: "심화하",
    insight:
      "접힌 자리에서 가운데 조각과 그 거울 위치의 공통 부분을 읽고 접힌 띠를 새 기준으로 삼는다.",
    prerequisites: ["e5-2-3-1-c2", "e6-1-4-5-c3"],
    prompt: text`같은 크기의 백 칸으로 된 띠그래프에 응답 세 항목을 왼쪽부터 빨강, 초록, 노랑으로 칠했다. 빨강은 왼쪽 끝부터 $@$칸, 노랑은 오른쪽 끝부터 $@$칸이고 그 사이는 모두 초록이다. 띠를 정확히 반으로 접어 왼쪽과 오른쪽 끝을 맞춘다. 위아래로 같은 색이 포개진 곳의 길이는 몇 칸이며, 접힌 띠 길이의 몇 퍼센트인지 풀이와 함께 쓰시오.`,
    editions: [
      [33, 24],
      [21, 36],
      [27, 39],
      [18, 29],
    ],
    explain([r, y]) {
      const left = 50 - r,
        right = 50 - y,
        n = Math.min(left, right);
      return solution(
        foldAnswer(n),
        mark(
          `접는 선은 왼쪽 끝에서 쉰 칸을 지난 곳이다. 초록은 접는 선 왼쪽에 ${q(left)}칸, 오른쪽에 ${q(right)}칸 이어진다.`,
          "접는 선이 초록 조각 안에 있음을 찾았다.",
          "노랑이 시작하는 눈금부터 접는 선까지의 차로 오른쪽 초록 길이를 구해도 된다.",
          "노랑 길이를 왼쪽 눈금으로 읽었다.",
        ),
        mark(
          `접는 선에서 같은 거리인 칸끼리 포개진다. 빨강은 왼쪽, 노랑은 오른쪽에만 있어 같은 색끼리 포개질 수 없다. 두 초록 중 짧은 쪽이 끝나기 전까지의 ${q(n)}칸만 초록끼리 맞는다.`,
          "초록끼리만 포개질 수 있음을 설명했다.",
          "양 끝을 맞춘 자리에서 두 바깥쪽 색 중 더 긴 것이 차지한 길이를 쉰 칸에서 빼도 된다.",
          "왼쪽과 오른쪽 초록을 더했다.",
        ),
        mark(
          `접힌 띠의 전체는 쉰 칸이므로 ${q(n)}칸의 비율은 ${q(text`\frac{${n}}{50}=\frac{${2 * n}}{100}`)}이다. 따라서 같은 색이 맞는 곳은 접힌 띠의 ${p(2 * n)}이다.`,
          "접힌 띠 길이를 기준으로 잡았다.",
          "쉰 칸 중 한 칸이 이 퍼센트로 계산해도 된다.",
          "펴기 전의 백 칸을 기준으로 했다.",
        ),
      );
    },
    check([r, y]) {
      requireCondition(r > 0 && y > 0 && r < 50 && y < 50);
      const color = (i: number) =>
        i < r ? "빨강" : i >= 100 - y ? "노랑" : "초록";
      const n = range(0, 49).filter((i) => color(i) === color(99 - i)).length;
      return proof(foldAnswer(n), [50 - r, 50 - y], n, p(2 * n));
    },
  }),
  family({
    key: "equal-printed-span",
    lesson: 1,
    title: "같은 폭으로 인쇄된 서로 다른 비율",
    difficulty: "심화중",
    insight:
      "각 띠에서 같은 실제 길이가 나타내는 백분율을 비교하여 전체 길이의 비를 거꾸로 정한다.",
    prerequisites: ["e6-1-4-2-c3", "e6-1-4-5-c3"],
    prompt: text`안내판에 서로 다른 두 조사의 띠그래프를 그렸다. 첫 띠에서 숲길의 비율은 $@\%$이고 둘째 띠에서 강길의 비율은 $@\%$이다. 두 조각의 인쇄 길이는 서로 같다. 두 띠 전체 길이의 차는 $@$밀리미터이다. 각 띠의 전체 길이를 첫 띠, 둘째 띠 순으로 구하고 같은 조각 길이가 각각 전체의 다른 부분을 뜻하는 까닭을 설명하시오.`,
    editions: [
      [20, 40, 60],
      [50, 25, 45],
      [30, 20, 24],
      [25, 75, 80],
    ],
    explain([a, b, d]) {
      const part = d / Math.abs(b - a);
      const x = part * b,
        y = part * a;
      return solution(
        sameLengthAnswer(x, y),
        mark(
          `같은 길이여도 각각 다른 띠 전체와 견준다. 첫 띠의 ${p(a)}와 둘째 띠의 ${p(b)}가 같으므로 첫 띠를 ${q(b)}몫, 둘째 띠를 ${q(a)}몫으로 보면 두 조각은 모두 같은 수의 몫을 차지한다.`,
          "어느 띠가 더 길어야 하는지 바르게 판단했다.",
          "같은 조각 길이를 하나의 단위로 잡고 각각 전체까지 몇 배인지 비교해도 된다.",
          "두 전체 길이의 비를 백분율이 나온 순서 그대로 두었다.",
        ),
        mark(
          `두 전체는 ${q(Math.abs(b - a))}몫 차이로, 그 길이가 ${q(d)}밀리미터이다. 이를 몫의 차로 나누어 첫 띠는 ${q(x)}밀리미터, 둘째 띠는 ${q(y)}밀리미터를 얻는다.`,
          "길이 차를 몫의 차와 연결했다.",
          "몫의 비를 약분한 다음 전체 길이를 구해도 된다.",
          "주어진 차이를 두 띠의 전체 길이 합으로 썼다.",
        ),
        mark(
          `첫 띠의 ${p(a)}와 둘째 띠의 ${p(b)}는 모두 ${q((x * a) / 100)}밀리미터이다. 두 띠 전체의 비와 길이 차가 함께 정해져 있어 이 길이밖에 없다.`,
          "같아야 하는 두 인쇄 길이를 실제로 대조했다.",
          "전체 길이의 비와 차를 각각 다시 확인해도 된다.",
          "첫 띠와 둘째 띠의 인쇄 길이 차가 주어진 수라고 했다.",
        ),
      );
    },
    check([a, b, d]) {
      requireCondition(
        a > 0 && b > 0 && a < 100 && b < 100 && a !== b && d > 0,
      );
      const x = range(1, 1000).filter((l) => {
        const other = l + (a > b ? d : -d);
        return other > 0 && a * l === b * other;
      });
      requireCondition(x.length === 1);
      const y = x[0] + (a > b ? d : -d);
      return proof(
        sameLengthAnswer(x[0], y),
        [p(a), p(b)],
        [x[0], y],
        (x[0] * a) / 100,
      );
    },
  }),
  family({
    key: "weighted-strips",
    lesson: 1,
    title: "같은 크기의 두 띠를 한 조사로 합치기",
    difficulty: "심화중",
    insight:
      "응답자 수의 비만큼 전체를 같은 크기의 조사 묶음으로 보고, 같은 인원 단위에서 조각을 합친다.",
    prerequisites: ["e6-1-4-2-c3", "e6-1-4-3-c1", "e6-1-4-6-c2"],
    prompt: text`같은 길이의 두 띠그래프에 등교 방법을 나타냈다. 걷기를 고른 비율은 새봄반에서 $@\%$, 푸른반에서 $@\%$이다. 조사한 학생 수의 비는 새봄반과 푸른반 순으로 $@:@$이며 두 반에 함께 속한 학생은 없다. 두 반을 한 집단으로 합친 띠그래프에서 걷기의 백분율과, 두 띠의 걷기 백분율을 그대로 평균 내면 맞는지 설명하시오.`,
    editions: [
      [20, 50, 2, 3],
      [55, 25, 1, 4],
      [60, 20, 3, 2],
      [30, 75, 4, 1],
    ],
    explain([a, b, u, v]) {
      const count = a * u + b * v,
        pct = count / (u + v),
        mean = (a + b) / 2;
      return solution(
        pooledAnswer(pct),
        mark(
          `두 띠는 길이가 같아도 새봄반과 푸른반의 서로 다른 전체를 뜻한다. 학생 수를 같은 크기의 묶음으로 보면 새봄반은 ${q(u)}묶음, 푸른반은 ${q(v)}묶음이다.`,
          "양쪽의 전체 학생 수가 같지 않음을 설명했다.",
          "학생 수의 비를 만족하는 전체 인원을 구체적인 수로 가정해도 된다.",
          "띠 길이가 같으므로 두 반 학생 수도 같다고 보았다.",
        ),
        mark(
          `묶음마다 학생이 백 명이라고 놓으면 새봄반의 한 묶음에서 ${q(a)}명, 푸른반의 한 묶음에서 ${q(b)}명이 걷는다. 각 묶음 수를 곱하면 두 반의 걷는 학생은 각각 ${q(a * u)}명과 ${q(b * v)}명이다. 따라서 걷는 학생은 ${q(text`${a * u}+${b * v}=${count}`)}명, 전체는 ${q(100 * (u + v))}명에 해당한다.`,
          "한 반의 걷는 인원만 같은 묶음 단위로 구했다.",
          "걷기의 몫을 반별 비율로 나눠 표시하고 같은 인원을 뜻하는 묶음끼리 합쳐도 된다.",
          "두 반의 비율 수치만 더했다.",
        ),
        mark(
          `걷는 수를 합친 전체와 비교하면 ${p(pct)}이다. 단순 평균인 ${p(mean)}는 두 반의 전체를 같은 수로 취급한 것이어서 이 조사에서는 맞지 않는다.`,
          "전체 학생 수를 기준으로 합친 비율을 구했다.",
          "전체를 같은 수로 놓아 얻은 평균과 실제 합친 띠의 비율을 대비해 설명해도 된다.",
          "두 반의 백분율을 똑같이 한 번씩만 넣었다.",
        ),
      );
    },
    check([a, b, u, v]) {
      requireCondition(
        a > 0 &&
          b > 0 &&
          a < 100 &&
          b < 100 &&
          a !== b &&
          u > 0 &&
          v > 0 &&
          u !== v,
      );
      const population = Array.from({ length: u + v }, (_, i) =>
        Array.from({ length: 100 }, (_, j) => j < (i < u ? a : b)),
      ).flat();
      const walkers = population.filter(Boolean).length;
      const pct = (100 * walkers) / population.length;
      requireCondition(Number.isInteger(pct));
      return proof(
        pooledAnswer(pct),
        [u, v],
        [`=${walkers}$`, population.length],
        [p(pct), p((a + b) / 2)],
      );
    },
  }),
  family({
    key: "shared-students-bounds",
    lesson: 1,
    title: "두 띠에 모두 들어 있는 도우미의 범위",
    difficulty: "심화상",
    insight:
      "두 집단에 공통인 사람의 응답은 같아야 하므로 각 집단에서 따로 얻는 하한과 상한을 교차한다.",
    prerequisites: ["e6-1-4-6-c2", "e5-2-1-1-c1"],
    prompt: text`점심조 $@$명과 방과후조 $@$명에게 도우미를 맡고 싶은지 물었다. 두 조의 띠그래프에서 ‘맡고 싶다’는 각각 $@\%$, $@\%$이다. 두 조에 모두 속한 학생은 $@$명이고, 이 학생들은 두 조사에서 똑같이 답했다. 두 조에 모두 속하면서 도우미를 맡고 싶다고 답한 학생 수의 최솟값과 최댓값을 구하시오. 각 끝값이 가능한 까닭도 설명하시오.`,
    editions: [
      [100, 80, 36, 40, 60],
      [80, 100, 50, 38, 60],
      [75, 50, 40, 36, 45],
      [50, 80, 62, 25, 35],
    ],
    explain([u, v, a, b, s]) {
      const x = (u * a) / 100,
        y = (v * b) / 100,
        onlyA = u - s,
        onlyB = v - s;
      const lo = Math.max(0, x - onlyA, y - onlyB),
        hi = Math.min(s, x, y);
      return solution(
        commonAnswer(lo, hi),
        mark(
          `조마다 띠 전체가 나타내는 인원이 다르다. 각 전체에 해당 백분율을 적용하면 희망자는 점심조 ${q(x)}명, 방과후조 ${q(y)}명이다. 한 조에만 속한 학생은 각각 ${q(onlyA)}명과 ${q(onlyB)}명이다.`,
          "두 띠의 백분율을 해당 인원으로 바꿨다.",
          "각 조의 전체 인원과 희망 비율을 분수로 곱해도 된다.",
          "희망 비율의 숫자를 학생 수로 썼다.",
        ),
        mark(
          `공통 희망자가 너무 적으면 한 조에만 속한 학생이 나머지 희망자를 모두 채울 수 없다. 점심조는 적어도 ${q(Math.max(0, x - onlyA))}명, 방과후조는 적어도 ${q(Math.max(0, y - onlyB))}명의 공통 희망자가 필요하므로 두 조건을 함께 지키려면 적어도 ${q(lo)}명이다. 공통 희망자는 각 조의 희망자 수와 공통 학생 수를 넘을 수 없어 최대 ${q(hi)}명이다.`,
          "한 조에서 나오는 하한과 상한을 잡았다.",
          "희망과 비희망을 각각 공통 학생 칸에 배치할 수 있는 수로 제한해도 된다.",
          "두 하한 중 더 작은 수를 택했다.",
        ),
        mark(
          `공통 희망자가 ${q(lo)}명이면 각 조에만 있는 희망자는 ${q(x - lo)}명과 ${q(y - lo)}명이다. 공통 희망자가 ${q(hi)}명이면 각각 ${q(x - hi)}명과 ${q(y - hi)}명이다. 두 경우 모두 한 조에만 속한 학생 수 안에 들어오고, 나머지는 비희망자로 채울 수 있으므로 양쪽 끝값이 실제로 가능하다.`,
          "한 끝값에서 두 조에 희망자를 배치했다.",
          "공통, 점심조만, 방과후조만의 세 칸을 표로 만들어 두 경우를 확인해도 된다.",
          "범위만 정하고 끝값에서 각 조를 채울 수 있는지 확인하지 않았다.",
        ),
      );
    },
    check([u, v, a, b, s]) {
      requireCondition(
        0 < s && s < u && s < v && a > 0 && b > 0 && a < 100 && b < 100,
      );
      const found: number[] = [];
      for (const n of range(0, s)) {
        const aFits = range(0, u - s).some((k) => 100 * (n + k) === a * u);
        const bFits = range(0, v - s).some((k) => 100 * (n + k) === b * v);
        if (aFits && bFits) found.push(n);
      }
      requireCondition(found.length > 1);
      const lo = found[0],
        hi = found[found.length - 1],
        x = (u * a) / 100,
        y = (v * b) / 100;
      return proof(
        commonAnswer(lo, hi),
        [x, y, u - s, v - s],
        [lo, hi],
        [x - lo, y - lo, x - hi, y - hi],
      );
    },
  }),
  family({
    key: "balanced-window",
    lesson: 1,
    title: "두 끝 조각이 고르게 담기는 관찰 창",
    difficulty: "심화상",
    insight:
      "가운데 조각을 반드시 지나야 하는 창에서 양 끝에 쓸 수 있는 길이를 나눠 작은 쪽의 최대를 증명한다.",
    prerequisites: ["e6-1-4-5-c3", "e5-2-1-1-c1"],
    prompt: text`백 칸짜리 띠그래프에서 왼쪽부터 노랑이 $@\%$, 초록이 $@\%$이고 나머지는 파랑이다. 길이가 $@$칸인 관찰 창 하나를 띠 밖으로 나가지 않게 놓는다. 왼쪽 끝을 $0$으로 하며 창은 자연수 또는 $0$ 눈금에서 시작한다. 창에 든 노랑 칸 수와 파랑 칸 수 중 작은 쪽을 가능한 한 크게 하고 싶다. 그 최대 칸 수와, 최대가 되는 창의 시작 눈금을 모두 구하고 설명하시오.`,
    editions: [
      [29, 34, 55],
      [35, 28, 52],
      [33, 40, 57],
      [42, 30, 53],
    ],
    explain([a, b, w]) {
      const spare = w - b,
        m = Math.floor(spare / 2),
        right = 100 - a - b;
      const lengths = spare % 2 === 0 ? [m] : [m + 1, m];
      const starts = lengths.map((n) => a - n);
      return solution(
        balancedAnswer(m, starts),
        mark(
          `한 칸이 일 퍼센트를 나타내므로 노랑은 ${q(a)}칸, 초록은 ${q(b)}칸, 파랑은 ${q(right)}칸이다. 노랑과 파랑을 모두 보려면 창이 두 조각 사이의 초록을 전부 지나야 한다.`,
          "세 조각의 길이를 알아냈다.",
          "두 경계를 띠에 표시하여 두 끝 조각을 잇는 구간을 찾을 수 있다.",
          "초록을 건너뛰고 두 조각만 창에 담을 수 있다고 했다.",
        ),
        mark(
          `따라서 노랑과 파랑에 쓸 수 있는 길이는 ${q(spare)}칸이다. 두 칸 수가 모두 ${q(m + 1)}칸 이상이면 적어도 ${q(2 * m + 2)}칸이 필요하므로 작은 쪽은 최대 ${q(m)}칸이다.`,
          "창의 길이에서 초록 길이를 제외했다.",
          "남은 길이를 두 몫으로 똑같이 나눌 수 있는 만큼을 찾으면 된다.",
          "창의 길이를 그대로 반으로 나누었다.",
        ),
        mark(
          `노랑을 ${list(lengths)}칸 담으면 나머지는 파랑 안에 들어가고 두 색 모두 ${q(m)}칸 이상이다. 노랑의 오른쪽 경계가 ${q(a)} 눈금이므로 해당 시작 눈금은 ${list(starts)}이다. 두 색이 각각 ${q(m)}칸 이상인 배분은 이것뿐이므로 다른 시작점은 없다.`,
          "최댓값을 주는 시작점 한 곳을 찾아 보였다.",
          "길이가 거의 같은 두 조각을 초록 양쪽에 붙인 뒤 시작 눈금을 읽어도 된다.",
          "남는 칸이 홀수일 때 한쪽에 더 담는 경우만 고려했다.",
        ),
      );
    },
    check([a, b, w]) {
      requireCondition(a > 0 && b > 0 && a + b < 100 && w > b && w <= 100);
      const scores = range(0, 100 - w).map((start) => {
        const cells = range(start, start + w - 1);
        return Math.min(
          cells.filter((i) => i < a).length,
          cells.filter((i) => i >= a + b).length,
        );
      });
      const best = Math.max(...scores);
      requireCondition(best > 0 && best === Math.floor((w - b) / 2));
      const starts = range(0, 100 - w).filter((i) => scores[i] === best);
      return proof(
        balancedAnswer(best, starts),
        [a, b, 100 - a - b],
        [w - b, best],
        [list(starts), q(a)],
      );
    },
  }),
];
