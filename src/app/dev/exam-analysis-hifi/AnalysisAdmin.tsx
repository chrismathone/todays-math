"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";

import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import Icon from "@/components/unified/WorkspaceIcon";
import lib from "@/components/unified/PrivateLibrary.module.css";
import tv from "@/components/unified/TeachingView.module.css";
import w from "@/components/unified/Workroom.module.css";

import { DIFF_COLORS, diffInk } from "./BasicAnalysis";
import a from "./AnalysisAdmin.module.css";
import { KST_OFFSET_MS } from "@/lib/kstDate";

/**
 * mathlab «분석 관리»(기출 분석 관리 — app/(teacher)/(account)/exam-analysis/admin/page.tsx)를 옮긴 시안.
 * 하위 탭 차례(레퍼런스 · 피드백/학습 · 난이도 보정 · 강사) · 절 차례 · 문구 · 계산식은 원본 그대로이고,
 * 색 · 면 · 글자만 오늘의수학 것이다(원장님 2026-12-07 «내부 스타일을 오늘 수학 스타일로»).
 * 과목 스위치는 없다(수학만). 최고관리자 화면을 보인다(난이도 보정 · 패턴 학습 실행 · 켜고 끄기).
 * ⚠️ 아무것도 저장 · 호출하지 않는다. 자료는 이 파일 안의 가상 값이고(강사 이름 · 숫자 모두 지어낸 것),
 * 고친 값은 이 화면 안에서만 바뀐다. 「새로고침」은 가상 서버 상태(아래 자료)로 되돌린다.
 * D-30: 원본의 «강사 행 눌러 활동 로그»는 행을 누르게 둘 수 없어 행 끝의 «활동 로그» 단추로 바꿨다.
 */

/* ───────────── 원본 상수 ───────────── */

/** 원본 constants — 수학 4영역 + 옛 키 호환 */
const QUESTION_TYPE_LABELS: Record<string, string> = {
  number: "수와 연산",
  change_relation: "변화와 관계",
  shape_measure: "도형과 측정",
  data_possibility: "자료와 가능성",
  algebra: "변화와 관계",
  function: "변화와 관계",
  geometry: "도형과 측정",
  statistics: "자료와 가능성",
};

const FEEDBACK_TYPE_LABELS: Record<string, string> = {
  wrong_topic: "단원오류",
  wrong_difficulty: "난이도오류",
  wrong_recognition: "인식오류",
  other: "기타",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "대기",
  resolved: "해결",
  dismissed: "무시",
};
/** 상태만 색을 가진다(뜻이 있다) — 유형은 분류라 색 없음 */
const STATUS_TONES: Record<string, string> = {
  pending: "warn",
  resolved: "ok",
  dismissed: "",
};

const ACTIVITY_LABELS: Record<string, string> = {
  analyze: "분석",
  commentary: "총평",
  article: "글 작성",
  copy: "복사",
};

/** 난이도 보정 탭의 유형 이름(원본 그대로 — 위 4영역 이름과 다른 옛 갈래다) */
const QTYPE_KO: Record<string, string> = {
  number: "수와 연산",
  algebra: "문자와 식",
  function: "함수",
  geometry: "기하",
  statistics: "확률과 통계",
  unknown: "미분류",
};

/* ───────────── 가상 자료 — 모두 지어낸 값 ───────────── */

type BankQuestion = {
  id: string;
  content: string;
  choices: string[] | null;
  answer: string;
  type: string;
};
type QuestionReference = {
  id: string;
  questionNumber: number | string | null;
  topic: string | null;
  confidence: number | null;
  aiComment: string | null;
  difficulty: string;
  questionType: string | null;
  grade: string | null;
  reviewStatus: "pending" | "approved" | "rejected";
  reviewNote: string | null;
  createdAt: string;
  examPaperTitle: string | null;
  bankQuestion: BankQuestion | null;
};
type ReferenceStats = { pending: number; approved: number; rejected: number };

const REFERENCE_STATS: ReferenceStats = {
  pending: 5,
  approved: 142,
  rejected: 9,
};

