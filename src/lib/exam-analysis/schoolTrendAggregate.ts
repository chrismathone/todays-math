/**
 * 학교별 출제 경향 집계 — mathlab `api/exam-analysis/trends/route.ts` 의 `handleSchoolGrouping`
 * («데이터 집계» 단추 · POST groupBy=school)을 옮겼다(순수 함수).
 *
 * 원장님 2026-12-07 시안: 단추를 걷고 인사이트 배치가 같은 차례에 다시 집계한다(검토서 §6 ④).
 * 계산(난이도 5칸 · 유형 · 중단원 분포 · 난이도 수준 · 집중 단원 3)은 원본 그대로이고, 다른 것은:
 * 1. 같은 시험은 한 장만 센다 — 부르는 쪽이 대표 시험지만 넘긴다.
 * 2. 학교는 이름을 정규화해 묶는다(«가람 고등학교» = «가람고» — 인사이트 칸과 같은 열쇠).
 * 3. 유형은 네 영역으로 접어서 센다(`trendKeys.ts`).
 * 4. **학교 × 학년마다 한 줄**이다 — 원본은 id 에 «집계한 달»을 넣어 단추를 누른 달마다 줄이 새로 생겼다.
 *    배치가 저절로 돌면 달마다 같은 카드가 쌓이므로, 줄 id 에서 달을 빼고 `period` 는 «마지막으로 집계한 달»로 둔다.
 *    시험지가 없어진 묶음의 줄은 배치가 지운다.
 * 5. 달은 한국 시각으로 센다(원본은 UTC `toISOString().slice(0, 7)`).
 */
import { KST_OFFSET_MS } from "@/lib/kstDate";
import { schoolKeyOf, type InsightPaper } from "./examIdentity";
import { trendDifficulty, trendQuestionType } from "./trendKeys";

export type SchoolDifficultyLevel = "상" | "중상" | "중" | "하";
const LEVELS: readonly SchoolDifficultyLevel[] = ["상", "중상", "중", "하"];

export interface SchoolTrendData {
  difficulty_distribution: Record<string, number>;
  type_distribution: Record<string, number>;
  chapter_distribution: Record<string, number>;
  avg_questions: number;
  avg_points: number;
}
export interface SchoolTrendSummary {
  difficultyLevel: SchoolDifficultyLevel;
  characteristics: string[];
  focusAreas: string[];
}

/** `mathlab_exam_school_trend` 한 줄 */
export interface SchoolTrendRow {
  id: string;
  branchId: string;
  subject: string;
  grade: string;
  period: string;
  schoolName: string | null;
  trendData: SchoolTrendData;
  trendSummary: SchoolTrendSummary;
  sampleSize: number;
}

const SCHOOL_ROW_PREFIX = "school:";

/** 학교 × 학년 한 줄의 id — 달이 없다(다시 집계하면 같은 줄을 덮는다) */
export function schoolTrendRowId(
  branchId: string,
  subject: string,
  grade: string,
  schoolKey: string | null,
): string {
  return `${SCHOOL_ROW_PREFIX}${branchId}:${subject}:${grade}:${schoolKey ?? "*"}`;
}

export function isSchoolTrendRowId(id: string): boolean {
  return id.startsWith(SCHOOL_ROW_PREFIX);
}

/** 이 지점 · 과목의 학교별 줄이 갖는 id 머리 — 배치가 지울 줄을 고를 때 */
export function schoolTrendRowPrefix(branchId: string, subject: string) {
  return `${SCHOOL_ROW_PREFIX}${branchId}:${subject}:`;
}

/** 집계한 달 «YYYY-MM» — 한국 시각 */
export function schoolTrendPeriod(now: Date): string {
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  return kst.toISOString().slice(0, 7);
}

interface RawQuestion {
  difficulty?: unknown;
  question_type?: unknown;
  topic?: unknown;
}

