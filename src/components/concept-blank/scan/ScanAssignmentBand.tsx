import type { ScanIssueView } from "@/contracts/conceptBlankScanApi.contract";
import s from "./scan.module.css";

/** 카메라를 켠 뒤에도 종이와 학생을 대조할 수 있게 현재 배정을 표시한다. */
export function ScanAssignmentBand({ issue }: { issue: ScanIssueView }) {
  const a = issue.assignment;
  if (!a) return null;
  const spare = a.kind === "spare";
  return (
    <div className={s.assignmentBand} data-spare={spare || undefined}>
      {!spare ? (
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <circle cx="16" cy="16" r="16" fill="currentColor" />
          <path
            d="m9 16 5 5 10-11"
            stroke="var(--learn-surface)"
            fill="none"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
      <div>
        <strong>
          {spare
            ? `여분 ${String(a.ordinal).padStart(2, "0")}`
            : issue.students[0]?.name}{" "}
          · {a.className}
        </strong>
        <small>
          {spare ? (
            issue.role === "teacher" ? (
              "첫 쪽 이름 읽기"
            ) : (
              "로그인한 학생으로 제출"
            )
          ) : (
            <>
              <span>배정 {String(a.ordinal).padStart(2, "0")}</span>
              {a.rosterOrdinal ? (
                <>
                  {" "}
                  · <span>명단 {String(a.rosterOrdinal).padStart(2, "0")}</span>
                </>
              ) : null}
              {" · "}이름 읽기 생략
            </>
          )}
        </small>
      </div>
      <b>{spare ? "여분 QR" : "배정 QR"}</b>
    </div>
  );
}

/** 첫 촬영과 추가 촬영 모두 실제 판독용 사본에 포함되는 정보를 알린다. */
export function ScanPhotoNotice({ kind }: { kind?: "assigned" | "spare" }) {
  return (
    <p className={s.meta}>
      {kind === "assigned"
        ? "이름·반·QR을 가린 답안 사본을 채점하려고 외부 AI(Claude)로 보냅니다."
        : kind === "spare"
          ? "반·QR을 가린 답안 사본을 외부 AI(Claude)로 보냅니다. 1쪽은 손글씨 이름 칸을 포함합니다."
          : "사진은 답과 이름을 읽고 채점하려고 외부 AI(Claude)로 보냅니다."}
    </p>
  );
}
