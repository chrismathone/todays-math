import type { ReasoningFamily } from "../types";
import { only, read } from "./shared";

// No input here other than the printed text. In particular, replay the
// entire strip, fill an album from individual photos, and pay turn by turn.
export const solveRibbon: ReasoningFamily["solve"] = (content, figure) => {
  const [marks, length, first, last] = read(
    content,
    figure,
    /^한 칸에 무늬 하나씩, 왼쪽부터 ‘([별달해](?:·[별달해]){1,8})’ 순서가 계속 반복되는 긴 띠가 있습니다\. 중간에서 연달아 \$([1-9]\d)\$칸을 잘라 방향을 그대로 두었습니다\. 맨 왼쪽은 ([별달해]) 무늬, 맨 오른쪽은 ([별달해]) 무늬입니다\. 잘라 낸 띠의 별 무늬는 모두 몇 개인지, 두 끝을 어떻게 이용했는지 설명하며 구하세요\.$/,
  );
  const motif = marks.split("·");
  const answers = new Set<number>();
  for (let start = 0; start < motif.length; start++) {
    const strip = Array.from(
      { length: +length },
      (_, i) => motif[(start + i) % motif.length],
    );
    if (strip[0] === first && strip.at(-1) === last)
      answers.add(strip.filter((mark) => mark === "별").length);
  }
  return `$${only([...answers])}$개`;
};

export const solveUnfinished: ReasoningFamily["solve"] = (content, figure) => {
  const [total, list, rule, claimed] = read(
    content,
    figure,
    /^\$([1-9]\d)\$(?:을|를) 나눈 기록을 만듭니다\. 나누는 수, 몫, 나머지 자리에 (\$[1-9]\$(?:, \$[1-9]\$){2,8}) 중 하나씩을 씁니다\. (같은 숫자를 여러 번 써도 됩니다|한 기록 안에서는 같은 숫자를 두 번 쓸 수 없습니다)\. 유나는 “나누는 수와 몫을 곱한 값에 나머지를 더해 \$([1-9]\d)\$(?:이|가) 되면 언제나 바른 기록이야\.”라고 했습니다\. 유나의 확인을 통과해도 틀린 기록을 모두 찾아 위 세 자리 순서로 쓰고 그 까닭을 설명하세요\.$/,
  );
  const values = list
    .match(/\d/g)!
    .map(Number)
    .sort((a, b) => a - b);
  if (total !== claimed || new Set(values).size !== values.length)
    throw new Error("처음 수나 숫자 목록이 잘못되었습니다.");
  const records: string[] = [];
  for (const d of values)
    for (const q of values)
      for (const r of values) {
        if (rule.startsWith("한 기록") && new Set([d, q, r]).size < 3) continue;
        if (d * q + r === +total && Math.floor(+total / d) !== q)
          records.push(`$(${d}, ${q}, ${r})$`);
      }
  if (!records.length) throw new Error("틀린 기록이 없습니다.");
  return records.join(", ");
};

export const solveAlbum: ReasoningFamily["solve"] = (content, figure) => {
  const [width, depth, pages, clue, number, unit] = read(
    content,
    figure,
    /^사진을 \$([2-9])\$장씩 모아 한 줄을 만들고, 완성한 줄을 \$([2-9])\$줄씩 모아 한 쪽을 만듭니다\. 줄을 최대한 많이 만든 뒤 그 줄로 채울 수 있는 쪽은 모두 \$([1-9])\$쪽입니다\. 쪽으로 묶지 못한 줄 수와 줄로 묶지 못한 낱장 수를 살펴보니 두 수(의 합은|의 차는|의 곱은| 중 큰 수는 작은 수의) \$([1-9]\d?)\$(배?)입니다\. 처음 사진 수로 가능한 것을 모두 구하고 빠짐없이 찾은 까닭을 설명하세요\.$/,
  );
  if (clue.startsWith(" 중") !== Boolean(unit))
    throw new Error("두 수의 관계를 확인하세요.");
  let sheets = 0,
    rows = 0,
    loose = 0;
  const answers: string[] = [];
  for (let photos = 1; sheets <= +pages; photos++) {
    loose++;
    if (loose === +width) {
      rows++;
      loose = 0;
    }
    if (rows === +depth) {
      sheets++;
      rows = 0;
    }
    if (sheets !== +pages) continue;
    const matches = unit
      ? rows !== loose &&
        Math.min(rows, loose) * Number(number) === Math.max(rows, loose)
      : (clue === "의 합은"
          ? rows + loose
          : clue === "의 차는"
            ? Math.abs(rows - loose)
            : rows * loose) === +number;
    if (matches) answers.push(`$${photos}$장`);
  }
  if (!answers.length) throw new Error("가능한 사진 수가 없습니다.");
  return answers.join(", ");
};

