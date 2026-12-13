"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";

import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import Icon from "@/components/unified/WorkspaceIcon";
import w from "@/components/unified/Workroom.module.css";

import { uploadExamPaper } from "./examAnalysisClient";
import { PickField } from "./PickField";
import s from "./UploadForm.module.css";

/**
 * 시험지 올리기 — 시안 `/dev/exam-analysis-hifi/UploadForm.tsx`(mathlab `ExamUploadForm` 이식)를 옮겼다.
 * mathlab 은 «목록 옆 오른쪽 본문 자리에 인라인»(모달 아님 · max-w-xl · 가운데)으로 그린다. 같은 자리 · 같은 폭.
 * 차례 · 문구 · 검사 · 파일명 → 정보 자동 채움 규칙은 원본 그대로, 색 · 면 · 글자는 오늘의수학(--learn-*).
 * 과목 칸은 없다 — 과목은 화면이 정한다. 오늘 영어 «기출분석»(2026-12-08)은 영어 판(`UploadSubject`)을 넘긴다:
 * mathlab 영어 갈래의 세부 과목 → 교과서 → 레슨 출제범위 · 영어 파일명 약어. 영어 표는 영어 화면이 넘긴다(이 파일은 모른다).
 * 올리기: 서버가 지은 서명 주소로 비공개 저장소에 파일을 올리고 시험지를 만든 뒤, 그 시험지를 연다(mathlab 과 같다 —
 * 분석은 올린 시험지 화면이 열리며 바로 시작한다 — 원장님 2026-12-08 «업로드하면 바로 분석시작되게»). 크기 상한은 서버와 같다 — 파일 하나 20MB · 한 시험지 23MB(시안 50MB 에서 줄임).
 */

/* ───────────── 원본 상수 ───────────── */

const GRADE_OPTIONS = ["중1", "중2", "중3", "고1", "고2", "고3"] as const;

const CATEGORY_OPTIONS: Record<string, string[]> = {
  고1: ["공통수학1", "공통수학2"],
  고2: ["대수", "미적분I", "확률과 통계"],
  고3: ["미적분II", "기하"],
};

/** 파일명 규칙 — 과목 약어 → 세부 과목 · 제목에 쓰는 과목 이름 · 세부 과목으로 학년 짐작 */
export type UploadFileNameRules = {
  abbr: Record<string, { category: string }>;
  display: Record<string, string>;
  /** 약어가 없을 때 제목의 과목 이름 */
  fallback: string;
  gradeOfCategory?: (category: string) => string;
};

/**
 * 과목 판 — 수학이 기본(`MATH_UPLOAD`). 오늘 영어 «기출분석»은 영어 판을 넘긴다.
 * `textbooks` 가 있으면 출제범위는 교과서 → 레슨(mathlab 영어 갈래), 없으면 교육과정 단원(수학).
 */
export type UploadSubject = {
  /** 만들기 API 뿌리 — 없으면 수학 */
  api?: string;
  fileNames: UploadFileNameRules;
  /** 학년의 세부 과목 — 학년 자체 말고 과목이 있으면 고르기 칸을 세운다 */
  coursesFor: (grade: string) => readonly string[];
  /** 세부 과목 칸의 빈 값 이름(수학 «자동 감지» · 영어 «선택») */
  courseBlank: string;
  textbooks?: {
    list: (
      grade: string,
      course?: string,
    ) => readonly { id: string; displayName: string; lessonCount: number }[];
    name: (id: string) => string | undefined;
    lessons: (
      id: string,
    ) => readonly { value: string; label: string; hint?: string }[];
    /** 교과서 칸의 빈 값 이름 — 학년 · 세부 과목에 따라 */
    blank: (grade: string, needsCourse: boolean) => string;
    /** 교과서를 고르기 전의 알림 — 학년마다(없으면 그리지 않는다) */
    hint: (grade: string) => string | null;
  };
};

const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png", ".webp"];
/** 서버(`storage.ts` EXAM_FILE_MAX_BYTES · EXAM_FILES_MAX_TOTAL_BYTES · EXAM_FILES_MAX_COUNT)와 같은 값 */
const MAX_FILE_SIZE_MB = 20;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
const MAX_TOTAL_MB = 23;
const MAX_TOTAL_BYTES = MAX_TOTAL_MB * 1024 * 1024;
const MAX_FILES = 10;
const ALLOWED_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

/* ───────────── 파일명 → 정보 자동 파싱(원본 그대로 · 영어 항목만 뺌) ───────────── */

const SUBJECT_ABBR_MAP: Record<string, { category: string }> = {
  // 수학 (학기별)
  "중1-1": { category: "중1-1" },
  "중1-2": { category: "중1-2" },
  "중2-1": { category: "중2-1" },
  "중2-2": { category: "중2-2" },
  "중3-1": { category: "중3-1" },
  "중3-2": { category: "중3-2" },
  중1: { category: "" },
  중2: { category: "" },
  중3: { category: "" },
  공수1: { category: "공통수학1" },
  공수2: { category: "공통수학2" },
  대수: { category: "대수" },
  미적1: { category: "미적분I" },
  미적2: { category: "미적분II" },
  확통: { category: "확률과 통계" },
  기하: { category: "기하" },
  // 수학 일반
  수학: { category: "" },
  수1: { category: "" },
  수2: { category: "" },
  수상: { category: "" },
  수하: { category: "" },
};

interface ParsedMetadata {
  title: string;
  school: string;
  grade: string;
  category: string;
  examYear?: string; // 예: "2024"
  examSemester?: string; // "1" | "2"
  examCategory?: string; // "MIDTERM" | "FINAL" | "MOCK" | "OTHER"
}

const MATH_FILE_NAMES: UploadFileNameRules = {
  abbr: SUBJECT_ABBR_MAP,
  display: {
    수상: "수학(상)",
    수하: "수학(하)",
    수1: "수학Ⅰ",
    수2: "수학Ⅱ",
    확통: "확률과통계",
    기하: "기하",
    대수: "대수",
    공수1: "공통수학1",
    공수2: "공통수학2",
    미적1: "미적분I",
    미적2: "미적분II",
  },
  fallback: "수학",
  gradeOfCategory: (category) =>
    ["공통수학1", "공통수학2"].includes(category)
      ? "고1"
      : ["대수", "미적분I", "미적분II", "확률과 통계", "기하"].includes(
            category,
          )
        ? "고2"
        : "",
};

const MATH_UPLOAD: UploadSubject = {
  fileNames: MATH_FILE_NAMES,
  coursesFor: (grade) => CATEGORY_OPTIONS[grade] ?? [],
  courseBlank: "자동 감지",
};

const EXAM_TYPE_LABEL: Record<string, string> = {
  MIDTERM: "중간고사",
  FINAL: "기말고사",
  MOCK: "모의고사",
  OTHER: "",
};

