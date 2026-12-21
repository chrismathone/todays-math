import katex from "katex";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/exam/practice/route";
import { POST as resolvePrint } from "@/app/api/exam/practice/resolve/route";
import type {
  ExamStudyDraft,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { m1LowerPrimePowers } from "@/lib/examStudy/families/reasoning/m1LowerPrimePowers";
import type { loadStudyCatalog } from "@/lib/examStudy/runtime";
import { buildUnitCodePrefixes } from "@/lib/problemCode";
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: async () => ({
    user: {
      id: "prime-powers-local-test",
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

const grade = "중1";
const section = "소수와 거듭제곱";
const [primeFamily, powerFamily] = m1LowerPrimePowers.map(
  createReasoningFamily,
);
const existing = "reasoning-m1-lesson-lower-prime-squares";

function checkRubric(item: ExamStudyDraft) {
  expect(item.figureSpec).toBeNull();
  const rubric = item.rubric;
  if (!rubric || rubric.revision !== 2) throw Error("Expected an R2 rubric");
  expect(rubric.criteria.map(({ points }) => points)).toEqual([2, 2, 1]);
  for (const criterion of rubric.criteria.filter(
    ({ role }) => role === "method",
  )) {
    expect(criterion.scoring.partial.map(({ points }) => points)).toEqual([1]);
  }
  expect(item.solution).not.toMatch(/^\s*(?:\d+[.)]|[①②③])/m);
  const printable = [
    item.content,
    item.solution,
    item.answer,
    ...rubric.criteria.map(({ expected }) => expected),
  ].join("\n");
  for (const [, math] of printable.matchAll(/\$([^$]+)\$/g)) {
    expect(() => katex.renderToString(math, { strict: "error" })).not.toThrow();
  }
}

function properDivisors(value: number) {
  return Array.from({ length: value - 2 }, (_, index) => index + 2).filter(
    (candidate) => value % candidate === 0,
  );
}

it("checks the missed divisor and the entire prime certificate in both verdicts", () => {
  const verdicts = new Set<boolean>();
  const prompts = new Set<string>();
  let changedVerdict = false;
  for (let index = 0; index < 42; index++) {
    const item = primeFamily.generate(0, index);
    prompts.add(item.content);
    if (item.parameters.squarePrimeOrder) {
      const n = Number(/\$n=(\d+)\$/.exec(item.content)![1]);
      const square = n * (n + 2) + 1;
      const prime = properDivisors(square)[0];
      const [shownPrime, shownExponent] = [
        ...item.answer.matchAll(/\$(\d+)\$/g),
      ].map((match) => Number(match[1]));
      expect(shownPrime).toBe(prime);
      expect(shownExponent).toBeGreaterThan(0);
      expect(square % prime ** shownExponent).toBe(0);
      expect(square % prime ** (shownExponent + 1)).not.toBe(0);
      expect(primeFamily.verify(item).valid).toBe(true);
      expect(
        primeFamily.verify({
          ...item,
          content: item.content.replace("가장 작은", "가장 큰"),
        }).valid,
      ).toBe(false);
      checkRubric(item);
      continue;
    }
    const n = Number(/\$n=(\d+)\$일 때/.exec(item.content)![1]);
    const base = n * (n + 2);
    const accusedDivisors = [n, n + 2];
    expect(
      accusedDivisors.every(
        (d) => (base - 1) % d !== 0 && (base + 1) % d !== 0,
      ),
    ).toBe(true);
    expect(properDivisors(base + 1)).toContain(n + 1);
    const remaining = properDivisors(base - 1);
    const prime = remaining.length === 0;
    if (prime) {
      const [, from, limit, list] =
        /\$(\d+)\$부터 \$(\d+)\$까지 차례로 나눈 나머지는 \$([\d, ]+)\$/.exec(
          item.solution,
        )!;
      const first = Number(from);
      const last = Number(limit);
      expect(first).toBe(2);
      expect(last * last <= base - 1 && (last + 1) ** 2 > base - 1).toBe(true);
      const remainders = Array.from(
        { length: last - first + 1 },
        (_, offset) => (base - 1) % (first + offset),
      );
      expect(list.split(/,\s*/).map(Number)).toEqual(remainders);
      expect(remainders.every((value) => value > 0)).toBe(true);
      changedVerdict = true;
    } else {
      const witnesses = [
        ...item.solution.matchAll(/\$(\d+)=(\d+)\\times(\d+)\$/g),
      ];
      expect(
        witnesses.some(
          ([, value, first, second]) =>
            Number(value) === base - 1 &&
            Number(first) * Number(second) === base - 1 &&
            remaining.includes(Number(first)) &&
            remaining.includes(Number(second)),
        ),
      ).toBe(true);
    }
    expect(item.answer).toContain(
      prime ? "나는 소수이다." : "나는 합성수이다.",
    );
    expect(primeFamily.verify(item).valid).toBe(true);
    expect(
      primeFamily.verify({
        ...item,
        content: item.content.replace("(n+2)+1", "(n+2)-1"),
      }).valid,
    ).toBe(false);
    verdicts.add(prime);
    checkRubric(item);
  }
  expect(prompts.size).toBe(42);
  expect(verdicts).toEqual(new Set([true, false]));
  expect(changedVerdict).toBe(true);
});

it("counts color strings independently and checks when the two rules first differ", () => {
  const prompts = new Set<string>();
  for (let index = 0; index < 48; index++) {
    const item = powerFamily.generate(0, index);
    prompts.add(item.content);
    if (item.parameters.alternating) {
      const [warm, cool, size] = [...item.content.matchAll(/\$(\d+)\$/g)].map(
        (match) => Number(match[1]),
      );
      const palettes = ["ABCDE".slice(0, warm), "VWXYZ".slice(0, cool)];
      const expected = palettes.map((_, first) => {
        let rows = [""];
        for (let i = 0; i < size; i++)
          rows = rows.flatMap((row) =>
            [...palettes[(i + first) % 2]].map((color) => row + color),
          );
        return new Set(rows).size;
      });
      const shown = [
        ...item.answer.matchAll(/\$(\d+)\^\{(\d+)\}\\times(\d+)\^\{(\d+)\}\$/g),
      ].map((match) => {
        const [a, aCount, b, bCount] = match.slice(1).map(Number);
        return a ** aCount * b ** bCount;
      });
      expect(shown).toEqual(expected);
      expect(item.answer.endsWith("두 수는 같다.")).toBe(
        expected[0] === expected[1],
      );
      expect(powerFamily.verify(item).valid).toBe(true);
      expect(
        powerFamily.verify({
          ...item,
          content: item.content.replace("서로 다른 종류", "같은 종류"),
        }).valid,
      ).toBe(false);
      checkRubric(item);
      continue;
    }
    const [, warm, cool, length] =
      /\$(\d+)\$가지,.*\$(\d+)\$가지 있다\..*칸이 \$(\d+)\$개일 때/.exec(
        item.content,
      )!;
    const [a, b, n] = [warm, cool, length].map(Number);
    const palette = "ABCDE".slice(0, a) + "VWXYZ".slice(0, b);
    for (const size of [1, 2, n]) {
      let rows = [""];
      for (let position = 0; position < size; position++) {
        rows = rows.flatMap((prefix) =>
          [...palette].map((color) => prefix + color),
        );
      }
      const restricted = rows.filter((row) => /^[A-E]+$|^[V-Z]+$/.test(row));
      expect(rows.length).toBe((a + b) ** size);
      expect(restricted.length).toBe(a ** size + b ** size);
      expect(rows.length === restricted.length).toBe(size === 1);
      if (size > 1) {
        const witness = "A" + "V".repeat(size - 1);
        expect(rows).toContain(witness);
        expect(restricted).not.toContain(witness);
      }
    }
    expect(item.answer).toContain(`$${a + b}^{${n}}$`);
    expect(item.answer).toContain(`$${a}^{${n}}+${b}^{${n}}$`);
    expect(item.answer).toContain("한 개일 때만 같다.");
    expect(powerFamily.verify(item).valid).toBe(true);
    expect(
      powerFamily.verify({
        ...item,
        content: item.content.replace("써도 된다", "쓸 수 없다"),
      }).valid,
    ).toBe(false);
    expect(
      powerFamily.verify({
        ...item,
        content: item.content.replace(
          "들어 있는 색은 없다",
          "들어 있는 색도 있다",
        ),
      }).valid,
    ).toBe(false);
    checkRubric(item);
  }
  expect(prompts.size).toBe(48);
});

it("serves ten distinct questions across the three written strategies and resolves them for print", async () => {
  const unit = buildUnitCodePrefixes(CURRICULUM_UNITS).find(
    ({ prefix }) => prefix === "J10101",
  );
  expect(unit).toMatchObject({ grade, chapter: "1. 소인수분해", section });
  const url = "http://localhost/api/exam/practice";
  const catalog = await GET(
    new Request(`${url}?course=${encodeURIComponent(grade)}`),
  );
  const { data }: { data: Awaited<ReturnType<typeof loadStudyCatalog>> } =
    await catalog.json();
  const familyIds = data.families
    .filter(
      (row) =>
        row.unitSections.includes(section) &&
        row.difficulties.includes("심화하") &&
        row.formats.includes("서술형"),
    )
    .map(({ id }) => id);
  expect(new Set(familyIds)).toEqual(
    new Set([existing, primeFamily.id, powerFamily.id]),
  );
  const choices = data.families.filter(
    (row) =>
      row.unitSections.includes(section) && row.formats.includes("객관식"),
  );
  for (const key of [
    "power-distance-on-a-shared-scale",
    "second-composite-after-skipping-one-sieve-prime",
  ]) {
    expect(choices.some(({ id }) => id.endsWith(key))).toBe(true);
  }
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
      difficulty: "심화하",
      count: 10,
      maxPerFamily: 4,
      seed,
      familyIds,
      preferDistinctFamilies: true,
    };
    const response = await POST(request("", body));
    expect(response.status).toBe(200);
    const { data: result }: { data: ExamStudyGeneration } =
      await response.json();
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
