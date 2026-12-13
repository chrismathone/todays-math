import type { ReasoningCase } from "../types";
import { formulas, mark, read, reals } from "./shared";

const givens = [
  [6, "정수", 4, "정수가 아닌 유리수", 3, "정수가 아닌 유리수"],
  [6, "정수가 아닌 유리수", 5, "유리수", 7, "무리수"],
  [7, "정수", 5, "정수가 아닌 유리수", 6, "유리수"],
  [7, "정수", 2, "무리수", 10, "정수가 아닌 유리수"],
  [7, "정수가 아닌 유리수", 5, "무리수", 12, "유리수"],
  [7, "정수", 5, "정수가 아닌 유리수", 4, "무리수"],
  [8, "정수", 8, "유리수", 16, "정수가 아닌 유리수"],
  [8, "정수", 5, "유리수", 13, "무리수"],
  [8, "정수", 7, "무리수", 15, "유리수"],
  [9, "정수", 7, "무리수", 14, "무리수"],
  [9, "정수가 아닌 유리수", 13, "유리수", 18, "정수가 아닌 유리수"],
  [9, "정수", 3, "유리수", 18, "유리수"],
] as const;

function make([
  n,
  one,
  a,
  two,
  b,
  ask,
]: (typeof givens)[number]): ReasoningCase {
  const pairs = (t: number) => (t * (t - 1)) / 2;
  const rational =
    two === "무리수" ? pairs(n) - b : two === "유리수" ? b : a + b;
  const integer = one === "정수" ? a : rational - a;
  const rText =
    two === "무리수"
      ? `${pairs(n)}-${b}=${rational}`
      : two === "유리수"
        ? `${b}`
        : `${a}+${b}=${rational}`;
  const iText = one === "정수" ? String(a) : `${rational}-${a}=${integer}`;
  // The counts force two rational-distance groups. At most two extra
  // integer distances are needed, so they must be disjoint pairs.
  let large = 1,
    m = 1;
  while (pairs(large + 1) <= rational) large++;
  while (pairs(m + 1) <= integer) m++;
  const small = n - large,
    need = integer - pairs(m);
  const packed: number[] = [];
  for (let rest = n; rest > 0; rest -= large - 1)
    packed.push(Math.min(large - 1, rest));
  const cap = packed.reduce((sum, t) => sum + pairs(t), 0);
  if (cap >= rational || pairs(large) + pairs(small) !== rational || need > 2)
    throw Error("거리의 묶음과 남은 쌍 수를 확인해야 합니다.");
  const more =
    need === 2
      ? "두 쌍이 한 점을 공유하면 나머지 두 점 사이도 정수 거리여서 세 쌍이 된다. 따라서 네 점이 필요하다."
      : need === 1
        ? "새로 한 쌍을 만들려면 같은 묶음에 두 점이 남아야 한다."
        : "더 필요한 쌍은 없으므로 남은 점끼리의 차가 정수가 되지 않도록 한다.";
  const answers: number[] = [],
    explanation: string[] = [];
  function build(size: number, count: number, surd: boolean) {
    // Each repeated fractional part contributes exactly one integer distance.
    return Array.from({ length: size }, (_, j) => {
      const value =
        j < count * 2
          ? (j % 2 ? "1." : "0.") + (1 + Math.floor(j / 2))
          : `0.${j - count + 1}`;
      return surd ? `\\sqrt{2}+${value}` : value;
    });
  }
  for (const g of [small, large]) {
    if (g < m) {
      explanation.push(
        `정수 좌표가 $${m}$개이면 모두 유리수 좌표이므로 $${g}$개짜리 묶음에는 들어갈 수 없다.`,
      );
      continue;
    }
    const u = g - m,
      v = n - g;
    const capacity = Math.floor(u / 2) + Math.floor(v / 2);
    if (capacity < need) {
      explanation.push(
        `유리수 좌표가 $${g}$개이면 남은 점은 그쪽에 $${g}-${m}=${u}$개, 다른 쪽에 $${v}$개이다. 따로 짝을 지으면 많아야 $${capacity}$쌍이므로 불가능하다.`,
      );
      continue;
    }
    const num = Math.min(need, Math.floor(u / 2)),
      rest = need - num;
    const points = [
      ...Array.from({ length: m }, (_, j) => String(j)),
      ...build(u, num, false),
      ...build(v, rest, true),
    ];
    const number = ask === "무리수" ? v : ask === "유리수" ? g : u;
    answers.push(number);
    explanation.push(
      `유리수 좌표를 $${g}$개로 정한 예는 ${formulas(points)}이다. 정수 거리의 쌍은 두 쪽의 짝까지 합쳐 $${pairs(m)}+${num}+${rest}=${integer}$쌍이고 ${ask}인 좌표는 $${number}$개이다.`,
    );
  }
  const answer = `정수 좌표는 최대 $${m}$개, ${ask}인 좌표는 ${formulas(answers.sort((x, y) => x - y))}개`;
  return {
    parameters: { n, one, a, two, b, ask },
    branch:
      answers.length > 1
        ? "두 묶음 모두 가능"
        : m > small
          ? "작은 묶음에 자리가 모자람"
          : "남은 점으로 짝을 만들 수 없음",
    content: `수직선에 점 $${n}$개를 찍었다. 두 점 사이의 거리가 ${one}인 쌍은 $${a}$쌍이고 ${two}인 쌍은 $${b}$쌍이다. 정수인 좌표는 최대 몇 개인지 구하시오. 그때 ${ask}인 좌표의 가능한 개수를 모두 구하고 실제 배치를 들어 설명하시오.`,
    answer,
    steps: [
      `$j$개 중 두 개를 순서 없이 고르는 방법은 $f(j)=j(j-1)\\div 2$가지이다. 전체 $f(${n})=${pairs(n)}$쌍 중 정수도 유리수로 세면 거리가 유리수인 쌍은 $${rText}$쌍, 정수인 쌍은 $${iText}$쌍이다.`,
      `차의 절댓값이 거리이므로 차가 유리수인 점끼리 묶는다. $a-c$, $b-c$가 유리수이면 $a-b=(a-c)-(b-c)$도 유리수이다. 따라서 서로 다른 묶음은 겹치지 않는다.`,
      `한 묶음에 $${large + 1}$개 이상이면 $f(${large + 1})=${pairs(large + 1)}>${rational}$이므로 안 된다. 크기가 $u\\le v$인 두 묶음에서 작은 쪽의 한 점을 큰 쪽으로 옮기면 $u-1$쌍을 잃고 $v$쌍을 얻는다. $v>u-1$이다. 따라서 큰 묶음부터 채워야 쌍이 가장 많다.`,
      `따라서 모두 $${large - 1}$개 이하이면 많아야 $${packed.map((z) => `f(${z})`).join("+")}=${cap}<${rational}$쌍이다. 결국 $${large}$개짜리 묶음이 있다. 남은 $${small}$개끼리 $${rational}-${pairs(large)}=${pairs(small)}=f(${small})$쌍이 나와야 하므로 그 점들도 한 묶음이다.`,
      `정수 좌표끼리는 거리가 정수이다. $f(${m + 1})=${pairs(m + 1)}>${integer}$이므로 정수 좌표는 많아야 $${m}$개이다. $${m}$개이면 $f(${m})=${pairs(m)}$쌍 외에 $${integer}-${pairs(m)}=${need}$쌍이 더 필요하다. 정수 좌표와 나머지 좌표의 차는 정수가 아니다. 따라서 같은 묶음의 남은 점만 짝지을 수 있다. ${more}`,
      `정수에 유리수를 더하거나 빼면 유리수이므로 정수 좌표의 묶음이 유리수 좌표 전체이다. 다른 묶음에는 유한소수에 $\\sqrt{2}$를 더해 묶음 간 차를 무리수로 만든다. 각 묶음 안에서는 소수 부분이 같을 때만 차가 정수이다.`,
      ...explanation,
      `각 배치에서 거리가 유리수인 쌍은 $f(${large})+f(${small})=${rational}$쌍으로 처음 조건과도 맞는다. 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `차가 유리수인 점을 묶고 그 안의 쌍이 모두 $${rational}$쌍임을 보인다.`,
        `거리가 정수인 $${integer}$쌍은 거리가 유리수인 쌍이기도 함을 밝힌다.`,
        `각 점에서 유리수만큼 이동해 만날 수 있는 점의 목록이 서로 같거나 겹치지 않음을 보인다.`,
        `정수인 거리를 유리수 거리에서 제외한다.`,
      ),
      mark(
        `가장 큰 묶음의 크기를 제한해 $${large}$개와 $${small}$개로 나뉨을 보인다.`,
        `$f(${large + 1})=${pairs(large + 1)}$에서 큰 쪽의 상한을 찾는다.`,
        `$${n}$개를 묶음으로 나누는 모든 경우에 쌍의 수를 더한다.`,
        `$${packed.join(",")}$개로 나눠도 $${rational}$쌍을 얻는다고 한다.`,
      ),
      mark(
        `정수 좌표 $${m + 1}$개를 배제하고 $${m}$개일 때 추가할 $${need}$쌍의 위치를 정한다.`,
        `정수 좌표 $${m}$개만으로 $${pairs(m)}$쌍이 생김을 구한다.`,
        `모든 좌표에 같은 정수를 더해 양수로 만든 뒤 소수 부분이 같은 점을 묶는다.`,
        `정수와 정수가 아닌 유리수 사이에서도 차가 정수가 될 수 있다고 한다.`,
      ),
      mark(
        `정수 좌표 $${m}$개가 가능한 모든 묶음에서 실제 예로 나머지 개수를 확인한다.`,
        `다른 묶음을 만들 때 $\\sqrt{2}$를 공통으로 더한다.`,
        `같은 분모의 분수에서 분자를 분모로 나눈 나머지를 맞춘 뒤 한 묶음을 무리수만큼 옮긴다.`,
        `같은 묶음이라면 모든 거리가 정수라고 단정한다.`,
      ),
    ],
  };
}

// Count possible totals with no assumptions about the largest group.
// Realize integer-distance classes by distinct fractional parts. Translate
// non-rational groups by distinct positive integer multiples of √2.
function possibleCounts(n: number) {
  const choose = (t: number) => (t * (t - 1)) / 2;
  const inside: Set<number>[] = [new Set([0])];
  const outside: number[][][] = [[[0, 0]]];
  for (let total = 1; total <= n; total++) {
    const values = new Set<number>();
    for (let size = 1; size <= total; size++)
      for (const pairs of inside[total - size])
        values.add(choose(size) + pairs);
    inside.push(values);
    const seen = new Map<string, number[]>();
    for (let size = 1; size <= total; size++)
      for (const count of inside[size])
        for (const [i, r] of outside[total - size]) {
          const pair = [i + count, r + choose(size)];
          seen.set(pair.join(","), pair);
        }
    outside.push([...seen.values()]);
  }
  return { inside, outside, choose };
}

export const distanceGroups = reals({
  id: "reasoning-m3-distance-groups",
  title: "수직선에서 거리의 종류로 정수 좌표를 가장 많이 배치하기",
  difficulty: "심화상",
  insight:
    "먼저 차가 유리수인 점을 묶고 그 안에서 거리가 정수인 쌍을 따로 세어야 최대 개수의 정수 좌표를 실제로 놓을 수 있는 묶음이 정해진다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [size, one, a, two, b, ask] = read(
      content,
      figure,
      /^수직선에 점 \$([5-9])\$개를 찍었다\. 두 점 사이의 거리가 (정수|정수가 아닌 유리수)인 쌍은 \$([1-9]\d?)\$쌍이고 (유리수|무리수|정수가 아닌 유리수)인 쌍은 \$([1-9]\d?)\$쌍이다\. 정수인 좌표는 최대 몇 개인지 구하시오\. 그때 (유리수|무리수|정수가 아닌 유리수)인 좌표의 가능한 개수를 모두 구하고 실제 배치를 들어 설명하시오\.$/,
    );
    if (one === two) throw Error("서로 다른 두 종류의 거리가 필요합니다.");
    const n = +size,
      { inside, outside, choose } = possibleCounts(n);
    for (let z = n; z >= 0; z--) {
      const answers = new Set<number>();
      for (let r = z; r <= n; r++)
        for (const extra of inside[r - z])
          for (const [i, j] of outside[n - r]) {
            const integer = choose(z) + extra + i,
              rational = choose(r) + j;
            const counts: Record<string, number> = {
              정수: integer,
              "정수가 아닌 유리수": rational - integer,
              유리수: rational,
              무리수: choose(n) - rational,
            };
            if (counts[one] === +a && counts[two] === +b)
              answers.add(
                ask === "무리수" ? n - r : ask === "유리수" ? r : r - z,
              );
          }
      if (answers.size)
        return `정수 좌표는 최대 $${z}$개, ${ask}인 좌표는 ${formulas([...answers].sort((x, y) => x - y))}개`;
    }
    throw Error("조건에 맞는 수직선 위의 배치가 없습니다.");
  },
});
