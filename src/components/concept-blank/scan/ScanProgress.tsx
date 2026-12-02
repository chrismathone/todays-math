"use client";
import WorkProgress from "@/components/unified/WorkProgress";
import s from "./scan.module.css";

/**
 * 사진을 올리거나 읽고 채점하는 동안 화면 가운데에 뜨는 진행 표시(원장님 2026-12-02 «빙글빙글»).
 * 공용 `WorkProgress` 를 그대로 띄운다. 뒤 화면의 «다시 확인» · «멈춘 처리 다시 시작»은 계속 누를 수 있다.
 */
export function ScanProgress({
  label,
  detail,
  startedAt,
}: {
  label: string;
  detail?: string;
  startedAt?: number;
}) {
  return (
    <div className={s.progressLayer}>
      <WorkProgress
        className={s.progressCard}
        label={label}
        detail={detail}
        startedAt={startedAt}
      />
    </div>
  );
}

export const SCAN_JOB_DETAIL = "화면을 떠나도 계속됩니다.";

export function scanJobLabel(job: {
  kind: "read" | "grade";
  waiting?: boolean;
}) {
  return job.waiting
    ? "앞선 요청을 기다리는 중"
    : job.kind === "read"
      ? "사진에서 답을 읽는 중"
      : "답을 채점하는 중";
}
