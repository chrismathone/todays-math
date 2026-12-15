/** Run under react-server with a read-only bank transaction. Reports omit bank text and identifiers. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { sectionKeyOf } from "@/lib/concept-blank/sections";
import {
  choiceRole,
  numericOnlyKey,
  stockKeys,
} from "@/lib/examStudy/choiceStock/keys";
import {
  collisionDecisions,
  proveRegistration,
  stockExport,
  type BankRow,
  type StockItem,
} from "@/lib/examStudy/choiceStock/registration";
import { loadStockReplay } from "@/lib/examStudy/choiceStock/replay";
import {
  december15Constructions,
  december15SecondConstructions,
  december15ThirdConstructions,
  december15FourthConstructions,
  december15FifthConstructions,
  december15SixthConstructions,
  december15SeventhConstructions,
  december15EighthConstructions,
  december15NinthConstructions,
  december15TenthConstructions,
  december15EleventhConstructions,
} from "@/lib/examStudy/choiceStock/stockConstructions";
import {
  candidateId,
  selectionKey,
  verifyCandidate,
} from "@/lib/examStudy/choiceStock/verifyCandidate";
import { seedFrom, sha256 } from "@/lib/examStudy/identity";
import { generate } from "@/lib/examStudy/serve";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { readOnly, safeCode } from "../../db/problem-actual-format";
import release from "../../../src/app/review/stock/release-20261214.json";
import originalManifest from "../../../src/lib/examStudy/choiceStock/review-manifest.json";
import extensionManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-extension-20261214.json";
import firstDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215.json";
import secondDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round2.json";
import thirdDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round3.json";
import fourthDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round4.json";
import fifthDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round5.json";
import sixthDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round6.json";
import seventhDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round7.json";
import eighthDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round8.json";
import ninthDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round9.json";
import tenthDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round10.json";
import eleventhDecemberManifest from "../../../src/lib/examStudy/choiceStock/review-manifest-middle-20261215-round11.json";
import { readChoiceStockManifest } from "@/lib/examStudy/choiceStock/manifest";

const variant = 0;
const batches = [
  {
    flag: "--round=1",
    seed: "middle-choice-20261215",
    families: december15Constructions,
    prior: [],
  },
  {
    flag: "--round=2",
    seed: "middle-choice-20261215-round2",
    families: december15SecondConstructions,
    prior: [firstDecemberManifest],
  },
  {
    flag: "--round=3",
    seed: "middle-choice-20261215-round3",
    families: december15ThirdConstructions,
    prior: [firstDecemberManifest, secondDecemberManifest],
  },
  {
    flag: "--round=4",
    seed: "middle-choice-20261215-round4",
    families: december15FourthConstructions,
    prior: [
      firstDecemberManifest,
      secondDecemberManifest,
      thirdDecemberManifest,
    ],
  },
  {
    flag: "--round=5",
    seed: "middle-choice-20261215-round5",
    families: december15FifthConstructions,
    prior: [
      firstDecemberManifest,
      secondDecemberManifest,
      thirdDecemberManifest,
      fourthDecemberManifest,
    ],
  },
  {
    flag: "--round=6",
    seed: "middle-choice-20261215-round6",
    families: december15SixthConstructions,
    prior: [
      firstDecemberManifest,
      secondDecemberManifest,
      thirdDecemberManifest,
      fourthDecemberManifest,
      fifthDecemberManifest,
    ],
  },
  {
    flag: "--round=7",
    seed: "middle-choice-20261215-round7",
    families: december15SeventhConstructions,
    prior: [
      firstDecemberManifest,
      secondDecemberManifest,
      thirdDecemberManifest,
      fourthDecemberManifest,
      fifthDecemberManifest,
      sixthDecemberManifest,
    ],
  },
  {
    flag: "--round=8",
    seed: "middle-choice-20261215-round8",
    families: december15EighthConstructions,
    prior: [
      firstDecemberManifest,
      secondDecemberManifest,
      thirdDecemberManifest,
      fourthDecemberManifest,
      fifthDecemberManifest,
      sixthDecemberManifest,
      seventhDecemberManifest,
    ],
  },
  {
    flag: "--round=9",
    seed: "middle-choice-20261215-round9",
    families: december15NinthConstructions,
    prior: [
      firstDecemberManifest,
      secondDecemberManifest,
      thirdDecemberManifest,
      fourthDecemberManifest,
      fifthDecemberManifest,
      sixthDecemberManifest,
      seventhDecemberManifest,
      eighthDecemberManifest,
    ],
  },
  {
    flag: "--round=10",
    seed: "middle-choice-20261215-round10",
    families: december15TenthConstructions,
    prior: [
      firstDecemberManifest,
      secondDecemberManifest,
      thirdDecemberManifest,
      fourthDecemberManifest,
      fifthDecemberManifest,
      sixthDecemberManifest,
      seventhDecemberManifest,
      eighthDecemberManifest,
      ninthDecemberManifest,
    ],
  },
  {
    flag: "--round=11",
    seed: "middle-choice-20261215-round11",
    families: december15EleventhConstructions,
    prior: [
      firstDecemberManifest,
      secondDecemberManifest,
      thirdDecemberManifest,
      fourthDecemberManifest,
      fifthDecemberManifest,
      sixthDecemberManifest,
      seventhDecemberManifest,
      eighthDecemberManifest,
      ninthDecemberManifest,
      tenthDecemberManifest,
    ],
  },
];

function comparePrepared(
  questions: StockItem[],
  prepared: { id: string; label: string; unitId: string; content: string }[],
) {
  const sameLesson = Map.groupBy(prepared, (row) => row.unitId);
  let pairs = 0;
  const hits = [];
  for (const row of questions) {
    const numeric = numericOnlyKey(row.unitId, row.question, row.choices);
    const stem = stockKeys({
      id: row.id,
      unitId: row.unitId,
      familyKey: null,
      content: row.question,
    }).textbookStem;
    for (const peer of sameLesson.get(row.unitId) ?? []) {
      pairs++;
      const { question, choices } = parseProblemContent(peer.content);
      if (
        numeric === numericOnlyKey(row.unitId, question, choices) ||
        (choiceRole(question, choices) !== "material-conditions" &&
          stockKeys({
            id: peer.id,
            unitId: row.unitId,
            familyKey: null,
            content: question,
          }).textbookStem === stem)
      )
        hits.push({ candidate: row.familyKey, peer: peer.label });
    }
  }
  return {
    count: prepared.length,
    pairs,
    hits,
    labels: [...new Set(prepared.map(({ label }) => label))].sort(),
  };
}

const terms = [
  "서로소",
  "배수",
  "짝수",
  "홀수",
  "약수",
  "소수",
  "소인수",
  "순환마디",
  "순환소수",
  "자릿수",
  "반복",
  "첫째",
  "일의 자리",
  "가장 짧",
  "끝자리",
  "거듭제곱",
  "지수",
  "밑",
  "제곱",
  "세제곱",
  "가장 작은",
  "가장 큰",
  "순서",
  "범위",
  "최댓값",
  "최솟값",
  "이차함수",
  "꼭짓점",
  "그래프",
  "직사각형",
  "정사각형",
  "넓이",
  "차",
  "합",
  "나머지",
  "같",
  "차례",
  "옳",
  "자연수",
  "정수",
  "실수",
];
const tags = (text: string) => terms.filter((term) => text.includes(term));
function ngrams(stem: string) {
  const source = stem
    .normalize("NFC")
    .replace(/\d+(?:[.,]\d+)?/g, "#")
    .replace(/[^가-힣A-Za-z#^()=<>+*/-]/g, "");
  return new Set(
    Array.from({ length: Math.max(0, source.length - 2) }, (_, index) =>
      source.slice(index, index + 3),
    ),
  );
}
function bankNeighbors(
  questions: StockItem[],
  bank: BankRow[],
  titles: ReadonlyMap<string, string>,
) {
  const sameLesson = Map.groupBy(
    bank.map(({ id, unitId, familyKey, content, difficulty, questionType }) => {
      const { question } = parseProblemContent(content);
      return {
        unitId,
        key: sha256(id).slice(0, 12),
        familyKey,
        difficulty,
        questionType,
        grams: ngrams(question),
        tags: tags(question),
      };
    }),
    (row) => row.unitId,
  );
  return questions.map((item) => {
    const grams = ngrams(item.question);
    const seen = new Set();
    const similar = (sameLesson.get(item.unitId) ?? [])
      .map((row) => {
        const overlap = [...grams].filter((gram) => row.grams.has(gram)).length;
        return {
          ...row,
          score: overlap / (grams.size + row.grams.size - overlap || 1),
        };
      })
      .sort((left, right) => right.score - left.score)
      .flatMap(({ key, familyKey, difficulty, questionType, tags, score }) => {
        const group = familyKey ?? tags.join(";");
        if (seen.has(group)) return [];
        seen.add(group);
        return [
          {
            key,
            family: familyKey ? (titles.get(familyKey) ?? null) : null,
            difficulty,
            questionType,
            tags,
            score: Number(score.toFixed(3)),
          },
        ];
      });
    return { candidate: item.familyKey, closest: similar.slice(0, 5) };
  });
}

