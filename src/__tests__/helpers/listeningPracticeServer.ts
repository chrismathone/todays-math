/**
 * 연습 서버의 시험 바탕 — PGlite 표 · 가짜 권한 · 메모리 세트로 실제 API 경로(`handlePracticeHttp`)를 부른다.
 * 과제 틀 · 담은 문항의 «서버 끝에서 끝» 시험이 같이 쓴다. 시계는 2026-12-14(월) 10시(KST)에서 시작한다.
 */
import {
  practicePglite,
  SET,
  studentSession,
  uuid,
} from "./listeningPracticeFixture";
import type { ListeningPracticeSet } from "@/contracts/listeningPractice.contract";
import { memoryPracticeCatalog } from "@/lib/english/listening/practice/catalog";
import {
  handlePracticeHttp,
  type PracticeActor,
  type PracticeHttpDeps,
} from "@/lib/english/listening/practice/http";
import {
  createPracticeService,
  type PracticeAccess,
  type PracticeService,
} from "@/lib/english/listening/practice/service";
import {
  PracticeError,
  type PracticeDatabase,
} from "@/lib/english/listening/practice/store";

/** T1 · T2 = 지점 B1 의 선생님 · T3 = 지점 B2 · A1 = B1 의 지점 관리자 */
export const T1 = uuid(1);
export const T2 = uuid(2);
export const T3 = uuid(8);
export const A1 = uuid(9);
export const B1 = uuid(3);
export const B2 = uuid(5);
export const C1 = uuid(4);
export const S1 = uuid(11);
export const S2 = uuid(12);
const BRANCH: Record<string, string> = {
  [T1]: B1,
  [T2]: B1,
  [T3]: B2,
  [A1]: B1,
};
const ORIGIN = "https://app.test";

/** 실제 API 경로로 부른다 — 학생이면 학생 길, 아니면 교사 길 */
export const practiceCaller =
  (
    service: PracticeService,
    isStudent: (who: string) => boolean,
    /** 결과가 바뀐 뒤 부르는 자리(에이와 신호) — 없으면 없는 채로 돈다 */
    hooks: Pick<PracticeHttpDeps, "graded" | "cancelled"> = {},
  ) =>
  async (who: string, method: string, path: string, body?: unknown) => {
    const actor: PracticeActor = isStudent(who)
      ? { kind: "student", session: studentSession(who) }
      : { kind: "teacher", userId: who };
    const root =
      actor.kind === "student"
        ? "/api/english/learn/listening/practice/"
        : "/api/english/listening/practice/";
    const url = new URL(root + path, ORIGIN);
    const response = await handlePracticeHttp(
      new Request(url, {
        method,
        ...(body === undefined
          ? {}
          : {
              body: JSON.stringify(body),
              headers: { "content-type": "application/json" },
            }),
      }),
      url.pathname.slice(root.length).split("/"),
      actor,
      { service, enabled: () => true, sameOrigin: () => true, ...hooks },
    );
    return { status: response.status, body: await response.json() };
  };

export async function practiceServer(
  /** 새 id 의 첫 번호 */
  base: number,
  sets: readonly ListeningPracticeSet[] = [SET],
  hooks?: Parameters<typeof practiceCaller>[2],
) {
  const { pg, db, setHook } = await practicePglite({
    users: [T1, T2, T3, A1],
    branches: [B1, B2],
    classes: [C1],
    students: [S1, S2],
  });
  let clock = Date.parse("2026-12-14T01:00:00.000Z"); // 학원 날짜 2026-12-14(월)
  let ids = base;
  const access: PracticeAccess = {
    teacher: async (userId) => {
      if (!BRANCH[userId]) throw new PracticeError(404, "NOT_FOUND", "없음");
      return {
        viewer: {
          id: userId,
          branchId: BRANCH[userId]!,
          ...(userId === A1 ? { isAdmin: true } : {}),
        },
        branchName: async () => null,
        classStudentIds: async (classId) =>
          userId === T1 && classId === C1 ? [S1, S2] : null,
        students: async (wanted) =>
          wanted
            .filter((id) => [S1, S2].includes(id))
            .map((id) => ({ id, name: id })),
      };
    },
    student: async (s) => ({
      studentId: s.studentId,
      ownerId: T1,
      branchId: B1,
    }),
  };
  const catalog = memoryPracticeCatalog(sets);
  const service = createPracticeService({
    db: db as PracticeDatabase,
    access,
    catalog,
    now: () => new Date(clock),
    newId: () => uuid(ids++),
  });
  const call = practiceCaller(service, (who) => [S1, S2].includes(who), hooks);
  return {
    pg,
    setHook,
    catalog,
    call,
    tick: (seconds: number) => {
      clock += seconds * 1000;
    },
  };
}
