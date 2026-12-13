import { mark, list, read } from "../m1Medium/shared";
import { advanced } from "../m1Bridge/advanced";
import { pairs, requireList } from "../g5Depth/common";
import { total } from "../m1Depth/shared";
import type { ReasoningCase } from "../types";
import { leafTable, readLeaves } from "./leaves";

const goals = {
  all: "가려진 다섯 수에 대하여",
  different: "가려진 다섯 수에 서로 다른 수가 가장 많을 때",
  extremes: "가려진 다섯 수 중 가장 큰 수와 가장 작은 수의 차가 최대일 때",
  same: "가려진 다섯 수 중 십의 자리와 일의 자리가 같은 수가 가장 적을 때",
};
type Goal = keyof typeof goals;
type Edit = { add: number } | { remove: number } | null;
type Given = [number, string[], Edit, Goal];
const givens: readonly Given[] = [
  [1, ["□ □ 1 □ 3", "1 2", "□ □"], null, "all"],
  [3, ["□ 5", "4 □ 5", "□ □ □"], null, "different"],
  [5, ["5 □ □", "5 □ □", "□ 6 7"], null, "extremes"],
  [7, ["7 □ 9", "□ 8 9", "□ □ □"], null, "same"],
  [2, ["2 3", "□ □ 3", "□ □ □"], { add: 34 }, "all"],
  [4, ["4 □ 6", "□ □ 5", "□ □"], { add: 45 }, "different"],
  [6, ["6 □", "□ □ □", "□ 7 8"], { add: 67 }, "extremes"],
  [1, ["1 □", "□ 2 3", "□ □ □"], { add: 13 }, "same"],
  [7, ["□ 7 8 □", "□ □ □", "9"], { remove: 78 }, "all"],
  [2, ["□", "3 □ 4", "□ □ □ 4"], { remove: 42 }, "different"],
  [4, ["4 5 □", "□ □ □", "□ 6"], { remove: 56 }, "extremes"],
  [6, ["□ □ □", "7 □", "6 □"], { remove: 68 }, "same"],
];

