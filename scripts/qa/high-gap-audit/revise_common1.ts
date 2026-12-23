/**
 * 1차 재검증에서 «보완»으로 막힌 행마다 새 판(gapRevision/common1)의 행을 1:1로 만든다. DB 에 붙지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/revise_common1.ts <rows.json> <전수-판정.json> <출력 폴더> [2]
 *
 * 끝에 2 를 붙이면 2차 유형(gapRevision/common1Round2)을 만든다. 차시를 옮긴 유형은 글이 같아도 새 행이 된다.
 * 출력: 새-판-행.json(검산기 · 메타 회복 도구가 그대로 읽는 꼴) · 새-판-판정.json · 전후-비교.json
 * 글과 답과 풀이가 저장된 행과 같으면(난도만 다르면) 새 행을 만들지 않고 «난도만»으로 적는다 — 같은 본문의 두 행이 생긴다.
 * 근본 결함 행은 여기서 다루지 않는다. 잠근 채로 두고 새 유형으로 대신한다.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  generateHighGapRevision,
  HIGH_GAP_REVISION_BOOK,
  REVISED,
  UnusableVariant,
  type RevisedProblem,
} from "../../../src/lib/high/gapRevision/common1";
import { REVISED_ROUND2 } from "../../../src/lib/high/gapRevision/common1Round2";
import {
  highExternalId,
  highFamilyKey,
  parseHighExternalId,
} from "../../../src/lib/high/loadKey";
import {
  asMultipleChoice,
  asShortAnswer,
} from "../../../src/lib/engine/deriveFormats";
import { choiceSeed } from "../../../src/lib/engine/expandEngine";
import { createRng } from "../../../src/lib/elementary/rng";
import { renderFigureSpec } from "../../../src/lib/figure/renderFigureSpec";
import {
  classifyFact,
  formatRuleVersion,
} from "../../db/problem-actual-format";
import { notation, replayDigest } from "./replay";

type Old = {
  id: string;
  externalId: string;
  content: string;
  answer: string;
  solution: string;
  difficulty: string;
  figureSvg: string | null;
  grade: string;
  section: string;
  problemType: string;
  metadata: { details: Record<string, unknown> } & Record<string, unknown>;
} & Record<string, unknown>;
type Judged = {
  externalId: string;
  problemId: string;
  type: string;
  variant: number;
  seed: number;
  section: string;
  questionType: string;
  verdict: string;
  reasons: string[];
  structure: string;
} & Record<string, unknown>;

const stemOf = (s: string) => s.split("\n①")[0]!;
/** 새 판에서 풀이의 길이나 차시가 바뀌어 판정의 값도 바뀌는 유형 */
const REJUDGED: Record<string, Record<string, unknown>> = {
  "H1-002": { lessonCode: "HC10110" },
  "H1-072": {
    lessonCode: "HC10215",
    achievementStandards: ["10공수1-02-07", "10공수1-02-01", "10공수1-01-02"],
    abilityEvidence:
      "주어진 허근을 근으로 하는 이차식으로 삼차식을 나눈 나머지가 0임을 보이고 항등식의 계수를 견주어 상수를 정한다",
    concepts: [
      {
        id: "h1-02-15-c3",
        term: "허근이 주어진 삼차방정식의 인수분해",
        role: "target",
      },
      {
        id: "h1-02-01-c1",
        term: "복소수가 서로 같을 조건",
        role: "supporting",
      },
      { id: "h1-01-07-c1", term: "항등식", role: "supporting" },
    ],
  },
};

