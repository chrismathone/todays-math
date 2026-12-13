import type { QuickCreateComponents } from "@/contracts/textbookQuickCreate.contract";

/** 교재 구성 — 1단계의 켜고 끄기와 2단계 «구성 확인»의 카드가 같은 이름을 쓴다. */
export const QUICK_CREATE_COMPONENT_LIST: {
  key: keyof QuickCreateComponents;
  label: string;
  hint: string;
}[] = [
  { key: "cover", label: "표지", hint: "학년·학기와 교재 제목" },
  { key: "learningGuide", label: "학습 안내", hint: "이 교재로 공부하는 순서" },
  { key: "learningPlan", label: "학습 계획", hint: "범위별 학습과 복습 기록" },
  {
    key: "questionLog",
    label: "질문 기록",
    hint: "궁금한 점과 틀린 이유 기록",
  },
  { key: "preparation", label: "준비 학습", hint: "시작 전 필요한 개념 확인" },
  { key: "unitIntro", label: "단원 도입", hint: "배울 내용과 준비할 개념" },
  {
    key: "dialogue",
    label: "개념 대화",
    hint: "선생님과 학생이 질문하며 배우기",
  },
  { key: "concepts", label: "개념 정리", hint: "정의·성질·예제 정리" },
  {
    key: "termRecall",
    label: "개념 질문",
    hint: "물음을 읽고 개념과 이유 쓰기",
  },
  {
    key: "clozeRecall",
    label: "빈칸 개념 암기",
    hint: "핵심어를 빈칸으로 연습",
  },
  {
    key: "sentenceRecall",
    label: "책 없이 답 쓰기",
    hint: "같은 물음을 책 없이 다시 확인하기",
  },
  {
    key: "workedExamples",
    label: "대표예제와 풀이",
    hint: "풀이를 읽고 같은 방법으로 연습하기",
  },
  {
    key: "practice",
    label: "유형·실전 문제",
    hint: "선택한 난이도의 문제 자동 배치",
  },
  { key: "written", label: "서술형", hint: "풀이 과정을 쓰는 문제" },
  {
    key: "errorCheck",
    label: "오류 점검",
    hint: "틀리기 쉬운 생각을 바로잡기",
  },
  { key: "review", label: "복습 문제", hint: "선택한 범위 다시 연습하기" },
  { key: "assessment", label: "단원 확인", hint: "배운 내용 확인하기" },
  { key: "rest", label: "쉬어가기", hint: "수학 삽화와 짧은 이야기" },
  { key: "tableOfContents", label: "목차", hint: "선택한 활동과 실제 쪽수" },
  {
    key: "dialogueCheck",
    label: "대화 읽기 확인",
    hint: "읽은 수업의 핵심을 짚기",
  },
  {
    key: "conceptStudy",
    label: "개념 학습",
    hint: "같은 개념표로 읽고 반복 확인",
  },
  {
    key: "conceptBlankTest",
    label: "자유 개념 백지",
    hint: "기억한 개념을 스스로 정리",
  },
  {
    key: "basicCheck",
    label: "개념 기초 확인",
    hint: "배운 개념을 짧은 문제로 확인",
  },
  {
    key: "explainActivity",
    label: "설명 활동",
    hint: "개념을 말하고 이유를 쓰기",
  },
  {
    key: "conceptMap",
    label: "단원 개념 확인 모음",
    hint: "같은 단원의 질문을 묶어서 확인",
  },
  { key: "reasoning", label: "추론 활동", hint: "근거와 판단 과정을 설명" },
  {
    key: "conceptIndex",
    label: "개념 색인",
    hint: "개념 이름으로 해당 쪽 찾기",
  },
  { key: "typeIndex", label: "유형 색인", hint: "수록한 문제 유형으로 찾기" },
];

const LABELS = new Map(
  QUICK_CREATE_COMPONENT_LIST.map(({ key, label }) => [key, label]),
);
/**
 * 구성 확인의 카드 이름. 개념 대화는 형태(대화형 · 강의형 · 개념서형)를 고르는 자리라 «개념 설명»이다(E안).
 */
export function reviewComponentName(key: keyof QuickCreateComponents): string {
  return key === "dialogue" ? "개념 설명" : (LABELS.get(key) ?? key);
}

/**
 * 형태 고르기의 강의형 · 개념서형을 여는 스위치. 형태 갈래(`textbook-formats` — 원고 · 조립 · 렌더)가 main 에 들어온 뒤
 * 리드가 `true` 로 바꾼다. 닫혀 있으면 대화형만 고를 수 있고, 만들기 요청에 형태 칸을 보내지 않는다.
 * 2026-12-13 켰다(원장님 «강의형/개념서형 스위치 켜») — 초3 ~ 중3 일곱 학년 원고가 세 형식 다 있다.
 */
export const TEXTBOOK_CONCEPT_FORMATS_OPEN: boolean = true;
export const QUICK_CREATE_CONCEPT_FORMATS = [
  { key: "dialogue", label: "대화형" },
  { key: "lecture", label: "강의형" },
  { key: "book", label: "개념서형" },
] as const;
export type QuickCreateConceptFormat =
  (typeof QUICK_CREATE_CONCEPT_FORMATS)[number]["key"];
