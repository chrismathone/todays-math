import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { toStudentLecture } from "@/lib/concept/studentLecture";
import { LectureQrWatchScreen } from "@/components/learn/WatchScreen";
import s from "@/components/learn/learn.module.css";
import {
  conceptWorkspaceLectureHref,
  lectureQrPath,
  parseLectureQrKey,
} from "@/lib/learn/lectureQrPaths";
import {
  loadLectureQrLessons,
  loadLectureQrStudent,
} from "@/lib/learn/lectureQr.server";
import { getStudentPageSession } from "@/lib/learn/studentRequest";
import {
  studentLoginHref,
  studentPasswordHref,
} from "@/lib/learn/studentReturnTo";
import { watchEvidenceEnabled } from "@/lib/learn/watchEvidenceEnabled";
import { readCurrentWatch } from "@/lib/learn/watchEvidenceStore";

export const metadata = { title: "오늘의 개념 · 강의 QR" };

export default async function LectureQrPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const codes = parseLectureQrKey((await params).key);
  if (!codes) notFound();
  const destination = lectureQrPath(codes);
  const { student, hasStaffSession } = await getStudentPageSession();
  if (!student) {
    if (!hasStaffSession) redirect(studentLoginHref(destination));
    return (
      <main className={`${s.qrInfo} ${s.body}`}>
        <h1 className={s.titleLine}>강의 QR</h1>
        <p className={s.line}>학생 계정으로 로그인하면 볼 수 있습니다.</p>
        <ul className={s.qrLessonList}>
          {codes.map((code) => (
            <li key={code}>
              <Link href={conceptWorkspaceLectureHref(code)} className={s.next}>
                오늘 개념 · {code} 차시 열기
              </Link>
            </li>
          ))}
        </ul>
      </main>
    );
  }
  if (student.mustChangePassword) redirect(studentPasswordHref(destination));
  const head = await loadLectureQrStudent(student.studentId);
  if (!head) {
    return (
      <main className={`${s.qrInfo} ${s.body}`}>
        <p className={s.line}>소속 지점에서 강의 이용이 제한되어 있습니다.</p>
      </main>
    );
  }
  const lessons = await loadLectureQrLessons(codes);
  const [first] = lessons;
  if (codes.length === 1 && first?.lecture) {
    const evidence = watchEvidenceEnabled();
    const watch = evidence
      ? await readCurrentWatch(first.lecture, student.studentId)
      : null;
    const lecture = toStudentLecture(first.lecture, watch);
    if (lecture)
      return (
        <LectureQrWatchScreen
          key={`${lecture.id}:${lecture.videoUrl}`}
          code={first.code}
          context={`${first.unit.grade} · ${first.unit.section}`}
          evidence={evidence}
          lecture={lecture}
          student={head}
        />
      );
  }
  const anyPublished = lessons.some((lesson) => lesson.lecture);
  return (
    <main className={`${s.qrInfo} ${s.body}`}>
      <Link href="/learn" className={s.back}>
        ‹ 학습 홈
      </Link>
      {anyPublished ? (
        <>
          <h1 className={s.titleLine}>강의 선택</h1>
          <ol className={s.qrLessonList}>
            {lessons.map(({ code, unit, lecture }) => (
              <li key={code}>
                {lecture ? (
                  <Link href={lectureQrPath([code])} className={s.next}>
                    <b>{unit.section}</b>
                    {unit.section !== lecture.title && (
                      <small>{lecture.title}</small>
                    )}
                  </Link>
                ) : (
                  <span>{unit.section} · 준비 중</span>
                )}
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className={s.line}>아직 준비 중인 강의입니다.</p>
      )}
    </main>
  );
}