/**
 * 전체 파일명에서 시험 메타 정보를 자유롭게 추출.
 * 다양한 표기를 지원:
 * - 2자리 연도: `24-1-중간`, `24년`, `24학년도`
 * - 4자리 연도: `2024-1-중간`, `2024년`, `2024 6월`
 * - 모의고사 월 표기: `2020-6`, `20206`, `2024년 9월`, `6월모평`
 * - 시험 종류 키워드: `중간/기말/모의/모평/모의평가`
 */
function extractExamMeta(text: string): {
  examYear?: string;
  examSemester?: string;
  examCategory?: string;
} {
  let examYear: string | undefined;
  let examSemester: string | undefined;
  let examCategory: string | undefined;

  // 1) 시험 종류 키워드 (긴 키워드 우선)
  if (/모의평가|모의고사|모평|모의/.test(text)) examCategory = "MOCK";
  else if (/중간고사|중간/.test(text)) examCategory = "MIDTERM";
  else if (/기말고사|기말/.test(text)) examCategory = "FINAL";

  // 2) 학기 직접 추출
  const semMatch = text.match(/([12])\s*학기/);
  if (semMatch) examSemester = semMatch[1];

  // 3) 4자리 연도 추출 (2018~2030)
  const year4Match = text.match(/(20[1-3]\d)/);
  if (year4Match) {
    const y = parseInt(year4Match[1], 10);
    if (y >= 2018 && y <= 2030) examYear = year4Match[1];
  }

  // 4) 모의고사인데 학기 미정이면 월에서 추정 (1~6월=1학기, 7~12월=2학기)
  if (examCategory === "MOCK" && !examSemester) {
    const monthExplicit = text.match(/(\d{1,2})\s*월/);
    if (monthExplicit) {
      const m = parseInt(monthExplicit[1], 10);
      if (m >= 1 && m <= 12) examSemester = m >= 7 ? "2" : "1";
    } else if (examYear) {
      // "2020-6", "20206", "2020_6" 형태 — 연도 직후 1~2자리 숫자
      const yearMonth = text.match(
        new RegExp(`${examYear}[\\s\\-_]?(\\d{1,2})(?!\\d)`),
      );
      if (yearMonth) {
        const m = parseInt(yearMonth[1], 10);
        if (m >= 1 && m <= 12) examSemester = m >= 7 ? "2" : "1";
      }
    }
  }

  // 5) 4자리 연도 못 찾았으면 2자리 연도 fallback
  if (!examYear) {
    const year2Patterns = [
      /(?:^|\D)(\d{2})\s*학년도/,
      /(?:^|\D)(\d{2})\s*년/,
      /(?:^|\D)(\d{2})[-\s_](\d)/, // 24-1, 24 1 형식
    ];
    for (const re of year2Patterns) {
      const m = text.match(re);
      if (m) {
        const yy = parseInt(m[1], 10);
        if (yy >= 18 && yy <= 30) {
          examYear = `20${m[1]}`;
          break;
        }
      }
    }
  }

  return { examYear, examSemester, examCategory };
}

function parseFilename(
  filename: string,
  rules: UploadFileNameRules = MATH_FILE_NAMES,
): ParsedMetadata | null {
  // macOS에서 자모가 분리된 파일명도 같은 한글로 읽는다. 원본 파일 이름은 유지한다.
  const nameWithoutExt = filename.normalize("NFC").replace(/\.[^/.]+$/, "");
  // (원본), (복사본), (SK), (1) 등 괄호 접미사 모두 제거
  const cleaned = nameWithoutExt.replace(/\s*\([^)]*\)\s*/g, " ").trim();

  // 패턴 1: [학교][학년][과목][시험정보] 형식
  const bracketPattern = /\[([^\]]+)\]/g;
  const matches = [...cleaned.matchAll(bracketPattern)];

  if (matches.length >= 3) {
    const parts = matches.map((m) => m[1]);

    // 학교명
    const school = parts[0];

    // 과목/카테고리
    const subjectAbbr = parts.length >= 4 ? parts[2] : "";
    const subjectInfo = rules.abbr[subjectAbbr];
    const category = subjectInfo?.category || "";

    // 학년 추출
    const gradeMatch = parts[1]?.match(/(\d)/);
    const gradeNum = gradeMatch ? gradeMatch[1] : "";
    const isMiddle = school.includes("중");
    let grade = "";
    if (gradeNum) {
      grade = isMiddle ? `중${gradeNum}` : `고${gradeNum}`;
    } else if (subjectInfo?.category && rules.gradeOfCategory) {
      grade = rules.gradeOfCategory(subjectInfo.category);
    }

    // 표시용 과목명
    const displaySubject =
      rules.display[subjectAbbr] || subjectAbbr || rules.fallback;
    const displayGrade = gradeNum ? `${gradeNum}학년` : parts[1];

    // 시험 정보 — 우선 전체 파일명에서 자유 추출 → strict 패턴은 덮어쓰기
    let examInfo = parts[3] || parts[2] || "";
    const metaFromAll = extractExamMeta(cleaned);
    let examYear: string | undefined = metaFromAll.examYear;
    let examSemester: string | undefined = metaFromAll.examSemester;
    let examCategory: string | undefined = metaFromAll.examCategory;

    // strict 패턴 (24-1-중간) 매치 시 우선 적용
    const examMatch = examInfo.match(/(\d{2})[-\s]*(\d)[-\s]*(중간|기말|모의)/);
    if (examMatch) {
      const year = `20${examMatch[1]}`;
      const semester = examMatch[2];
      const typeMap: Record<string, string> = {
        중간: "중간고사",
        기말: "기말고사",
        모의: "모의고사",
      };
      const enumMap: Record<string, string> = {
        중간: "MIDTERM",
        기말: "FINAL",
        모의: "MOCK",
      };
      examInfo = `${year}년 ${semester}학기 ${typeMap[examMatch[3]]}`;
      examYear = year;
      examSemester = semester;
      examCategory = enumMap[examMatch[3]];
    } else if (examYear || examSemester || examCategory) {
      // examMeta 결과로 표시용 examInfo 재조립
      const labelParts: string[] = [];
      if (examYear) labelParts.push(`${examYear}년`);
      if (examSemester) labelParts.push(`${examSemester}학기`);
      if (examCategory && EXAM_TYPE_LABEL[examCategory]) {
        labelParts.push(EXAM_TYPE_LABEL[examCategory]);
      }
      if (labelParts.length) examInfo = labelParts.join(" ");
    }

    return {
      title: `${school} ${displayGrade} ${displaySubject} ${examInfo}`
        .replace(/\s+/g, " ")
        .trim(),
      school,
      grade,
      category,
      examYear,
      examSemester,
      examCategory,
    };
  }

  // 패턴 2: 일반 파일명 — 학교명, 학년 키워드 탐색
  let school = "";
  let grade = "";

  // 학교명 추출 (XX중, XX고, XX여중, XX여고 등)
  const schoolMatch = cleaned.match(
    /([가-힯]{2,}(?:중|고|여중|여고|중학교|고등학교))/,
  );
  if (schoolMatch) school = schoolMatch[1];

  // 학년 추출
  const gradePatterns = [
    { re: /중\s*(\d)/, fmt: (m: RegExpMatchArray) => `중${m[1]}` },
    { re: /고\s*(\d)/, fmt: (m: RegExpMatchArray) => `고${m[1]}` },
    {
      re: /(\d)\s*학년/,
      fmt: (m: RegExpMatchArray) => {
        if (school.includes("중")) return `중${m[1]}`;
        if (school.includes("고")) return `고${m[1]}`;
        return ""; // 학교 단서 없으면 grade 추정 보류
      },
    },
  ];
  for (const { re, fmt } of gradePatterns) {
    const m = cleaned.match(re);
    if (m) {
      const g = fmt(m);
      if (g) {
        grade = g;
        break;
      }
    }
  }

  // 시험 메타 (전체 파일명 기반)
  const examMeta = extractExamMeta(cleaned);

  // 제목 생성
  const title = cleaned.replace(/[_-]/g, " ").replace(/\s+/g, " ").trim();

  // 어떤 정보든 하나라도 있으면 반환 (school·grade 없어도 examMeta 있으면 자동 채움)
  if (!school && !grade && !examMeta.examYear && !examMeta.examCategory)
    return null;

  return {
    title,
    school,
    grade,
    category: "",
    examYear: examMeta.examYear,
    examSemester: examMeta.examSemester,
    examCategory: examMeta.examCategory,
  };
}

