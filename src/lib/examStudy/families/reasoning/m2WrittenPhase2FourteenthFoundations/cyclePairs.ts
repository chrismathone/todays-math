import { mark, read } from "../m2Bridge/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const context =
  "어떤 기록은 소수점 아래 첫째 자리부터 서로 다른 네 숫자로 된 순환마디를 끝없이 되풀이한 소수에서 만들었다고 한다.";

function prompt(pairs: readonly string[], first: string, position: number) {
  return `${context} 순환마디의 첫 숫자는 $${first}$라고 적혀 있다. 첫째 자리부터 넷째 자리까지 각 자리의 숫자와 바로 다음 자리의 숫자를 차례대로 이어 적은 기록은 $${pairs.join(", ")}$이다. 기록 네 개가 적힌 순서는 뒤섞여 있다. 정수 부분이 $0$인 순환소수가 이 기록과 맞는지 판단하시오. 맞으면 순환마디를 점으로 표시하고 소수점 아래 제$${position}$자리 숫자를 구하시오. 이렇게 판단한 이유도 설명하시오.`;
}

function trace(pairs: readonly string[], first: string) {
  const next = new Map(pairs.map((pair) => [pair[0], pair[1]]));
  const ends = new Set(pairs.map((pair) => pair[1]));
  const balanced =
    next.size === 4 && ends.size === 4 && [...ends].every((d) => next.has(d));
  let path = first;
  if (balanced && next.has(first)) {
    while (path.length <= 4) {
      const digit = next.get(path.at(-1)!)!;
      path += digit;
      if (path.slice(0, -1).includes(digit)) break;
    }
  }
  const cycle =
    path.length === 5 && path[4] === first ? path.slice(0, 4) : null;
  return { balanced, path, cycle };
}

const impossible = "이 기록에 맞는 순환소수는 없다.";
function answer(cycle: string | null, position: number) {
  return cycle
    ? tex`구하는 순환소수는 $0.\dot{${cycle[0]}}${cycle.slice(1, 3)}\dot{${cycle[3]}}$이고, 제$${position}$자리 숫자는 $${cycle[(position - 1) % 4]}$이다.`
    : impossible;
}

function facts(pairs: readonly string[], first: string, position: number) {
  const { balanced, path, cycle } = trace(pairs, first);
  const starts = pairs.map((pair) => pair[0]).join(", ");
  const ends = pairs.map((pair) => pair[1]).join(", ");
  const rule =
    "넷째 자리 바로 다음은 다시 첫 숫자이므로 네 숫자가 앞 숫자와 뒤 숫자로 각각 한 번씩 나와야 한다.";
  const check = `앞 숫자는 $${starts}$이고 뒤 숫자는 $${ends}$이다.`;
  const going = tex`첫 숫자부터 연결한 순서는 $${[...path].join(tex`\to `)}$이다.`;
  const diagnosis = !balanced
    ? "앞 숫자와 뒤 숫자의 목록을 비교하면 네 숫자가 양쪽 목록에 한 번씩 나오지 않는다."
    : cycle
      ? `${going} 서로 다른 네 숫자를 모두 거쳐 첫 숫자로 돌아온다. 네 숫자가 서로 달라 더 짧은 묶음이 반복될 수 없다.`
      : `${going} 네 숫자를 모두 쓰기 전에 첫 숫자로 되돌아온다.`;
  const complete = cycle
    ? `각 숫자 뒤에 올 숫자는 기록으로 하나씩 정해지므로 첫 숫자에서 시작한 배열은 하나뿐이다. $${position}=4\\times${Math.floor(position / 4)}+${position % 4}$이므로 순환마디의 ${["넷째", "첫째", "둘째", "셋째"][position % 4]} 자리 숫자를 읽는다.`
    : "숫자마다 그 뒤에 올 숫자는 기록에 맞아야 한다. 첫 숫자부터 넷째 자리까지 기록 네 개를 모두 쓰는 배열은 만들 수 없다.";
  return { balanced, cycle, rule, check, diagnosis, complete };
}

