import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

function numbersInMath(content: string) {
  return [...content.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
}

function orders(cards: number[]): number[][] {
  return cards.length
    ? cards.flatMap((card, i) =>
        orders(cards.filter((_, j) => i !== j)).map((order) => [
          card,
          ...order,
        ]),
      )
    : [[]];
}

const allOrders = orders([0, 1, 2, 3, 4]);

function checkCards(draft: ExamStudyDraft) {
  const [x, ...values] = numbersInMath(draft.content);
  const halfUnits = (tex: string) => {
    const m = /^(-?)\\frac\{(\d+)\}\{2\}$/.exec(tex);
    return m ? (m[1] ? -1 : 1) * Number(m[2]) : 2 * Number(tex);
  };
  const initial = halfUnits(x.split("=")[1]);
  const [a, b, c, d, scale, finish] = values.map(halfUnits);
  const cards = [a, b, c, d];
  const groups = new Set<string>();
  const winners = [];
  for (const order of allOrders) {
    // Run the operations in printed order, including all orders within a group.
    const result = order.reduce(
      (n, i) => (i === 4 ? (n * scale) / 2 : n + cards[i]),
      initial,
    );
    if (result !== finish) continue;
    winners.push(order);
    groups.add(
      order
        .slice(0, order.indexOf(4))
        .sort()
        .map((i) => "가나다라"[i])
        .join("와 "),
    );
  }
  assert.deepEqual([...groups].sort(), draft.answer.split(" / ").sort());
  assert(groups.size >= 2);
  assert(winners.some((order) => order.indexOf(2) < order.indexOf(4)));
  assert(winners.some((order) => order.indexOf(2) > order.indexOf(4)));
  // Without scaling an addition differently by position, every order agrees.
  assert.notEqual((initial * scale) / 2 + a + b + c + d, finish);
}

function checkCommonValue(draft: ExamStudyDraft) {
  const [a, u, b, v, limit] = [...draft.content.matchAll(/\d+/g)].map(([n]) =>
    Number(n),
  );
  const hits = [];
  // Test every natural-number pair allowed by the sum, including its boundary.
  for (let x = 1; x < limit; x++) {
    for (let y = 1; y <= limit - x; y++) {
      if (a * (x + u) === b * (y - v)) hits.push([x, y]);
    }
  }
  const expected = hits.map(([x, y]) => `$(${x},${y})$`).join(", ");
  assert.equal(draft.answer, expected);
  assert(hits.length >= 2);
  const [lastX, lastY] = hits.at(-1)!;
  assert.equal(a * (lastX + b + u), b * (lastY + a - v));
  assert(lastX + b + lastY + a > limit);
}

type Vec = readonly [number, number];
const sub = ([x, y]: Vec, [a, b]: Vec): Vec => [x - a, y - b];
const cross = ([x, y]: Vec, [a, b]: Vec) => x * b - y * a;
const dot = ([x, y]: Vec, [a, b]: Vec) => x * a + y * b;
const unit = (angle: number): Vec => [
  Math.cos((angle * Math.PI) / 180),
  Math.sin((angle * Math.PI) / 180),
];
const angularGap = (u: Vec, v: Vec) =>
  (Math.atan2(Math.abs(cross(u, v)), dot(u, v)) * 180) / Math.PI;
const intersect = (from: Vec, dir: Vec, other: Vec, along: Vec): Vec => {
  const t = cross(sub(other, from), along) / cross(dir, along);
  return [from[0] + t * dir[0], from[1] + t * dir[1]];
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-8;
const onSegment = (point: Vec, u: Vec, v: Vec) =>
  near(cross(sub(point, u), sub(v, u)), 0) &&
  dot(sub(point, u), sub(point, v)) <= 1e-8;

function checkPerpendicular(draft: ExamStudyDraft) {
  const [b, a, e, f] = [...draft.content.matchAll(/=(\d+)\^\\circ/g)].map((m) =>
    Number(m[1]),
  );
  const B: Vec = [0, 0];
  const D: Vec = [1, 0];
  const C: Vec = [2, 0];
  const A = intersect(B, unit(b), D, unit(b + a));
  assert(A[1] > 0);
  assert(near(angularGap(sub(B, A), sub(D, A)), a));
  const directions = [e, f].map((angle) => {
    const [x, y] = unit(angle);
    const normal: Vec = [-y, x];
    assert(normal[1] > 0 && near(dot(normal, [x, y]), 0));
    return normal;
  });
  const landings = directions.map((dir) => {
    const hits = [
      [B, "AB"],
      [C, "AC"],
    ].flatMap(([z, side]) => {
      const end = z as unknown as Vec;
      const hit = intersect(D, dir, A, sub(end, A));
      return onSegment(hit, A, end) && hit[1] > 0 ? [side] : [];
    });
    assert(hits.length === 1 || hits.length === 2);
    return hits.length === 2 ? "A" : hits[0];
  });
  const regions = [
    ...draft.answer.matchAll(
      /(?:꼭짓점 \$\\mathrm\{(A)\}|변 \$\\overline\{\\mathrm\{(AB|AC)\}\})/g,
    ),
  ].map((match) => match[1] ?? match[2]);
  assert.deepEqual(regions, landings);
  const [m, n] = directions.map((v) => angularGap(sub(A, D), v));
  const answer = draft.answer.split(". ")[1];
  assert(answer.includes(near(m, n) ? "같다" : m < n ? "{DM}" : "{DN}"));
}

function checkOverlaps(draft: ExamStudyDraft) {
  const [p, q, r, a, d, u, v] = [
    ...draft.content.matchAll(/=(\d+)\^\\circ/g),
  ].map((m) => Number(m[1]));
  const A: Vec = [0, 0],
    B: Vec = [1, 0],
    C: Vec = [2, 0],
    D: Vec = [3, 0];
  const P = intersect(A, unit(a), B, unit(a + p));
  const R = intersect(C, unit(180 - d - r), D, unit(180 - d));
  const hits = [];
  for (let b = 1; b < 180 - q; b++) {
    const Q = intersect(B, unit(b), C, unit(b + q));
    if (
      near(angularGap(sub(P, B), sub(Q, B)), u) &&
      near(angularGap(sub(Q, C), sub(R, C)), v)
    )
      hits.push({ b, Q });
  }
  assert.equal(hits.length, 1);
  const [{ b, Q }] = hits;
  assert(Q[1] > 0 && P[1] > 0 && R[1] > 0);
  const interior = (t: Vec, a: Vec, b: Vec, c: Vec) =>
    [
      [a, b],
      [b, c],
      [c, a],
    ].every(([u, v]) => cross(sub(v, u), sub(t, u)) > 0);
  // Near each shared vertex, test directions at half-degree increments for a
  // point strictly inside both actual triangles.
  const overlaps = (
    origin: Vec,
    first: [Vec, Vec, Vec],
    second: [Vec, Vec, Vec],
  ) =>
    Array.from({ length: 359 }, (_, i) => unit((i + 1) / 2)).some(([x, y]) => {
      const candidate: Vec = [origin[0] + x * 1e-4, origin[1] + y * 1e-4];
      return interior(candidate, ...first) && interior(candidate, ...second);
    });
  const left = overlaps(B, [A, B, P], [B, C, Q]);
  const right = overlaps(C, [B, C, Q], [C, D, R]);
  assert(draft.answer.startsWith(`$(${b}^\\circ,${180 - q - b}^\\circ)$`));
  assert(
    draft.answer.includes(
      left && right
        ? "두 쌍 모두 내부가 겹친다"
        : left
          ? "왼쪽과 가운데만"
          : right
            ? "가운데와 오른쪽만"
            : "두 쌍 모두 내부가 겹치지 않는다",
    ),
  );
}

const specs = [
  {
    code: "J10305",
    chapter: "3. 방정식",
    section: "등식의 성질",
    families: [
      [
        "card-order",
        checkCards,
        ["m1-03-05-c1", "m1-03-05-c3"],
        ["e5-1-5-1-c1", "m1-02-03-c2", "m1-02-03-c3", "m1-02-04-c6"],
      ],
      [
        "common-scaled-value",
        checkCommonValue,
        ["m1-03-05-c1", "m1-03-05-c3"],
        ["e5-1-2-5-c3", "m1-01-04-c4"],
      ],
    ],
    incumbent: "reasoning-m1-equations-links",
  },
  {
    code: "J10602",
    chapter: "6. 평면도형",
    section: "삼각형의 내각과 외각",
    families: [
      [
        "perpendicular-landings",
        checkPerpendicular,
        ["m1-06-02-c3"],
        ["e4-1-2-1-c2", "m1-05-02-c9"],
      ],
      [
        "adjacent-overlaps",
        checkOverlaps,
        ["m1-06-02-c1"],
        ["e4-1-2-4-c2", "m1-05-02-c2"],
      ],
    ],
    incumbent: "reasoning-m1-missing-angles",
  },
] as const;

type OperatingSnapshot = {
  unit: { problemCodePrefix: string };
  rows: {
    problemCode: string;
    content: string;
    solution: string;
    familyKey: string;
  }[];
}[];

async function main() {
  const snapshotPath = process.argv[2];
  const operating: OperatingSnapshot = snapshotPath
    ? JSON.parse(readFileSync(snapshotPath, "utf8"))
    : [];
  const registry = await loadStudyFamilies();
  const { prepareReasoningAdoption } = await loadReasoningChecks();
  const requests = [];
  const proofs = [];
  const compositions = [];
  const query = {
    course: "중1",
    difficulty: "심화상",
    format: "서술형",
    maxPerFamily: 1,
  } as const;
  for (const { code, chapter, section, families, incumbent } of specs) {
    const ids = families.map(([name]) => `reasoning-m1-phase2-${name}`);
    const lessonKey = ["중1", chapter, section].join("::");
    const stock = registry
      .filter(
        (f) =>
          f.course === "중1" &&
          f.unitSections.includes(section) &&
          !ids.some((id) => id === f.id),
      )
      .flatMap((f) =>
        Array.from(
          {
            length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 5,
          },
          (_, i) => ({ id: f.id, key: statementKeys(f.generate(20261216, i)) }),
        ),
      );
    const rows =
      operating.find(({ unit }) => unit.problemCodePrefix === code)?.rows ?? [];
    assert(!snapshotPath || rows.length);
    const peers = [
      ...stock,
      ...rows.map((item) => ({
        id: item.problemCode,
        key: statementKeys(item),
      })),
    ];
    for (const [name, check, targets, prerequisites] of families) {
      const familyId = `reasoning-m1-phase2-${name}`;
      const family = registry.find((f) => f.id === familyId);
      assert(family?.paramDomain.kind === "finite");
      const variants = family.paramDomain.enumerate();
      const cueMatches = new Map<string, string>();
      for (const [i, params] of variants.entries()) {
        const draft = family.generate(0, i);
        assert.deepEqual(draft.parameters, params);
        assert.equal(family.verify(draft).valid, true);
        check(draft);
        const key = statementKeys(draft);
        for (const peer of peers) {
          const match = possibleRepeat(key, peer.key);
          assert.notEqual(
            match,
            "numeric-stem",
            `${familyId} matches ${peer.id}`,
          );
          if (match) cueMatches.set(peer.id, match);
        }
        assert(draft.solution.split("\n").length >= 5);
        const rubric = draft.rubric;
        assert(rubric?.revision === 2);
        assert(rubric.criteria.some((c) => c.carryForward.fromFactKeys.length));
        for (const criterion of rubric.criteria.filter(
          (c) => c.role === "method",
        )) {
          assert.equal(criterion.points, 2);
          assert.equal(criterion.scoring.partial[0].points, 1);
        }
        for (const mutation of [
          { answer: "$0$" },
          { content: draft.content + " " },
          { solution: "1. 계산한다." },
          { rubric: undefined },
        ])
          assert.equal(family.verify({ ...draft, ...mutation }).valid, false);
      }
      const generated = await generate(
        new Request("http://localhost" + endpoint.path),
        {
          ...query,
          count: 1,
          seed: 20261216,
          familyIds: [familyId],
        },
      );
      assert.equal(generated.status, "complete");
      const [item] = generated.questions;
      const request = reasoningAdoptionRequestSchema.parse({
        recipe: generated.recipe,
        expectedDigest: generated.digest,
        itemIds: [item.id],
      });
      const [adopt] = prepareReasoningAdoption(request, generated);
      assert.equal(Object.values(adopt.unit).join("::"), lessonKey);
      assert.equal(adopt.actualFormat, "descriptive");
      assert.equal(adopt.difficulty, "심화상");
      assert(!rows.some((row) => row.familyKey === adopt.familyKey));
      assert.deepEqual(adopt.metadata.details.conceptLinks, [
        ...targets.map((id) => ({ id, role: "target" })),
        ...prerequisites.map((id) => ({ id, role: "prerequisite" })),
      ]);
      requests.push({
        grade: query.course,
        request,
        expected: [
          {
            familyId,
            stockId: adopt.externalId,
            contentDigest: item.contentDigest,
            difficulty: adopt.difficulty,
            lessonKey,
          },
        ],
      });
      proofs.push({
        code,
        familyId,
        size: variants.length,
        registryComparedPerVariant: stock.length,
        operatingComparedPerVariant: rows.length,
        cueMatches: [...cueMatches],
        item,
      });
    }
    for (const seed of [1, 18, 79]) {
      const familyIds = [incumbent, ...ids];
      const batch = await generate(
        new Request("http://localhost/api/exam/practice"),
        {
          ...query,
          count: 3,
          seed,
          familyIds,
          preferDistinctFamilies: true,
        },
      );
      assert.equal(batch.status, "complete");
      assert.deepEqual(
        new Set(batch.questions.map((item) => item.familyId)),
        new Set(familyIds),
      );
      compositions.push({
        code,
        seed,
        families: batch.questions.map((item) => item.familyId),
      });
    }
  }
  console.log(
    JSON.stringify(
      { version: 1, endpoint, requests, proofs, compositions },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
