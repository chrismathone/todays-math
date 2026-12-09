// 출처: mathlab `src/lib/exam-analysis/data/english/levelStrategies.ts` — 오늘 영어 «기출분석» 3단계(2026-12-08)로 글자 그대로 옮겼다(원장님 «그대로 가져와서»).
// 상업 교재 이름 · 등급 문장도 원본 그대로다(원장님 지시). 고칠 일이 있으면 mathlab 원본과 같이 본다.
/**
 * 영어 수준별 학습 전략 데이터
 *
 * 하위권, 중위권, 상위권별 맞춤 학습 전략을 제공합니다.
 */
import type { LevelStrategy } from "@/lib/exam-analysis/data/curriculum/types";

export const ENGLISH_LEVEL_STRATEGIES: LevelStrategy[] = [
  {
    level: "하위권",
    targetGrade: "5~6등급",
    description: "기초 문법과 핵심 어휘 완성이 최우선",
    coreStrategies: [
      "중학 문법 총정리부터 시작 (be동사, 일반동사, 시제, 조동사)",
      "수능 필수 어휘 1000개 암기 목표",
      "짧은 지문(100~150단어)으로 독해 감각 익히기",
      "기출문제 중 쉬운 유형(주제, 제목, 요지)부터 연습",
    ],
    studyHours: "주 10시간 이상",
    recommendedBooks: ["문법의 끝 Start", "천일문 기본", "리딩튜터 기본"],
    keyPrinciple: "매일 꾸준히 — 하루 30분 문법 + 30분 어휘 + 30분 독해",
  },
  {
    level: "중위권",
    targetGrade: "3~4등급",
    description: "유형별 접근법 체득과 시간 관리 훈련",
    coreStrategies: [
      "수능 문제 유형별 풀이 전략 학습",
      "빈칸 추론 유형 집중 훈련 (단서 찾기 연습)",
      "순서/삽입 문제 논리적 흐름 파악 훈련",
      "어법 빈출 포인트 15개 완벽 정리",
    ],
    studyHours: "주 8시간 이상",
    recommendedBooks: ["수능특강 영어", "어법끝 5.0", "워드마스터 수능 2000"],
    keyPrinciple: "유형별 전략 체화 — 왜 틀렸는지 반드시 분석",
  },
  {
    level: "상위권",
    targetGrade: "1~2등급",
    description: "고난도 문항 정복과 실전 감각 완성",
    coreStrategies: [
      "킬러 문항(빈칸 33-34, 순서/삽입 36-37) 집중 훈련",
      "지문 속 논리 구조(역설, 인과, 대조) 빠르게 파악",
      "실전 시간 배분 훈련 (듣기 후 35분 내 독해 완료)",
      "오답 원인 정밀 분석 (어휘/구문/논리 중 어디가 문제인가)",
    ],
    studyHours: "주 6시간 이상 (양보다 질)",
    recommendedBooks: ["수능완성 영어", "킬러 독해", "마더텅 수능기출"],
    keyPrinciple:
      "실수 최소화 — 아는 문제 확실히 맞히고 킬러에서 1~2개 더 가져가기",
  },
];
