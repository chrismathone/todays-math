import { describe, expect, it } from "vitest";
import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  GAP2_MID_STAT,
  SPREAD_CATALOG,
  BOX_CATALOG,
  DOTS_CATALOG,
} from "@/lib/middle/gap2/midStat";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r22.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, type GapProblem } from "../helpers/gapPage";

const catalogs = {
  "M3-174": SPREAD_CATALOG,
  "M3-175": BOX_CATALOG,
  "M3-176": DOTS_CATALOG,
};
const ids = Object.keys(catalogs) as (keyof typeof catalogs)[];
describeGapPages(
  "중3 통계",
  GAP2_MID_STAT,
  ids,
  Object.fromEntries(ids.map((id) => [id, catalogs[id].built().length])),
);

it.each(ids)("%s 등록과 적재 계획에 모든 꼴이 들어 있다", (id) => {
  const e = GAP2_MID_STAT.find((x) => x.rpmType === id)!;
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

it("세 유형의 발문과 그림이 서로 다르고 적재할 보기의 정답 자리가 고르다", () => {
  const spreads = new Set<string>();
  const slots = [0, 0, 0, 0, 0];
  for (const t of plan.targets) {
    const rows = buildTargetRows(t as Target, plan.seedBase);
    for (const row of rows) {
      if (!hasChoices(row.content)) continue;
      const mark = "①②③④⑤".indexOf(row.answer[0]);
      expect(mark).toBeGreaterThanOrEqual(0);
      slots[mark]++;
    }
  }
  expect(slots).toEqual([4, 4, 4, 4, 4]);
  for (const id of ids) {
    for (const b of catalogs[id].built()) {
      const { content, figureSpec, distractors } = b.body;
      spreads.add(content.split("\n①")[0] + JSON.stringify(figureSpec));
      const misses = b.named.map((m) => m.v);
      expect(misses).not.toContain(b.answer);
      if (distractors?.length)
        for (const s of distractors) expect(misses).toContain(bareNumber(s));
    }
  }
  expect(spreads.size).toBe(24);
});

type Scatter = {
  points: [number, number][];
  xMin: number;
  xMax: number;
  xStep: number;
  yMin: number;
  yMax: number;
  yStep: number;
};
function readScatter(p: GapProblem) {
  const f = p.figureSpec as Scatter;
  const pairs = f.points;
  const c = p.content;
  const n = Number(c.match(/학생 \$(\d+)\$명/)![1]);
  expect(pairs.length).toBe(n);
  expect(new Set(pairs.map((r) => r.join())).size).toBe(n);
  expect([f.xMin, f.xMax, f.xStep, f.yMin, f.yMax, f.yStep]).toEqual([
    0, 10, 1, 0, 10, 1,
  ]);
  expect(
    pairs.every(([x, y]) =>
      [x, y].every((v) => Number.isInteger(v) && v > 0 && v < 10),
    ),
  ).toBe(true);
  if (c.includes("상위")) {
    const k = Number(c.match(/상위 \$(\d+)\$명/)![1]);
    // 합계를 정렬하는 대신 각 학생보다 높은 점이 몇 개인지 따로 센다.
    const ranks = pairs.map(
      ([x, y]) => pairs.filter(([u, v]) => u + v > x + y).length,
    );
    const team = pairs.filter((_, i) => ranks[i] < k);
    expect(team).toHaveLength(k);
    expect(Math.min(...team.map(([x, y]) => x + y))).toBeGreaterThan(
      Math.max(...pairs.filter((_, i) => ranks[i] >= k).map(([x, y]) => x + y)),
    );
    return team.reduce((s, [x, y]) => s + x + y, 0) / k;
  }
  const diff = Number(c.match(/차가 \$(\d+)\$점/)![1]);
  const mean = Number(c.match(/평균이 \$(\d+)\$점/)![1]);
  const math = c.includes("수학 점수가 과학 점수보다");
  let count = 0;
  for (const [x, y] of pairs) {
    expect(x).not.toBe(y);
    expect(Math.abs(x - y)).not.toBe(diff);
    expect((x + y) / 2).not.toBe(mean);
    if (x > y === math && Math.abs(x - y) > diff && (x + y) / 2 > mean) count++;
  }
  return count;
}
it("모눈점에서 다시 세고 조건을 바꾸면 결과가 달라진다", () => {
  const keys = new Set<string>();
  for (const { body } of DOTS_CATALOG.built()) {
    const answer = readScatter(body);
    expect(bareNumber(body.answer)).toBe(answer);
    const content = body.content.includes("상위")
      ? body.content.replace(/상위 \$(\d+)\$/, () => "상위 $1$")
      : body.content.replace(/차가 \$(\d+)\$/, () => "차가 $12$");
    expect(readScatter({ ...body, content })).not.toBe(answer);
    const { points } = body.figureSpec as Scatter;
    const signature = (arr: number[]) =>
      arr
        .map(
          (x) => (x - Math.min(...arr)) / (Math.max(...arr) - Math.min(...arr)),
        )
        .map((x) => x.toFixed(5))
        .sort()
        .join();
    const sums = points.map(([x, y]) => x + y);
    keys.add(signature(sums));
    expect(body.distractors).toHaveLength(4);
    expect(body.distractors!.map(bareNumber)).not.toContain(answer);
  }
  expect(keys.size).toBe(8);
});
function bareNumber(s: string) {
  return Number(s.slice(1, -1));
}

type Table = { headers: string[]; rows: string[][] };
function spread(p: GapProblem) {
  const fig = p.figureSpec as Table;
  const { headers, rows } = p.content.includes("옳은")
    ? {
        headers: ["자료", ...fig.rows.map((r) => r[0])],
        rows: [1, 2].map((i) => [fig.headers[i], ...fig.rows.map((r) => r[i])]),
      }
    : fig;
  const data = rows.map((row) =>
    Object.fromEntries(
      headers.slice(1).map((h, i) => [h.split("(")[0], Number(row[i + 1])]),
    ),
  );
  const [a, b] = data;
  const variance = (d: Record<string, number>) =>
    d["분산"] ??
    d["편차의 제곱의 평균"] ??
    d["편차의 제곱의 합"] / d["자료의 개수"];
  if (p.content.includes("옳은")) {
    expect(a.평균).not.toBe(b.평균);
    const x = Math.sqrt(variance(a)),
      y = Math.sqrt(variance(b));
    return p.content
      .split("\n")
      .filter(
        (l) => l.endsWith("산포도가 같다.") && l.includes(`$${x}$`) && x === y,
      )
      .map((l) => l[0])
      .join("");
  }
  expect(a.평균).toBe(b.평균);
  // 전체 분산에서 각 집단 분산까지의 거리는 자료 수에 반비례한다.
  const upper = variance(b);
  const result = upper - (upper - variance(a)) / (1 + b.인원수 / a.인원수);
  return `$${Math.round(result * 100) / 100 + (p.content.includes("평균과 분산의 합") ? a.평균 : 0)}$`;
}

describe("평균과 산포도", () => {
  it("표만 읽어 다시 풀고 편차의 제곱에 관한 조건을 바꿔 본다", () => {
    const shapes = new Set<string>();
    for (const { body } of SPREAD_CATALOG.built()) {
      expect(spread(body)).toBe(body.answer);
      const t = structuredClone(body.figureSpec) as Table;
      const row = t.rows.at(-1)!;
      const col = row.length - 1;
      row[col] = String(Number(row[col]) + 4);
      expect(spread({ ...body, figureSpec: t })).not.toBe(body.answer);
      const values = (body.figureSpec as Table).rows.map((r) =>
        r.slice(1).map(Number),
      );
      shapes.add(
        values.length === 3
          ? values.map(([a, b]) => a / b).join()
          : [values[0][0] / values[1][0], values[0][2] / values[1][2]].join(),
      );
    }
    expect(shapes.size).toBe(8);
  });
});

const median = (x: number[]) =>
  (x[Math.floor(x.length / 2)]! + x[Math.ceil(x.length / 2) - 1]!) / 2;
function five(x: number[]) {
  const s = x.slice().sort((a, b) => a - b),
    h = Math.floor(s.length / 2);
  return [
    s[0],
    median(s.slice(0, h)),
    median(s),
    median(s.slice(-h)),
    s.at(-1),
  ];
}

function recover(p: GapProblem) {
  const fig = p.figureSpec as {
    values: number[];
    axisMin: number;
    axisMax: number;
    axisStep: number;
    axisLabelStep: number;
  };
  const xs = p.content.match(/나열.*?\n\$(.*?)\$/)![1].split(",");
  const answers: number[] = [];
  for (let a = 1; a <= fig.axisMax; a++)
    for (let b = a + 1; b <= fig.axisMax; b++) {
      const values = xs.map((s) =>
        Number(
          s
            .replace("a+9", String(a + 9))
            .replace("2b", String(2 * b))
            .replace("a", String(a))
            .replace("b", String(b)),
        ),
      );
      if (new Set(values).size !== xs.length) continue;
      if (xs.length === 8 && !(a < 21 && b > 21)) continue;
      if (xs.length === 10 && a <= 31) continue;
      if (xs.length === 11 && a + 9 >= 2 * b) continue;
      if (five(values).every((v, i) => v === fig.values[i]))
        answers.push(a + b);
    }
  return answers;
}

// 한 계급에 두 중앙 순위가 함께 들어갈 때에만 그 계급을 확정할 수 있다.
// 보기에 쓰인 다섯 수가 실제로 나오는 자료를 한 벌씩 만들어 존재성까지 살핀다.
function matchTable(p: GapProblem) {
  const t = p.figureSpec as Table;
  const groups = t.rows.flatMap(
    ([range, n]) =>
      Array(Number(n)).fill(Number(range.split("∼")[0])) as number[],
  );
  const width =
    Number(t.rows[0][0].split("∼")[1]) - Number(t.rows[0][0].split("∼")[0]);
  return p.content
    .split("\n")
    .slice(1)
    .filter((line) => {
      const opts = line.match(/\d+/g)!.map(Number);
      const data = groups.map((g, i) => {
        const same = opts.filter((v) => v >= g && v < g + width);
        if (!same.length) return g;
        const idx = groups.indexOf(g),
          n = groups.lastIndexOf(g) - idx + 1;
        if (same.length < 2) return same[0];
        return groups[0] === g
          ? idx === i
            ? same[0]
            : same[1]
          : i === idx + n - 1
            ? same[1]
            : same[0];
      });
      return five(data).every((v, i) => v === opts[i]);
    })
    .map((s) => s[0])
    .join("");
}

it("크기순으로 직접 나열하여 상자그림과 표를 검산하고 조건을 바꾼다", () => {
  for (const { body } of BOX_CATALOG.built()) {
    const fig = structuredClone(body.figureSpec) as {
      kind: string;
      values: number[];
      rows: string[][];
    };
    if (fig.kind === "boxPlot") {
      expect(recover(body)).toEqual([Number(body.answer.slice(1, -1))]);
      fig.values[3] += 1;
      expect(recover({ ...body, figureSpec: fig })).not.toEqual([
        Number(body.answer.slice(1, -1)),
      ]);
    } else {
      expect(matchTable(body)).toBe(body.answer);
      fig.rows[0][1] = "12";
      expect(matchTable({ ...body, figureSpec: fig })).not.toBe(body.answer);
    }
  }
});
