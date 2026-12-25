/**
 * 중학 보강 4차 3차 — 중1-2 «없음» 셋 M1-121 ~ M1-123.
 *
 * 정답은 **발문 · 그림의 글자와 좌표만** 읽어 따로 구해 견준다(표의 칸을 읽어 가능한 (A, B) 를 모두 대어,
 * 그림의 꼭짓점 좌표로 넓이를 재어, 작은 정육면체를 하나하나 세어). 조건 하나를 바꾸면 답이 바뀌는지도 본다.
 * 규칙: 핵심 실수 ≠ 정답 · 보기는 이름 붙은 실수의 값뿐 · 넷이 안 되면 단답형만 · 적재기가 내는 행으로 본다 ·
 * 중1 밖의 도구(닮음 · 피타고라스 · 제곱근 · 연립방정식)가 없다.
 */
import { describe, expect, it } from "vitest";

import { collectDistinctVariants } from "@/lib/engine/variants";
import {
  CUBE_CATALOG,
  GAP2_MID_M,
  SCORE_CATALOG,
  STAR_CATALOG,
} from "@/lib/middle/gap2/midM";
import { generateMiddleProblem } from "@/lib/middle/generate";
import { hasChoices } from "@/lib/problem/choiceCountRule";
import plan from "../../../docs/planning/tracks/reports/gap2-20261222/middle-load-plan-20261226-r8.json";
import {
  buildTargetRows,
  type Target,
} from "../../../scripts/import/load-engine-problems";
import { describeGapPages, makeGap, type GapProblem } from "../helpers/gapPage";
import { latexValue } from "../helpers/latexValue";
import { strayTex } from "../helpers/strayTex";

const IDS = ["M1-121", "M1-122", "M1-123"] as const;
const CAP = 12;
describeGapPages(
  "midM",
  GAP2_MID_M,
  [...IDS],
  Object.fromEntries(IDS.map((id) => [id, Math.ceil(CAP * 0.8)])),
);

const CATALOGS = {
  "M1-121": SCORE_CATALOG,
  "M1-122": STAR_CATALOG,
  "M1-123": CUBE_CATALOG,
} as const;

const entryOf = (id: string) => {
  const e = GAP2_MID_M.find((x) => x.rpmType === id);
  if (!e) throw new Error(`유형이 없다: ${id}`);
  return e;
};
const targetOf = (id: string) => {
  const t = plan.targets.find((x) => x.typeKeys.includes(entryOf(id).key));
  if (!t) throw new Error(`적재 계획에 없다: ${id}`);
  return t;
};
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 37 + 1);
const plannedMemo = new Map<string, GapProblem[]>();
const planned = (id: string): GapProblem[] => {
  const got = plannedMemo.get(id);
  if (got) return got;
  const list = collectDistinctVariants(
    (v) => generateMiddleProblem(entryOf(id).key, plan.seedBase, v),
    targetOf(id).variants,
  ) as GapProblem[];
  plannedMemo.set(id, list);
  return list;
};
const problems = (id: string): GapProblem[] => [
  ...SEEDS.map((s) => makeGap(entryOf(id), s)),
  ...planned(id),
];

const MARKS = ["①", "②", "③", "④", "⑤"];
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const value = (t: string) => latexValue(t.trim().replace(/^\$|\$$/g, ""));
const choices = (content: string) =>
  content
    .split("\n")
    .filter((l) => MARKS.some((m) => l.startsWith(m)))
    .map((l) => /\$([^$]+)\$/.exec(l)![1]!);
const grab = (re: RegExp, s: string) => {
  const m = re.exec(s);
  if (!m) throw new Error(`${re} 가 없다:\n${s}`);
  return m;
};

describe("midM — 싣는 수와 목록", () => {
  it.each(IDS)(
    "%s — 꼴마다 6 이하 · 꼴 둘 이상 · 유형 12 · 적재기가 모두 모은다",
    (id) => {
      const cat = CATALOGS[id].catalog();
      expect(cat.items).toHaveLength(CAP);
      const perTag = new Map<string, number>();
      for (const it of cat.items)
        perTag.set(it.tag, (perTag.get(it.tag) ?? 0) + 1);
      for (const n of perTag.values()) expect(n).toBeLessThanOrEqual(6);
      expect(perTag.size).toBeGreaterThanOrEqual(2);
      expect(targetOf(id).variants).toBe(CAP);
      expect(planned(id)).toHaveLength(CAP);
      expect(
        new Set(problems(id).map((p) => p.content)).size,
      ).toBeLessThanOrEqual(CAP);
    },
  );
  it.each(IDS)(
    "%s — 적재기의 객관식 행에서 정답 자리가 한 번호에 다섯을 넘지 않는다",
    (id) => {
      const mc = buildTargetRows(targetOf(id) as Target, plan.seedBase).filter(
        (r) => hasChoices(r.content),
      );
      for (const m of MARKS)
        expect(
          mc.filter((r) => r.answer.trim() === m).length,
          m,
        ).toBeLessThanOrEqual(Math.max(5, Math.ceil((mc.length * 5) / 12)));
    },
  );
});

