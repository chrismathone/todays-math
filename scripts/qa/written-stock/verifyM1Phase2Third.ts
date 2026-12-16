import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { possibleRepeat, statementKeys } from "./shape";

const endpoint = {
  method: "POST",
  path: "/api/problems/reasoning/adopt",
  contentType: "application/json",
};
const origin = `http://localhost${endpoint.path}`;
const seed = 20261216;
const records = (draft: ExamStudyDraft) =>
  [...draft.content.matchAll(/\$([^$]+)\$/g)].map(([, m]) => m);

function checkReadings(draft: ExamStudyDraft) {
  const [equation, originalInput, low, high, first, second] = records(draft);
  const [, leftScale, rightScale] = /^(\d+)x\+a=(-\d*)x\+b$/.exec(equation)!;
  const left = Number(leftScale);
  const right = rightScale === "-" ? -1 : Number(rightScale);
  const t = Number(originalInput.slice(2));
  const [lo, hi] = [Number(low), Number(high)];
  // Work backwards from the proposed root. At a root both sides equal the
  // same value. Starting from either recorded value determines that common
  // value on the left, then the right-side recording independently checks it.
  const matches = [Number(first), Number(second)].flatMap((x) =>
    [lo, hi].flatMap((record) => {
      const value = record + left * (x - t);
      const r = value + right * (t - x);
      if (r !== lo + hi - record) return [];
      return [{ x, a: value - left * x, b: value - right * x, value, record }];
    }),
  );
  assert.equal(matches.length, 1);
  const [{ x, a, b, value, record }] = matches;
  assert.equal(draft.answer, `해 $x=${x}$, 상수 $a=${a}$, $b=${b}$`);
  assert(draft.solution.includes(`우변은 $${lo + hi - record}$`));
  assert(draft.solution.includes(`=${value}$`));
  return record === lo ? "left-small" : "left-large";
}

function checkRounding(draft: ExamStudyDraft) {
  const digits = (s: string) => Number(s.replace(".", ""));
  const [equation, firstCandidate, secondCandidate, thirdCandidate] =
    records(draft);
  const candidates = [firstCandidate, secondCandidate, thirdCandidate];
  const [, a, b] = /^2x\+(\d+\.\d\d)=x\+(\d+\.\d\d)$/.exec(equation)!;
  const first: string[] = [];
  const second: string[] = [];
  const exact: string[] = [];
  const round = (n: number) => {
    const remainder = n % 10;
    return n - remainder + (remainder >= 5 ? 10 : 0);
  };
  for (const c of candidates) {
    const x = digits(c);
    const lhs = x + x + digits(a);
    const rhs = x + digits(b);
    const gap = Math.abs(lhs - rhs);
    if (round(lhs) === round(rhs)) first.push(c);
    if (round(gap) === 0) second.push(c);
    if (lhs === rhs) exact.push(c);
    assert(draft.solution.includes(`$x=${c}$에서`));
    assert(
      draft.solution.includes(`=${(gap / 100).toFixed(2)}$이고 반올림하면`),
    );
  }
  assert.equal(exact.length, 1);
  const firstOnly = first.find((x) => !second.includes(x));
  assert(firstOnly && second.some((x) => !first.includes(x)));
  const list = (ns: string[]) => ns.map((n) => `$${n}$`).join(", ");
  assert.equal(
    draft.answer,
    `가 방식 ${list(first)}, 나 방식 ${list(second)}, 실제 해 $x=${exact[0]}$`,
  );
  return digits(firstOnly) < digits(exact[0])
    ? "first-only-below"
    : "first-only-above";
}

function checkGraph(draft: ExamStudyDraft) {
  const math = records(draft);
  const [point] = math;
  const [u, v] = point.match(/-?\d+/g)!.map(Number);
  const scale = Number(math.find((formula) => /^\d+$/.test(formula)));
  assert(scale > 1);
  const candidates = new Map<number, number>();
  // The two possible signs of the coordinate differences define two lines.
  // Solve both line–curve intersections from their full quadratic polynomials.
  for (const s of [-scale, scale]) {
    const b = v - s * u;
    const c = -u * v;
    const squareRoot = Math.sqrt(b * b - 4 * s * c);
    assert(Number.isInteger(squareRoot));
    for (const sign of [-1, 1]) {
      const x = (-b + sign * squareRoot) / (2 * s);
      if (x === u || x === 0) continue;
      const y = (u * v) / x;
      assert(Math.abs(Math.abs(y - v) - scale * Math.abs(x - u)) < 1e-10);
      candidates.set(x, y);
    }
  }
  const actual = draft.answer.split(", ").map((entry) => {
    const [, x, y] = /^\$\(([^,]+),(-?\d+)\)\$$/.exec(entry)!;
    const frac = /^(-?)\\frac\{(\d+)\}\{(\d+)\}$/.exec(x);
    return [
      frac
        ? ((frac[1] ? -1 : 1) * Number(frac[2])) / Number(frac[3])
        : Number(x),
      Number(y),
    ];
  });
  assert.deepEqual(
    actual,
    [...candidates].sort(([x], [y]) => x - y),
  );
  assert.equal(draft.solution.includes("겹치므로 제외"), candidates.size === 1);
  return `${v < 0 ? "negative" : "positive"}-${candidates.size}`;
}

