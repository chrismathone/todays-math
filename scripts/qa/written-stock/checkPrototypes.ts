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
import { writeArtifact } from "./review";
import { matchesTaskShape, possibleRepeat, statementKeys } from "./shape";

async function main() {
  const folder = resolve(process.argv[2]);
  const batch: {
    candidates: {
      id: string;
      lessonKey: string;
      content: string;
      figureSvg: string | null;
    }[];
  } = JSON.parse(await readFile(resolve(folder, "batch.json"), "utf8"));
  const proposed = prototypes.map(({ author, anchors, cues }) => {
    const family = createReasoningFamily(author);
    const draft = family.generate(0, 0);
    const proof = verifyDraft(family, draft);
    assert(
      proof.valid &&
        proof.checks.includes("independent-solution") &&
        proof.checks.includes("native-rubric"),
      author.id,
    );
    assert(matchesTaskShape(cues, draft.content), author.id);
    const key = lessons.find(
      (lesson) =>
        lesson.startsWith(author.grade + "::") &&
        lesson.endsWith("::" + author.section),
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
    };
  });
  const { readBank } = await import("./bank");
  const { safeCode } = await import("../../db/problem-actual-format");
  const evidence = await readBank(
    proposed.map((row) => row.lessonKey),
    proposed,
  ).catch((error: unknown) => {
    throw Error(safeCode(error));
  });
  const rows = proposed.map(({ keys, cues, draft, print, ...item }) => {
    const bank = evidence.comparisons.find((row) => row.id === item.id)!;
    const stockMatches = batch.candidates
      .filter((row) => row.lessonKey === item.lessonKey && row.id !== item.id)
      .flatMap((row) => {
        const signal = possibleRepeat(keys, statementKeys(row));
        return signal ? [{ id: row.id, signal }] : [];
      });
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
      cueGroups: cues.map((axis) => axis.map((cue) => cue.source)),
      reviewStatus:
        bank.numericStem ||
        bank.wording ||
        bank.diagram ||
        bank.taskShape ||
        stockMatches.length
          ? "duplicate-review"
          : "pending",
    };
  });
  await writeArtifact(
    resolve(folder, "PROTOTYPES.json"),
    JSON.stringify(
      {
        bankObservedAt: evidence.observedAt,
        candidates: rows,
      },
      null,
      2,
    ) + "\n",
  );
  const markdown = [
    "# 우선 차시 심화하 · 새 문형 초안",
    "",
    "세 문형은 각각 독립 풀이와 채점 기준을 점검했다. 대조를 통과한 문형은 누적 재고에서 새 문형으로 표시한다.",
  ];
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
    markdown.push(
      "",
      `은행 발문 ${row.bank.scanned}건 대조 · 은행 검토 신호 ${row.bank.numericStem + row.bank.wording + row.bank.diagram + row.bank.taskShape}건 · 누적 후보 검토 신호 ${row.stockMatches.length}건`,
    );
  }
  await writeArtifact(
    resolve(folder, "PROTOTYPES.md"),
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
