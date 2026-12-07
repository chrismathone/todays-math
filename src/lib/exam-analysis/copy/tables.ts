/**
 * mathlab → 오늘의수학 기출분석 복사(docs/planning/mathlab-merge-review-20261204.md §3 · §7 ⑦)의 표 짝.
 *
 * 원본 표는 mathlab Prisma 기본 이름(PascalCase 표 · camelCase 칸), 대상은 `mathlab_*`(snake_case — 마이그레이션
 * `20261204120000_mathlab_exam_analysis`). 칸마다 «잇기»가 붙은 것은 값이 mathlab 의 지점 · 사람 id(cuid)라서
 * 오늘의수학 id(uuid)로 바꿔야 하는 칸이다. 대상에서 uuid 인 칸은 전부 잇기가 붙어 있어야 한다(시험이 지킨다).
 *
 * 차례 = 넣는 차례(외래 키의 부모가 먼저).
 */

/** 값을 바꿔 잇는 칸의 종류 — branch: mathlab 지점 → branch.id · person: mathlab 사용자 → user.id · student: → student.id */
export type LinkKind = "branch" | "person" | "student";

export interface ColumnSpec {
  readonly source: string;
  readonly target: string;
  readonly link?: LinkKind;
}

export interface TableSpec {
  readonly source: string;
  readonly target: string;
  readonly columns: readonly ColumnSpec[];
}

/** camelCase → snake_case (예외는 칸에서 직접 적는다) */
export const snake = (name: string): string =>
  name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

const c = (
  source: string,
  options: { target?: string; link?: LinkKind } = {},
): ColumnSpec => ({
  source,
  target: options.target ?? snake(source),
  ...(options.link ? { link: options.link } : {}),
});

const plain = (...names: string[]) => names.map((name) => c(name));
const branch = (source = "tenantId") =>
  c(source, { target: "branch_id", link: "branch" });
const person = (source: string) => c(source, { link: "person" });

