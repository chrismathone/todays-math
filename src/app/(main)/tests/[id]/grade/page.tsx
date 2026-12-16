import { AppChrome } from "@/components/chrome/AppChrome";
import { GradeSheet } from "@/components/test/GradeSheet";
import { uuidSchema } from "@/contracts/common.contract";

/**
 * `/tests/{id}/grade` — **채점 입력**(A안: 표 = 학생 × 문항). D-134 트랙 1.
 *
 * 시험지 화면에서는 확정·인쇄 상태에 «채점»이 보인다.
 * 에이와 문항 진단은 최근 저장된 결과를 골라 오답 복습으로 연결한다.
 * 초안 시험지는 이 화면이 표 대신 서버 문구를 띄운다(`GradeSheet` · `lib/testResults/gradeSheet.ts`).
 */
export default async function TestGradePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ retryResult?: string | string[] }>;
}) {
  const [{ id }, { retryResult }] = await Promise.all([params, searchParams]);
  return (
    <AppChrome activeNav="problems" currentLabel="채점">
      <GradeSheet
        testId={id}
        retryResultId={uuidSchema.safeParse(retryResult).data}
      />
    </AppChrome>
  );
}
