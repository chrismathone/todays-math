import type { ReasoningCase } from "../types";
import { graphs, layer, mark, prompt, sequence } from "./shared";

const question = prompt(
  "이차함수 $y=x^2-kx$에서 $x$에 $1$부터 $#$까지의 자연수를 한 번씩 넣었다. 얻은 함숫값 중 $x=#$일 때보다 작은 것은 $#$개이고 $x=#$일 때보다 큰 것은 $#$개이다. 같은 값도 나온 횟수만큼 센다. 가능한 실수 $k$를 모두 구하고 그 이유를 설명하시오.",
);

const observations = [
  [12, 6, 3, 7, 5],
  [12, 7, 2, 6, 6],
  [11, 5, 2, 2, 1],
  [10, 5, 2, 6, 5],
  [13, 9, 1, 10, 9],
  [14, 9, 2, 7, 7],
  [13, 6, 1, 10, 3],
  [11, 4, 2, 8, 3],
  [11, 3, 1, 4, 7],
  [12, 8, 2, 2, 1],
  [12, 9, 2, 5, 4],
  [12, 6, 5, 5, 4],
] as const;
interface Band {
  lo: number;
  hi: number;
  left: boolean;
  right: boolean;
}
const le = (closed: boolean) => (closed ? "\\le " : "<");
function show({ lo, hi, left, right }: Band, name = "k") {
  if (lo === hi) return `$${name}=${lo}$`;
  const start = Number.isFinite(lo) ? `${lo}${le(left)}` : "";
  const end = Number.isFinite(hi) ? `${le(right)}${hi}` : "";
  return `$${start}${name}${end}$`;
}
function ranges(
  n: number,
  j: number,
  amount: number,
  inclusive: boolean,
  steps: string[],
) {
  const bands: Band[] = [];
  for (const sign of [-1, 1]) {
    const left = sign < 0;
    const side = left ? "왼쪽" : "오른쪽",
      size = left ? j - 1 : n - j;
    const last = j + sign * amount,
      outer = last + sign;
    if (size < amount) {
      steps.push(
        `$${j}$의 ${side}에는 $${size}$개뿐이므로 $${amount}$개를 셀 수 없다.`,
      );
      continue;
    }
    const full = size === amount;
    const raw: Band = {
      lo: left ? (full ? -Infinity : outer) : last,
      hi: left ? last : full ? Infinity : outer,
      left: left ? !inclusive : inclusive,
      right: left ? inclusive : !inclusive,
    };
    const band = { ...raw, lo: raw.lo + j, hi: raw.hi + j };
    bands.push(band);
    const check = full
      ? `$${j}${left ? "-" : "+"}${amount}=${last}$이 그쪽 끝이므로 모두 세어야`
      : `$${j}${left ? "-" : "+"}${amount}=${last}$까지 넣고 그다음 수 $${outer}$는 빼야`;
    steps.push(
      `$${j}$의 ${side}에서 세면 ${check} 한다. 따라서 ${show(raw, `k-${j}`)}이고 $${j}$를 더하면 ${show(band)}이다.`,
    );
  }
  return bands;
}
function make([
  n,
  r,
  less,
  s,
  greater,
]: (typeof observations)[number]): ReasoningCase {
  const rest = n - greater - 1;
  const steps = [
    `같은 높이가 되는 자리를 기준으로 크기를 비교한다. $x^2-kx$에 $\\left(\\frac{k}{2}\\right)^2$을 더하면 제곱식이 된다. 따라서 $y=\\left(x-\\frac{k}{2}\\right)^2-\\frac{k^2}{4}$이고 축은 $x=\\frac{k}{2}$이다.`,
    `$x=j$인 점과 축에 대하여 대칭인 점의 $x$좌표는 $k-j$이다. 두 수의 평균이 $k/2$이기 때문이다. 두 수 사이에서는 축에 더 가까워 함숫값이 작고 바깥에서는 더 크다. 양 끝의 함숫값은 같다.`,
    `$${r}$과 $k-${r}$ 사이에 양 끝을 빼고 정수가 $${less}$개 있어야 한다. $${r}$에서 한쪽으로만 세되 $1$부터 $${n}$까지의 수만 센다.`,
  ];
  const first = ranges(n, r, less, false, steps);
  steps.push(
    `$${s}$에서의 값보다 크지 않은 것은 $${n}-${greater}=${rest + 1}$개이다. $${s}$ 자체를 빼면 $${rest + 1}-1=${rest}$개이다. 이번에는 값이 같은 수도 포함하므로 $${s}$에서 $k-${s}$ 쪽으로 셀 때 반대편 끝은 넣는다.`,
  );
  const second = ranges(n, s, rest, true, steps);
  const intersections: Band[] = [];
  const rejected: string[] = [];
  for (const a of first)
    for (const b of second) {
      const lo = Math.max(a.lo, b.lo),
        hi = Math.min(a.hi, b.hi);
      const left = (a.lo < lo || a.left) && (b.lo < lo || b.left);
      const right = (a.hi > hi || a.right) && (b.hi > hi || b.right);
      if (lo > hi) rejected.push(`${show(a)}와 ${show(b)}는 $${hi}<${lo}$`);
      else if (lo === hi && !(left && right))
        rejected.push(`${show(a)}와 ${show(b)}는 경계 $${lo}$가 빠진 경우`);
      else intersections.push({ lo, hi, left, right });
    }
  if (intersections.length !== 1) throw Error("공통 범위 재확인");
  const valid = intersections[0],
    answer = show(valid),
    mid = (valid.lo + valid.hi) / 2;
  const below = sequence(1, n).filter(
    (x) => Math.abs(2 * x - mid) < Math.abs(2 * r - mid),
  );
  const above = sequence(1, n).filter(
    (x) => Math.abs(2 * x - mid) > Math.abs(2 * s - mid),
  );
  if (below.length !== less || above.length !== greater)
    throw Error("순위 비교 오류");
  if (rejected.length)
    steps.push(
      `두 조건의 범위를 하나씩 겹쳐 본다. ${rejected.join(", ")}이므로 공통인 값이 없다.`,
    );
  const endpoints =
    valid.lo === valid.hi
      ? `두 범위가 모두 포함하는 값은 $${valid.lo}$뿐이다.`
      : `왼쪽 끝 $${valid.lo}$는 ${valid.left ? "포함하고" : "빼고"} 오른쪽 끝 $${valid.hi}$는 ${valid.right ? "포함한다" : "뺀다"}.`;
  steps.push(
    `공통인 값이 남는 한 쌍을 살피면 ${endpoints} 따라서 공통인 부분은 ${answer}이다.`,
    `이 범위에서 $x=${r}$일 때보다 작은 값을 주는 수는 $${below.join(",")}$의 $${less}$개이고 $x=${s}$일 때보다 큰 값을 주는 수는 $${above.join(",")}$의 $${greater}$개이다. 두 조건을 모두 만족하므로 답은 ${answer}이다.`,
  );
  return {
    parameters: { n, r, less, s, greater },
    branch:
      valid.lo === valid.hi
        ? "경계 하나"
        : valid.left
          ? "왼쪽 끝만 포함"
          : valid.right
            ? "오른쪽 끝만 포함"
            : "두 끝 제외",
    content: question.print(n, r, less, s, greater),
    answer,
    steps,
    methods: [
      mark(
        "완전제곱식에서 축을 찾아 같은 높이를 주는 두 수의 합이 $k$임을 보였다.",
        "일차항의 계수의 절반으로 제곱식을 만들었다.",
        "함숫값의 차를 $(x-j)(x+j-k)$로 묶어 두 수의 대소를 직접 비교했다.",
        "축에 있는 입력을 두 번 세었다.",
      ),
      mark(
        `$${r}$에서 양 끝을 빼고 $${less}$개를 셀 수 있는 범위를 모두 찾았다.`,
        `$${r}$의 한쪽에서 개수를 맞추었다.`,
        `입력마다 $x=${r}$일 때와 같은 함숫값을 주는 $k$를 구해 차례로 정리했다.`,
        `함숫값이 같은 $k-${r}$까지 작은 쪽에 넣었다.`,
      ),
      mark(
        `두 번째 비교에서 $${s}$를 뺀 $${rest}$개에 같은 값도 넣고 공통 범위의 경계를 확인했다.`,
        `크지 않은 값이 $${rest + 1}$개임을 구했다.`,
        "두 기준에서 순서가 바뀌는 모든 정수와 그 사이의 한 값씩을 대입했다.",
        "서로 같은 값이 두 번 나올 때 한 번만 세었다.",
      ),
    ],
  };
}

