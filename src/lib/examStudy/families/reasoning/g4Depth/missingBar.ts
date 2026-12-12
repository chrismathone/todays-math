import type { ReasoningCase, ReasoningFamily } from "../types";
import { nonempty, read, times } from "./shared";

type TransferClue =
  "changesA" | "changesB" | "changesC" | "notFromC" | "notToC" | null;
type Graphs = readonly [
  full: readonly [number, number, number],
  partial: readonly [number, number],
  books: number,
  fullFirst: boolean,
  clue: TransferClue,
];

const observations: readonly Graphs[] = [
  [[6, 8, 10], [3, 7], 18, true, null],
  [[2, 7, 9], [3, 8], 10, true, "changesA"],
  [[7, 3, 11], [6, 2], 12, true, "changesB"],
  [[2, 4, 3], [4, 6], 4, true, "changesC"],
  [[4, 2, 10], [5, 3], 4, true, "notFromC"],
  [[3, 2, 5], [4, 5], 21, true, "notToC"],
  [[6, 4, 10], [7, 6], 8, false, null],
  [[4, 5, 9], [6, 7], 4, false, "changesA"],
  [[4, 6, 5], [6, 8], 12, false, "changesB"],
  [[3, 2, 5], [2, 4], 8, false, "changesC"],
  [[2, 3, 4], [6, 7], 8, false, "notFromC"],
  [[3, 4, 7], [4, 2], 30, false, "notToC"],
];
const detail = {
  changesA: "가 반의 책 수는 달라졌습니다.",
  changesB: "나 반의 책 수는 달라졌습니다.",
  changesC: "다 반의 책 수는 달라졌습니다.",
  notFromC: "다 반에서 책을 꺼내지는 않았습니다.",
  notToC: "다 반에 책을 더 넣지는 않았습니다.",
};
const groups = ["가 반", "나 반", "다 반"];
const format = ([u, v, h]: number[]) => `$(${u}, ${v}, ${h})$`;