describe("midM — 이름 붙은 실수", () => {
  it.each(IDS)(
    "%s — 핵심 실수는 정답과 다르고, 단답형의 오답은 이름 붙은 실수에서만 나온다",
    (id) => {
      for (const b of CATALOGS[id].built()) {
        expect(b.core.length, b.key).toBeGreaterThan(0);
        for (const c of b.core) {
          const hit = b.named.find((x) => x.name === c);
          expect(hit, `${b.key} ${c}`).toBeDefined();
          expect(near(hit!.v, b.answer), `${b.key} ${c}`).toBe(false);
        }
        for (const d of b.body.distractors ?? [])
          expect(
            b.named.some((x) => near(x.v, value(d))),
            `${b.key} 까닭 없는 보기 ${d}`,
          ).toBe(true);
      }
    },
  );
  it("개수 · 넓이의 보기는 0 이상(음수인 개수 · 차는 없다)", () => {
    for (const id of IDS)
      for (const b of CATALOGS[id].built())
        for (const d of b.body.distractors ?? [])
          expect(value(d), b.key).toBeGreaterThanOrEqual(0);
  });
  it("적재기가 내는 행 — 오답이 넷이 안 되는 문항은 객관식 행이 없고, 파생 객관식의 보기는 이름 붙은 실수의 값뿐", () => {
    // 같은 적재 계획에 midN 도 실려 있다 — 이 파일의 유형만 센다
    const mine = new Set(GAP2_MID_M.map((e) => e.key));
    const rows = plan.targets
      .filter((t) => t.typeKeys.some((k) => mine.has(k)))
      .flatMap((t) => buildTargetRows(t as Target, plan.seedBase));
    const mcq = rows.filter((r) => hasChoices(r.content));
    let short = 0;
    let derivedN = 0;
    for (const id of IDS)
      for (const b of CATALOGS[id].built()) {
        const derived = mcq.filter((r) =>
          r.content.startsWith(`${b.body.content}\n`),
        );
        const ds = b.body.distractors ?? [];
        if (ds.length < 4) {
          short += 1;
          expect(derived, `${b.key} 객관식이 나간다`).toEqual([]);
          continue;
        }
        derivedN += 1;
        expect(derived, b.key).toHaveLength(1);
        const vals = choices(derived[0]!.content).map((c) => latexValue(c));
        expect(
          vals.filter((v) => near(v, b.answer)),
          b.key,
        ).toHaveLength(1);
        for (const v of vals.filter((x) => !near(x, b.answer)))
          expect(
            b.named.some((x) => near(x.v, v)),
            `${b.key} 까닭 없는 보기 ${v}`,
          ).toBe(true);
      }
    expect(rows).toHaveLength(short + derivedN * 2);
    expect(short + derivedN).toBe(IDS.length * CAP);
  });
});

describe("midM — 글 · 단원의 도구", () => {
  it.each(IDS)("%s — 수식 밖 TeX · 중1 밖의 도구가 없다", (id) => {
    for (const p of problems(id))
      for (const t of [
        p.content,
        p.answer,
        p.solution,
        ...(p.distractors ?? []),
      ]) {
        expect(strayTex(t), t).toEqual([]);
        expect(t).not.toMatch(
          /닮음|닮은|피타고라스|\\sqrt|제곱근|연립|부등식|쌍대|\$\$/,
        );
        expect(t).not.toMatch(/[!]/);
      }
  });
  it("단원 자리", () => {
    expect(entryOf("M1-121").unitSection).toBe("도수분포표");
    expect(entryOf("M1-122").unitSection).toBe("다각형");
    expect(entryOf("M1-123").unitSection).toBe("정다면체");
    for (const id of IDS) expect(entryOf(id).grade).toBe("중1");
  });
});

// ── M1-121 ──

