import type { ReasoningCase } from "../types";
import { algebra, list, mark, read, sequence } from "./shared";

const givens = [
  [21, 2, false],
  [33, 3, false],
  [35, 4, false],
  [45, 2, false],
  [49, 4, false],
  [55, 5, false],
  [65, 4, false],
  [77, 6, false],
  [27, 3, true],
  [39, 4, true],
  [41, 3, true],
  [47, 3, true],
  [57, 6, true],
  [63, 5, true],
  [79, 7, true],
  [81, 7, true],
] as const;

function make([m, start, strict]: (typeof givens)[number]): ReasoningCase {
  const plus = strict ? ">" : "\\ge ";
  const initial = start * start + m;
  const exact = Number.isInteger(Math.sqrt(initial));
  const next = strict
    ? Math.floor(Math.sqrt(initial)) + 1
    : Math.ceil(Math.sqrt(initial));
  const first = next - start;
  const edges = sequence(1, first - 1)
    .reverse()
    .map((j) => {
      const need = m - j * j;
      const at = strict
        ? Math.floor(need / (2 * j)) + 1
        : Math.ceil(need / (2 * j));
      return { j, need, at };
    });
  const answer = list(edges.map((o) => o.at - 1));
  const check = edges[0];
  const text = strict ? "보다 큰" : "과 같거나 그보다 큰";
  return {
    parameters: { m, start, strict },
    branch: strict
      ? exact
        ? "처음부터 정수인 근보다 크게"
        : "정수인 근에서 한 칸 위로"
      : exact
        ? "처음부터 정수인 근을 포함"
        : "정수인 근에서 등호 허용",
    content: `자연수 $k$에 대하여 방정식 $x^2-2kx-${m}=0$의 양의 근${text} 정수 중 가장 작은 것을 $f(k)$라 한다. $n\\ge ${start}$인 모든 자연수 $n$에 대하여 $f(n+1)=f(n)+2$라는 주장이 있다. 반례가 되는 $n$을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `주장대로라면 번호가 $1$ 커질 때 값은 $2$ 커진다. 따라서 $f(k)$에서 $2k$를 뺀 수가 언제 바뀌는지를 살피면 된다.`,
      `일차항의 계수 $-2k$의 절반은 $-k$이다. 근의 공식을 쓰면 $x=k\\pm\\sqrt{(-k)^2-(-${m})}$이다. $k^2+${m}>k^2$이므로 $\\sqrt{k^2+${m}}>k$이다. 뺀 쪽은 음수이고 더한 쪽은 $2k$보다 크다.`,
      `$f(k)=2k+d$로 놓으면 $d$는 $k+d${plus}\\sqrt{k^2+${m}}$인 가장 작은 자연수이다. 두 항이 양수이므로 제곱해도 대소가 같다. $k^2+2kd+d^2${plus}k^2+${m}$에서 $2kd+d^2${plus}${m}$을 얻는다.`,
      `처음에는 $${start}^2+${m}=${initial}$이다. ${exact ? `$${initial}=${Math.sqrt(initial)}^2$이므로 양의 근은 $${start}+${Math.sqrt(initial)}=${start + Math.sqrt(initial)}$이다. ${strict ? "이 수 자체는 제외한다." : "이 수도 허용한다."}` : `$${next - 1}^2<${initial}<${next}^2$이므로 양의 근은 $${start + next - 1}$과 $${start + next}$ 사이에 있다.`} 따라서 $f(${start})=${start + next}$이고 $d=${start + next}-${2 * start}=${first}$이다.`,
      `$k$가 커지면 이미 조건을 만족한 $d$는 계속 조건에 맞으므로 가장 작은 $d$는 커지지 않는다. 이제 $d$가 $${first - 1}$ 이하가 되는 때부터 $1$이 되는 때까지 찾는다.`,
      `자연수 $j$에 대해 $2kj+j^2$은 $j$가 커질수록 커진다. 따라서 $d\\le j$인 것은 $j$도 조건을 만족한다는 뜻이다. 곧 $2kj${plus}${m}-j^2$이 처음 성립하는 $k$를 구하면 된다.`,
      ...edges.map(
        ({ j, need, at }) =>
          `$j=${j}$이면 $${2 * j}k${plus}${m}-${j}^2=${need}$이어야 한다. $${2 * j}\\times ${at - 1}=${2 * j * (at - 1)}$은 조건에 맞지 않고 $${2 * j}\\times ${at}=${2 * j * at}$은 맞으므로 $k=${at}$에서 처음 성립한다.`,
      ),
      `이 번호들이 순서대로 서로 다르므로 그때마다 $d$가 꼭 $1$씩 줄어든다. $n$은 그 직전 번호이다. ${edges.map(({ j, at }) => `$f(${at - 1})=${2 * (at - 1) + j + 1}$, $f(${at})=${2 * at + j}$`).join("이고 ")}이다. 모두 $1$만 커진다.`,
      `그 밖에서는 $d$가 그대로이고 마지막에는 $1$보다 더 작아질 수 없으므로 $f(k)$가 $2$씩 커진다. 따라서 반례는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `근의 공식에서 $k+\\sqrt{k^2+${m}}$만 양수임을 밝히고 $2k$와 비교했다.`,
        `두 근을 구하고 더한 쪽을 골랐다.`,
        `$(x-k)^2=k^2+${m}$으로 고쳐 양의 근을 찾았다.`,
        `$k-\\sqrt{k^2+${m}}$도 양수로 보았다.`,
      ),
      mark(
        `$2kd+d^2${plus}${m}$인 가장 작은 자연수 $d$가 $${first}$부터 줄어듦을 보였다.`,
        `$f(${start})=${start + next}$를 구했다.`,
        `근과 정수의 대소를 원래 식의 양변에 정수를 넣어 비교했다.`,
        `양의 근이 정수일 때 ${strict ? "그대로 택했다" : "그보다 큰 수만 택했다"}.`,
      ),
      mark(
        `$j=${first - 1}$부터 $1$까지 처음 성립하는 번호마다 바로 전과 그 번호에서의 값을 검사했다.`,
        `$d\\le ${check.j}$가 처음 가능한 $k=${check.at}$를 찾았다.`,
        `$d$가 $1$이 되는 곳까지 각 $k$에서 가장 작은 정수를 직접 나열했다.`,
        `$k=${check.at}$에서 값이 바뀌므로 $n=${check.at}$를 반례로 적었다.`,
      ),
      mark(
        `${answer} 외에는 $2$씩 커짐을 마지막 경계 너머까지 보였다.`,
        `$n=${check.at - 1}$에서 주장과 다른 실제 값을 구했다.`,
        `마지막 경계 이후에는 $2k$와 $2k+1$만 원식에 대입해 확인했다.`,
        `$d$가 $0$이 되는 반례도 생긴다고 보았다.`,
      ),
    ],
  };
}