/* ───────────── 출제범위 — mathlab `ExamScopeSelector`(수학 갈래)와 교육과정 단원표 ───────────── */

interface CurriculumUnit {
  name: string;
  subUnits?: CurriculumUnit[];
}

// 시안용 사본 — mathlab `lib/constants/curriculum.ts` 의 중학교 · 고등학교 표 그대로.
// prettier-ignore
const MIDDLE_SCHOOL_CURRICULUM: Record<string, CurriculumUnit[]> = {
  // ── 중1-1 ──
  '1학년 1학기': [
    { name: '소인수분해', subUnits: [{ name: '소인수분해' }, { name: '최대공약수와 최소공배수' }] },
    { name: '정수와 유리수', subUnits: [{ name: '정수와 유리수' }, { name: '정수와 유리수의 덧셈과 뺄셈' }, { name: '정수와 유리수의 곱셈과 나눗셈' }] },
    { name: '문자의 사용과 식', subUnits: [{ name: '문자의 사용과 식의 계산' }, { name: '일차식의 덧셈과 뺄셈' }] },
    { name: '일차방정식', subUnits: [{ name: '일차방정식의 풀이' }, { name: '일차방정식의 활용' }] },
    { name: '좌표와 그래프', subUnits: [{ name: '순서쌍과 좌표' }, { name: '그래프' }] },
    { name: '정비례와 반비례', subUnits: [{ name: '정비례' }, { name: '반비례' }] },
  ],
  // ── 중1-2 ──
  '1학년 2학기': [
    { name: '기본 도형', subUnits: [{ name: '점·선·면·각' }, { name: '위치 관계' }, { name: '평행선의 성질' }] },
    { name: '작도와 합동', subUnits: [{ name: '삼각형의 작도' }, { name: '삼각형의 합동' }] },
    { name: '평면도형', subUnits: [{ name: '다각형' }, { name: '원과 부채꼴' }] },
    { name: '입체도형', subUnits: [{ name: '다면체' }, { name: '회전체' }, { name: '입체도형의 겉넓이와 부피' }] },
    { name: '자료의 정리와 해석', subUnits: [{ name: '줄기와 잎 그림·도수분포표' }, { name: '히스토그램과 도수분포다각형' }, { name: '상대도수' }] },
  ],
  // ── 중2-1 ──
  '2학년 1학기': [
    { name: '유리수와 순환소수', subUnits: [{ name: '유리수와 순환소수' }] },
    { name: '식의 계산', subUnits: [{ name: '단항식의 계산' }, { name: '다항식의 계산' }] },
    { name: '일차부등식', subUnits: [{ name: '부등식의 성질' }, { name: '일차부등식의 풀이와 활용' }] },
    { name: '연립일차방정식', subUnits: [{ name: '연립일차방정식의 풀이' }, { name: '연립일차방정식의 활용' }] },
    { name: '일차함수', subUnits: [{ name: '일차함수와 그 그래프' }, { name: '일차함수와 일차방정식의 관계' }] },
  ],
  // ── 중2-2 ──
  '2학년 2학기': [
    { name: '삼각형의 성질', subUnits: [{ name: '이등변삼각형의 성질' }, { name: '직각삼각형의 합동' }, { name: '삼각형의 외심과 내심' }] },
    { name: '사각형의 성질', subUnits: [{ name: '평행사변형' }, { name: '여러 가지 사각형' }] },
    { name: '도형의 닮음', subUnits: [{ name: '도형의 닮음' }, { name: '평행선 사이의 선분의 길이의 비' }, { name: '삼각형의 무게중심' }] },
    { name: '피타고라스 정리', subUnits: [{ name: '피타고라스 정리' }] },
    { name: '확률', subUnits: [{ name: '경우의 수' }, { name: '확률의 뜻과 성질' }, { name: '확률의 계산' }] },
  ],
  // ── 중3-1 ──
  '3학년 1학기': [
    { name: '실수와 그 연산', subUnits: [{ name: '제곱근과 실수' }, { name: '근호를 포함한 식의 계산' }] },
    { name: '다항식의 곱셈과 인수분해', subUnits: [{ name: '다항식의 곱셈' }, { name: '다항식의 인수분해' }] },
    { name: '이차방정식', subUnits: [{ name: '이차방정식의 풀이' }, { name: '이차방정식의 활용' }] },
    { name: '이차함수', subUnits: [{ name: '이차함수와 그 그래프' }] },
  ],
  // ── 중3-2 ──
  '3학년 2학기': [
    { name: '삼각비', subUnits: [{ name: '삼각비' }, { name: '삼각비의 활용' }] },
    { name: '원의 성질', subUnits: [{ name: '원과 현' }, { name: '원과 접선' }, { name: '원주각' }] },
    { name: '통계', subUnits: [{ name: '대푯값과 산포도' }, { name: '상관관계' }] },
  ],
};

