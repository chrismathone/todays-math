import { expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  GAP2_MID_TWO_B,
  PICK_CATALOG,
  HEIGHTS_CATALOG,
  TRIP_CATALOG,
  DIGITS_CATALOG,
  PAIR_CATALOG,
  MISS_CATALOG,
  DECIMAL_CATALOG,
  DICE_CATALOG,
} from "@/lib/middle/gap2/midTwoB";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r23.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, type GapProblem } from "../helpers/gapPage";

const catalogs = {
  "M2-132": PICK_CATALOG,
  "M2-133": HEIGHTS_CATALOG,
  "M2-134": TRIP_CATALOG,
  "M2-135": DIGITS_CATALOG,
  "M2-136": PAIR_CATALOG,
  "M2-137": MISS_CATALOG,
  "M2-138": DECIMAL_CATALOG,
  "M2-139": DICE_CATALOG,
};
const ids = Object.keys(catalogs) as (keyof typeof catalogs)[];
describeGapPages(
  "중2-2 보강",
  GAP2_MID_TWO_B,
  ids,
  Object.fromEntries(ids.map((id) => [id, catalogs[id].built().length])),
);

it.each(ids)("%s 등록과 적재 계획에 모든 꼴이 들어 있다", (id) => {
  const e = GAP2_MID_TWO_B.find((x) => x.rpmType === id)!;
  const target = plan.targets.find((t) => t.typeKeys.includes(e.key))!;
  const list = catalogs[id].built();
  for (const tag of new Set(list.map((x) => x.tag))) {
    const n = list.filter((x) => x.tag === tag).length;
    expect(n).toBeGreaterThanOrEqual(4);
    expect(n).toBeLessThanOrEqual(6);
  }
  expect(target.variants).toBe(list.length);
  expect(list.length).toBeLessThanOrEqual(12);
  const variants = collectDistinctVariants(
    (v) => generateMiddleProblem(e.key, plan.seedBase, v),
    target.variants,
  );
  expect(new Set(variants.map((v) => v.content))).toEqual(
    new Set(list.map((x) => x.body.content)),
  );
  const rows = buildTargetRows(target as Target, plan.seedBase);
  expect(rows.filter((r) => hasChoices(r.content))).toHaveLength(
    list.filter((x) => hasChoices(x.body.content) || x.body.distractors?.length)
      .length,
  );
  expect(rows).toHaveLength(
    list.length + list.filter((x) => x.body.distractors?.length).length,
  );
  for (const b of list) {
    expect(b.body.solution.split("\n").length).toBeLessThanOrEqual(9);
    expect(
      new Set([b.body.answer, ...(b.body.distractors ?? [])]),
    ).toHaveLength(1 + (b.body.distractors?.length ?? 0));
  }
});

it("여행의 두 조건과 가운데 사람을 따지는 줄 세우기 두 조건은 심화하로 낸다", () => {
  const list = [...TRIP_CATALOG.built(), ...PAIR_CATALOG.built()];
  for (const { body } of list) {
    const c = body.content;
    const advanced =
      c.includes("딱 하루") ||
      c.includes("겹치지 않을") ||
      (c.includes("한 줄로 선다") &&
        c.includes("$7$명") &&
        !c.includes("라는"));
    expect(body.difficulty, c).toBe(advanced ? "심화하" : "응용");
  }
  expect(list.filter((q) => q.body.difficulty === "심화하")).toHaveLength(4);
});

function diceCount(c: string) {
  const [limit] = printed(c.split("y=-x+")[1]);
  let hits = 0;
  for (let x = 1; x <= 6; x++)
    for (let y = 1; y <= 6; y++) {
      const first = c.includes("$y$축")
        ? y - (c.includes("x+2") ? 2 : 0) - x
        : (c.includes("2x") ? 2 * x : x - 1) - y;
      const second = limit - x - y;
      const d = Math.min(first, second);
      if (c.includes("외부") ? d < 0 : c.includes("변 위") ? d >= 0 : d > 0)
        hits++;
    }
  return hits / 36;
}
it("주사위의 모든 순서쌍을 검사하고 두 직선과 좌표축의 교점이 그림과 같은지 본다", () => {
  for (const { body } of DICE_CATALOG.built()) {
    const c = body.content;
    const { points } = body.figureSpec as Triangle;
    const { O, x, y, A, B, P } = points;
    const unit = (B.x - O.x + O.y - B.y) / printed(c.split("y=-x+")[1])[0];
    const coord = (p: Dot) => [(p.x - O.x) / unit, (O.y - p.y) / unit];
    for (const p of [A, P]) {
      const [a, b] = coord(p);
      expect(b).toBeCloseTo(
        c.includes("2x")
          ? 2 * a
          : c.includes("x+2")
            ? a + 2
            : c.includes("x-1")
              ? a - 1
              : a,
        5,
      );
    }
    expect(x.y).toBe(O.y);
    expect(y.x).toBe(O.x);
    for (const p of [B, P]) {
      const [a, b] = coord(p);
      expect(a + b).toBeCloseTo(printed(c.split("y=-x+")[1])[0], 5);
    }
    const answer = diceCount(c);
    verifyProbability(body, answer);
    expect(diceCount(c.replace(/y=-x\+\d+/, "y=-x+5"))).not.toBeCloseTo(answer);
  }
});

