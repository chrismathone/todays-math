/**
 * 듣기평가 연습 API(D-166) — 경로 나누기 · 요청 계약 · 오류 꼴. 서비스와 스위치는 주입이다(시험이 그대로 부른다).
 *
 * 학생 `/api/english/learn/listening/practice/…`
 *   GET  sets · GET today · GET records[?setId=](회차 기록 · 한 번에 맞힘) · POST runs · GET runs/{id} · POST runs/{id}/events
 *   POST exams(숙제 몫에 든 문항이 있는 회차는 409 HOMEWORK_FIRST) · GET exams/{id}(저장하지 않는다) · POST exams/{id}/events
 * 교사 `/api/english/listening/practice/…`
 *   GET homeworks · POST homeworks · GET homeworks/{id} · POST homeworks/{id}/cancel
 *   GET homeworks/{id}/plan?date= · GET homeworks/{id}/check[?month=](없으면 이번 달)
 *   GET students/{id}/report[?from=&to=&homeworkId=](학생 리포트 A4 — 기간은 둘 다 또는 둘 다 빼기 · 빼면 지난달)
 *   GET students/{id}/sets/{setId}/report
 * 서비스 스위치 `ENGLISH_LISTENING_ENABLED=false` 면 전부 404. 쓰기는 같은 사이트 요청만.
 */
import { ZodError } from "zod";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import {
  practiceDateSchema,
  practiceExamCommandSchema,
  practiceExamStartSchema,
  practiceHomeworkCreateSchema,
  practiceMonthSchema,
  practiceRecordsQuerySchema,
  practiceRevisionSchema,
  practiceRunCommandSchema,
  practiceRunStartSchema,
  practiceStudentReportQuerySchema,
  practiceUuidSchema,
} from "@/contracts/listeningPracticeHttp.contract";
import type { PracticeService } from "./service";
import { PracticeError } from "./store";

export type PracticeActor =
  | { kind: "teacher"; userId: string }
  | { kind: "student"; session: StudentSession };

export interface PracticeHttpDeps {
  service: PracticeService;
  enabled: () => boolean;
  sameOrigin: (request: Request) => boolean;
}

const MAX_BODY_BYTES = 256 * 1024;
const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const ok = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: HEADERS });
const fail = (
  status: number,
  code: string,
  message: string,
  detail?: Record<string, unknown>,
) =>
  Response.json(
    { ...detail, error: { code, message } },
    { status, headers: HEADERS },
  );
const notFound = () =>
  fail(404, "NOT_FOUND", "듣기평가 연습을 찾을 수 없습니다.");

async function body(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES)
    throw new PracticeError(
      413,
      "VALIDATION_ERROR",
      "요청 본문이 너무 큽니다.",
    );
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES)
    throw new PracticeError(
      413,
      "VALIDATION_ERROR",
      "요청 본문이 너무 큽니다.",
    );
  try {
    return JSON.parse(text);
  } catch {
    throw new PracticeError(
      400,
      "VALIDATION_ERROR",
      "JSON 본문을 확인해 주세요.",
    );
  }
}
const id = (value: string | undefined) => {
  const parsed = practiceUuidSchema.safeParse(value);
  if (!parsed.success)
    throw new PracticeError(
      404,
      "NOT_FOUND",
      "듣기평가 연습을 찾을 수 없습니다.",
    );
  return parsed.data;
};

