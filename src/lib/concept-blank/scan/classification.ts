import type {
  ConceptBlankBank,
  ConceptBlankLevel,
} from "@/contracts/conceptBlank.contract";
import type {
  ScanClassification,
  ScanPage,
  ScanSnapshot,
  ScanTarget,
} from "@/contracts/conceptBlankScan.contract";

function targetSource(form: ScanPage["form"], kind: ScanTarget["kind"]) {
  switch (form) {
    case "recall":
      return kind === "concept" ? "concept" : null;
    case "term":
      return kind === "concept" || kind === "ox" ? kind : null;
    case "cloze":
      return kind === "cloze" ? "concept" : kind === "apply" ? kind : null;
    case "map":
      return kind === "concept" || kind === "example" ? "concept" : null;
    case "figure":
      return kind === "figure" ? kind : null;
  }
}

export function scanTargetSource(
  form: ScanPage["form"],
  question: ScanPage["questions"][number],
  target: ScanTarget,
) {
  const source = targetSource(form, target.kind);
  if (!source) return null;
  if (form !== "recall") return { source, rowId: question.sourceId };
  const prefix = `${question.id}.grade-`;
  return target.id.startsWith(prefix)
    ? { source, rowId: target.id.slice(prefix.length) }
    : null;
}

type Verified = {
  classification: ScanClassification;
  level: ConceptBlankLevel;
};

/** The print-time and legacy-reader mapping. Null means «분류 미확인». */
export function deriveScanClassification(
  snapshot: ScanSnapshot,
  bank: ConceptBlankBank,
): Map<string, ScanClassification | null> {
  return new Map(
    [...verifiedTargets(snapshot, bank)].map(([id, v]) => [
      id,
      v?.classification ?? null,
    ]),
  );
}

/**
 * 목표의 난이도 — 분류와 같은 확인을 지난 목표만(원장님 2026-12-07 «가능한 모든 팩터들로» · Codex 협의 (나)).
 * 🔴 발행 때만 부른다. 옛 지면을 읽을 때 부르면 지금 은행의 난이도를 그때 것으로 소급하게 된다.
 */
export function deriveScanLevels(
  snapshot: ScanSnapshot,
  bank: ConceptBlankBank,
): Map<string, ConceptBlankLevel> {
  const levels = new Map<string, ConceptBlankLevel>();
  for (const [id, v] of verifiedTargets(snapshot, bank))
    if (v) levels.set(id, v.level);
  return levels;
}

function verifiedTargets(
  snapshot: ScanSnapshot,
  bank: ConceptBlankBank,
): Map<string, Verified | null> {
  const rows = new Map<
    string,
    {
      source: ScanClassification["source"];
      section: string;
      level: ConceptBlankLevel;
    } | null
  >();
  const collections = {
    concept: bank.concepts,
    ox: bank.ox,
    apply: bank.apply,
    figure: bank.figures,
  } as const;
  for (const source of ["concept", "ox", "apply", "figure"] as const) {
    for (const row of collections[source]) {
      rows.set(
        row.id,
        rows.has(row.id)
          ? null
          : { source, section: row.section, level: row.level },
      );
    }
  }
  const sections = new Set(snapshot.selection.sections);
  const picks =
    snapshot.selection.pick &&
    new Map(
      snapshot.selection.pick.map((p) => [
        `${p.form}:${p.entryKind}:${p.entryId}`,
        p.blankSectionKey,
      ]),
    );
  const result = new Map<string, Verified | null>();
  for (const page of snapshot.pages) {
    const questions = new Map(page.questions.map((q) => [q.id, q]));
    for (const target of page.targets) {
      result.set(target.id, null);
      const question = questions.get(target.questionId);
      if (!question) continue;
      const identity = scanTargetSource(page.form, question, target);
      if (!identity) continue;
      const { source, rowId } = identity;
      const row = rows.get(rowId);
      if (!row || row.source !== source || !sections.has(row.section)) continue;
      if (page.form === "recall" && question.sourceId !== row.section) continue;
      if (question.figure && question.figure.section !== row.section) continue;
      if (picks && picks.get(`${page.form}:${source}:${rowId}`) !== row.section)
        continue;

      result.set(target.id, {
        classification: {
          source,
          sourceId: question.sourceId,
          section: row.section,
          ...(source === "concept" ? { conceptId: rowId } : {}),
        },
        level: row.level,
      });
    }
  }
  return result;
}
