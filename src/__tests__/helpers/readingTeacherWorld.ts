/**
 * 지문 과제 교사 화면 시험의 바탕 — 운영 원천(`createHttpReadingTaskSource`)이 부르는 `fetch` 를 **실제 라우터와 서비스**
 * (`handleReadingHttp` · PGlite)에 잇는다. 응답 꼴을 시험이 지어내지 않는다. 교사의 범위(세트 · 반 · 학생)만 여기서 만든다 —
 * 운영의 범위와 세트 목록의 SQL 은 저마다의 시험이 본다. 학생이 푸는 일은 서비스에 바로 시킨다.
 */
import { readFileSync } from "node:fs";

import { vi } from "vitest";

import type { EnglishQuestion } from "@/contracts/english.contract";
import { ENGLISH_STUDENT_MENUS_PATH } from "@/contracts/englishStudentMenus.contract";
import type { ReadingSourceSet } from "@/lib/english/reading/freeze";
import { handleReadingHttp } from "@/lib/english/reading/http";
import {
  createReadingService,
  type ReadingServiceDeps,
  type ReadingTeacherAccess,
} from "@/lib/english/reading/service";
import { READING_TEACHER_BASE } from "@/lib/readingTaskRoutes";

import {
  attemptAt,
  readingPglite,
  readingSourceSet,
  startAt,
  uuid,
} from "./englishReadingFixture";

export const TEACHER = uuid(1);
export const CLASS_A = uuid(10);
export const CLASS_B = uuid(11);
export const [KIM, LEE, PARK] = [uuid(21), uuid(22), uuid(23)] as const;
export const EXAM = uuid(400);
const NAMES: Record<string, string> = {
  [KIM]: "김하나",
  [LEE]: "이둘",
  [PARK]: "박셋",
};
const CLASSES = [
  { id: CLASS_A, name: "중2 A", students: [KIM, LEE] },
  { id: CLASS_B, name: "중2 B", students: [PARK] },
];

/** 얼릴 수 없는 세트 — 둘째 문항의 정답 번호가 보기 밖이다 */
const badSet = (): ReadingSourceSet => {
  const base = readingSourceSet(3);
  const questions: EnglishQuestion[] = base.questions.map((question, index) =>
    index === 1 ? { ...question, answer: "9" } : question,
  );
  return { ...base, title: "고칠 것이 있는 지문", questions };
};

export interface ReadingCall {
  method: string;
  path: string;
  body: unknown;
}

