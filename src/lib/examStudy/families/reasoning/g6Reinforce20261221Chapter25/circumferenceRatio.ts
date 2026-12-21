import { only } from "../foundations/shared";
import {
  cm,
  family,
  list,
  m,
  mark,
  proof,
  range,
  response,
  round,
} from "./shared";

const label = (index: number) => ["가", "나", "다"][index];
const tapeAnswer = (length: number, ratio: number) =>
  `한 바퀴 ${cm(length)}, 원주율의 어림값 ${m(ratio)}`;
const errorAnswer = (winner: number, a: number, b: number, gap: number) =>
  `${label(winner)} 기록, 기준과의 차는 가 ${m(a)}, 나 ${m(b)}, 두 차이의 차 ${m(gap)}`;
const ratioAnswer = (a: number[], b: number[], value: number) =>
  `첫 기록의 후보 ${list(a)}, 둘째 기록의 후보 ${list(b)}, 사용한 어림값 ${m(value)}`;
const zeroAnswer = (index: number, offset: number, ratio: number) =>
  `${label(index)} 기록에 길이가 더해졌다. 기본 오차 ${cm(offset)}, 원주율의 어림값 ${m(ratio)}`;

export const circumferenceRatio = [
  family({
    key: "overlap-measure",
    lesson: 1,
    difficulty: "심화하",
    title: "끝이 겹친 줄로 한 바퀴 길이 재기",
    insight:
      "여러 바퀴를 감고 남은 겹침을 먼저 빼야 지름과 비교할 한 바퀴 길이를 얻는다.",
    prerequisites: ["e6-1-4-3-c4"],
    prompt: `늘어나지 않는 줄을 원판 가장자리에 빈틈없이 감았다. 줄 전체 길이는 ${cm("@")}이다. 마지막 바퀴를 채우고도 줄이 ${cm("@")}만큼 더 감겼다. 남은 부분을 빼면 온전한 것은 ${m("@")}바퀴이다. 원판의 지름은 ${cm("@")}이다. 한 바퀴의 길이와 이 측정으로 얻은 원주율의 어림값을 구하고 풀이를 쓰시오.`,
    editions: [
      [98.7, 4.5, 3, 10],
      [100, 6.4, 2, 15],
      [257.8, 5, 4, 20],
      [242.75, 6.5, 3, 25],
    ],
    explain([total, overlap, turns, d]) {
      const used = round(total - overlap);
      const length = round(used / turns);
      const ratio = round(length / d);
      return response(
        tapeAnswer(length, ratio),
        "마지막 바퀴가 끝나는 곳은 줄이 처음 원판에 닿은 자리이다. 그 자리를 지난 부분은 새 한 바퀴를 채우지 못했다.",
        mark(
          `같은 길이로 한 바퀴씩 감은 부분만 남기려면 겹친 길이를 한 번 빼야 하므로 ${cm(`${total}-${overlap}=${used}`)}이다.`,
          "겹친 길이를 빼야 한다고 했다.",
          "전체 길이에서 겹침 부분을 표시하여 제외해도 된다.",
          "겹친 길이를 바퀴마다 뺐다.",
        ),
        mark(
          `온전한 ${m(turns)}바퀴의 길이를 똑같이 나누면 한 바퀴는 ${cm(`${used}\\div${turns}=${length}`)}이다.`,
          "겹침을 뺀 길이를 바퀴 수로 나누었다.",
          "바퀴 수와 한 바퀴의 길이를 곱하여 확인해도 된다.",
          "줄 전체를 바퀴 수로 나누었다.",
        ),
        mark(
          `원주율은 원주가 지름의 몇 배인지 나타내므로 ${m(`${length}\\div${d}=${ratio}`)}이다. 실제로 잰 길이에서 얻은 몫이므로 원주율의 어림값이다.`,
          "한 바퀴를 지름으로 나누었다.",
          "지름에 적은 몫을 곱해 한 바퀴 길이를 확인해도 된다.",
          "지름을 한 바퀴 길이로 나누었다.",
        ),
      );
    },
    check([total, overlap, turns, d]) {
      const ratio = round((total - overlap) / (turns * d));
      const length = round(ratio * d);
      return proof(
        tapeAnswer(length, ratio),
        `=${round(turns * length)}\\,\\mathrm{cm}$`,
        [`=${length}\\,\\mathrm{cm}$`, "한 바퀴"],
        [`=${ratio}$`, "지름"],
      );
    },
  }),
  family({
    key: "error-per-diameter",
    lesson: 1,
    difficulty: "심화하",
    title: "크기가 다른 원판의 측정 오차 비교",
    insight:
      "같은 길이만큼 틀려도 지름이 다르면 원주율의 어림값이 달라지는 크기는 다르다.",
    prerequisites: ["e6-1-4-3-c4", "e6-1-4-1-c2"],
    prompt: `가 원판의 지름과 잰 원주는 각각 ${cm("@")}, ${cm("@")}이고, 나 원판에서는 각각 ${cm("@")}, ${cm("@")}이다. 각 기록으로 원주율의 어림값을 구하고 두 값 중 ${m(3.14)}에 더 가까운 쪽의 원판을 고르시오. 두 어림값이 ${m(3.14)}와 각각 얼마나 차이 나는지 구하여 두 차이의 차도 쓰시오.`,
    editions: [
      [10, 31.8, 30, 93.6],
      [40, 126.4, 10, 30.9],
      [12, 37.2, 50, 157.5],
      [60, 186.6, 15, 48.15],
    ],
    explain([a, x, b, y]) {
      const pa = round(x / a),
        pb = round(y / b);
      const u = round(Math.abs(pa - 3.14)),
        v = round(Math.abs(pb - 3.14));
      const win = u < v ? 0 : 1,
        gap = round(Math.abs(u - v));
      return response(
        errorAnswer(win, u, v, gap),
        mark(
          `두 원의 기준인 지름이 다르므로 원주끼리 바로 비교하지 않는다. 가에서는 ${m(`${x}\\div${a}=${pa}`)}, 나에서는 ${m(`${y}\\div${b}=${pb}`)}이다.`,
          "한 원판의 원주율 어림값을 구했다.",
          "각 원을 지름이 같은 원의 원주로 바꾸어 비교해도 된다.",
          "잰 원주끼리 직접 비교했다.",
        ),
        mark(
          `가의 어림값과 ${m(3.14)}의 차는 ${m(u)}이고, 나의 차는 ${m(v)}이다. 차는 두 수 중 큰 쪽에서 작은 쪽을 빼서 구한다.`,
          "한 기록의 어림값과 기준의 차를 바르게 구했다.",
          "기준 길이와의 차를 지름으로 나누어도 된다.",
          "두 어림값을 기준과 비교하지 않고 서로만 비교했다.",
        ),
        mark(
          `두 차이 중 ${label(win)}의 차가 작고, 두 차이의 차는 ${m(`${Math.max(u, v)}-${Math.min(u, v)}=${gap}`)}이다.`,
          "더 가까운 기록을 바르게 골랐다.",
          "수직선에서 기준까지의 거리로 비교해도 된다.",
          "어림값이 큰 쪽을 무조건 골랐다.",
        ),
      );
    },
    check([a, x, b, y]) {
      const u = round(Math.abs(x - 3.14 * a) / a);
      const v = round(Math.abs(y - 3.14 * b) / b);
      return proof(
        errorAnswer(u < v ? 0 : 1, u, v, round(Math.abs(u - v))),
        [`=${round(x / a)}$`, `=${round(y / b)}$`],
        [u, v],
        ["차가 작고", `=${round(Math.abs(u - v))}$`],
      );
    },
  }),
  family({
    key: "pair-tape-tags",
    lesson: 1,
    difficulty: "심화중",
    title: "떨어진 원판 줄표를 같은 비율로 맞추기",
    insight:
      "한 쌍에서 구한 공통 기준을 나머지 자료에 같은 배로 적용해 표를 복원한다.",
    prerequisites: ["e6-2-4-1-c5"],
    prompt: `원판 세 장의 원주는 한 가지 원주율의 어림값을 써서 계산했다. 지름은 작은 것부터 ${cm("@")}, ${cm("@")}, ${cm("@")}이다. 첫 원판의 원주 표에는 ${cm("@")}라고 적혀 있다. 나머지 두 표가 떨어져 ${cm("@")}와 ${cm("@")}가 나왔고, 두 표 중 하나만 두 원판 중 한 장의 원주이다. 두 표 중 어느 표를 어느 지름의 원판에 붙일 수 있는지 찾고, 표가 남아 있지 않은 원판의 원주를 구하시오.`,
    editions: [
      [10, 15, 20, 31.4, 47.1, 62.6],
      [12, 18, 30, 37.44, 56.34, 93.6],
      [15, 25, 35, 47.4, 78.9, 79],
      [20, 28, 45, 62.6, 140.85, 87.92],
    ],
    explain([d, a, b, c, x, y]) {
      const k = round(c / d),
        u = round(a * k),
        v = round(b * k);
      const isA = x === u || y === u;
      const answer = `${cm(isA ? u : v)} 표는 지름 ${cm(isA ? a : b)}에 붙인다. 다른 원주는 ${cm(isA ? v : u)}이다.`;
      return response(
        answer,
        "첫 원판의 원주 표는 그대로 있으므로 나머지 두 원판의 원주를 계산할 기준으로 쓸 수 있다.",
        mark(
          `첫 원판의 지름과 원주가 함께 주어져 있으므로 공통으로 쓴 어림값은 ${m(`${c}\\div${d}=${k}`)}이다.`,
          "첫 원주를 첫 지름으로 나누었다.",
          "첫 원주와 지름의 비를 그대로 두고 비교해도 된다.",
          "떨어진 표부터 첫 지름과 짝지었다.",
        ),
        mark(
          `지름에 따른 원주의 배수 관계가 일정하므로 나머지 원주는 각각 ${cm(`${a}\\times${k}=${u}`)}와 ${cm(`${b}\\times${k}=${v}`)}이다.`,
          "나머지 두 원판 중 한 원판의 원주를 구했다.",
          "첫 지름과 비교하여 원주를 같은 배로 늘려도 된다.",
          "지름이 늘어난 길이만 원주에 더했다.",
        ),
        mark(
          `떨어진 두 표의 수 중 계산한 원주와 일치하는 것은 ${cm(isA ? u : v)}뿐이다. 따라서 지름 ${cm(isA ? a : b)}인 원판에 이 표를 붙이고, 나머지 원주의 값은 ${cm(isA ? v : u)}이다.`,
          "맞는 표를 올바른 원판에 붙였다.",
          "표를 지름으로 나눈 몫이 첫 원과 같은지 대조해도 된다.",
          "값이 비슷하다는 이유로 두 표를 모두 붙였다.",
        ),
      );
    },
    check([d, a, b, c, x, y]) {
      const matches = [a, b].flatMap((diameter) =>
        [x, y]
          .filter(
            (tag) =>
              Math.round(100 * tag) * d === Math.round(100 * c) * diameter,
          )
          .map((tag) => ({ diameter, tag })),
      );
      const { diameter, tag } = only(matches);
      const other = round((c * (diameter === a ? b : a)) / d);
      return proof(
        `${cm(tag)} 표는 지름 ${cm(diameter)}에 붙인다. 다른 원주는 ${cm(other)}이다.`,
        [`=${round(c / d)}$`, "공통"],
        [`=${tag}\\,\\mathrm{cm}$`, `=${other}\\,\\mathrm{cm}$`],
        [cm(diameter), cm(other)],
      );
    },
  }),
  family({
    key: "pooled-readings",
    lesson: 1,
    difficulty: "심화중",
    title: "이어 붙인 측정 기록의 비율 맞추기",
    insight:
      "목표 비율보다 짧은 길이와 긴 길이를 상쇄시키는 복사 횟수를 구한다.",
    prerequisites: ["e6-1-4-3-c4", "e6-2-4-1-c3"],
    prompt: `가 기록에는 지름 ${cm("@")}와 원주 ${cm("@")}가 있고, 나 기록에는 지름 ${cm("@")}와 원주 ${cm("@")}가 있다. 가 기록 한 장과 나 기록 몇 장을 모아 원주의 합을 지름의 합으로 나눈다. 나 기록은 모두 같은 수를 복사한 것이다. 그 몫이 ${m("@")}가 되려면 나 기록을 몇 장 넣어야 하는지 구하고, 각 기록에 적힌 지름과 원주가 어떻게 부족분을 메우는지 설명하시오.`,
    editions: [
      [30, 93.6, 5, 15.9, 3.14],
      [40, 124.8, 5, 15.9, 3.14],
      [15, 46.5, 5, 15.8, 3.14],
      [24, 74.52, 4, 12.68, 3.14],
    ],
    explain([a, x, b, y, k]) {
      const da = round(a * k),
        db = round(b * k);
      const short = round(da - x),
        extra = round(y - db);
      const n = round(short / extra);
      const t = round(x + n * y),
        d = a + n * b;
      return response(
        `나 기록 ${m(n)}장`,
        mark(
          `몫이 ${m(k)}가 되려면 각 지름에 ${m(k)}를 곱한 길이들의 합이 원주의 합과 같아야 한다. 가의 기준은 ${cm(da)}이고 실제 기록은 ${cm(`${da}-${x}=${short}`)}만큼 짧다.`,
          "가 기록의 기준 원주를 구했다.",
          "가 기록을 기준보다 모자란 부분과 나머지로 나누어 생각해도 된다.",
          "두 기록의 원주율을 그대로 평균 내었다.",
        ),
        mark(
          `나의 기준은 ${cm(db)}이고 기록 한 장은 기준보다 ${cm(`${y}-${db}=${extra}`)}만큼 길다. 길이가 이만큼씩 보충되므로 ${m(`${short}\\div${extra}=${n}`)}장이 필요하다.`,
          "나 기록 한 장의 초과분을 구했다.",
          "나의 초과분을 한 장씩 더해 부족분과 같아지는 때를 확인해도 된다.",
          "가의 원주 전체를 나의 초과분으로 나누었다.",
        ),
        mark(
          `실제로 지름의 합은 ${cm(d)}, 원주의 합은 ${cm(t)}이고 ${m(`${t}\\div${d}=${k}`)}이다. 나 기록을 한 장 더 넣을 때마다 원주 합이 기준보다 ${cm(extra)}씩 더 늘므로 가능한 장 수는 하나뿐이다.`,
          "구한 장 수에서 지름 합 또는 원주 합을 바르게 구했다.",
          "부족분과 초과분이 같아지는 장 수가 하나임을 설명해도 된다.",
          "복사한 나 기록에서 원주만 더했다.",
        ),
      );
    },
    check([a, x, b, y, k]) {
      const n = only(
        range(1, 80).filter(
          (n) =>
            Math.round((x + n * y) * 100) === Math.round((a + n * b) * k * 100),
        ),
      );
      return proof(
        `나 기록 ${m(n)}장`,
        [`=${round(a * k - x)}\\,\\mathrm{cm}$`, "짧다"],
        [`=${round(y - b * k)}\\,\\mathrm{cm}$`, `=${n}$`],
        [cm(a + n * b), cm(round(x + n * y)), "하나뿐"],
      );
    },
  }),
  family({
    key: "two-rounded-tapes",
    lesson: 1,
    difficulty: "심화상",
    title: "반올림한 두 원주 기록에서 공통 어림값 찾기",
    insight:
      "반올림으로 사라진 값을 두 길이의 범위로 되돌린 뒤 지름으로 나누어 후보를 교차 확인한다.",
    prerequisites: ["e5-2-1-6-c3", "e5-2-1-1-c3"],
    prompt: `조명 기사에게 원주율의 어림값으로 ${m(3.1)} 이상 ${m(3.19)} 이하인 소수 둘째 자리 수 하나를 고르도록 했다. 두 원판의 지름은 각각 ${cm("@")}, ${cm("@")}이다. 같은 어림값으로 두 원주를 계산하여 일의 자리까지 반올림하니 각각 ${cm("@")}, ${cm("@")}였다. 각 기록에 들어맞는 어림값을 따로 모두 찾고, 기사에게 실제로 사용된 값을 구하시오.`,
    editions: [
      [23, 39, 72, 121],
      [25, 35, 78, 110],
      [29, 30, 91, 95],
      [26, 33, 82, 105],
    ],
    explain([a, b, x, y]) {
      const options = (d: number, c: number) =>
        range(310, 319)
          .map((n) => n / 100)
          .filter((p) => c - 0.5 <= round(d * p) && round(d * p) < c + 0.5);
      const u = options(a, x),
        v = options(b, y);
      const k = only(u.filter((p) => v.includes(p)));
      return response(
        ratioAnswer(u, v, k),
        mark(
          `일의 자리까지 반올림하여 ${cm(x)}가 되려면 계산한 원주는 ${cm(x - 0.5)} 이상 ${cm(x + 0.5)} 미만이어야 한다. 주어진 어림값 후보에 지름 ${cm(a)}를 각각 곱해 이 범위에 드는 후보를 고르면 ${list(u)}이다.`,
          "첫 원주의 반올림 전 범위를 바르게 구했다.",
          "길이 범위의 양 끝을 첫 지름으로 나누고 후보를 골라도 된다.",
          "첫 원주 기록을 반올림 전 길이와 같다고 보았다.",
        ),
        mark(
          `둘째 원주의 반올림 전 범위는 ${cm(y - 0.5)} 이상 ${cm(y + 0.5)} 미만이다. 후보에 지름 ${cm(b)}를 곱해 이 범위에 드는 것을 고르면 ${list(v)}이다.`,
          "둘째 원주의 반올림 전 범위를 바르게 구했다.",
          "둘째 기록도 가능한 원주를 계산하고 각각 반올림해도 된다.",
          "반올림하면 다음 수가 되는 위쪽 경계를 포함했다.",
        ),
        mark(
          `같은 값을 두 번 사용했으므로 두 목록에 모두 드는 수만 답이 된다. 두 목록에 함께 있는 수는 ${m(k)} 하나이다.`,
          "두 조건을 모두 적용해야 한다고 설명했다.",
          "선택한 수로 두 원주를 계산하고 남은 후보가 없는지 확인해도 된다.",
          "한 목록에만 있는 수를 골랐다.",
        ),
      );
    },
    check([a, b, x, y]) {
      const toOptions = (d: number, c: number) =>
        range(310, 319)
          .filter((p) => Math.floor((p * d + 50) / 100) === c)
          .map((p) => p / 100);
      const u = toOptions(a, x),
        v = toOptions(b, y);
      requireUniqueLists(u, v);
      const k = only(u.filter((p) => v.includes(p)));
      return proof(
        ratioAnswer(u, v, k),
        [cm(x - 0.5), cm(x + 0.5), list(u)],
        [cm(y - 0.5), cm(y + 0.5), list(v)],
        [k, "하나"],
      );
    },
  }),
  family({
    key: "extra-offset-trial",
    lesson: 1,
    difficulty: "심화상",
    title: "세 원주 기록에서 덧붙은 길이 찾아내기",
    insight:
      "공통으로 더해진 길이는 차에서 사라지므로, 한 번 더 들어간 길이의 위치를 옮겨 가며 일정한 배 관계를 검사한다.",
    prerequisites: ["e6-1-4-1-c1", "e6-2-4-4-c2"],
    prompt: `가, 나, 다 원판의 지름은 각각 ${cm("@")}, ${cm("@")}, ${cm("@")}이다. 세 원판의 원주를 같은 원주율의 어림값으로 계산한 다음, 기계가 세 기록 모두에 같은 길이를 기본으로 더했다. 여기에 한 기록에만 실수로 ${cm("@")}를 더 더했다. 남은 기록은 가부터 ${cm("@")}, ${cm("@")}, ${cm("@")}이다. 어느 기록에 길이를 더 더했는지 밝히고, 기본으로 더한 길이와 원주율의 어림값을 구하시오.`,
    editions: [
      [10, 20, 35, 2, 34.7, 64, 110.95],
      [12, 24, 42, 1.5, 39.12, 78.54, 133.92],
      [15, 25, 40, 2.4, 48.9, 80.1, 129.3],
      [18, 30, 48, 1.8, 57.96, 97.8, 153.06],
    ],
    explain([a, b, c, extra, x, y, z]) {
      const h = b - a,
        j = c - b;
      const trials = [x, y, z].map((_, i) => {
        const r = [x, y, z].map((n, j) => (j === i ? round(n - extra) : n));
        const u = round(r[1] - r[0]),
          v = round(r[2] - r[1]);
        return { i, r, u, products: [round(u * j), round(v * h)] };
      });
      const { i, r, u } = only(
        trials.filter(({ products: [p, q] }) => p === q),
      );
      const k = round(u / h),
        normal = round(a * k),
        offset = round(r[0] - normal);
      return response(
        zeroAnswer(i, offset, k),
        mark(
          `이웃한 지름의 차는 ${cm(h)}와 ${cm(j)}이다. 같은 원주율의 어림값을 썼으므로 원주의 두 차도 이 비를 이루어야 한다. 기본으로 똑같이 더한 길이는 차를 구할 때 서로 없어진다.`,
          "이웃한 두 지름의 차를 각각 구했다.",
          "원주 차를 지름 차로 나눈 몫이 일정해야 한다고 설명해도 된다.",
          "기록을 각각 지름으로 나누어 그중 하나를 정확한 원주율로 보았다.",
        ),
        mark(
          `한 기록에서만 ${cm(extra)}를 뺀 뒤, 앞의 원주 차에 ${m(j)}를 곱한 값과 뒤의 원주 차에 ${m(h)}를 곱한 값이 같은지 확인한다. 그 두 곱은 ${trials.map(({ i, products }) => `${label(i)}에서 빼면 ${m(products[0])}와 ${m(products[1])}`).join(", ")}이다. ${label(i)}에서 뺐을 때만 두 곱이 같다.`,
          "세 가지 중 한 가지에서 두 곱을 바르게 계산했다.",
          "원주 차를 각각 지름 차로 나누어 몫을 비교해도 된다.",
          "한 기록을 고치면서 다른 두 기록의 차까지 함께 바꾸었다.",
        ),
        mark(
          `가에서 나로 지름이 ${cm(h)} 늘 때 원주는 ${cm(u)} 늘므로 어림값은 ${m(`${u}\\div${h}=${k}`)}이다. 가의 원래 원주는 ${cm(normal)}이고 실수만 바로잡은 가 기록은 ${cm(r[0])}이다. 기본으로 더한 길이는 ${cm(`${r[0]}-${normal}=${offset}`)}이다.`,
          "어림값이나 기본 오차 중 하나를 바르게 구했다.",
          "나나 다의 수정 기록에서 기본 오차를 구해도 된다.",
          "원주를 구한 후 수정하기 전 기록에서 뺐다.",
        ),
      );
    },
    check([a, b, c, extra, x, y, z]) {
      const trials = [x, y, z].map((_, i) =>
        [x, y, z].map((n, j) => Math.round((n - (i === j ? extra : 0)) * 100)),
      );
      const i = only(
        range(0, 2).filter((j) => {
          const [u, v, w] = trials[j];
          return (v - u) * (c - b) === (w - v) * (b - a);
        }),
      );
      const [u, , w] = trials[i];
      const k = (w - u) / ((c - a) * 100);
      const offset = round(u / 100 - a * k);
      return proof(
        zeroAnswer(i, offset, k),
        [cm(b - a), "없어진다"],
        [label(i), "두 곱이 같다"],
        [`=${k}$`, `=${offset}\\,\\mathrm{cm}$`],
      );
    },
  }),
];

function requireUniqueLists(a: readonly number[], b: readonly number[]) {
  if (a.length < 2 || b.length < 2)
    throw Error("각 기록에는 여러 원주율 후보가 있어야 합니다.");
}
