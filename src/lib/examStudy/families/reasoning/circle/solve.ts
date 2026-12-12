// Only the printed question enters these checks. All positions are clockwise
// central angles from A. No drawing, authoring parameters or solution tables.
function readAngles(content: string, pattern: RegExp): number[] {
  const match = pattern.exec(content.trim().replace(/\s+/gu, " "));
  if (!match) throw new Error("원 위의 순서, 조건 또는 묻는 각을 확인하세요.");
  const angles = match.slice(1).map(Number);
  if (angles[0] + angles[1] >= 180)
    throw new Error("삼각형 ABC가 성립하지 않습니다.");
  return angles;
}

// A chord is perpendicular to the bisector of its two radii. Only the
// direction of the line, modulo 180°, matters, including for a diameter.
function chordDirection(start: number, end: number): number {
  return (start + end) / 2 + 90;
}

export function solveFeet(content: string): string {
  const [abc, acb, acute] = readAngles(
    content,
    /^한 원 위에 서로 다른 네 점 A, B, P, C가 시계 방향으로 이 순서로 놓여 있다\. ∠ABC=([1-9]\d{0,2})°, ∠ACB=([1-9]\d{0,2})°이다\. P에서 직선 AB, AC에 내린 수선의 발을 각각 D, E라 하고, 두 직선 AP, BC의 교점을 X라 하자\. 두 직선 DE, BC가 이루는 예각이 ([1-9]\d?)°일 때, ∠AXB의 크기를 구하고 그 값이 하나로 정해지는 이유를 설명하시오\.$/u,
  );
  if (acute >= 90) throw new Error("두 직선이 이루는 예각이 아닙니다.");
  const b = 2 * acb;
  const c = 360 - 2 * abc;
  const answers = new Set<number>();

  // Reflect P across AB and AC to M and N. D,E are the midpoints of PM,PN,
  // hence DE ∥ MN. On the circle centred at A through P,M,N the two radii
  // to M,N turn by -p/2 as P moves. The other directions are integral, so
  // an integral acute angle forces integral p (even p, in fact).
  for (let p = b + 1; p < c; p++) {
    const ap = chordDirection(0, p);
    const am = 2 * chordDirection(0, b) - ap;
    const an = 2 * chordDirection(0, c) - ap;
    const gap = Math.abs(chordDirection(am, an) - chordDirection(b, c)) % 180;
    if (Math.min(gap, 180 - gap) === acute) {
      // Intersecting chords intercept the disjoint arcs AB and PC.
      answers.add((b + c - p) / 2);
    }
  }
  if (answers.size !== 1) throw new Error("∠AXB가 하나로 정해지지 않습니다.");
  return `${[...answers][0]}°`;
}

// Units of 1/3 degree. Equal chords have equal minor arcs.
const turn = 1080;
function minorArc(a: number, b: number): number {
  const gap = Math.abs(a - b);
  return Math.min(gap, turn - gap);
}

function isIsosceles(vertex: number, p: number, q: number): boolean {
  return (
    new Set([minorArc(vertex, p), minorArc(vertex, q), minorArc(p, q)]).size < 3
  );
}

export function solveParallel(content: string): string {
  const [acb, abc] = readAngles(
    content,
    /^한 원 위에 서로 다른 다섯 점 A, B, C, P, Q가 있다\. A에서 출발하여 원을 시계 방향으로 한 바퀴 돌면 B를 C보다 먼저, P를 Q보다 먼저 만난다\. ∠ACB=([1-9]\d{0,2})°, ∠ABC=([1-9]\d{0,2})°이다\. 현 PQ는 점 A에서의 접선과 평행하고 현 BC와 원 안에서 만난다\. 두 삼각형 BPQ, CPQ 중 적어도 하나가 이등변삼각형일 때, ∠PBC의 크기로 가능한 값을 모두 구하고 그 값들만 가능한 이유를 설명하시오\.$/u,
  );
  if (acb === 90 || abc === 90)
    throw new Error("지름의 반대쪽 끝점에서는 가능한 각이 무수히 많습니다.");
  const b = 6 * acb;
  const c = turn - 6 * abc;
  const answers = new Set<number>();

  // Parallelism gives q = -p modulo one turn. Neither B nor C lies on
  // the symmetry axis. Thus in an isosceles triangle with third vertex V,
  // VP=PQ or VQ=PQ. Equal successive chords give 3p ≡ ±V modulo a turn.
  // As V is an integer number of degrees, this grid omits no placement.
  for (let p = 1; p < turn / 2; p++) {
    const q = turn - p;
    if (p === b || p === c || q === b || q === c) continue;
    if ((b < p && p < c) === (b < q && q < c)) continue;
    if (!isIsosceles(b, p, q) && !isIsosceles(c, p, q)) continue;
    // Half the arc PC avoiding B, still in thirds of a degree.
    const arc = p < b ? turn - c + p : c - p;
    answers.add(arc / 2);
  }
  if (!answers.size) throw new Error("조건을 만족하는 현 PQ가 없습니다.");
  return [...answers]
    .sort((a, b) => a - b)
    .map((n) => (n % 3 === 0 ? `${n / 3}°` : `${n}/3°`))
    .join(", ");
}