function countFinite(c: string) {
  const [a, b, d, e] = numbersInText(c);
  const ends = (k: number, m: number) => {
    let r = k % m;
    const seen = new Set<number>();
    while (r !== 0 && !seen.has(r)) {
      seen.add(r);
      r = (10 * r) % m;
    }
    return r === 0;
  };
  let good = 0;
  for (let k = a; k <= b; k++) {
    const hits = Number(ends(k, d)) + Number(ends(k, e));
    if (
      c.includes("어느 것도")
        ? hits === 0
        : c.includes("딱 하나")
          ? hits === 1
          : hits > 0
    )
      good++;
  }
  return good;
}
it("직접 나누어 나머지가 사라지는지 살피고 한 분모를 바꾼다", () => {
  for (const { body } of DECIMAL_CATALOG.built()) {
    const c = body.content,
      p = countFinite(c);
    expect(numericValue(body.answer)).toBe(p);
    expect(
      countFinite(c.replace(/dfrac\{n\}\{\d+\}/, "dfrac{n}{199}")),
    ).not.toBe(p);
  }
});

function recover(c: string) {
  const [a, b, m, n] = numbersInText(c);
  const p = a / b;
  // 성공과 실패 네 칸을 서현이만 맞힌 칸부터 채운다.
  const miss = m / n,
    sOnly = 1 - p - miss,
    both = (p * sOnly) / (1 - p),
    jOnly = 1 - miss - sOnly - both;
  if (c.includes("혼자"))
    return (sOnly + both) ** 2 + 2 * (sOnly + both) * (miss + jOnly);
  if (c.includes("한 명만")) return jOnly + sOnly;
  if (c.includes("모두 표적을 맞힐")) return both;
  return both + sOnly;
}
function numbersInText(c: string) {
  return (c.match(/\d+/g) ?? []).map(Number);
}
it("성공 여부 네 경우를 채우고 두 사람 모두 실패하는 비율을 바꾼다", () => {
  for (const { body } of MISS_CATALOG.built()) {
    const c = body.content;
    expect(c).toContain("서로 영향을 주지 않");
    const p = recover(c);
    verifyProbability(body, p);
    expect(
      recover(
        c.replace(
          /(못할 확률은 .*?\{)(\d+)\}/,
          (_, first, t) => first + Number(t) * 2 + "}",
        ),
      ),
    ).not.toBeCloseTo(p);
  }
});

function countQueue(c: string) {
  const [n] = numbers(c);
  let hits = 0;
  function walk(q: number[]) {
    if (q.length < n) {
      for (let i = 0; i < n; i++) if (!q.includes(i)) walk([...q, i]);
      return;
    }
    if (c.includes("맨 앞") && q[0] !== 0) return;
    if (c.includes("네 번째") && q[3] !== (c.includes("라는") ? 3 : 0)) return;
    if (q.filter((person, i) => person < 3 && q[i + 1] < 3).length === 1)
      hits++;
  }
  walk([]);
  return hits;
}
it("줄마다 세 사람끼리 이웃한 쌍을 직접 센 뒤 자리 조건을 바꾼다", () => {
  for (const { body } of PAIR_CATALOG.built()) {
    const p = countQueue(body.content);
    expect(numericValue(body.answer)).toBe(p);
    expect(
      countQueue(
        body.content.replace(/\$(\d+)\$/, (_, n) => `$${Number(n) - 1}$`),
      ),
    ).not.toBe(p);
  }
});

