/** Read only the complete printed questions. This module imports no case data. */
function read(text: string, form: RegExp) {
  const match = form.exec(text);
  if (!match || match[0] !== text)
    throw new Error("발문의 조건이나 형식이 잘못되었습니다.");
  return match.slice(1);
}

function unique(answers: Set<number>) {
  if (answers.size !== 1) throw new Error("답이 하나로 정해지지 않습니다.");
  return [...answers][0]!;
}

export function solveRecording(content: string) {
  const [am, as, bm, bs, cm, cs, comparison] = read(
    content,
    /^음악회에서 세 곡을 쉬지 않고 이어서 연주했습니다\. 첫째 곡과 둘째 곡을 함께 녹음한 파일은 \$([1-9]?\d)\$분 \$([1-5]?\d)\$초, 둘째 곡과 셋째 곡을 함께 녹음한 파일은 \$([1-9]?\d)\$분 \$([1-5]?\d)\$초입니다\.\n\n세 곡 중 한 곡의 길이는 \$([1-9]?\d)\$분 \$([1-5]?\d)\$초입니다\. 둘째 곡은 (나머지 두 곡보다 길었습니다|나머지 두 곡보다 짧았습니다|다른 두 곡 중 한 곡보다 길고 나머지 한 곡보다 짧았습니다)\. 세 곡을 연주한 시간은 모두 몇 분 몇 초인지 그 까닭과 함께 쓰세요\.$/,
  );
  const opening = +am * 60 + +as,
    closing = +bm * 60 + +bs,
    known = +cm * 60 + +cs;
  const expected = comparison.startsWith("다른")
    ? 1
    : comparison.endsWith("길었습니다")
      ? 2
      : 0;
  const totals = new Set<number>();
  // Try the entire length instead of assigning the known song to a position.
  for (
    let total = Math.max(opening, closing) + 1;
    total < opening + closing;
    total++
  ) {
    const first = total - closing,
      last = total - opening;
    const middle = total - first - last;
    if (
      ![first, middle, last].includes(known) ||
      middle === first ||
      middle === last
    )
      continue;
    const shorter = [first, last].filter((other) => other < middle).length;

    if (shorter === expected) totals.add(total);
  }
  const result = unique(totals);
  return `$${Math.floor(result / 60)}$분 $${result % 60}$초`;
}

function mass(text: string) {
  return Number(read(text, /^\$([1-9]\d{0,2})\\,\\mathrm\{g\}\$$/)[0]);
}

export function solveBalance(content: string) {
  const [list, weight, second, side, amount] = read(
    content,
    /^무게가 각각 ([^가-힣\n]+)인 돌 \$6\$개를 양팔저울의 두 접시에 \$3\$개씩 올렸습니다\. 왼쪽에 (\$[^$]+\$)짜리 추를 더 올리니 수평이 되었습니다\.\n\n추를 내리고 양쪽에서 돌을 한 개씩 골라 서로 바꿨습니다\. 이번에는 (추 없이 수평이 되었습니다|(왼쪽|오른쪽)에 (\$[^$]+\$)짜리 추를 올리니 수평이 되었습니다)\. 바꾼 두 돌의 무게를 g 단위로 짝지어 모두 쓰고, 빠짐없이 찾은 까닭을 설명하세요\.$/,
  );
  const stones = list.split(", ").map(mass);
  if (stones.length !== 6 || new Set(stones).size !== 6)
    throw new Error("여섯 돌의 무게를 확인하세요.");
  const added = mass(weight),
    secondMass = second.startsWith("추 없이") ? 0 : mass(amount);
  const answers = new Map<string, [number, number]>();
  const sum = (group: number[]) => group.reduce((s, n) => s + n, 0);
  // Actually load and exchange the stones. No difference-of-readings shortcut.
  for (let mask = 1; mask < 63; mask++) {
    const left = stones.filter((_, i) => mask & (1 << i));
    if (left.length !== 3) continue;
    const right = stones.filter((stone) => !left.includes(stone));
    if (sum(left) + added !== sum(right)) continue;
    for (const x of left)
      for (const y of right) {
        const l = sum(left.filter((stone) => stone !== x)) + y;
        const r = sum(right.filter((stone) => stone !== y)) + x;
        if (
          l + (side === "왼쪽" ? secondMass : 0) ===
          r + (side === "오른쪽" ? secondMass : 0)
        ) {
          const pair: [number, number] = x < y ? [x, y] : [y, x];
          answers.set(pair.join(","), pair);
        }
      }
  }
  if (!answers.size) throw new Error("수평이 되는 배치가 없습니다.");
  return [...answers.values()]
    .sort(([x, y], [a, b]) => x - a || y - b)
    .map(([x, y]) => `$(${x}, ${y})$`)
    .join(", ");
}