export const integerAbove = algebra({
  id: "reasoning-m3-reach-integer-above",
  section: "이차방정식의 근의 공식과 응용",
  title: "양의 근으로 정한 정수의 변화",
  difficulty: "심화상",
  insight:
    "조건에 맞는 가장 작은 정수와 번호의 두 배 사이의 차로 바꾸고, 이 차가 줄어드는 모든 경계에서 등호와 바로 앞 번호를 가려야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [c, condition, from] = read(
      content,
      figure,
      /^자연수 \$k\$에 대하여 방정식 \$x\^2-2kx-([1-9]\d?)=0\$의 양의 근(보다 큰|과 같거나 그보다 큰) 정수 중 가장 작은 것을 \$f\(k\)\$라 한다\. \$n\\ge ([1-9]\d?)\$인 모든 자연수 \$n\$에 대하여 \$f\(n\+1\)=f\(n\)\+2\$라는 주장이 있다\. 반례가 되는 \$n\$을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const evaluate = (k: number) => {
      // The original polynomial has exactly one positive root. Evaluate
      // on positive integers up to a point where x*(x-2k) already exceeds c.
      for (let x = 1; x <= 2 * k + Number(c) + 1; x++) {
        const y = x * x - 2 * k * x - Number(c);
        if (y > 0 || (y === 0 && condition !== "보다 큰")) return x;
      }
      throw Error("양의 근의 범위 오류");
    };
    // For k >= c, the polynomial is negative at 2k and positive at 2k+1.
    const hits = sequence(Number(from), Number(c)).filter(
      (n) => evaluate(n + 1) !== evaluate(n) + 2,
    );
    if (!hits.length) throw Error("반례가 없는 범위입니다.");
    return list(hits);
  },
});
