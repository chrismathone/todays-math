/**
 * `/dev/english-reading-result-sheet` 의 지어낸 과제 — 반별 결과 지면이 그려야 하는 경우를 한 벌에 모은다.
 * 🔴 반 · 학생 · 과제 이름과 점수는 모두 지어낸 것이다. 문항 묶음은 시연용 세트를 제품의 얼리기로 뜬 것이다.
 */
import type {
  ReadingTarget,
  ReadingTaskDetail,
} from "@/components/english/reading-task/source";
import { ENGLISH_READING_DEFAULT_RULES } from "@/contracts/englishReading.contract";
import { freezeReadingTask } from "@/lib/english/reading/freeze";

import { READING_DEV_SETS } from "../english-reading/fixture";

export const RESULT_SHEET_SCENES = [
  ["mixed", "반 셋과 개별 배정"],
  ["nogoal", "목표 점수 없음"],
  ["high", "목표 90점"],
  ["full", "한 장에 꽉 찬 20명"],
  ["big", "한 반 55명"],
] as const;
export type ResultSheetScene = (typeof RESULT_SHEET_SCENES)[number][0];

const frozen = freezeReadingTask(
  READING_DEV_SETS,
  ENGLISH_READING_DEFAULT_RULES,
);
if (!frozen.ok) throw new Error(frozen.message);
const snapshot = frozen.snapshot;
const TOTAL = snapshot.sets.reduce((sum, set) => sum + set.questions.length, 0);

/** 차수 하나 — 맞은 수, [맞은 수, 판정 대기], 푸는 중이면 null */
type Try = number | [correct: number, pending: number] | null;
type Student = [name: string | null, tries?: Try[], removed?: "뺌"];

const AT = "2026-12-20T03:00:00.000Z";
let seq = 0;
const studentsOf = (
  classId: string | null,
  className: string | null,
  rows: readonly Student[],
): ReadingTarget[] =>
  rows.map(([name, tries = [], removed]) => ({
    studentId: `7c000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`,
    name,
    classId,
    className,
    extraAttempts: 0,
    revokedAt: removed ? AT : null,
    attempts: tries.map((entry, index) => {
      const [correct, pending] = Array.isArray(entry) ? entry : [entry, 0];
      const open = correct === null;
      return {
        ordinal: index + 1,
        startedAt: AT,
        submittedAt: open ? null : AT,
        score: open ? null : Math.round((correct / TOTAL) * 100),
        correct,
        pending: open ? null : pending,
        total: open ? null : TOTAL,
      };
    }),
  }));

/** 열네 명 — 상태마다 한 명 이상, 0점과 100점, 긴 이름, 이름을 못 읽는 학생, 뺀 학생 */
const FOURTEEN: Student[] = [
  ["강가람", [TOTAL]],
  ["고은솔", [3, 6]],
  [
    "김도담",
    [
      [1, 2],
      [3, 2],
    ],
  ],
  ["나윤빛"],
  ["노을찬", [0]],
  ["문가온", [[6, 1]]],
  ["박다솜", [2, 4, 7]],
  ["서해든", [2]],
  ["알렉산드라 빅토리아", [5, 6]],
  ["송이든", [null]],
  ["안초롱", [4, null]],
  ["유별하", [[3, 1], null]],
  [null, [7]],
  ["한바다", [[3, 1]], "뺌"],
];
const NAMES =
  "구슬아 권하람 금나리 남우리 도예솔 두리안 라온휘 류한결 마도현 민아름 배한울 백아린 사공준 신새벽 오늘찬 옥비단 윤슬기 임다운 정마루 조은별 차오름 초하늘 탁온유 편가을 하예나 한누리 허단비 황보름".split(
    " ",
  );
const TRIES: Try[][] = [
  [7],
  [4, 6],
  [[5, 1]],
  [],
  [3, 5, 6],
  [2, 3],
  [TOTAL],
  [6],
  [null],
  [
    [2, 2],
    [4, 1],
  ],
];
const manyStudents = (names: readonly string[]): Student[] =>
  names.map((name, index) => [name, TRIES[(index * 7) % TRIES.length]]);

const LONG_TITLE =
  "겨울방학 대비 외부 지문 과제 — 산속의 작은 개구리 · 도서관을 바꾼 사서 · 사라지는 시냇물 · 별을 세는 사람들 (중2 2학기 기말 대비 보충, 어법과 서술형 포함)";

export function resultSheetTask(scene: ResultSheetScene): ReadingTaskDetail {
  const mixed = [
    ...studentsOf("a", "중1 화목반", FOURTEEN),
    ...studentsOf("b", "중2 통합 심화반", manyStudents(NAMES)),
    // 아무도 안 낸 반
    ...studentsOf("c", "중3 토요반", [
      ["가온누리"],
      ["다솜찬"],
      ["마루한", [null]],
      ["보람솔"],
    ]),
    ...studentsOf(null, null, [
      ["남궁한빛", [5, 7]],
      ["크리스토퍼 알렉산더 존슨 주니어", [[4, 1]]],
    ]),
  ];
  return {
    id: "7d000000-0000-4000-8000-000000000001",
    revision: 1,
    title: scene === "mixed" ? LONG_TITLE : "3주차 지문 과제",
    startDate: "2026-12-14",
    endDate: scene === "nogoal" ? null : "2026-12-20",
    createdAt: AT,
    cancelledAt: null,
    releasedAt: null,
    rules: {
      ...ENGLISH_READING_DEFAULT_RULES,
      passMark: scene === "nogoal" ? null : scene === "high" ? 90 : 70,
    },
    snapshot,
    targets:
      scene === "big"
        ? studentsOf(
            "d",
            "침산중학교 2학년 화목토 내신 대비 특별 보충 수업 통합반",
            manyStudents([
              ...NAMES,
              ...NAMES.slice(0, 27).map((name) => `${name}솔`),
            ]),
          )
        : scene === "mixed"
          ? mixed
          : scene === "full"
            ? studentsOf(
                "b",
                "중2 통합 심화반",
                manyStudents(NAMES.slice(0, 20)),
              )
            : studentsOf("a", "중1 화목반", FOURTEEN),
  };
}