async function main() {
  const [rowsFile, judgedFile, out, round] = process.argv.slice(2);
  const book = round === "2" ? REVISED_ROUND2 : REVISED;
  if (!rowsFile || !judgedFile || !out)
    throw new Error("rows · 전수-판정 · 출력 폴더가 필요하다");
  const read = <T>(f: string) =>
    (JSON.parse(readFileSync(f, "utf8")) as { rows: T[] }).rows;
  const old = new Map(read<Old>(rowsFile).map((r) => [r.externalId, r]));
  // 운영 단원표(extract.ts 가 읽어 둔 것) — 차시를 옮긴 행은 옛 단원 ID 를 물려받으면 안 된다
  const units = (
    JSON.parse(readFileSync(rowsFile, "utf8")) as {
      units: { id: string; chapter: string; section: string }[];
    }
  ).units;
  const version = formatRuleVersion();
  const made: unknown[] = [],
    judged: unknown[] = [],
    compare: Record<string, unknown>[] = [];
  const problems: string[] = [];
  for (const j of read<Judged>(judgedFile)) {
    const conceptOnly = j.reasons.every((r) => r.startsWith("개념"));
    if (j.verdict !== "보완" || conceptOnly || !(j.type in book)) continue;
    // 2차에서 발문이 겹치거나 교과서 문항과 닮은 행은 고칠 수 없다 — 대체 유형이 대신한다(1차는 새 판이 스스로 던진다)
    if (round === "2" && j.reasons.some((r) => /^(중복|원작성)/.test(r)))
      continue;
    const before = old.get(j.externalId)!;
    const base = {
      type: j.type,
      variant: j.variant,
      questionType: j.questionType,
      oldExternalId: j.externalId,
      oldProblemId: j.problemId,
      reasons: j.reasons,
    };
    let p: RevisedProblem;
    try {
      p = generateHighGapRevision(j.type, j.seed, j.variant, book);
    } catch (e) {
      if (!(e instanceof UnusableVariant)) throw e;
      compare.push({ ...base, result: "새 판 없음", why: e.message });
      continue;
    }
    const moved = p.unitSection !== j.section;
    const target = moved
      ? units.filter((u) => u.section === p.unitSection)
      : [{ id: before.unitId, chapter: before.chapter }];
    if (target.length !== 1)
      throw new Error(
        `${j.externalId}: ${p.unitSection} 의 단원이 하나가 아니다`,
      );
    const typeKey = `${HIGH_GAP_REVISION_BOOK}|${p.unitSection}|${j.type}`;
    const familyKey = highFamilyKey(typeKey);
    const given = {
      content: p.content,
      answer: p.answer,
      solution: p.solution,
      distractors: p.distractors,
      familyKey,
    };
    const f =
      j.questionType === "객관식"
        ? asMultipleChoice(
            given as never,
            createRng(choiceSeed(familyKey, j.variant)),
          )
        : asShortAnswer(given as never);
    if (stemOf(f.content) !== stemOf(before.content))
      problems.push(`${j.externalId}: 발문이 처음 판과 다르다`);
    const same =
      !moved &&
      f.content === before.content &&
      f.answer === before.answer &&
      f.solution === before.solution;
    if (same) {
      compare.push({
        ...base,
        result: "난도만",
        difficulty: { before: before.difficulty, after: p.difficulty },
      });
      continue;
    }
    let svg: string | null = null;
    if (p.figureSpec) {
      const d = await renderFigureSpec(p.figureSpec as never);
      svg = d.ok ? d.svg : null;
    }
    if (svg !== before.figureSvg)
      problems.push(`${j.externalId}: 그림이 처음 판과 다르다`);
    const externalId = highExternalId({
      typeKey,
      seed: j.seed,
      variant: j.variant,
      questionType: j.questionType as never,
    });
    if (parseHighExternalId(externalId)?.typeKey !== typeKey)
      problems.push(`${externalId}: 열쇠를 되읽지 못한다`);
    const row = {
      ...before,
      id: null,
      externalId,
      familyKey,
      problemCode: null,
      unitId: target[0]!.id,
      chapter: target[0]!.chapter,
      section: p.unitSection,
      content: f.content,
      answer: f.answer,
      solution: f.solution,
      questionType: j.questionType,
      difficulty: p.difficulty,
      figureSvg: svg,
      directUseAllowed: false,
      questionGroupKey: null,
    };
    const fact = classifyFact(row as never, version);
    const details = before.metadata.details as {
      generation: Record<string, unknown>;
    } & Record<string, unknown>;
    const mark = (value: string) =>
      f.content
        .split("\n")
        .find((l) => /^[①②③④⑤]/.test(l) && l.slice(2) === value)?.[0];
    const mcq = j.questionType === "객관식";
    if (mcq && p.mistakes.some((m) => !mark(m.value)))
      problems.push(`${externalId}: 오답의 보기 자리를 못 찾음`);
    const meta = {
      ...before.metadata,
      type_key: typeKey,
      details: {
        ...details,
        generation: {
          ...details.generation,
          familyId: typeKey,
          origin: `고등 ${typeKey} ${String(details.typeLabel)}`,
          revisionOf: j.externalId,
        },
        verification: [
          `actual-format: ${fact.actualFormat}`,
          `declared-tier: ${p.difficulty}`,
        ],
        ...(mcq
          ? {
              distractorMarks: p.mistakes.map((m) => ({
                mark: mark(m.value),
                value: m.value,
                mistake: m.why,
              })),
            }
          : {}),
      },
    };
    const faults = notation(row);
    if (faults.length) problems.push(`${externalId}: ${faults.join(" · ")}`);
    const digest = replayDigest(row as never, svg);
    made.push({ ...row, metadata: meta });
    judged.push({
      ...j,
      ...REJUDGED[j.type],
      ...(moved ? { section: p.unitSection, unitId: target[0]!.id } : {}),
      verdict: "보완",
      reasons: ["개념: 새 판의 메타데이터를 아직 잇지 않았다"],
      externalId,
      problemId: null,
      typeKey,
      familyKey,
      difficulty: p.difficulty,
      structure: p.branch,
      actualFormat: fact.actualFormat,
      formatDigest: fact.actualFormatDigest,
      rowDigest: digest,
    });
    compare.push({
      ...base,
      result: "새 판",
      externalId,
      rowDigest: digest,
      oldRowDigest: j.rowDigest,
      branch: p.branch,
      difficulty: { before: before.difficulty, after: p.difficulty },
      solutionChanged: f.solution !== before.solution,
      ...(moved
        ? { section: { before: j.section, after: p.unitSection } }
        : {}),
      choices: mcq
        ? {
            before: before.content.split("\n").filter((l) => /^[①-⑤]/.test(l)),
            after: f.content.split("\n").filter((l) => /^[①-⑤]/.test(l)),
            mistakes: p.mistakes,
          }
        : null,
    });
  }
  mkdirSync(out, { recursive: true });
  const write = (name: string, rows: unknown[]) =>
    writeFileSync(
      path.join(out, name),
      JSON.stringify({ version, rows }, null, 1) + "\n",
    );
  write("새-판-행.json", made);
  write("새-판-판정.json", judged);
  write("전후-비교.json", compare);
  const tally: Record<string, number> = {};
  for (const c of compare) {
    const k = `${c.type} ${c.questionType} ${c.result}`;
    tally[k] = (tally[k] ?? 0) + 1;
  }
  console.log(JSON.stringify({ made: made.length, tally, problems }, null, 1));
  if (problems.length) process.exitCode = 1;
}
void main();
