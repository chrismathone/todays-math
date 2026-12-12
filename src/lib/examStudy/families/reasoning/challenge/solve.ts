// These checks operate only on the printed question. Whitespace can change
// on a page break, but no mathematical clause can disappear or be appended.
function read(text: string, pattern: RegExp): string[] {
  const m = pattern.exec(text.trim().replace(/\s+/gu, " "));
  if (!m) throw new Error("발문의 조건과 묻는 내용을 확인하세요.");
  return m.slice(1);
}

// Decode only notation printed on the geometry questions. A missing
// overline or a change of angle names must not be silently normalised.
function readGeometry(text: string) {
  const token = /\$([^$]+)\$/gu;
  if (text.includes("$$") || /[A-Z∠°$\\/]/u.test(text.replace(token, "")))
    throw new Error("점, 각, 선분의 표기를 확인하세요.");
  return text.replace(token, (_, math: string) => {
    const label = /^\\mathrm\{([A-Z])\}$/u.exec(math);
    if (label) return label[1];
    const line = /^\\overline\{\\mathrm\{([A-Z]{2})\}\}$/u.exec(math);
    if (line) return line[1];
    const angle = /^\\angle \\mathrm\{([A-Z]{3})\}(?:=(\d+)\^\\circ)?$/u.exec(
      math,
    );
    if (angle) return `∠${angle[1]}${angle[2] ? `=${angle[2]}°` : ""}`;
    const degrees = /^(\d+)\^\\circ$/u.exec(math);
    if (degrees) return `${degrees[1]}°`;
    const trig =
      /^(?:\\cos\\angle \\mathrm\{([A-Z]{3})\}=)?\\frac\{(\d+)\}\{(\d+)\}$/u.exec(
        math,
      );
    if (trig) return `${trig[1] ? `cos∠${trig[1]}=` : ""}${trig[2]}/${trig[3]}`;
    throw new Error("발문의 수식과 기호를 확인하세요.");
  });
}

export function solveCyclic(text: string): string {
  const [angle, direction, first, second] = read(
    readGeometry(text),
    /^시계 방향으로 A, B, C, D를 차례로 이은 볼록사각형의 두 대각선이 X에서 만난다\. ∠AXB=([1-9]\d{0,2})°이고 BX가 CX보다 (짧다|길다)\. ∠BAC와 ∠CAD는 ([1-9]\d{0,2})°만큼 차이 나고, ∠ABD와 ∠DBC는 ([1-9]\d{0,2})°만큼 차이 난다\. 네 꼭짓점을 모두 지나는 원을 그릴 수 있다면 ∠ACB는 몇 도가 될 수 있을까\? 가능한 값을 모두 구하고 그 값들만 가능한 이유를 설명하시오\.$/u,
  );
  const t = Number(angle);
  const answers = new Set<number>();
  // Enumerate clockwise central angles. Intersecting chords give AB+CD=2t.
  // BC and DA differ from CD by even integers, so twice CD is even and
  // the one-degree arc grid is exhaustive even for half-degree answers.
  for (let ab = 1; ab < 2 * t; ab++) {
    const cd = 2 * t - ab;
    // The angles opposite BX and CX in BXC see arcs AB and CD.
    if (direction === "짧다" ? ab >= cd : ab <= cd) continue;
    for (let bc = 1; bc < 360 - 2 * t; bc++) {
      const da = 360 - ab - bc - cd;
      if (
        Math.abs(bc - cd) === 2 * Number(first) &&
        Math.abs(da - cd) === 2 * Number(second)
      )
        answers.add(ab / 2);
    }
  }
  if (!answers.size) throw new Error("가능한 내접사각형이 없습니다.");
  return [...answers].map((n) => `${n}°`).join(", ");
}

function reduce(a: number, b: number) {
  let d = Math.abs(a);
  let r = Math.abs(b);
  while (r) [d, r] = [r, d % r];
  return [(Math.sign(b) * a) / d, Math.abs(b) / d];
}

