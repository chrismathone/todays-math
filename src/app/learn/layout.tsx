import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import s from "@/components/learn/learn.module.css";
import { TestConsole } from "@/components/learn/TestConsole";
import { StudentAppShell } from "@/components/learn/StudentAppShell";
import { getStudentHomeWithoutMath } from "@/lib/learn/studentMathHidden";
import { getStudentLearningMenus } from "@/lib/learn/studentLearningMenusStore";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import { getStudentSession } from "@/lib/learn/studentRequest";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";
import { testConsoleLoginId } from "@/lib/learn/testConsoleServer";

/**
 * «오늘의 개념» 학생 전용 주소(D-125 ⑷) — 로그인 · 첫 비밀번호 · 목록 · 재생 네 장.
 * 학생 세션은 이 주소 아래만 다닌다(관문 `src/lib/studentRouteAccess.ts` — 허용 목록). 서버 액션은 없다 —
 * 학생 쪽 쓰기는 전부 `/api/learn/**` 다(learn-screens 브리프 §2).
 * 화면은 휴대폰이 먼저이고, 넓은 화면에서는 가운데 한 줄로 선다(05 §8.9 학생 화면).
 */
export const metadata: Metadata = {
  title: "오늘의 개념",
};

/** 시험용 학생 계정(`test_s`)이면 테스트 도구판을 싣는다(원장님 2026-09-28). 판정이 실패하면 안 싣는다. */
async function showTestConsole(
  student: StudentSession | null,
): Promise<boolean> {
  try {
    return student ? !!(await testConsoleLoginId(student.studentId)) : false;
  } catch {
    return false;
  }
}

export default async function LearnLayout({
  children,
}: {
  children: ReactNode;
}) {
  const student = await getStudentSession();
  const [testConsole, menus, withoutMath] = await Promise.all([
    showTestConsole(student),
    student && !student.mustChangePassword
      ? getStudentLearningMenus(student.studentId).catch(() => ({
          enabled: [],
        }))
      : Promise.resolve({ enabled: [] }),
    student ? getStudentHomeWithoutMath(student.studentId) : null,
  ]);
  const content =
    student && !student.mustChangePassword ? (
      <StudentAppShell
        key={student.accountId}
        student={student}
        enabled={menus.enabled}
        math={withoutMath === null}
        reading={readingTaskEnabled()}
      >
        {children}
        {testConsole && <TestConsole />}
      </StudentAppShell>
    ) : (
      children
    );
  return (
    <div className={s.page}>
      <Suspense fallback={null}>{content}</Suspense>
    </div>
  );
}
