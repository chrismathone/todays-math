/**
 * `/api/english/student-menus` — 영어 과제를 낼 때 학생의 영어 메뉴가 열려 있나 보고(GET), 닫힌 학생의 메뉴를 연다(POST).
 *
 * 🔴 여는 권한은 학생 계정 화면과 같다(지점 원장 · 관리자 · 최고관리자) — 같은 함수가 학생마다 반 · 지점을 다시 확인하고 감사 기록을
 * 남긴다. 강사는 보기만 한다.
 */
import {
  englishMenuOpenRequestSchema,
  englishMenuOpenResultSchema,
  englishStudentMenusSchema,
} from "@/contracts/englishStudentMenus.contract";
import { dataResponseSchema } from "@/contracts/common.contract";
import { forbiddenError, jsonOk, validationError } from "@/lib/apiResponse";
import { requireEnglishSession } from "@/lib/english/routeSupport";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { noStore } from "@/lib/learn/accountRoutes";
import {
  grantManagedStudentMenu,
  studentsWithMenu,
} from "@/lib/learn/manageStudentLearningMenus";
import { canManageStudentAccounts } from "@/lib/learn/studentAccountPolicy";

/** 듣기와 지문 풀이가 같이 쓰는 학생 메뉴 */
const MENU = "english-listening";

async function handleGet(request: Request) {
  const gate = await requireEnglishSession(request);
  if (!gate.session) return noStore(gate.response);
  return noStore(
    jsonOk(dataResponseSchema(englishStudentMenusSchema), {
      data: {
        open: await studentsWithMenu(gate.session, MENU),
        canOpen: canManageStudentAccounts(gate.session),
      },
    }),
  );
}

async function handlePost(request: Request) {
  const gate = await requireEnglishSession(request, { mutation: true });
  if (!gate.session) return noStore(gate.response);
  if (!canManageStudentAccounts(gate.session)) return noStore(forbiddenError());
  const parsed = englishMenuOpenRequestSchema.safeParse(
    await request.json().catch(() => undefined),
  );
  if (!parsed.success) return noStore(validationError(parsed.error));
  const opened: string[] = [];
  // 차례대로 — 학생마다 트랜잭션 하나다. 하나가 거절돼도 나머지는 연다
  for (const studentId of new Set(parsed.data.studentIds)) {
    const saved = await grantManagedStudentMenu(gate.session, studentId, MENU);
    if (saved.ok) opened.push(studentId);
  }
  return noStore(
    jsonOk(dataResponseSchema(englishMenuOpenResultSchema), {
      data: { opened },
    }),
  );
}

export const GET = withErrorLog("/api/english/student-menus", handleGet);
export const POST = withErrorLog("/api/english/student-menus", handlePost);
