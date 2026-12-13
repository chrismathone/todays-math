import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
import s from "./scan.module.css";
/**
 * 종이에 쓴 이름 — 교사에게만. `compact`(결과 화면): 맞으면 한 줄로 줄이고, 다르거나 · 동명이인 ·
 * 못 읽은 경우만 상자로 띄운다(원장님 2026-12-04 «상단 결과도 마찬가지», Codex 협의 B3).
 */
export function ScanWrittenName({
  view,
  compact = false,
}: {
  view: ScanSubmissionView;
  compact?: boolean;
}) {
  const name = view.writtenName;
  if (view.role !== "teacher") return null;
  if (view.studentLinkMethod === "assigned-qr")
    return (
      <p className={s.meta}>
        배정 QR · {view.student.name} · {view.student.className}
      </p>
    );
  if (!name)
    return compact ? null : <p className={s.meta}>이름: 아직 읽지 않음</p>;
  const methods = {
    "assigned-qr": "배정 QR",
    "name-exact": "이름으로 찾음",
    "teacher-picked": "교사가 고름",
    "teacher-selected": "촬영 전에 교사가 고름",
    "student-account": "학생 계정으로 제출",
  };
  const statuses = {
    read: "읽음",
    uncertain: "흐림",
    unreadable: "읽지 못함",
    blank: "이름 칸 비어 있음",
  };
  const exception =
    name.result === "mismatch" ||
    name.result === "ambiguous" ||
    name.status !== "read";
  if (compact && !exception)
    return (
      <p className={s.meta}>
        종이의 이름 {name.text} · {methods[name.method]}
      </p>
    );
  return (
    <div className={s.notice}>
      <p>
        종이의 이름: {name.text || statuses[name.status]} · 학생:{" "}
        {view.student.name} ({view.student.className})
      </p>
      <p className={s.meta}>
        {statuses[name.status]} · {methods[name.method]}
      </p>
      {name.result === "mismatch" ? (
        <p role="status">
          종이의 이름이 이 학생과 다릅니다.
          {name.method === "student-account"
            ? " 학생 계정으로 제출해 학생은 바뀌지 않습니다."
            : " 학생이 맞는지 확인해 주세요."}
        </p>
      ) : null}
      {name.result === "ambiguous" ? (
        <p>같은 이름의 학생이 여럿이라 교사가 고른 학생으로 정했습니다.</p>
      ) : null}
    </div>
  );
}
