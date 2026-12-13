import type { ReasoningCase } from "../types";
import {
  check,
  family,
  mark,
  numbers,
  only,
  patterns,
  range,
  read,
} from "./common";

const copies = [
  [[null, 26, 31, 34, 40, 43, 49, 52, 58, 61], "더하기", "더하기"],
  [[24, 28, 31, 35, null, 42, 45, 49, 52, 57], "더하기", "더하기"],
  [[21, 23, 32, 35, 44, 47, 56, 59, 68, null], "더하기", "더하기"],
  [[null, 34, 31, 40, 37, 46, 43, 52, 50, 58], "더하기", "빼기"],
  [[28, 33, 30, 36, null, 37, 34, 39, 36, 41], "더하기", "빼기"],
  [[29, 32, 24, 27, 19, 22, 15, 17, 9, null], "더하기", "빼기"],
  [[null, 77, 81, 73, 76, 69, 72, 65, 68, 61], "빼기", "더하기"],
  [[87, 80, 84, 76, null, 72, 76, 68, 72, 64], "빼기", "더하기"],
  [[86, 77, 80, 71, 74, 65, 68, 59, 61, null], "빼기", "더하기"],
  [[null, 71, 64, 60, 53, 49, 42, 38, 31, 26], "빼기", "빼기"],
  [[86, 77, 70, 61, null, 44, 38, 29, 22, 13], "빼기", "빼기"],
  [[84, 77, 71, 64, 57, 51, 45, 38, 32, null], "빼기", "빼기"],
] as const;

const intro =
  "열 개의 자연수를 늘어놓은 배열에서 왼쪽부터 두 가지 변화를 차례로 번갈아 되풀이했다";
const rule = "각 변화에 쓰는 수는 서로 다른 한 자리 자연수로 정해져 있다";
const mistake = "한 칸은 가려져 있고 보이는 아홉 수 중 한 곳만 잘못 베꼈다";
const ask =
  "두 변화에 쓰는 수를 순서대로 구하고, 잘못 쓴 칸의 위치와 바른 수, 가려진 수를 찾아 하나로 정해지는 이유를 설명하시오";
const answerFor = (
  a: number,
  b: number,
  position: number,
  correct: number,
  hidden: number,
) =>
  `차례로 $${a}$, $${b}$, 왼쪽에서 $${position}$번째의 바른 수 $${correct}$, 가려진 수 $${hidden}$`;

