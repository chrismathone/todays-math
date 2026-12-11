/**
 * 듣기평가 연습 신호 — 운영 연결(D-166 · listen-signals). 표 · 권한 · 세트는 연습 서버의 운영 연결을 그대로 쓴다.
 *
 * 🔴 신호 표는 미적용 초안이다 — 적용 전에는 받기 · 읽기 모두 503(`PracticeUnavailableError`). DB 먼저 · 코드 나중.
 * 🔴 세트 목록은 연습 서버와 같은 것이어야 한다. 지금은 둘 다 `unavailablePracticeCatalog`(세트 저장소가 서기 전 503) —
 *    세트 저장소 갈래가 연습 서버 `runtime.server.ts` 의 목록을 바꿀 때 여기도 같이 바꾼다(보고서 §7 «합칠 때 할 일»).
 * 라우터 손잡이: 연습 운영 연결의 `practiceHttpDeps.signals` 가 이 파일의 `signalHttpDeps` 를 늦게 불러 쓴다.
 * 반 읽기: 그 반의 학생(`studentsInClassWhere` · 보류 학생 포함) 가운데 이 교사가 **읽을 수 있는** 학생(`accessibleStudentsWhere`
 * · student:read) — 연습 서버의 학생 리포트가 쓰는 학생 판정(`teacher.students(ids, false)`)과 같은 결.
 */
import "server-only";
import { db } from "@/lib/db";
import { sameOriginMutation } from "@/lib/accountAccess";
import {
  accessibleStudentsWhere,
  studentsInClassWhere,
} from "@/lib/classAccess";
import { recordErrorLog } from "@/lib/errorLog/record";
import { listeningServiceEnabled } from "@/lib/listeningPilot";
import type { ScopeViewer } from "@/lib/ownerScope";
import { unavailablePracticeCatalog } from "../catalog";
import { practiceDatabase, prismaPracticeAccess } from "../runtime.server";
import { createSignalService } from "./service";

export async function prismaClassStudents(
  viewer: ScopeViewer,
  classId: string,
): Promise<{ id: string; name: string }[]> {
  const scope = await accessibleStudentsWhere(viewer, "student:read");
  return db.student.findMany({
    where: { AND: [studentsInClassWhere(classId, true), scope] },
    select: { id: true, name: true },
    orderBy: { id: "asc" },
  });
}

export const signalService = createSignalService({
  db: practiceDatabase,
  access: prismaPracticeAccess,
  classStudents: prismaClassStudents,
  catalog: unavailablePracticeCatalog,
  // 5S2 — 결과 캐시 쓰기 실패는 읽기를 막지 않고 오류 기록에 남긴다(던지지 않는다)
  onCacheWriteError: async (error, info) => {
    await recordErrorLog({
      source: "server",
      kind: "api-error",
      action: "listening-signal-cache-write",
      message: error instanceof Error ? error.message : String(error),
      context: info,
    });
  },
});

export const signalHttpDeps = {
  service: signalService,
  enabled: listeningServiceEnabled,
  sameOrigin: sameOriginMutation,
};
