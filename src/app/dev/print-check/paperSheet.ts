/**
 * 원장님 확인표 — **종이로만 볼 수 있는 것**을 여섯 줄로 줄인 한 장.
 *
 * 원장님 지시(2026-12-08): «프린트해서 한번에 알아보게.» 줄의 이름 · 뽑을 지면 · 합격 문구는
 * 여기서만 정한다. 줄마다 묶인 항목 id 는 `triage.ts` 의 `paper` 에서 나온다 — 줄 쪽에 id 를
 * 손으로 적지 않는다(적으면 판정 표와 어긋난다).
 *
 * 규칙(Codex 검토 §4):
 * - 서로 다른 제품 전체 쪽을 축소해 한 장에 모으지 않는다 — 쓰기 · 가독 · QR 판정이 바뀐다.
 *   각 지면은 **100% 배율**로 따로 뽑고, 이 표에는 줄마다 결과만 적는다.
 * - 배경 그래픽 설정은 결과 옆에 적는다(회색 줄 · 모눈은 배경 그림이라 설정에 따라 사라진다).
 * - 문구는 사무적으로 — 느낌표 · 이모지 없음(D-08).
 */

import type { PaperLineNo } from "./triage";

export interface PaperSource {
  /** 무엇을 뽑나 */
  what: string;
  /** 어디서 뽑나 — 화면 이름 또는 주소 */
  where: string;
}

export interface PaperSheetLine {
  no: PaperLineNo;
  /** 줄 이름 */
  name: string;
  /** 뽑을 지면 */
  sources: readonly PaperSource[];
  /** 한 줄 확인 문구 — 통과 조건 */
  check: string;
  /** 줄 아래에 손으로 적는 칸(있으면) */
  fill?: string;
  /** 종이로 뽑지 않는 줄 */
  noPaper?: boolean;
}

/** 확인표 맨 위의 공통 설정 줄에 적는 칸. */
export const PAPER_SETTING = {
  scale: "배율 100%",
  background: "배경 그래픽",
  printer: "프린터",
  date: "날짜",
} as const;

export const PAPER_SHEET: readonly PaperSheetLine[] = [
  {
    no: 1,
    name: "선과 모눈",
    sources: [
      {
        what: "개념 백지 A 완전 백지 학생지(줄 · 16px 모눈)",
        where: "/concept-blank → 인쇄하기",
      },
      {
        what: "서술형 답란 B 학생용(4mm 모눈)",
        where: "/dev/descriptive-paper",
      },
      {
        what: "시험지 «자습» 양식 25문항(옅은 선 · 문항 아래 모눈)",
        where: "/tests/{시험지id}/print · 견본 /dev/print-paper",
      },
      {
        what: "오늘 영어 교사용 A4(회색 면 · 왼쪽 선)",
        where: "/english/sets/{세트id}/print",
      },
    ],
    check:
      "흑백으로 뽑고 한 장은 복사한다. 복사본에도 줄 · 모눈 · 회색 면이 남는다.",
  },
  {
    no: 2,
    name: "학생이 쓰는 칸",
    sources: [
      {
        what: "개념 백지 C 문장 빈칸(초3 «분수와 소수» · «들이와 무게») + «나» 적용 칸",
        where: "/concept-blank → 인쇄하기",
      },
      {
        what: "서술형 답란 B 학생용 ⑴⑵⑶ 칸",
        where: "/dev/descriptive-paper",
      },
      {
        what: "오늘 영어 해석 · 문장 전환 · 단어 배열이 든 세트의 학생용",
        where: "/english/sets/{세트id}/print",
      },
      {
        what: "오늘 영어 «문제 추출» 서술형 답 줄(➡ You ____ .) · 〈보기〉 · 〈조건〉 상자",
        where: "/dev/english-extract-paper 맨 끝 서술형 셋",
      },
      {
        what: "그림 자리 문항의 캡션 괄호 칸",
        where: "문제 추출에서 그림 자리를 넣은 시험지",
      },
    ],
    check:
      "연필로 평소 크기로 써 본다(분수 · 1000 mL · 한두 문장). 답이 답란 안에 든다. 모자라 보이면 이상에 표시하고 적는다.",
  },
  {
    no: 3,
    name: "작은 표 · 흑백 무늬",
    sources: [
      {
        what: "기출 표 그림이 든 문항(70mm 표 · √ 가 든 표)",
        where: "문제은행에서 담아 /tests/{시험지id}/print",
      },
      {
        what: "도형 빗금 견본(방향 셋 × 간격 셋 · 작은 도형 · 큰 도형)",
        where: "문제 추출에서 칠한 시험지",
      },
      {
        what: "영어 도표(막대 채움 다섯 · 실선 · 점선 · 잔점선)",
        where: "영어 문제 추출 ④ 지면 · 견본 /dev/english-extract-paper",
      },
      {
        what: "교재 개념 대화 — 칠판 판서와 두 학생 말풍선이 든 쪽(컬러 · 흑백 한 장씩)",
        where: "/textbook 에서 대화를 켜고 만든 교재의 학생용",
      },
      {
        what: "교재 사용자 색 — «바다» + 칸마다 고른 색(컬러) · «흑백 인쇄» 묶음(흑백)의 같은 쪽",
        where: "/textbook «구성 확인»에서 색을 골라 만든 교재의 학생용",
      },
    ],
    check:
      "표 안 작은 숫자 · √ · x 가 읽힌다. 빗금 · 채움 · 선 무늬가 서로 갈리고 회색 덩어리로 뭉개지지 않는다.",
  },
  {
    no: 4,
    name: "개념 백지 사진",
    sources: [
      {
        what: "개념 백지 A~E 여러 쪽 · 두 학생의 배정지 · 여분 · 채점표",
        where: "/concept-blank → 인쇄하기",
      },
      {
        what: "그늘 · 기울기 · 복사본을 학생이 쓸 폰으로 찍는다",
        where: "/concept-blank 사진 채점",
      },
    ],
    check:
      "폰이 배정 학생·쪽을 맞추고 여분은 이름을 읽는다. 옅은 필기는 제 칸에 붙고 표식이 잘리거나 가려지면 다시 찍는다.",
  },
  {
    no: 5,
    name: "교재 QR",
    sources: [
      {
        what: "교재 학생용 · 답지 · 펼침면을 양면 인쇄(실제 배정 계정 · 게시 영상이 있는 교재)",
        where: "/textbook 에서 발행한 교재",
      },
      {
        what: "문제 QR 하나 · 개념 QR 하나를 폰으로 찍는다",
        where: "같은 PDF",
      },
    ],
    check: "양면에서 짝수 쪽이 왼쪽이다. 로그인 뒤 제 문제 · 영상이 열린다.",
  },
  {
    no: 6,
    name: "한글 화면 (인쇄 생략 가능)",
    sources: [
      {
        what: "수학 양식 · 빠른 채점표 파일",
        where: "각 화면의 HWPX 내보내기",
      },
      {
        what: "작업실 수식 · 탭 · 조건 상자 · 투명 그림 · 그림과 캡션 파일",
        where: "각 화면의 HWPX 내보내기",
      },
      { what: "영어 지문 · 도표 파일", where: "각 화면의 HWPX 내보내기" },
    ],
    check:
      "한글에서 같은 보기 배율로 연다. 행 · 칸 · 점 · 밑줄 · 그림이 제자리에 있고 수식 뒤 글자가 겹치지 않는다.",
    fill: "한글 버전 · 파일 이름",
    noPaper: true,
  },
];
