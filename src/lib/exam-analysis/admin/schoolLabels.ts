/**
 * 학교 관리 화면의 글 · 상수 — mathlab `admin/schools`. 브라우저에서도 읽는다(DB 를 끌고 오지 않는다).
 */

/** 원본 REGIONS — NEIS 시도 코드 */
export const SCHOOL_REGIONS = [
  { code: "B10", name: "서울" },
  { code: "C10", name: "부산" },
  { code: "D10", name: "대구" },
  { code: "E10", name: "인천" },
  { code: "F10", name: "광주" },
  { code: "G10", name: "대전" },
  { code: "H10", name: "울산" },
  { code: "I10", name: "세종" },
  { code: "J10", name: "경기" },
  { code: "K10", name: "강원" },
  { code: "M10", name: "충북" },
  { code: "N10", name: "충남" },
  { code: "P10", name: "전북" },
  { code: "Q10", name: "전남" },
  { code: "R10", name: "경북" },
  { code: "S10", name: "경남" },
  { code: "T10", name: "제주" },
] as const;

export const SCHOOL_TYPE_LABEL: Record<string, string> = {
  middle: "중학교",
  high: "고등학교",
  elementary: "초등학교",
};

/** 학구도 매칭 비율(%) */
export function zoneMatchPercent(stats: {
  zoneMatched: number;
  total: number;
}) {
  return stats.total > 0
    ? Math.round((stats.zoneMatched / stats.total) * 100)
    : 0;
}

/** 원본 STAGE_LABELS — 0 = 묶음 */
export function nearbyStageLabel(stage: number, centerDistrict: string | null) {
  const d = centerDistrict || "같은 구/군";
  return (
    {
      0: "그룹",
      1: `${d} 5km`,
      2: `${d} 10km`,
      3: "전체 5km",
      4: "전체 10km",
    }[stage] ?? ""
  );
}