export const solveExchange: ReasoningFamily["solve"] = (content, figure) => {
  const [fee, back, owned, a, b, c, d, amount, goal] = read(
    content,
    figure,
    /^놀이를 한 번 할 때마다 교환권 \$([2-9])\$장을 먼저 내고, 놀이가 끝나면 \$([1-9])\$장을 돌려받습니다\. 내 교환권은 \$([1-9]\d)\$장입니다\. 가, 나, 다, 라 봉투에는 차례로 교환권 \$([1-9])\$장, \$([1-9])\$장, \$([1-9])\$장, \$([1-9])\$장이 있습니다\. 시작 전에 봉투 (하나|두 개)를 골라 그 안의 교환권을 모두 빌리고, 놀이를 모두 마친 뒤 빌린 장수만큼 갚습니다\. 놀이를 가장 많이 하면 몇 번인지 구하고, 이때 고를 수 있는 (봉투를|두 봉투의 짝을) 모두 찾아 이유를 설명하세요\.$/,
  );
  const count = amount === "하나" ? 1 : 2;
  if (+back >= +fee || (count === 1) !== (goal === "봉투를"))
    throw new Error("놀이 규칙을 확인하세요.");
  const tickets = [a, b, c, d].map(Number);
  const moves = [];
  for (let mask = 1; mask < 16; mask++) {
    const ids = [0, 1, 2, 3].filter((i) => mask & (1 << i));
    if (ids.length !== count) continue;
    const loan = ids.reduce((sum, id) => sum + tickets[id], 0);
    let hand = Number(owned) + loan,
      turns = 0;
    while (hand >= +fee) {
      hand -= +fee;
      hand += +back;
      if (hand < loan) break;
      turns++;
    }
    moves.push({ name: ids.map((i) => "가나다라"[i]).join("·"), turns });
  }
  const best = Math.max(...moves.map((m) => m.turns));
  const names = moves
    .filter((m) => m.turns === best)
    .map((m) => m.name)
    .sort();
  return `최대 $${best}$번, ${names.join(", ")}`;
};

