/** Offline recipe and registration receipts. --claude enables one synthetic comparison. */
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { z } from "zod";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { claudeModelFor } from "@/lib/ai/claudeModels";
import {
  createErrorLogNotes,
  runWithErrorLogNotes,
} from "@/lib/errorLog/scope";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { m3ScatterFamilies } from "@/lib/examStudy/families/reasoning/m3Scatter";
import { stableStringify } from "@/lib/examStudy/identity";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import {
  runModelApi,
  StudioApiError,
  type ModelApiReceipt,
  type AnthropicUsage,
} from "@/lib/studio-ai/api";
import { writeArtifact } from "./review";

const point = z.tuple([z.number().int(), z.number().int()]);
const fit = z.strictObject({
  distance: z.number().int(),
  lines: z.array(
    z.strictObject({ slope: z.number().int(), intercept: z.number().int() }),
  ),
});
const modelOutput = z.strictObject({
  baseline: fit.extend({ explanation: z.array(z.string()) }),
  removal: z.array(fit.extend({ omittedX: z.number().int() })),
  removalConclusion: z.array(z.number().int()),
  removalExplanation: z.array(z.string()),
});
type Point = z.infer<typeof point>;

function solveFit(points: Point[]) {
  const possible = [];
  for (const a of [1, 2])
    for (
      let b = -2 * Math.max(...points.map(([x]) => x));
      b <= Math.max(...points.map(([, y]) => y));
      b++
    ) {
      possible.push({
        line: [a, b] as Point,
        distance: Math.max(...points.map(([x, y]) => Math.abs(y - a * x - b))),
      });
    }
  const distance = Math.min(...possible.map((row) => row.distance));
  return {
    distance,
    lines: possible
      .filter((row) => row.distance === distance)
      .map((row) => row.line),
  };
}

const slopes = ({ lines }: { lines: Point[] }) =>
  [...new Set(lines.map(([a]) => a))].sort().join();
const sortLines = (lines: Point[]) =>
  [...lines].sort(([a, b], [c, d]) => a - c || b - d);
const correctFit = (
  answer: z.infer<typeof fit>,
  expected: ReturnType<typeof solveFit>,
) =>
  answer.distance === expected.distance &&
  JSON.stringify(
    sortLines(answer.lines.map(({ slope, intercept }) => [slope, intercept])),
  ) === JSON.stringify(expected.lines);