// prettier-ignore
const HIGH_SCHOOL_CURRICULUM: Record<string, CurriculumUnit[]> = {
  '공통수학1': [
    {
      name: '다항식',
      subUnits: [
        { name: '다항식의 연산', subUnits: [{ name: '다항식의 덧셈과 뺄셈' }, { name: '다항식의 곱셈과 나눗셈' }] },
        { name: '나머지정리', subUnits: [{ name: '항등식' }, { name: '나머지정리와 인수정리' }, { name: '조립제법' }] },
        { name: '인수분해', subUnits: [{ name: '인수분해' }] },
      ],
    },
    {
      name: '방정식과 부등식',
      subUnits: [
        { name: '복소수', subUnits: [{ name: '복소수' }, { name: '복소수의 연산' }] },
        { name: '이차방정식', subUnits: [{ name: '이차방정식의 판별식' }, { name: '이차방정식의 근과 계수의 관계' }] },
        { name: '이차방정식과 이차함수', subUnits: [{ name: '이차방정식과 이차함수의 관계' }, { name: '이차함수의 최대·최소' }] },
        { name: '여러 가지 방정식과 부등식', subUnits: [{ name: '삼차방정식과 사차방정식' }, { name: '연립이차방정식' }, { name: '연립일차부등식' }, { name: '이차부등식과 연립이차부등식' }] },
      ],
    },
    {
      name: '경우의 수',
      subUnits: [
        { name: '경우의 수', subUnits: [{ name: '합의 법칙과 곱의 법칙' }] },
        { name: '순열과 조합', subUnits: [{ name: '순열' }, { name: '조합' }] },
      ],
    },
    {
      name: '행렬',
      subUnits: [{ name: '행렬', subUnits: [{ name: '행렬과 그 연산' }] }],
    },
  ],
  '공통수학2': [
    {
      name: '도형의 방정식',
      subUnits: [
        { name: '평면좌표', subUnits: [{ name: '두 점 사이의 거리' }, { name: '선분의 내분점' }] },
        { name: '직선의 방정식', subUnits: [{ name: '직선의 방정식' }, { name: '두 직선의 위치 관계' }, { name: '점과 직선 사이의 거리' }] },
        { name: '원의 방정식', subUnits: [{ name: '원의 방정식' }, { name: '원과 직선의 위치 관계' }] },
        { name: '도형의 이동', subUnits: [{ name: '평행이동' }, { name: '대칭이동' }] },
      ],
    },
    {
      name: '집합과 명제',
      subUnits: [
        { name: '집합', subUnits: [{ name: '집합의 뜻과 표현' }, { name: '집합의 연산' }] },
        { name: '명제', subUnits: [{ name: '명제와 조건' }, { name: '명제 사이의 관계(역·대우)' }, { name: '충분조건과 필요조건' }, { name: '절대부등식' }] },
      ],
    },
    {
      name: '함수와 그래프',
      subUnits: [
        { name: '함수', subUnits: [{ name: '함수' }, { name: '합성함수와 역함수' }] },
        { name: '유리함수와 무리함수', subUnits: [{ name: '유리함수' }, { name: '무리함수' }] },
      ],
    },
  ],
  '대수': [
    {
      name: '지수함수와 로그함수',
      subUnits: [
        { name: '지수와 로그', subUnits: [{ name: '지수' }, { name: '로그' }] },
        { name: '지수함수와 로그함수', subUnits: [{ name: '지수함수' }, { name: '로그함수' }, { name: '지수함수와 로그함수의 활용' }] },
      ],
    },
    {
      name: '삼각함수',
      subUnits: [{ name: '삼각함수', subUnits: [{ name: '삼각함수' }, { name: '삼각함수의 그래프' }, { name: '삼각함수의 활용' }] }],
    },
    {
      name: '수열',
      subUnits: [
        { name: '등차수열과 등비수열', subUnits: [{ name: '등차수열' }, { name: '등비수열' }] },
        { name: '수열의 합', subUnits: [{ name: '합의 기호 시그마' }, { name: '여러 가지 수열의 합' }] },
        { name: '수학적 귀납법', subUnits: [{ name: '수학적 귀납법' }] },
      ],
    },
    {
      name: '수학적 모델링',
      subUnits: [{ name: '수학적 모델링', subUnits: [{ name: '수학적 모델링' }] }],
    },
  ],
  '미적분I': [
    {
      name: '함수의 극한과 연속',
      subUnits: [
        { name: '함수의 극한', subUnits: [{ name: '함수의 극한' }, { name: '함수의 극한에 대한 성질' }] },
        { name: '함수의 연속', subUnits: [{ name: '함수의 연속' }] },
      ],
    },
    {
      name: '미분',
      subUnits: [
        { name: '미분계수와 도함수', subUnits: [{ name: '미분계수' }, { name: '도함수' }] },
        { name: '도함수의 활용', subUnits: [{ name: '접선의 방정식' }, { name: '평균값 정리' }, { name: '함수의 증가와 감소·극대와 극소' }, { name: '함수의 그래프' }, { name: '방정식과 부등식에의 활용' }, { name: '속도와 가속도' }] },
      ],
    },
    {
      name: '적분',
      subUnits: [
        { name: '부정적분', subUnits: [{ name: '부정적분' }] },
        { name: '정적분', subUnits: [{ name: '정적분' }] },
        { name: '정적분의 활용', subUnits: [{ name: '넓이' }, { name: '속도와 거리' }] },
      ],
    },
  ],
  '확률과 통계': [
    {
      name: '경우의 수',
      subUnits: [
        { name: '경우의 수', subUnits: [{ name: '중복순열' }, { name: '중복조합' }] },
        { name: '이항정리', subUnits: [{ name: '이항정리' }] },
      ],
    },
    {
      name: '확률',
      subUnits: [
        { name: '확률의 뜻과 활용', subUnits: [{ name: '확률의 뜻' }, { name: '확률의 덧셈정리' }] },
        { name: '조건부확률', subUnits: [{ name: '조건부확률' }, { name: '사건의 독립과 종속' }] },
      ],
    },
    {
      name: '통계',
      subUnits: [
        { name: '확률분포', subUnits: [{ name: '확률변수와 확률분포' }, { name: '이산확률변수와 이항분포' }, { name: '연속확률변수와 정규분포' }] },
        { name: '통계적 추정', subUnits: [{ name: '모집단과 표본' }, { name: '모평균의 추정' }, { name: '모비율의 추정' }] },
      ],
    },
  ],
  '미적분II': [
    {
      name: '수열의 극한',
      subUnits: [{ name: '수열의 극한', subUnits: [{ name: '수열의 극한' }, { name: '급수' }] }],
    },
    {
      name: '미분법',
      subUnits: [
        { name: '여러 가지 함수의 미분', subUnits: [{ name: '지수함수와 로그함수의 미분' }, { name: '삼각함수의 미분' }] },
        { name: '여러 가지 미분법', subUnits: [{ name: '여러 가지 미분법' }, { name: '도함수의 활용' }] },
      ],
    },
    {
      name: '적분법',
      subUnits: [
        { name: '여러 가지 적분법', subUnits: [{ name: '여러 가지 적분법' }] },
        { name: '정적분의 활용', subUnits: [{ name: '정적분과 급수' }, { name: '넓이와 부피' }] },
      ],
    },
  ],
  '기하': [
    {
      name: '이차곡선',
      subUnits: [
        { name: '이차곡선', subUnits: [{ name: '포물선' }, { name: '타원' }, { name: '쌍곡선' }] },
        { name: '이차곡선과 직선', subUnits: [{ name: '이차곡선과 직선의 위치 관계' }, { name: '접선의 방정식' }] },
      ],
    },
    {
      name: '평면벡터',
      subUnits: [
        { name: '벡터의 연산', subUnits: [{ name: '벡터의 뜻과 연산' }] },
        { name: '평면벡터의 성분과 내적', subUnits: [{ name: '위치벡터' }, { name: '평면벡터의 성분' }, { name: '평면벡터의 내적' }, { name: '직선과 원의 방정식' }] },
      ],
    },
    {
      name: '공간도형과 공간좌표',
      subUnits: [
        { name: '공간도형', subUnits: [{ name: '직선과 평면의 위치 관계' }, { name: '정사영' }] },
        { name: '공간좌표', subUnits: [{ name: '점의 좌표' }, { name: '두 점 사이의 거리' }] },
      ],
    },
  ],
};

