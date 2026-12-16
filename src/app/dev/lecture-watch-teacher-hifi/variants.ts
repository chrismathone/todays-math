import {
  type Evidence,
  type Student,
} from "../lecture-watch-teacher-wire/fixture";

export const HIFI_VARIANTS = {
  "1": { name: "상태 칩", openStudent: "김서윤" },
  "2": { name: "후속 확인 우선", openStudent: "최유나" },
  "3": { name: "확인량 비교", openStudent: "박지호" },
  "4": { name: "영상 구간", openStudent: "최유나" },
  "5": { name: "시청 이력", openStudent: "조현우" },
} satisfies Record<string, { name: string; openStudent: Student }>;

export type HiFiVariant = keyof typeof HIFI_VARIANTS;
export const HIFI_KEYS = Object.keys(HIFI_VARIANTS) as HiFiVariant[];
export const HIFI_ROUTE = "/dev/lecture-watch-teacher-hifi";

type SegmentKind = "confirmed" | "unverified" | "unseen";
type Segment = {
  kind: SegmentKind;
  start: number;
  end: number;
};

export function lectureSegments({ current, lesson }: Evidence): Segment[] {
  if (!current) return [];
  // 시안 전용 구간 표본. 확인·미확인 길이를 Wire와 맞추고 위치는 검토용으로 배치한다.
  const first = current.unverified
    ? Math.floor(current.covered * 0.55)
    : current.covered;
  const skipEnd = first + current.unverified;
  const remainderEnd = current.covered + current.unverified;
  const runs: Segment[] = [
    { kind: "confirmed", start: 0, end: first },
    { kind: "unverified", start: first, end: skipEnd },
    { kind: "confirmed", start: skipEnd, end: remainderEnd },
    { kind: "unseen", start: remainderEnd, end: lesson.seconds },
  ];
  return runs.filter(({ start, end }) => end > start);
}
