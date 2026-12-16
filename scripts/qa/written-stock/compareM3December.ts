import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { choiceStockAdoptionRequestSchema } from "@/contracts/choiceStockAdoption.contract";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { prepareChoiceStockAdoption } from "@/lib/examStudy/choiceStock/adopt";
import { readChoiceStockManifest } from "@/lib/examStudy/choiceStock/manifest";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { conceptsOfStrategy } from "@/lib/examStudy/families/reasoning/concepts";
import * as algebra from "@/lib/examStudy/families/reasoning/stock/m3DecemberAlgebra";
import * as geometry from "@/lib/examStudy/families/reasoning/stock/m3DecemberGeometry";
import { sha256 } from "@/lib/examStudy/identity";
import { generate } from "@/lib/examStudy/serve";
import { safeCode } from "../../db/problem-actual-format";
import { readBank } from "./bank";
import { candidateId, lessons, lessonTerms } from "./catalog";
import { eighthSubjects } from "./m3DecemberEighthShapes";
import { eleventhSubjects } from "./m3DecemberEleventhShapes";
import { ninthSubjects } from "./m3DecemberNinthShapes";
import { tenthSubjects } from "./m3DecemberTenthShapes";
import { twelfthSubjects } from "./m3DecemberTwelfthShapes";
import { secondSubjects } from "./m3DecemberSecondShapes";
import { thirdSubjects } from "./m3DecemberThirdShapes";
import { fourthSubjects } from "./m3DecemberFourthShapes";
import { fifthSubjects } from "./m3DecemberFifthShapes";
import { seventhSubjects } from "./m3DecemberSeventhShapes";
import { sixthSubjects } from "./m3DecemberSixthShapes";
import { writeArtifact } from "./review";
import {
  matchesTaskShape,
  possibleRepeat,
  statementKeys,
  type CueGroups,
} from "./shape";

