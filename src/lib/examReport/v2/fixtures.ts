import type { StudentExamReport } from "@/contracts/examReport.contract";
import {
  buildExamReportAnalysis,
  type AnalysisExam,
  type AnalysisInput,
} from "./analysis";
import { v2NoteFits } from "../v2Note";

/**
 * 시안 H1-a 와 같은 지어낸 예시(초4-2 꺾은선그래프 25문항 · 반 14명). 시험과 /dev 화면이 함께 쓴다.
 * 실제 학생 · 반의 기록이 아니다.
 */
const CHAPTER = "5. 꺾은선그래프";
const SECTIONS = {
  a: "꺾은선그래프 알아보기",
  b: "꺾은선그래프 내용 알아보기",
  c: "꺾은선그래프 그리기와 활용하기",
} as const;
// [번호, 소단원, 은행 난이도, 정오, 반 14명 중 맞힌 수]
const RAW: [number, keyof typeof SECTIONS, string, 0 | 1, number][] = [
  [1, "a", "기본", 1, 12],
  [2, "a", "연산", 1, 13],
  [3, "a", "기본", 1, 11],
  [4, "c", "기본", 0, 6],
  [5, "c", "기본", 1, 9],
  [6, "c", "기본", 1, 11],
  [7, "a", "응용", 1, 13],
  [8, "b", "응용", 0, 6],
  [9, "b", "응용", 1, 13],
  [10, "b", "응용", 1, 8],
  [11, "c", "응용", 1, 13],
  [12, "c", "응용", 1, 13],
  [13, "a", "기본", 1, 7],
  [14, "c", "기본", 1, 13],
  [15, "c", "응용", 1, 12],
  [16, "b", "심화하", 0, 6],
  [17, "a", "기본", 1, 10],
  [18, "b", "심화중", 1, 6],
  [19, "b", "심화중", 0, 5],
  [20, "b", "심화상", 0, 6],
  [21, "b", "심화하", 1, 7],
  [22, "b", "심화상", 0, 3],
  [23, "c", "심화중", 1, 7],
  [24, "a", "기본", 1, 11],
  [25, "b", "응용", 0, 11],
];
export const V2_FIXTURE_CLASS_SCORES = [
  48, 55, 58, 61, 63, 66, 68, 70, 72, 74, 76, 80, 82, 84,
];
const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const V2_FIXTURE_CURRENT: AnalysisExam = {
  date: "2026-12-02",
  title: "12월 월말평가",
  grade: "초4",
  semester: 2,
  absent: false,
  score100: 72,
  classAverage100: null,
  items: RAW.map(([no, s, difficulty, ok, classCorrect]) => ({
    no,
    problemId: uuid(no),
    difficulty,
    chapter: CHAPTER,
    section: SECTIONS[s],
    correct: ok === 1,
    classCorrect,
    classAnswered: 14,
  })),
};

/** 지난 월말평가 다섯 회 — 한 단원씩 · 난이도 셋 · 일부 소단원이 되풀이된다. */
function past(
  date: string,
  chapter: string,
  marks: { 기본: number; 응용: number; 심화: number },
  score100: number,
  classAverage100: number,
  wrongSection?: string,
): AnalysisExam {
  const items: AnalysisExam["items"] = [];
  let no = 1;
  for (const [difficulty, right] of Object.entries(marks))
    for (let i = 0; i < 5; i++, no++)
      items.push({
        no,
        problemId: uuid(100 + no),
        difficulty: difficulty === "심화" ? "심화중" : difficulty,
        chapter,
        section:
          wrongSection && i === 4 && difficulty === "응용"
            ? wrongSection
            : `${chapter} ${difficulty}`,
        correct: i < right,
        classCorrect: 8,
        classAnswered: 14,
      });
  return {
    date,
    title: `${Number(date.slice(5, 7))}월 월말평가`,
    grade: "초4",
    semester: Number(date.slice(5, 7)) >= 8 ? 2 : 1,
    absent: false,
    score100,
    classAverage100,
    items,
  };
}

export const V2_FIXTURE_PAST: AnalysisExam[] = [
  past(
    "2026-07-03",
    "6. 막대그래프",
    { 기본: 4, 응용: 3, 심화: 1 },
    58,
    62,
    SECTIONS.b,
  ),
  past(
    "2026-08-29",
    "1. 분수의 덧셈과 뺄셈",
    { 기본: 4, 응용: 3, 심화: 2 },
    64,
    66,
  ),
  past("2026-09-26", "2. 삼각형", { 기본: 4, 응용: 3, 심화: 2 }, 61, 63),
  past(
    "2026-10-31",
    "3. 소수의 덧셈과 뺄셈",
    { 기본: 5, 응용: 3, 심화: 2 },
    70,
    67,
  ),
  past(
    "2026-11-28",
    "4. 사각형",
    { 기본: 5, 응용: 4, 심화: 2 },
    76,
    69,
    SECTIONS.b,
  ),
];