const REFERENCES: readonly QuestionReference[] = [
  {
    id: "r1",
    questionNumber: 7,
    topic: "중1 > 문자와 식 > 일차방정식의 풀이",
    confidence: 0.92,
    aiComment:
      "등식의 성질로 이항해 푸는 기본 유형입니다. 문제은행의 같은 유형과 계수만 다릅니다.",
    difficulty: "2",
    questionType: "change_relation",
    grade: "중1",
    reviewStatus: "pending",
    reviewNote: null,
    createdAt: "2026-12-06T10:20:00+09:00",
    examPaperTitle: "한빛중 2026 1학기 중간",
    bankQuestion: {
      id: "b1",
      content: "일차방정식 $3x-5=2x+4$ 의 해를 구하시오.",
      choices: null,
      answer: "9",
      type: "short_answer",
    },
  },
  {
    id: "r2",
    questionNumber: 12,
    topic: "중2 > 일차함수 > 일차함수의 그래프",
    confidence: 0.78,
    aiComment: "기울기와 y절편을 읽어 식을 세우는 유형으로 보입니다.",
    difficulty: "4",
    questionType: "change_relation",
    grade: "중2",
    reviewStatus: "pending",
    reviewNote: null,
    createdAt: "2026-12-05T16:02:00+09:00",
    examPaperTitle: "새봄중 2026 1학기 기말",
    bankQuestion: null,
  },
  {
    id: "r3",
    questionNumber: null,
    topic: null,
    confidence: null,
    aiComment: "문항 번호와 단원을 인식하지 못해 사람이 보고 정해야 합니다.",
    difficulty: "3",
    questionType: null,
    grade: null,
    reviewStatus: "pending",
    reviewNote: null,
    createdAt: "2026-12-05T09:40:00+09:00",
    examPaperTitle: null,
    bankQuestion: null,
  },
  {
    id: "r4",
    questionNumber: 9,
    topic: "중2 > 삼각형의 성질 > 삼각형의 내각",
    confidence: 0.55,
    aiComment: "그림 속 각도 표기가 일부 가려져 단원 판단이 흔들립니다.",
    difficulty: "2",
    questionType: "geometry",
    grade: "중2",
    reviewStatus: "pending",
    reviewNote: null,
    createdAt: "2026-12-04T14:11:00+09:00",
    examPaperTitle: "한빛중 2025 2학기 기말",
    bankQuestion: {
      id: "b4",
      content:
        "**[3점]** 삼각형 $ABC$ 에서 $\\angle A=50^\\circ$, $\\angle B=65^\\circ$ 일 때, $\\angle C$ 의 크기를 구하시오.",
      choices: null,
      answer: "65°",
      type: "short_answer",
    },
  },
  {
    id: "r5",
    questionNumber: 15,
    topic: "고1 > 이차방정식 > 판별식",
    confidence: 0.43,
    aiComment:
      "중근 조건을 판별식으로 바꾸는 단계가 서술형인지 확인이 필요합니다.",
    difficulty: "5",
    questionType: "algebra",
    grade: "고1",
    reviewStatus: "pending",
    reviewNote: null,
    createdAt: "2026-12-03T18:30:00+09:00",
    examPaperTitle: "푸른고 2026 1학기 중간",
    bankQuestion: {
      id: "b5",
      content:
        "이차방정식 $x^2-2kx+k+6=0$ 이 중근을 가질 때, 양수 $k$ 의 값을 구하시오.",
      choices: null,
      answer: "3",
      type: "short_answer",
    },
  },
];

type FeedbackItem = {
  id: string;
  examPaperId: string | null;
  questionNumber: number | string;
  feedbackType: string;
  comment: string | null;
  status: string;
  createdAt: string;
};

const FEEDBACKS: readonly FeedbackItem[] = [
  {
    id: "f1",
    examPaperId: "p1",
    questionNumber: 7,
    feedbackType: "wrong_topic",
    comment: "연립방정식 단원인데 일차방정식으로 분류돼 있습니다.",
    status: "pending",
    createdAt: "2026-12-06T11:00:00+09:00",
  },
  {
    id: "f2",
    examPaperId: "p1",
    questionNumber: 14,
    feedbackType: "wrong_difficulty",
    comment: "배점 4점인데 난이도가 너무 낮게 잡혔습니다.",
    status: "resolved",
    createdAt: "2026-12-05T17:20:00+09:00",
  },
  {
    id: "f3",
    examPaperId: "p2",
    questionNumber: 3,
    feedbackType: "wrong_recognition",
    comment: "보기 ④⑤가 잘려서 읽혔습니다.",
    status: "pending",
    createdAt: "2026-12-05T10:05:00+09:00",
  },
  {
    id: "f4",
    examPaperId: null,
    questionNumber: 21,
    feedbackType: "other",
    comment: null,
    status: "dismissed",
    createdAt: "2026-12-04T09:30:00+09:00",
  },
  {
    id: "f5",
    examPaperId: "p3",
    questionNumber: 9,
    feedbackType: "wrong_topic",
    comment: "도형 문항인데 함수로 분류됐습니다.",
    status: "resolved",
    createdAt: "2026-12-03T15:45:00+09:00",
  },
  {
    id: "f6",
    examPaperId: "p2",
    questionNumber: 18,
    feedbackType: "wrong_difficulty",
    comment: "2단계가 아니라 3단계로 보입니다.",
    status: "pending",
    createdAt: "2026-12-02T13:10:00+09:00",
  },
];