export const COPY_TABLES: readonly TableSpec[] = [
  {
    source: "School",
    target: "mathlab_school",
    columns: plain(
      "id",
      "schoolCode",
      "name",
      "schoolType",
      "regionCode",
      "regionName",
      "city",
      "district",
      "address",
      "latitude",
      "longitude",
      "foundationType",
      "coeducationType",
      "highSchoolType",
      "phoneNumber",
      "homepageUrl",
      "foundationDate",
      "zoneId",
      "eduSupportCode",
      "eduSupportName",
      "nearbyGroupId",
      "createdAt",
      "dataUpdatedAt",
    ),
  },
  {
    source: "Concept",
    target: "mathlab_concept",
    columns: plain(
      "id",
      "subjectId",
      "title",
      "fullContent",
      "visualAssets",
      "sortOrder",
      "conceptCode",
      "grade",
      "semester",
      "chapter",
      "section",
      "sectionSub",
      "category",
      "part",
      "source",
      "keywords",
      "createdAt",
      "updatedAt",
    ),
  },
  {
    source: "ExamPaper",
    target: "mathlab_exam_paper",
    columns: [
      c("id"),
      branch(),
      person("teacherId"),
      c("studentId", { link: "student" }),
      ...plain(
        "title",
        "subject",
        "grade",
        "category",
        "unit",
        "examScope",
        "examStats",
        "schoolName",
        "schoolId",
        "examType",
        "fileUrls",
        "fileType",
        "status",
        "analysisStep",
        "errorMessage",
        "extractedToBankAt",
        "extractedQuestionCount",
        "extractApproved",
      ),
      person("extractApprovedBy"),
      ...plain(
        "extractApprovedAt",
        "extractAttempts",
        "lastExtractError",
        "createdAt",
        "updatedAt",
      ),
    ],
  },
  {
    source: "ExamAnalysis",
    target: "mathlab_exam_analysis",
    columns: [
      ...plain(
        "id",
        "examPaperId",
        "questions",
        "summary",
        "markDetection",
        "crossValidation",
        "modelVersion",
        "totalQuestions",
        "totalPoints",
        "earnedPoints",
        "analyzedAt",
      ),
      person("analyzedBy"),
      c("createdAt"),
    ],
  },
  {
    source: "ExamAnalysisExtension",
    target: "mathlab_exam_analysis_extension",
    columns: [
      ...plain("id", "analysisId", "agentType", "result", "errorMessage"),
      person("lastRunBy"),
      ...plain("lastRunAt", "createdAt"),
    ],
  },
  {
    source: "ArticleCopyEvent",
    target: "mathlab_article_copy_event",
    columns: [...plain("id", "examPaperId"), person("userId"), c("copiedAt")],
  },
  {
    source: "ExamQuestionReference",
    target: "mathlab_exam_question_reference",
    columns: [
      ...plain(
        "id",
        "subject",
        "grade",
        "difficulty",
        "questionType",
        "content",
        "answer",
        "source",
        "metadata",
        "createdAt",
        "reviewStatus",
        "examPaperId",
        "analysisId",
        "questionNumber",
        "confidence",
        "topicHierarchy",
        "reviewedAt",
      ),
      person("reviewedBy"),
      c("reviewNote"),
    ],
  },
  {
    source: "MetadataCorrectionLog",
    target: "mathlab_metadata_correction_log",
    columns: [
      ...plain("id", "examPaperId"),
      branch(),
      ...plain(
        "questionNumber",
        "field",
        "aiValue",
        "fromValue",
        "toValue",
        "topic",
        "questionType",
        "aiDifficulty",
        "grade",
      ),
      person("userId"),
      c("createdAt"),
    ],
  },
  {
    source: "MetadataCalibration",
    target: "mathlab_metadata_calibration",
    columns: plain(
      "id",
      "subject",
      "field",
      "kind",
      "globalBias",
      "bucketShifts",
      "totalCorrections",
      "stats",
      "updatedAt",
      "createdAt",
    ),
  },
  {
    source: "Question",
    target: "mathlab_question",
    columns: [
      ...plain(
        "id",
        "bookCode",
        "chapter",
        "section",
        "questionNum",
        "pageNum",
        "difficulty",
        "type",
        "content",
        "choices",
        "answer",
        "explanation",
        "scoringCriteria",
        "source",
        "sourceTag",
        "diagramSpec",
      ),
      c("diagramSVG", { target: "diagram_svg" }),
      ...plain("choiceColumns", "domain", "abilityDomain", "conceptId"),
      branch(),
      person("createdById"),
      ...plain("examPaperId", "isDraft", "draftBatchId"),
      person("draftOwnerId"),
      ...plain(
        "variantOfId",
        "variantSeed",
        "variantSource",
        "createdAt",
        "updatedAt",
      ),
    ],
  },
  {
    source: "TenantNearbyGroup",
    target: "mathlab_tenant_nearby_group",
    columns: [c("id"), branch(), ...plain("schoolId", "groupId", "createdAt")],
  },
  {
    source: "ExamErrorPattern",
    target: "mathlab_exam_error_pattern",
    columns: plain(
      "id",
      "subject",
      "name",
      "description",
      "errorType",
      "frequency",
      "severity",
      "wrongExamples",
      "correctExamples",
      "feedbackMessage",
      "detectionKeywords",
      "isActive",
      "createdAt",
      "updatedAt",
    ),
  },
  {
    source: "ExamPromptTemplate",
    target: "mathlab_exam_prompt_template",
    columns: [
      ...plain(
        "id",
        "subject",
        "agentType",
        "name",
        "version",
        "template",
        "variables",
        "isActive",
        "isDefault",
      ),
      person("createdBy"),
      ...plain("createdAt", "updatedAt"),
    ],
  },
  {
    source: "ExamSchoolTrend",
    target: "mathlab_exam_school_trend",
    columns: [
      c("id"),
      branch(),
      ...plain(
        "subject",
        "grade",
        "period",
        "schoolName",
        "trendData",
        "sampleSize",
        "createdAt",
        "updatedAt",
        "trendSummary",
        "aiInsight",
        "topicFrequency",
      ),
    ],
  },
  {
    source: "ExamFeedback",
    target: "mathlab_exam_feedback",
    columns: [
      c("id"),
      branch(),
      ...plain(
        "examPaperId",
        "analysisId",
        "questionNumber",
        "feedbackType",
        "correction",
        "comment",
      ),
      person("teacherId"),
      ...plain("status", "processedAt", "createdAt"),
    ],
  },
  {
    source: "LearnedPattern",
    target: "mathlab_learned_pattern",
    columns: plain(
      "id",
      "subject",
      "patternType",
      "description",
      "confidence",
      "sourceCount",
      "rule",
      "isAutoApplied",
      "isActive",
      "createdAt",
      "updatedAt",
    ),
  },
];

