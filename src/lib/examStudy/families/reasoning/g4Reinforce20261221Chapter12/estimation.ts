import {
  degree,
  degrees,
  degreeUnit,
  division,
  family,
  num,
  numbers,
  only,
  proof,
  range,
  requireCondition,
  rightAngle,
  solution,
  sum,
  tex,
} from "./shared";

const refs = [0, 45, 90, 135, 180];
const nearest = (value: number, options: readonly number[]) =>
  only(
    options.filter((x) =>
      options.every((y) => Math.abs(x - value) <= Math.abs(y - value)),
    ),
  );
const angleEq = (formula: string) => num(formula);
function compareMarks(value: number) {
  const firstAbove = refs.findIndex((mark) => mark >= value);
  const upper = refs[firstAbove];
  if (upper === value) return `${degree(value)}는 눈금과 꼭 맞는다.`;
  const lower = refs[firstAbove - 1];
  return `${degree(value)}에서 ${degree(lower)}까지의 차는 ${degree(value - lower)}, ${degree(upper)}까지의 차는 ${degree(upper - value)}이다. 따라서 더 가까운 눈금은 ${degree(nearest(value, refs))}이다.`;
}
const allChoices = (xs: readonly number[]) =>
  xs.flatMap((a, i) =>
    xs
      .slice(i + 1)
      .flatMap((b, j) => xs.slice(i + j + 2).map((c) => [a, b, c])),
  );
const tripleAnswer = (gap: number, rows: readonly (readonly number[])[]) =>
  `차 ${degree(gap)}, 조각 조합 ${rows.map((row) => `(${degrees(row)})`).join(", ")}`;
const buttonAnswer = (r: number, l: number) =>
  `넓힘 ${num(r)}번, 좁힘 ${num(l)}번, 합계 ${num(r + l)}번`;