type LearnedPattern = {
  id: string;
  subject: string;
  patternType: string;
  description: string;
  confidence: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

const PATTERNS: readonly LearnedPattern[] = [
  {
    id: "lp1",
    subject: "MATH",
    patternType: "단원 매칭",
    description:
      "소단원 제목에 «활용»이 들어 있으면 일차방정식 활용 문항으로 분류되는 경우가 많습니다.",
    confidence: 0.91,
    isActive: true,
    createdAt: "2026-11-20T09:00:00+09:00",
    updatedAt: "2026-12-04T09:00:00+09:00",
  },
  {
    id: "lp2",
    subject: "MATH",
    patternType: "난이도 보정",
    description:
      "서술형 3점 이하 문항은 AI 가 한 단계 낮게 평가하는 경향이 있습니다.",
    confidence: 0.82,
    isActive: true,
    createdAt: "2026-11-20T09:00:00+09:00",
    updatedAt: "2026-12-04T09:00:00+09:00",
  },
  {
    id: "lp3",
    subject: "MATH",
    patternType: "도형 문항 인식",
    description:
      "그림이 들어간 도형 문항에서 조건 일부가 문항 번호로 잘못 읽힙니다.",
    confidence: 0.66,
    isActive: true,
    createdAt: "2026-11-27T09:00:00+09:00",
    updatedAt: "2026-12-01T09:00:00+09:00",
  },
  {
    id: "lp4",
    subject: "MATH",
    patternType: "보기 번호 인식",
    description:
      "보기가 두 줄로 나뉜 객관식에서 ④⑤번 보기가 빠지는 경우가 있습니다.",
    confidence: 0.48,
    isActive: false,
    createdAt: "2026-11-27T09:00:00+09:00",
    updatedAt: "2026-11-30T09:00:00+09:00",
  },
];

type CalibrationBucket = {
  key: string;
  questionType: string;
  aiLevel: number;
  sampleCount: number;
  meanDelta: number;
  consistent: boolean;
  applied: boolean;
};
/** 적용 = 표본 5건 이상 + 방향 일관성 70% 이상 + |평균 Δ| ≥ 0.5 (아래 안내 문구와 같은 규칙) */
const CALIBRATION = {
  totalCorrections: 214,
  totalAnalyzedQuestions: 3860,
  correctionRate: 0.0554,
  globalBias: 0.18,
  buckets: [
    {
      key: "number_2",
      questionType: "number",
      aiLevel: 2,
      sampleCount: 18,
      meanDelta: 0.6,
      consistent: true,
      applied: true,
    },
    {
      key: "number_3",
      questionType: "number",
      aiLevel: 3,
      sampleCount: 12,
      meanDelta: 0.3,
      consistent: true,
      applied: false,
    },
    {
      key: "algebra_3",
      questionType: "algebra",
      aiLevel: 3,
      sampleCount: 31,
      meanDelta: 0.9,
      consistent: true,
      applied: true,
    },
    {
      key: "algebra_4",
      questionType: "algebra",
      aiLevel: 4,
      sampleCount: 9,
      meanDelta: -0.7,
      consistent: true,
      applied: true,
    },
    {
      key: "function_3",
      questionType: "function",
      aiLevel: 3,
      sampleCount: 14,
      meanDelta: 0.4,
      consistent: true,
      applied: false,
    },
    {
      key: "function_4",
      questionType: "function",
      aiLevel: 4,
      sampleCount: 22,
      meanDelta: 0.6,
      consistent: true,
      applied: true,
    },
    {
      key: "geometry_4",
      questionType: "geometry",
      aiLevel: 4,
      sampleCount: 7,
      meanDelta: -0.3,
      consistent: false,
      applied: false,
    },
    {
      key: "geometry_5",
      questionType: "geometry",
      aiLevel: 5,
      sampleCount: 4,
      meanDelta: 1.0,
      consistent: true,
      applied: false,
    },
    {
      key: "statistics_2",
      questionType: "statistics",
      aiLevel: 2,
      sampleCount: 6,
      meanDelta: 0.5,
      consistent: false,
      applied: false,
    },
    {
      key: "unknown_3",
      questionType: "unknown",
      aiLevel: 3,
      sampleCount: 3,
      meanDelta: 0,
      consistent: false,
      applied: false,
    },
  ] as readonly CalibrationBucket[],
};

type ActivityType = "analyze" | "commentary" | "article" | "copy";
type ActivityEvent = {
  type: ActivityType;
  timestamp: string;
  examPaper: { id: string; title: string; schoolName: string | null } | null;
};
type TeacherUsageRow = {
  id: string;
  username: string;
  name: string;
  createdAt: string;
  stats: {
    analyzeCount: number;
    commentaryCount: number;
    articleCount: number;
    otherCount: number;
    totalActions: number;
    lastActivity: string | null;
  };
};

/** 「지금」은 고정값이다 — 값이 때마다 바뀌면 서버 · 브라우저 화면이 달라진다 */
const NOW = Date.parse("2026-12-07T09:00:00+09:00");

const PAPERS = [
  { id: "p1", title: "한빛중 2026 1학기 중간", schoolName: "한빛중" },
  { id: "p2", title: "새봄중 2026 1학기 기말", schoolName: "새봄중" },
  { id: "p3", title: "푸른고 2025 2학기 중간", schoolName: "푸른고" },
  { id: "p4", title: "한빛중 2025 2학기 기말", schoolName: "한빛중" },
  { id: "p5", title: "모의 시험지 2회", schoolName: null },
] as const;

/** [종류, 시각, 시험지 번호(-1 = 정보 없음)] — 시각 내림차순 */
type EventSeed = readonly [ActivityType, string, number];
const TEACHER_SEEDS: readonly {
  id: string;
  username: string;
  name: string;
  createdAt: string;
  events: readonly EventSeed[];
}[] = [
  {
    id: "t1",
    username: "teacher01",
    name: "김하늘",
    createdAt: "2026-03-02T09:00:00+09:00",
    events: [
      ["analyze", "2026-12-07T08:57:00+09:00", 0],
      ["commentary", "2026-12-07T08:41:00+09:00", 0],
      ["article", "2026-12-06T17:20:00+09:00", 1],
      ["analyze", "2026-12-06T15:05:00+09:00", 1],
      ["copy", "2026-12-05T11:10:00+09:00", 2],
      ["commentary", "2026-12-04T16:50:00+09:00", 2],
      ["analyze", "2026-12-04T16:30:00+09:00", 2],
      ["analyze", "2026-12-03T10:00:00+09:00", 3],
      ["copy", "2026-12-02T09:15:00+09:00", 3],
      ["analyze", "2026-11-30T13:40:00+09:00", 4],
    ],
  },
  {
    id: "t2",
    username: "teacher02",
    name: "박지훈",
    createdAt: "2026-03-02T09:00:00+09:00",
    events: [
      ["analyze", "2026-12-07T04:00:00+09:00", 1],
      ["commentary", "2026-12-06T19:12:00+09:00", 1],
      ["analyze", "2026-12-06T18:30:00+09:00", 3],
      ["analyze", "2026-12-01T14:20:00+09:00", 0],
    ],
  },
  {
    id: "t3",
    username: "teacher03",
    name: "이서윤",
    createdAt: "2026-05-18T09:00:00+09:00",
    events: [
      ["article", "2026-12-05T09:00:00+09:00", 2],
      ["analyze", "2026-12-05T08:20:00+09:00", -1],
      ["copy", "2026-11-28T11:00:00+09:00", 4],
    ],
  },
  {
    id: "t4",
    username: "teacher04",
    name: "최민재",
    createdAt: "2026-06-01T09:00:00+09:00",
    events: [["analyze", "2026-10-20T14:00:00+09:00", 3]],
  },
  {
    id: "t5",
    username: "teacher05",
    name: "정다은",
    createdAt: "2026-11-10T09:00:00+09:00",
    events: [],
  },
];

const eventsOf = (seed: readonly EventSeed[]): ActivityEvent[] =>
  seed.map(([type, timestamp, paper]) => ({
    type,
    timestamp,
    examPaper: paper < 0 ? null : PAPERS[paper],
  }));

const TEACHER_EVENTS: Record<string, ActivityEvent[]> = Object.fromEntries(
  TEACHER_SEEDS.map((t) => [t.id, eventsOf(t.events)]),
);

/** 표의 숫자는 아래 활동 로그를 센 값이다 — 표와 로그의 건수가 어긋나지 않게 */
function usageOf(events: readonly ActivityEvent[]): TeacherUsageRow["stats"] {
  const count = (t: ActivityType) => events.filter((e) => e.type === t).length;
  return {
    analyzeCount: count("analyze"),
    commentaryCount: count("commentary"),
    articleCount: count("article"),
    otherCount: count("copy"),
    totalActions: events.length,
    lastActivity: events[0]?.timestamp ?? null,
  };
}

const TEACHER_ROWS: readonly TeacherUsageRow[] = TEACHER_SEEDS.map((t) => ({
  id: t.id,
  username: t.username,
  name: t.name,
  createdAt: t.createdAt,
  stats: usageOf(TEACHER_EVENTS[t.id]),
}));

/* ───────────── 날짜 · 글 다듬기 — 시각 대로 한국 시간으로 ───────────── */

// «+9시간»은 `src/lib/kstDate.ts` 한 곳에만 적는다(`kstDate.test.ts` 가 지킨다).
const KST_MS = KST_OFFSET_MS;
const pad2 = (n: number) => String(n).padStart(2, "0");
function kst(iso: string) {
  const d = new Date(new Date(iso).getTime() + KST_MS);
  return {
    y: d.getUTCFullYear(),
    m: d.getUTCMonth() + 1,
    d: d.getUTCDate(),
    hh: d.getUTCHours(),
    mm: d.getUTCMinutes(),
  };
}
/** 원본 `toLocaleDateString('ko-KR')` — «2026. 12. 6.» */
function formatDate(iso: string): string {
  const t = kst(iso);
  return `${t.y}. ${t.m}. ${t.d}.`;
}
/** 원본 formatTimestamp — «26.12.07 08:57» */
function formatTimestamp(iso: string): string {
  const t = kst(iso);
  return `${String(t.y).slice(2)}.${pad2(t.m)}.${pad2(t.d)} ${pad2(t.hh)}:${pad2(t.mm)}`;
}
/** 원본 formatRelative — 기준 시각만 고정값 */
function formatRelative(iso: string | null): string {
  if (!iso) return "활동 없음";
  const date = new Date(iso);
  const diffMin = Math.floor((NOW - date.getTime()) / 60000);
  if (diffMin < 1) return "방금";
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}시간 전`;
  const diffD = Math.floor(diffH / 24);
  if (diffD < 30) return `${diffD}일 전`;
  return date.toISOString().slice(0, 10);
}

/* ───────────── 알림 — 원본의 toast ───────────── */

type Notify = (text: string, tone?: "ok" | "warn") => void;

function useNotice() {
  const [notice, setNotice] = useState<{
    text: string;
    tone: "ok" | "warn";
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback<Notify>((text, tone = "ok") => {
    if (timer.current) clearTimeout(timer.current);
    setNotice({ text, tone });
    timer.current = setTimeout(() => setNotice(null), 2600);
  }, []);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return [notice, notify] as const;
}

/* ───────────── 작은 부품 ───────────── */

/** 신뢰도 — 원본 4단(85 · 70 · 50). 숫자가 늘 같이 보인다 */
function ConfidenceBadge({ confidence }: { confidence: number }) {
  const pct = Math.round(confidence * 100);
  const tone =
    pct >= 85 ? "ok" : pct >= 70 ? "info" : pct >= 50 ? "warn" : "err";
  return (
    <span className={a.chip} data-tone={tone} aria-label={`신뢰도 ${pct}%`}>
      {pct}%
    </span>
  );
}

/** 옛 난이도 이름도 받는 원본 표 — 색은 코발트 밝기 계단(1~5) */
const LEGACY_LEVEL: Record<string, number> = {
  concept: 1,
  pattern: 2,
  reasoning: 4,
  creative: 5,
};
function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const lv = Number(difficulty) || LEGACY_LEVEL[difficulty];
  const color = DIFF_COLORS[lv as keyof typeof DIFF_COLORS] as
    string | undefined;
  return (
    <span
      className={a.chip}
      data-diff
      style={color ? { background: color, color: diffInk(lv) } : undefined}
    >
      Lv{difficulty}
    </span>
  );
}

function SectionHead({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className={a.sectionHead}>
      <h3>{title}</h3>
      {action}
    </div>
  );
}

function RefreshButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className={w.outlineButton} onClick={onClick}>
      새로고침
    </button>
  );
}

function Empty({ children, bare }: { children: string; bare?: boolean }) {
  return <p className={`${a.empty} ${bare ? a.bare : ""}`}>{children}</p>;
}

/* ══════════════════════════════════════
   레퍼런스 탭
   ══════════════════════════════════════ */

function ReferenceTab({ notify }: { notify: Notify }) {
  const [stats, setStats] = useState<ReferenceStats>(REFERENCE_STATS);
  const [references, setReferences] =
    useState<readonly QuestionReference[]>(REFERENCES);
  const [rejectNoteId, setRejectNoteId] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");

  const reload = () => {
    setStats(REFERENCE_STATS);
    setReferences(REFERENCES);
    setRejectNoteId(null);
    setRejectNote("");
  };
  const handleApprove = (id: string) => {
    setReferences((prev) => prev.filter((r) => r.id !== id));
    setStats((s) => ({
      ...s,
      pending: Math.max(0, s.pending - 1),
      approved: s.approved + 1,
    }));
    notify("승인되었습니다");
  };
  const handleReject = (id: string) => {
    if (!rejectNote.trim()) {
      notify("거부 사유를 입력하세요", "warn");
      return;
    }
    setReferences((prev) => prev.filter((r) => r.id !== id));
    setStats((s) => ({
      ...s,
      pending: Math.max(0, s.pending - 1),
      rejected: s.rejected + 1,
    }));
    notify("거부되었습니다");
    setRejectNoteId(null);
    setRejectNote("");
  };
  const cancelReject = () => {
    setRejectNoteId(null);
    setRejectNote("");
  };
  const onNoteKey = (e: KeyboardEvent<HTMLInputElement>, id: string) => {
    if (e.key === "Enter") handleReject(id);
    if (e.key === "Escape") cancelReject();
  };

  return (
    <div className={a.panel} data-tab="references">
      {/* 통계 카드 */}
      <dl className={a.stats} aria-label="검토 현황">
        <div className={a.stat}>
          <dt>대기</dt>
          <dd data-tone="warn">{stats.pending}</dd>
        </div>
        <div className={a.stat}>
          <dt>승인</dt>
          <dd data-tone="ok">{stats.approved}</dd>
        </div>
        <div className={a.stat}>
          <dt>거부</dt>
          <dd data-tone="err">{stats.rejected}</dd>
        </div>
      </dl>

      {/* 대기 중 레퍼런스 목록 */}
      <section aria-label="대기 중 레퍼런스">
        <SectionHead
          title={`대기 중 레퍼런스 (${references.length}건)`}
          action={<RefreshButton onClick={reload} />}
        />
        {references.length === 0 ? (
          <Empty>대기 중인 레퍼런스가 없습니다</Empty>
        ) : (
          <ul className={a.list}>
            {references.map((ref) => (
              <li key={ref.id} className={a.card}>
                <div className={a.refRow}>
                  <div className={a.refMain}>
                    <div className={a.refMeta}>
                      {ref.questionNumber != null && (
                        <b className={a.refNo}>{ref.questionNumber}번</b>
                      )}
                      {ref.confidence != null && (
                        <ConfidenceBadge confidence={ref.confidence} />
                      )}
                      <DifficultyBadge difficulty={ref.difficulty} />
                      {ref.questionType && (
                        <span className={a.chip}>
                          {QUESTION_TYPE_LABELS[ref.questionType] ??
                            ref.questionType}
                        </span>
                      )}
                    </div>

                    {ref.examPaperTitle && (
                      <p className={a.refPaper}>
                        {ref.examPaperTitle}
                        {ref.grade && (
                          <span className={a.faint}> · {ref.grade}</span>
                        )}
                      </p>
                    )}
                    {ref.topic && <p className={a.refTopic}>{ref.topic}</p>}
                    {ref.aiComment && (
                      <p className={a.refComment}>{ref.aiComment}</p>
                    )}

                    {ref.bankQuestion && (
                      <div className={a.bank}>
                        <p className={a.bankLabel}>문제은행 원문</p>
                        <p className={a.bankText}>
                          {ref.bankQuestion.content
                            .replace(/\$[^$]*\$/g, "□")
                            .replace(/[#*]/g, "")
                            .slice(0, 200)}
                        </p>
                        {ref.bankQuestion.answer && (
                          <p className={a.bankAnswer}>
                            정답: <b>{ref.bankQuestion.answer.slice(0, 50)}</b>
                          </p>
                        )}
                      </div>
                    )}

                    <p className={a.faint}>{formatDate(ref.createdAt)}</p>
                  </div>

                  <div className={a.refActions}>
                    {rejectNoteId === ref.id ? (
                      <>
                        <input
                          type="text"
                          className={a.noteInput}
                          aria-label="거부 사유"
                          placeholder="거부 사유"
                          value={rejectNote}
                          onChange={(e) => setRejectNote(e.target.value)}
                          onKeyDown={(e) => onNoteKey(e, ref.id)}
                        />
                        <button
                          type="button"
                          className={`${w.primaryButton} ${a.dangerFill}`}
                          onClick={() => handleReject(ref.id)}
                        >
                          확인
                        </button>
                        <button
                          type="button"
                          className={`${w.outlineButton} ${a.squareButton}`}
                          aria-label="거부 취소"
                          onClick={cancelReject}
                        >
                          <Icon name="close" size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={w.primaryButton}
                          onClick={() => handleApprove(ref.id)}
                        >
                          <Icon name="check" size={16} />
                          승인
                        </button>
                        <button
                          type="button"
                          className={`${w.outlineButton} ${a.dangerText}`}
                          onClick={() => {
                            setRejectNoteId(ref.id);
                            setRejectNote("");
                          }}
                        >
                          <Icon name="close" size={16} />
                          거부
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ══════════════════════════════════════
   피드백/학습 탭
   ══════════════════════════════════════ */

function FeedbackLearningTab({ notify }: { notify: Notify }) {
  const [feedbacks, setFeedbacks] =
    useState<readonly FeedbackItem[]>(FEEDBACKS);
  const [patterns, setPatterns] = useState<readonly LearnedPattern[]>(PATTERNS);

  const handleAnalyze = () => notify("패턴 학습이 완료되었습니다");
  const handleToggle = (pattern: LearnedPattern) =>
    setPatterns((prev) =>
      prev.map((p) =>
        p.id === pattern.id ? { ...p, isActive: !p.isActive } : p,
      ),
    );

  return (
    <div className={a.panel} data-tab="feedback">
      {/* 피드백 목록 */}
      <section aria-label="피드백 목록">
        <SectionHead
          title="피드백 목록"
          action={<RefreshButton onClick={() => setFeedbacks(FEEDBACKS)} />}
        />
        {feedbacks.length === 0 ? (
          <Empty>접수된 피드백이 없습니다</Empty>
        ) : (
          <div className={lib.library} style={{ padding: 0 }}>
            <div className={lib.board}>
              <table
                className={`${lib.table} ${a.table}`}
                aria-label="피드백 목록"
              >
                <colgroup>
                  <col className={a.colNo} />
                  <col className={a.colKind} />
                  <col className={a.colStatus} />
                  <col />
                  <col className={a.colDate} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">문항</th>
                    <th scope="col">유형</th>
                    <th scope="col">상태</th>
                    <th scope="col">코멘트</th>
                    <th scope="col" className={a.right}>
                      일시
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {feedbacks.map((fb) => (
                    <tr key={fb.id}>
                      <td className={a.strong}>{fb.questionNumber}번</td>
                      <td>
                        <span className={a.chip}>
                          {FEEDBACK_TYPE_LABELS[fb.feedbackType] ||
                            fb.feedbackType}
                        </span>
                      </td>
                      <td>
                        <span
                          className={a.chip}
                          data-tone={STATUS_TONES[fb.status] || undefined}
                        >
                          {STATUS_LABELS[fb.status] || fb.status}
                        </span>
                      </td>
                      <td className={a.ellipsis} title={fb.comment ?? ""}>
                        {fb.comment || "-"}
                      </td>
                      <td className={`${a.right} ${a.faint}`}>
                        {formatDate(fb.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 학습 패턴 */}
      <section aria-label="학습 패턴">
        <SectionHead
          title={`학습 패턴 (${patterns.length}개)`}
          action={
            <button
              type="button"
              className={w.primaryButton}
              onClick={handleAnalyze}
            >
              패턴 학습 실행
            </button>
          }
        />
        {patterns.length === 0 ? (
          <Empty>
            {'학습된 패턴이 없습니다. "패턴 학습 실행"을 클릭하세요.'}
          </Empty>
        ) : (
          <ul className={a.list}>
            {patterns.map((p) => (
              <li
                key={p.id}
                className={a.card}
                data-off={p.isActive ? undefined : true}
              >
                <div className={a.patternRow}>
                  <div className={a.patternMain}>
                    <div className={a.refMeta}>
                      <span className={a.patternType}>{p.patternType}</span>
                      <ConfidenceBadge confidence={p.confidence} />
                      {!p.isActive && <span className={a.chip}>비활성</span>}
                    </div>
                    <p className={a.refTopic}>{p.description}</p>
                    <p className={a.faint}>
                      {formatDate(p.updatedAt)} 업데이트
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={p.isActive}
                    aria-label={`${p.patternType} ${p.isActive ? "비활성화" : "활성화"}`}
                    title={p.isActive ? "비활성화" : "활성화"}
                    className={a.switchButton}
                    onClick={() => handleToggle(p)}
                  >
                    <span className={a.track} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ══════════════════════════════════════
   난이도 보정 탭 (최고관리자)
   ══════════════════════════════════════ */

function biasLabel(bias: number): { text: string; tone: string } {
  if (bias >= 0.5) return { text: "AI가 너무 낮게 평가", tone: "err" };
  if (bias >= 0.15) return { text: "AI가 다소 낮게 평가", tone: "warn" };
  if (bias <= -0.5) return { text: "AI가 너무 높게 평가", tone: "err" };
  if (bias <= -0.15) return { text: "AI가 다소 높게 평가", tone: "warn" };
  return { text: "체감과 거의 일치", tone: "ok" };
}

function CalibrationTab({ notify }: { notify: Notify }) {
  const stats = CALIBRATION;
  const [recomputing, setRecomputing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const recompute = () => {
    setRecomputing(true);
    timer.current = setTimeout(() => {
      setRecomputing(false);
      const applied = stats.buckets.filter((b) => b.applied).length;
      notify(`편향 측정 갱신 완료 (버킷 ${applied}개)`);
    }, 700);
  };
  const bl = biasLabel(stats.globalBias);

  return (
    <div className={a.panel} data-tab="calibration">
      {/* 안내 + 재계산 */}
      <div className={a.guide}>
        <p>
          선생님 교정은 <strong>해당 시험 분석에 즉시 반영</strong>됩니다. 누적
          교정은 AI 난이도 품질을 <strong>측정하는 벤치마크</strong>로만 쓰이며,
          새 분석에 자동 반영되지 않습니다.
        </p>
        <button
          type="button"
          className={w.primaryButton}
          onClick={recompute}
          disabled={recomputing}
        >
          편향 측정 갱신
        </button>
      </div>

      {/* KPI 카드 */}
      <dl className={a.kpis} aria-label="보정 요약">
        <div className={a.stat}>
          <dt>전역 편향</dt>
          <dd>
            {stats.globalBias >= 0 ? "+" : ""}
            {stats.globalBias.toFixed(2)}
          </dd>
          <dd className={a.kpiNote} data-tone={bl.tone}>
            {bl.text}
          </dd>
        </div>
        <div className={a.stat}>
          <dt>교정 표본</dt>
          <dd>{stats.totalCorrections.toLocaleString("ko-KR")}</dd>
          <dd className={a.kpiNote}>
            교정 비율 {(stats.correctionRate * 100).toFixed(1)}%
          </dd>
        </div>
        <div className={a.stat}>
          <dt>분석 문항</dt>
          <dd>{stats.totalAnalyzedQuestions.toLocaleString("ko-KR")}</dd>
          <dd className={a.kpiNote}>누적 분석 기준</dd>
        </div>
      </dl>

      {/* 버킷별 보정 */}
      <section aria-label="버킷별 편향">
        <SectionHead title="유형 × AI난이도 버킷별 편향(측정)" />
        {stats.buckets.length === 0 ? (
          <Empty>
            아직 교정 데이터가 없습니다. 분석본의 문항 난이도를 교정하면 측정이
            시작됩니다.
          </Empty>
        ) : (
          <div className={lib.library} style={{ padding: 0 }}>
            <div className={lib.board}>
              <table
                className={`${lib.table} ${a.table}`}
                aria-label="버킷별 편향"
              >
                <colgroup>
                  <col />
                  <col className={a.colNum} />
                  <col className={a.colNum} />
                  <col className={a.colWide} />
                  <col className={a.colNum} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">버킷 (유형 · AI난이도)</th>
                    <th scope="col" className={a.center}>
                      표본
                    </th>
                    <th scope="col" className={a.center}>
                      평균 Δ
                    </th>
                    <th scope="col" className={a.center}>
                      방향일관
                    </th>
                    <th scope="col" className={a.center}>
                      적용
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.buckets.map((b) => (
                    <tr key={b.key}>
                      <td>
                        {QTYPE_KO[b.questionType] || b.questionType} ·{" "}
                        {b.aiLevel}
                      </td>
                      <td className={`${a.center} ${a.numeric}`}>
                        {b.sampleCount}
                      </td>
                      <td
                        className={`${a.center} ${a.numeric} ${a.strong}`}
                        data-zero={b.meanDelta === 0 ? true : undefined}
                      >
                        {b.meanDelta >= 0 ? "+" : ""}
                        {b.meanDelta.toFixed(1)}
                      </td>
                      <td className={a.center}>
                        <span
                          aria-label={b.consistent ? "일관" : "일관하지 않음"}
                        >
                          {b.consistent ? "✓" : "–"}
                        </span>
                      </td>
                      <td className={a.center}>
                        {b.applied ? (
                          <span className={a.chip} data-tone="ok">
                            적용
                          </span>
                        ) : (
                          <span className={a.faint}>대기</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <p className={`${a.faint} ${a.note}`}>
          표본 5건 이상 + 방향 일관성 70% 이상 + |평균 Δ| ≥ 0.5 인 버킷만 자동
          적용됩니다(과보정 방지).
        </p>
      </section>
    </div>
  );
}

/* ══════════════════════════════════════
   강사 탭 — 명단 + 이름 고치기 + 사용 현황 + 활동 로그 창
   ══════════════════════════════════════ */

type TeacherRef = { id: string; name: string; username: string };

/** 원본 TeacherActivityLogModal — 긴 목록 창은 공용 고르기 창 틀(PickerDialog)에 얹는다 */
function TeacherActivityLog({
  teacher,
  onClose,
  returnFocus,
}: {
  teacher: TeacherRef;
  onClose: () => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
}) {
  const events = TEACHER_EVENTS[teacher.id] ?? [];
  return (
    <PickerDialog
      title={`${teacher.name} 활동 로그`}
      titleAside={
        <span className={`${a.mono} ${a.titleAside}`}>{teacher.username}</span>
      }
      size="fit"
      onClose={onClose}
      returnFocus={returnFocus}
      footer={
        <>
          <span>총 {events.length}건 (최대 500건)</span>
          <span className={a.footRight}>분석 · 총평 · 글 작성 · 복사 통합</span>
        </>
      }
    >
      {events.length === 0 ? (
        <Empty bare>활동 기록이 없습니다</Empty>
      ) : (
        <ol className={a.log}>
          {events.map((e, i) => (
            <li key={`${e.type}-${e.timestamp}-${i}`}>
              <span className={`${a.chip} ${a.logType}`}>
                {ACTIVITY_LABELS[e.type]}
              </span>
              <span className={a.mono}>{formatTimestamp(e.timestamp)}</span>
              <span className={a.logSchool}>
                {e.examPaper?.schoolName ?? "학교 미상"}
              </span>
              <span className={a.logTitle} title={e.examPaper?.title ?? ""}>
                {e.examPaper?.title ?? "(시험지 정보 없음)"}
              </span>
            </li>
          ))}
        </ol>
      )}
    </PickerDialog>
  );
}

function TeachersTab({ notify }: { notify: Notify }) {
  const [rows, setRows] = useState<readonly TeacherUsageRow[]>(TEACHER_ROWS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherRef | null>(
    null,
  );
  const opener = useRef<HTMLButtonElement | null>(null);

  const startEdit = (row: TeacherUsageRow) => {
    setEditingId(row.id);
    setEditName(row.name);
  };
  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };
  const saveEdit = (id: string) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      notify("이름을 입력하세요", "warn");
      return;
    }
    notify("이름이 저장되었습니다");
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, name: trimmed } : r)),
    );
    cancelEdit();
  };

  if (rows.length === 0) return <Empty>등록된 강사가 없습니다</Empty>;

  const count = (n: number) => (
    <span className={a.count} data-zero={n === 0 ? true : undefined}>
      {n}
    </span>
  );

  return (
    <div className={a.panel} data-tab="teachers">
      <div>
        <div className={a.sectionHead}>
          <p className={a.lead}>
            침산점 강사 {rows.length}명 · 분석/총평/글 작성 누적 통계
          </p>
          <RefreshButton
            onClick={() => {
              setRows(TEACHER_ROWS);
              cancelEdit();
            }}
          />
        </div>

        <div className={lib.library} style={{ padding: 0 }}>
          <div className={lib.board}>
            <div className={a.scroll}>
              <table
                className={`${lib.table} ${a.table} ${a.teacherTable}`}
                aria-label="강사 사용 현황"
              >
                <colgroup>
                  <col className={a.colId} />
                  <col />
                  <col className={a.colCount} />
                  <col className={a.colCount} />
                  <col className={a.colCount} />
                  <col className={a.colCount} />
                  <col className={a.colRecent} />
                  <col className={a.colLog} />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">아이디</th>
                    <th scope="col">이름 (분석자 표시)</th>
                    <th scope="col" className={a.center}>
                      분석
                    </th>
                    <th scope="col" className={a.center}>
                      총평
                    </th>
                    <th scope="col" className={a.center}>
                      블로그 글
                    </th>
                    <th scope="col" className={a.center}>
                      총 작업
                    </th>
                    <th scope="col">최근 활동</th>
                    <th scope="col">
                      <span className={a.sr}>활동 로그</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className={a.mono}>{row.username}</td>
                      <td>
                        {editingId === row.id ? (
                          <div className={a.nameCell}>
                            <input
                              type="text"
                              className={a.nameInput}
                              aria-label="이름 (분석자 표시)"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") saveEdit(row.id);
                                if (e.key === "Escape") cancelEdit();
                              }}
                            />
                            <button
                              type="button"
                              className={a.iconBtn}
                              aria-label="이름 저장"
                              title="저장"
                              onClick={() => saveEdit(row.id)}
                            >
                              <Icon name="check" size={16} />
                            </button>
                            <button
                              type="button"
                              className={a.iconBtn}
                              aria-label="이름 고치기 취소"
                              title="취소"
                              onClick={cancelEdit}
                            >
                              <Icon name="close" size={16} />
                            </button>
                          </div>
                        ) : (
                          <div className={a.nameCell}>
                            <span className={a.nameText}>{row.name}</span>
                            <button
                              type="button"
                              className={a.iconBtn}
                              aria-label={`${row.name} 이름 수정`}
                              title="이름 수정"
                              onClick={() => startEdit(row)}
                            >
                              <Icon name="pen" size={16} />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className={`${a.center} ${a.numeric}`}>
                        {count(row.stats.analyzeCount)}
                      </td>
                      <td className={`${a.center} ${a.numeric}`}>
                        {count(row.stats.commentaryCount)}
                      </td>
                      <td className={`${a.center} ${a.numeric}`}>
                        {count(row.stats.articleCount)}
                      </td>
                      <td className={`${a.center} ${a.numeric} ${a.strong}`}>
                        {row.stats.totalActions}
                      </td>
                      <td className={a.faint}>
                        {formatRelative(row.stats.lastActivity)}
                      </td>
                      <td className={a.right}>
                        <button
                          type="button"
                          className={`${w.outlineButton} ${a.logButton}`}
                          aria-label={`${row.name} 활동 로그 보기`}
                          onClick={(e) => {
                            opener.current = e.currentTarget;
                            setSelectedTeacher({
                              id: row.id,
                              name: row.name,
                              username: row.username,
                            });
                          }}
                        >
                          활동 로그
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <p className={`${a.faint} ${a.note}`}>
          활동 로그 단추를 누르면 시간순 활동 로그를 볼 수 있고, 이름 옆 펜
          단추로 분석자 표시 이름을 바꿀 수 있습니다.
        </p>
      </div>

      {selectedTeacher && (
        <TeacherActivityLog
          teacher={selectedTeacher}
          onClose={() => setSelectedTeacher(null)}
          returnFocus={opener}
        />
      )}
    </div>
  );
}

/* ══════════════════════════════════════
   분석 관리 — 하위 탭
   ══════════════════════════════════════ */

type AdminTabKey = "references" | "feedback" | "calibration" | "teachers";

/** 원본 ADMIN_TABS 차례 그대로 */
const ADMIN_TABS: readonly (readonly [AdminTabKey, string])[] = [
  ["references", "레퍼런스"],
  ["feedback", "피드백/학습"],
  ["calibration", "난이도 보정"],
  ["teachers", "강사"],
];

export function AnalysisAdmin() {
  const [tab, setTab] = useState<AdminTabKey>("references");
  const [notice, notify] = useNotice();
  const uid = useId();
  return (
    <div className={a.root}>
      <div
        role="tablist"
        aria-label="분석 관리"
        className={`${tv.tabs} ${a.tabs}`}
      >
        {ADMIN_TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`${uid}-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`${uid}-panel`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${uid}-panel`}
        aria-labelledby={`${uid}-tab-${tab}`}
        className={a.body}
      >
        {tab === "references" && <ReferenceTab notify={notify} />}
        {tab === "feedback" && <FeedbackLearningTab notify={notify} />}
        {tab === "calibration" && <CalibrationTab notify={notify} />}
        {tab === "teachers" && <TeachersTab notify={notify} />}
      </div>

      <p className={a.toast} role="status" data-tone={notice?.tone}>
        {notice?.text}
      </p>
    </div>
  );
}