// 학년 → 교육과정 키 매핑
function getCurriculumKey(
  grade: string,
  category: string,
): { curriculum: Record<string, CurriculumUnit[]>; key: string } | null {
  if (grade.startsWith("중")) {
    const num = grade.replace("중", "");
    // 학기 자동 결정: category에 학기 정보가 있으면 사용, 없으면 1학기
    const semester = category?.includes("-2") ? "2학기" : "1학기";
    return {
      curriculum: MIDDLE_SCHOOL_CURRICULUM,
      key: `${num}학년 ${semester}`,
    };
  }

  if (grade.startsWith("고")) {
    // 고등은 과목명(category)으로 직접 매칭 — 정확 일치를 먼저, 그다음 부분 일치.
    const highKeys = Object.keys(HIGH_SCHOOL_CURRICULUM);
    let matchKey = category ? highKeys.find((k) => k === category) : undefined;
    if (!matchKey && category) {
      matchKey = highKeys.find((k) => category.includes(k));
    }
    if (matchKey) return { curriculum: HIGH_SCHOOL_CURRICULUM, key: matchKey };

    // category 미지정/불명 시에만 학년 기본값
    if (grade === "고1")
      return { curriculum: HIGH_SCHOOL_CURRICULUM, key: "공통수학1" };
    if (grade === "고2")
      return { curriculum: HIGH_SCHOOL_CURRICULUM, key: "대수" };
    if (grade === "고3")
      return { curriculum: HIGH_SCHOOL_CURRICULUM, key: "미적분II" };
  }

  return null;
}

// 모든 하위 토픽 이름을 평탄화
function flattenTopics(units: CurriculumUnit[]): string[] {
  const result: string[] = [];
  for (const u of units) {
    result.push(u.name);
    if (u.subUnits) result.push(...flattenTopics(u.subUnits));
  }
  return result;
}

/**
 * 출제범위 — 양식에는 고른 것 한 줄 + 단추 하나, 대단원 · 중단원 · 소단원 고르기는 공용 고르기 창 안(D-159).
 * 창 안의 짜임 · 문구는 mathlab `ExamScopeSelector` 그대로(전체선택 · 선택해제 · 대단원 접기 · 칩). 고르면 바로 걸린다.
 */
function ScopeField({
  grade,
  category,
  selectedTopics,
  onChange,
  disabled,
}: {
  grade: string;
  category: string;
  selectedTopics: string[];
  onChange: (topics: string[]) => void;
  disabled: boolean;
}) {
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const curriculumInfo = useMemo(
    () => getCurriculumKey(grade, category),
    [grade, category],
  );
  const units = useMemo(() => {
    if (!curriculumInfo) return [];
    return curriculumInfo.curriculum[curriculumInfo.key] || [];
  }, [curriculumInfo]);
  if (!units.length) return null;
  return (
    <div className={s.field}>
      <span className={s.label}>출제범위 (단원 선택)</span>
      <PickField
        label="출제범위"
        showLabel={false}
        block
        value={
          selectedTopics.length > 0
            ? `${selectedTopics.length}개 소단원 선택됨`
            : "고른 단원 없음"
        }
        opener={opener}
        disabled={disabled}
        onOpen={() => setOpen(true)}
      />
      {open && (
        <PickerDialog
          title="출제범위 고르기"
          onClose={() => setOpen(false)}
          returnFocus={opener}
        >
          <ScopeSelector
            units={units}
            selectedTopics={selectedTopics}
            onChange={onChange}
          />
        </PickerDialog>
      )}
    </div>
  );
}