async function main() {
  const args = process.argv.slice(2);
  const roundArgs = args.filter((arg) => arg.startsWith("--round="));
  const batch = roundArgs.length
    ? batches.find(({ flag }) => flag === roundArgs[0])
    : batches[0];
  if (!batch || roundArgs.length > 1) throw Error("REVIEW_ROUND_INVALID");
  const [output, priorChoiceFile, ...extra] = args.filter(
    (arg) => arg !== batch.flag,
  );
  const constructions = batch.families;
  const sections = new Set(
    constructions.flatMap((family) => family.unitSections),
  );
  const url = process.env.DIRECT_URL;
  if (!output || extra.length || !url)
    throw Error("REVIEW_ARGS_OR_READ_DB_MISSING");
  mkdirSync(output, { recursive: true, mode: 0o700 });
  const save = (name: string, value: unknown) =>
    writeFileSync(join(output, name), JSON.stringify(value, null, 2) + "\n", {
      mode: 0o600,
    });
  const { registered, authored, replay } = await loadStockReplay();
  const db = new PrismaClient({ datasourceUrl: url, log: [] });
  const bank = await (async () => {
    try {
      return await readOnly(db, async (tx) => {
        const [{ at }] = await tx.$queryRaw<{ at: Date }[]>`SELECT now() AS at`;
        const units = await tx.unit.findMany({
          where: {
            grade: { in: ["중1", "중2", "중3"] },
            section: { in: [...sections] },
          },
          select: { id: true, grade: true, chapter: true, section: true },
        });
        const rows = await tx.problem.findMany({
          where: { unitId: { in: units.map(({ id }) => id) } },
          select: {
            id: true,
            unitId: true,
            externalId: true,
            familyKey: true,
            content: true,
            answer: true,
            solution: true,
            choiceFigureIndex: true,
            figureUrls: true,
            figureSvg: true,
            source: true,
            pool: true,
            difficulty: true,
            problemType: true,
            questionType: true,
            reviewStatus: true,
            directUseAllowed: true,
          },
        });
        return { at: at.toISOString(), units, rows };
      });
    } finally {
      await db.$disconnect();
    }
  })();
  const questions = constructions.map((family): StockItem => {
    const units = bank.units.filter(
      ({ grade, section }) =>
        grade === family.course && family.unitSections.includes(section),
    );
    if (units.length !== 1) throw Error("STOCK_UNIT_MISMATCH");
    const [{ id: unitId, grade, chapter, section: lesson }] = units;
    const seed = seedFrom([batch.seed, family.id]);
    const draft = family.generate(seed, variant);
    if (draft.difficulty !== "심화중" && draft.difficulty !== "심화상")
      throw Error("STOCK_DIFFICULTY_MISMATCH");
    const result = verifyCandidate(
      family,
      draft,
      seed,
      variant,
      draft.difficulty,
    );
    if (!result) throw Error("STOCK_VERIFICATION_FAILED");
    const id = candidateId(
      sectionKeyOf(grade, chapter, lesson) + "::" + draft.difficulty,
      family,
      result.question,
      result.choices,
    );
    return {
      id,
      unitId,
      grade: grade as StockItem["grade"],
      chapter,
      lesson,
      tier: draft.difficulty,
      format: "객관식",
      status: "pending-review",
      familyKey: family.id,
      familyVersion: family.version,
      selectionFamilyKey: selectionKey(family.id, undefined),
      seed,
      variant,
      question: result.question,
      choices: result.choices,
      answer: result.item.answer as StockItem["answer"],
      correctChoice: result.correctChoice,
      solution: result.item.solution,
      difficultyBasis: [...draft.difficultyBasis],
    };
  });
  save("questions.json", stockExport.parse({ queriedAt: bank.at, questions }));
  save("held.json", []);
  const receipts = questions.map((row) =>
    proveRegistration(row, registered, authored, new Set()),
  );
  const bankDecisions = collisionDecisions(receipts, bank.units, bank.rows);
  const manifests = new Map(
    [
      originalManifest,
      extensionManifest,
      firstDecemberManifest,
      secondDecemberManifest,
      thirdDecemberManifest,
      fourthDecemberManifest,
      fifthDecemberManifest,
      sixthDecemberManifest,
      seventhDecemberManifest,
      eighthDecemberManifest,
      ninthDecemberManifest,
      tenthDecemberManifest,
      eleventhDecemberManifest,
    ].map((raw) => {
      const manifest = readChoiceStockManifest(raw);
      return [
        manifest.manifestDigest,
        new Map(manifest.entries.map((entry) => [entry.id, entry])),
      ];
    }),
  );
  let choiceReleaseCount = 0;
  const existingChoice = release.choices.flatMap(({ manifestDigest, items }) =>
    items.flatMap((item) => {
      choiceReleaseCount++;
      const recipe = manifests.get(manifestDigest)?.get(item.id);
      if (
        !recipe ||
        recipe.proofDigest !== item.proofDigest ||
        recipe.candidateDigest !== item.candidateDigest
      )
        throw Error("RELEASE_CHOICE_PROOF_MISMATCH");
      if (
        !sections.has(recipe.unit.section) ||
        questions.some(({ id }) => id === recipe.id)
      )
        return [];
      const entry = replay(recipe);
      return [
        {
          id: entry.id,
          unitId: entry.unit.id,
          label: entry.familyKey,
          content: entry.body.content,
        },
      ];
    }),
  );
  const releasedIds = new Set(
    release.choices.flatMap(({ items }) => items.map(({ id }) => id)),
  );
  const extraChoice = priorChoiceFile
    ? stockExport
        .parse(JSON.parse(readFileSync(priorChoiceFile, "utf8")))
        .questions.filter(
          ({ id, lesson }) => !releasedIds.has(id) && sections.has(lesson),
        )
        .map((entry) => {
          const proof = proveRegistration(
            entry,
            registered,
            authored,
            new Set(),
          );
          return {
            id: entry.id,
            unitId: entry.unitId,
            label: entry.familyKey,
            content: proof.body.content,
          };
        })
    : [];
  let writtenReleaseCount = 0;
  const existingWritten = [];
  const request = new Request("http://localhost/api/problems/reasoning/adopt", {
    method: "POST",
  });
  for (const raw of release.written) {
    const item = reasoningAdoptionRequestSchema.parse(raw);
    writtenReleaseCount += item.itemIds.length;
    const selectedFamilies = item.recipe.familyIds.map((id) => {
      const family = registered.get(id);
      if (!family) throw Error("RELEASE_WRITTEN_FAMILY_MISSING");
      return family;
    });
    if (
      !selectedFamilies.some((family) =>
        family.unitSections.some((section) => sections.has(section)),
      )
    )
      continue;
    const generated = await generate(request, item.recipe);
    if (generated.digest !== item.expectedDigest)
      throw Error("RELEASE_WRITTEN_DIGEST_MISMATCH");
    for (const id of item.itemIds) {
      const question = generated.questions.find(
        (question) => question.id === id,
      );
      if (!question) throw Error("RELEASE_WRITTEN_QUESTION_MISSING");
      const family = registered.get(question.familyId)!;
      const unit = bank.units.find(
        ({ grade, section }) =>
          grade === family.course && family.unitSections.includes(section),
      );
      if (unit)
        existingWritten.push({
          id,
          unitId: unit.id,
          label: family.id,
          content: question.content,
        });
    }
  }
  const titles = new Map(
    [...registered, ...authored].flatMap(([id, family]) => [
      [id, family.title],
      [id.replace(/^legacy:/, ""), family.title],
    ]),
  );
  const previousRound = batch.prior.flatMap((raw) =>
    readChoiceStockManifest(raw).entries.map(replay),
  );
  const previousRoundKeys = previousRound.map((proof) => {
    const { question, choices } = parseProblemContent(proof.body.content);
    return {
      label: proof.familyKey,
      key: numericOnlyKey("", question, choices),
    };
  });
  const previousRoundHits = questions.flatMap((item) => {
    const key = numericOnlyKey("", item.question, item.choices);
    return previousRoundKeys
      .filter((peer) => peer.key === key)
      .map((peer) => ({ candidate: item.familyKey, peer: peer.label }));
  });
  const comparisons = {
    choiceReleaseCount,
    writtenReleaseCount,
    choiceRelease: comparePrepared(questions, existingChoice),
    earlierChoiceDrafts: comparePrepared(questions, extraChoice),
    writtenRelease: comparePrepared(questions, existingWritten),
    previousRound: {
      count: previousRound.length,
      pairs: previousRound.length * questions.length,
      hits: previousRoundHits,
    },
  };
  save("comparisons.json", {
    bankAt: bank.at,
    bankRows: bank.rows.length,
    units: bank.units,
    bankByUnit: Object.fromEntries(
      [...Map.groupBy(bank.rows, (row) => row.unitId)].map(([unitId, rows]) => [
        unitId,
        rows.length,
      ]),
    ),
    bankDecisions,
    ...comparisons,
    neighbors: bankNeighbors(questions, bank.rows, titles),
  });
  console.log(
    JSON.stringify(
      {
        answers: questions.length,
        bankRows: bank.rows.length,
        bankAt: bank.at,
        bankHolds: bankDecisions.filter(
          ({ state }) => state !== "manual-pending-input",
        ).length,
        choicePairs: comparisons.choiceRelease.pairs,
        earlierChoicePairs: comparisons.earlierChoiceDrafts.pairs,
        writtenPairs: comparisons.writtenRelease.pairs,
        stockHits: [
          comparisons.choiceRelease,
          comparisons.earlierChoiceDrafts,
          comparisons.writtenRelease,
          comparisons.previousRound,
        ].flatMap(({ hits }) => hits),
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(safeCode(error));
  process.exitCode = 1;
});
