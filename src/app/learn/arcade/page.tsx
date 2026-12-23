import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { StudentArcade } from "@/components/math-arcade/StudentArcade";
import { readJourneyTheme } from "@/lib/journeyThemeStore";
import { getStudentHomeWithoutMath } from "@/lib/learn/studentMathHidden";
import { getStudentSession } from "@/lib/learn/studentRequest";
import { learnNow } from "@/lib/learn/testConsoleServer";
import { loadStudentArcade } from "@/lib/math-arcade/studentArcade";
import { JOURNEY_THEMES } from "@/lib/math-explorers/journeyThemes";
import { loadMathStudyDay } from "@/lib/math-study/studentHome";
import { loadHomeworkArcade } from "./homeworkArcade";

export const metadata: Metadata = { title: "수학 학습실 · 오늘 수학" };

const one = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : undefined;

/**
 * 학생의 수학 학습실(§8.27). 잠금 없이 늘 열려 있다 — 자유 연습은 횟수 제한이 없다(원장님 2026-12-23).
 * - 자유 연습: 중등 과정이 아니면 학습 홈으로 보낸다(단원을 고를 재료가 없다).
 * - 과제 모드(`?homework=&date=`): 그 학생의 그날 몫인지 서버에서 확인하고(아니면 학습 홈으로), 그날 단원으로 고정한다.
 */
export default async function StudentArcadePage({
  searchParams,
}: {
  searchParams: Promise<{
    chapter?: string | string[];
    homework?: string | string[];
    date?: string | string[];
  }>;
}) {
  const student = await getStudentSession();
  if (!student) redirect("/learn/login");
  if (student.mustChangePassword) redirect("/learn/password");
  const withoutMath = await getStudentHomeWithoutMath(student.studentId);
  if (withoutMath) redirect(withoutMath);
  const query = await searchParams;
  const now = await learnNow(
    student.studentId,
    new Request("http://localhost/learn/arcade", {
      headers: await headers(),
    }),
  );
  const homeworkId = one(query.homework);
  const date = one(query.date);
  const day =
    homeworkId && date
      ? await loadMathStudyDay(student.studentId, homeworkId, date, now).catch(
          () => null,
        )
      : null;
  if ((homeworkId || date) && !day) redirect("/learn");
  const [arcade, { theme }] = await Promise.all([
    day
      ? loadHomeworkArcade(student.studentId, now, day)
      : loadStudentArcade(student.studentId, now, one(query.chapter)),
    readJourneyTheme().catch(() => ({ theme: "classic" as const })),
  ]);
  if (!arcade) redirect("/learn");
  // «오늘 학습» 상태(`today`)는 넘기지 않는다 — 학생 화면에는 잠금이 없다
  const { chapters, guide, pool, calcPool, drillPool, boardCards } = arcade;
  return (
    <StudentArcade
      key={`${student.studentId}|${pool.chapterKey}|${day ? `${day.homeworkId}|${day.date}` : "free"}`}
      studentId={student.studentId}
      theme={JOURNEY_THEMES[theme]}
      homework={day ?? undefined}
      chapters={chapters}
      guide={guide}
      pool={pool}
      calcPool={calcPool}
      drillPool={drillPool}
      boardCards={boardCards}
      boardLead={arcade.boardLead}
      weakKinds={arcade.weakKinds}
      seed={arcade.seed}
    />
  );
}