export function solveTower(text: string): string {
  const [distance, cosN, cosD, aN, aD, bN, bD, midpoint, comparison] = read(
    readGeometry(text),
    /^평지에 수직으로 세운 탑의 밑점은 H, 꼭대기는 P이다\. 평지의 두 지점 A, B 사이의 거리는 ([1-9]\d{0,2}) m이고 cos∠BAH=([1-9]\d?)\/([1-9]\d?)이다\. A와 B에서 P를 올려다본 각의 탄젠트값은 각각 ([1-9]\d?)\/([1-9]\d?), ([1-9]\d?)\/([1-9]\d?)이다\. (선분 AB의 중점을 C라 하자|B가 선분 AC의 중점이 되도록 C를 잡자)\. C에서 P를 올려다본 각은 B에서보다 (크다|작다)\. 탑의 높이는 몇 m일까\? 다른 높이는 왜 불가능한지도 설명하시오\.$/u,
  );
  if (+cosN >= +cosD) throw new Error("주어진 코사인값을 확인하세요.");
  // Set r=AH/AB and p/q=BH/AH. Applying Pythagoras after projecting B
  // onto AH gives (1−p²/q²)r² − 2r cos(BAH) + 1 = 0.
  const [p, q] = reduce(+aN * +bD, +aD * +bN);
  const a = (q * q - p * p) * +cosD;
  const b = 2 * q * q * +cosN;
  const c = q * q * +cosD;
  const discriminant = b * b - 4 * a * c;
  const root = Math.sqrt(discriminant);
  if (!Number.isSafeInteger(discriminant) || !Number.isInteger(root))
    throw new Error("관측값에 맞는 유리수 길이가 없습니다.");
  const ratios =
    a === 0
      ? [reduce(c, b)]
      : [reduce(b - root, 2 * a), reduce(b + root, 2 * a)];
  const answers = new Set<string>();
  for (const [n, d] of ratios) {
    if (n <= 0) continue;
    // Median length identity for the midpoint of AB or AC respectively.
    // Compare CH²−BH² after clearing the positive denominators.
    const diff = n * n * (q * q - p * p);
    const base = d * d * q * q;
    const sign = midpoint.startsWith("선분")
      ? 2 * diff - base
      : 2 * base - diff;
    if (comparison === "크다" ? sign >= 0 : sign <= 0) continue;
    const [top, bottom] = reduce(+distance * n * +aN, d * +aD);
    answers.add(bottom === 1 ? `${top} m` : `${top}/${bottom} m`);
  }
  if (answers.size !== 1)
    throw new Error("탑의 높이가 하나로 정해지지 않습니다.");
  return [...answers][0];
}

// Build the runs and count eligible blue partners at every red bead.
// Only a closed bracelet treats the first and last as neighbours.
function countPairs(red: number[], blue: number[], row: boolean): number {
  let beads = "";
  for (let i = 0; i < red.length; i++)
    beads += "R".repeat(red[i]) + "B".repeat(blue[i] ?? 0);
  const blues = blue.reduce((sum, n) => sum + n, 0);
  let pairs = 0;
  for (let i = 0; i < beads.length; i++) {
    if (beads[i] !== "R") continue;
    pairs += blues;
    if ((!row || i > 0) && beads.at(i - 1) === "B") pairs--;
    if ((!row || i + 1 < beads.length) && beads[(i + 1) % beads.length] === "B")
      pairs--;
  }
  return pairs;
}

export function solveBeads(text: string): string {
  const [size, layout, lower, upper, count] = read(
    text,
    /^빨간 구슬과 파란 구슬을 합쳐 ([1-9]\d{0,2})개를 (둥글게 꿰어 팔찌를 만들었다|한 줄로 늘어놓았다\. 맨 앞에는 더 적게 쓴 색의 구슬이 있다)\. 색이 바뀌는 곳마다 나눴더니 모든 무리의 구슬 수가 ([1-9]\d?)개 이상 ([1-9]\d?)개 이하였다\. 서로 이웃하지 않는 빨간 구슬 하나와 파란 구슬 하나를 고르는 방법은 ([1-9]\d{0,5})가지다\. 위치가 다른 구슬은 구별한다\. 더 적게 쓴 색의 구슬은 몇 개일 수 있을까\? 가능한 개수를 모두 구하고 그 개수만 가능한 이유를 설명하시오\.$/u,
  );
  const [total, min, max, target] = [size, lower, upper, count].map(Number);
  const row = layout.startsWith("한 줄");
  if (min > max || total < 3) throw new Error("구슬 수 조건을 확인하세요.");
  // At a fixed run count all partitions of a colour total have the same
  // boundaries. Keep one witness per reachable total, adding one run per
  // colour per layer. No quadratic equation or capacity formula is used.
  let partitions = new Map<number, number[]>([[0, []]]);
  const answers = new Set<number>();
  while (partitions.size) {
    const next = new Map<number, number[]>();
    for (const [sum, runs] of partitions) {
      for (let size = min; size <= max && sum + size < total; size++) {
        if (!next.has(sum + size)) next.set(sum + size, [...runs, size]);
      }
    }
    for (const [red, runs] of next) {
      if (2 * red >= total) continue;
      // Call the smaller colour red and start there. In a row, the
      // final run could be either blue or red. Build and check both.
      for (const options of row ? [next, partitions] : [next]) {
        const blue = options.get(total - red);
        if (blue && countPairs(runs, blue, row) === target) answers.add(red);
      }
    }
    partitions = next;
  }
  if (!answers.size) throw new Error("조건에 맞는 구슬 배열이 없습니다.");
  return [...answers]
    .sort((a, b) => a - b)
    .map((n) => `${n}개`)
    .join(", ");
}
