/**
 * 듣기평가 연습 — 학생 음원 · 그림 경로 나누기(D-166). 판정은 `media.ts`, 운영 연결은 `media.server.ts` — 여기는 주소만.
 *
 * 학생 `/api/english/learn/listening/practice/media/…` (GET · HEAD 만)
 *   sets/{setId}/audio/{assetId}          회차 음원 전체 — 범위 요청(Range)
 *   exams/{examId}/items/{index}/audio    실전 지금 문항 구간 — 재생 사건 뒤 한 번의 창 안에서만
 *   sets/{setId}/images/{열쇠…}            그림(열쇠는 `/` 가 든 그대로)
 * 서비스 스위치 `ENGLISH_LISTENING_ENABLED=false` 면 404.
 */
import { z } from "zod";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import type { PracticeMedia } from "./media";
import { PracticeError } from "./store";

const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const fail = (
  status: number,
  code: string,
  message: string,
  extra?: Record<string, string>,
) =>
  Response.json(
    { error: { code, message } },
    { status, headers: { ...HEADERS, ...extra } },
  );
const notFound = () =>
  fail(404, "NOT_FOUND", "듣기평가 연습을 찾을 수 없습니다.");
const uuid = (value: string | undefined) => z.uuid().safeParse(value).success;
const IMAGE_KEY = /^[A-Za-z0-9][A-Za-z0-9/_.-]*\.(?:png|webp)$/;

export async function handlePracticeMediaHttp(
  request: Request,
  path: readonly string[],
  session: StudentSession,
  deps: { media: PracticeMedia; enabled: () => boolean },
): Promise<Response> {
  if (!deps.enabled()) return notFound();
  const method = request.method;
  if (method !== "GET" && method !== "HEAD")
    return fail(405, "METHOD_NOT_ALLOWED", "읽기만 할 수 있습니다.", {
      Allow: "GET, HEAD",
    });
  const media = {
    method,
    range: request.headers.get("range"),
    signal: request.signal,
  } as const;
  const [a, b, c, d, e, ...rest] = path;
  try {
    if (a === "sets" && uuid(b) && c === "audio" && uuid(d) && e === undefined)
      return await deps.media.setAudio(session, b!, d!, media);
    if (
      a === "exams" &&
      uuid(b) &&
      c === "items" &&
      /^(0|[1-9]\d?)$/.test(d ?? "") &&
      e === "audio" &&
      !rest.length
    )
      return await deps.media.examAudio(session, b!, Number(d), media);
    if (a === "sets" && uuid(b) && c === "images" && d !== undefined) {
      const key = [d, ...(e === undefined ? [] : [e]), ...rest].join("/");
      if (!IMAGE_KEY.test(key) || key.split("/").includes(".."))
        return notFound();
      return await deps.media.image(session, b!, key, {
        ...media,
        ifNoneMatch: request.headers.get("if-none-match"),
      });
    }
    return notFound();
  } catch (error) {
    if (error instanceof PracticeError)
      return fail(error.status, error.code, error.message);
    throw error;
  }
}
