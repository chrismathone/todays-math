/**
 * 대조 — 복사한 뒤(또는 드라이런의 쓰기 안에서) 대상이 원본과 같은지.
 *   ① 표마다 id 집합 · 칸 글이 같다(compareTable)
 *   ② 행끼리 · 행과 파일 사이의 가리킴이 대상 안에서 다 닿는다(checkReferences)
 *   ③ mathlab 사람 · 지점 id 가 글 어디에도 남지 않았고, 고르지 않은 원본 행을 글이 가리키지 않는다(scanTextIds)
 *   ④ 잇기 칸의 값은 대상 지점 · 짝 표의 계정뿐이다(checkLinkedValues)
 */
import { fileUrlKeys } from "./files";
import type { Links, TargetRows } from "./link";
import { COPY_TABLES } from "./tables";
import type { Row } from "./sql";

export interface TableCheck {
  readonly table: string;
  readonly expected: number;
  readonly found: number;
  readonly missing: string[];
  readonly differing: { id: string; columns: string[] }[];
  /** 대상 표에 있는데 이번 복사분이 아닌 줄 — 오류가 아니다(앱이 새로 쓴 줄일 수 있다) */
  readonly extra: number;
  readonly ok: boolean;
}

export function compareTable(
  table: string,
  expected: readonly Row[],
  actual: readonly Row[],
  totalInTarget: number,
): TableCheck {
  const byId = new Map(actual.map((r) => [r.id!, r]));
  const missing: string[] = [];
  const differing: { id: string; columns: string[] }[] = [];
  for (const row of expected) {
    const found = byId.get(row.id!);
    if (!found) {
      missing.push(row.id!);
      continue;
    }
    const columns = Object.keys(row).filter((c) => row[c] !== found[c]);
    if (columns.length) differing.push({ id: row.id!, columns });
  }
  const found = expected.length - missing.length;
  return {
    table,
    expected: expected.length,
    found,
    missing,
    differing,
    extra: totalInTarget - found,
    ok: !missing.length && !differing.length,
  };
}

export interface ReferenceProblem {
  readonly rule: string;
  readonly broken: string[];
}

export interface ReferenceCheck {
  /** 복사가 끊은 가리킴 — 멈출 일 */
  readonly broken: ReferenceProblem[];
  /** 원본에서도 끊겨 있던 가리킴(가리키는 id 가 원본 어느 표에도 없다) — 그대로 옮기고 보고만 */
  readonly inherited: ReferenceProblem[];
}

/**
 * 가리킴 규칙. 외래 키가 없는 칸(참조 문항 · 교정 기록 · 피드백의 시험지 id, 참조 문항 source 글, 파일)이 대상이다 —
 * 외래 키가 있는 칸도 같이 본다(드라이런 안에서 같은 규칙으로 잰다).
 * known.orphanRefIds: 원본에서도 시험지가 없는 참조 문항(--include-orphan-refs) · known.missingKeys: 원본 저장소에도 없는 파일 ·
 * known.sourceIds: 원본 모든 표의 id — 끊긴 값이 여기에도 없으면 «원본에서도 끊김»으로 가른다(주지 않으면 다 «복사가 끊음»).
 */
