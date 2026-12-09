import type { ExamSubjectView } from "@/components/exam-analysis/examSubject";
import { ENGLISH_EXAM_API } from "@/components/exam-analysis/examAnalysisClient";
import type { UploadSubject } from "@/components/exam-analysis/UploadForm";
import {
  ENGLISH_ABILITY_DOMAIN_LABELS,
  ENGLISH_ABILITY_KEYS,
  ENGLISH_QUESTION_TYPE_LABELS,
  ENGLISH_TYPE_TO_STANDARD,
} from "@/lib/exam-analysis/english/constants";
import {
  getEnglishCoursesForGrade,
  getEnglishLessonScopeOptions,
  getEnglishTextbookById,
  getEnglishTextbooks,
} from "@/lib/exam-analysis/english/textbooks";

/**
 * 오늘 영어 «기출분석»(2026-12-08)의 과목 판 — 수학 화면 부품(`BasicAnalysis` · `UploadForm`)에 넘긴다.
 * 축 · 문구는 mathlab 영어 갈래 그대로(`english/AnalysisResultView` · `EssayAnalysisSection` · `ExamUploadForm`).
 * 색만 오늘 영어 — 강조색은 작업실 틀의 `--learn-accent`(장미색), 난이도 계단은 같은 짜임의 장미색 다섯 칸.
 */

const ACCENT = "var(--learn-accent)";

export const ENGLISH_SUBJECT_VIEW: ExamSubjectView = {
  subject: "ENGLISH",
  label: "영어",
  headDiffLabel: "시험 추정 난이도",
  // 1 → 5 짙어짐 · 3 · 4 · 5 칸 위 글자는 흰색(`diffInk` — 2.5 이상). 3단계가 기준색 #f43f5e
  diffColors: {
    1: "#fecdd3",
    2: "#fda4af",
    3: "#f43f5e",
    4: "#be123c",
    5: "#881337",
  },
  // 내신 다섯 유형 — 듣기는 문항이 듣기일 때만(mathlab `ENGLISH_NAESIN_TYPE_KEYS` · `ENGLISH_LISTENING_OPTION`)
  types: [
    { key: "grammar", label: "어법", color: ACCENT },
    { key: "vocabulary", label: "어휘", color: ACCENT },
    { key: "reading", label: "독해", color: ACCENT },
    { key: "writing", label: "서술·영작", color: ACCENT },
    { key: "communication", label: "의사소통", color: ACCENT },
  ],
  extraTypes: [{ key: "listening", label: "듣기", color: ACCENT }],
  // 영어 능력 다섯(en-v1.6.0 — 수능 영어 행동영역) · 키와 이름은 한 원천(`ENGLISH_ABILITY_KEYS` · `…_LABELS`). 방사형은 오각형
  abilities: ENGLISH_ABILITY_KEYS.map((key) => ({
    key,
    label: ENGLISH_ABILITY_DOMAIN_LABELS[key]!,
    color: ACCENT,
  })),
  typeKeyOf: (raw) => ENGLISH_TYPE_TO_STANDARD[raw] ?? raw,
  typeLabelOf: (raw) => ENGLISH_QUESTION_TYPE_LABELS[raw],
  // mathlab 영어 화면에는 변별 문항 절이 없다
  discrimination: false,
  essayAverageNote: "AI 추정·교사 판단",
  essayNote: (pct) =>
    `서술형 배점은 전체의 ${pct}%입니다. 실제 변별력은 학생 응답으로 확인해야 하며, 부분점수·감점은 문항별 채점 기준을 따릅니다.`,
  // mathlab 그대로 두 문장 — 둘째 문장은 아래 근거 분석표의 [확인·수정]을 가리킨다(계획 §6.4)
  estimateNote:
    "난이도는 AI 추정 또는 교사 판단입니다. 실제 오답률·변별력을 뜻하지 않습니다. 문항별 응답 통계가 있으면 아래 확인·수정에서 응답 집단과 출처를 함께 기록할 수 있습니다.",
  // 머리 한 줄 «객관식 N문항 · N점 / 서술형 N문항 · N점»(계획 §6.4)
  formatLine: true,
};

/** 시험지 올리기 — mathlab `ExamUploadForm` 영어 갈래(세부 과목 → 교과서 → 레슨) · 영어 파일명 약어 */
export const ENGLISH_UPLOAD: UploadSubject = {
  api: ENGLISH_EXAM_API,
  fileNames: {
    abbr: {
      영1: { category: "영어Ⅰ" },
      영2: { category: "영어Ⅱ" },
      공영1: { category: "공통영어1" },
      공영2: { category: "공통영어2" },
      영어: { category: "" },
      독작: { category: "영어 독해와 작문" },
      회화: { category: "실생활 영어 회화" },
    },
    display: { 영1: "영어Ⅰ", 영2: "영어Ⅱ", 영어: "영어" },
    fallback: "영어",
  },
  coursesFor: (grade) => getEnglishCoursesForGrade(grade),
  courseBlank: "선택",
  textbooks: {
    list: (grade, course) =>
      getEnglishTextbooks(grade, course).map((book) => ({
        id: book.id,
        displayName: book.displayName,
        lessonCount: book.lessons.length,
      })),
    name: (id) => getEnglishTextbookById(id)?.displayName,
    lessons: (id) => getEnglishLessonScopeOptions(id),
    blank: (grade, needsCourse) =>
      grade === "중3"
        ? "중3은 2027 적용 — 단원 미공고"
        : needsCourse
          ? "세부 과목을 먼저 선택"
          : "선택",
    hint: (grade) =>
      grade === "중3"
        ? null
        : "교과서를 고르면 해당 책의 Lesson/Unit을 출제범위로 선택할 수 있습니다. 문항 유형(어법·어휘·독해) 분류는 분석 시 자동으로 붙습니다.",
  },
};
