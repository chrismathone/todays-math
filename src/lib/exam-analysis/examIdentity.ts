/**
 * 기출분석 — «같은 시험»을 가르는 규칙(브라우저 · 서버 공용, 순수 함수).
 *
 * 원장님 2026-12-07 «중복시험지로 하지 않도록 알아서». 학교 경향의 집계 · AI 인사이트는 같은 시험을
 * 한 장만 센다 — 빈 시험지와 학생 답안지들, 다시 올린 같은 파일은 가장 먼저 올린 한 장이 대표다.
 * 배치(언제 · 무엇을 다시 만드나)는 `insightBatch.ts`.
 */

export interface InsightPaper {
  id: string;
  subject: string;
  /** 중1 … 고3 */
  grade: string;
  /** 고등 과목(공통수학1 · 대수 · 미적분Ⅰ …) — `mathlab_exam_paper.category` */
  category: string | null;
  schoolId: string | null;
  schoolName: string | null;
  /** `mathlab_exam_paper.exam_scope` — 옛 배열이거나 `{ topics, examYear, examSemester, examCategory }` */
  examScope: unknown;
  /** 올린 파일의 sha256 — 모르면 null */
  fileHashes?: readonly string[] | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  /** 가장 최근 분석의 id — 다시 분석하면 바뀐다 */
  latestAnalysisId: string | null;
  /** 가장 최근 분석의 문항 수 */
  questionCount: number | null;
}

export interface ExamMeta {
  year: number | null;
  semester: 1 | 2 | null;
  examCategory: string | null;
}

export function readExamMeta(examScope: unknown): ExamMeta {
  if (!examScope || typeof examScope !== "object" || Array.isArray(examScope)) {
    return { year: null, semester: null, examCategory: null };
  }
  const o = examScope as Record<string, unknown>;
  const year =
    typeof o.examYear === "number" && Number.isInteger(o.examYear)
      ? o.examYear
      : null;
  const semester =
    o.examSemester === 1 || o.examSemester === 2 ? o.examSemester : null;
  const examCategory =
    typeof o.examCategory === "string" && o.examCategory
      ? o.examCategory
      : null;
  return { year, semester, examCategory };
}

const SHA256 = /^[0-9a-f]{64}$/;
const sha256List = (values: readonly unknown[]) =>
  [
    ...new Set(
      values
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim().toLowerCase())
        .filter((v) => SHA256.test(v)),
    ),
  ].sort();

/**
 * 올린 파일의 sha256 — `exam_scope.fileSha256`(칸 추가 없음, 검토서 §6 ③). 없거나 모양이 다르면 null
 * (파일로는 합치지 않는다).
 */
export function readFileHashes(examScope: unknown): string[] | null {
  if (!examScope || typeof examScope !== "object" || Array.isArray(examScope))
    return null;
  const raw = (examScope as Record<string, unknown>).fileSha256;
  if (!Array.isArray(raw)) return null;
  const hashes = sha256List(raw);
  return hashes.length ? hashes : null;
}

/**
 * 올릴 때 `exam_scope` 에 파일 sha256 을 더한다. 옛 배열(단원 목록)은 `topics` 로 감싼다.
 * sha256 이 아닌 값은 버리고, 남는 것이 없으면 칸을 두지 않는다.
 */
export function withFileHashes(
  examScope: unknown,
  hashes: readonly string[],
): Record<string, unknown> {
  const base: Record<string, unknown> = Array.isArray(examScope)
    ? { topics: examScope }
    : examScope && typeof examScope === "object"
      ? { ...(examScope as Record<string, unknown>) }
      : {};
  const list = sha256List(hashes);
  if (list.length) base.fileSha256 = list;
  else delete base.fileSha256;
  return base;
}

const compact = (s: string) => s.normalize("NFC").replace(/\s+/g, "");

/** «가람 고등학교» = «가람고» · «경신여자고등학교» = «경신여고» */
export function normalizeSchoolName(name: string): string {
  return compact(name)
    .replace(/고등학교$/, "고")
    .replace(/중학교$/, "중")
    .replace(/초등학교$/, "초")
    .replace(/여자(고|중)$/, "여$1");
}

/** 학교를 가르는 값 — 이름을 먼저 쓴다(같은 학교가 한쪽만 학교 id 에 맞춰질 수 있다) */
export function schoolKeyOf(p: Pick<InsightPaper, "schoolName" | "schoolId">) {
  if (p.schoolName && compact(p.schoolName)) {
    return normalizeSchoolName(p.schoolName);
  }
  return p.schoolId ? `id:${p.schoolId}` : null;
}

