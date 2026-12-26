import { expect, it } from "vitest";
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
  expect(Math.max(...slots) - Math.min(...slots)).toBeLessThanOrEqual(3);
  for (const id of ids) {
    for (const b of catalogs[id].built()) {
      const { content, figureSpec, distractors } = b.body;
      spreads.add(content.split("\n①")[0] + JSON.stringify(figureSpec));
      const misses = b.named.map((m) => m.v);
      expect(misses).not.toContain(b.answer);
      if (distractors?.length)
        for (const s of distractors)
          expect(misses).toContain(
            content.includes("학생 수로 가능한")
              ? Number(vals(s).join(""))
              : raw(s),
          );
    }
  }
  expect(spreads.size).toBe(24);
});

// 표와 글만 읽는다. 각 반의 분산을 전체 평균에서 떨어진 거리까지 포함한 제곱합으로 바꾼다.
type Table = { headers: string[]; rows: string[][] };
const M = (s: string | number) => `$${s}$`;
const vals = (s: string) =>
  [...s.matchAll(/\d+(\.\d+)?/g)].map((x) => Number(x[0]));
const raw = (s: string) => Number(s.slice(1, -1));
function spread(p: GapProblem) {
  const c = p.content;
  const f = p.figureSpec as Table;
  if (c.includes("표준편차가 (가)의")) {
    const [[n, m]] = f.rows.map((r) => r.slice(1).map(Number));
    const [sum, multiple] = vals(c);
    expect(f.rows).toHaveLength(1);
    return M(((m * sum) / n) * multiple ** 2);
  }
  if (c.includes("표준편차를 기준")) {
    const [[n, m], , [a, b] = []] = f.rows.map((r) => r.slice(1).map(Number));
    const x = Math.sqrt(a / n),
      y = Math.sqrt(b / m);
    const opts = c.split("\n").slice(1);
    if (c.includes("흩어진 정도를 바르게"))
      return opts
        .filter((s) => {
          const [u, v = u] = vals(s);
          return x === u && y === v && s.includes("정도가 같다");
        })
        .map((s) => s[0])
        .join("");
    if (c.includes("두 표준편차의 차를"))
      return opts.find(
        (s) =>
          s.includes(x > y ? "(가)" : "(나)") && vals(s)[0] === Math.abs(x - y),
      )![0];
    return opts.find(
      (s) =>
        s.includes(x < y ? "(가)" : "(나)") && vals(s)[0] === Math.min(x, y),
    )![0];
  }
  if (c.includes("학생 수의 합")) {
    const [n, l, r, v] = vals(c);
    const solutions = Array.from({ length: n - 1 }, (_, i) => i + 1).filter(
      (i) => i * l + (n - i) * r === n * v,
    );
    expect(solutions).toHaveLength(1);
    return M(solutions[0]);
  }
  if (c.includes("(나) 반의 분산을")) {
    const [, n, m, x, avg] = vals(c);
    return M((avg - x) / (1 - m / n) + x);
  }
  const list = f.rows.map((r) => r.slice(1).map(Number));
  const [n, a, x] = list[0],
    [m, b, y] = list[1];
  const mean = (n * a + m * b) / (n + m);
  if (a !== b) expect(vals(c).at(-1)).toBe(mean);
  // 전체 평균과 각 반 평균의 차로 분산이 늘어나는 양을 따로 구한다.
  const v = x + ((y - x) * m) / (m + n) + ((a - b) ** 2 * n * m) / (n + m) ** 2;
  return M(Math.round(v * 1e8) / 1e8);
}
it("두 자료를 각각 계산하고 합친 값과 역산한 빈칸을 대조한다", () => {
  for (const { body } of SPREAD_CATALOG.built()) {
    expect(spread(body)).toBe(body.answer);
    if (body.content.includes("$x$의 값") && body.content.includes("$108$"))
      expect(
        spread({ ...body, content: body.content.replace("$108$", "$48$") }),
      ).not.toBe(body.answer);
    if (body.content.includes("표준편차를 기준")) {
      const fig = structuredClone(body.figureSpec) as Table;
      const line = fig.rows[2];
      if (!line) continue;
      line[1] = String(Number(line[1]) * 4);
      expect(() =>
        expect(spread({ ...body, figureSpec: fig })).toBe(body.answer),
      ).toThrow();
    }
  }
});

