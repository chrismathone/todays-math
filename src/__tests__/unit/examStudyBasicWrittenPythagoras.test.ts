import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type { ExamStudyGeneration } from "@/contracts/examStudy.contract";
import { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m2BasicPythagoras } from "@/lib/examStudy/families/reasoning/m2BasicPythagoras";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "pythagoras-local-test",
      role: "director",
      approvalStatus: "approved",
      menus: ["bank"],
      branchRole: "teacher",
      branchId: "local-test",
    },
  }),
}));
vi.mock("@/lib/db", () => ({
  db: new Proxy(
    {},
    {
      get() {
        throw Error("Practice must stay local");
      },
    },
  ),
}));

beforeEach(() => {
  vi.stubEnv("AUTH_URL", "http://localhost");
  vi.stubEnv("STUDIO_ENGINE_URL", "");
  vi.stubEnv("VERCEL", "");
});
afterEach(() => vi.unstubAllEnvs());

const grade = "중2";
const section = "피타고라스 정리";
const [extension, alignment] = m2BasicPythagoras.map(createReasoningFamily);
const legacy = "reasoning-m2-lesson-c-triples";
type Point = readonly [number, number];
const distance = ([x, y]: Point, [u, v]: Point) => Math.hypot(x - u, y - v);

it("checks all extension cases against coordinates and strict diagrams", async () => {
  const orders = new Set<number>();
  const prompts = new Set<string>();
  for (let i = 0; i < 32; i++) {
    const item = extension.generate(0, i);
    expect(extension.verify(item).valid).toBe(true);
    prompts.add(item.content);
    const [horizontal, vertical, added] = [
      ...item.content.matchAll(/=(\d+)\$/g),
    ].map(([, value]) => Number(value));
    const spec = item.figureSpec!;
    const { A, B, C, D, E } = spec.points as Record<string, Point>;
    expect(spec.segments).toEqual({
      AB: ["A", "B"],
      BD: ["B", "D"],
      AC: ["A", "C"],
      CE: ["C", "E"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      BE: ["B", "E"],
    });
    expect(spec.angles).toMatchObject({
      rightA: { vertex: "A", points: ["B", "C"], right: true },
    });
    const scale = distance(A, B) / horizontal;
    expect(B[0] - A[0]).toBeGreaterThan(0);
    expect(D[0] - B[0]).toBeGreaterThan(0);
    expect(C[1]).toBeLessThan(A[1]);
    expect(E[1]).toBeLessThan(C[1]);
    expect(A[1]).toBe(B[1]);
    expect(B[1]).toBe(D[1]);
    expect(A[0]).toBe(C[0]);
    expect(C[0]).toBe(E[0]);
    expect(distance(A, C) / scale).toBeCloseTo(vertical);
    expect(distance(B, D) / scale).toBeCloseTo(added);
    expect(distance(C, E) / scale).toBeCloseTo(added);
    const before = distance(B, C) / scale;
    const afterC = distance(C, D) / scale;
    const afterB = distance(B, E) / scale;
    const increases = [...item.answer.matchAll(/\$(\d+)\$/g)].map(([, value]) =>
      Number(value),
    );
    expect(increases[0]).toBeCloseTo(afterC ** 2 - before ** 2);
    expect(increases[1]).toBeCloseTo(afterB ** 2 - before ** 2);
    const order = Math.sign(increases[0] - increases[1]);
    orders.add(order);
    const decision =
      order === 0
        ? "길이는 같다"
        : order > 0
          ? String.raw`\mathrm{CD}}$의 길이가 더 길다`
          : String.raw`\mathrm{BE}}$의 길이가 더 길다`;
    expect(item.answer).toContain(decision);
    const rendered = await renderFigureSpec(spec, { strict: true });
    if (!rendered.ok) throw Error(rendered.error);
    expect(rendered.svg).toMatch(/<svg\b/);
    expect(rendered.droppedDimensions ?? []).toEqual([]);
    expect(
      extension.verify({ ...item, figureSpec: { ...spec, angles: {} } }).valid,
    ).toBe(false);
    expect(
      extension.verify({
        ...item,
        content: item.content.replace("각각 연장하여", "각각 따라"),
      }).valid,
    ).toBe(false);
  }
  expect(prompts.size).toBe(32);
  expect(orders).toEqual(new Set([-1, 0, 1]));
}, 60_000);

it("reconstructs the second half-plane independently and checks print and partial credit", () => {
  const decisions = new Set<boolean>();
  const prompts = new Set<string>();
  for (const family of [alignment, extension]) {
    for (let i = 0; i < 32; i++) {
      const item = family.generate(0, i);
      const rubric = item.rubric;
      if (!rubric || rubric.revision !== 2)
        throw Error("Expected an R2 rubric");
      expect(rubric.criteria.map((criterion) => criterion.points)).toEqual([
        2, 2, 1,
      ]);
      expect(
        rubric.criteria
          .slice(0, 2)
          .map((criterion) =>
            criterion.scoring.partial.map((mark) => mark.points),
          ),
      ).toEqual([[1], [1]]);
      expect(item.solution).not.toMatch(/^\s*(?:\d+[.)]|[①②③])/m);
      for (const [, math] of [item.content, item.answer, item.solution]
        .join("\n")
        .matchAll(/\$([^$]+)\$/g)) {
        expect(() =>
          katex.renderToString(math, { strict: "error" }),
        ).not.toThrow();
      }
      if (family !== alignment) continue;
      expect(item.figureSpec).toBeNull();
      expect(family.verify(item).valid).toBe(true);
      prompts.add(item.content);
      const [left, whole, nearArea, farArea] = [
        ...item.content.matchAll(/=(\d+)\$|\$(\d+)\$/g),
      ].map(([, length, area]) => Number(length ?? area));
      const [b, c, d] = [
        [left, 0],
        [whole, 0],
        [left, 2],
      ] as const;
      // Intersect the two distance circles on the half-plane opposite D.
      const gap = c[0] - b[0];
      const projection = (nearArea - farArea + gap * gap) / (2 * gap);
      const height = Math.sqrt(nearArea - projection * projection);
      const e = [b[0] + projection, -height] as const;
      expect(0 < b[0] && b[0] < c[0] && e[1] < 0 && d[1] > 0).toBe(true);
      expect(distance(b, e) ** 2).toBeCloseTo(nearArea);
      expect(distance(c, e) ** 2).toBeCloseTo(farArea);
      const determinant = (e[0] - b[0]) * (d[1] - b[1]);
      const aligned = Math.abs(determinant) < 1e-9;
      decisions.add(aligned);
      expect(item.answer.endsWith(aligned ? "있다." : "있지 않다.")).toBe(true);
      expect(
        family.verify({
          ...item,
          content: item.content.replace("내부", "연장선"),
        }).valid,
      ).toBe(false);
      expect(
        family.verify({
          ...item,
          content: item.content.replace("양쪽", "같은 쪽"),
        }).valid,
      ).toBe(false);
      expect(
        family.verify({
          ...item,
          content: item.content.replace("에 수직이다", "와 만난다"),
        }).valid,
      ).toBe(false);
    }
  }
  expect(prompts.size).toBe(32);
  expect(decisions).toEqual(new Set([true, false]));
});

