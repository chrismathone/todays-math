"use client";

import { usePathname } from "next/navigation";
import RouteRecovery from "@/components/ui/RouteRecovery";
import { ENGLISH_STUDENT_HOME } from "@/lib/englishStudentHome";

export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const pathname = usePathname();
  return (
    <RouteRecovery
      title="화면을 불러오지 못했습니다"
      description="잠시 후 다시 시도해 주세요. 문제가 계속되면 홈으로 돌아가 원하는 메뉴를 다시 열어 주세요."
      retry={retry}
      // 영어 화면의 오류는 영어 첫 화면으로 — 과목을 넘나들지 않는다(원장님 2026-12-24)
      homeHref={
        pathname?.startsWith("/learn/english")
          ? ENGLISH_STUDENT_HOME
          : pathname?.startsWith("/learn")
            ? "/learn"
            : "/"
      }
    />
  );
}
