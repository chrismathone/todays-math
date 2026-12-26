import Link from "next/link";
import { EXAM_PREP_LABEL } from "@/components/exam-prep/ExamPrep";
import { examPracticeHref } from "@/lib/examStudy/reasoningScope";
import s from "./ExamPracticeWorkspace.module.css";

export function ExamStudyEntry() {
  return (
    <section className={s.entry} aria-label={EXAM_PREP_LABEL}>
      <div>
        <strong>{EXAM_PREP_LABEL}</strong>
        <p>검토한 학교 범위나 직접 고른 유형으로 새 문제를 만듭니다.</p>
      </div>
      <Link href={examPracticeHref()}>연습 문제 만들기</Link>
    </section>
  );
}