function median(xs: number[]) {
  return (xs[Math.floor(xs.length / 2)] + xs[Math.ceil(xs.length / 2) - 1]) / 2;
}
function five(v: number[]) {
  const a = [...v].sort((x, y) => x - y),
    h = Math.floor(a.length / 2);
  return [
    a[0],
    median(a.slice(0, h)),
    median(a),
    median(a.slice(-h)),
    a.at(-1)!,
  ];
}
function recover(c: string, summary: number[]) {
  const labels = c.split("\n")[1].slice(1, -1).split(",");
  const solutions: number[][] = [];
  for (let a = 1; a <= 70; a++)
    for (let b = 1; b <= 70; b++) {
      if (c.includes("31<a<b") && !(31 < a && a < b)) continue;
      if (c.includes("a<21<b") && !(a < 21 && 21 < b)) continue;
      const values = labels.map((z) =>
        z === "a"
          ? a
          : z === "b"
            ? b
            : z === "2b"
              ? 2 * b
              : z === "a+9"
                ? a + 9
                : Number(z),
      );
      if (
        new Set(values).size !== values.length ||
        five(values).some((v, i) => v !== summary[i])
      )
        continue;
      solutions.push([a, b, ...values]);
    }
  return solutions;
}
it("모든 자연수 쌍을 대입해 복원한 뒤 바꾼 자료와 두 부호도 확인한다", () => {
  for (const { body } of BOX_CATALOG.built().filter((b) => b.tag === "두 수")) {
    const fig = body.figureSpec as {
      values: number[];
      axisMin: number;
      axisMax: number;
      axisStep: number;
    };
    expect(
      fig.values.every(
        (x) =>
          Number.isInteger((x - fig.axisMin) / fig.axisStep) &&
          x <= fig.axisMax &&
          x >= fig.axisMin,
      ),
    ).toBe(true);
    const c = body.content;
    const found = recover(c, fig.values);
    if (c.includes("모두 구하시오")) {
      expect(found.map(([a, b]) => [a, b])).toEqual([
        [25, 43],
        [43, 25],
      ]);
      const diffs = found.map(([a, b]) => b - a).sort((a, b) => a - b);
      expect(body.answer).toBe(M(diffs.join(",\\;")));
    } else {
      expect(found).toHaveLength(1);
      const [a, b, ...original] = found[0];
      if (c.includes("바꾸었을")) {
        const [, , m, q] = five(original.map((x) => (x === 39 ? 17 : x)));
        expect(body.answer).toBe(M([m, q].join(",\\;")));
      } else expect(body.answer).toBe(M(a + b));
    }
    const corrupt = fig.values.slice();
    corrupt[3]++;
    expect(recover(c, corrupt)).not.toEqual(found);
  }
});
function possible(p: GapProblem) {
  const f = p.figureSpec as Table;
  const lo = f.rows.flatMap(
    ([band, count]) =>
      Array(Number(count)).fill(Number(band.split("∼")[0])) as number[],
  );
  const hi = lo.map((z) => z + 10);
  const n = lo.length;
  expect(n).toBe(vals(p.content)[0]);
  const options = p.content.split("\n").slice(1);
  if (p.content.includes("다섯") || p.content.includes("최솟값")) {
    const lows = five(lo),
      highs = five(hi);
    return options
      .filter((s) => vals(s).every((x, i) => x >= lows[i] && x < highs[i]))
      .map((s) => s[0])
      .join("");
  }
  if (p.content.includes("받은 학생")) {
    const scores = new Set<number>();
    // 50점이 이어지는 길이를 하나씩 바꿔 첫 사분위수가 같아지는지 본다.
    for (let i = 0; i <= lo.filter((v) => v === 50).length; i++) {
      let seen = 0;
      const data = lo.map((v) => (v === 50 && seen++ >= i ? v + 1 : v));
      if (five(data)[1] === 50) scores.add(i);
    }
    expect([...scores]).toEqual([3, 4]);
    return M([...scores].join(","));
  }
  if (p.content.includes("미만인 학생 수")) {
    const n = lo.filter((x) => x < 70).length,
      m = median(lo);
    return options
      .filter((s) => {
        const [a, b, t] = vals(s);
        return a === n && m >= b && m < t;
      })
      .map((s) => s[0])
      .join("");
  }
  return options
    .filter((s) => vals(s)[0] >= median(lo) && vals(s)[0] < median(hi))
    .map((s) => s[0])
    .join("");
}
it("계급별 점수의 양 끝으로 가능한 보기를 고르고 적힌 예도 검산한다", () => {
  for (const { body } of BOX_CATALOG.built().filter((b) => b.tag === "계급")) {
    expect(possible(body)).toBe(body.answer);
    if (body.content.includes("최솟값")) {
      expect(body.difficulty).toBe("기본");
      const example = vals(body.solution.split("\n").at(-1)!);
      expect(five(example)).toEqual(vals(body.content.split("\n").at(-1)!));
    }
    if (body.content.includes("중앙값으로 가능한")) {
      const t = structuredClone(body.figureSpec) as Table;
      t.rows[2][1] = "4";
      t.rows[3][1] = "2";
      expect(possible({ ...body, figureSpec: t })).not.toBe(body.answer);
    }
  }
});

