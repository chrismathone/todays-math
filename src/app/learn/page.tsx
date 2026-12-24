import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MathStudyHome } from "@/components/math-study/MathStudyHome";
import { TextbookReturnLink } from "@/components/learn/textbook/TextbookReturnLink";
import { getStudentHomeWithoutMath } from "@/lib/learn/studentMathHidden";
import { getStudentSession } from "@/lib/learn/studentRequest";
import { learnNow } from "@/lib/learn/testConsoleServer";
import { classHasArcade } from "@/lib/math-arcade/studentArcadeGrade";
import { loadMathStudyToday } from "@/lib/math-study/studentHome";

export const metadata: Metadata = { title: "수학 학습실 · 오늘 수학" };

/**
 * 학생의 첫 화면 — 수학 학습실 홈(원장님 2026-12-23 «영어듣기처럼 바로 그냥 수학 학습실로 · 탐험/도감은 개발 화면으로
 * 이동하고 연결시키지마»). 오늘 과제 · 밀린 과제는 서버에서 읽어 넘기고, 자유 연습은 잠금 없이 언제나 열려 있다.
 * 탐험 · 도감은 학생 화면에 두지 않는다 — 기록과 코드는 그대로이고 «수학 탐험 · 도감»(`/dev/math-explorers`)에서 본다.
 */
export default async function LearnHomePage({
  searchParams,
}: {
  searchParams: Promise<{ fromTextbook?: string | string[] }>;
}) {
  const [student, query] = await Promise.all([
    getStudentSession(),
    searchParams,
  ]);
  if (!student) redirect("/learn/login");
  if (student.mustChangePassword) redirect("/learn/password");
  // 수학을 숨긴 학생(영어만 — 원장님 2026-12-22)은 그 학생에게 열린 화면이 첫 화면이다
  const withoutMath = await getStudentHomeWithoutMath(student.studentId);
  if (withoutMath) redirect(withoutMath);
  // 시험용 학생 계정의 «날 바꾸기»(테스트 도구판)를 학습실 화면과 같게 따른다
  const now = await learnNow(
    student.studentId,
    new Request("http://localhost/learn", { headers: await headers() }),
  );
  // 과제를 못 읽어도 홈은 선다 — 자유 연습은 남는다
  const [data, freePractice] = await Promise.all([
    loadMathStudyToday(student.studentId, now).catch((error: unknown) => {
      console.error("[math-study] 학생 홈의 과제를 읽지 못함", error);
      return null;
    }),
    classHasArcade(student.studentId),
  ]);
  return (
    <>
      {query.fromTextbook && (
        <TextbookReturnLink
          studentId={student.studentId}
          value={query.fromTextbook}
        />
      )}
      <MathStudyHome data={data} freePractice={freePractice} />
    </>
  );
}