export const tableBySource = (source: string): TableSpec => {
  const spec = COPY_TABLES.find((t) => t.source === source);
  if (!spec) throw new Error(`표 짝이 없다: ${source}`);
  return spec;
};

/** 표 이름 · 칸 이름이 SQL 에 그대로 들어간다 — 이 꼴만 받는다 */
export const SAFE_IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
export const quoteIdent = (name: string): string => {
  if (!SAFE_IDENTIFIER.test(name)) throw new Error(`이름 꼴이 아니다: ${name}`);
  return `"${name}"`;
};

export interface ColumnInfo {
  readonly table: string;
  readonly column: string;
  /** information_schema.columns.udt_name — 대상 쪽은 형 변환에 그대로 쓴다 */
  readonly udt: string;
}

/**
 * 짝이 실제 DB 의 칸과 꼭 맞는지(빠진 칸 · 남는 칸 없이). 원본은 mathlab DB, 대상은 오늘의수학 DB 의 information_schema.
 * 틀리면 고칠 말을 돌려준다 — 빈 배열이면 맞다. 원본 칸이 하나 늘면 복사가 그 칸을 «소리 없이 버리는» 대신 여기서 멈춘다.
 */
export function checkSpecAgainstColumns(
  side: "source" | "target",
  columns: readonly ColumnInfo[],
  tables: readonly TableSpec[] = COPY_TABLES,
): string[] {
  const problems: string[] = [];
  for (const table of tables) {
    const name = side === "source" ? table.source : table.target;
    const actual = new Set(
      columns.filter((c) => c.table === name).map((c) => c.column),
    );
    const wanted = new Set(
      table.columns.map((c) => (side === "source" ? c.source : c.target)),
    );
    if (!actual.size) {
      problems.push(`${side} ${name}: 표가 없다`);
      continue;
    }
    const missing = [...wanted].filter((c) => !actual.has(c));
    const extra = [...actual].filter((c) => !wanted.has(c));
    if (missing.length)
      problems.push(
        `${side} ${name}: 짝에는 있고 DB 에 없는 칸 ${missing.join(", ")}`,
      );
    if (extra.length)
      problems.push(
        `${side} ${name}: DB 에는 있고 짝에 없는 칸 ${extra.join(", ")}`,
      );
    if (side === "target") {
      for (const column of table.columns) {
        const info = columns.find(
          (c) => c.table === name && c.column === column.target,
        );
        if (!info) continue;
        if ((info.udt === "uuid") !== Boolean(column.link))
          problems.push(
            `target ${name}.${column.target}: uuid 칸과 잇기 칸이 어긋난다(형 ${info.udt} · 잇기 ${column.link ?? "없음"})`,
          );
        if (!SAFE_IDENTIFIER.test(info.udt))
          problems.push(`target ${name}.${column.target}: 형 이름 꼴이 아니다`);
      }
    }
  }
  return problems;
}
