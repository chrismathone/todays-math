/**
 * D-166 원본(전국 영어듣기능력평가)을 들이는 서버 스위치.
 *
 * 승인 기록(`LISTENING_SOURCE_APPROVAL_D166`)은 등록 화면이 붙이는 **범위 표지**다 — 누가 승인했다는 증거가 아니다.
 * 그래서 원장님이 권리 근거를 확인하시기 전에는 이 스위치가 꺼져 있고, 꺼져 있는 동안은 아무도 전국 원본을
 * 등록 · 저장 · 발행하지 못한다(검토 R5 · 2026-12-10). 값이 정확히 `on` 일 때만 켜진다 — 없으면 꺼짐.
 * 🔴 서버에서만 읽는다. 화면은 은행 응답의 `meta.nationalImport` 로 안다.
 */
export const LISTENING_NATIONAL_IMPORT_ENV =
  "ENGLISH_LISTENING_NATIONAL_IMPORT";

export function listeningNationalImportEnabled(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  return env[LISTENING_NATIONAL_IMPORT_ENV] === "on";
}

type Carrier = {
  source?: { kind?: unknown } | null;
  groups?: readonly {
    questions?: readonly { metadata?: { assessmentKind?: unknown } | null }[];
  }[];
};

/** 문서의 출처나 어느 문항의 메타가 전국 영어듣기능력평가인가 — 묶은 시험지로 옮겨 간 문항도 센다. */
export function carriesNationalListening(document: Carrier): boolean {
  return (
    document.source?.kind === "national_listening" ||
    (document.groups ?? []).some((group) =>
      (group.questions ?? []).some(
        (question) =>
          question.metadata?.assessmentKind === "national_listening",
      ),
    )
  );
}