const cells = [
  {
    code: "J10304",
    chapter: "3. 방정식",
    section: "방정식과 그 해",
    difficulty: "심화중",
    incumbents: ["reasoning-m1-reach-coefficient-pairs"],
    families: [
      [
        "unlabelled-equation-readings",
        checkReadings,
        32,
        ["m1-03-04-c2", "m1-03-04-c4"],
        ["m1-03-01-c3", "m1-02-04-c6", "m1-02-03-c5"],
      ],
      [
        "rounded-equation-tests",
        checkRounding,
        24,
        ["m1-03-04-c4"],
        ["m1-03-01-c3", "e5-2-1-6-c1", "e4-2-3-7-c1"],
      ],
    ],
  },
  {
    code: "J10405",
    chapter: "4. 그래프와 비례",
    section: "반비례 관계 y=a/x의 그래프",
    difficulty: "심화상",
    incumbents: ["reasoning-m1-machine-order", "reasoning-m1-missing-columns"],
    families: [
      [
        "inverse-graph-coordinate-change",
        checkGraph,
        24,
        ["m1-04-05-c3", "m1-04-05-c4"],
        [
          "m1-04-01-c7",
          "m1-04-02-c6",
          "m1-02-02-c4",
          "m1-02-04-c1",
          "m1-02-04-c6",
          "m1-03-05-c3",
        ],
      ],
    ],
  },
] as const;

type Operating = {
  unit: { problemCodePrefix: string };
  rows: {
    problemCode: string;
    familyKey: string;
    reviewStatus: string;
    difficulty: string;
    actualFormat: string | null;
    content: string;
    solution: string;
  }[];
}[];