function ScopeSelector({
  units,
  selectedTopics,
  onChange,
}: {
  units: CurriculumUnit[];
  selectedTopics: string[];
  onChange: (topics: string[]) => void;
}) {
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    new Set(),
  );
  const allTopics = useMemo(() => flattenTopics(units), [units]);

  const toggleChapter = (name: string) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const toggleTopic = (name: string) => {
    if (selectedTopics.includes(name)) {
      onChange(selectedTopics.filter((t) => t !== name));
    } else {
      onChange([...selectedTopics, name]);
    }
  };

  // 대단원별 선택 카운트
  const getChapterCount = (
    unit: CurriculumUnit,
  ): { selected: number; total: number } => {
    const topics = flattenTopics(unit.subUnits || []);
    return {
      selected: topics.filter((t) => selectedTopics.includes(t)).length,
      total: topics.length,
    };
  };

  return (
    <div className={s.scope} role="group" aria-label="출제범위 (단원 선택)">
      <div className={s.scopeHead}>
        <span className={s.scopeTools}>
          <button
            type="button"
            className={`${s.link} ${s.sm}`}
            onClick={() => onChange([...allTopics])}
          >
            전체선택
          </button>
          <button
            type="button"
            className={`${s.link} ${s.sm}`}
            data-quiet=""
            onClick={() => onChange([])}
          >
            선택해제
          </button>
        </span>
      </div>

      <div className={s.chapters}>
        {units.map((chapter) => {
          const { selected, total } = getChapterCount(chapter);
          const isExpanded = expandedChapters.has(chapter.name);
          const open = isExpanded || selected > 0;

          return (
            <div key={chapter.name} className={s.chapter}>
              {/* 대단원 헤더 */}
              <div className={s.chapterHead}>
                <button
                  type="button"
                  className={`${s.chapterToggle} ${s.sm}`}
                  aria-expanded={open}
                  onClick={() => toggleChapter(chapter.name)}
                >
                  <span className={s.chev} data-open={open ? "" : undefined}>
                    <Icon name="chevron" size={14} />
                  </span>
                  <span>{chapter.name}</span>
                </button>
                <span
                  className={s.count}
                  data-on={selected > 0 ? "" : undefined}
                >
                  {selected}/{total}
                </span>
                <button
                  type="button"
                  className={`${s.chapterAll} ${s.sm}`}
                  data-on={selected === total ? "" : undefined}
                  onClick={() => {
                    const chapterTopics = flattenTopics(chapter.subUnits || []);
                    if (selected === total) {
                      onChange(
                        selectedTopics.filter(
                          (t) => !chapterTopics.includes(t),
                        ),
                      );
                    } else {
                      const newTopics = new Set([
                        ...selectedTopics,
                        ...chapterTopics,
                      ]);
                      onChange(Array.from(newTopics));
                    }
                  }}
                >
                  {selected === total ? "해제" : "전체"}
                </button>
              </div>

              {/* 중단원 + 소단원 */}
              {open && chapter.subUnits && (
                <div className={s.sections}>
                  {chapter.subUnits.map((section) => {
                    const sectionTopics = section.subUnits
                      ? section.subUnits.map((x) => x.name)
                      : [section.name];
                    const sectionSelected = sectionTopics.filter((t) =>
                      selectedTopics.includes(t),
                    ).length;

                    return (
                      <div key={section.name}>
                        {/* 중단원 */}
                        <p className={s.sectionName}>
                          {section.name}
                          <span>
                            ({sectionSelected}/{sectionTopics.length})
                          </span>
                        </p>

                        {/* 소단원 토글 칩 */}
                        <div className={s.chips}>
                          {(section.subUnits || [{ name: section.name }]).map(
                            (topic) => {
                              const isSelected = selectedTopics.includes(
                                topic.name,
                              );
                              return (
                                <button
                                  key={topic.name}
                                  type="button"
                                  className={`${s.chip} ${s.sm}`}
                                  aria-pressed={isSelected}
                                  onClick={() => toggleTopic(topic.name)}
                                >
                                  {topic.name}
                                </button>
                              );
                            },
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedTopics.length > 0 && (
        <p className={s.picked}>{selectedTopics.length}개 소단원 선택됨</p>
      )}
    </div>
  );
}

/**
 * 출제범위 (레슨 선택) — 영어(mathlab `ExamScopeSelector` 영어 갈래). 양식에는 고른 것 한 줄 + 단추 하나,
 * 레슨 고르기는 공용 고르기 창 안(D-159). 창 안의 문구는 원본 그대로(전체선택 · 선택해제 · 책 이름 · 고른 수 · 레슨마다 문법 · 본문).
 */
function LessonField({
  bookName,
  lessons,
  selected,
  onChange,
  disabled,
}: {
  bookName: string;
  lessons: readonly { value: string; label: string; hint?: string }[];
  selected: string[];
  onChange: (values: string[]) => void;
  disabled: boolean;
}) {
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  if (!lessons.length) return null;
  const picked = lessons.filter((o) => selected.includes(o.value)).length;
  const toggle = (value: string) =>
    onChange(
      selected.includes(value)
        ? selected.filter((t) => t !== value)
        : [...selected, value],
    );
  return (
    <div className={s.field}>
      <span className={s.label}>출제범위 (레슨 선택)</span>
      <PickField
        label="출제범위"
        showLabel={false}
        block
        value={
          selected.length > 0
            ? `${selected.length}개 레슨 선택됨`
            : "고른 레슨 없음"
        }
        opener={opener}
        disabled={disabled}
        onOpen={() => setOpen(true)}
      />
      {open && (
        <PickerDialog
          title="출제범위 고르기"
          onClose={() => setOpen(false)}
          returnFocus={opener}
        >
          <div
            className={s.scope}
            role="group"
            aria-label="출제범위 (레슨 선택)"
          >
            <div className={s.scopeHead}>
              <span className={s.scopeTools}>
                <button
                  type="button"
                  className={`${s.link} ${s.sm}`}
                  onClick={() => onChange(lessons.map((o) => o.value))}
                >
                  전체선택
                </button>
                <button
                  type="button"
                  className={`${s.link} ${s.sm}`}
                  data-quiet=""
                  onClick={() => onChange([])}
                >
                  선택해제
                </button>
              </span>
            </div>
            <div className={s.chapter}>
              <div className={s.chapterHead}>
                <span className={s.bookName}>{bookName}</span>
                <span className={s.count} data-on={picked > 0 ? "" : undefined}>
                  {picked}/{lessons.length}
                </span>
              </div>
              <div className={s.lessons}>
                {lessons.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    className={`${s.chip} ${s.lesson} ${s.sm}`}
                    aria-pressed={selected.includes(o.value)}
                    onClick={() => toggle(o.value)}
                  >
                    <span>{o.label}</span>
                    {o.hint && <small>{o.hint}</small>}
                  </button>
                ))}
              </div>
            </div>
            {selected.length > 0 && (
              <p className={s.picked}>{selected.length}개 레슨 선택됨</p>
            )}
          </div>
        </PickerDialog>
      )}
    </div>
  );
}

/* ───────────── 시험지 올리기 ───────────── */

type Issue = "files" | "title" | "grade" | "total";

const ISSUE_TEXT: Record<Issue, string> = {
  files: "파일을 업로드하세요",
  title: "제목을 입력하세요",
  grade: "학년을 선택하세요",
  total: `한 시험지는 ${MAX_TOTAL_MB}MB 까지입니다. 파일을 줄여 주세요.`,
};
/** 넘겨받은 파일이 열 개를 넘을 때 — mathlab 서버 문장(`MAX_FILES_PER_REQUEST`) 그대로. 빼기 전에는 올리지 않는다. */
const COUNT_TEXT = `한 번에 최대 ${MAX_FILES}개 파일만 처리합니다`;

/** 형식 · 크기 검사 — 고르기 · 끌어 놓기 · 다른 화면이 넘긴 파일 모두(개수는 부르는 쪽이 본다) */
function checkFiles(newFiles: readonly File[]): {
  valid: File[];
  errors: string[];
} {
  const errors: string[] = [];
  const valid = newFiles.filter((f) => {
    const ext = "." + f.name.split(".").pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext) || !ALLOWED_TYPES.has(f.type)) {
      errors.push(`${f.name}: 허용되지 않는 형식`);
      return false;
    }
    if (f.size > MAX_FILE_SIZE_BYTES) {
      errors.push(
        `${f.name}: ${MAX_FILE_SIZE_MB}MB 초과 (PDF는 분할 업로드 권장)`,
      );
      return false;
    }
    return true;
  });
  return { valid, errors };
}

export function UploadForm({
  onDone,
  onCancel,
  initialFiles,
  subject = MATH_UPLOAD,
}: {
  /** 만든 시험지의 id */
  onDone: (id: string) => void;
  onCancel: () => void;
  /**
   * 문제 추출의 [기출분석 하기]가 넘긴 파일(검토서 §6 A안 · 원장님 2026-12-07) — 붙인 채 열고 첫 파일 이름에서 정보를 채운다
   * (고른 파일과 같은 규칙). 열 개를 넘어도 자르지 않는다 — 무엇을 뺄지는 선생님이 고르고, 그 전에는 올리지 않는다.
   * 분석은 지금처럼 선생님이 [업로드] 뒤 시험지 화면에서 시작한다. 처음 그릴 때만 읽는다.
   */
  initialFiles?: readonly File[];
  /** 과목 판 — 없으면 수학 */
  subject?: UploadSubject;
}) {
  const headId = useId();
  const [initial] = useState(() => {
    const { valid, errors } = checkFiles(initialFiles ?? []);
    return {
      files: valid,
      errors,
      parsed: valid[0] ? parseFilename(valid[0].name, subject.fileNames) : null,
    };
  });
  const [files, setFiles] = useState<File[]>(initial.files);
  const [title, setTitle] = useState(initial.parsed?.title ?? "");
  const [grade, setGrade] = useState(initial.parsed?.grade ?? "");
  const [category, setCategory] = useState(initial.parsed?.category ?? "");
  const [schoolName, setSchoolName] = useState(initial.parsed?.school ?? "");
  const [examYear, setExamYear] = useState(initial.parsed?.examYear ?? ""); // "2024"
  const [examSemester, setExamSemester] = useState(
    initial.parsed?.examSemester ?? "",
  ); // "1" | "2"
  const [examCategory, setExamCategory] = useState(
    initial.parsed?.examCategory ?? "",
  ); // MIDTERM | FINAL | MOCK | OTHER
  const [examScope, setExamScope] = useState<string[]>([]);
  // 영어 — 교과서(mathlab 영어 갈래). 수학은 쓰지 않는다
  const [textbookId, setTextbookId] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [autoFilled, setAutoFilled] = useState(initial.parsed !== null);
  // 원본은 토스트 — 시안은 자리에 글로 둔다. 파일 거절은 올린 자리 밑에, 제출 검사는 단추 위에.
  const [fileErrors, setFileErrors] = useState<string[]>(initial.errors);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  // 올리는 중 — 보낸 파일 · 정보가 화면에서도 그대로 있게 양식을 잠근다(D-30 · 실패하면 다시 풀린다)
  const locked = busy !== null;

  // 파일명에서 메타데이터 자동 채움
  const autoFillFromFilename = (filename: string) => {
    const parsed = parseFilename(filename, subject.fileNames);
    if (!parsed) return;

    if (!title) setTitle(parsed.title);
    if (parsed.school) setSchoolName(parsed.school);
    if (parsed.grade) setGrade(parsed.grade);
    if (parsed.category) setCategory(parsed.category);
    if (parsed.examYear) setExamYear(parsed.examYear);
    if (parsed.examSemester) setExamSemester(parsed.examSemester);
    if (parsed.examCategory) setExamCategory(parsed.examCategory);
    setAutoFilled(true);
  };

  const addFiles = (newFiles: File[]) => {
    if (locked) return;
    const { valid, errors } = checkFiles(newFiles);
    const room = MAX_FILES - files.length;
    if (valid.length > room) {
      errors.push(`파일은 ${MAX_FILES}개까지 올릴 수 있습니다.`);
      valid.splice(Math.max(0, room));
    }
    setFileErrors(errors);
    if (valid.length) {
      // 첫 파일 추가 시 자동 채움
      if (files.length === 0) autoFillFromFilename(valid[0].name);
      setFiles((prev) => [...prev, ...valid]);
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(e.target.files || []));
    // 지운 파일을 다시 고를 수 있게 칸을 비운다(이름 · 크기만 읽고 이 칸은 붙들지 않는다).
    e.target.value = "";
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!locked) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const removeFile = (index: number) => {
    if (locked) return;
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!files.length) return setIssue("files");
    // 넘겨받은 파일이 열 개를 넘으면 — 문장은 이미 단추 위에 있다
    if (files.length > MAX_FILES) return;
    if (!title.trim()) return setIssue("title");
    if (!grade) return setIssue("grade");
    if (totalBytes > MAX_TOTAL_BYTES) return setIssue("total");
    setIssue(null);
    setFailure(null);
    setBusy("올릴 준비 중");
    try {
      const id = await uploadExamPaper(
        files,
        {
          title: title.trim(),
          grade,
          category: category || null,
          ...(subject.textbooks && textbookId ? { textbookId } : {}),
          schoolName: schoolName.trim() || null,
          examScope: examScope.length > 0 ? examScope : null,
          examYear: examYear ? Number(examYear) : null,
          examSemester: examSemester ? Number(examSemester) : null,
          examCategory: (examCategory || null) as
            "MIDTERM" | "FINAL" | "MOCK" | "OTHER" | null,
        },
        (step, done) =>
          setBusy(
            step === "upload"
              ? `파일 올리는 중 ${(done ?? 0) + 1} / ${files.length}`
              : step === "create"
                ? "시험지를 만드는 중"
                : "올릴 준비 중",
          ),
        subject.api,
      );
      onDone(id);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "올리지 못했습니다.");
    } finally {
      setBusy(null);
    }
  };

  // 원본 토스트는 잠깐 뜨고 사라진다 — 시안은 걸린 까닭이 풀리면 글을 거둔다.
  const issueText =
    files.length > MAX_FILES
      ? COUNT_TEXT
      : (issue === "files" && !files.length) ||
          (issue === "title" && !title.trim()) ||
          (issue === "grade" && !grade)
        ? ISSUE_TEXT[issue]
        : issue === "total" && totalBytes > MAX_TOTAL_BYTES
          ? ISSUE_TEXT.total
          : null;

  const courses = grade ? subject.coursesFor(grade) : [];
  // 학년 자체 말고 과목이 있을 때만 세부 과목 칸(mathlab — 영어 중학은 학년이 곧 과목)
  const categories = courses.some((c) => c !== grade) ? courses : null;
  const books = subject.textbooks;
  const bookList =
    books && grade ? books.list(grade, categories ? category : undefined) : [];
  const needsCourse = Boolean(categories) && !category;

  return (
    <section className={s.root} aria-labelledby={headId}>
      <header className={s.head}>
        <h2 id={headId}>시험지 업로드</h2>
        <button
          type="button"
          className={`${s.iconBtn} ${s.sm}`}
          aria-label="닫기"
          disabled={locked}
          onClick={onCancel}
        >
          <Icon name="close" size={20} />
        </button>
      </header>

      <form
        className={s.form}
        onSubmit={(e) => void handleSubmit(e)}
        noValidate
        aria-busy={busy ? true : undefined}
      >
        {/* 파일 업로드 */}
        <div className={s.field}>
          <span className={s.label}>시험지 파일</span>
          <label
            className={s.drop}
            data-dragging={isDragging ? "" : undefined}
            data-locked={locked ? "" : undefined}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              type="file"
              className={s.fileInput}
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              multiple
              disabled={locked}
              onChange={handleFileSelect}
            />
            <Icon name="upload" size={24} />
            <span className={s.dropMain}>클릭하거나 파일을 드래그하세요</span>
            <span className={s.dropSub}>
              PDF, JPG, PNG, WebP (파일 하나 {MAX_FILE_SIZE_MB}MB · 모두 합해{" "}
              {MAX_TOTAL_MB}MB까지)
            </span>
          </label>
          {fileErrors.length > 0 && (
            <ul className={s.errors} role="alert">
              {fileErrors.map((m, i) => (
                <li key={`${i}-${m}`}>{m}</li>
              ))}
            </ul>
          )}
          {files.length > 0 && (
            <ul className={s.files}>
              {files.map((f, i) => (
                <li key={`${i}-${f.name}`} className={s.file}>
                  <span className={s.fileKind}>
                    {f.type === "application/pdf" ? "PDF" : "이미지"}
                  </span>
                  <span className={s.fileName} title={f.name}>
                    {f.name}
                  </span>
                  <span className={s.fileSize}>
                    {(f.size / 1024 / 1024).toFixed(1)}MB
                  </span>
                  <button
                    type="button"
                    className={`${s.iconBtn} ${s.sm}`}
                    aria-label={`${f.name} 제거`}
                    disabled={locked}
                    onClick={() => removeFile(i)}
                  >
                    <Icon name="close" size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* 자동 감지 알림 */}
        {autoFilled && (
          <p className={s.notice} role="status">
            파일명에서 정보를 자동으로 감지했습니다. 필요시 수정하세요.
          </p>
        )}

        {/* 메타데이터 */}
        <div className={s.grid}>
          <label className={`${s.field} ${s.wide}`}>
            <span className={s.label}>제목 *</span>
            <input
              type="text"
              className={s.control}
              value={title}
              disabled={locked}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 2025 1학기 중간고사"
            />
          </label>

          <label className={s.field}>
            <span className={s.label}>학년 *</span>
            <select
              className={s.control}
              value={grade}
              disabled={locked}
              onChange={(e) => {
                setGrade(e.target.value);
                setCategory("");
                setTextbookId("");
                setExamScope([]);
              }}
            >
              <option value="">선택</option>
              {GRADE_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          {categories && (
            <label className={s.field}>
              <span className={s.label}>세부 과목</span>
              <select
                className={s.control}
                value={category}
                disabled={locked}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setTextbookId("");
                  setExamScope([]);
                }}
              >
                <option value="">{subject.courseBlank}</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          )}

          {books && grade && (
            <label className={`${s.field} ${s.wide}`}>
              <span className={s.label}>교과서</span>
              <select
                className={s.control}
                value={textbookId}
                disabled={locked || needsCourse}
                onChange={(e) => {
                  setTextbookId(e.target.value);
                  setExamScope([]);
                }}
              >
                <option value="">{books.blank(grade, needsCourse)}</option>
                {bookList.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.displayName} ({book.lessonCount}단원)
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className={`${s.field} ${categories && !books ? s.wide : ""}`}>
            <span className={s.label}>학교명</span>
            <input
              type="text"
              className={s.control}
              value={schoolName}
              disabled={locked}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="선택 사항"
            />
          </label>

          {/* 파일명에서 추출 불가한 필드 — 필요시 직접 입력 */}
          <div className={`${s.examInfo} ${s.wide}`}>
            <p className={s.examInfoHead}>
              시험 정보 (파일명에 없으면 직접 선택)
            </p>
            <div className={s.triple}>
              <label className={s.field}>
                <span className={s.subLabel}>연도</span>
                <select
                  className={s.control}
                  value={examYear}
                  disabled={locked}
                  onChange={(e) => setExamYear(e.target.value)}
                >
                  <option value="">선택</option>
                  {/* 2030 → 2018 (미래 5년 + 과거 8년 커버) */}
                  {Array.from({ length: 13 }, (_, i) => 2030 - i).map((y) => (
                    <option key={y} value={String(y)}>
                      {y}년
                    </option>
                  ))}
                </select>
              </label>
              <label className={s.field}>
                <span className={s.subLabel}>학기</span>
                <select
                  className={s.control}
                  value={examSemester}
                  disabled={locked}
                  onChange={(e) => setExamSemester(e.target.value)}
                >
                  <option value="">선택</option>
                  <option value="1">1학기</option>
                  <option value="2">2학기</option>
                </select>
              </label>
              <label className={s.field}>
                <span className={s.subLabel}>시험 종류</span>
                <select
                  className={s.control}
                  value={examCategory}
                  disabled={locked}
                  onChange={(e) => setExamCategory(e.target.value)}
                >
                  <option value="">선택</option>
                  <option value="MIDTERM">중간고사</option>
                  <option value="FINAL">기말고사</option>
                  <option value="MOCK">모의고사</option>
                  <option value="OTHER">기타</option>
                </select>
              </label>
            </div>
          </div>
        </div>

        {grade && !books && (
          <ScopeField
            grade={grade}
            category={category}
            selectedTopics={examScope}
            onChange={setExamScope}
            disabled={locked}
          />
        )}
        {grade && books && textbookId && (
          <LessonField
            bookName={books.name(textbookId) ?? ""}
            lessons={books.lessons(textbookId)}
            selected={examScope}
            onChange={setExamScope}
            disabled={locked}
          />
        )}
        {grade && books && !textbookId && books.hint(grade) && (
          <p className={s.scopeHint}>{books.hint(grade)}</p>
        )}

        {/* 업로드 전 확인 경고 */}
        <p className={s.caution}>
          업로드 전 <strong>연도 · 학년 · 학기 · 시험 종류</strong>가 제대로
          선택되었는지 다시 확인해주세요.
        </p>

        {(issueText ?? failure) && (
          <p className={s.issue} role="alert">
            {issueText ?? failure}
          </p>
        )}

        {/* 버튼 */}
        <div className={s.actions}>
          <button
            type="button"
            className={w.outlineButton}
            disabled={busy !== null}
            onClick={onCancel}
          >
            취소
          </button>
          <button
            type="submit"
            className={w.primaryButton}
            disabled={!files.length || busy !== null}
          >
            {busy ?? "업로드"}
          </button>
        </div>
      </form>
    </section>
  );
}
