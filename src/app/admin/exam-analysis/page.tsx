import type { Metadata } from "next";
import { redirect } from "next/navigation";

import AdminHeader from "@/components/admin/AdminHeader";
import adminStyles from "@/components/admin/admin.module.css";
import { AnalysisAdmin } from "@/components/exam-analysis/admin/AnalysisAdmin";
import { adminTabOf } from "@/components/exam-analysis/admin/adminTabs";
import { getAccountAccess } from "@/lib/accountAccess";

import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "기출분석 관리 | 오늘 수학 관리자",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 관리 콘솔 «기출분석 관리» — 최고관리자만(원장님 2026-12-07 «분석 관리는 관리자 메뉴로»).
 * 화면 틀은 SRS 현황(`/admin/math-srs`)과 같다. 탭 · 지점은 주소로 다시 연다(`?tab=` · `&branchId=`).
 * 머리의 «기출분석 관리» 링크는 아직 켜지 않는다 — 기출분석을 여는 날 리드가 켠다(`showExamAnalysis`).
 */
export default async function AdminExamAnalysisPage({
  searchParams = Promise.resolve({}),
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
} = {}) {
  const account = await getAccountAccess();
  if (!account) redirect("/login?callbackUrl=%2Fadmin%2Fexam-analysis");
  if (account.approvalStatus !== "approved") redirect("/approval-pending");
  if (!account.isSuperAdmin) redirect("/");
  const query = await searchParams;
  const tab = adminTabOf(typeof query.tab === "string" ? query.tab : null);
  const branchId =
    typeof query.branchId === "string" && UUID.test(query.branchId)
      ? query.branchId
      : null;

  return (
    <div className={`${adminStyles.shell} ${styles.page}`}>
      <AdminHeader
        identity={{ name: account.name, email: account.email }}
        active="examAnalysis"
      />
      <main className={styles.main}>
        <header className={styles.head}>
          <h1>기출분석 관리</h1>
          <p>레퍼런스 승인 · 피드백 학습 · 난이도 보정 · 강사 사용 현황</p>
        </header>
        <AnalysisAdmin initialTab={tab} initialBranchId={branchId} />
      </main>
    </div>
  );
}