function countCards(c: string) {
  const values = numbers(c),
    cards = values.slice(1, c.includes("아닐") ? -3 : -2),
    h = values.at(c.includes("아닐") ? -3 : -2)!;
  const wins = cards.flatMap((x) =>
    cards.filter(
      (y) =>
        x !== y &&
        (100 * h + 10 * x + y) % 6 === 0 &&
        (!c.includes("맞바꾼다") || (100 * h + 10 * y + x) % 6 === 0) &&
        (!c.includes("보다 클") || x > y) &&
        (!c.includes("아닐") || (100 * h + 10 * x + y) % 12 !== 0),
    ),
  );
  return wins.length / (cards.length * (cards.length - 1));
}
it("발문의 카드로 만든 수를 직접 나누고 백의 자리나 카드를 바꾸어 본다", () => {
  for (const { body } of DIGITS_CATALOG.built()) {
    const c = body.content;
    expect(c).toContain("되돌려 놓지 않");
    expect(c).toContain("뽑힐 확률은 같다");
    const p = countCards(c);
    verifyProbability(body, p);
    if (c.includes("맞바꾼다")) {
      expect(countCards(c.replace("$8$", "$5$"))).not.toBe(p);
      continue;
    }
    expect(
      [1, 2, 3].some(
        (d) => countCards(c.replace(/숫자 \$\d\$/, `숫자 $${d}$`)) !== p,
      ),
    ).toBe(true);
  }
});

type Scenario = {
  content: string;
  answer: string;
  distractors?: readonly string[];
};
function numericValue(tex: string) {
  const [x, y = 1] = (tex.match(/\d+/g) ?? []).map(Number);
  return x / y;
}
function countDays(c: string) {
  const [, n, a, b, d] = numbers(c);
  let all = 0,
    hits = 0;
  for (let i = 0; i <= n - a; i++)
    for (let j = 0; j <= n - b; j++)
      for (let k = 0; k <= n - d; k++) {
        let common = 0,
          overlap = false;
        for (let day = 0; day < n; day++) {
          const count =
            +(i <= day && day < i + a) +
            +(j <= day && day < j + b) +
            +(k <= day && day < k + d);
          if (count === 3) common++;
          if (count > 1) overlap = true;
        }
        const yes = c.includes("어느 두 가족")
          ? !overlap
          : c.includes("서로 다르면서")
            ? i !== j && common > 0
            : c.includes("딱 하루")
              ? common === 1
              : common > 0;
        all++;
        if (yes) hits++;
      }
  return hits / all;
}
function verifyProbability(p: Scenario, expected: number) {
  expect(numericValue(p.answer), p.content).toBeCloseTo(expected, 10);
  for (const alt of p.distractors ?? []) {
    const value = numericValue(alt);
    expect(value).not.toBeCloseTo(expected, 10);
    expect(value > 0 && value < 1).toBe(true);
  }
}
it("모든 시작일 조합을 날짜별로 살피고 허용 기간을 늘리면 답이 바뀐다", () => {
  for (const { body } of TRIP_CATALOG.built()) {
    expect(body.content).toContain("서로 영향을 주지 않는다");
    expect(body.content).toContain("가능성이 같");
    const p = countDays(body.content);
    verifyProbability(body, p);
    const changed = body.content.replace(
      /\$(\d+)\$일까지/,
      (_, d) => `$${Number(d) + 1}$일까지`,
    );
    expect(countDays(changed)).not.toBeCloseTo(p);
  }
});

type Dot = { x: number; y: number; dot: boolean };
type Triangle = {
  points: Record<string, Dot>;
  angles: Record<string, { right: boolean }>;
};
function printed(content: string) {
  return (content.match(/\d+/g) ?? []).map(Number);
}
function solveHeight(p: GapProblem) {
  const ns = printed(p.content);
  const [u, v, w] = ns;
  const hasLine = p.content.includes("발을 $H$");
  // 밑변 좌우로 뒤집으면 각 밑각의 꼭짓점에서 맞은편 변까지의 거리가 같다.
  // 밑변의 어느 부분을 택해도 수선 길이는 같은 비로 나뉜다.
  if (!hasLine) return (2 * w) / (u + v);
  if (p.content.includes("만큼")) return (u - v) / 2;
  if (p.content.includes("DF$의 길이")) return u - v;
  return u + v;
}
it("수선의 발, 내분 위치, 주어진 길이와 넓이의 비를 실제 점으로 확인한다", () => {
  const shapes = new Set<string>();
  for (const { body } of HEIGHTS_CATALOG.built()) {
    const { points, angles } = body.figureSpec as Triangle;
    const { A, B, C, D, E, F, H } = points;
    const len = (a: Dot, b: Dot) => Math.hypot(a.x - b.x, a.y - b.y);
    const check = (p: Dot, left: Dot, right: Dot, tip: Dot) => {
      expect(p.dot).toBe(true);
      expect(len(p, left) + len(p, right)).toBeCloseTo(len(left, right), 4);
      const dot =
        (left.x - p.x) * (tip.x - p.x) + (left.y - p.y) * (tip.y - p.y);
      expect(Math.abs(dot)).toBeLessThan(0.001);
    };
    check(E, A, B, D);
    check(F, A, C, D);
    expect(len(A, B)).toBeCloseTo(len(A, C), 4);
    expect(len(B, D) + len(D, C)).toBeCloseTo(len(B, C), 4);
    expect(D.dot).toBe(true);
    if (H) check(H, A, B, C);
    expect(Object.values(angles).filter((a) => a.right)).toHaveLength(
      H ? 3 : 2,
    );
    const [u, v, S] = printed(body.content);
    let scale = 1;
    if (!H) scale = u / len(D, E);
    else if (body.content.includes("만큼")) scale = u / len(C, H);
    else if (body.content.includes("DF$의 길이")) scale = v / len(D, E);
    else scale = v / len(D, F);
    const de = len(D, E) * scale,
      df = len(D, F) * scale;
    const alt = H ? len(C, H) * scale : 0;
    if (H) expect(alt).toBeCloseTo(de + df, 4);
    if (!H) {
      expect(df).toBeCloseTo(v, 4);
      expect(
        (Math.abs((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x)) *
          scale ** 2) /
          2,
      ).toBeCloseTo(S, 4);
    } else if (body.content.includes("만큼")) expect(df - de).toBeCloseTo(v, 4);
    else if (body.content.includes("DF$의 길이")) expect(alt).toBeCloseTo(u, 4);
    else expect(de).toBeCloseTo(u, 4);
    const answer = solveHeight(body);
    expect(bareNumber(body.answer)).toBe(answer);
    const result = !H
      ? len(A, B) * scale
      : body.content.includes("만큼")
        ? de
        : body.content.includes("DF$의 길이")
          ? df
          : alt;
    expect(result).toBeCloseTo(answer, 4);
    const content = body.content.replace(/(\d+)/, (_, t) =>
      String(Number(t) + 2),
    );
    expect(solveHeight({ ...body, content })).not.toBe(answer);
    shapes.add((len(B, C) / len(A, B)).toFixed(5));
  }
  expect(shapes.size).toBe(4);
});
function bareNumber(s: string) {
  return Number(s.slice(1, -1));
}