export const estimationFamilies = [
  family(4, {
    key: "rounding-before-joining",
    difficulty: "심화하",
    title: "반직각 눈금표에 옮긴 붙임각",
    insight:
      "부분을 각각 어림해서 더한 값과 실제 합을 먼저 구하고 어림한 값이 다를 수 있는 이유를 판단한다.",
    prerequisites: [degreeUnit, rightAngle],
    prompt: tex`각도 안내판의 눈금은 $0^\circ$, $45^\circ$, $90^\circ$, $135^\circ$, $180^\circ$이다. $@^\circ$와 $@^\circ$인 조각을 겹치지 않게 꼭짓점과 한 변을 맞대었다. 가는 각 조각을 안내판의 가장 가까운 눈금으로 바꿔 더했고 나는 실제 두 각을 더한 뒤 가장 가까운 눈금을 골랐다. 가와 나의 결과를 구하고 어느 결과가 실제 합과 더 가까운지 설명하시오.`,
    editions: [
      [21, 20],
      [27, 28],
      [64, 62],
      [72, 75],
    ],
    explain([a, b]) {
      const p = nearest(a, refs),
        q = nearest(b, refs),
        x = a + b,
        y = nearest(x, refs),
        g = p + q;
      return solution(
        `가 ${degree(g)}, 나 ${degree(y)}, 더 가까운 결과는 나`,
        [
          `${compareMarks(a)} ${compareMarks(b)} 가가 얻은 값은 ${angleEq(tex`${p}^\circ+${q}^\circ=${g}^\circ`)}이다.`,
          "각 조각을 먼저 가까운 눈금으로 각각 바꿨다.",
          "각 조각의 값이 두 눈금의 한가운데보다 어느 쪽에 가까운지 보아도 된다.",
          "하나의 각만 어림하고 두 값을 더했다.",
        ],
        [
          `두 조각은 겹치지 않으므로 실제 합은 ${angleEq(tex`${a}^\circ+${b}^\circ=${x}^\circ`)}이다. ${compareMarks(x)} 따라서 나의 눈금은 ${degree(y)}이다.`,
          "두 실제 각의 합에 어림을 한 번만 적용했다.",
          "실제 합을 두 눈금 사이에 표시해도 된다.",
          "이미 어림한 수로 실제 합을 구했다.",
        ],
        [
          `실제 합과 가의 결과의 차는 ${degree(Math.abs(g - x))}, 나의 결과와의 차는 ${degree(Math.abs(y - x))}이다. 나의 차가 더 작다. 각각 어림한 값을 먼저 더하면 두 조각에서 바뀐 양이 합에 함께 들어가기 때문이다.`,
          "실제 합과 두 결과의 차를 비교했다.",
          "실제 합을 기준으로 두 결과가 떨어진 거리를 확인해도 된다.",
          "큰 어림값이 실제에 더 가깝다고 보았다.",
        ],
      );
    },
    check([a, b]) {
      const order = (value: number) =>
        refs.slice().sort((x, y) => Math.abs(x - value) - Math.abs(y - value));
      const g = order(a)[0] + order(b)[0],
        y = order(a + b)[0];
      requireCondition(y !== g && Math.abs(y - a - b) < Math.abs(g - a - b));
      return proof(
        `가 ${degree(g)}, 나 ${degree(y)}, 더 가까운 결과는 나`,
        `=${g}^\\circ`,
        degree(y),
        [degree(Math.abs(g - a - b)), degree(Math.abs(y - a - b))],
      );
    },
  }),
  family(4, {
    key: "cancel-opposite-turns",
    difficulty: "심화하",
    title: "되돌린 기록이 있는 방향 팔",
    insight:
      "기준에서 벗어난 양에 진행 방향을 반영하여 합과 차를 차례로 적용하고 직각과 반직각 중 더 가까운 것을 찾는다.",
    prerequisites: [degreeUnit, rightAngle],
    prompt: tex`두 팔을 포갠 상태에서 한 팔을 바깥으로 $@^\circ$ 돌렸다가 안으로 $@^\circ$ 되돌리고 다시 바깥으로 $@^\circ$ 돌렸다. 팔이 가리킨 벌어진 각은 움직이는 동안 영 도보다 작거나 $180^\circ$보다 커지지 않았다. 마지막 각도와 그 각이 $45^\circ$, $90^\circ$ 중 어느 쪽에 더 가까운지 설명하시오.`,
    editions: [
      [67, 31, 16],
      [83, 40, 23],
      [96, 43, 20],
      [108, 59, 32],
    ],
    explain([a, b, c]) {
      const start = a - b,
        x = start + c,
        y = nearest(x, [45, 90]);
      return solution(
        `마지막 ${degree(x)}, 더 가까운 기준 ${degree(y)}`,
        [
          `처음 벌어진 각은 ${degree(a)}이다. 안으로 ${degree(b)}만큼 되돌리면 이미 벌어진 부분이 줄어 ${angleEq(tex`${a}^\circ-${b}^\circ=${start}^\circ`)}가 남는다.`,
          "되돌리기는 처음 벌어진 각에서 빼야 한다고 밝혔다.",
          "되돌린 부분과 남은 부분을 표시해도 된다.",
          "안으로 움직인 양까지 모두 더했다.",
        ],
        [
          `다시 바깥으로 움직인 ${degree(c)}는 남아 있던 각을 더 벌린다. 따라서 마지막은 ${angleEq(tex`${start}^\circ+${c}^\circ=${x}^\circ`)}이다.`,
          "남은 각에 마지막에 벌린 양을 붙였다.",
          "두 바깥 방향의 크기를 먼저 더한 뒤 돌아온 양을 빼도 된다.",
          "마지막 값을 처음 각에 바로 더했다.",
        ],
        [
          `마지막 값과 $45^\\circ$의 차는 ${degree(Math.abs(x - 45))}, $90^\\circ$와의 차는 ${degree(Math.abs(x - 90))}이다. 이 중 차가 더 작은 ${degree(y)}가 더 가까운 기준이다.`,
          "두 기준까지의 거리를 각각 비교했다.",
          "두 기준 가운데에서 어느 쪽에 속하는지 설명해도 된다.",
          "더 큰 기준을 무조건 가까운 것으로 골랐다.",
        ],
      );
    },
    check([a, b, c]) {
      requireCondition(a >= b && a - b + c <= 180);
      const span = [...range(b + 1, a), ...range(1, c)].length;
      const lower = range(Math.min(span, 45) + 1, Math.max(span, 45)).length;
      const upper = range(Math.min(span, 90) + 1, Math.max(span, 90)).length;
      return proof(
        `마지막 ${degree(span)}, 더 가까운 기준 ${degree(lower < upper ? 45 : 90)}`,
        `=${a - b}^\\circ`,
        `=${span}^\\circ`,
        [degree(lower), degree(upper)],
      );
    },
  }),
  family(4, {
    key: "seam-transfer",
    difficulty: "심화중",
    title: "두 조각 사이의 움직이는 칸막이",
    insight:
      "칸막이가 한쪽에서 덜어 낸 각을 다른 쪽에 보태므로 두 각 차이의 변화가 이동량의 두 배임을 이용한다.",
    prerequisites: [degreeUnit, division],
    prompt: tex`한 각을 막대로 나누어 왼쪽 $@^\circ$, 오른쪽 $@^\circ$인 두 부분을 만들었다. 양 끝의 변은 고정하고 안쪽 막대를 움직여 작은 왼쪽 부분을 더 벌렸다. 그 뒤에도 오른쪽이 더 크고 두 부분의 각도 차가 $@^\circ$가 되었다. 막대를 몇 도 움직였는지와 움직인 뒤의 왼쪽, 오른쪽 각도를 구하시오.`,
    editions: [
      [32, 86, 18],
      [41, 95, 10],
      [24, 74, 14],
      [33, 82, 7],
    ],
    explain([a, b, gap]) {
      const old = b - a,
        removed = old - gap,
        shift = removed / 2,
        l = a + shift,
        r = b - shift;
      return solution(
        `막대 ${degree(shift)} 이동, 왼쪽 ${degree(l)}, 오른쪽 ${degree(r)}`,
        [
          `처음 오른쪽과 왼쪽의 차는 ${angleEq(tex`${b}^\circ-${a}^\circ=${old}^\circ`)}이다. 나중의 차는 ${degree(gap)}이므로 전체 줄어든 차는 ${angleEq(tex`${old}^\circ-${gap}^\circ=${removed}^\circ`)}이다.`,
          "처음 차와 나중 차를 비교했다.",
          "처음 큰 각에서 작은 각과 나중 차를 차례로 빼도 된다.",
          "처음 두 각을 더한 값과 나중 차를 비교했다.",
        ],
        [
          `막대가 움직인 만큼 왼쪽 각에는 더해지고 오른쪽 각에서는 빠진다. 차이는 그 양이 두 번 반영되어 줄어든다. 따라서 막대가 움직인 각은 ${angleEq(tex`${removed}^\circ\div2=${shift}^\circ`)}이다.`,
          "각도 차가 이동량의 두 배만큼 줄어드는 이유를 밝혔다.",
          "작은 각의 늘어난 부분과 큰 각의 줄어든 부분을 같은 조각으로 표시해도 된다.",
          "줄어든 차 전체를 움직인 각으로 썼다.",
        ],
        [
          `왼쪽은 ${angleEq(tex`${a}^\circ+${shift}^\circ=${l}^\circ`)}, 오른쪽은 ${angleEq(tex`${b}^\circ-${shift}^\circ=${r}^\circ`)}이다. 두 각의 합은 전과 같고 차는 ${angleEq(tex`${r}^\circ-${l}^\circ=${gap}^\circ`)}로 주어진 값과 맞는다.`,
          "이동 뒤 두 각을 각각 복원했다.",
          "합이 같다는 점으로 오른쪽 각을 구해도 된다.",
          "오른쪽 각에도 같은 이동량을 더했다.",
        ],
      );
    },
    check([a, b, gap]) {
      const l = only(
        range(a + 1, b - 1).filter(
          (x) => a + b - x > x && a + b - 2 * x === gap,
        ),
      );
      const shift = l - a,
        r = a + b - l;
      return proof(
        `막대 ${degree(shift)} 이동, 왼쪽 ${degree(l)}, 오른쪽 ${degree(r)}`,
        [`=${b - a}^\\circ`, `=${b - a - gap}^\\circ`],
        `=${shift}^\\circ`,
        [`=${l}^\\circ`, `=${r}^\\circ`],
      );
    },
  }),
  family(4, {
    key: "double-counted-offset",
    difficulty: "심화중",
    title: "두 쪽 기록에 함께 들어간 기준 조각",
    insight:
      "두 기록의 차에는 같은 조각이 없어지고, 두 기록의 합에는 그 조각이 두 번 포함되는 점을 이용한다.",
    prerequisites: [degreeUnit, division],
    prompt: tex`두 각을 꼭짓점과 한 변에서 겹치지 않게 맞대면 $@^\circ$이다. 두 각의 각도를 기록하는 대신, 두 각에 각각 같은 덧댐 조각을 겹침 없이 붙인 뒤 $@^\circ$와 $@^\circ$라는 두 값을 얻었다. 큰 원래 각과 작은 원래 각의 차와, 덧댐 조각의 크기를 구하시오.`,
    editions: [
      [103, 65, 72],
      [121, 96, 59],
      [112, 79, 55],
      [118, 62, 94],
    ],
    explain([total, a, b]) {
      const big = Math.max(a, b),
        small = Math.min(a, b),
        extra = a + b - total,
        e = extra / 2;
      return solution(
        `원래 두 각의 차 ${degree(big - small)}, 덧댐 조각 ${degree(e)}`,
        [
          `두 기록에는 같은 크기의 조각이 하나씩 들어 있으므로 차를 구하면 두 조각은 서로 없어지고 원래 각의 차만 남는다. 따라서 차는 ${angleEq(tex`${big}^\circ-${small}^\circ=${big - small}^\circ`)}이다.`,
          "같은 조각을 붙여도 두 값의 차가 같음을 설명했다.",
          "두 기록에서 같은 길이의 각 띠를 지워도 된다.",
          "덧댐 조각을 빼기 전에는 차도 달라진다고 보았다.",
        ],
        [
          `두 기록을 모두 합치면 ${angleEq(tex`${a}^\circ+${b}^\circ=${a + b}^\circ`)}이다. 그 안에는 원래 두 각의 합 ${degree(total)}와 덧댐 조각 두 개가 있다. 원래 두 각의 합을 빼면 ${angleEq(tex`${a + b}^\circ-${total}^\circ=${extra}^\circ`)}가 남는다.`,
          "두 기록의 합과 원래 합의 차에 조각 두 개가 있음을 밝혔다.",
          "두 기록을 모두 이어 원래 두 각을 먼저 떼어도 된다.",
          "차를 구하는 데에도 기록의 합을 사용했다.",
        ],
        [
          `남은 ${degree(extra)}를 둘로 나누어 조각은 ${angleEq(tex`${extra}^\circ\div2=${e}^\circ`)}이다. 각 기록에서 이만큼씩 빼면 원래 각은 ${degrees([a - e, b - e])}이고 두 값의 합은 처음 각도의 합 ${degree(total)}이다.`,
          "조각 하나의 각도를 구하고 두 원래 값을 확인했다.",
          "복원한 두 각에 다시 조각을 붙여 확인해도 된다.",
          "남는 값 전체를 조각 하나의 크기로 썼다.",
        ],
      );
    },
    check([total, a, b]) {
      const e = only(
        range(1, Math.min(a, b) - 1).filter((x) => a - x + (b - x) === total),
      );
      return proof(
        `원래 두 각의 차 ${degree(Math.abs(a - e - (b - e)))}, 덧댐 조각 ${degree(e)}`,
        `=${Math.abs(a - b)}^\\circ`,
        `=${2 * e}^\\circ`,
        `=${e}^\\circ`,
      );
    },
  }),
  family(4, {
    key: "nearest-three-piece-corner",
    difficulty: "심화상",
    title: "세 조각만으로 모으는 직각",
    insight:
      "세 장을 모두 조사할 때 쓰지 않는 두 장의 합을 비교하여, 직각의 양쪽에서 가능한 가장 작은 차를 찾는다.",
    prerequisites: [degreeUnit, rightAngle],
    prompt: tex`서로 다른 각 조각 다섯 장의 크기는 작은 것부터 $@^\circ$, $@^\circ$, $@^\circ$, $@^\circ$, $@^\circ$이다. 세 장을 골라 겹치지 않게 같은 꼭짓점에서 맞붙였다. 붙인 각은 직각에 가장 가까워야 한다. 직각과의 차 및 그 차를 만드는 세 조각의 크기를 작은 것부터 묶어 모두 쓰고 이유를 설명하시오.`,
    editions: [
      [16, 22, 28, 33, 42],
      [14, 23, 31, 35, 45],
      [19, 25, 32, 36, 46],
      [12, 21, 27, 34, 41],
    ],
    explain(values) {
      const total = sum(values);
      const ideal = total - 90;
      const omit = values.flatMap((a, i) =>
        values.slice(i + 1).map((b) => [a, b]),
      );
      const gaps = omit.map((pair) => Math.abs(sum(pair) - ideal));
      const min = Math.min(...gaps);
      const totals = omit.map(sum);
      const nearestBelow = Math.max(...totals.filter((value) => value < ideal));
      const nearestAbove = Math.min(...totals.filter((value) => value > ideal));
      const boundChecks = [nearestBelow, nearestAbove]
        .filter(Number.isFinite)
        .map(
          (value) =>
            `${degree(value)}와의 차 ${degree(Math.abs(value - ideal))}`,
        )
        .join(", ");
      const closest = omit.filter((_, i) => gaps[i] === min);
      const rows = closest
        .map((pair) => values.filter((x) => !pair.includes(x)))
        .sort((a, b) => {
          const s = a.findIndex((x, i) => x !== b[i]);
          return s < 0 ? 0 : a[s] - b[s];
        });
      return solution(
        tripleAnswer(min, rows),
        [
          `조각 다섯 장의 합은 ${angleEq(tex`${values.join("^\\circ+")}^\circ=${total}^\circ`)}이다. 세 장을 붙인 각이 직각에 가까울수록 뺀 두 장의 합은 ${angleEq(tex`${total}^\circ-90^\circ=${ideal}^\circ`)}에 가깝다. 세 장 합이 직각보다 큰 쪽과 작은 쪽을 둘 다 살펴야 한다.`,
          "남기는 세 장의 차를 빼는 두 장의 합으로 바꿨다.",
          "세 장씩 고른 합을 직접 모두 구해도 된다.",
          "직각보다 큰 경우는 무조건 버렸다.",
        ],
        [
          `빼는 두 장 중 작은 장을 하나씩 정하고 그보다 큰 장과 짝지으면 중복 없이 모든 쌍을 얻는다. 도 단위로 두 장의 합을 적으면 ${omit.map(([a, b]) => num(`${a}+${b}=${a + b}`)).join(", ")}이다.`,
          "작은 장을 기준으로 양쪽 배열에서 모든 짝을 만들었다.",
          "빠지는 두 장에 표시를 하며 각 합을 표에 적어도 된다.",
          "짝을 만드는 동안 같은 장을 두 번 사용했다.",
        ],
        [
          `목표 ${degree(ideal)}와 같은 합은 ${min === 0 ? "있어서 차가 영 도이다" : "없다"}. ${min === 0 ? "" : `목표 바로 아래와 위에서 가장 가까운 합으로 확인한 차는 ${boundChecks}이다. `}가장 가까운 합을 만드는 짝은 ${closest.map((row) => `(${degrees(row)})`).join(", ")}이고 그 차는 ${degree(min)}이다. 이 짝을 뺄 때 남는 세 조각은 ${rows.map((row) => `(${degrees(row)})`).join(", ")}이다. 두 장을 빼는 모든 방법을 확인했으므로 더 가까운 조합은 없다.`,
          "가장 가까운 두 장과 실제로 붙이는 세 장을 구별했다.",
          "최소 차가 같은 조합을 모두 확인해도 된다.",
          "빼야 할 두 장을 최종 답으로 썼다.",
        ],
      );
    },
    check(values) {
      const rows = allChoices(values);
      const gap = Math.min(...rows.map((row) => Math.abs(sum(row) - 90)));
      const best = rows.filter((row) => Math.abs(sum(row) - 90) === gap);
      requireCondition(best.length > 0);
      return proof(
        tripleAnswer(gap, best),
        `=${sum(values) - 90}^\\circ`,
        "모든 쌍",
        degree(gap),
      );
    },
  }),
  family(4, {
    key: "two-button-target",
    difficulty: "심화상",
    title: "되돌림 버튼이 있는 각도 시험기",
    insight:
      "벌린 합이 목표 이상인 경우만 남겨 차를 버튼 단위로 표현할 수 있는지 확인하고, 최단 조작의 실현까지 증명한다.",
    prerequisites: [degreeUnit, division, rightAngle],
    prompt: tex`시험기의 처음 각은 $0^\circ$이다. 넓힘 버튼을 한 번 누르면 $@^\circ$ 벌어지고 좁힘 버튼을 한 번 누르면 $@^\circ$ 오므라든다. 각 버튼은 최대 다섯 번 누를 수 있고 각도는 어느 순간에도 $0^\circ$보다 작거나 $180^\circ$보다 클 수 없다. 목표는 정확히 $@^\circ$이다. 합쳐서 가장 적게 누를 때 각 버튼의 횟수를 구하고 실제로 가능함을 설명하시오.`,
    editions: [
      [18, 9, 45],
      [22, 11, 77],
      [20, 5, 35],
      [32, 13, 57],
    ],
    explain([up, down, target]) {
      const openings = range(0, 5).filter((n) => n * up >= target);
      const matches = openings.filter(
        (n) => (n * up - target) % down === 0 && (n * up - target) / down <= 5,
      );
      const u = matches[0],
        d = (u * up - target) / down;
      return solution(
        buttonAnswer(u, d),
        [
          `좁힘은 이미 벌린 각에서 일부를 줄인다. 따라서 넓힘만 모두 반영한 양이 목표 ${degree(target)}보다 작으면 불가능하다. ${degree(up)}씩 넓히므로 살필 넓힘 횟수는 ${numbers(openings)}번이다.`,
          "좁힘이 각을 줄인다는 점으로 적은 넓힘 횟수를 제외했다.",
          "처음부터 몇 번씩 벌린 크기를 모두 적고 목표보다 작은 것을 지워도 된다.",
          "목표보다 작은 각도도 좁힘으로 맞출 수 있다고 했다.",
        ],
        [
          `목표에 맞추려면 넓힌 각에서 목표를 뺀 만큼 좁혀야 한다. ${openings
            .map((n) => {
              const diff = n * up - target;
              return `${num(n)}번 넓히면 ${angleEq(tex`${n * up}^\circ-${target}^\circ=${diff}^\circ`)}를 줄여야 하고, ${diff % down ? "버튼 한 번의 양으로 나누어떨어지지 않는다" : diff / down > 5 ? `${num(diff / down)}번이 필요하여 제한을 넘는다` : `${num(diff / down)}번으로 된다`}`;
            })
            .join(". ")}.`,
          "필요한 좁힘이 고정된 간격으로 가능한지와 횟수 제한을 확인했다.",
          "넓힘 횟수마다 좁힘을 한 번씩 적용해 보아도 된다.",
          "필요한 좁힘 양을 그대로 누른 횟수로 읽었다.",
        ],
        [
          `넓힘을 더 많이 한 경우에는 같은 목표에 닿으려면 좁힘도 더 많이 해야 한다. 따라서 성립하는 첫 횟수인 넓힘 ${num(u)}번, 좁힘 ${num(d)}번의 합 ${num(u + d)}번이 최소이다. 이 순서로 누르면 각은 ${degree(u * up)}까지 늘었다가 ${degree(target)}까지 줄므로 움직이는 동안 허용 범위에 든다.`,
          "최소 조합을 골라 가능한 버튼 순서를 확인했다.",
          "가능한 조합마다 전체 횟수와 가장 큰 각을 확인해도 된다.",
          "버튼 순서에서 각도가 범위를 벗어나는지 확인하지 않았다.",
        ],
      );
    },
    check([up, down, target]) {
      // Breadth-first traversal gives the minimum number of legal button presses.
      let states = [[0, 0, 0]];
      for (let total = 0; total <= 10; total++) {
        const found = states.filter(([x]) => x === target);
        if (found.length) {
          const [, u, d] = only([
            ...new Map(
              found.map((row) => [row.slice(1).join(","), row]),
            ).values(),
          ]);
          return proof(buttonAnswer(u, d), degree(target), "줄여야", [
            num(u + d),
            degree(u * up),
          ]);
        }
        states = states.flatMap(([x, u, d]) => [
          ...(u < 5 && x + up <= 180 ? [[x + up, u + 1, d]] : []),
          ...(d < 5 && x - down >= 0 ? [[x - down, u, d + 1]] : []),
        ]);
      }
      throw new Error("목표 각에 닿는 방법이 없습니다.");
    },
  }),
];