async function compareClaude(
  stem: string,
  points: Point[],
  originalSolution: string,
  originalAnswer: string,
) {
  const baseline = solveFit(points);
  const removal = points.map(([omittedX]) => ({
    omittedX,
    ...solveFit(points.filter(([x]) => x !== omittedX)),
  }));
  const removalConclusion = removal
    .filter((row) => slopes(row) !== slopes(baseline))
    .map(({ omittedX }) => omittedX);
  const expected = { baseline, removal, removalConclusion };
  const introduction =
    "중학교 3학년 산점도와 상관관계. 공개 교육과정에 맞춘 합성 자료이다.";
  const extension =
    "이제 원래 점 중 정확히 하나를 빼고 나머지 점에 같은 규칙을 적용한다. 뺀 점의 가로좌표마다 최솟값과 모든 최적 직선을 적고, 가능한 최적 기울기의 집합이 원래와 달라지는 가로좌표를 모두 쓰시오.";
  const prompt = [
    introduction,
    stem,
    extension,
    "직선의 slope와 intercept에 기울기와 정수 절편을 각각 적는다. explanation과 removalExplanation에는 학생에게 제시할 한국어 해설 문단만 쓰고, 계산 근거를 포함한다.",
    "baseline은 원래 문항의 결과, removal은 모든 가로좌표별 결과, removalConclusion은 기울기 집합이 달라지는 가로좌표의 목록이다.",
    "다음 JSON 스키마를 따르는 JSON 객체 하나만 출력한다.",
    JSON.stringify(z.toJSONSchema(modelOutput)),
  ].join("\n");
  const model = claudeModelFor("심화상");
  let receipt: ModelApiReceipt | undefined;
  let usage: AnthropicUsage | undefined;
  let observed: z.infer<typeof modelOutput> | undefined;
  let error: string | undefined;
  let errorStatus: number | undefined;
  let rejection: string | undefined;
  const notes = createErrorLogNotes();
  const start = performance.now();
  try {
    const response = await runWithErrorLogNotes(notes, () =>
      runModelApi({
        vendor: "anthropic",
        model,
        effort: "high",
        prompt,
        maxOutputTokens: 6000,
        signal: new AbortController().signal,
        timeoutMs: 90_000,
        singleAttempt: true,
        onReceipt: (value) => {
          receipt = value;
        },
        onAnthropicUsage: (value) => {
          usage = value;
        },
      }),
    );
    observed = modelOutput.parse(JSON.parse(response));
  } catch (cause) {
    if (cause instanceof StudioApiError) errorStatus = cause.status;
    // Classify a small set of diagnostic messages locally. Keep the raw provider body out of the artifact.
    const diagnostics = z
      .array(z.object({ body: z.string().optional() }))
      .safeParse(notes.context.upstream);
    const reason = diagnostics.data?.at(-1)?.body ?? "";
    if (/credit balance|insufficient credits|billing/i.test(reason))
      rejection = "billing";
    else if (/invalid x-api-key|authentication/i.test(reason))
      rejection = "authentication";
    else if (/model.+(?:not found|not available)/i.test(reason))
      rejection = "model-unavailable";
    else if (/effort|thinking/i.test(reason)) rejection = "effort-or-thinking";
    error =
      cause instanceof z.ZodError || cause instanceof SyntaxError
        ? "response-schema"
        : cause instanceof Error && /출력 토큰 한도/.test(cause.message)
          ? "output-limit"
          : "provider-or-transport";
  }
  const checks = observed && {
    baseline: correctFit(observed.baseline, expected.baseline),
    completeOmissions:
      observed.removal.length === points.length &&
      new Set(observed.removal.map(({ omittedX }) => omittedX)).size ===
        points.length &&
      observed.removal.every((row) =>
        expected.removal.some(
          (desired) =>
            row.omittedX === desired.omittedX && correctFit(row, desired),
        ),
      ),
    changedSlopes:
      JSON.stringify([...observed.removalConclusion].sort((a, b) => a - b)) ===
      JSON.stringify(removalConclusion),
  };
  return {
    attempts: 1,
    model,
    effort: "high",
    responseMode: "plain-json-validated-locally",
    elapsedMs: Math.round(performance.now() - start),
    input: { stem, extension, points },
    local: { originalAnswer, originalSolution, expected },
    receipt: receipt
      ? {
          reportedModel: receipt.reportedModel,
          completionReason: receipt.completionReason,
          responseTextHash: receipt.responseTextHash,
          usage: receipt.usage,
        }
      : null,
    usage: usage ?? null,
    observed: observed ?? null,
    checks: checks ?? null,
    error: error ?? null,
    errorStatus: errorStatus ?? null,
    rejection: rejection ?? null,
  };
}

