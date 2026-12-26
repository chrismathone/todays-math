/** 목록·진행 상태 조회 전용. 로그인 확인 중 일시적인 401은 다음 조회에서 다시 확인한다. */
export function readFailure(reason: unknown) {
  const error = reason instanceof Error && reason.cause ? reason.cause : reason;
  const status =
    error && typeof error === "object" && "status" in error
      ? error.status
      : undefined;
  if (status === 401) return "login";
  if (
    typeof status === "number" &&
    status >= 400 &&
    status < 500 &&
    status !== 408 &&
    status !== 429
  )
    return "refused";
  return "temporary";
}