function make([firstStem, leaves, edit, goal]: Given): ReasoningCase {
  const add = edit && "add" in edit ? edit.add : 0;
  const remove = edit && "remove" in edit ? edit.remove : 0;
  const stems = [firstStem, firstStem + 1, firstStem + 2];
  const lines = leaves.map((row) => row.split(" "));
  const visible = lines.flatMap((digits, i) =>
    digits.filter((v) => v !== "□").map((v) => 10 * stems[i] + Number(v)),
  );
  const holes = lines.map((row) => row.filter((v) => v === "□").length);
  const shown = add ? [...visible, add] : visible;
  const count = (x: number) => shown.filter((v) => v === x).length;
  const required: number[] = [];
  const balances: string[] = [];
  for (const a of stems)
    for (const b of stems) {
      const x = 10 * a + b,
        y = 10 * b + a;
      const delta = count(y) - count(x);
      if (delta <= 0) continue;
      required.push(...Array<number>(delta).fill(x));
      balances.push(
        `$${y}$의 개수는 $${count(y)}$개, $${x}$의 개수는 $${count(x)}$개이므로 $${x}$를 적어도 $${count(y)}-${count(x)}=${delta}$개 넣어야 한다.`,
      );
    }
  // A removed entry consumes a square but never contributes to a pair.
  if (remove) required.push(remove);
  const used = stems.map(
    (t) => required.filter((x) => Math.floor(x / 10) === t).length,
  );
  const left = holes.map((n, i) => n - used[i]);
  if (total(left) !== 3 || left.some((x) => x < 0 || x > 2))
    throw Error("남은 잎의 수가 맞지 않습니다.");
  const open = stems.flatMap((s, i) => Array<number>(left[i]).fill(s));
  const available = [...new Set(open)];
  const choices: number[][] = [open.map((v) => v * 11)];
  // A pair of distinct reversed entries uses two different rows.
  // Only three slots remain after restoring the visible count discrepancies.
  for (const a of available)
    for (const b of available) {
      if (a >= b) continue;
      const rest = open.slice();
      rest.splice(rest.indexOf(a), 1);
      rest.splice(rest.indexOf(b), 1);
      choices.push([10 * a + b, 10 * b + a, 11 * rest[0]]);
    }
  const solutions: number[][] = [];
  const misplaced: string[] = [];
  const cases = choices.map((rest, i) => {
    const hidden = [...required, ...rest].sort((x, y) => x - y);
    const all = [...visible, ...hidden];
    const label =
      i === 0
        ? "세 수의 십의 자리와 일의 자리가 각각 같으면"
        : `$${rest[0]}$와 $${rest[1]}$를 짝지으면`;
    const rowList = stems.map((s) =>
      all
        .filter((x) => Math.floor(x / 10) === s)
        .map((x) => x % 10)
        .sort((x, y) => x - y),
    );
    const intro = `${label} 남은 세 수는 ${list(rest)}이다.`;
    for (const [k, line] of lines.entries()) {
      const j = line.findIndex(
        (digit, j) => digit !== "□" && Number(digit) !== rowList[k][j],
      );
      if (j >= 0) {
        misplaced.push(
          `${pairs([hidden])}를 넣으면 줄기 $${stems[k]}$의 $${j + 1}$번째 잎이 $${line[j]}$에서 $${rowList[k][j]}$로 바뀌는데도 허용했다.`,
        );
        return `${intro} 줄기 $${stems[k]}$의 잎을 크기순으로 적으면 ${list(rowList[k])}이다. $${j + 1}$번째 잎이 $${rowList[k][j]}$가 되어 보이는 숫자 $${line[j]}$와 다르므로 불가능하다.`;
      }
    }
    solutions.push(hidden);
    return `${intro} 줄기별로 잎을 정리하면 위에서부터 ${pairs(rowList)}이다. 보이는 잎의 자리까지 모두 맞으므로 이 경우는 가능하다.`;
  });
  const measures = solutions.map((row) => {
    const label = pairs([row]);
    if (goal === "different") {
      const unique = [...new Set(row)];
      return {
        value: unique.length,
        text: `${label}에서 같은 수를 한 번만 세면 ${list(unique)}이므로 서로 다른 수는 $${unique.length}$종류이다.`,
      };
    }
    if (goal === "extremes")
      return {
        value: row[4] - row[0],
        text: `${label}에서 양 끝의 차는 $${row[4]}-${row[0]}=${row[4] - row[0]}$이다.`,
      };
    const equal = row.filter((x) => x % 11 === 0);
    return {
      value: equal.length,
      text: `${label}에서 두 자리의 숫자가 같은 수는 ${list(equal)}로 $${equal.length}$개이다.`,
    };
  });
  const values = measures.map((x) => x.value);
  const best = goal === "same" ? Math.min(...values) : Math.max(...values);
  const winners = solutions.filter(
    (_, i) => goal === "all" || values[i] === best,
  );
  const answer = pairs(
    requireList(winners).sort(
      (x, y) => Number(x.join("")) - Number(y.join("")),
    ),
  );
  const sample = winners[0],
    missing = required[0],
    opposite = (missing % 10) * 10 + Math.floor(missing / 10);
  const completed = [...shown, ...sample];
  if (remove) completed.splice(completed.indexOf(remove), 1);
  const origin = add
    ? `그림의 자료에 $${add}$ 하나를 더한 자료`
    : remove
      ? `그림에서 가려진 수 중 $${remove}$ 하나를 뺀 자료`
      : "그림의 자료";
  const preparation = add
    ? `비교할 때에는 보이는 수에 $${add}$ 하나를 더해 센다. 새로 더한 한 개는 그림 밖의 수이므로 네모 다섯 개는 여전히 모두 채워야 한다.`
    : remove
      ? `가려진 다섯 수 중 하나가 $${remove}$이므로 줄기 $${Math.floor(remove / 10)}$의 네모 하나에는 잎 $${remove % 10}$이 들어간다. 비교할 때에는 이 수 하나를 빼므로 나머지 네 수를 정해야 한다.`
      : "가려진 다섯 수와 그림에 보이는 수를 모두 비교한다.";
  const select =
    goal === "all"
      ? []
      : [
          ...measures.map((m) => m.text),
          `따라서 ${goal === "same" ? "같은 숫자가 두 자리에 있는 수는 적어도" : goal === "different" ? "서로 다른 수는 많아도" : "가장 큰 수와 가장 작은 수의 차는 커도"} $${best}$${goal === "extremes" ? "" : goal === "same" ? "개" : "종류"}이다. 이 값을 얻는 묶음만 남긴다.`,
        ];
  const checks = stems.flatMap((a) =>
    stems
      .filter((b) => a < b)
      .map((b) => {
        const x = a * 10 + b,
          y = b * 10 + a;
        const k = completed.filter((v) => v === x).length;
        return `$${x}$와 $${y}$가 각각 $${k}$개`;
      }),
  );
  return {
    parameters: { firstStem, leaves, goal, ...(edit ?? {}) },
    branch: add
      ? "추가한 수의 짝을 복원"
      : remove
        ? "가려진 한 수를 보류하고 복원"
        : "전체에서 어긋난 개수를 복원",
    figureSpec: leafTable(firstStem, leaves),
    content: `두 자리 자연수의 줄기와 잎 그림에서 네모 다섯 개가 잎을 하나씩 가렸다. 잎은 일의 자리 숫자이고, 잎이 가려진 두 자리 수를 가려진 수라고 한다. ${origin}에서는 모든 수의 십의 자리와 일의 자리를 바꾸어도 각 수의 개수가 바뀌지 않는다.\n\n${goals[goal]} 가능한 묶음을 각각 작은 수부터 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `${preparation} 비교할 자료의 줄기는 ${list(stems)}이다. 잎이 이 밖의 숫자이면 자리를 바꾼 수가 다른 줄기에 놓이거나 한 자리 수가 되어 개수가 달라진다. 따라서 비교할 때 쓰는 잎도 이 세 숫자 중 하나이다.`,
      `두 자리가 다른 수는 서로 뒤집은 수끼리 같은 횟수만큼 있어야 한다. 한쪽이 많으면 뒤집었을 때 그 수의 개수가 달라지기 때문이다. 두 자리가 같은 수는 그대로 남는다.`,
      `먼저 비교할 수는 ${list(shown)}이다. ${balances.join(" ")} ${remove ? `빼 두었던 $${remove}$까지 포함하면` : "따라서"} 가려진 다섯 수 중에는 ${list(required)}가 반드시 있어야 한다.`,
      `위에서부터 각 줄에서 더 채울 잎의 수는 ${holes.map((n, i) => `$${n}-${used[i]}=${left[i]}$개`).join(", ")}이다. 따라서 $${left.join("+")}=3$개가 남고 그 줄기는 ${list(open)}이다.`,
      `비교할 자료에서 지금까지 정한 수만으로도 뒤집은 수끼리 개수가 같다. 남은 세 수 중 두 자리가 다른 수가 있으면 그 짝도 넣어야 한다. 이런 두 쌍을 넣으려면 $2\\times2=4$개가 필요하므로 한 쌍까지만 가능하다.`,
      `한 쌍을 넣으려면 서로 다른 두 줄에 빈자리가 하나씩 필요하다. ${available.length === 3 ? "세 줄 중 한 줄을 남기고 다른 두 줄을 짝지으므로 세 가지이다." : `빈자리가 남은 줄은 $${available[0]}$와 $${available[1]}$뿐이므로 이 두 줄을 짝짓는 한 가지뿐이다.`} 짝을 넣지 않은 자리에는 줄기와 같은 숫자를 잎으로 써야 한다.`,
      ...cases,
      ...select,
      `실제로 가려진 다섯 수가 ${pairs([sample])}이면 ${add ? `$${add}$ 하나를 더한 뒤` : remove ? `$${remove}$ 하나를 뺀 뒤` : "전체 자료에서"} ${checks.join(", ")}이다. 두 자리의 숫자가 같은 수는 그대로이므로 자리를 바꾸어도 개수가 같다. ${winners.length > 1 ? "다른 가능한 묶음도 서로 뒤집은 수를 같은 개수씩 넣었으므로 이 조건을 만족한다. " : ""}따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 자리를 바꾼 뒤에도 줄기가 ${list(stems)}뿐이어야 하고 서로 뒤집은 수의 개수가 같아야 함을 보였다.`,
        `비교할 자료에 $${opposite}$가 있으므로 두 자리를 바꾼 $${missing}$도 있어야 함을 밝혔다.`,
        `${list(stems)}을 줄과 열의 이름으로 쓴 표에 도수를 적고 $${opposite}$와 $${missing}$처럼 자리가 바뀐 두 칸의 도수가 같아야 함을 밝혔다.`,
        `$${firstStem * 10}$을 넣으면 뒤집은 수 $${firstStem}$이 한 자리 수가 되는데도 가능한 값으로 포함했다.`,
      ),
      mark(
        `필요한 수 ${list(required)}를 먼저 확보하고 남은 줄기 ${list(open)}에서 가능한 짝을 빠짐없이 구했다.`,
        `가려진 수에 $${required[0]}$가 들어가야 함을 찾았다.`,
        `각 줄의 가려진 잎 ${list(holes)}개 중 두 자리가 같은 수를 먼저 정하고 남은 자리에 짝을 채우는 모든 방법을 조사했다.`,
        `비교할 자료에서 $${opposite}$보다 $${missing}$이 $${count(opposite) - count(missing)}$개 부족한데도 양쪽에 한 개씩만 더 넣어 개수를 맞추었다고 보았다.`,
      ),
      mark(
        `각 후보의 잎을 정렬하여 보이는 자리와 어긋나는 경우를 제외하고 ${goal === "all" ? "모든 묶음" : `조건에 맞는 값 $${best}$을 얻는 묶음`} ${answer}을 검산했다.`,
        `${pairs([sample])}의 수를 모두 넣어 한 줄의 잎을 확인했다.`,
        `그림에 보이는 ${list(visible)}을 기준으로 각 네모에 들어갈 숫자를 정하고, ${origin}에서 자리를 바꾸기 전과 후의 수를 하나씩 대조했다.`,
        requireList(misplaced)[0],
      ),
    ],
  };
}

export const reversedLeaves = advanced({
  id: "reasoning-m1-statistics-reversed-leaves",
  section: "줄기와 잎 그림",
  title: "다시 그려도 같은 줄기와 잎 그림",
  insight:
    "십의 자리와 일의 자리가 바뀔 때 두 기록의 횟수가 같아야 한다. 먼저 필요한 잎을 배정하고 나머지 자리를 모두 분류한 뒤 원래 잎의 순서까지 검증해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [, a, b, condition] = read(
      content,
      undefined,
      /^두 자리 자연수의 줄기와 잎 그림에서 네모 다섯 개가 잎을 하나씩 가렸다\. 잎은 일의 자리 숫자이고, 잎이 가려진 두 자리 수를 가려진 수라고 한다\. (그림의 자료에 \$([1-9]\d)\$ 하나를 더한 자료|그림에서 가려진 수 중 \$([1-9]\d)\$ 하나를 뺀 자료|그림의 자료)에서는 모든 수의 십의 자리와 일의 자리를 바꾸어도 각 수의 개수가 바뀌지 않는다\.\n\n(.+) 가능한 묶음을 각각 작은 수부터 모두 쓰고 그 이유를 설명하시오\.$/,
    );
    const add = Number(a ?? 0),
      remove = Number(b ?? 0);
    const goal = (Object.keys(goals) as Goal[]).find(
      (k) => goals[k] === condition,
    );
    if (!goal) throw Error("가려진 수를 고르는 조건이 다릅니다.");
    const rows = readLeaves(figure);
    const entries = rows.flatMap(({ stem, digits }) =>
      digits.map((digit) => ({ stem, digit })),
    );
    if (entries.filter((x) => x.digit === null).length !== 5)
      throw Error("가려진 잎의 개수가 다릅니다.");
    const all: number[] = [],
      hidden: number[] = [],
      answers: number[][] = [];
    const digits = new Set(rows.map((row) => row.stem));
    if (add) digits.add(Math.floor(add / 10));
    if (remove) digits.add(remove % 10);
    // Generate the records in print order and literally reverse every
    // decimal string, without first forcing or partitioning missing pairs.
    function visit(i: number) {
      if (i === entries.length) {
        if (remove && !hidden.includes(remove)) return;
        const comparison = all.slice();
        if (add) comparison.push(add);
        if (remove) comparison.splice(comparison.indexOf(remove), 1);
        comparison.sort((x, y) => x - y);
        const turned = comparison
          .map((v) => Number(String(v).split("").reverse().join("")))
          .sort((a, b) => a - b);
        if (turned.every((v, j) => v === comparison[j]))
          answers.push([...hidden]);
        return;
      }
      const { stem, digit } = entries[i];
      for (const leaf of digit === null ? digits : [digit]) {
        const n = 10 * stem + leaf;
        if (i && all[i - 1] > n) continue;
        all.push(n);
        if (digit === null) hidden.push(n);
        visit(i + 1);
        if (digit === null) hidden.pop();
        all.pop();
      }
    }
    visit(0);
    if (goal === "all") return pairs(requireList(answers));
    const score = (row: number[]) => {
      if (goal === "different")
        return row.filter((x, i) => !i || x !== row[i - 1]).length;
      if (goal === "extremes") return Math.max(...row) - Math.min(...row);
      return row.filter((x) => Math.floor(x / 10) !== x % 10).length;
    };
    const limit = Math.max(...requireList(answers).map(score));
    return pairs(answers.filter((row) => score(row) === limit));
  },
});