function make([full, partial, books, fullFirst, clue]: Graphs): ReasoningCase {
  const [a, b, c] = full,
    [d, e] = partial;
  const complete = fullFirst ? "옮기기 전" : "옮긴 뒤",
    erased = fullFirst ? "옮긴 뒤" : "옮기기 전";
  const work: string[] = [];
  const answers: number[][] = [];
  const visible = [0, 1, 2];
  const constraints =
    clue === "changesA"
      ? 0
      : clue === "changesB"
        ? 1
        : clue === "changesC"
          ? 2
          : -1;
  const clues =
    constraints >= 0
      ? `${groups[constraints]}의 책 수는 달라졌으므로 그대로인 반은 ${visible
          .filter((i) => i !== constraints)
          .map((i) => groups[i])
          .join(" 또는 ")}이다.`
      : "어느 반이 그대로인지 세 가지를 모두 살핀다.";
  const finish: string[] = [];
  const hints: string[] = [];
  let badGrid = "";
  for (const fixed of visible) {
    if (fixed === constraints) continue;
    const refFull = fixed === 2 ? a + b : full[fixed],
      refOther = fixed === 2 ? d + e : partial[fixed];
    const changing = fixed === 0 ? 1 : 0;
    const x = full[changing],
      y = partial[changing];
    const completeUnits = refOther * x,
      convertedUnits = refFull * y;
    const cells = Math.abs(completeUnits - convertedUnits);
    const amount = books * refOther;
    const u = amount / cells,
      v = (u * refFull) / refOther;
    if (!Number.isInteger(u) || !Number.isInteger(v))
      throw new Error("눈금 한 칸의 크기를 확인하세요.");
    const unchanged =
      fixed === 2
        ? `다 반이 그대로라면 가 반과 나 반 사이에서 옮겼으므로 두 반의 합이 같다. ${complete}의 $${a}+${b}=${refFull}$칸과 ${erased}의 $${d}+${e}=${refOther}$칸이 같은 양이다.`
        : `${groups[fixed]}이 그대로라면 ${complete}의 ${refFull}칸과 ${erased}의 ${refOther}칸이 같은 양이다.`;
    const equivalence = `${groups[changing]}의 두 막대를 각각 ${refOther}번씩 놓으면 ${complete}의 막대는 ${times(x, refOther)}칸이다. ${erased}의 막대는 ${times(y, refOther)}칸인데, ${refOther}칸씩 ${y}묶음이므로 ${complete}의 ${times(refFull, y)}칸과 같다.`;
    work.push(`${unchanged} ${equivalence}`);
    hints.push(
      `${groups[fixed]}이 그대로일 때 ${complete}의 ${refFull}칸과 ${erased}의 ${refOther}칸`,
    );
    work.push(
      `그 차이는 $${Math.max(completeUnits, convertedUnits)}-${Math.min(completeUnits, convertedUnits)}=${cells}$칸이고 ${times(books, refOther)}권에 해당한다. 따라서 ${complete}의 한 칸은 $${amount}\\div${cells}=${u}$권이다. ${times(refFull, u)}권이 ${erased}의 ${refOther}칸이므로 ${erased}의 한 칸은 $${u * refFull}\\div${refOther}=${v}$권이다.`,
    );
    const diff = refFull * y > refOther * x ? books : -books;
    const changeC = fixed === 2 ? 0 : -diff;
    const cFull = c * u,
      cPartial = cFull + changeC;
    const hidden = `${complete}에 다 반은 ${times(c, u)}권이다. ${erased}에는 ${changeC === 0 ? `그대로 ${cFull}` : `$${cFull}${changeC > 0 ? "+" : "-"}${books}=${cPartial}$`}권이다.`;
    const before = fullFirst ? [a * u, b * u, cFull] : [d * v, e * v, cPartial];
    const after = fullFirst ? [d * v, e * v, cPartial] : [a * u, b * u, cFull];
    const source = before.findIndex((n, i) => n > after[i]);
    const target = before.findIndex((n, i) => n < after[i]);
    if (source < 0 || target < 0 || cPartial < 0)
      throw new Error("책 이동을 확인하세요.");
    const direction = `${groups[source]}에서 ${groups[target]}으로 옮긴 경우이다.`;
    const delta = before[changing] > after[changing] ? "줄었다" : "늘었다";
    const countBefore = fullFirst ? times(x, u) : times(y, v);
    const countAfter = fullFirst ? times(y, v) : times(x, u);
    work.push(
      `${groups[changing]}은 옮기기 전 ${countBefore}권, 옮긴 뒤 ${countAfter}권이다. $${Math.max(x * u, y * v)}-${Math.min(x * u, y * v)}=${books}$권이 ${delta}. ${fixed === 2 ? "다 반은 그대로이므로 나 반의 책 수가 반대로 달라진다." : `${groups[fixed]}은 그대로이므로 다 반의 책은 ${books}권 ${delta === "줄었다" ? "늘었다" : "줄었다"}.`}`,
    );
    if (
      (clue === "notFromC" && source === 2) ||
      (clue === "notToC" && target === 2)
    ) {
      work.push(
        `${hidden} ${direction} 옮긴 방향에 대한 조건과 달라 제외한다.`,
      );
      continue;
    }
    const h = Math.floor(cPartial / v);
    if (h * v !== cPartial) {
      badGrid = `${cPartial}권을 한 칸에 ${v}권씩 나타낼 때`;
      work.push(
        `${hidden} ${times(v, h)}이고 ${times(v, h + 1)}이므로 ${cPartial}권은 ${h}칸과 ${h + 1}칸 사이에 온다. 막대 끝이 눈금에 닿지 않아 제외한다.`,
      );
      continue;
    }
    work.push(
      `${hidden} 지워진 막대는 $${cPartial}\\div${v}=${h}$칸이다. ${direction}`,
    );
    const result = fullFirst ? [u, v, h] : [v, u, h];
    answers.push(result);
    const fullBooks = [a, b, c].map((n) => times(n, u)),
      partialBooks = [d, e, h].map((n) => times(n, v));
    finish.push(
      `${format(result)}에서 옮기기 전 세 반의 책 수는 ${(fullFirst ? fullBooks : partialBooks).join(", ")}권, 옮긴 뒤에는 ${(fullFirst ? partialBooks : fullBooks).join(", ")}권이다. ${groups[source]}에서 $${before[source]}-${after[source]}=${books}$권이 줄고 ${groups[target]}에서 $${after[target]}-${before[target]}=${books}$권이 늘었으며 ${groups[fixed]}은 ${before[fixed]}권으로 같다.`,
    );
  }
  if (!badGrid || !answers.length)
    throw new Error("눈금 조건이 필요하지 않습니다.");
  const answer = answers
    .sort((r, s) => r[0] - s[0] || r[1] - s[1])
    .map(format)
    .join(", ");
  return {
    parameters: { full, partial, books, fullFirst, clue },
    branch:
      clue === null
        ? "all-transfers"
        : constraints >= 0
          ? "known-change"
          : "excluded-direction",
    content: `가, 나, 다 세 반 중 한 반에서 다른 한 반으로 책 ${books}권을 옮겼습니다. ${clue ? detail[clue] + " " : ""}옮기기 전과 옮긴 뒤의 책 수를 각각 막대그래프로 그렸습니다. 막대는 모두 0권부터 시작하고 끝은 눈금에 맞습니다. 한 칸이 나타내는 권수는 자연수이며 그래프마다 다를 수 있습니다. ${complete}의 가, 나, 다 반 막대는 차례로 ${a}칸, ${b}칸, ${c}칸입니다. ${erased}의 가, 나 반 막대는 차례로 ${d}칸, ${e}칸이고 다 반 막대는 지워졌습니다. (옮기기 전 한 칸의 권수, 옮긴 뒤 한 칸의 권수, 지워진 막대의 칸 수)를 이 순서로 가능한 대로 모두 쓰고 까닭을 설명하세요.`,
    answer,
    steps: [
      `한 칸이 나타내는 권수가 다를 수 있으므로 두 그림의 칸 수를 바로 빼면 안 된다. 책을 주고받은 두 반은 각각 ${books}권씩 달라졌고 나머지 한 반은 그대로이다. ${clues}`,
      `책 수가 같은 막대끼리 맞추면 한 그림의 몇 칸을 다른 그림의 몇 칸으로 바꾸어 셀 수 있다. 이때 달라진 막대를 같은 횟수만큼 늘어놓으면 권수의 차이도 그 횟수만큼 커진다.`,
      ...work,
      ...finish,
      `따라서 옮기기 전과 뒤의 눈금 한 칸의 권수, 지워진 막대의 칸 수는 차례로 ${answer}이다.`,
    ],
    methods: [
      {
        full: `그대로인 반이 어디일 수 있는지 빠짐없이 따지고 각 경우에 두 그림에서 같은 책 수를 나타내는 칸을 찾는다.`,
        partial: `${hints[0]}이 같은 양임을 찾는다.`,
        alternative: `옮길 수 있는 방향을 하나씩 적고 가 반과 나 반 중 변하지 않은 수가 없으면 두 반의 합을 기준으로 삼는다.`,
        error: `두 그래프에서 가 반의 칸 수 ${a}과 ${d}만 보고 책이 어느 쪽으로 옮겨졌는지 단정한다.`,
      },
      {
        full: `각 경우 같은 양의 막대를 이용해 한쪽 눈금으로 바꾸어 세고 ${books}권의 변화를 이용해 두 눈금의 값을 구한다.`,
        partial: `${format(answers[0])}의 경우에 옮기기 전 한 칸이 ${answers[0][0]}권임을 구하지만 다른 경우는 확인하지 않는다.`,
        alternative: `변하지 않는 양을 나타낸 칸 수만큼씩 각각 뛰어 세어 처음으로 함께 나오는 수를 찾는다. 이 수를 기준으로 두 눈금을 정하고 옮긴 양이 ${books}권이 되도록 두 눈금을 같은 횟수만큼 늘린다.`,
        error: `막대를 여러 번 놓고도 책 수 차이는 여전히 ${books}권이라고 본다.`,
      },
      {
        full: `${badGrid} 막대 끝이 눈금 사이에 놓임을 보이고 ${answer}에서 이동 전후의 책 수와 방향을 확인한다.`,
        partial: `지워진 막대가 ${answers[0][2]}칸인 경우를 찾지만 눈금에 맞지 않는 경우를 제외하지 못한다.`,
        alternative: `온전한 세 막대의 권수를 합한 뒤 다른 그래프에 남은 두 막대의 권수를 빼서 지워진 막대의 칸 수를 구한다.`,
        error: `${badGrid} 다 채우지 못한 칸을 한 칸으로 세어 포함한다.`,
      },
    ],
  };
}