// 순서를 무시하고 뽑은 결과를 하나씩 만들어 발문에 적힌 조건으로 거른다.
function subsets(n: number, k: number) {
  const sets: number[][] = [];
  function visit(first: number, taken: number[]) {
    if (taken.length === k) {
      sets.push(taken);
      return;
    }
    for (let i = first; i <= n; i++) visit(i + 1, [...taken, i]);
  }
  visit(1, []);
  return sets;
}
const numbers = (s: string) =>
  Array.from(s.matchAll(/\$(\d+)\$/g), (x) => Number(x[1]));
function readPick(c: string) {
  const ns = numbers(c);
  if (c.includes("나열할 때")) {
    const n = ns[1];
    const [k, a, other] = ns.slice(ns[2] === n ? 3 : 2);
    return subsets(n, k).filter((x) => {
      if (c.includes("가운데")) return x[2] === a;
      if (x[1] !== a) return false;
      if (c.includes("짝수")) return x.at(-1)! % 2 === 0;
      if (c.includes("네 번째")) return x[3] === other;
      return true;
    }).length;
  }
  if (c.includes("모임의 인원수")) {
    const people = Array.from({ length: 18 }, (_, i) => i + 3).filter(
      (n) => subsets(n - 1, ns[0]).length === ns[1],
    );
    expect(people).toHaveLength(1);
    return people[0];
  }
  if (c.includes("운영 위원")) {
    const [first, second] = [ns[1], ns[3]];
    return subsets(first + second, ns[5]).filter(
      (team) => !team.includes(1) && team.some((t) => t <= first),
    ).length;
  }
  if (c.includes("후보에서 빠졌다"))
    return subsets(ns[0], ns[2]).filter((team) =>
      team.every((t) => t > 1 + ns[1]),
    ).length;
  expect(c).toContain("함께 부대표");
  return subsets(ns[0], ns[1]).filter(
    (team) => !team.includes(1) && !(team.includes(2) && team.includes(3)),
  ).length;
}
it("정렬된 부분집합과 고정된 대표를 뺀 선출을 전수 조사한다", () => {
  for (const { body } of PICK_CATALOG.built()) {
    const key = readPick(body.content);
    expect(body.answer).toBe(`$${key}$`);
    const numeric = numbers(body.content);
    const idx = body.content.includes("나열할 때")
      ? numeric[1] === numeric[2]
        ? 4
        : 3
      : body.content.includes("운영 위원")
        ? 1
        : body.content.includes("인원수")
          ? 1
          : 0;
    const changed = numeric[idx] + (body.content.includes("인원수") ? 9 : 1);
    let p = 0;
    const other = body.content.replace(/\$(\d+)\$/g, (t) =>
      p++ === idx ? `$${changed}$` : t,
    );
    expect(readPick(other)).not.toBe(key);
  }
});
