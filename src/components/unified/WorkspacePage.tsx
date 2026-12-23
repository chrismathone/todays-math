import UnifiedWorkspace from "./UnifiedWorkspace";
import type { BankData } from "./types";
import type { SessionUser } from "@/lib/session";
import { getAccountAccess } from "@/lib/accountAccess";
import { assignedPrintEnabled } from "@/lib/concept-blank/scan/printGate";
import { fadingGate } from "@/lib/fading/enabled";
import { listeningPracticeEnabled } from "@/lib/listeningPilot";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";
import { WORKSPACE_PRODUCT_BOOT_SCRIPT } from "./workspaceProductBoot";
import type { ReasoningScope } from "@/lib/examStudy/reasoningScope";

/** Shared authenticated entry for the main page and existing /studio links. */
export default async function WorkspacePage({
  user,
  examReportTestId,
  examPracticeScope,
}: {
  user: SessionUser;
  examReportTestId?: string;
  examPracticeScope?: ReasoningScope;
}) {
  const account = await getAccountAccess();
  // Bank consumers load their metadata through the existing authenticated API.
  // Keep the shell independent of the shared bank's full question projection.
  const initialData: BankData = {
    problems: [],
    total: 0,
    page: 1,
    pageSize: 12,
    grades: [],
    chapters: [],
  };
  return (
    <>
      {/* 서버가 못 보는 주소 `#english…` 를 그리기 전에 읽어 영어 표지를 단다 — 새로고침에 수학이 비치지 않게(2026-12-08) */}
      <script
        dangerouslySetInnerHTML={{ __html: WORKSPACE_PRODUCT_BOOT_SCRIPT }}
      />
      <UnifiedWorkspace
        key={user.id}
        initialData={initialData}
        deferBankMetadata
        storageScope={user.id}
        assignedPrint={assignedPrintEnabled(user.id)}
        fadingGate={fadingGate()}
        listeningPractice={listeningPracticeEnabled()}
        readingTask={readingTaskEnabled()}
        examReportTestId={examReportTestId}
        examPracticeAllowed={
          account?.role === "director" && account.approvalStatus === "approved"
        }
        examPracticeScope={examPracticeScope}
        currentUser={{
          ...user,
          branchId: account?.branchId ?? null,
          isAdmin: account?.isAdmin ?? false,
          isSuperAdmin: account?.isSuperAdmin ?? false,
          canManageClasses: account?.menus.includes("teaching") ?? false,
        }}
        allowedMenus={
          account?.role === "reviewer" && !account.isAdmin
            ? []
            : (account?.menus ?? [])
        }
      />
    </>
  );
}
