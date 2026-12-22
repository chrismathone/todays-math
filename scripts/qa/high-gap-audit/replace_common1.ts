/**
 * 잠근 근본 결함 행을 대신하는 새 유형(gapRevision/common1New)의 행을 만든다. DB 에 붙지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/replace_common1.ts <출력 폴더>
 *
 * 갈래마다 한 발문(단답형 · 객관식)만 낸다 — 수만 바꾼 것을 더 내지 않는다. 출력의 꼴은 revise_common1.ts 와 같다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { HIGH_GAP_REVISION_BOOK } from "../../../src/lib/high/gapRevision/common1";
import {
  generateHighGapReplacement,
  REPLACEMENT,
} from "../../../src/lib/high/gapRevision/common1New";
import { highExternalId, highFamilyKey } from "../../../src/lib/high/loadKey";
import {
  asMultipleChoice,
  asShortAnswer,
} from "../../../src/lib/engine/deriveFormats";
import { choiceSeed } from "../../../src/lib/engine/expandEngine";
import { createRng } from "../../../src/lib/elementary/rng";
import {
  classifyFact,
  formatRuleVersion,
} from "../../db/problem-actual-format";
import { notation, replayDigest } from "./replay";

const SEED = 20261223;
const EVIDENCE: Record<string, readonly [ability: string, how: string]> = {
  "H1-901": [
    "problem_solving",
    "두 조건에 함께 걸리는 가운데 자리를 기준으로 경우를 나누어 곱의 법칙과 합의 법칙을 차례로 쓴다",
  ],
  "H1-902": [
    "reasoning",
    "마지막 이동으로 경우를 나누면 가까운 점의 방법의 수로 고쳐짐을 알아내고 합의 법칙을 되풀이해 쓴다",
  ],
};

const out = process.argv[2];
if (!out) throw new Error("출력 폴더가 필요하다");
const version = formatRuleVersion();
const rows: unknown[] = [],
  judged: unknown[] = [],
  problems: string[] = [];
for (const [id, [title]] of Object.entries(REPLACEMENT))
  for (let variant = 0; variant < 4; variant += 1) {
    const p = generateHighGapReplacement(id, SEED, variant);
    const typeKey = `${HIGH_GAP_REVISION_BOOK}|${p.unitSection}|${id}`;
    const familyKey = highFamilyKey(typeKey);
    const given = {
      content: p.content,
      answer: p.answer,
      solution: p.solution,
      distractors: p.distractors,
      familyKey,
    } as never;
    for (const f of [
      asShortAnswer(given),
      asMultipleChoice(given, createRng(choiceSeed(familyKey, variant))),
    ]) {
      const externalId = highExternalId({
        typeKey,
        seed: SEED,
        variant,
        questionType: f.questionType as never,
      });
      const row = {
        id: null,
        externalId,
        familyKey,
        grade: p.grade,
        section: p.unitSection,
        content: f.content,
        answer: f.answer,
        solution: f.solution,
        questionType: f.questionType,
        problemType: "활용",
        difficulty: p.difficulty,
        figureSvg: null,
        questionGroupKey: null,
        directUseAllowed: false,
      };
      const fact = classifyFact(row as never, version);
      const faults = notation(row as never);
      if (faults.length) problems.push(`${externalId}: ${faults.join(" · ")}`);
      const mark = (value: string) =>
        f.content
          .split("\n")
          .find((l) => /^[①②③④⑤]/.test(l) && l.slice(2) === value)?.[0];
      rows.push({
        ...row,
        metadata: {
          type_key: typeKey,
          provenance: "engine",
          schema_version: 1,
          details: {
            typeLabel: title,
            generation: {
              engine: "legacy-math",
              seed: SEED,
              variant,
              familyId: typeKey,
              origin: `고등 ${typeKey} ${title}`,
              parameters: p.facts,
            },
            verification: [
              `actual-format: ${fact.actualFormat}`,
              `declared-tier: ${p.difficulty}`,
            ],
            ...(f.questionType === "객관식"
              ? {
                  distractorMarks: p.mistakes.map((m) => ({
                    mark: mark(m.value),
                    value: m.value,
                    mistake: m.why,
                  })),
                }
              : {}),
          },
        },
      });
      const [ability, how] = EVIDENCE[id]!;
      const role = (c: string, term: string, r: string) => ({
        id: c,
        term,
        role: r,
      });
      judged.push({
        verdict: "보완",
        externalId,
        problemId: null,
        type: id,
        typeKey,
        typeLabel: title,
        seed: SEED,
        variant,
        familyKey,
        grade: p.grade,
        section: p.unitSection,
        lessonCode: "HC10301",
        difficulty: p.difficulty,
        questionType: f.questionType,
        actualFormat: fact.actualFormat,
        formatDigest: fact.actualFormatDigest,
        rowDigest: replayDigest(row as never, null),
        structure: p.branch,
        achievementStandards: ["10공수1-03-01"],
        contentDomainProposal: "data_possibility",
        abilityDomainProposal: ability,
        abilityEvidence: how,
        concepts: [
          role("h1-03-01-c1", "합의 법칙", "target"),
          role(
            "h1-03-01-c2",
            "곱의 법칙",
            id === "H1-901" ? "target" : "supporting",
          ),
        ],
        reasons: ["개념: 새 유형의 메타데이터를 아직 잇지 않았다"],
      });
    }
  }
mkdirSync(out, { recursive: true });
for (const [name, list] of [
  ["새-판-행.json", rows],
  ["새-판-판정.json", judged],
] as const)
  writeFileSync(
    path.join(out, name),
    JSON.stringify({ version, rows: list }, null, 1) + "\n",
  );
console.log(JSON.stringify({ made: rows.length, problems }, null, 1));
if (problems.length) process.exitCode = 1;
