/**
 * 잠근 근본 결함 행을 대신하는 새 유형(gapRevision/common1New)의 행을 만든다. DB 에 붙지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/replace_common1.ts <출력 폴더> [2]
 *
 * 끝에 2 를 붙이면 2차의 대체 유형(gapRevision/common1NewRound2)을 만든다.
 * 갈래마다 한 발문(단답형 · 객관식)만 낸다 — 수만 바꾼 것을 더 내지 않는다. 출력의 꼴은 revise_common1.ts 와 같다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  HIGH_GAP_REVISION_BOOK,
  type RevisedProblem,
} from "../../../src/lib/high/gapRevision/common1";
import {
  generateHighGapReplacement,
  REPLACEMENT,
} from "../../../src/lib/high/gapRevision/common1New";
import {
  generateHighGapReplacementRound2,
  REPLACEMENT_ROUND2,
} from "../../../src/lib/high/gapRevision/common1NewRound2";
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
type Concept = readonly [
  id: string,
  term: string,
  role: "target" | "supporting",
];
type Evidence = {
  ability: string;
  how: string;
  lesson: string;
  domain: string;
  standards: readonly string[];
  concepts: readonly Concept[];
};
const COUNTING = {
  lesson: "HC10301",
  domain: "data_possibility",
  standards: ["10공수1-03-01"],
};
const EVIDENCE: Record<string, Evidence> = {
  "H1-901": {
    ...COUNTING,
    ability: "problem_solving",
    how: "두 조건에 함께 걸리는 가운데 자리를 기준으로 경우를 나누어 곱의 법칙과 합의 법칙을 차례로 쓴다",
    concepts: [
      ["h1-03-01-c1", "합의 법칙", "target"],
      ["h1-03-01-c2", "곱의 법칙", "target"],
    ],
  },
  "H1-902": {
    ...COUNTING,
    ability: "reasoning",
    how: "마지막 이동으로 경우를 나누면 가까운 점의 방법의 수로 고쳐짐을 알아내고 합의 법칙을 되풀이해 쓴다",
    concepts: [
      ["h1-03-01-c1", "합의 법칙", "target"],
      ["h1-03-01-c2", "곱의 법칙", "supporting"],
    ],
  },
  "H1-903": {
    lesson: "HC10104",
    domain: "change_relation",
    standards: ["10공수1-01-01"],
    ability: "problem_solving",
    how: "두 식의 곱을 두 수의 곱의 완전제곱식으로 다시 묶어 곱을 구하고 부호의 조건으로 하나를 고른다",
    concepts: [
      ["h1-01-04-c1", "두 수의 합과 곱을 이용한 변형", "target"],
      ["h1-01-04-c2", "세제곱의 합과 차의 변형", "supporting"],
    ],
  },
  "H1-904": {
    lesson: "HC10211",
    domain: "change_relation",
    standards: ["10공수1-02-04", "10공수1-02-05", "10공수1-02-03"],
    ability: "problem_solving",
    how: "그래프가 잘라 낸 선분의 길이를 이차방정식의 두 근의 차로 옮겨 직선의 위치를 정한다",
    concepts: [
      ["h1-02-11-c1", "이차함수의 그래프와 x축의 위치 관계", "target"],
      ["h1-02-11-c2", "이차함수의 그래프와 직선의 위치 관계", "target"],
      ["h1-02-09-c1", "이차방정식의 근과 계수의 관계", "supporting"],
    ],
  },
  "H1-905": {
    lesson: "HC10112",
    domain: "change_relation",
    standards: ["10공수1-01-03"],
    ability: "reasoning",
    how: "인수분해한 두 자연수의 곱이 소수가 되려면 한 인수가 1이어야 함을 끌어내고 남은 값이 소수인지 가린다",
    concepts: [["h1-01-12-c2", "제곱의 차로 고치는 인수분해", "target"]],
  },
};

const [out, round] = process.argv.slice(2);
if (!out) throw new Error("출력 폴더가 필요하다");
type Job = {
  id: string;
  title: string;
  branches: number;
  make: (variant: number) => RevisedProblem;
};
const JOBS: Job[] =
  round === "2"
    ? Object.entries(REPLACEMENT_ROUND2).map(([id, [, branches, title]]) => ({
        id,
        title,
        branches,
        make: (v) => generateHighGapReplacementRound2(id, SEED, v),
      }))
    : Object.entries(REPLACEMENT).map(([id, [title]]) => ({
        id,
        title,
        branches: 4,
        make: (v) => generateHighGapReplacement(id, SEED, v),
      }));
const version = formatRuleVersion();
const rows: unknown[] = [],
  judged: unknown[] = [],
  problems: string[] = [];
for (const { id, title, branches, make } of JOBS)
  for (let variant = 0; variant < branches; variant += 1) {
    const p = make(variant);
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
      const e = EVIDENCE[id]!;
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
        lessonCode: e.lesson,
        difficulty: p.difficulty,
        questionType: f.questionType,
        actualFormat: fact.actualFormat,
        formatDigest: fact.actualFormatDigest,
        rowDigest: replayDigest(row as never, null),
        structure: p.branch,
        achievementStandards: e.standards,
        contentDomainProposal: e.domain,
        abilityDomainProposal: e.ability,
        abilityEvidence: e.how,
        concepts: e.concepts.map(([c, term, role]) => ({ id: c, term, role })),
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