export async function handlePracticeHttp(
  request: Request,
  path: readonly string[],
  actor: PracticeActor,
  deps: PracticeHttpDeps,
): Promise<Response> {
  if (!deps.enabled()) return notFound();
  const method = request.method;
  if (method !== "GET" && method !== "HEAD" && !deps.sameOrigin(request))
    return fail(403, "FORBIDDEN", "같은 사이트에서 요청해 주세요.");
  const { service } = deps;
  const url = new URL(request.url);
  const [a, b, c, d, e, ...rest] = path;
  try {
    if (actor.kind === "student") {
      const s = actor.session;
      if (rest.length || d !== undefined) return notFound();
      if (method === "GET" && a === "sets" && b === undefined)
        return ok(await service.sets(s));
      if (
        method === "GET" &&
        a === "sets" &&
        b !== undefined &&
        c === undefined
      )
        return ok(await service.setOutline(s, id(b)));
      if (method === "GET" && a === "me" && b === undefined)
        return ok(await service.me(s));
      if (method === "GET" && a === "today" && b === undefined)
        return ok(await service.today(s));
      if (method === "GET" && a === "records" && b === undefined)
        return ok(
          await service.studentRecords(
            s,
            practiceRecordsQuerySchema.parse(
              Object.fromEntries(url.searchParams),
            ),
          ),
        );
      if (a === "runs") {
        if (method === "POST" && b === undefined)
          return ok(
            await service.startRun(
              s,
              practiceRunStartSchema.parse(await body(request)),
            ),
            201,
          );
        if (method === "GET" && b && c === undefined)
          return ok(await service.getRun(s, id(b)));
        if (method === "POST" && b && c === "events")
          return ok(
            await service.runCommand(
              s,
              id(b),
              practiceRunCommandSchema.parse(await body(request)),
            ),
          );
      }
      if (a === "exams") {
        if (method === "POST" && b === undefined)
          return ok(
            await service.startExam(
              s,
              practiceExamStartSchema.parse(await body(request)).setId,
            ),
            201,
          );
        if (method === "GET" && b && c === undefined)
          return ok(await service.getExam(s, id(b)));
        if (method === "POST" && b && c === "events")
          return ok(
            await service.examCommand(
              s,
              id(b),
              practiceExamCommandSchema.parse(await body(request)),
            ),
          );
      }
      return notFound();
    }
    const u = actor.userId;
    if (a === "homeworks" && d === undefined) {
      if (method === "GET" && b === undefined)
        return ok(await service.listHomeworks(u));
      if (method === "POST" && b === undefined)
        return ok(
          await service.createHomework(
            u,
            practiceHomeworkCreateSchema.parse(await body(request)),
          ),
          201,
        );
      if (method === "GET" && b && c === undefined)
        return ok(await service.getHomework(u, id(b)));
      if (method === "POST" && b && c === "cancel")
        return ok(
          await service.cancelHomework(
            u,
            id(b),
            practiceRevisionSchema.parse(await body(request)).revision,
          ),
        );
      if (method === "GET" && b && c === "plan")
        return ok(
          await service.homeworkPlan(
            u,
            id(b),
            practiceDateSchema.parse(url.searchParams.get("date")),
          ),
        );
      if (method === "GET" && b && c === "check") {
        const month = url.searchParams.get("month");
        return ok(
          await service.homeworkCheck(
            u,
            id(b),
            month === null ? undefined : practiceMonthSchema.parse(month),
          ),
        );
      }
    }
    if (
      method === "GET" &&
      a === "students" &&
      c === "report" &&
      d === undefined
    )
      return ok(
        await service.studentReport(
          u,
          id(b),
          practiceStudentReportQuerySchema.parse(
            Object.fromEntries(url.searchParams),
          ),
        ),
      );
    if (
      method === "GET" &&
      a === "students" &&
      c === "sets" &&
      e === "report" &&
      !rest.length
    )
      return ok(await service.studentRoundReport(u, id(b), id(d)));
    return notFound();
  } catch (error) {
    if (error instanceof ZodError)
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "요청 값을 확인해 주세요.",
            details: error.issues.map((i) => ({
              path: i.path.join("."),
              message: i.message,
            })),
          },
        },
        { status: 400, headers: HEADERS },
      );
    if (error instanceof PracticeError)
      return fail(error.status, error.code, error.message, error.detail);
    throw error;
  }
}
