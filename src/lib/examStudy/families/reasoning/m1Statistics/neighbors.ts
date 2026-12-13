import { list, mark, read } from "../m1Medium/shared";
import { advanced } from "../m1Bridge/advanced";
import { range, requireList, tuple } from "../g5Depth/common";
import { total } from "../m1Depth/shared";
import type { ReasoningCase } from "../types";
import { chart, readChart } from "./charts";

const givens: readonly [number, number[]][] = [
  [5, [4, 5, 10, 9]],
  [8, [7, 6, 2, 9]],
  [6, [9, 2, 4, 9]],
  [10, [7, 10, 2, 5]],
  [4, [2, 9, 11, 2]],
  [5, [4, 11, 7, 2]],
  [6, [2, 9, 6, 3]],
  [8, [2, 5, 7, 2]],
  [8, [2, 5, 2, 7]],
  [6, [9, 7, 10, 2]],
  [10, [4, 3, 9, 4]],
  [5, [4, 5, 8, 3]],
];

const conclusion = (area: number, counts: number[]) =>
  `직사각형 하나의 넓이 $${area}$, 기록을 고친 학생 수 ${counts.map((x) => `$${x}$명`).join(", ")}`;

function make([width, values]: (typeof givens)[number]): ReasoningCase {
  const n = total(values),
    m = n / 4;
  // Each corrected record crosses one cut. Cancel opposite moves at that
  // cut before deciding how many disjoint exchanges can be added back.
  const net = [0, 1, 2].map((i) => total(values.slice(0, i + 1)) - m * (i + 1));
  const mandatory = net.map(Math.abs);
  const minimum = total(mandatory);
  const right = [...net.map((x) => Math.max(x, 0)), 0];
  const left = [0, ...net.map((x) => Math.max(-x, 0))];
  const stay = values.map((v, i) => v - left[i] - right[i]);
  const incoming = values.map(
    (_, i) => (right[i - 1] ?? 0) + (left[i + 1] ?? 0),
  );
  if (
    !Number.isInteger(m) ||
    net.includes(0) ||
    stay.some((x, i) => x < 0 || x + incoming[i] !== m)
  )
    throw Error("계급별 이동 인원이 맞지 않습니다.");
  const balances = net.map((v, i) => {
    const part = values.slice(0, i + 1);
    const before = total(part),
      after = m * (i + 1);
    const detail =
      i === 0
        ? `첫 계급은 원래 $${before}$명이고 고친 뒤 $${after}$명이다.`
        : `앞의 $${i + 1}$개 계급은 원래 $${part.join("+")}=${before}$명이고 고친 뒤 $${m}\\times${i + 1}=${after}$명이다.`;
    const direction = v > 0 ? "오른쪽" : "왼쪽";
    return `${detail} 따라서 $${width * (i + 1)}$분을 경계로 ${direction}으로 간 학생이 반대로 간 학생보다 $${Math.max(before, after)}-${Math.min(before, after)}=${mandatory[i]}$명 더 많다.`;
  });
  const [a, b, c, d] = stay;
  const edge1 = Math.min(a, b),
    edge3 = Math.min(c, d);
  const center = Math.min(b - edge1, c - edge3);
  const pairs = edge1 + edge3 + center;
  const limited = b + c < Math.min(a + c, b + d);
  const bound = limited
    ? `이웃한 두 계급을 어떻게 골라도 둘째나 셋째 계급이 적어도 하나 들어간다. 한 쌍마다 이 두 계급에서 적어도 한 명이 필요하므로 $${b}+${c}=${b + c}$쌍을 넘을 수 없다.`
    : `이웃한 두 계급은 하나가 홀수 번째이고 다른 하나가 짝수 번째이다. 한 쌍을 만들려면 양쪽에서 한 명씩 필요하다. 첫째와 셋째에는 $${a}+${c}=${a + c}$명, 둘째와 넷째에는 $${b}+${d}=${b + d}$명이 남아 있으므로 많아야 $${Math.min(a + c, b + d)}$쌍이다.`;
  if (pairs !== Math.min(a + c, b + d, b + c))
    throw Error("만든 쌍의 수가 한도에 이르지 않았습니다.");
  const options = range(0, pairs).map((p) => minimum + 2 * p);
  const answer = conclusion(width * m, options);
  return {
    parameters: { width, values },
    branch: limited
      ? "가운데 두 계급의 인원이 한도"
      : center > 0
        ? "양 끝에서 바꾸고 가운데서도 교환"
        : "홀짝으로 나눈 한도까지 양 끝에서 교환",
    figureSpec: chart("histogram", width, values),
    content: `그림은 학생들의 하루 운동 시간을 한 명당 한 번씩 기록하여 나타낸 히스토그램이다. 잘못 적은 기록들을 바로잡았더니 고친 기록은 모두 원래 계급에서 바로 이웃한 계급으로 옮겨졌다. 같은 네 계급으로 다시 그리니 직사각형들의 넓이가 모두 같았다.\n\n고친 뒤 직사각형 하나의 넓이와 기록을 고친 학생 수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `가로 눈금에서 계급의 크기는 $${width}-0=${width}$이고 높이에서 읽은 도수는 왼쪽부터 ${list(values)}이다. 전체 인원은 $${values.join("+")}=${n}$명으로 바뀌지 않는다.`,
      `가로의 길이가 같으므로 넓이가 같아지려면 높이도 같아야 한다. 네 계급에 각각 $${n}\\div4=${m}$명씩 있어야 하고 넓이는 하나에 $${width}\\times${m}=${width * m}$이다.`,
      `한 기록이 바뀌면 경계를 하나만 넘는다. 각 경계 왼쪽의 인원은 그 경계를 넘어 들어오거나 나간 만큼만 달라지므로 양쪽으로 이동한 인원수의 차를 알 수 있다.`,
      ...balances,
      `각 경계에서 더 많이 움직인 방향으로 방금 구한 차만큼은 반드시 이동한다. 한 학생이 두 경계를 넘을 수 없으므로 적어도 $${mandatory.join("+")}=${minimum}$명의 기록을 고쳐야 한다.`,
      `우선 이 인원만 옮긴다. 원래 도수에서 왼쪽과 오른쪽으로 나가는 인원을 차례로 빼면 각 계급에 그대로 있는 학생은 ${values.map((v, i) => `$${v}-${left[i]}-${right[i]}=${stay[i]}$명`).join(", ")}이다.`,
      `각 계급에 왼쪽과 오른쪽에서 오는 인원을 더하면 ${stay.map((v, i) => `$${v}+${right[i - 1] ?? 0}+${left[i + 1] ?? 0}=${m}$명`).join(", ")}이다. 따라서 $${minimum}$명만 고쳐도 네 넓이가 모두 같다.`,
      `이보다 더 많은 학생의 기록을 고쳤다면 각 경계에서 양방향으로 똑같은 수가 더 움직여야 앞에서 구한 차가 유지된다. 따라서 아직 움직이지 않은 학생 중 서로 이웃한 계급에서 한 명씩 짝지어 맞바꾸는 경우가 전부이다.`,
      bound,
      `실제로 첫째의 $${a}$명과 둘째의 $${b}$명 중 한 명씩 짝지어 $${edge1}$쌍을 만든다. 셋째의 $${c}$명과 넷째의 $${d}$명도 같은 방법으로 $${edge3}$쌍을 만든다. 둘째에는 $${b}-${edge1}=${b - edge1}$명, 셋째에는 $${c}-${edge3}=${c - edge3}$명이 남아 두 계급 사이에서 ${center > 0 ? `$${center}$쌍을 더 만들 수 있다.` : "더 만들 쌍이 없다."}`,
      `이렇게 만든 $${edge1}+${edge3}+${center}=${pairs}$쌍은 학생이 겹치지 않는다. 이 중 몇 쌍만 맞바꾸어도 계급마다 들어오고 나가는 인원이 같으므로 도수는 모두 $${m}$으로 유지된다. 옮겨 갈 계급의 한가운데 값으로 기록을 고치면 실제로도 가능하다.`,
      `추가하는 쌍의 수를 $0$부터 $${pairs}$까지 하나씩 늘리면 ${options.map((x, i) => `$${minimum}+2\\times${i}=${minimum}+${2 * i}=${x}$명`).join(", ")}이다. 두 명씩만 늘어나므로 사이에 빠진 수는 불가능하다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `같은 가로 길이 $${width}$에서 같은 넓이가 되려면 각 계급의 도수가 $${m}$이어야 함을 밝히고 넓이를 구했다.`,
        `원래 도수 ${tuple(values)}를 읽고 전체 $${n}$명을 구했다.`,
        `원래 넓이의 합 $${width * n}$을 네 등분하여 고친 뒤의 넓이와 도수를 구했다.`,
        `도수 $${m}$을 그대로 직사각형 하나의 넓이라고 했다.`,
      ),
      mark(
        `세 경계 왼쪽의 인원 변화를 따져 적어도 $${minimum}$명이 필요함을 보이고 실제 이동 방향을 확인했다.`,
        `첫 계급에 드나든 인원수의 차가 $${mandatory[0]}$명임을 보였다.`,
        `오른쪽 끝부터 계급을 하나씩 포함하여 학생 수가 $${values[3]}$명, $${values[3] + values[2]}$명, $${n - values[0]}$명에서 각각 얼마만큼 달라졌는지 구했다.`,
        `$${width * 2}$분 경계에서 생긴 $${mandatory[1]}$명의 차를 따로 세지 않아 $${minimum - mandatory[1]}$명만 옮기면 된다고 보았다.`,
      ),
      mark(
        `이미 움직인 학생을 제외한 ${tuple(stay)}에서 가능한 맞교환은 최대 $${pairs}$쌍임을 보이고 직접 짝지었다.`,
        `첫째와 둘째 사이에 $${edge1}$쌍을 실제로 만들었다.`,
        `둘째와 셋째끼리 맞바꾸는 쌍의 수를 $0$부터 $${Math.min(b, c)}$까지 바꾸며 양 끝에서 만들 수 있는 쌍을 더했다.`,
        `남은 인원이 ${tuple(stay)}인데 가운데 계급의 같은 학생을 두 번 세어 $${pairs + 1}$쌍도 가능하다고 보았다.`,
      ),
      mark(
        `$${minimum}$명에서 시작하여 두 명씩 $${minimum + 2 * pairs}$명까지 모두 가능하고 그 밖의 수는 불가능함을 보였다.`,
        `$${minimum}$명과 $${minimum + 2 * pairs}$명이 각각 가능함을 확인했다.`,
        `$${minimum + 2 * pairs}$명이 이동한 상태에서 서로 맞바꾼 $${pairs}$쌍을 한 쌍씩 돌려놓아 가능한 수와 불가능한 수를 구별했다.`,
        `한 명만 더 움직일 수 있다고 여겨 $${minimum + 1}$명도 포함했다.`,
      ),
    ],
  };
}

