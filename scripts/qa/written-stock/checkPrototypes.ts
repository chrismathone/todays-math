import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { contentDigest } from "@/lib/examStudy/identity";
import {
  candidateId,
  editorialSolution,
  lessons,
  lessonTerms,
} from "./catalog";
import { prototypes } from "./prototypes";
import { thinLessonTasks } from "./thinLessons";
import { writeArtifact } from "./review";
import { matchesTaskShape, possibleRepeat, statementKeys } from "./shape";

async function main() {
  const [destination, base] = process.argv.slice(2);
  assert(
    destination,
    "Provide an output directory and optionally the 02 baseline directory.",
  );
  const folder = resolve(destination);
  const baseline = base ? resolve(base) : folder;
  if (base) assert.notEqual(folder, baseline);
  const batch: {
    tag: string;
    totals: { secured: number };
    deficits: {
      lessonKey: string;
      difficulty: string;
      secured: number;
      remaining: number;
    }[];
    candidates: {
      id: string;
      lessonKey: string;
      content: string;
      figureSvg: string | null;
    }[];
  } = JSON.parse(await readFile(resolve(baseline, "batch.json"), "utf8"));
  const authored = base ? thinLessonTasks : prototypes;
  const proposed = authored.map((spec) => {
    const { author, anchors, cues } = spec;
    const family = createReasoningFamily(author);
    const draft = family.generate(0, 0);
    const proof = verifyDraft(family, draft);
    assert(
      proof.valid &&
        proof.checks.includes("independent-solution") &&
        proof.checks.includes("native-rubric"),
      `${author.id}: ${proof.errors.join(", ")}`,
    );
    assert(
      matchesTaskShape(cues, draft.content),
      `${author.id}: 비교 단서 불일치`,
    );
    const key = lessons.find(
      (lesson) =>
        lesson.startsWith(author.grade + "::") &&
        lesson.endsWith("::" + author.section),
    );
    const cell = base
      ? batch.deficits.find(
          (row) =>
            row.lessonKey === key && row.difficulty === author.difficulty,
        )
      : undefined;
    if (base)
      assert(
        cell && cell.secured <= 1 && cell.remaining > 0,
        `${author.id}: 우선 차시 아님`,
      );
    assert(
      key &&
        anchors.every((id) => lessonTerms(key).some((term) => term.id === id)),
      author.id,
    );
    assert(draft.rubric?.revision === 2);
    const print = editorialSolution(draft.solution);
    assert(!print.needsEdit);
    return {
      id: candidateId(family, draft),
      lessonKey: key,
      difficulty: author.difficulty,
      familyId: family.id,
      familyVersion: family.version,
      digest: contentDigest(draft),
      grade: author.grade,
      title: author.title,
      anchors,
      draft,
      proof,
      cues,
      print: print.solution,
      keys: statementKeys(draft),
      ...("shape" in spec
        ? { shape: spec.shape, distinction: spec.distinction }
        : {}),
      ...(cell ? { previousSecured: cell.secured } : {}),
    };
  });
  assert.equal(new Set(proposed.map((row) => row.id)).size, proposed.length);
  if (base) assert.equal(batch.candidates.length, batch.totals.secured);
  const { readBank } = await import("./bank");
  const { safeCode } = await import("../../db/problem-actual-format");
  const evidence = await readBank(
    [...new Set(proposed.map((row) => row.lessonKey))],
    proposed,
  ).catch((error: unknown) => {
    throw Error(safeCode(error));
  });
  const rows = proposed.map(({ keys, cues, draft, print, ...item }) => {
    const bank = evidence.comparisons.find((row) => row.id === item.id)!;
    const earlier = batch.candidates.filter(
      (row) => row.lessonKey === item.lessonKey && (base || row.id !== item.id),
    );
    const stockMatches = earlier.flatMap((row) => {
      const signal =
        possibleRepeat(keys, statementKeys(row)) ??
        (base && matchesTaskShape(cues, row.content)
          ? "three-axis-review"
          : null);
      return signal ? [{ id: row.id, signal }] : [];
    });
    const draftMatches = base
      ? proposed.flatMap((row) => {
          if (row.lessonKey !== item.lessonKey || row.id === item.id) return [];
          const signal =
            possibleRepeat(keys, row.keys) ??
            (matchesTaskShape(cues, row.draft.content) ||
            matchesTaskShape(row.cues, draft.content)
              ? "three-axis-review"
              : null);
          return signal ? [{ id: row.id, signal }] : [];
        })
      : [];
    return {
      ...item,
      parameters: draft.parameters,
      difficultyBasis: draft.difficultyBasis,
      content: draft.content,
      answer: draft.answer,
      solution: print,
      rubric: draft.rubric!,
      bank,
      stockMatches,
      ...(base ? { draftMatches, stockCompared: earlier.length } : {}),
      cueGroups: cues.map((axis) => axis.map((cue) => cue.source)),
      reviewStatus:
        bank.numericStem ||
        bank.wording ||
        bank.diagram ||
        bank.taskShape ||
        stockMatches.length ||
        draftMatches.length
          ? "duplicate-review"
          : "pending",
    };
  });
  const added = rows.filter((row) => row.reviewStatus === "pending");
  const summary = base
    ? {
        sourceBatch: batch.tag,
        previous: batch.candidates.length,
        added: added.length,
        cumulative: batch.candidates.length + added.length,
        byLesson: [...new Set(rows.map((row) => row.lessonKey))].map(
          (lessonKey) => {
            const previous = rows.find(
              (row) => row.lessonKey === lessonKey,
            )!.previousSecured!;
            const count = added.filter(
              (row) => row.lessonKey === lessonKey,
            ).length;
            return {
              lessonKey,
              previous,
              added: count,
              cumulative: previous + count,
            };
          },
        ),
      }
    : undefined;
  const filename = base ? "THIN-LESSONS" : "PROTOTYPES";
  await writeArtifact(
    resolve(folder, `${filename}.json`),
    JSON.stringify(
      {
        bankObservedAt: evidence.observedAt,
        ...(summary ? { summary, bankIsolation: evidence.isolation } : {}),
        candidates: rows,
      },
      null,
      2,
    ) + "\n",
  );
  const markdown = [
    "# 우선 차시 심화하 · 새 문형 초안",
    "",
    summary
      ? `기준 배치 \`${summary.sourceBatch}\` ${summary.previous}문항에서 ${summary.added}문항이 늘어 누적 ${summary.cumulative}문항이다. 심화하 검토 후보가 0~1개였던 차시만 다뤘다.`
      : "세 문형은 각각 독립 풀이와 채점 기준을 점검했다. 대조를 통과한 문형은 누적 재고에서 새 문형으로 표시한다.",
  ];
  if (summary) {
    markdown.push(
      "",
      "| 차시 | 02 확보 | 순증 | 누적 |",
      "| --- | ---: | ---: | ---: |",
      ...summary.byLesson.map(
        (row) =>
          `| ${row.lessonKey.replaceAll("::", " · ")} | ${row.previous} | ${row.added} | ${row.cumulative} |`,
      ),
      "",
      `은행 읽기 전용 조회 시각은 ${new Date(evidence.observedAt).toLocaleString("sv-SE", { timeZone: "Asia/Seoul" })} KST다. 02 묶음과 같은 차시의 모든 난도를 대조하고 새 초안끼리도 비교했다.`,
    );
  }
  for (const row of rows) {
    markdown.push(
      "",
      `## ${row.grade} · ${row.title}`,
      "",
      `차시 키 \`${row.lessonKey}\` · ${row.difficulty}`,
      "",
      `문항 ID \`${row.id}\``,
      "",
      row.content,
      "",
      "**정답**",
      "",
      row.answer,
      "",
      "**풀이**",
      "",
      row.solution,
      "",
      `**채점 기준 · ${row.rubric.totalPoints}점**`,
      "",
    );
    for (const criterion of row.rubric.criteria) {
      markdown.push(`- ${criterion.points}점 · ${criterion.expected}`);
      if ("scoring" in criterion)
        for (const part of criterion.scoring.partial)
          markdown.push(`  - ${part.points}점 · ${part.condition}`);
      markdown.push(`  - 대체 풀이 · ${criterion.alternatives.join(" · ")}`);
    }
    if (row.shape)
      markdown.push(
        "",
        "**조건과 판단**",
        "",
        row.shape.givens +
          ". " +
          row.shape.unknown +
          ". " +
          row.shape.reasoning,
        "",
        row.distinction!,
      );
    markdown.push(
      "",
      `은행 발문 ${row.bank.scanned}건 대조 · 은행 검토 신호 ${row.bank.numericStem + row.bank.wording + row.bank.diagram + row.bank.taskShape}건 · 누적 후보 검토 신호 ${row.stockMatches.length}건`,
      ...(base
        ? [
            `02 같은 차시 발문 ${row.stockCompared}건 대조 · 이번 초안 간 검토 신호 ${row.draftMatches!.length}건 · ${row.reviewStatus === "pending" ? "순증에 포함" : "추가 검토에 보류"}`,
          ]
        : []),
    );
  }
  await writeArtifact(
    resolve(folder, `${filename}.md`),
    markdown.join("\n") + "\n",
  );
  console.log(
    JSON.stringify(rows.map(({ id, reviewStatus }) => ({ id, reviewStatus }))),
  );
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "WRITTEN_STOCK_PROTOTYPES_FAILED",
  );
  process.exitCode = 1;
});
