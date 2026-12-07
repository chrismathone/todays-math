/**
 * 복사할 행 고르기 — 검토서 §3 · §6: 데모 · 심사용 지점의 시험지와 거기 딸린 행은 옮기지 않는다.
 *
 * 시험지는 **지점 짝이 있는 지점**의 것만 고른다(허용 목록 — 새 데모 지점이 생겨도 저절로 빠진다).
 * 지점 칸이 빈 시험지(운영에는 최고관리자의 영어 시험지 1장)는 지점 짝 `""` 가 있을 때만 들어온다.
 * 영어 시험지는 `includeEnglish` 일 때만 — 오늘의수학 기출분석은 수학만이다.
 * 시험지에 딸린 표는 부모가 골라졌을 때만. 지점 칸도 시험지 칸도 없는 공용 표(학교 · 보정 · 개념 …)는 다 넣는다.
 */
import { COPY_TABLES } from "./tables";
import type { Row } from "./sql";

export interface SourceTenant {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
}

export interface SourceSnapshot {
  /** 원본 표 이름 → 행(원본 칸 이름 · 글 값) */
  readonly tables: Readonly<Record<string, readonly Row[]>>;
  readonly tenants: readonly SourceTenant[];
}

export interface SelectOptions {
  /** mathlab 지점 id → 오늘의수학 branch.id. 키 "" = 지점 칸이 빈 줄 */
  readonly branchMap: ReadonlyMap<string, string>;
  readonly includeEnglish: boolean;
  readonly includeOrphanRefs: boolean;
}

export interface TableSelection {
  readonly source: string;
  readonly total: number;
  readonly kept: Row[];
  /** 뺀 까닭 → 줄 수 */
  readonly skipped: Record<string, number>;
}

export interface Selection {
  readonly tables: Record<string, TableSelection>;
  readonly paperIds: ReadonlySet<string>;
  readonly analysisIds: ReadonlySet<string>;
  /** 원본에서도 시험지가 없는 참조 문항 가운데 넣은 것 */
  readonly orphanRefIds: ReadonlySet<string>;
}

export const SKIP = {
  english: "영어",
  paperSkipped: "시험지 빠짐",
  analysisSkipped: "분석 빠짐",
  orphan: "시험지 없음(원본에서도 끊김)",
  sharedQuestion: "공용 문항",
  variantParent: "원 문항 빠짐",
} as const;

/** 지점 짝으로 고를 때 뺀 까닭 */
const tenantReason = (
  tenantId: string | null,
  tenants: readonly SourceTenant[],
) =>
  `지점:${tenantId ? (tenants.find((t) => t.id === tenantId)?.slug ?? tenantId) : "없음"}`;

export function selectRows(
  snapshot: SourceSnapshot,
  options: SelectOptions,
): Selection {
  const rowsOf = (source: string): readonly Row[] => {
    const rows = snapshot.tables[source];
    if (!rows) throw new Error(`원본 스냅숏에 ${source} 표가 없다 — 멈춘다`);
    return rows;
  };
  for (const table of COPY_TABLES) rowsOf(table.source);

  const tables: Record<string, TableSelection> = {};
  const pick = (
    source: string,
    reasonOf: (row: Row) => string | null,
  ): TableSelection => {
    const rows = rowsOf(source);
    const kept: Row[] = [];
    const skipped: Record<string, number> = {};
    for (const row of rows) {
      const reason = reasonOf(row);
      if (reason === null) kept.push(row);
      else skipped[reason] = (skipped[reason] ?? 0) + 1;
    }
    return (tables[source] = { source, total: rows.length, kept, skipped });
  };
  const tenantOk = (tenantId: string | null) =>
    options.branchMap.has(tenantId ?? "");
  const byTenant = (row: Row) =>
    row.tenantId && tenantOk(row.tenantId)
      ? null
      : tenantReason(row.tenantId, snapshot.tenants);

  const papers = pick("ExamPaper", (row) => {
    if (!tenantOk(row.tenantId))
      return tenantReason(row.tenantId, snapshot.tenants);
    if (row.subject !== "MATH" && !options.includeEnglish) return SKIP.english;
    return null;
  });
  const paperIds = new Set(papers.kept.map((r) => r.id!));
  const allPaperIds = new Set(rowsOf("ExamPaper").map((r) => r.id!));
  const underPaper = (row: Row) =>
    row.examPaperId && paperIds.has(row.examPaperId)
      ? null
      : row.examPaperId && allPaperIds.has(row.examPaperId)
        ? SKIP.paperSkipped
        : SKIP.orphan;

  const analyses = pick("ExamAnalysis", underPaper);
  const analysisIds = new Set(analyses.kept.map((r) => r.id!));
  pick("ExamAnalysisExtension", (row) =>
    row.analysisId && analysisIds.has(row.analysisId)
      ? null
      : SKIP.analysisSkipped,
  );
  pick("ArticleCopyEvent", underPaper);
  const orphanRefIds = new Set<string>();
  pick("ExamQuestionReference", (row) => {
    const reason = underPaper(row);
    if (reason === SKIP.orphan && options.includeOrphanRefs) {
      orphanRefIds.add(row.id!);
      return null;
    }
    return reason;
  });
  pick("MetadataCorrectionLog", underPaper);
  pick("ExamFeedback", underPaper);

  const questionReason = (row: Row) => {
    if (row.examPaperId && paperIds.has(row.examPaperId)) return null;
    if (row.tenantId) return byTenant(row);
    return row.examPaperId ? underPaper(row) : SKIP.sharedQuestion;
  };
  const questions = rowsOf("Question");
  const keptQuestions = new Set(
    questions.filter((r) => questionReason(r) === null).map((r) => r.id!),
  );
  // 변형의 원 문항이 빠졌으면 변형도 뺀다(외래 키) — 사슬이 길어도 다 걸러질 때까지
  for (let changed = true; changed;) {
    changed = false;
    for (const row of questions)
      if (
        keptQuestions.has(row.id!) &&
        row.variantOfId &&
        !keptQuestions.has(row.variantOfId)
      ) {
        keptQuestions.delete(row.id!);
        changed = true;
      }
  }
  pick("Question", (row) =>
    keptQuestions.has(row.id!)
      ? null
      : (questionReason(row) ?? SKIP.variantParent),
  );

  pick("TenantNearbyGroup", byTenant);
  pick("ExamSchoolTrend", byTenant);
  for (const source of [
    "School",
    "Concept",
    "MetadataCalibration",
    "ExamErrorPattern",
    "ExamPromptTemplate",
    "LearnedPattern",
  ])
    pick(source, () => null);

  const missing = COPY_TABLES.filter((t) => !tables[t.source]);
  if (missing.length)
    throw new Error(
      `고르기 규칙이 없는 표: ${missing.map((t) => t.source).join(", ")}`,
    );
  return { tables, paperIds, analysisIds, orphanRefIds };
}