type TableSpec = { kind: string; rows: string[][] };
/** 발문 · 표만 읽어 가린 칸을 구한다 — (A, B) 를 모두 대어 조건에 맞는 것이 하나뿐인지 본다 */
function solveScore(content: string, table: TableSpec, dk = 0): number[] {
  const k = Number(grab(/모두 다른 학생은 \$(\d+)\$명/, content)[1]) + dk;
  const S = Number(grab(/모두 같은 학생은 \$(\d+)\$명/, content)[1]);
  const [, p, q] = grab(/\$A:B=(\d+):(\d+)\$/, content).map(Number);
  const score = Number(
    grab(/세 번 모두 \$(\d)\$점을 받은 학생은 몇/, content)[1],
  );
  const cell = (sum: number) =>
    table.rows.find((r) => r[0] === String(sum))![1]!;
  expect(cell(3)).toBe("A");
  expect(cell(9)).toBe("B");
  const f6 = Number(cell(6));
  // 합이 6 인 경우를 직접 늘어놓아 «모두 2점»이 몇 명인지 정한다 — 1·2·3 으로 합 6 인 세 점수
  const six: number[][] = [];
  for (const a of [1, 2, 3])
    for (const b of [1, 2, 3])
      for (const c of [1, 2, 3]) if (a + b + c === 6) six.push([a, b, c]);
  const allDiff = six.filter((x) => new Set(x).size === 3).length;
  const allSame = six.filter((x) => new Set(x).size === 1).length;
  expect(allDiff + allSame).toBe(six.length);
  const found: number[] = [];
  for (let A = 0; A <= 60; A += 1)
    for (let B = 0; B <= 60; B += 1) {
      if (A * q! !== B * p!) continue;
      if (A + B + (f6 - k) !== S) continue;
      if (f6 - k < 0) continue;
      found.push(score === 3 ? B : A);
    }
  return found;
}

