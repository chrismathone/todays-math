/**
 * 공통수학2 HC20101 ~ HC20104 평면좌표의 순수 함수 — 공식(geom)과 전수 검산(brute)이 서로 맞는지, 겹침 열쇠가
 * 평행이동 · 대칭 · 회전 · 맞바꿈 · 배수를 지우고 다른 것은 가르는지 본다.
 */
import { describe, expect, it } from "vitest";
import {
  argmin1,
  argmin2,
  bisectorFoot,
  equidistantOnGrid,
  equilateralThird,
  fourthVertices,
  incenter,
  medianMeet,
  roots,
} from "@/lib/examStudy/families/high/common2/coord/brute";
import {
  type P,
  centroid,
  d2,
  divide,
  kind,
  mid,
  near,
  same,
  surd,
} from "@/lib/examStudy/families/high/common2/coord/geom";
import { clashes, itemKey, layoutKey, ratio } from "@/lib/examStudy/families/high/common2/coord/key";
import {
  angleInts,
  isoBranch,
  isosceles,
  quadrant,
  ratioPairs,
  rightAt,
  tIntervals,
  weightedOnAxis,
} from "@/lib/examStudy/families/high/common2/coord/pick";

const close = (a: P, b: P) => expect(same(a, b)).toBe(true);

describe("geom", () => {
  it("근호 정리", () => {
    expect(surd(72)).toEqual([6, 2]);
    expect(surd(49)).toEqual([7, 1]);
    expect(surd(0)).toEqual([1, 0]);
  });
  it("삼각형의 모양은 세 변의 제곱으로", () => {
    expect(kind([0, 0], [4, 0], [0, 3])).toMatchObject({ angle: "right", at: 0, isosceles: false });
    expect(kind([0, 0], [2, 0], [1, 5])).toMatchObject({ angle: "acute", isosceles: true });
    expect(kind([0, 0], [6, 0], [1, 1])).toMatchObject({ angle: "obtuse", at: 2 });
    expect(kind([0, 0], [1, 1], [2, 2]).degenerate).toBe(true);
  });
});