it("delivers ten from three exact-lesson strategies and resolves their print identity", async () => {
  expect(
    buildUnitCodePrefixes(CURRICULUM_UNITS).find(
      ({ prefix }) => prefix === "J20801",
    ),
  ).toMatchObject({ grade, chapter: "8. 피타고라스 정리", section });
  const url = "http://localhost/api/exam/practice";
  const res = await GET(
    new Request(`${url}?course=${encodeURIComponent(grade)}`),
  );
  const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
    await res.json();
  const familyIds = data.families
    .filter(
      (family) =>
        family.unitSections.includes(section) &&
        family.difficulties.includes("기본") &&
        family.formats.includes("서술형"),
    )
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([legacy, extension.id, alignment.id]),
  );
  const request = (path: string, body: unknown) =>
    new Request(url + path, {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  for (const seed of [1, 3, 18, 37, 79, 102]) {
    const body = {
      course: grade,
      format: "서술형",
      difficulty: "기본",
      count: 10,
      maxPerFamily: 4,
      seed,
      familyIds,
      preferDistinctFamilies: true,
    };
    const { data: result }: { data: ExamStudyGeneration } = await (
      await POST(request("", body))
    ).json();
    expect(result.status).toBe("complete");
    expect(result.deliveredCount).toBe(10);
    expect(
      new Set(result.questions.slice(0, 3).map(({ familyId }) => familyId)),
    ).toEqual(new Set(familyIds));
    expect(
      familyIds
        .map(
          (id) =>
            result.questions.filter(({ familyId }) => id === familyId).length,
        )
        .sort(),
    ).toEqual([3, 3, 4]);
    expect(
      new Set(result.questions.map(({ contentDigest }) => contentDigest)).size,
    ).toBe(10);
    const replay = await resolvePrint(
      request("/resolve", {
        recipe: result.recipe,
        expectedDigest: result.digest,
      }),
    );
    expect(await replay.json()).toEqual({
      data: { digest: result.digest, deliveredCount: 10 },
    });
  }
}, 60_000);
