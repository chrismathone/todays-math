import type { MathlabExamSubject } from "@prisma/client";

/**
 * 기출분석 관리 목록의 쪽수 · 거르기 칸 읽기 — mathlab 라우트들이 저마다 쓰던
 * `Math.max(1, parseInt(page))` · `Math.min(50, …)` 를 한 곳에 모았다.
 * 원본과 다른 것은 하나: 숫자가 아닌 값(`?page=abc`)을 NaN 으로 넘겨 DB 가 500 을 내던 것을 기본값으로 읽는다.
 */

export interface PageQuery {
  page: number;
  limit: number;
  skip: number;
}

function intOr(raw: string | null, fallback: number): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) ? n : fallback;
}

export function pageQuery(
  params: URLSearchParams,
  { defaultLimit = 20, maxLimit = 50 } = {},
): PageQuery {
  const page = Math.max(1, intOr(params.get("page"), 1));
  const limit = Math.min(
    maxLimit,
    Math.max(1, intOr(params.get("limit"), defaultLimit)),
  );
  return { page, limit, skip: (page - 1) * limit };
}

export function pageMeta(q: PageQuery, total: number) {
  return {
    page: q.page,
    limit: q.limit,
    total,
    totalPages: Math.ceil(total / q.limit),
  };
}

const SUBJECTS: readonly MathlabExamSubject[] = ["MATH", "ENGLISH"];

/** 과목 칸 — 모르는 값은 거르지 않는다(원본은 그대로 DB 에 넘겨 500 을 냈다) */
export function subjectParam(
  raw: string | null,
): MathlabExamSubject | undefined {
  return SUBJECTS.find((s) => s === raw);
}

/** 참/거짓 칸 — 빈 값 · 없음은 거르지 않는다 */
export function boolParam(raw: string | null): boolean | undefined {
  if (raw === null || raw === "") return undefined;
  return raw === "true";
}

/** 빈 칸은 빼고 값이 있는 칸만 */
export function textParam(raw: string | null): string | undefined {
  return raw ? raw : undefined;
}