describe("brute 는 공식과 다른 길로 같은 답을 낸다", () => {
  it("근 · 중근", () => {
    expect(roots((t) => t * t - 5 * t + 6, -10, 10).map((r) => +r.toFixed(9))).toEqual([2, 3]);
    expect(roots((t) => (t - 1.5) ** 2, -10, 10).map((r) => +r.toFixed(6))).toEqual([1.5]);
    expect(roots((t) => t * t + 1, -10, 10)).toEqual([]);
  });
  it("최소 — 꼭짓점 공식과 같다", () => {
    const [a, b, c] = weightedOnAxis([[1, 2], [5, -3]], "x");
    const f = (t: number) => a * t * t + b * t + c;
    const r = argmin1(f, -20, 20);
    expect(r.at).toBeCloseTo(-b / (2 * a), 6);
    expect(r.value).toBeCloseTo(c - (b * b) / (4 * a), 6);
    const two = argmin2((x, y) => d2([x, 0], [1, 3]) + d2([x, 0], [0, y]) + d2([0, y], [4, 2]), [-10, 10], [-10, 10]);
    expect(two.value).toBeGreaterThan(0);
  });
  it("계수가 다르면 꼭짓점이 중점이 아니다(2-21)", () => {
    const [a, b] = weightedOnAxis([[0, 1], [6, 1]], "x", [1, 2]);
    expect(-b / (2 * a)).toBeCloseTo(4, 9);
  });
  it("정삼각형의 셋째 꼭짓점 — 돌림과 거리 조건이 맞는다", () => {
    for (const c of equilateralThird([1, 2], [5, 4])) {
      expect(near(d2(c, [1, 2]), 20)).toBe(true);
      expect(near(d2(c, [5, 4]), 20)).toBe(true);
    }
  });
  it("세 점에서 같은 거리에 있는 점 — 격자 탐색", () => {
    const [o] = equidistantOnGrid([[0, 0], [6, 0], [0, 4]], 2, 10);
    close(o, [3, 2]);
    // 둔각삼각형이면 밖에 있다
    expect(equidistantOnGrid([[0, 0], [8, 0], [1, 1]], 2, 20)).toHaveLength(1);
  });
  it("평행사변형의 넷째 꼭짓점 — 세 경우", () => {
    const ds = fourthVertices([0, 0], [4, 1], [1, 3], 10);
    const want: P[] = [[-3, 2], [5, 4], [3, -2]];
    expect(ds).toHaveLength(3);
    for (const w of want) expect(ds.some((d) => same(d, w))).toBe(true);
    expect(fourthVertices([0, 0], [4, 1], [1, 3], 10, "ABCD")).toEqual([[-3, 2]]);
  });
  it("무게중심 — 중선의 교점이 평균과 같다", () => {
    close(medianMeet([1, 2], [7, -1], [4, 8]), centroid([1, 2], [7, -1], [4, 8]));
  });
  it("각의 이등분선의 발 — 각으로 찾은 점이 변의 비로 내분한 점과 같다", () => {
    const [A, B, C]: P[] = [[0, 0], [4, 3], [12, -5]];
    const ab = Math.sqrt(d2(A, B));
    const ac = Math.sqrt(d2(A, C));
    close(bisectorFoot(A, B, C), divide(B, C, ab, ac));
  });
  it("내심 — 세 변의 길이를 무게로 한 평균과 같다", () => {
    const [A, B, C]: P[] = [[0, 0], [8, 0], [0, 6]];
    const [a, b, c] = [d2(B, C), d2(A, C), d2(A, B)].map(Math.sqrt);
    const s = a + b + c;
    close(incenter(A, B, C), [(a * A[0] + b * B[0] + c * C[0]) / s, (a * A[1] + b * B[1] + c * C[1]) / s]);
  });
});

describe("pick — 경우가 실제로 갈리는가", () => {
  it("이등변의 세 경우: 일직선 · 겹친 값을 가른다", () => {
    // A(0,0) B(4,0) C(a, 2): AB=AC → a=±√12, BA=BC → a=4±√12, CA=CB → a=2
    const r = isosceles([0, 0], [4, 0], (a) => [a, 2]);
    expect(r.cases.map((k) => k.values.length)).toEqual([2, 2, 1]);
    expect(r.kept).toHaveLength(5);
    expect(isoBranch(r)).toBe("버리는 값 없음");
    // C(a, a): a=0 이면 A 와 같고, 한 줄 위의 값이 나온다
    const s = isosceles([1, 1], [3, 3], (a) => [a, 2 * a - 1]);
    expect(s.degenerate.length + s.merged.length).toBeGreaterThan(0);
  });
  it("직각의 세 경우", () => {
    // C(a, 1): A 에서 a=0 · B 에서 a=4 · C 에서 a²-4a+1=0 의 두 근
    const r = rightAt([0, 0], [4, 0], (a) => [a, 1]);
    expect(r.map((k) => k.values.length)).toEqual([1, 1, 2]);
  });
  it("둔각 · 예각인 정수 a", () => {
    // C(a, 4): a=0 · 6 이면 직각, C 의 각은 늘 예각(a²-6a+16>0)
    const obtuse = angleInts([0, 0], [6, 0], (a) => [a, 4], "obtuse", -20, 20);
    const acute = angleInts([0, 0], [6, 0], (a) => [a, 4], "acute", -20, 20);
    expect(obtuse.length + acute.length).toBe(39);
    expect(acute).toEqual([1, 2, 3, 4, 5]);
  });
  it("내분점이 사분면에 있을 t · 정수 비", () => {
    const [iv] = tIntervals([-2, 5], [6, -3], quadrant(1));
    expect(iv[0]).toBeCloseTo(0.25, 3);
    expect(iv[1]).toBeCloseTo(0.625, 3);
    const pairs = ratioPairs([-2, 5], [6, -3], quadrant(1), 8);
    for (const [m, n] of pairs) {
      const t = m / (m + n);
      expect(t > 0.25 && t < 0.625).toBe(true);
    }
  });
  it("중점은 1:1 내분", () => {
    close(mid([1, 7], [5, -3]), divide([1, 7], [5, -3], 2, 2));
  });
});