function make([copy, first, second]: (typeof copies)[number]): ReasoningCase {
  const hidden = copy.indexOf(null);
  function recover(start: number, kind: string) {
    const pairs: { i: number; value: number; calc: string }[] = [];
    for (let i = start; i < 9; i += 2) {
      const a = copy[i],
        b = copy[i + 1];
      if (a === null || b === null) continue;
      const value = kind === "더하기" ? b - a : a - b;
      check(value > 0);
      pairs.push({
        i,
        value,
        calc: `$${Math.max(a, b)}-${Math.min(a, b)}=${value}$`,
      });
    }
    const repeated = only([
      ...new Set(
        pairs
          .filter((r) => pairs.filter((s) => s.value === r.value).length >= 2)
          .map((r) => r.value),
      ),
    ]);
    const witness = pairs.find((p) => p.value === repeated)!;
    const label = start === 0 ? "첫째" : "둘째";
    const count = pairs.filter((r) => r.value === repeated).length;
    return {
      diff: kind === "더하기" ? repeated : -repeated,
      witness,
      steps: [
        `${label} 변화인 ${kind}는 왼쪽에서 ${start + 1}번째 칸부터 한 칸씩 건너뛴 자리에서 시작한다. 양쪽 수가 보이는 곳에서 차를 구하면 ${pairs.map((r) => r.calc).join(", ")}이다.`,
        `${pairs.length}곳 중 적어도 $${pairs.length}-1=${pairs.length - 1}$곳은 바르다. ${repeated}만 ${count}번 나오므로 ${label} 변화에는 ${repeated}을 쓴다.`,
      ],
    };
  }
  const a = recover(0, first),
    b = recover(1, second);
  const changes = [a.diff, b.diff];
  const anchor = a.witness.i;
  const original: number[] = [];
  original[anchor] = copy[anchor]!;
  const back: string[] = [];
  for (let i = anchor - 1; i >= 0; i--) {
    original[i] = original[i + 1] - changes[i % 2];
    back.push(
      `$${original[i + 1]}${changes[i % 2] > 0 ? "-" : "+"}${Math.abs(changes[i % 2])}=${original[i]}$`,
    );
  }
  for (let i = anchor; i < 9; i++)
    original[i + 1] = original[i] + changes[i % 2];
  const wrong = only(
    range(0, 9).filter((i) => i !== hidden && copy[i] !== original[i]),
  );
  const answer = answerFor(
    a.witness.value,
    b.witness.value,
    wrong + 1,
    original[wrong],
    original[hidden],
  );
  const row = copy
    .map((v) => (v === null ? "$\\square$" : `$${v}$`))
    .join(", ");
  return {
    parameters: { copy, first, second },
    branch:
      hidden === 0
        ? "거꾸로 첫 수 복원"
        : hidden === 9
          ? "마지막까지 이어 쓰기"
          : "가운데 끊긴 규칙 연결",
    content: `${intro}. 첫째 변화는 ${first}, 둘째 변화는 ${second}이다. ${rule}. ${mistake}. 옮겨 적은 배열은 ${row}이다. ${ask}.`,
    answer,
    steps: [
      "첫째 변화가 쓰이는 두 칸씩을 묶으면 서로 겹치지 않는다. 둘째 변화끼리 묶어도 마찬가지다. 따라서 잘못 베낀 한 수는 각 변화에서 많아야 한 쌍에만 영향을 준다.",
      ...a.steps,
      ...b.steps,
      `${anchor + 1}번째와 ${anchor + 2}번째의 차는 ${a.witness.calc}로 첫째 변화에 맞는다. 둘 중 한 수만 틀리면 이 변화가 나올 수 없고, 둘 다 틀릴 수도 없으므로 두 수가 모두 맞다.`,
      back.length
        ? `${anchor + 1}번째부터 변화를 거꾸로 되짚으면 ${back.join(", ")}이므로 첫 수는 ${original[0]}이다.`
        : `따라서 첫 수 ${original[0]}에서 시작할 수 있다.`,
      `첫 수부터 ‘${a.witness.value} ${first}’와 ‘${b.witness.value} ${second}’를 번갈아 적용하면 ${numbers(original)}이다.`,
      `옮겨 적은 수와 대조하면 ${wrong + 1}번째의 ${copy[wrong]}만 바른 수 ${original[wrong]}과 다르고 나머지는 모두 맞다. 가려진 ${hidden + 1}번째 수는 ${original[hidden]}이다.`,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `첫째 변화와 둘째 변화를 따로 짝지어 각 묶음에서 틀린 쌍이 많아야 한 쌍인 이유를 보였다. 가려진 ${hidden + 1}번째는 비교에서 뺐다.`,
        `${anchor + 1}번째와 ${anchor + 2}번째를 포함하여 첫째 변화가 쓰이는 쌍을 구분했다.`,
        `${wrong + 1}번째를 지날 때 바뀔 수 있는 앞뒤 변화를 표시하여 같은 종류는 한 번을 넘지 않음을 보였다.`,
        `가려진 ${hidden + 1}번째를 영으로 정해 차를 세었다.`,
      ),
      mark(
        `각 묶음의 차를 비교하여 ${a.witness.value} ${first}와 ${b.witness.value} ${second}의 반복만 가능함을 밝혔다.`,
        `첫째 변화에 ${a.witness.value}을 써야 함을 여러 쌍에서 확인했다.`,
        `잘못 쓴 자리를 하나씩 가리고 남은 쌍의 변화가 모두 ${a.witness.value}, ${b.witness.value}로 맞는 자리만 남겼다.`,
        `${copy[wrong]}이 들어간 쌍의 차까지 반드시 따라야 하는 규칙으로 여겼다.`,
      ),
      mark(
        `바른 한 쌍을 근거로 ${original[0]}부터 배열을 복원하고 ${wrong + 1}번째만 다름과 빈칸의 값을 확인했다.`,
        `규칙대로 이어 가서 가려진 ${hidden + 1}번째가 ${original[hidden]}임을 구했다.`,
        `마지막 자리의 바른 수 ${original[9]}을 먼저 구해 거꾸로 규칙을 적용하고 보이는 모든 자리와 대조했다.`,
        `${wrong + 1}번째의 ${copy[wrong]}을 그대로 둔 채 빈칸만 채웠다.`,
      ),
    ],
  };
}

export const copiedRow = family({
  id: "reasoning-g4-rules-copied-row",
  section: patterns,
  difficulty: "심화중",
  title: "가려진 수와 잘못 베낀 수",
  insight:
    "번갈아 쓰는 두 변화를 따로 확인하되, 한 수의 오류가 같은 종류의 변화 두 곳을 동시에 바꿀 수 없음을 이용한다.",
  cases: copies.map(make),
  solve(content, figure) {
    const [, [first, second], , , [list]] = read(
      content,
      figure,
      intro,
      /첫째 변화는 (더하기|빼기), 둘째 변화는 (더하기|빼기)이다/,
      rule,
      mistake,
      /옮겨 적은 배열은 ((?:\$(?:[1-9]\d?|\\square)\$, ){9}\$(?:[1-9]\d?|\\square)\$)이다/,
      ask,
    );
    const shown = list
      .split(", ")
      .map((t) => (t === "$\\square$" ? null : Number(t.slice(1, -1))));
    const hole = only(range(0, 9).filter((i) => shown[i] === null));
    const visible = range(0, 9).filter((i) => i !== hole);
    const answers: string[] = [];
    // For each pair of changes one of the first two visible numbers must
    // be correct. Use each as an origin and count all disagreements.
    for (let a = 1; a <= 9; a++)
      for (let b = 1; b <= 9; b++) {
        if (a === b) continue;
        const step1 = first === "더하기" ? a : -a,
          step2 = second === "더하기" ? b : -b;
        const offsets = range(0, 9).map(
          (i) => Math.ceil(i / 2) * step1 + Math.floor(i / 2) * step2,
        );
        const starts = new Set(
          visible.slice(0, 2).map((i) => shown[i]! - offsets[i]),
        );
        for (const start of starts) {
          const trial = offsets.map((d) => start + d);
          if (trial.some((v) => v <= 0)) continue;
          const errors = visible.filter((i) => trial[i] !== shown[i]);
          if (errors.length === 1)
            answers.push(
              answerFor(a, b, errors[0] + 1, trial[errors[0]], trial[hole]),
            );
        }
      }
    return only(answers);
  },
});
