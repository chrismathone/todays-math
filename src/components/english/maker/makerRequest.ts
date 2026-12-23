/** 문제 제작의 요청 — 실패는 서버 문구 · 검증기 사유 · 까닭 코드를 들고 온다. */
import type { EnglishDraftIssue } from "@/contracts/english.contract";

export const JSON_HEADERS = { "content-type": "application/json" } as const;

/** 실패한 요청 — `status` 0 은 응답을 못 읽은 것(끊김 · 해석 실패)이다. */
export class MakerFailure extends Error {
  readonly status: number;
  readonly issues: EnglishDraftIssue[];
  readonly reason?: string;
  constructor(
    status: number,
    message: string,
    issues: EnglishDraftIssue[] = [],
    reason?: string,
  ) {
    super(message);
    this.name = "MakerFailure";
    this.status = status;
    this.issues = issues;
    this.reason = reason;
  }
}

function issuesOf(details: unknown): EnglishDraftIssue[] {
  const list =
    details && typeof details === "object" && "issues" in details
      ? (details as { issues?: unknown }).issues
      : undefined;
  if (!Array.isArray(list)) return [];
  return list.flatMap((item) =>
    item &&
    typeof item === "object" &&
    typeof (item as { message?: unknown }).message === "string"
      ? [
          {
            question:
              typeof (item as { question?: unknown }).question === "number"
                ? (item as { question: number }).question
                : null,
            message: (item as { message: string }).message,
          },
        ]
      : [],
  );
}

/**
 * 응답은 글자로 받아 JSON 으로 풀릴 때만 읽는다 — 플랫폼이 먼저 자른 413·504 는 평문으로 온다
 * (20번 교훈 2026-09-21). 실패는 서버 문구(`{ error: { message } }`)를 그대로 올린다.
 */
export async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  let body: unknown = null;
  if (/^\s*[{[]/.test(text)) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  if (!response.ok) {
    const error = (
      body as { error?: { message?: unknown; details?: unknown } } | null
    )?.error;
    const message =
      typeof error?.message === "string" && error.message
        ? error.message
        : `요청이 실패했습니다(${response.status}). 다시 시도해 주세요.`;
    const details = error?.details as { reason?: unknown } | undefined;
    throw new MakerFailure(
      response.status,
      message,
      issuesOf(error?.details),
      typeof details?.reason === "string" ? details.reason : undefined,
    );
  }
  return body;
}

export const failureOf = (error: unknown) =>
  error instanceof MakerFailure
    ? error
    : new MakerFailure(
        0,
        error instanceof Error && error.message
          ? error.message
          : "요청이 실패했습니다. 다시 시도해 주세요.",
      );

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    const source = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(source)
        .sort()
        .map((key) => [key, sortKeys(source[key])]),
    );
  }
  return value;
}

export const sameJson = (left: unknown, right: unknown) =>
  JSON.stringify(sortKeys(left)) === JSON.stringify(sortKeys(right));
