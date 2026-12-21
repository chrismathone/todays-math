import {
  mark,
  only,
  read,
  requireCondition,
  written,
} from "./foundations/shared";
import { response } from "./lessons/shared";

const tex = String.raw;
const section = "이차방정식의 근의 공식과 응용";

function radical(radicand: number) {
  if (radicand === 0) return "0";
  let scale = Math.floor(Math.sqrt(radicand));
  while (radicand % (scale * scale) !== 0) scale--;
  const inside = radicand / (scale * scale);
  return inside === 1
    ? String(scale)
    : tex`${scale === 1 ? "" : scale}\sqrt{${inside}}`;
}

function distanceAnswer(b: number, root: string, chosen: string) {
  return `두 근 $y=-${b}-${root},-${b}+${root}$, 조건을 만족하는 값 $x=${chosen}$`;
}

const distanceProfiles = [
  { b: 1, a: 3, d: 2 },
  { b: 2, a: 3, d: 3 },
  { b: 1, a: 2, d: 5 },
  { b: 3, a: 4, d: 2 },
  { b: 2, a: 3, d: 6 },
  { b: 3, a: 3, d: 5 },
  { b: 4, a: 4, d: 3 },
  { b: 2, a: 5, d: 2 },
] as const;

const locationFromDistance = written({
  id: "reasoning-m3-lower-quadratic-root-distance-location",
  grade: "중3",
  section,
  directSelectionOnly: true,
  title: "근으로 구한 거리와 두 기준점으로 수직선의 위치 판정",
  difficulty: "심화하",
  insight:
    "근의 공식과 근호의 대소를 이용해 거리로 가능한 근을 고르고, 같은 거리의 두 위치 중 어느 쪽이 기준점에 더 가까운지 가운데 수로 판정한다.",
  cases: distanceProfiles.flatMap(({ b, a, d }, i) =>
    [false, true].flatMap((midpointRight) =>
      [true, false].map((chooseLeft) => {
        const center = 8 + i;
        const left = center - (midpointRight ? 3 : 5);
        const right = center + (midpointRight ? 5 : 3);
        const midpoint = (left + right) / 2;
        const radicand = a * a * d;
        const constant = radicand - b * b;
        const root = tex`${a}\sqrt{${d}}`;
        const first = `${center + b}-${root}`;
        const last = `${center - b}+${root}`;
        const chosen = chooseLeft ? first : last;
        const answer = distanceAnswer(b, root, chosen);
        return {
          parameters: { b, constant, center, left, right, chooseLeft },
          branch: chooseLeft
            ? "왼쪽 기준점에 가까운 위치"
            : "오른쪽 기준점에 가까운 위치",
          content: tex`수직선에서 수 $x$와 $${center}$ 사이의 거리를 $y$라 한다. $y^2+${2 * b}y-${constant}=0$이고, $x$는 $${chooseLeft ? left : right}$에 $${chooseLeft ? right : left}$보다 더 가깝다. $y$에 대한 이차방정식의 두 근과 조건을 만족하는 $x$를 각각 구하고 그 까닭을 설명하시오.`,
          ...response(
            answer,
            tex`일차항 계수의 절반이 $${b}$이므로 일차항 계수가 짝수일 때의 근의 공식을 쓰면 $y=-${b}\pm\sqrt{${b}^2+${constant}}=-${b}\pm\sqrt{${radicand}}$이다. $${radicand}=${a}^2\times${d}$이므로 $\sqrt{${radicand}}=${root}$이다.`,
            mark(
              tex`따라서 두 근은 $y=-${b}-${root},-${b}+${root}$이다. 제곱근을 뺀 근은 음수이다. $${radicand}>${b}^2$이므로 $\sqrt{${radicand}}>${b}$이고, 제곱근을 더한 근은 양수이다. 거리는 음수가 될 수 없으므로 $y=-${b}+${root}$만 거리로 쓸 수 있다.`,
              "근의 공식을 적용해 두 근을 얻었거나, 구한 근 중 음수인 것을 거리 조건으로 제외했다.",
              "완전제곱식으로 나타낸 뒤 양과 음의 제곱근을 취해도 된다.",
              "음수인 근도 수직선 위의 거리로 사용했다.",
            ),
            tex`수 $${center}$에서 같은 거리만큼 왼쪽과 오른쪽으로 떨어진 두 후보는 $x=${center}-y=${first}$와 $x=${center}+y=${last}$이다.`,
            mark(
              tex`$${left}$와 $${right}$의 가운데는 $(${left}+${right})\div 2=${midpoint}$이다. $${radicand}>(${b}+1)^2=${(b + 1) ** 2}$이므로 $y=\sqrt{${radicand}}-${b}>1$이다. 따라서 $${center}-y<${midpoint}<${center}+y$이다. $${chooseLeft ? left : right}$에 더 가까운 쪽은 가운데 수의 ${chooseLeft ? "왼쪽" : "오른쪽"}이다. 두 기준점 사이에서는 가운데를 기준으로 한쪽 거리가 줄어드는 만큼 다른 쪽 거리는 늘어난다. 두 기준점 바깥에서는 같은 쪽 기준점을 지나야 다른 기준점에 닿는다. 따라서 $x=${chosen}$이다.`,
              "거리에 맞는 두 위치를 모두 나타냈거나 두 기준점의 가운데 수를 바르게 구했다.",
              "두 후보에서 기준점까지의 거리를 각각 비교해 가까운 쪽을 골라도 된다.",
              "기준점까지의 거리 차이를 확인하지 않고 두 위치를 모두 답에 썼다.",
            ),
            tex`고른 위치에서 $${center}$까지의 거리는 양의 근 $${root}-${b}$이고 가까운 쪽 조건도 맞으므로, 이 위치 하나만 가능하다.`,
          ),
        };
      }),
    ),
  ),
  inspect(content) {
    const [center, twice, constant, near, other] = read(
      content,
      /^수직선에서 수 \$x\$와 \$(\d+)\$ 사이의 거리를 \$y\$라 한다\. \$y\^2\+(\d+)y-(\d+)=0\$이고, \$x\$는 \$(\d+)\$에 \$(\d+)\$보다 더 가깝다\. \$y\$에 대한 이차방정식의 두 근과 조건을 만족하는 \$x\$를 각각 구하고 그 까닭을 설명하시오\.$/,
    ).map(Number);
    requireCondition(twice % 2 === 0 && constant > 0 && near !== other);
    // Use the center of the two roots obtained by completing the square.
    // Compare squared distances at each candidate in the original condition.
    const b = twice / 2;
    const square = b * b + constant;
    const root = radical(square);
    const distances = [-b - Math.sqrt(square), -b + Math.sqrt(square)];
    const y = only(distances.filter((value) => value >= 0));
    const sign = only(
      [-1, 1].filter((s) => {
        const x = center + s * y;
        return (x - near) ** 2 < (x - other) ** 2;
      }),
    );
    const chosen = sign < 0 ? `${center + b}-${root}` : `${center - b}+${root}`;
    return {
      answer: distanceAnswer(b, root, chosen),
      methods: [[`$y=-${b}-${root},-${b}+${root}$`], [`$x=${chosen}$`]],
    };
  },
});