async function main() {
  const [directory, flag] = process.argv.slice(2);
  assert(directory && (flag === undefined || flag === "--claude"));
  const http = new Request("http://localhost/api/exam/practice");
  const families = await loadStudyFamilies();
  const checks = await loadReasoningChecks();
  const requests = [];
  const coverage = [];
  let comparisonInput:
    | { content: string; points: Point[]; solution: string; answer: string }
    | undefined;
  let manifestVersion: string | undefined;

  async function prepare(
    id: string,
    difficulty: "심화중" | "심화상",
    seed: number,
  ) {
    const result = await generate(http, {
      course: "중3",
      format: "서술형",
      difficulty,
      count: 1,
      maxPerFamily: 1,
      familyIds: [id],
      seed,
    });
    assert.equal(result.status, "complete", JSON.stringify(result.warnings));
    manifestVersion ??= result.manifestVersion;
    assert.equal(result.manifestVersion, manifestVersion);
    const [item] = result.questions;
    assert(item.figureSvg?.includes("<circle"));
    const request = reasoningAdoptionRequestSchema.parse({
      recipe: result.recipe,
      expectedDigest: result.digest,
      itemIds: [item.id],
    });
    const [row] = checks.prepareReasoningAdoption(request, result);
    return {
      item,
      request,
      grade: "중3",
      expected: [
        {
          stockId: row.externalId,
          lessonKey: [row.unit.grade, row.unit.chapter, row.unit.section].join(
            "::",
          ),
          difficulty: row.difficulty,
          familyVersion: item.familyVersion,
          contentDigest: item.contentDigest,
        },
      ],
    };
  }

  for (const author of m3ScatterFamilies) {
    const family = families.find(({ id }) => id === author.id);
    assert(family?.paramDomain.kind === "finite");
    const branches = new Map<string, number>();
    const prompts = new Set<string>();
    for (const [index, entry] of author.cases.entries()) {
      const draft = family.generate(0, index);
      assert.deepEqual(family.verify(draft).checks, [
        "independent-solution",
        "native-rubric",
      ]);
      branches.set(entry.branch, (branches.get(entry.branch) ?? 0) + 1);
      prompts.add(draft.content);
    }
    assert.equal(prompts.size, family.paramDomain.size);
    const seeds = [];
    const saved = new Set<string>();
    const difficulty = author.difficulty;
    assert(difficulty === "심화중" || difficulty === "심화상");
    for (const seed of [20261215, 20261216, 20261217, 20261218]) {
      const { item, ...row } = await prepare(author.id, difficulty, seed);
      const [identity] = row.expected;
      const branch = author.cases.find(
        (entry) =>
          stableStringify(entry.parameters) ===
          stableStringify(item.parameters),
      )?.branch;
      assert(branch);
      seeds.push({ seed, branch, ...identity });
      if (!saved.has(identity.stockId)) {
        const reissue = await prepare(
          author.id,
          difficulty,
          seed + family.paramDomain.size,
        );
        assert.deepEqual(reissue.expected, row.expected);
        assert.notEqual(
          reissue.request.expectedDigest,
          row.request.expectedDigest,
        );
        requests.push({ ...row, reseededRequest: reissue.request });
        saved.add(identity.stockId);
      }
      const points = z.array(point).parse(item.figureSpec?.points);
      if (difficulty === "심화상" && slopes(solveFit(points)) === "1,2") {
        comparisonInput ??= {
          points,
          content: item.content,
          solution: item.solution,
          answer: item.answer,
        };
      }
    }
    assert.equal(saved.size, 4);
    coverage.push({
      id: author.id,
      difficulty,
      verifiedCases: prompts.size,
      branches: Object.fromEntries(branches),
      seeds,
    });
  }
  assert(comparisonInput);
  const json = async (name: string, payload: unknown) =>
    writeArtifact(
      `${directory}/${name}.json`,
      JSON.stringify(payload, null, 2) + "\n",
    );
  const endpoint = {
    method: "POST",
    path: "/api/problems/reasoning/adopt",
    contentType: "application/json",
  };
  await json("ADOPTION-MANIFEST", { manifestVersion, endpoint, requests });
  await json("COVERAGE", { lessonCode: "J30702", manifestVersion, coverage });
  if (flag === "--claude") {
    assert(
      process.env.ANTHROPIC_API_KEY?.trim(),
      "Set the approved project server key before a manual comparison.",
    );
    const { content, points, solution, answer } = comparisonInput;
    await json(
      "CLAUDE-COMPARISON",
      await compareClaude(content, points, solution, answer),
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