export const neighbors = advanced({
  id: "reasoning-m1-statistics-neighbors",
  section: "히스토그램",
  title: "운동 시간 기록을 고친 학생 수",
  insight:
    "경계마다 양쪽으로 움직인 인원의 차를 구해야 한다. 남은 학생끼리 맞바꾸는 쌍은 같은 학생을 두 번 쓰지 않고 만들어야 하며, 최대 개수와 그보다 적은 모든 개수가 가능함을 함께 보인다.",
  cases: givens.map(make),
  solve(content, figure) {
    read(
      content,
      undefined,
      /^그림은 학생들의 하루 운동 시간을 한 명당 한 번씩 기록하여 나타낸 히스토그램이다\. 잘못 적은 기록들을 바로잡았더니 고친 기록은 모두 원래 계급에서 바로 이웃한 계급으로 옮겨졌다\. 같은 네 계급으로 다시 그리니 직사각형들의 넓이가 모두 같았다\.\n\n고친 뒤 직사각형 하나의 넓이와 기록을 고친 학생 수로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const { values, width } = readChart(figure, "histogram", 4);
    const fixed = total(values) / values.length;
    if (!Number.isInteger(fixed))
      throw Error("네 계급에 같은 수의 학생을 둘 수 없습니다.");
    // Fill the destination bins directly, without using net changes or
    // the exchange bound. Each source row can use only its three neighbors
    // (itself and at most two adjacent bins).
    const filled = [0, 0, 0, 0],
      counts = new Set<number>();
    function fill(i: number, moved: number) {
      if (i === 4) {
        if (moved > 0 && filled.every((v) => v === fixed)) counts.add(moved);
        return;
      }
      for (let l = 0; l <= (i === 0 ? 0 : values[i]); l++) {
        if (i > 0 && filled[i - 1] + l !== fixed) continue;
        for (let r = 0; r <= (i === 3 ? 0 : values[i] - l); r++) {
          const rest = values[i] - l - r;
          if (filled[i] + rest > fixed || r > fixed) continue;
          if (i > 0) filled[i - 1] += l;
          filled[i] += rest;
          if (i < 3) filled[i + 1] += r;
          fill(i + 1, moved + l + r);
          if (i > 0) filled[i - 1] -= l;
          filled[i] -= rest;
          if (i < 3) filled[i + 1] -= r;
        }
      }
    }
    fill(0, 0);
    return conclusion(
      width * fixed,
      requireList([...counts]).sort((x, y) => x - y),
    );
  },
});