/**
 * 같은 시험인지 가르는 열쇠. 모르면 null(합치지 않는다 — 다른 시험을 하나로 지우는 것보다
 * 같은 시험을 두 번 세는 쪽이 덜 나쁘다).
 * - 중간 · 기말만 — 모의고사는 한 학기에 여러 번이고, «기타»는 무엇인지 모른다.
 * - 고2 · 고3 은 한 학기에 과목이 여럿이라 과목(category)이 있어야 한다.
 * - 문항 수가 다르면 다른 시험으로 본다(과목을 안 적은 두 시험이 섞이지 않게 한 번 더 거른다).
 */
export function examIdentityKey(p: InsightPaper): string | null {
  const school = schoolKeyOf(p);
  const { year, semester, examCategory } = readExamMeta(p.examScope);
  if (!school || !year || !semester) return null;
  if (examCategory !== "MIDTERM" && examCategory !== "FINAL") return null;
  if (p.questionCount == null) return null;
  const grade = compact(p.grade);
  const course = p.category ? compact(p.category) : "";
  if (/^고[23]/.test(grade) && !course) return null;
  return [
    p.subject,
    school,
    grade,
    course,
    year,
    semester,
    examCategory,
    p.questionCount,
  ].join("|");
}

const isCounted = (p: InsightPaper) =>
  p.status === "COMPLETED" && !!p.latestAnalysisId;

export const byUpload = (a: InsightPaper, b: InsightPaper) =>
  a.createdAt.getTime() - b.createdAt.getTime() ||
  (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export interface DedupeResult {
  /** 센 시험지 — 올린 차례 */
  representatives: InsightPaper[];
  /** 걸러 낸 사본 id → 대표 id */
  duplicateOf: Record<string, string>;
}

/** 분석이 끝난 시험지만 보고, 같은 시험은 가장 먼저 올린 한 장만 남긴다 */
export function dedupeExams(papers: readonly InsightPaper[]): DedupeResult {
  const counted = papers.filter(isCounted).sort(byUpload);
  const parent = new Map<string, string>();
  const find = (id: string): string => {
    let root = id;
    while (parent.get(root) !== root) root = parent.get(root)!;
    parent.set(id, root);
    return root;
  };
  // 먼저 올린 쪽이 뿌리가 되게 붙인다
  const order = new Map(counted.map((p, i) => [p.id, i]));
  const union = (a: string, b: string) => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return;
    if ((order.get(ra) ?? 0) <= (order.get(rb) ?? 0)) parent.set(rb, ra);
    else parent.set(ra, rb);
  };
  for (const p of counted) parent.set(p.id, p.id);

  const firstBy = new Map<string, string>();
  const link = (key: string | null, id: string) => {
    if (!key) return;
    const seen = firstBy.get(key);
    if (seen) union(seen, id);
    else firstBy.set(key, id);
  };
  for (const p of counted) {
    const exam = examIdentityKey(p);
    link(exam && `exam:${exam}`, p.id);
    const hashes = p.fileHashes?.filter(Boolean) ?? [];
    if (hashes.length) link(`file:${[...hashes].sort().join(",")}`, p.id);
  }

  const representatives: InsightPaper[] = [];
  const duplicateOf: Record<string, string> = {};
  for (const p of counted) {
    const root = find(p.id);
    if (root === p.id) representatives.push(p);
    else duplicateOf[p.id] = root;
  }
  return { representatives, duplicateOf };
}

export interface ScopeKey {
  /** "" = 전체 학년 */
  grade: string;
  /** null = 전체 학교 */
  schoolKey: string | null;
}

export type FilterScope =
  | ({ kind: "scope" } & ScopeKey)
  | { kind: "manySchools"; count: number }
  | { kind: "none" };

/**
 * 학교 경향 화면의 거르기(학년 고르기 · 학교명 검색)가 어느 칸의 인사이트를 보이나.
 * 학교명 검색은 «포함»이라(mathlab 그대로) 여러 학교가 걸릴 수 있다 — 그때는 칸이 없다.
 */
export function insightScopeForFilter(args: {
  representatives: readonly InsightPaper[];
  grade: string;
  schoolSearch: string;
}): FilterScope {
  const grade = args.grade.trim();
  const search = args.schoolSearch.trim();
  const matches = args.representatives.filter(
    (p) =>
      (!grade || p.grade.trim() === grade) &&
      (!search || (p.schoolName ?? "").includes(search)),
  );
  if (!matches.length) return { kind: "none" };
  if (!search) return { kind: "scope", grade, schoolKey: null };
  const schools = new Set(
    matches.map((p) => schoolKeyOf(p)).filter((k): k is string => !!k),
  );
  if (schools.size === 1) {
    return { kind: "scope", grade, schoolKey: [...schools][0]! };
  }
  return schools.size
    ? { kind: "manySchools", count: schools.size }
    : { kind: "none" };
}