export function solveSplitTriangle(content: string) {
  const [givenB, givenC, target] = read(
    content,
    /^삼각형 \$\\mathrm\{ABC\}\$의 변인 선분 \$\\overline\{\\mathrm\{BC\}\}\$ 위에서 두 끝점 사이에 점 \$\\mathrm\{D\}\$를 찍었습니다\. 선분 \$\\overline\{\\mathrm\{AD\}\}\$로 나눈 두 삼각형 \$\\mathrm\{ABD\}\$, \$\\mathrm\{ACD\}\$는 모두 이등변삼각형입니다\.\n\n각 \$\\mathrm\{ABD\}\$의 크기는 \$([1-9]\d{0,2})\$도이고 각 \$\\mathrm\{ACD\}\$의 크기는 \$([1-9]\d{0,2})\$도입니다\. (각 \$\\mathrm\{BAD\}\$와 각 \$\\mathrm\{DAC\}\$|각 \$\\mathrm\{BDA\}\$와 각 \$\\mathrm\{ADC\}\$|두 작은 삼각형에서 가장 큰 각을 하나씩 골랐습니다\. 고른 두 각)의 크기는 몇 도 차이가 나는지 그 까닭과 함께 쓰세요\.$/,
  );
  // Sweep the split at ㄱ. With integral givens every possible isosceles
  // angle is an integer or a half-integer, including off-bank questions.
  const apex = 180 - Number(givenB) - Number(givenC);
  const answers = new Set<number>();
  for (let a1 = 0.5; a1 < apex; a1 += 0.5) {
    const a2 = apex - a1;
    const d1 = 180 - a1 - Number(givenB),
      d2 = 180 - a2 - Number(givenC);
    if (
      new Set([a1, +givenB, d1]).size === 3 ||
      new Set([a2, +givenC, d2]).size === 3
    )
      continue;
    if (target.startsWith("두 작은")) {
      answers.add(
        Math.abs(Math.max(a1, +givenB, d1) - Math.max(a2, +givenC, d2)),
      );
    } else {
      answers.add(target.includes("{BAD}") ? Math.abs(a1 - a2) : Math.abs(d1 - d2));
    }
  }
  return `$${unique(answers)}$도`;
}

export function solveShapeRows(content: string) {
  const [circles, triangles, observation] = read(
    content,
    /^○ \$([1-9])\$개와 △ \$([1-9])\$개를 한 줄로 늘어놓았습니다\. 한 번 바꿀 때마다 줄에 있는 ○는 모두 ○△로, △는 모두 △○로 동시에 바꿉니다\.\n\n몇 번 바꾸고 나서 서로 이웃한 두 모양이 같은 곳을 세니 \$([1-9]\d?)\$곳이었습니다\. 처음 줄로 가능한 모습을 모두 적고, 빠짐없이 찾은 까닭을 설명하세요\. 왼쪽부터 읽은 순서가 다르면 다른 줄입니다\.$/,
  );
  const answers: string[] = [];
  function visit(row: string, round: number, pointed: number) {
    if (round || pointed) {
      if (round) visit(row + "○", round - 1, pointed);
      if (pointed) visit(row + "△", round, pointed - 1);
      return;
    }
    let current = row;
    // Simulate every starting row literally. After a change, equal neighbours
    // are confined to joins, fewer than the internal unequal pairs. Hence
    // their count strictly increases on every subsequent change.
    for (;;) {
      current = current.replace(/[○△]/g, (s) => (s === "○" ? "○△" : "△○"));
      let equal = 0;
      for (let i = 1; i < current.length; i++)
        if (current[i] === current[i - 1]) equal++;
      if (equal === Number(observation)) answers.push(row);
      if (equal >= Number(observation)) return;
    }
  }
  visit("", Number(circles), Number(triangles));
  if (!answers.length) throw new Error("조건에 맞는 줄이 없습니다.");
  return answers.join(", ");
}
