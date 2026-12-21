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

const lostPairStem =
  /^네 자리 순환마디는 서로 다른 숫자 네 개로 이루어지고, 첫 숫자는 \$(\d)\$이다\. 첫째 자리부터 넷째 자리까지 각 숫자와 바로 다음 숫자를 이어 적은 기록 네 개 중 하나가 지워져 \$(\d{2}, \d{2}, \d{2})\$만 순서 없이 남았다\. 첫 숫자에서 시작해 지워진 기록을 복원하고, 정수 부분이 \$0\$인 순환소수에서 소수점 아래 제\$(\d+)\$자리 숫자를 구하시오\. 지워진 기록이 하나로 정해지는 까닭도 설명하시오\.$/u;
const lostAnswer = (missing: string, cycle: string, position: number) =>
  `지워진 기록은 $${missing}$이다. ${answer(cycle, position)}`;

function lostCase(
  path: string,
  first: string,
  position: number,
): ReasoningCase {
  const pairs = [path.slice(1, 3), path.slice(2, 4), path.slice(0, 2)];
  const missing = path[3] + path[0];
  const cycle =
    path.slice(path.indexOf(first)) + path.slice(0, path.indexOf(first));
  const endpoints = `세 기록을 숫자 오른쪽에 다음 숫자가 오도록 이으면 $${[...path].join(tex`\to `)}$이다. 앞 숫자로만 나타나는 것은 $${path[0]}$이고, 뒤 숫자로만 나타나는 것은 $${path[3]}$이다.`;
  const closure = `완성된 순환에서는 각각의 숫자가 앞뒤로 한 번씩 적혀야 하므로 $${path[3]}$ 바로 다음에 $${path[0]}$가 와야 한다. 따라서 지워진 기록은 $${missing}$이고 이 방법만 네 숫자를 한 번씩 지나 순환한다.`;
  const reading = `첫 숫자 $${first}$에서 읽으면 순환마디는 $${cycle}$이다. $${position}=4\\times${Math.floor(position / 4)}+${position % 4}$이므로 해당 자리에 오는 숫자는 $${cycle[(position - 1) % 4]}$이다.`;
  return {
    parameters: { pairs, first, position, lost: true },
    branch: "남은 연결의 두 끝을 찾아 지워진 기록 복원",
    content: `네 자리 순환마디는 서로 다른 숫자 네 개로 이루어지고, 첫 숫자는 $${first}$이다. 첫째 자리부터 넷째 자리까지 각 숫자와 바로 다음 숫자를 이어 적은 기록 네 개 중 하나가 지워져 $${pairs.join(", ")}$만 순서 없이 남았다. 첫 숫자에서 시작해 지워진 기록을 복원하고, 정수 부분이 $0$인 순환소수에서 소수점 아래 제$${position}$자리 숫자를 구하시오. 지워진 기록이 하나로 정해지는 까닭도 설명하시오.`,
    answer: lostAnswer(missing, cycle, position),
    steps: [
      "넷째 자리 바로 다음에는 순환마디의 첫 숫자가 온다.",
      endpoints,
      closure,
      reading,
      lostAnswer(missing, cycle, position),
    ],
    methods: [
      mark(
        endpoints,
        "남은 기록 두 개를 이어 한쪽 끝을 바르게 찾았다.",
        "앞자리에만 있는 숫자와 뒷자리에만 있는 숫자를 각각 찾았다.",
        "기록이 인쇄된 순서가 실제 자리 순서라고 보았다.",
      ),
      mark(
        closure,
        "지워진 기록의 앞자리 또는 뒷자리가 되는 숫자 하나를 근거와 함께 찾았다.",
        "지워진 기록을 더한 뒤 각 숫자가 앞뒤로 한 번씩 나오는지 확인했다.",
        "이을 두 숫자는 찾았지만 앞뒤 순서를 뒤집었다.",
      ),
      mark(
        reading,
        "첫 숫자에 맞춰 순환마디를 쓰거나 자리 번호를 네 개씩 묶어 남는 자리를 찾았다.",
        "해당 자리 번호에서 사의 배수를 빼어 같은 숫자가 놓이는 작은 자리를 찾았다.",
        "순환마디를 첫 숫자에 맞추어 돌려 읽지 않았다.",
      ),
    ],
  };
}

function checkLost(content: string, figure?: Record<string, unknown>) {
  const match = lostPairStem.exec(content);
  if (figure || !match) throw Error("남은 순환 기록을 확인해야 합니다.");
  const [, first, givenPairs, rawPosition] = match;
  const pairs = givenPairs.split(", ");
  const digits = [...new Set(pairs.join(""))];
  const position = Number(rawPosition);
  const found: { missing: string; cycle: string }[] = [];
  if (digits.length !== 4 || position < 1)
    throw Error("순환마디의 범위가 다릅니다.");
  for (const second of digits)
    for (const third of digits)
      for (const fourth of digits) {
        const cycle = first + second + third + fourth;
        if (new Set(cycle).size !== 4 || !digits.includes(first)) continue;
        const edges = [...cycle].map((digit, i) => digit + cycle[(i + 1) % 4]);
        if (pairs.every((pair) => edges.includes(pair)))
          found.push({
            cycle,
            missing: edges.find((edge) => !pairs.includes(edge))!,
          });
      }
  if (found.length !== 1) throw Error("지워진 기록이 유일해야 합니다.");
  return { ...found[0], position };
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
  cases: [
    ...(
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
    lostCase("2045", "4", 45),
    lostCase("1683", "8", 58),
    lostCase("9017", "9", 97),
    lostCase("3028", "8", 104),
  ],
  solve(content, figure) {
    if (lostPairStem.test(content)) {
      const { missing, cycle, position } = checkLost(content, figure);
      return lostAnswer(missing, cycle, position);
    }
    const { pairs, first, position } = given(content, figure);
    return answer(trace(pairs, first).cycle, position);
  },
  methodEvidence(content, figure) {
    if (lostPairStem.test(content)) {
      const { missing, cycle, position } = checkLost(content, figure);
      return [
        [`$${missing[1]}$`, `$${missing[0]}$`],
        [`$${missing}$`],
        [`$${cycle}$`, `$${position}=4`],
      ];
    }
    const { pairs, first, position } = given(content, figure);
    const { rule, diagnosis, complete } = facts(pairs, first, position);
    return [[rule], [diagnosis], [complete]].map((facts) =>
      facts.map(reasoningJosa),
    );
  },
};
