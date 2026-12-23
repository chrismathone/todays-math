import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { StudentArcade } from "@/components/math-arcade/StudentArcade";
import { fadingEnabled } from "@/lib/fading/enabled";
import { readJourneyTheme } from "@/lib/journeyThemeStore";
import { getStudentHomeWithoutMath } from "@/lib/learn/studentMathHidden";
import { getStudentSession } from "@/lib/learn/studentRequest";
import { learnNow } from "@/lib/learn/testConsoleServer";
import { loadStudentArcade } from "@/lib/math-arcade/studentArcade";
import { JOURNEY_THEMES } from "@/lib/math-explorers/journeyThemes";

export const metadata: Metadata = { title: "수학 오락실 · 오늘 수학" };

/** 학생의 수학 오락실(§8.27) — 그날 공부를 마친 뒤 열린다. 중등 과정이 아니면 학습 홈으로 보낸다. */
export default async function StudentArcadePage({
  searchParams,
}: {
  searchParams: Promise<{ chapter?: string | string[] }>;
}) {
  const student = await getStudentSession();
  if (!student) redirect("/learn/login");
  if (student.mustChangePassword) redirect("/learn/password");
  const withoutMath = await getStudentHomeWithoutMath(student.studentId);
  if (withoutMath) redirect(withoutMath);
  if (!fadingEnabled()) redirect("/learn");
  const { chapter } = await searchParams;
  const now = await learnNow(
    student.studentId,
    new Request("http://localhost/learn/arcade", {
      headers: await headers(),
    }),
  );
  const [arcade, { theme }] = await Promise.all([
    loadStudentArcade(
      student.studentId,
      now,
      typeof chapter === "string" ? chapter : undefined,
    ),
    readJourneyTheme().catch(() => ({ theme: "classic" as const })),
  ]);
  if (!arcade) redirect("/learn");
  return (
    <StudentArcade
      key={`${student.studentId}|${arcade.pool.chapterKey}|${arcade.today}`}
      studentId={student.studentId}
      theme={JOURNEY_THEMES[theme]}
      {...arcade}
    />
  );
}