type XY = [number, number];
function scatter(p: GapProblem) {
  const c = p.content;
  const {
    points: pts,
    xLabel,
    yLabel,
    xMax,
    yMax,
    xStep,
    yStep,
  } = p.figureSpec as {
    points: XY[];
    xLabel: string;
    yLabel: string;
    xMax: number;
    yMax: number;
    xStep: number;
    yStep: number;
  };
  expect([xLabel, yLabel, xMax, yMax, xStep, yStep]).toEqual([
    "수학",
    "과학",
    9,
    9,
    1,
    1,
  ]);
  expect(new Set(pts.map((p) => p.join())).size).toBe(pts.length);
  expect(
    pts.every((p) => p.every((z) => Number.isInteger(z) && z > 0 && z < 10)),
  ).toBe(true);
  const average = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const sum = ([x, y]: XY) => x + y;
  const top = (arr: XY[], k: number) =>
    arr.filter((r) => arr.filter((t) => sum(t) > sum(r)).length < k);
  const [n, a, b, d, e] = vals(c);
  if (c.includes("$b$점")) {
    expect(pts).toHaveLength(a);
    const answers = [];
    for (let value = 0; value <= 10; value++) {
      const hidden: XY = [b, value];
      const group = top([...pts, hidden], d);
      if (
        group.length === d &&
        group.includes(hidden) &&
        average(group.map(sum)) === e
      )
        answers.push(value);
    }
    expect(answers).toEqual([7]);
    return M(answers[0]);
  }
  expect(pts.length).toBe(n);
  if (c.includes("높은 학생 $")) {
    const team = top(pts, a);
    expect(team).toHaveLength(a);
    return M(average(team.map(sum)));
  }
  if (c.includes("뽑았더니")) {
    const possible = Array.from({ length: n }, (_, i) => i + 1).filter((k) => {
      const team = top(pts, k);
      return team.length === k && average(team.map(sum)) === a;
    });
    expect(possible).toHaveLength(1);
    return M(possible[0]);
  }
  if (c.includes("합계 점수가")) {
    const xs = pts.filter((p) => sum(p) >= a).map((p) => p[0]);
    return c
      .split("\n")
      .slice(1)
      .filter((l) => {
        const [u, v = 1] = vals(l);
        return Math.abs(average(xs) * v - u) < 1e-8;
      })
      .map((l) => l[0])
      .join("");
  }
  const math = c.includes("수학 점수가 과학 점수보다");
  if (c.includes("학생들의 수학 점수")) {
    const xs = pts
      .filter(([x, y]) => (x + y) / 2 >= a && x - y >= b)
      .map((p) => p[0]);
    return M(average(xs));
  }
  const group = pts.filter(([x, y]) => (math ? x - y : y - x) >= a);
  const team = group.filter((p) =>
    c.includes("미만") ? sum(p) / 2 < b : sum(p) / 2 >= b,
  );
  if (c.includes("비율"))
    return c
      .split("\n")
      .slice(1)
      .filter((l) => {
        const [u, v] = vals(l);
        return u * group.length === v * team.length;
      })
      .map((l) => l[0])
      .join("");
  return M(team.length);
}
it("산점도에서 각 점을 다시 읽고 경계와 숨긴 학생을 확인한다", () => {
  for (const { body } of DOTS_CATALOG.built()) {
    expect(scatter(body)).toBe(body.answer);
    const { points } = body.figureSpec as { points: XY[] };
    if (body.content.includes("평균이 $4$점 이상")) {
      expect(points).toContainEqual([3, 6]);
      expect(points).toContainEqual([2, 6]);
      expect(points.filter(([x, y]) => y - x > 3 && x + y >= 8)).toHaveLength(
        2,
      );
      expect(points.filter(([x, y]) => y - x >= 3 && x + y > 8)).toHaveLength(
        2,
      );
    }
    if (body.content.includes("평균이 $4$점 미만")) {
      expect(points.filter(([a, b]) => b > a && a + b < 8)).toHaveLength(2);
      expect(points.filter(([a, b]) => b - a >= 2 && a + b <= 8)).toHaveLength(
        2,
      );
    }
    if (body.content.includes("비율")) {
      expect(points.filter(([a, b]) => a - b >= 3 && a + b > 10)).toHaveLength(
        3,
      );
      expect(points.filter(([a, b]) => a - b > 3)).toHaveLength(5);
    }
    if (body.content.includes("두 과목의 평균이 $5$점 이상인 학생 중")) {
      expect(points.filter(([a, b]) => a - b >= 2 && a + b >= 10)).toEqual(
        expect.arrayContaining([
          [6, 4],
          [9, 6],
        ]),
      );
      expect(
        scatter({
          ...body,
          content: body.content.replace("$5$점 이상", "$6$점 이상"),
        }),
      ).not.toBe(body.answer);
    }
    if (body.content.includes("높은 학생 $4$명")) {
      const c = body.content.replace("높은 학생 $4$명", "높은 학생 $2$명");
      expect(scatter({ ...body, content: c })).not.toBe(body.answer);
    }
  }
});