const releasePath = "src/app/review/stock/release-20261214.json";
const [mode, output, selection, parallelChoicePath] = process.argv.slice(2);
const subjects = [
  [
    algebra.border,
    "J30103",
    [/정사각형/, /안쪽|가운데|액자/, /넓이/],
    [/폭|너비|두께/],
    [/절반|반|비/, /테두리|둘레|안쪽/],
  ],
  [
    algebra.reciprocal,
    "J30103",
    [/\\sqrt/, /\\frac|\\dfrac/],
    [/가장 작은|최소|경계/, /자연수|정수/],
    [/1\}\{n|1\/n|역수|유리화/],
  ],
  [
    algebra.equalCards,
    "J30103",
    [/카드/, /\\sqrt/],
    [/묶|짝/, /합/],
    [/같게|같을|같으|동일/],
  ],
  [
    algebra.stretch,
    "J30401",
    [/그래프/, /좌표/, /배/],
    [/방법|옮긴 점|이동한 점|점의 좌표/],
    [/x.*y|y.*x/, /각각|모두|서로|비교/],
  ],
  [
    algebra.meeting,
    "J30401",
    [/포물선|이차함수/, /대칭/, /이동/],
    [/교점|한 점/],
    [/한 점|접하는|정확히/],
  ],
  [
    algebra.twoSums,
    "J30402",
    [/이차함수|ax\^2/, /f\(-\d/],
    [/계수|함수.*구하|식.*구하/],
    [/f\(\d\)\+f\(-\d\)/, /f\(\d\)-f\(-\d\)/],
  ],
  [
    algebra.signs,
    "J30402",
    [/ax\^2|bx\+c/, /양수|양의/],
    [/순서쌍|계수/, /정수/],
    [/음수|음의/, /f\(-|x=-/],
  ],
  [
    algebra.openWindow,
    "J30403",
    [/최댓값/, /최솟값/],
    [/범위|값이 존재/],
    [/미만|초과|0<x|\\lt|\\gt/],
  ],
  [
    algebra.deviation,
    "J30403",
    [/정수/, /이차함수|x.*\^2/],
    [/최솟값|가장 작|가장 가까/],
    [/거리|절댓값|오차/, /0\$/],
  ],
  [
    geometry.splitTriangle,
    "J30501",
    [/sin|사인/, /수선/],
    [/넓이/, /비/],
    [/빗변/, /수선의 발|이등분|나눈/],
  ],
  [
    geometry.smallAcute,
    "J30501",
    [/직각삼각형/, /sin|사인/, /tan|탄젠트/],
    [/둘레|세 변의 합/],
    [/작은 각|작은 예각|더 작/],
  ],
  [
    geometry.roundedRamp,
    "J30502",
    [/tan|탄젠트/, /표|어림/],
    [/최대|가장 큰/],
    [/수평|경사/, /이하|제한/],
  ],
  [
    geometry.angleComparison,
    "J30502",
    [/tan|탄젠트/, /sin|사인/, /cos|코사인/],
    [/큰지|대소|어느 각|큰 각/],
    [/예각/, /어림|크기|비교/],
  ],
  [
    geometry.shadows,
    "J30503",
    [/그림자/, /기둥|막대/],
    [/전체 길이|끝|합|모두/],
    [/겹치|사이|두 그림자/],
  ],
  [
    geometry.clearSight,
    "J30503",
    [/시선|내려다/, /가림판/, /표적/],
    [/최소|가장 낮/, /높이/],
    [/수평/, /엄격|위로|이상|초과/],
  ],
  [
    geometry.equalChords,
    "J30601",
    [/현/, /같은 길이|길이가 같|길이는.*=/],
    [/현.*길이|길이.*현/],
    [/중심|지름/, /지나는지|사이|같은 쪽|반대쪽/],
  ],
  [
    geometry.evenlySpaced,
    "J30601",
    [/평행/, /세 현|현 세|현.*현.*현/],
    [/간격|거리/],
    [/서로 같|등간격|일정/, /중심/],
  ],
  [
    geometry.twoRadii,
    "J30602",
    [/두 원/, /접선|접하는 직선/, /접점/],
    [/반지름/],
    [/같은 쪽|같은 편|외공통/, /반대쪽|반대편|내공통/],
  ],
  [
    geometry.finiteCorner,
    "J30602",
    [/반직선|직각/, /수선/, /접하/],
    [/반지름/],
    [/선분|접점/, /두 반직선|두 변/],
  ],
  [
    geometry.arcJoint,
    "J30603",
    [/원 위|원주|원둘레/, /중심각|호/],
    [/순서쌍|동시에|둔각/],
    [/가능/, /움직|같은 원|사이/],
  ],
  [
    geometry.acutePolygons,
    "J30603",
    [/원둘레|원주|원 위/, /간격|등분|정다각/],
    [/조합|몇 가지|개수/],
    [/예각/, /세 점|점 세|삼각형/],
  ],
] as const;

const batches = [
  subjects,
  secondSubjects,
  thirdSubjects,
  fourthSubjects,
  fifthSubjects,
  sixthSubjects,
  seventhSubjects,
  eighthSubjects,
  ninthSubjects,
  tenthSubjects,
  eleventhSubjects,
  twelfthSubjects,
];
const roundMatch = /^round([2-9]|[1-9][0-9]+)$/u.exec(selection ?? "");
const batchIndex = roundMatch ? Number(roundMatch[1]) - 1 : 0;
assert(batchIndex < batches.length, "Unknown written review batch.");
const followUp = batchIndex > 0;
const targets = batches[batchIndex].map(
  ([author, lessonCode, relation, unknown, inference]) => {
    const cues: CueGroups = [relation, unknown, inference];
    const family = createReasoningFamily(author);
    const draft = family.generate(0, 0);
    const id = candidateId(family, draft);
    const proof = verifyDraft(family, draft);
    assert(
      proof.valid &&
        proof.checks.includes("independent-solution") &&
        proof.checks.includes("native-rubric"),
      author.id,
    );
    const lessonKey = lessons.find(
      (key) => key.startsWith("중3::") && key.endsWith("::" + author.section),
    );
    assert(lessonKey && matchesTaskShape(cues, draft.content), author.id);
    return {
      author,
      lessonCode,
      id,
      draft,
      lessonKey,
      cues,
      keys: statementKeys(draft),
    };
  },
);

const endpoint = {
  method: "POST",
  path: "/api/problems/reasoning/adopt",
  contentType: "application/json",
};
const http = new Request("http://localhost" + endpoint.path);
const readJson = async (path: string) =>
  JSON.parse(await readFile(path, "utf8"));
const selectedLessons = [...new Set(targets.map((p) => p.lessonKey))];

async function main() {
  assert(
    output &&
      (mode === "bank" || mode === "bank-pending" || mode === "prepared"),
  );
  if (mode === "bank" || mode === "bank-pending") {
    const bank = await readBank(
      selectedLessons,
      targets,
      mode === "bank-pending" ? "pending" : "eligible",
    );
    await writeArtifact(output, JSON.stringify(bank, null, 2) + "\n");
    return;
  }
  const release = (await readJson(releasePath)) as {
    written: unknown[];
    choices: unknown[];
  };
  // The first review compared the released 935/228 before either new batch.
  const writtenRequests = followUp
    ? release.written
    : release.written.slice(0, 935);
  const choiceRequests = (
    followUp ? release.choices : release.choices.slice(0, 8)
  ).map((value) => choiceStockAdoptionRequestSchema.parse(value));
  if (!followUp) {
    assert(selection, "Provide the prepared choice-stock questions.json.");
    const snapshot = (await readJson(selection)) as {
      questions: { id: string }[];
    };
    const ids = new Set(snapshot.questions.map((row) => row.id));
    assert.equal(writtenRequests.length, 935);
    assert.equal(
      choiceRequests.flatMap((request) => request.items).length,
      228,
    );
    assert(
      choiceRequests.every((request) =>
        request.items.every((item) => ids.has(item.id)),
      ),
    );
  }
  const newestChoiceIds = new Set(
    choiceRequests.at(-1)?.items.map((x) => x.id),
  );
  const parallelChoice = parallelChoicePath
    ? readChoiceStockManifest(await readJson(parallelChoicePath))
    : undefined;
  const parallelLessons = parallelChoice
    ? [
        ...new Set(
          parallelChoice.entries.map(({ unit }) =>
            [unit.grade, unit.chapter, unit.section].join("::"),
          ),
        ),
      ].sort()
    : [];
  assert(
    parallelLessons.every((lesson) => !selectedLessons.includes(lesson)),
    "A parallel choice shares a target lesson. Include its release to replay and compare its prompts.",
  );
  const priorIds = new Set(
    batches
      .slice(0, batchIndex)
      .flatMap((batch) => batch.map(([author]) => author.id)),
  );
  const prepared: {
    id: string;
    familyId?: string;
    lessonKey: string;
    content: string;
    figureSvg?: string | null;
  }[] = [];
  for (const request of choiceRequests) {
    const choices = await prepareChoiceStockAdoption(request);
    prepared.push(
      ...choices.map((row) => ({
        id: row.id,
        lessonKey: [row.unit.grade, row.unit.chapter, row.unit.section].join(
          "::",
        ),
        content: row.body.content,
      })),
    );
  }
  const choiceCount = prepared.length;
  assert.equal(new Set(prepared.map((row) => row.id)).size, choiceCount);
  const checks = await loadReasoningChecks();
  const localAnchors = new Set(
    selectedLessons.flatMap((lesson) =>
      lessonTerms(lesson).map((term) => term.id),
    ),
  );
  let checkedWritten = 0;
  for (const raw of writtenRequests) {
    const old = reasoningAdoptionRequestSchema.parse(raw);
    if (
      old.recipe.course !== "중3" ||
      !old.recipe.familyIds.some(
        (id) =>
          priorIds.has(id) ||
          conceptsOfStrategy(id).some((anchor) => localAnchors.has(anchor)),
      )
    )
      continue;
    const served = await generate(http, old.recipe);
    assert.equal(served.status, "complete");
    assert.equal(served.questions.length, 1);
    const [item] = served.questions;
    const request = reasoningAdoptionRequestSchema.parse({
      recipe: served.recipe,
      expectedDigest: served.digest,
      itemIds: [item.id],
    });
    const [mapped] = checks.prepareReasoningAdoption(request, served);
    prepared.push({
      id: mapped.externalId,
      lessonKey: [
        mapped.unit.grade,
        mapped.unit.chapter,
        mapped.unit.section,
      ].join("::"),
      familyId: item.familyId,
      content: mapped.content,
      figureSvg: mapped.figureSvg,
    });
    checkedWritten++;
  }
  assert(checkedWritten > 0);
  const prior = prepared.filter(
    (row) => row.familyId && priorIds.has(row.familyId),
  );
  assert.equal(prior.length, priorIds.size);
  const comparisons = targets.map((p) => {
    const written = prepared.filter(
      (row) =>
        row.familyId &&
        !priorIds.has(row.familyId) &&
        row.lessonKey === p.lessonKey,
    );
    const choice = prepared.filter(
      (row) => !row.familyId && row.lessonKey === p.lessonKey,
    );
    const peers = targets.filter((q) => q.id !== p.id);
    const compare = (
      row: {
        id: string;
        content: string;
        figureSvg?: string | null;
        familyId?: string;
      },
      keys = statementKeys(row),
    ) => {
      const signal =
        possibleRepeat(p.keys, keys) ??
        (matchesTaskShape(p.cues, row.content) ? "three-axis-review" : null);
      return signal ? [{ id: row.id, familyId: row.familyId, signal }] : [];
    };
    return {
      familyId: p.author.id,
      id: p.id,
      lessonCode: p.lessonCode,
      lessonKey: p.lessonKey,
      difficulty: p.draft.difficulty,
      cues: p.cues.map((axis) => axis.map((cue) => cue.source)),
      writtenCompared: written.length,
      priorWrittenCompared: prior.length,
      choiceCompared: choice.length,
      newestChoiceCompared: choice.filter((x) => newestChoiceIds.has(x.id))
        .length,
      peerCompared: peers.length,
      writtenSignals: written.flatMap((row) => compare(row)),
      priorWrittenSignals: prior.flatMap((row) => compare(row)),
      choiceSignals: choice.flatMap((row) => compare(row)),
      peerSignals: peers.flatMap((q) =>
        compare(
          { id: q.id, familyId: q.author.id, content: q.draft.content },
          q.keys,
        ),
      ),
    };
  });
  await writeArtifact(
    output,
    JSON.stringify(
      {
        release: {
          written: writtenRequests.length,
          choice: choiceCount,
          signature: sha256(release),
          relevantWritten: checkedWritten,
          priorWritten: prior.length,
          newestChoice: newestChoiceIds.size,
          newestChoiceLessons: [
            ...new Set(
              prepared
                .filter((x) => newestChoiceIds.has(x.id))
                .map((x) => x.lessonKey),
            ),
          ].sort(),
          newestChoiceManifestDigest: choiceRequests.at(-1)?.manifestDigest,
          ...(parallelChoice && {
            parallelChoice: {
              count: parallelChoice.entries.length,
              manifestDigest: parallelChoice.manifestDigest,
              lessons: parallelLessons,
            },
          }),
        },
        comparisons,
      },
      null,
      2,
    ) + "\n",
  );
}

main().catch((error: unknown) => {
  if (mode === "bank" || mode === "bank-pending")
    console.error(safeCode(error));
  else console.error(error);
  process.exitCode = 1;
});