describe("M1-121 · 세 번의 점수의 합", () => {
  it("표와 발문만 읽어 (A, B) 를 모두 대면 맞는 것은 하나이고 정답과 같다", () => {
    for (const p of problems("M1-121")) {
      const got = solveScore(p.content, p.figureSpec as unknown as TableSpec);
      expect(got, p.content).toHaveLength(1);
      expect(got[0]).toBe(latexValue(p.answer.replace(/\$/g, "")));
    }
  });
  it("모두 다른 학생 수를 바꾸면 답이 바뀌거나 맞는 (A, B) 가 없다", () => {
    for (const b of SCORE_CATALOG.built()) {
      const t = b.body.figureSpec as unknown as TableSpec;
      const ratio = /\$A:B=(\d+):(\d+)\$/.exec(b.body.content)!;
      const d = Number(ratio[1]) + Number(ratio[2]);
      const moved = solveScore(b.body.content, t, d);
      expect(moved.includes(b.answer), b.key).toBe(false);
    }
  });
  it("세 번 모두 2점인 학생을 빼지 않거나, 그 수 대신 «모두 다른» 수를 빼면 답이 틀린다(fix-mid8a)", () => {
    for (const b of SCORE_CATALOG.built()) {
      const f = b.body.facts;
      const r = b.tag === "three" ? f.q! : f.p!;
      const d = f.p! + f.q!;
      expect((f.S! * r) / d, b.key).not.toBe(b.answer);
      expect(((f.S! - f.k!) * r) / d, b.key).not.toBe(b.answer);
    }
  });
  it("배수 · 맞바꿈을 없애도 열두 줄이 모두 다르다", () => {
    const keys = SCORE_CATALOG.built().map((b) => {
      const f = b.body.facts;
      const [ra, ro] = b.tag === "three" ? [f.q!, f.p!] : [f.p!, f.q!];
      return `${ra}:${ro}|${f.f6! / f.k!}|${f.S! / f.k!}`;
    });
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("표의 머리 칸을 칠하지 않는다 — 두 칸 사이 세로줄이 끝까지 보인다(fix-mid9a · r8)", () => {
    for (const b of SCORE_CATALOG.built())
      expect(
        (b.body.figureSpec as { headerFill?: boolean }).headerFill,
        b.key,
      ).toBe(false);
  });
  it("세 번 모두 1점 · 3점을 묻는 꼴이 다 있고, 표에 정답이 없다", () => {
    const tags = new Set(SCORE_CATALOG.built().map((b) => b.tag));
    expect([...tags].sort()).toEqual(["one", "three"]);
    for (const b of SCORE_CATALOG.built()) {
      const t = b.body.figureSpec as unknown as TableSpec;
      expect(t.kind).toBe("table");
      expect(t.rows).toHaveLength(7);
    }
  });
});

// ── M1-122 ──

type Pt = [number, number];
type StarSpec = {
  points: Record<string, Pt>;
  regions?: { shade: { boundary: { seg: [string, string] }[] } };
};
/** 그림 좌표는 소수 넷째 자리에서 끊겨 있다 — 넓이는 상대 오차로 견준다 */
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-4 * Math.abs(b);
const area = (ps: Pt[]) =>
  Math.abs(
    ps.reduce(
      (s, [x, y], i) =>
        s + x * ps[(i + 1) % ps.length]![1] - ps[(i + 1) % ps.length]![0] * y,
      0,
    ),
  ) / 2;
/** 두 직선 (a, b) · (c, d) 의 교점 */
function cross(a: Pt, b: Pt, c: Pt, d: Pt): Pt {
  const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]);
  const t =
    ((a[0] - c[0]) * (c[1] - d[1]) - (a[1] - c[1]) * (c[0] - d[0])) / den;
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
}
/** 그림의 정육각형 꼭짓점만 읽어 대각선의 교점으로 넓이를 잰다 */
function starAreas(spec: StarSpec) {
  const P = (n: string) => spec.points[n]!;
  const [A, B, C, D, E, F] = ["A", "B", "C", "D", "E", "F"].map(P);
  // 가운데 정육각형의 꼭짓점 — 두 정삼각형의 변끼리 만나는 점(차례대로)
  const inner: Pt[] = [
    cross(A!, C!, B!, F!),
    cross(A!, C!, B!, D!),
    cross(C!, E!, B!, D!),
    cross(C!, E!, D!, F!),
    cross(A!, E!, D!, F!),
    cross(A!, E!, B!, F!),
  ];
  const hex = area(inner);
  const tri = area([A!, C!, E!]);
  const star = tri + area([B!, D!, F!]) - hex;
  const tip = area([A!, cross(A!, C!, B!, F!), cross(A!, E!, B!, F!)]);
  const outer = area([A!, B!, C!, D!, E!, F!]);
  const shade = spec.regions
    ? area(spec.regions.shade.boundary.map((s) => P(s.seg[0])))
    : NaN;
  return {
    hex,
    tri,
    star,
    tip,
    outer,
    rest: star - tri,
    diff: star - tri,
    shade,
  };
}
type Areas = ReturnType<typeof starAreas>;
/** 발문에서 주는 도형 — 색칠한 곳의 이름, 또는 «별이 ACE 보다 넓은 만큼» */
function givenOf(c: string): keyof Areas {
  if (c.includes("색칠한 삼각형")) return "tip";
  if (c.includes("색칠한 정육각형")) return "hex";
  if (c.includes("색칠한 정삼각형 $ACE$")) return "tri";
  if (c.includes("색칠한 별 모양")) return "star";
  if (c.includes("넓이보다")) return "diff";
  throw new Error(`주는 도형을 못 읽음: ${c}`);
}
function askedOf(c: string): keyof Areas {
  if (c.includes("가운데 정육각형의 넓이는")) return "hex";
  if (c.includes("정삼각형 $ACE$의 넓이는")) return "tri";
  if (c.includes("별 모양 전체의 넓이는")) return "star";
  if (c.includes("정육각형 $ABCDEF$의 넓이는")) return "outer";
  if (c.includes("뺀 부분의 넓이는")) return "rest";
  throw new Error(`묻는 도형을 못 읽음: ${c}`);
}
const gOf = (c: string) =>
  Number(grab(/\$(\d+)\\,\\mathrm\{cm\}\^\{2\}\$(?:일 때| 넓을 때)/, c)[1]);