const divisionProfiles = [
  [1, 5],
  [2, 8],
  [3, 9],
  [4, 10],
  [8, 2],
  [9, 3],
  [5, 11],
  [10, 4],
] as const;

function secondRoots(center: number, square: number) {
  if (square === 0) return String(center);
  const text = radical(square);
  return `${center}-${text},${center}+${text}`;
}

function divisionAnswer(p: number, q: number, second: number, roots: string) {
  return `$k=0$에서는 $x=${Math.min(p, q)},${Math.max(p, q)}$이고 $${p}$을 놓친다. $k=${second}$에서는 $x=${roots}$이고 빠지는 근이 없다.`;
}

function divisionNoRoots(p: number, q: number, second: number) {
  return `$k=0$에서는 $x=${Math.min(p, q)},${Math.max(p, q)}$이고 $${p}$을 놓친다. $k=${second}$에서는 실근이 없다.`;
}

function divisionBelowMinimum(p: number, q: number, below: number) {
  const center = (p + q) / 2;
  const h = (p - q) / 2;
  const second = -(h * h) - below;
  const answer = divisionNoRoots(p, q, second);
  return {
    parameters: { p, q, second },
    branch: "곱의 최솟값보다 작아 실근이 없음",
    content: tex`$k=0$과 $k=${second}$인 두 경우에 이차방정식 $(x-${p})(x-${q})=k$를 푼다. 각 경우에 원래 식의 실근을 모두 구하시오. 또 양변을 $x-${p}$로 나누어 $x\ne${p}$인 값만 조사하면 어느 경우에 근을 빠뜨리는지 이유를 설명하시오.`,
    ...response(
      answer,
      tex`$x-${p}$가 영인 경우에는 나눌 수 없다. 이 값은 반드시 원래 식에서 확인한다.`,
      mark(
        tex`$k=0$이면 두 인수 중 하나가 영이므로 $x=${p},${q}$이다. 따라서 $x=${p}$를 따로 확인하지 않고 나누면 그 근을 빠뜨린다.`,
        "곱이 영이라는 조건에서 두 해를 구하거나 나눌 수 없는 값을 밝혀 원래 식에 대입했다.",
        "두 해를 각각 원래 식과 나눈 식에 대입하여 빠지는 근을 확인했다.",
        "문자가 들어 있는 인수로 나누어도 언제나 해가 보존된다고 판단했다.",
      ),
      tex`$k=${second}$의 경우에는 $x=${p}$를 대입하면 곱이 영이므로 원래 식에 맞지 않는다.`,
      mark(
        tex`원래 곱을 완전제곱 꼴로 고치면 $(x-${p})(x-${q})=(x-${center})^2-${h * h}$이다. 따라서 식을 만족하려면 $(x-${center})^2=-${below}$여야 한다. 실수의 제곱은 음수가 될 수 없으므로 실근이 없다.`,
        "곱을 완전제곱을 이용해 고치거나 실수의 제곱이 음수가 될 수 없다고 설명했다.",
        "이차방정식의 근의 공식에서 근호 안의 값이 음수임을 보였다.",
        "근호 안에 음수가 나오면 양의 값으로 바꾸어 근을 적었다.",
      ),
      answer,
    ),
  };
}

