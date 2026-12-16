import { SetupError } from "./credentials";

export function readDatabaseTarget(value: string | undefined, apply: boolean) {
  if (!value)
    throw new SetupError("명시적으로 설정한 DATABASE_URL이 필요합니다.");
  let url: URL;
  let database: string;
  try {
    url = new URL(value);
    database = decodeURIComponent(url.pathname.slice(1)) || "(기본값)";
  } catch {
    throw new SetupError(
      "DATABASE_URL의 PostgreSQL 연결 형식을 확인해 주세요.",
    );
  }
  if (!["postgresql:", "postgres:"].includes(url.protocol) || !url.hostname)
    throw new SetupError(
      "DATABASE_URL의 PostgreSQL 연결 형식을 확인해 주세요.",
    );

  // Issuance holds a transaction connection while checking access on another.
  if (
    apply &&
    url.searchParams.getAll("connection_limit").some((limit) => {
      const number = Number(limit);
      return (
        !/^\d+$/.test(limit) || !Number.isSafeInteger(number) || number < 2
      );
    })
  )
    throw new SetupError(
      "--apply를 하려면 DATABASE_URL의 connection_limit가 2 이상이어야 합니다.",
    );

  return { hostname: url.hostname, database };
}

type Step = "교사" | "반" | "배정" | "학생" | "로그인" | "메뉴";

function safeIdentifier(value: unknown): string | undefined {
  return typeof value === "string" && /^[A-Za-z0-9_]{1,64}$/.test(value)
    ? value
    : undefined;
}

function errorIdentity(error: unknown) {
  return {
    name:
      error instanceof Error
        ? (safeIdentifier(error.name) ?? "Error")
        : "Error",
    code:
      error && typeof error === "object" && "code" in error
        ? safeIdentifier(error.code)
        : undefined,
  };
}

function formatFailure(step: string, error: unknown): string {
  const { name, code } = errorIdentity(error);
  return [step, name, code].filter(Boolean).join(" · ");
}

export async function atSetupStep<T>(
  step: Step,
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof SetupError) throw error;
    throw new SetupError(formatFailure(step, error));
  }
}

export function setupFailureMessage(error: unknown): string {
  return error instanceof SetupError
    ? error.message
    : formatFailure("준비", error);
}