async function main() {
  const directory = process.argv[2];
  assert(directory, "Provide the parity artifact directory.");
  const audit = JSON.parse(
    readFileSync(join(directory, "phase2-operating-audit.json"), "utf8"),
  ) as {
    cells: {
      code: string;
      difficulty: string;
      format: string;
      rows: number;
      questions: number;
      families: number;
    }[];
  };
  const before = JSON.parse(
    readFileSync(join(directory, "approval-before.json"), "utf8"),
  ) as {
    verified: {
      code: string;
      difficulty: string;
      id: string;
      family: string;
      digest: string;
    }[];
  };
  const operating: Operating = JSON.parse(
    readFileSync(
      join(directory, "phase2-third-m1/operating-readonly.json"),
      "utf8",
    ),
  );
  const registry = await loadStudyFamilies();
  const { prepareReasoningAdoption } = await loadReasoningChecks();
  const requests = [];
  const proofs = [];
  const baselines = [];
  const compositions = [];
  for (const cell of cells) {
    const { code, chapter, section, difficulty, incumbents } = cell;
    const lessonKey = ["중1", chapter, section].join("::");
    const baseline = audit.cells.find(
      (row) =>
        row.code === code &&
        row.format === "descriptive" &&
        row.difficulty === difficulty,
    );
    assert(baseline);
    assert.deepEqual(
      [baseline.rows, baseline.questions, baseline.families],
      Array(3).fill(incumbents.length),
    );
    const rows = operating.find(
      ({ unit }) => unit.problemCodePrefix === code,
    )?.rows;
    assert(rows?.length);
    const incumbentKeys = incumbents.map((id) => `reasoning:${id}`).sort();
    const target = rows.filter(
      (r) =>
        r.difficulty === difficulty &&
        r.actualFormat === "descriptive" &&
        r.reviewStatus === "approved",
    );
    assert.deepEqual(target.map((r) => r.familyKey).sort(), incumbentKeys);
    const verified = before.verified.filter(
      (row) => row.code.startsWith(`${code}-`) && row.difficulty === difficulty,
    );
    assert.deepEqual(verified.map((r) => r.family).sort(), incumbentKeys);
    assert.deepEqual(
      verified.map((r) => r.code).sort(),
      target.map((r) => r.problemCode).sort(),
    );
    baselines.push({
      ...baseline,
      verified,
      operatingRowsCompared: rows.length,
      approvedAfterAdoptionAndReview: 3,
    });

    const ids = cell.families.map(([name]) => `reasoning-m1-phase2-${name}`);
    const peers = registry
      .filter((f) => f.course === "중1" && f.unitSections.includes(section))
      .flatMap((f) =>
        Array.from(
          { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 32 },
          (_, i) => ({
            id: f.id,
            key: statementKeys(
              f.generate(
                f.paramDomain.kind === "finite" ? seed : seed + i,
                f.paramDomain.kind === "finite" ? i : 0,
              ),
            ),
          }),
        ),
      );
    const operatingKeys = rows.map((r) => ({
      id: r.problemCode,
      key: statementKeys(r),
    }));
    for (const [name, check, size, targets, prerequisites] of cell.families) {
      const familyId = `reasoning-m1-phase2-${name}`;
      const family = registry.find((f) => f.id === familyId);
      assert(family?.paramDomain.kind === "finite");
      const variants = family.paramDomain.enumerate();
      assert.equal(variants.length, size);
      const branches: Record<string, number> = {};
      const cueMatches = new Map<string, string>();
      for (const [i, params] of variants.entries()) {
        const draft: ExamStudyDraft = family.generate(0, i);
        assert.deepEqual(draft.parameters, params);
        assert(family.verify(draft).valid);
        const branch = check(draft);
        branches[branch] = (branches[branch] ?? 0) + 1;
        const key = statementKeys(draft);
        for (const peer of [...peers, ...operatingKeys]) {
          if (peer.id === familyId) continue;
          const match = possibleRepeat(key, peer.key);
          assert.notEqual(
            match,
            "numeric-stem",
            `${familyId} matches ${peer.id}`,
          );
          if (match) cueMatches.set(peer.id, match);
        }
        assert(draft.solution.split("\n").length >= 5);
        assert(!/[?？]|^\s*\d+[.)]/m.test(draft.solution));
        const rubric = draft.rubric;
        assert(rubric?.revision === 2);
        const methods = rubric.criteria.filter((c) => c.role === "method");
        assert.equal(rubric.totalPoints, 2 * methods.length + 1);
        methods.forEach((method, index) => {
          assert.equal(method.points, 2);
          assert.equal(method.scoring.partial[0].points, 1);
          assert.deepEqual(
            method.carryForward.fromFactKeys,
            methods.slice(0, index).map((m) => m.factKey),
          );
          assert.equal(method.carryForward.rule, "preserve-method-points");
        });
      }
      proofs.push({
        code,
        familyId,
        size,
        branches,
        targets,
        prerequisites,
        cueMatches: [...cueMatches],
        registryComparedPerVariant: peers.filter((p) => p.id !== familyId)
          .length,
      });
    }

    const query = {
      course: "중1",
      format: "서술형",
      maxPerFamily: 1,
      difficulty,
    } as const;
    const batch = await generate(new Request(origin), {
      ...query,
      familyIds: ids,
      seed,
      count: ids.length,
    });
    assert.equal(batch.status, "complete");
    const request = reasoningAdoptionRequestSchema.parse({
      recipe: batch.recipe,
      expectedDigest: batch.digest,
      itemIds: batch.questions.map((q) => q.id),
    });
    const selected = prepareReasoningAdoption(request, batch);
    assert.equal(selected.length, ids.length);
    const expected = selected.map((row, i) => {
      const item = batch.questions[i];
      const spec = cell.families.find(
        ([name]) => item.familyId === `reasoning-m1-phase2-${name}`,
      );
      assert(spec);
      const [, , , targets, prerequisites] = spec;
      const familyKey = `reasoning:${item.familyId}`;
      assert.equal(row.familyKey, familyKey);
      assert(!rows.some((r) => r.familyKey === familyKey));
      assert.equal(
        [row.unit.grade, row.unit.chapter, row.unit.section].join("::"),
        lessonKey,
      );
      assert.equal(row.actualFormat, "descriptive");
      assert.equal(row.difficulty, difficulty);
      assert.deepEqual(row.metadata.details.conceptLinks, [
        ...targets.map((id) => ({ id, role: "target" })),
        ...prerequisites.map((id) => ({ id, role: "prerequisite" })),
      ]);
      return {
        familyId: item.familyId,
        stockId: row.externalId,
        lessonKey,
        difficulty,
        contentDigest: item.contentDigest,
      };
    });
    requests.push({
      grade: query.course,
      request,
      expected,
      representatives: batch.questions,
    });

    for (const replaySeed of [1, 18, 79]) {
      const familyIds = [...incumbents, ...ids];
      const batch = await generate(new Request(origin), {
        ...query,
        familyIds,
        seed: replaySeed,
        count: 3,
        preferDistinctFamilies: true,
      });
      assert.equal(batch.status, "complete");
      assert.deepEqual(
        new Set(batch.questions.map((item) => item.familyId)),
        new Set(familyIds),
      );
      compositions.push({
        code,
        seed: replaySeed,
        families: batch.questions.map((item) => item.familyId),
      });
    }
  }
  console.log(
    JSON.stringify(
      { version: 1, endpoint, requests, baselines, proofs, compositions },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