export const missingBar: ReasoningFamily = {
  id: "reasoning-g4-missing-bar",
  grade: "초4",
  section: "1-5-2 막대그래프 그리기",
  title: "눈금이 다른 두 그래프와 지워진 막대",
  difficulty: "심화상",
  insight:
    "옮기기 전후 책 수가 변하지 않은 반이나 두 반의 합을 기준으로 눈금을 맞춘다. 이동한 권수가 맞아도 지워진 막대의 끝이 눈금에 오지 않을 수 있다.",
  cases: observations.map(make),
  solve(content, figure) {
    const [amount, remark, fullWhen, a, b, c, partialWhen, d, e] = read(
      content,
      figure,
      /^가, 나, 다 세 반 중 한 반에서 다른 한 반으로 책 \$([1-9]\d?)\$권을 옮겼습니다\. (?:(가 반의 책 수는 달라졌습니다|나 반의 책 수는 달라졌습니다|다 반의 책 수는 달라졌습니다|다 반에서 책을 꺼내지는 않았습니다|다 반에 책을 더 넣지는 않았습니다)\. )?옮기기 전과 옮긴 뒤의 책 수를 각각 막대그래프로 그렸습니다\. 막대는 모두 \$0\$권부터 시작하고 끝은 눈금에 맞습니다\. 한 칸이 나타내는 권수는 자연수이며 그래프마다 다를 수 있습니다\. (옮기기 전|옮긴 뒤)의 가, 나, 다 반 막대는 차례로 \$([1-9]\d?)\$칸, \$([1-9]\d?)\$칸, \$([1-9]\d?)\$칸입니다\. (옮기기 전|옮긴 뒤)의 가, 나 반 막대는 차례로 \$([1-9]\d?)\$칸, \$([1-9]\d?)\$칸이고 다 반 막대는 지워졌습니다\. \(옮기기 전 한 칸의 권수, 옮긴 뒤 한 칸의 권수, 지워진 막대의 칸 수\)를 이 순서로 가능한 대로 모두 쓰고 까닭을 설명하세요\.$/,
    );
    if (
      fullWhen === partialWhen ||
      Number(a) * Number(e) === Number(b) * Number(d)
    )
      throw new Error("두 막대의 변화를 확인하세요.");
    const first = fullWhen === "옮기기 전",
      books = Number(amount),
      answers: number[][] = [];
    // Try all real book transfers. Both visible bars change by at most M.
    // Eliminating the partial scale bounds |ae-bd| times the full scale by
    // (d+e)M. The nonzero integer factor is at least 1 in absolute value.
    const limit = (Number(d) + Number(e)) * books;
    for (let from = 0; from < 3; from++)
      for (let to = 0; to < 3; to++) {
        if (
          from === to ||
          (from === 2 && remark?.includes("꺼내")) ||
          (to === 2 && remark?.includes("넣지"))
        )
          continue;
        if (
          remark?.includes("달라졌") &&
          ![from, to].includes(["가", "나", "다"].indexOf(remark[0]))
        )
          continue;
        for (let unit = 1; unit <= limit; unit++) {
          const totals = [a, b, c].map((h) => Number(h) * unit);
          totals[first ? from : to] -= books;
          totals[first ? to : from] += books;
          const other = totals[0] / Number(d);
          if (
            other <= 0 ||
            !Number.isInteger(other) ||
            totals[1] !== Number(e) * other ||
            totals[2] < 0 ||
            totals[2] % other
          )
            continue;
          answers.push([
            first ? unit : other,
            first ? other : unit,
            totals[2] / other,
          ]);
        }
      }
    return nonempty(answers)
      .sort((x, y) => x[0] - y[0] || x[1] - y[1])
      .map(format)
      .join(", ");
  },
};