const divisionChanges = written({
  id: "reasoning-m3-lower-quadratic-division-by-a-root-factor",
  grade: "중3",
  section,
  directSelectionOnly: true,
  title: "문자를 포함한 식으로 나눌 때 빠지는 근 판정",
  difficulty: "심화하",
  insight:
    "영이 될 수 있는 인수로 나눌 때 제외되는 값을 먼저 검사하고, 인수분해와 근의 공식으로 두 경우의 원래 실근을 각각 확인한다.",
  cases: [
    ...divisionProfiles.flatMap(([p, q]) =>
      [0, 2, 3, 8].map((square) => {
        const center = (p + q) / 2;
        const h = Math.abs(p - q) / 2;
        const second = square - h * h;
        const roots = secondRoots(center, square);
        const root = radical(square);
        return {
          parameters: { p, q, second },
          branch:
            square === 0 ? "제외값과 다른 중근" : "제외값과 다른 두 무리수 근",
          content: tex`$k=0$과 $k=${second}$인 두 경우에 이차방정식 $(x-${p})(x-${q})=k$를 푼다. 각 경우에 원래 식의 실근을 모두 구하시오. 또 양변을 $x-${p}$로 나누어 $x\ne${p}$인 값만 조사하면 어느 경우에 근을 빠뜨리는지 이유를 설명하시오.`,
          ...response(
            divisionAnswer(p, q, second, roots),
            tex`$x-${p}$로 나누려면 $x\ne${p}$이어야 한다. 그러므로 나누기 전에 $x=${p}$가 원래 식에 맞는지 확인해야 한다.`,
            mark(
              tex`$k=0$에서는 $(x-${p})(x-${q})=0$이므로 실근은 $x=${p},${q}$이다. $x\ne${p}$인 값만 조사하면 $x-${q}=0$인 $x=${q}$만 남는다. 따라서 원래 식에 맞는 $x=${p}$를 빠뜨린다.`,
              tex`$k=0$인 식의 두 근을 구했거나 $x=${p}$에서 나누는 식이 영이 되므로 그 값은 따로 확인해야 한다고 설명했다.`,
              "나눗셈을 하기 전과 후의 근을 각각 적어 비교해도 된다.",
              "나누는 식이 영이 되는 경우를 조사하지 않고 두 방정식의 근이 같다고 보았다.",
            ),
            tex`$k=${second}$에서는 $x=${p}$를 원래 식에 넣으면 왼쪽은 $0$인데 오른쪽은 $${second}$이다. 따라서 $x=${p}$는 근이 아니어서 나누어도 빠지는 근이 없다.`,
            mark(
              square === 0
                ? tex`이 경우의 식을 전개하면 $x^2-${p + q}x+${p * q - second}=0$이다. 일차항 계수의 절반을 이용해 근의 공식을 쓰면 $x=${center}\pm\sqrt{${center}^2-${p * q - second}}=${center}\pm\sqrt{0}$이다. 따라서 중근은 $x=${center}$ 하나이며 $${p}$와 다르다.`
                : tex`이 경우의 식을 전개하면 $x^2-${p + q}x+${p * q - second}=0$이다. 일차항 계수의 절반을 이용해 근의 공식을 쓰면 $x=${center}\pm\sqrt{${center}^2-${p * q - second}}=${center}\pm\sqrt{${square}}$이다.${square === 8 ? tex` $8=2^2\times2$이므로 $\sqrt{8}=2\sqrt{2}$이다.` : ""} 따라서 서로 다른 두 근은 $x=${roots}$이고, 나누기 전에 대입으로 확인했듯 어느 쪽도 $${p}$가 아니다.`,
              tex`근호 안의 값을 바르게 구했거나 $k=${second}$에서 $x=${p}$가 근이 아님을 원래 식에 대입해 확인했다.`,
              "이차식을 완전제곱 꼴로 바꿔 제곱근을 취하고, 나누는 식이 영이 되는 값을 따로 검사해도 된다.",
              square === 0
                ? "근호 안이 영인 경우에도 서로 다른 두 근으로 세었다."
                : "근의 공식에서 제곱근을 더한 근과 뺀 근 중 하나만 구했다.",
            ),
            square === 0
              ? tex`원래 곱에 중근을 넣으면 $(${center}-${p})(${center}-${q})=${second}$로 조건이 맞는다. 근이 빠지는 경우는 $k=0$일 때뿐이다.`
              : tex`두 근은 각각 $x-${center}=\pm${root}$이므로 원래 곱 $(x-${p})(x-${q})=(x-${center})^2-${h * h}$의 값이 $${square}-${h * h}=${second}$가 된다. 근이 빠지는 경우는 $k=0$일 때뿐이다.`,
          ),
        };
      }),
    ),
    ...divisionProfiles.flatMap(([p, q]) =>
      [1, 4].map((below) => divisionBelowMinimum(p, q, below)),
    ),
  ],
  inspect(content) {
    const [second, p, q, denominator, excluded] = read(
      content,
      /^\$k=0\$과 \$k=(-?\d+)\$인 두 경우에 이차방정식 \$\(x-(\d+)\)\(x-(\d+)\)=k\$를 푼다\. 각 경우에 원래 식의 실근을 모두 구하시오\. 또 양변을 \$x-(\d+)\$(?:로|으로) 나누어 \$x\\ne(\d+)\$인 값만 조사하면 어느 경우에 근을 빠뜨리는지 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      p === denominator &&
        p === excluded &&
        p !== q &&
        second !== 0 &&
        (p + q) % 2 === 0,
    );
    // Translate the two factors about their midpoint, then check the
    // integer square of the distance before converting a root to TeX.
    const center = (p + q) / 2;
    const offset = center - p;
    const square = second + offset * offset;
    if (square < 0) {
      return {
        answer: divisionNoRoots(p, q, second),
        methods: [
          [`$x=${p},${q}$`, "빠뜨린다"],
          [`$(x-${center})^2=${square}$`, "실근이 없다"],
        ],
      };
    }
    const roots = secondRoots(center, square);
    const candidate =
      square === 0
        ? [center]
        : [center - Math.sqrt(square), center + Math.sqrt(square)];
    requireCondition(
      candidate.every(
        (x) => Math.abs((x - p) * (x - q) - second) < 1e-9 && x !== p,
      ),
    );
    return {
      answer: divisionAnswer(p, q, second, roots),
      methods: [
        [`$x=${p},${q}$`, "빠뜨린다"],
        [`$x=${square === 0 ? center : roots}$`],
      ],
    };
  },
});

export const m3LowerQuadraticFormula = [locationFromDistance, divisionChanges];