describe("겹침 열쇠", () => {
  const tri: P[] = [[1, 2], [5, 3], [2, 7]];
  const g = (pts: P[], ordered = false) => [{ pts, ordered }];
  it("평행이동 · 대칭 · 회전 · 맞바꿈 · 꼭짓점 이름 바꾸기를 지운다", () => {
    const k = layoutKey(g(tri));
    const moved = tri.map(([x, y]) => [x + 7, y - 3] as P);
    const turned = tri.map(([x, y]) => [-y, x] as P);
    const swapped = tri.map(([x, y]) => [y, x] as P);
    const mirrored = tri.map(([x, y]) => [-x, y] as P);
    for (const t of [moved, turned, swapped, mirrored, [tri[2], tri[0], tri[1]]]) expect(layoutKey(g(t))).toBe(k);
  });
  it("모양이 다르면 가른다", () => {
    expect(layoutKey(g([[1, 2], [5, 3], [2, 8]]))).not.toBe(layoutKey(g(tri)));
  });
  it("원점 · 축이 뜻이 있으면 평행이동을 지우지 않는다", () => {
    const moved = tri.map(([x, y]) => [x + 1, y] as P);
    expect(layoutKey(g(moved), { translate: false })).not.toBe(layoutKey(g(tri), { translate: false }));
    // 축 대칭은 여전히 지운다
    expect(layoutKey(g(tri.map(([x, y]) => [x, -y] as P)), { translate: false })).toBe(layoutKey(g(tri), { translate: false }));
  });
  it("사분면을 묻으면 대칭도 지우지 않는다", () => {
    const mirrored = tri.map(([x, y]) => [-x, y] as P);
    expect(layoutKey(g(mirrored), { translate: false, turn: false })).not.toBe(layoutKey(g(tri), { translate: false, turn: false }));
  });
  it("거리의 비만 묻는 유형은 배수를 지운다", () => {
    const twice = tri.map(([x, y]) => [2 * x, 2 * y] as P);
    expect(layoutKey(g(twice), { scale: true })).toBe(layoutKey(g(tri), { scale: true }));
    expect(layoutKey(g(twice))).not.toBe(layoutKey(g(tri)));
  });
  it("비의 맞바꿈(A↔B, m:n↔n:m)은 같은 문항이다", () => {
    const [A, B]: P[] = [[1, 2], [7, 5]];
    const k1 = itemKey("O", "내분점", [
      { groups: [{ pts: [A, B] }], extra: [ratio(2, 1)] },
      { groups: [{ pts: [B, A] }], extra: [ratio(1, 2)] },
    ]);
    const k2 = itemKey("O", "내분점", [
      { groups: [{ pts: [B, A] }], extra: [ratio(4, 8)] },
      { groups: [{ pts: [A, B] }], extra: [ratio(8, 4)] },
    ]);
    expect(k1).toBe(k2);
  });
  it("네 차시 전체에서 같은 열쇠를 찾는다", () => {
    const k = itemKey("Z", "최솟값", [{ groups: g(tri) }]);
    expect(clashes([
      { id: "HC20104/4-17#1", key: k },
      { id: "HC20102/2-1#3", key: k },
      { id: "HC20103/3-2#1", key: "other" },
    ])).toEqual([{ key: k, ids: ["HC20104/4-17#1", "HC20102/2-1#3"] }]);
  });
});