export function checkReferences(
  rows: TargetRows,
  objects: { private: ReadonlySet<string>; public: ReadonlySet<string> },
  publicBase: string,
  known: {
    orphanRefIds: ReadonlySet<string>;
    missingKeys: ReadonlySet<string>;
    sourceIds?: ReadonlySet<string>;
  },
): ReferenceCheck {
  const ids = (table: string) => new Set((rows[table] ?? []).map((r) => r.id!));
  const papers = ids("mathlab_exam_paper");
  const analyses = ids("mathlab_exam_analysis");
  const schools = ids("mathlab_school");
  const concepts = ids("mathlab_concept");
  const questions = ids("mathlab_question");
  const problems: ReferenceProblem[] = [];
  const inherited: ReferenceProblem[] = [];
  const rule = (name: string, table: string, bad: (row: Row) => boolean) => {
    const broken = (rows[table] ?? []).filter(bad).map((r) => r.id!);
    if (broken.length) problems.push({ rule: name, broken });
  };
  const ref = (
    table: string,
    column: string,
    target: string,
    set: ReadonlySet<string>,
    nullable: boolean,
    skip?: ReadonlySet<string>,
  ) => {
    const name = `${table}.${column} → ${target}`;
    const bad = (rows[table] ?? []).filter(
      (row) =>
        !skip?.has(row.id!) &&
        (row[column] === null ? !nullable : !set.has(row[column]!)),
    );
    const fromSource = bad.filter(
      (row) =>
        row[column] !== null &&
        known.sourceIds !== undefined &&
        !known.sourceIds.has(row[column]!),
    );
    const byCopy = bad.filter((row) => !fromSource.includes(row));
    if (byCopy.length)
      problems.push({ rule: name, broken: byCopy.map((r) => r.id!) });
    if (fromSource.length)
      inherited.push({ rule: name, broken: fromSource.map((r) => r.id!) });
  };

  ref(
    "mathlab_exam_analysis",
    "exam_paper_id",
    "mathlab_exam_paper",
    papers,
    false,
  );
  ref(
    "mathlab_exam_analysis_extension",
    "analysis_id",
    "mathlab_exam_analysis",
    analyses,
    false,
  );
  ref(
    "mathlab_article_copy_event",
    "exam_paper_id",
    "mathlab_exam_paper",
    papers,
    false,
  );
  ref(
    "mathlab_exam_question_reference",
    "exam_paper_id",
    "mathlab_exam_paper",
    papers,
    true,
    known.orphanRefIds,
  );
  ref(
    "mathlab_exam_question_reference",
    "analysis_id",
    "mathlab_exam_analysis",
    analyses,
    true,
    known.orphanRefIds,
  );
  rule(
    "mathlab_exam_question_reference.source = ExamPaper:{exam_paper_id}",
    "mathlab_exam_question_reference",
    (row) =>
      Boolean(row.source?.startsWith("ExamPaper:")) &&
      row.source !== `ExamPaper:${row.exam_paper_id}`,
  );
  ref(
    "mathlab_metadata_correction_log",
    "exam_paper_id",
    "mathlab_exam_paper",
    papers,
    false,
  );
  ref(
    "mathlab_exam_feedback",
    "exam_paper_id",
    "mathlab_exam_paper",
    papers,
    false,
  );
  ref(
    "mathlab_exam_feedback",
    "analysis_id",
    "mathlab_exam_analysis",
    analyses,
    true,
  );
  ref("mathlab_exam_paper", "school_id", "mathlab_school", schools, true);
  ref("mathlab_question", "exam_paper_id", "mathlab_exam_paper", papers, true);
  ref("mathlab_question", "concept_id", "mathlab_concept", concepts, true);
  ref("mathlab_question", "variant_of_id", "mathlab_question", questions, true);
  ref(
    "mathlab_tenant_nearby_group",
    "school_id",
    "mathlab_school",
    schools,
    false,
  );
  rule(
    "mathlab_exam_paper.file_urls → exam-analysis-private",
    "mathlab_exam_paper",
    (row) =>
      fileUrlKeys(row.file_urls ?? null, publicBase).keys.some(
        (key) => !objects.private.has(key) && !known.missingKeys.has(key),
      ),
  );
  const strayPublic = [...objects.public].filter(
    (key) =>
      key.startsWith("naver-sections/") && !papers.has(key.split("/")[1] ?? ""),
  );
  if (strayPublic.length)
    problems.push({
      rule: "exam-analysis-public naver-sections/{시험지} → mathlab_exam_paper",
      broken: strayPublic,
    });
  return { broken: problems, inherited };
}

/** cuid 꼴 낱말 */
const TOKEN = /\b[a-z0-9]{20,32}\b/g;

/**
 * 글 칸 어디든(jsonb 안까지) 가리키는 id 를 찾는다 — 묶음 이름 → "표.칸" → 줄 수(0 인 것은 빼고).
 * 묶음 예: people = mathlab 사용자 · 지점 id(대상에 남으면 안 된다), skippedRows = 고르지 않은 원본 행 id(가리키면 끊긴다).
 */
export function scanTextIds(
  rows: TargetRows,
  groups: Readonly<Record<string, ReadonlySet<string>>>,
): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const [table, list] of Object.entries(rows))
    for (const row of list)
      for (const [column, value] of Object.entries(row)) {
        if (!value) continue;
        const tokens = new Set(value.match(TOKEN) ?? []);
        for (const [group, set] of Object.entries(groups))
          if ([...tokens].some((t) => set.has(t))) {
            const key = `${table}.${column}`;
            (out[group] ??= {})[key] = (out[group][key] ?? 0) + 1;
          }
      }
  return out;
}

/** 잇기 칸의 값이 대상 지점 · 짝 표의 계정 · 학생뿐인지 */
export function checkLinkedValues(rows: TargetRows, links: Links): string[] {
  const allowed = {
    branch: new Set(links.branch.values()),
    person: new Set(links.person.values()),
    student: new Set(links.student.values()),
  };
  const problems: string[] = [];
  for (const table of COPY_TABLES)
    for (const column of table.columns) {
      if (!column.link) continue;
      const bad = (rows[table.target] ?? []).filter(
        (row) =>
          row[column.target] != null &&
          !allowed[column.link!].has(row[column.target]!),
      ).length;
      if (bad)
        problems.push(
          `${table.target}.${column.target}: 짝 표에 없는 값 ${bad}줄`,
        );
    }
  return problems;
}
