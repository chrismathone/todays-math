/**
 * 교사 «수학 학습실 · 과제»의 원천 — 화면은 이것만 안다(듣기 과제의 `TeacherPracticeSource` 와 같은 갈래).
 * 운영은 `createMathStudyApiSource`(교사 API), 개발 화면은 `createMathStudyLocalSource`(메모리 · 서버 없음).
 */
import {
  mathStudyClassesResponseSchema,
  mathStudyHomeworkListResponseSchema,
  mathStudyHomeworkResponseSchema,
  type MathStudyClassOption,
  type MathStudyHomework,
  type MathStudyHomeworkCreate,
} from "@/contracts/mathStudyHomework.contract";
import { kstDateOf } from "@/lib/kstDate";

export interface MathStudyTeacherSource {
  /** 학원 날(KST) — 기간 고르기 · 상태 가르기의 기준 */
  today(): string;
  classes(): Promise<MathStudyClassOption[]>;
  homeworks(): Promise<MathStudyHomework[]>;
  create(input: MathStudyHomeworkCreate): Promise<MathStudyHomework>;
  cancel(homeworkId: string): Promise<void>;
}

/** 서버가 알려 준 까닭(«대상을 고르세요.» 등) — 없으면 상태 번호로 */
export class MathStudyRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(
  path: string,
  parse: (body: unknown) => T,
  body?: unknown,
): Promise<T> {
  const response = await fetch(path, {
    cache: "no-store",
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      json &&
      typeof json === "object" &&
      "error" in json &&
      json.error &&
      typeof json.error === "object" &&
      "message" in json.error &&
      typeof json.error.message === "string"
        ? json.error.message
        : `요청을 처리하지 못했습니다(${response.status}).`;
    throw new MathStudyRequestError(message, response.status);
  }
  return parse(json);
}

export function createMathStudyApiSource(): MathStudyTeacherSource {
  return {
    today: () => kstDateOf(new Date()),
    classes: () =>
      call(
        "/api/math-study/classes",
        (json) => mathStudyClassesResponseSchema.parse(json).data,
      ),
    homeworks: () =>
      call(
        "/api/math-study/homeworks",
        (json) =>
          mathStudyHomeworkListResponseSchema.parse(json).data.homeworks,
      ),
    create: (input) =>
      call(
        "/api/math-study/homeworks",
        (json) => mathStudyHomeworkResponseSchema.parse(json).data.homework,
        input,
      ),
    cancel: async (homeworkId) => {
      await call(
        `/api/math-study/homeworks/${encodeURIComponent(homeworkId)}/cancel`,
        (json) => mathStudyHomeworkResponseSchema.parse(json).data.homework,
        {},
      );
    },
  };
}

/** 개발 화면 — 메모리에 반 · 과제를 들고 서버 없이 돈다. 같은 requestId 면 같은 과제(서버와 같은 멱등). */
export function createMathStudyLocalSource(
  classes: MathStudyClassOption[],
  today: string = kstDateOf(new Date()),
): MathStudyTeacherSource {
  const homeworks: MathStudyHomework[] = [];
  const byRequest = new Map<string, MathStudyHomework>();
  return {
    today: () => today,
    classes: async () => classes,
    homeworks: async () => homeworks.map((h) => ({ ...h })),
    create: async (input) => {
      const known = byRequest.get(input.requestId);
      if (known) return known;
      const students = new Map<string, MathStudyHomework["targets"][number]>();
      for (const c of classes)
        for (const st of c.students)
          if (input.classIds.includes(c.id) || input.studentIds.includes(st.id))
            students.set(st.id, {
              studentId: st.id,
              name: st.name,
              classId: c.id,
              className: c.name,
              revoked: false,
            });
      const made: MathStudyHomework = {
        id: crypto.randomUUID(),
        settings: input.settings,
        startDate: input.startDate,
        endDate: input.endDate,
        cancelledAt: null,
        createdAt: new Date().toISOString(),
        targets: [...students.values()],
      };
      homeworks.unshift(made);
      byRequest.set(input.requestId, made);
      return made;
    },
    cancel: async (homeworkId) => {
      const at = homeworks.findIndex((h) => h.id === homeworkId);
      if (at >= 0 && !homeworks[at]!.cancelledAt)
        homeworks[at] = {
          ...homeworks[at]!,
          cancelledAt: new Date().toISOString(),
        };
    },
  };
}
