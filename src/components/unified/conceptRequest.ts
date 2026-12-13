export type Load<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T };

const LOAD_ERROR = "오늘의 개념을 불러오지 못했습니다. 다시 시도해 주세요.";

export const messageOf = (error: unknown) =>
  error instanceof Error && error.name === "Error" && error.message
    ? error.message
    : LOAD_ERROR;

/** 서버의 오류 문구(`{ error: { message } }`)를 그대로 올린다 — 화면이 이유를 지어내지 않는다 */
export async function requestJson(
  url: string,
  init?: RequestInit,
): Promise<unknown> {
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
    ...init,
  });
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    /* 본문 없는 응답 — 아래에서 상태 코드로 판단한다 */
  }
  if (!response.ok) {
    const message = (body as { error?: { message?: unknown } } | null)?.error
      ?.message;
    throw new Error(
      typeof message === "string" && message ? message : LOAD_ERROR,
    );
  }
  return body;
}