export function buildSchoolTrendRows(args: {
  branchId: string;
  subject: string;
  period: string;
  /** 대표 시험지와 그 최신 분석의 questions JSON — 올린 차례 */
  papers: readonly { paper: InsightPaper; questions: unknown }[];
}): SchoolTrendRow[] {
  const groups = new Map<
    string,
    {
      grade: string;
      schoolKey: string | null;
      schoolName: string | null;
      items: { questions: unknown }[];
    }
  >();
  for (const item of args.papers) {
    const schoolKey = schoolKeyOf(item.paper);
    const grade = item.paper.grade.trim();
    const key = `${schoolKey ?? "미지정"}|${grade}`;
    const group = groups.get(key) ?? {
      grade,
      schoolKey,
      schoolName: schoolKey ? (item.paper.schoolName ?? null) : null,
      items: [],
    };
    group.items.push(item);
    groups.set(key, group);
  }

  const rows: SchoolTrendRow[] = [];
  for (const group of groups.values()) {
    const all: RawQuestion[] = group.items.flatMap((p) =>
      Array.isArray(p.questions)
        ? p.questions.map((q) => (q && typeof q === "object" ? q : {}))
        : [],
    );
    if (!all.length) continue;

    const diffDist: Record<string, number> = {
      "1": 0,
      "2": 0,
      "3": 0,
      "4": 0,
      "5": 0,
    };
    const typeDist: Record<string, number> = {};
    const chapterDist: Record<string, number> = {};
    for (const q of all) {
      const d = trendDifficulty(q.difficulty);
      if (d in diffDist) diffDist[d] = (diffDist[d] ?? 0) + 1;
      const t = trendQuestionType(q.question_type, args.subject);
      typeDist[t] = (typeDist[t] || 0) + 1;
      if (typeof q.topic === "string" && q.topic) {
        const parts = q.topic.split(" > ");
        const ch =
          parts.length >= 2 ? parts.slice(0, 2).join(" > ") : (parts[0] ?? "");
        chapterDist[ch] = (chapterDist[ch] || 0) + 1;
      }
    }

    const total = all.length;
    const highRatio =
      ((diffDist["4"] || 0) + (diffDist["5"] || 0)) / Math.max(total, 1);
    const difficultyLevel: SchoolDifficultyLevel =
      highRatio > 0.4
        ? "상"
        : highRatio > 0.25
          ? "중상"
          : highRatio > 0.1
            ? "중"
            : "하";
    const focusAreas = Object.entries(chapterDist)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([k]) => k);

    rows.push({
      id: schoolTrendRowId(
        args.branchId,
        args.subject,
        group.grade,
        group.schoolKey,
      ),
      branchId: args.branchId,
      subject: args.subject,
      grade: group.grade,
      period: args.period,
      schoolName: group.schoolName,
      trendData: {
        difficulty_distribution: diffDist,
        type_distribution: typeDist,
        chapter_distribution: chapterDist,
        avg_questions: Math.round(total / group.items.length),
        avg_points: 0,
      },
      trendSummary: {
        difficultyLevel,
        characteristics: [
          highRatio > 0.3 ? "고난도 문항 비중 높음" : "기본 문항 중심",
        ],
        focusAreas,
      },
      sampleSize: group.items.length,
    });
  }
  return rows;
}

/** 화면의 학교별 카드 한 장(시안 `SchoolTrends.tsx` 의 SchoolTrend 그대로) */
export interface SchoolTrendCard {
  id: string;
  schoolName: string | null;
  grade: string;
  period: string;
  sampleSize: number;
  difficultyDistribution: Record<string, number>;
  difficultyLevel: SchoolDifficultyLevel | null;
  focusAreas: string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

/** 저장된 줄 → 카드. JSON 모양이 달라도 던지지 않고 빈 값으로 읽는다 */
export function schoolTrendCardOf(row: {
  id: string;
  schoolName: string | null;
  grade: string;
  period: string;
  sampleSize: number;
  trendData: unknown;
  trendSummary: unknown;
}): SchoolTrendCard {
  const td = isRecord(row.trendData) ? row.trendData : {};
  const ts = isRecord(row.trendSummary) ? row.trendSummary : {};
  const dist = isRecord(td.difficulty_distribution)
    ? td.difficulty_distribution
    : {};
  const difficultyDistribution: Record<string, number> = {};
  for (const [k, v] of Object.entries(dist))
    if (typeof v === "number" && Number.isFinite(v))
      difficultyDistribution[k] = v;
  const level = ts.difficultyLevel;
  return {
    id: row.id,
    schoolName: row.schoolName,
    grade: row.grade,
    period: row.period,
    sampleSize: row.sampleSize,
    difficultyDistribution,
    difficultyLevel: LEVELS.includes(level as SchoolDifficultyLevel)
      ? (level as SchoolDifficultyLevel)
      : null,
    focusAreas: Array.isArray(ts.focusAreas)
      ? ts.focusAreas.filter((a): a is string => typeof a === "string")
      : [],
  };
}