export const solveSignals: ReasoningFamily["solve"] = (content, figure) => {
  const [list, inputs, rule] = read(
    content,
    figure,
    /^나눗셈 상자는 넣은 수를 항상 (\$[2-9]\$(?:, \$[2-9]\$){3}) 중 같은 한 수로 나눕니다\. 나누어떨어지면 ‘딱’, 나머지가 있으면 ‘남음’만 표시합니다\. 넣을 수 있는 수는 (\$[1-9]\d\$(?:, \$[1-9]\d\$){3,4})입니다\. (첫 표시를 보고 다음 수를 골라도 됩니다\. 두 번 만에 나누는 수를 꼭 알아내는 방법을 처음 수, 첫 표시가 ‘딱’일 때 넣을 수, ‘남음’일 때 넣을 수 순서로 모두 쓰고 이유를 설명하세요|두 수를 미리 골라 작은 수부터 넣습니다\. 두 표시로 나누는 수를 꼭 알아낼 수 있는 두 수의 짝을 모두 쓰고 이유를 설명하세요)\.$/,
  );
  const ds = list.match(/\d+/g)!.map(Number);
  const values = inputs
    .match(/\d+/g)!
    .map(Number)
    .sort((a, b) => a - b);
  if (ds.length !== new Set(ds).size || values.length !== new Set(values).size)
    throw new Error("수가 겹칩니다.");
  const adaptive = rule.startsWith("첫");
  const answers = [];
  // Directly execute all precommitted pairs or decision trees, including
  // those which fail to distinguish even one pair of possible divisors.
  for (const a of values)
    for (const b of values)
      for (const c of adaptive ? values : [b]) {
        if (!adaptive && a >= b) continue;
        const outcomes = ds.map((d) => {
          const exact = a % d === 0;
          return [exact, (exact ? b : c) % d === 0].join(",");
        });
        if (new Set(outcomes).size === ds.length)
          answers.push(`$(${(adaptive ? [a, b, c] : [a, b]).join(", ")})$`);
      }
  if (!answers.length) throw new Error("두 번으로는 구별할 수 없습니다.");
  return answers.join(", ");
};

export const solveTorn: ReasoningFamily["solve"] = (content, figure) => {
  const entry = String.raw`\$(?:\\square|[1-9]\d?)\\cdots (?:\\square|\d)\$`;
  const [list] = read(
    content,
    figure,
    new RegExp(
      String.raw`^위에서부터 \$1\$씩 커지는 수를 모두 같은 수로 나누어 한 줄에 한 번씩 몫과 나머지를 적었습니다\. 나누어떨어져도 나머지 자리에 \$0\$을 썼습니다\. 첫 줄과 끝 줄은 그대로 두고 중간 한 줄을 잘라 냈습니다\. 남은 줄은 위에서부터 (${entry}(?:, ${entry}){3,5})입니다\. \$\\square\$는 가려진 자리이며 안의 수는 서로 다를 수 있습니다\. 나누는 수와 잘라 낸 줄의 기록을 짝지어 가능한 경우를 모두 구하고 그 까닭을 설명하세요\.$`,
    ),
  );
  const visible = list.split(", ").map((token) =>
    token
      .slice(1, -1)
      .split("\\cdots ")
      .map((s) => (s === "\\square" ? null : Number(s))),
  );
  const qs = visible.flatMap(([q]) => (q === null ? [] : [q])),
    rs = visible.flatMap(([, r]) => (r === null ? [] : [r]));
  if (
    qs.length !== 1 ||
    rs.length !== 2 ||
    rs[0] <= rs[1] ||
    visible.some(([q, r]) => q !== null && r !== null)
  )
    throw new Error("줄에 표시된 몫과 나머지를 확인하세요.");
  const answers = [];
  // A remainder drops inside the strip. Even if the whole strip lay
  // between the two visible remainders, a larger divisor could not wrap.
  for (let d = 1; d <= rs[0] + visible.length; d++) {
    const missing = new Set<number>();
    // Enumerate original number strips, strike out an internal line
    // and compare every surviving field with its printed value.
    for (let start = 0; start < (qs[0] + 1) * d; start++) {
      for (let cut = 1; cut < visible.length; cut++) {
        if (
          visible.every(([q, r], i) => {
            const n = start + i + Number(i >= cut);
            return (
              (q === null || Math.floor(n / d) === q) &&
              (r === null || n % d === r)
            );
          })
        )
          missing.add(start + cut);
      }
    }
    if (missing.size) {
      const values = [...missing]
        .sort((a, b) => a - b)
        .map((n) => `$${Math.floor(n / d)}\\cdots ${n % d}$`);
      answers.push(`나누는 수가 $${d}$일 때 ${values.join(", ")}`);
    }
  }
  if (!answers.length) throw new Error("가능한 기록이 없습니다.");
  return answers.join(" / ");
};