export const V2_FIXTURE_SEMESTER = [
  "1. 분수의 덧셈과 뺄셈",
  "2. 삼각형",
  "3. 소수의 덧셈과 뺄셈",
  "4. 사각형",
  "5. 꺾은선그래프",
  "6. 다각형",
];

export const V2_FIXTURE_INPUT: AnalysisInput = {
  current: V2_FIXTURE_CURRENT,
  classScores100: V2_FIXTURE_CLASS_SCORES,
  past: V2_FIXTURE_PAST,
  semester: { label: "초4-2", chapters: V2_FIXTURE_SEMESTER },
};

/** 지면 시험 · /dev 화면용 — 분석이 실린 채점 완료 성적표 한 장(지어낸 예시). */
export function v2FixtureReport(
  input: AnalysisInput = V2_FIXTURE_INPUT,
  overrides: { name?: string; teacherNote?: string } = {},
): StudentExamReport {
  const items = [...input.current.items].sort((a, b) => a.no - b.no);
  const questions = items.map((q) => ({
    problemId: q.problemId,
    no: q.no,
    unitName: q.section,
    typeLabel: "개념",
    content: `(${q.no}번 문제 글 — 지어낸 예시) 어느 날 운동장의 기온을 두 시간마다 재어 꺾은선그래프로 나타냈습니다. 기온이 가장 많이 오른 때는 몇 시와 몇 시 사이입니까?`,
    answer: "오전 10시 ~ 낮 12시",
    solution:
      "선분이 가장 많이 기울어진 곳을 찾고, 두 점의 세로 눈금 차를 셉니다.",
    questionType: null,
    figureUrls: [],
    figureSvg: null,
    isCorrect: q.correct,
  }));
  const right = items.filter((q) => q.correct).length;
  return {
    publication: {
      id: uuid(9001),
      title: input.current.title,
      testDate: input.current.date,
    },
    testId: uuid(9002),
    classId: uuid(9003),
    className: "초4 가람반",
    student: { id: uuid(9004), name: overrides.name ?? "김하늘" },
    resultId: uuid(9005),
    takenAt: `${input.current.date}T06:00:00.000Z`,
    status: "graded",
    score: {
      value: right,
      maximum: items.length,
      unit: "questions",
      storedValue: right,
    },
    correctCount: right,
    questionCount: items.length,
    questions,
    wrongQuestions: questions.filter((q) => q.isCorrect === false),
    teacherNote:
      overrides.teacherNote ??
      "그래프에서 두 때의 값을 읽어 차이를 구하는 문제를 세 번 놓쳤어요. 세로 눈금 한 칸이 얼마인지 먼저 적고 읽어 보세요.",
    retries: [],
    analysis: buildExamReportAnalysis(input),
  };
}

/** 판정(`v2NoteFits`)이 허용하는 데까지 낱말을 더해 한마디 칸을 꼭 채운 글 — 지어낸 예시. */
export function fillV2Note(words: readonly string[]) {
  let note = "";
  for (let i = 0; ; i++) {
    const next = note ? `${note} ${words[i % words.length]}` : words[0];
    if (!v2NoteFits(next)) return note;
    note = next;
  }
}
/** 띄어쓰기 섞인 보통 문장으로 4줄을 채운 한마디. */
export const V2_FULL_NOTE = fillV2Note(
  "그래프에서 두 때의 값을 읽어 차이를 구하는 문제를 세 번 놓쳤어요. 세로 눈금 한 칸이 얼마인지 먼저 적고 읽어 보세요. 다음 시험 전까지 교재 42쪽의 연습 문제를 하루 두 문제씩 풀어 오면 좋겠습니다. 심화 문제는 끝까지 붙들고 생각한 흔적이 보여 반가웠어요. 풀이 과정을 한 줄씩 적는 습관을 이어 가면 실수가 줄어들 거예요. 12월에는 꺾은선그래프와 막대그래프를 견주어 보는 연습을 함께 하겠습니다. 집에서도 신문이나 뉴스의 그래프를 보면 눈금부터 읽어 보도록 도와주세요.".split(
    " ",
  ),
);