/** `suggestion` 을 주면 판정 제안의 표 둘까지 적용한다(`suggestionTables: false` 면 표 없이 켠다) */
export async function readingTeacherWorld(
  options: {
    suggestion?: ReadingServiceDeps["suggestion"];
    suggestionTables?: boolean;
    /** 화면의 «AI 판정 제안» 스위치 — 안 주면 켠다. null 은 아무도 만진 적이 없는 것이다 */
    suggestionOn?: boolean | null;
    superAdmin?: boolean;
    sets?: ReadingSourceSet[];
    now?: () => Date;
  } = {},
) {
  const { db, pg } = await readingPglite({
    users: [TEACHER],
    classes: [CLASS_A, CLASS_B],
    students: [KIM, LEE, PARK],
  });
  if (options.suggestion && options.suggestionTables !== false)
    await pg.exec(
      readFileSync(
        "prisma/migrations/20261224033100_english_reading_suggestion/migration.sql",
        "utf8",
      ),
    );
  const { suggestionOn = true } = options;
  if (options.suggestion && suggestionOn !== null)
    await pg.query(
      `INSERT INTO app_setting(key, value, updated_at) VALUES ('english.reading-suggestion', $1::jsonb, now())`,
      [JSON.stringify({ on: suggestionOn })],
    );
  const switched = vi.fn<(userId: string, on: boolean) => Promise<void>>(
    async () => {},
  );
  const sets = options.sets ?? [
    readingSourceSet(1),
    readingSourceSet(2),
    badSet(),
  ];
  const now = options.now ?? (() => new Date("2026-12-23T01:00:00.000Z"));
  let seq = 1000;
  const service = createReadingService({
    db,
    now,
    newId: () => uuid(seq++),
    suggestion: options.suggestion,
  });
  /** 이 교사가 지금 읽을 수 있는 학생 — 시험이 좁힌다 */
  const readable = new Set<string>([KIM, LEE, PARK]);
  const person = (id: string) => ({ id, name: NAMES[id]! });
  const access: ReadingTeacherAccess = {
    viewer: {
      id: TEACHER,
      branchId: null,
      isSuperAdmin: options.superAdmin === true,
    },
    sets: async (ids) => sets.filter((set) => ids.includes(set.id)),
    units: async () => [],
    setOptions: async () =>
      sets.map((set) => ({
        id: set.id,
        title: set.title,
        examId: EXAM,
        exam: "침산중학교 · 중2 · 2학기 기말고사",
        status: "검토 완료",
        questions: set.questions.length,
      })),
    classStudentIds: async (id) =>
      CLASSES.find((cls) => cls.id === id)?.students ?? null,
    students: async (ids) => ids.filter((id) => readable.has(id)).map(person),
    branches: async () => [null],
    classes: async () =>
      CLASSES.map((cls) => ({ ...cls, students: cls.students.map(person) })),
  };

  const calls: ReadingCall[] = [];
  /** 다음 요청을 가로채 답한다(망 실패 · 5xx 흉내) — 한 번 쓰고 비운다 */
  let intercept: ((call: ReadingCall) => Response | null) | null = null;
  const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
    const { pathname } = new URL(url, "https://app.test");
    const method = init?.method ?? "GET";
    const call: ReadingCall = {
      method,
      path: pathname,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    };
    calls.push(call);
    const answer = intercept?.(call);
    if (answer) {
      intercept = null;
      return answer;
    }
    if (pathname.startsWith(`${READING_TEACHER_BASE}/`))
      return handleReadingHttp(
        new Request(`https://app.test${pathname}`, {
          method,
          ...(init?.body ? { body: String(init.body) } : {}),
        }),
        pathname.slice(READING_TEACHER_BASE.length + 1).split("/"),
        { kind: "teacher", userId: TEACHER },
        {
          service,
          enabled: () => true,
          sameOrigin: () => true,
          // 에이와 신호는 이 시험의 일이 아니다 — 판정 저장이 부르므로 빈 것을 둔다
          graded: () => {},
          cancelled: () => {},
          switched,
          teacher: async () => access,
          student: async () => {
            throw new Error("학생 길은 이 시험에 없습니다.");
          },
        },
      );
    // 과제 내기 폼의 안내 — 여기 학생은 모두 영어 메뉴가 열려 있다(안내의 시험은 `englishClosedMenuNotice.test.tsx`)
    if (pathname === ENGLISH_STUDENT_MENUS_PATH)
      return Response.json({
        data: {
          open: CLASSES.flatMap((cls) => cls.students),
          canOpen: false,
        },
      });
    throw new Error(`시험이 모르는 주소: ${method} ${pathname}`);
  });
  vi.stubGlobal("fetch", fetcher);

  /** 첫 묶음(어법)을 넘기고 나머지를 내어 제출한다 — 답은 문항 번호로 적는다 */
  async function solve(
    taskId: string,
    studentId: string,
    answers: Partial<Record<number, string>>,
  ) {
    const session = { studentId };
    let view = await service.start(
      session,
      taskId,
      startAt(await service.studentView(session, taskId)),
    );
    const openBundle = () =>
      view.sets
        .flatMap((set) => set.bundles)
        .find((bundle) => bundle.state === "open")!;
    const answersOf = () =>
      Object.fromEntries(
        openBundle().questions.flatMap((q) => {
          const text = answers[Number(q.id.split("q")[1])];
          return text ? [[q.id, text]] : [];
        }),
      );
    while (view.attempt!.step < view.attempt!.steps - 1)
      view = await service.save(session, taskId, {
        ...attemptAt(view),
        answers: answersOf(),
        advance: true,
      });
    return service.submit(session, taskId, {
      ...attemptAt(view),
      answers: answersOf(),
    });
  }

  return {
    db,
    pg,
    service,
    access,
    calls,
    readable,
    /** 스위치를 바꾼 것의 감사 기록 */
    switched,
    solve,
    /** 과제를 서비스로 바로 낸다(화면을 거치지 않고 장면을 세울 때) */
    async give(patch: Record<string, unknown> = {}) {
      const { task } = await service.createTask(access, {
        requestId: uuid(seq++),
        title: "개구리 과제",
        setIds: [sets[0]!.id],
        classIds: [CLASS_A],
        startDate: "2026-12-23",
        endDate: "2026-12-30",
        ...patch,
      });
      return task;
    },
    interceptNext(answer: (call: ReadingCall) => Response | null) {
      intercept = answer;
    },
    /** 그 주소로 보낸 요청 */
    sent: (method: string, end: string) =>
      calls.filter((call) => call.method === method && call.path.endsWith(end)),
  };
}
export type ReadingTeacherWorld = Awaited<
  ReturnType<typeof readingTeacherWorld>
>;