describe("M1-122 · 정육각형 안의 별", () => {
  it("그림의 꼭짓점 좌표로 넓이를 재어 주는 도형에 대한 비로 구한 값이 정답 · 색칠한 곳은 주는 도형 그대로", () => {
    for (const p of problems("M1-122")) {
      const s = starAreas(p.figureSpec as unknown as StarSpec);
      const given = givenOf(p.content);
      if (given === "diff") expect(Number.isNaN(s.shade), p.content).toBe(true);
      else expect(close(s.shade, s[given]), p.content).toBe(true);
      const want = (gOf(p.content) * s[askedOf(p.content)]) / s[given];
      expect(
        close(want, latexValue(p.answer.replace(/\$/g, ""))),
        p.content,
      ).toBe(true);
    }
  });
  it("주는 도형을 다른 것으로 읽으면(조각 ↔ 가운데) 답이 바뀐다", () => {
    for (const b of STAR_CATALOG.built()) {
      const s = starAreas(b.body.figureSpec as unknown as StarSpec);
      const given = givenOf(b.body.content);
      const other = given === "tip" ? s.hex : s.tip;
      const want = (gOf(b.body.content) * s[askedOf(b.body.content)]) / other;
      expect(close(want, b.answer), b.key).toBe(false);
    }
  });
  it("«주는 도형 → 묻는 도형»이 모두 다르다 — 넓이만 배로 바꾼 같은 문항이 없다(fix-mid8a)", () => {
    const pairs = STAR_CATALOG.built().map(
      (b) => `${givenOf(b.body.content)}→${askedOf(b.body.content)}`,
    );
    expect(new Set(pairs).size).toBe(pairs.length);
  });
  it("해설의 첫 줄은 평행선 없이 이등변삼각형과 외각으로 작은 삼각형이 정삼각형임을 보인다(동위각 · 엇각을 쓰지 않는다)", () => {
    for (const b of STAR_CATALOG.built()) {
      expect(b.body.solution).not.toMatch(/동위각|엇각|parallel/);
      expect(b.body.solution.split("\n")[0]).toMatch(/외각/);
    }
  });
  it("그림은 정육각형 · 두 정삼각형만 — 넓이를 적은 라벨이 없다", () => {
    for (const b of STAR_CATALOG.built()) {
      const labels = Object.values(
        (b.body.figureSpec as { labels: Record<string, { text: string }> })
          .labels,
      ).map((l) => l.text);
      expect(labels.sort()).toEqual(["A", "B", "C", "D", "E", "F"]);
    }
  });
});

// ── M1-123 ──

/** 한 모서리에 n 개 — 작은 정육면체를 하나하나 대어 칠해진 면의 수를 센다 */
function paint(n: number): number[] {
  const c = [0, 0, 0, 0];
  for (let x = 0; x < n; x += 1)
    for (let y = 0; y < n; y += 1)
      for (let z = 0; z < n; z += 1) {
        const f = [x, y, z].filter((v) => v === 0 || v === n - 1).length;
        c[f]! += 1;
      }
  return c;
}
function solveCube(content: string, shift = 0): number[] {
  const ns: number[] = [];
  const given = /한 모서리에 작은 정육면체가 \$(\d+)\$개씩/.exec(content);
  const two = /두 면만 칠해진 작은 정육면체가 \$(\d+)\$개였다/.exec(content);
  for (let n = 3; n <= 20; n += 1) {
    if (given && n === Number(given[1]) + shift) ns.push(n);
    if (two && paint(n)[2] === Number(two[1]) + shift) ns.push(n);
  }
  return ns.map((n) => {
    const c = paint(n);
    if (content.includes("어느 면도 칠해지지 않은")) return c[0]!;
    if (content.includes("세 면이 칠해진 작은 정육면체의 개수의 차"))
      return Math.abs(c[1]! - c[3]!);
    return Math.abs(c[1]! - c[2]!);
  });
}

describe("M1-123 · 겉면을 칠한 정육면체", () => {
  it("작은 정육면체를 하나하나 세어 구한 값이 정답 하나", () => {
    for (const p of problems("M1-123")) {
      const got = solveCube(p.content);
      expect(got, p.content).toHaveLength(1);
      expect(got[0]).toBe(latexValue(p.answer.replace(/\$/g, "")));
    }
  });
  it("주어진 수를 바꾸면(한 모서리 하나 · 두 면 열둘) 답이 바뀐다", () => {
    for (const b of CUBE_CATALOG.built()) {
      const got = solveCube(b.body.content, b.tag === "n" ? 1 : 12);
      expect(got).toHaveLength(1);
      expect(got[0], b.key).not.toBe(b.answer);
    }
  });
  it("답이 세 면 · 두 면만 · 한 면만 칠해진 개수 그대로가 아니다(fix-mid8a 28 · 30)", () => {
    for (const b of CUBE_CATALOG.built()) {
      const n =
        b.tag === "n"
          ? Number(/\$(\d+)\$개씩/.exec(b.body.content)![1])
          : [...Array(20).keys()].find(
              (k) =>
                paint(k)[2] ===
                Number(
                  /칠해진 작은 정육면체가 \$(\d+)\$개였다/.exec(
                    b.body.content,
                  )![1],
                ),
            )!;
      const c = paint(n);
      for (const kind of [1, 2, 3]) expect(c[kind], b.key).not.toBe(b.answer);
    }
  });
  it("두 면만 칠해진 수로 주는 꼴은 해설이 모서리의 개수로 나눠 한 모서리의 개수를 구한다", () => {
    for (const b of CUBE_CATALOG.built().filter((x) => x.tag === "rev"))
      expect(b.body.solution).toMatch(/\\div 12=/);
  });
});
