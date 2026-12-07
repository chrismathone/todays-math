import { notFound } from "next/navigation";
import { connection } from "next/server";

import AdminHeader from "@/components/admin/AdminHeader";
import adminStyles from "@/components/admin/admin.module.css";
import { devPageVisible } from "@/lib/devPageAccess";

import { AnalysisAdmin } from "../AnalysisAdmin";
import styles from "./page.module.css";

/**
 * 기출분석 «분석 관리» 시안 — 작업실 탭이 아니라 **관리 콘솔(최고관리자)** 에 둔다
 * (원장님 2026-12-07 «분석 관리는 관리자 메뉴로 넣어버려. 일반 사용자들에게 전혀 의미없을듯»).
 * 원장 전용 개발 화면 · DB 를 읽지 않는다(예시 자료는 AnalysisAdmin.tsx 안).
 */
export default async function ExamAnalysisAdminHifiPage() {
  await connection();
  if (!(await devPageVisible({ directorOnly: true }))) notFound();
  return (
    <div className={`${adminStyles.shell} ${styles.page}`}>
      <AdminHeader
        identity={{ name: "관리자", email: "admin@example.test" }}
        active="examAnalysis"
        showExamAnalysis
      />
      <main className={styles.main}>
        <header className={styles.head}>
          <h1>기출분석 관리</h1>
          <p>레퍼런스 승인 · 피드백 학습 · 난이도 보정 · 강사 사용 현황</p>
        </header>
        <AnalysisAdmin />
      </main>
    </div>
  );
}