function makeCase(
  pairs: readonly string[],
  first: string,
  position: number,
): ReasoningCase {
  const { balanced, cycle, rule, check, diagnosis, complete } = facts(
    pairs,
    first,
    position,
  );
  return {
    parameters: { pairs: pairs.join(","), first, position },
    branch: cycle
      ? "네 숫자를 거쳐 돌아옴"
      : balanced
        ? "두 연결이 갈라짐"
        : "숫자의 출입이 다름",
    content: prompt(pairs, first, position),
    answer: answer(cycle, position),
    steps: [
      "각 기록의 앞 숫자 다음에는 그 기록의 뒤 숫자가 온다.",
      rule,
      `${check} ${diagnosis}`,
      complete,
      answer(cycle, position),
    ],
    methods: [
      mark(
        rule,
        "넷째 자리와 다음 순환마디의 첫 자리가 이어짐을 밝혔다.",
        "네 숫자를 한 바퀴의 자리로 적고 각 자리가 한 번씩 앞뒤에 나옴을 보였다.",
        "넷째 자리 바로 다음 숫자를 현재 순환마디와 무관하다고 보았다.",
      ),
      mark(
        diagnosis,
        balanced
          ? "첫 숫자에서 시작해 기록에 맞는 연결을 두 개 이상 적었다."
          : "앞 숫자와 뒤 숫자의 등장 횟수를 비교했다.",
        "기록을 실제 발문에 적힌 순서와 무관하게 연결했다.",
        "뒤섞인 기록 순서를 곧바로 숫자 순서로 삼았다.",
      ),
      mark(
        complete,
        cycle
          ? "자리 번호를 $4$로 나누는 식을 쓰거나 이 배열만 가능한 이유를 설명했다."
          : "기록을 따르지 않으면 놓이는 숫자 중 하나가 조건과 어긋남을 밝혔다.",
        "조건을 만족하는 배열을 열거하거나 모든 후보가 막히는 자리를 표시했다.",
        "기록을 따르지 않는 배열을 다른 답으로 인정했다.",
      ),
    ],
  };
}

function given(content: string, figure?: Record<string, unknown>) {
  const [, [first], [record], , , [index]] = read(
    content,
    figure,
    context.slice(0, -1),
    /^순환마디의 첫 숫자는 \$(\d)\$라고 적혀 있다$/,
    /^첫째 자리부터 넷째 자리까지 각 자리의 숫자와 바로 다음 자리의 숫자를 차례대로 이어 적은 기록은 \$(\d{2}(?:, \d{2}){3})\$이다$/,
    "기록 네 개가 적힌 순서는 뒤섞여 있다",
    "정수 부분이 $0$인 순환소수가 이 기록과 맞는지 판단하시오",
    /^맞으면 순환마디를 점으로 표시하고 소수점 아래 제\$(\d+)\$자리 숫자를 구하시오$/,
    "이렇게 판단한 이유도 설명하시오",
  );
  return { pairs: record.split(", "), first, position: Number(index) };
}

export const cyclePairs: ReasoningFamily = {
  id: "reasoning-m2-phase2-cycle-pairs",
  grade: "중2",
  section: "순환소수",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "이웃한 숫자의 기록을 이어 순환마디 복원하기",
  insight:
    "보이는 자리가 주어진 대신 이어지는 두 숫자가 주어진다. 맨 끝 기록도 첫 숫자에 이어져야 하므로 네 기록이 하나의 순환을 이루는지 검사한다.",
  prerequisites: ["e3-2-2-3-c3"],
  cases: (
    [
      [["47", "21", "72", "14"], "2", 51],
      [["79", "56", "97", "65"], "5", 56],
      [["13", "38", "81", "35"], "3", 77],
      [["94", "69", "42", "26"], "9", 79],
      [["34", "62", "43", "26"], "6", 91],
      [["46", "82", "28", "61"], "4", 96],
      [["43", "34", "16", "61"], "1", 102],
      [["14", "27", "72", "41"], "7", 105],
      [["53", "87", "75", "38"], "8", 112],
      [["98", "59", "83", "35"], "3", 117],
      [["42", "61", "24", "26"], "4", 122],
      [["28", "82", "65", "56"], "8", 129],
    ] as const
  ).map(([pairs, first, position]) => makeCase(pairs, first, position)),
  solve(content, figure) {
    const { pairs, first, position } = given(content, figure);
    return answer(trace(pairs, first).cycle, position);
  },
  methodEvidence(content, figure) {
    const { pairs, first, position } = given(content, figure);
    const { rule, diagnosis, complete } = facts(pairs, first, position);
    return [[rule], [diagnosis], [complete]].map((facts) =>
      facts.map(reasoningJosa),
    );
  },
};