export const rankedInputs = layer({
  id: "reasoning-m3-layers-ranked-inputs",
  section: graphs,
  difficulty: "심화상",
  title: "두 함숫값과 나머지 값들의 순서",
  insight:
    "같은 높이가 되는 입력을 복원해 양쪽에서 두 순위를 따로 세고, 크거나 작다는 조건에서 같은 값이 경계에 걸릴 때를 가려야 한다.",
  cases: observations.map(make),
  solve(text, figure) {
    const [n, r, less, s, greater] = question.read(text, figure);
    if (n > 60 || r > n || s > n || r === s)
      throw Error("입력의 범위를 확인해야 합니다.");
    // f(i)-f(j) changes sign only at k=i+j. Test each possible break and
    // one interior point per gap in the original polynomial, at double scale.
    const values = sequence(1, n);
    const hits = sequence(0, 4 * n).filter((h) => {
      const f = (x: number) => 2 * x * x - h * x;
      return (
        values.filter((x) => f(x) < f(r)).length === less &&
        values.filter((x) => f(x) > f(s)).length === greater
      );
    });
    if (
      !hits.length ||
      hits[0] === 0 ||
      hits.at(-1) === 4 * n ||
      hits.at(-1)! - hits[0] + 1 !== hits.length
    )
      throw Error("하나의 유한한 범위가 아닙니다.");
    const start = hits[0],
      end = hits.at(-1)!;
    return show({
      lo: Math.floor(start / 2),
      hi: Math.ceil(end / 2),
      left: start % 2 === 0,
      right: end % 2 === 0,
    });
  },
});
