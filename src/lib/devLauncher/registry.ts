/**
 * `/dev` 화면의 이름표 — «개발 화면 바로가기»(`src/components/dev-launcher/`)가 보여 주는 목록의 정본.
 *
 * 원장님 2026-12-11: «st2000423@gmail.com 으로 오늘 수학에 접속하면 플로팅버튼으로 아직 메뉴에 없는 이런
 * /dev/ 에 있는 기능들을 들어갈 수 있게 해줘 리스트형태로 … 주소를 다 외우지 못해».
 *
 * - 주소는 폴더(`src/app/dev/**`)에서 나오지만 **이름은 사람이 짓는다** — 그래서 손 목록이다.
 *   폴더와 어긋나면 `devLauncherRegistry.test.ts` 가 운다(새 화면 · 지운 화면 · 운영 빌드에 넣고 뺀 것).
 * - `prod` — 운영 빌드에 드는가. `page.tsx` 면 true, `page.dev.tsx` 면 false(`next.config.ts` 의 pageExtensions 가
 *   운영 빌드에서 뺀다 — 빌드 메모리 계획 P2). 운영의 목록에는 `prod` 인 것만 선다.
 * - 이 파일은 **서버에서만** 읽는다(`DevLauncherGate`). 화면 쪽은 형만 가져간다 — 주소 목록이 다른 계정의
 *   브라우저 묶음에 실리지 않는다.
 * - 묶음 안의 차례가 목록의 차례다. «만드는 중인 기능»이 맨 위 — 원장님이 찾는 것은 대개 그것이다.
 */
export type DevPageGroup = "feature" | "check" | "engine" | "mockup";

export type DevPage = {
  /** 주소 — `src/app/dev` 아래 폴더 그대로 */
  path: string;
  /** 목록에 찍는 이름(한 줄) */
  title: string;
  group: DevPageGroup;
  /** 운영 빌드에 드는가 — `page.tsx` */
  prod: boolean;
};

export type DevPageGroupLabel = { id: DevPageGroup; label: string };

export const DEV_PAGE_GROUPS: readonly DevPageGroupLabel[] = [
  { id: "feature", label: "만드는 중인 기능" },
  { id: "check", label: "검수 도구" },
  { id: "engine", label: "엔진 · 자료 보기" },
  { id: "mockup", label: "시안" },
];

/** [주소(`/dev/` 뒤), 이름, 운영 빌드에 드는가] */
type Row = readonly [slug: string, title: string, prod?: true];

const PROD = true;

/** 아직 메뉴에 없는 것 · 메뉴 밖에서 따로 돌려 보는 것 — 직접 써 볼 수 있는 화면. */
const FEATURE: Row[] = [
  ["math-arcade", "수학 학습실", PROD],
  ["math-explorers", "수학 탐험 · 도감 (학생 화면에서 걷음)", PROD],
  ["stepwise", "단계별 풀이 — 다음 줄 쓰기", PROD],
  ["fading", "오늘의 기억 · 개념 복습 화면"],
  ["explorer-srs", "수학 탐험 안 개념 복습"],
  ["quick-items", "한 걸음 문항 모양"],
  ["blender", "직육면체 전개도"],
  ["blender/stack-cubes", "쌓기나무"],
  ["commercial-workbooks", "시중교재 채점 실습"],
  ["studio-demo", "문제 추출 시연"],
  ["textbook-create-flow", "교재 만들기 흐름"],
  ["textbook-binding", "교재 제본소 파일 · 표지 펼침 · 책등"],
  ["unified", "통합 작업실 미리보기"],
  ["arithmetic", "연산대장 미리보기"],
  ["exam-report-v2", "월말평가 성적표 v2", PROD],
  ["listening-practice", "듣기평가 연습 · 학생 화면", PROD],
  ["listening-practice-teacher", "듣기평가 연습 · 교사 화면", PROD],
  ["english-home", "오늘 영어 · 학생 홈(듣기와 지문 과제 한눈에)"],
  ["listening-home", "영어듣기 · 학생 홈과 과제 달력"],
  ["english-bank-exam", "영어 시험지 만들기 · 지문 문항 은행"],
  ["english-reading", "영어 지문 과제 · 학생 풀이 화면"],
  ["english-reading-teacher", "영어 지문 과제 · 교사 화면"],
  ["english-reading-result-sheet", "영어 지문 과제 · 반별 결과와 주간 오답 A4"],
];

/** 종이 · 화면을 눈으로 확인하는 자리. */
const CHECK: Row[] = [
  ["print-check", "실물 출력 검수 목록", PROD],
  ["print-paper", "인쇄 검수 시험지 견본", PROD],
  ["print-specimen", "실물 검수 견본지 · 그림", PROD],
  ["exam-print", "기출 2단 시험지 지면", PROD],
  ["pack-by-height", "문항 길이별 장당 문항 수", PROD],
  ["figure-glyph-size", "그림 글자 크기 비교", PROD],
  ["english-extract-paper", "영어 문제 추출 지면 견본", PROD],
  ["exam-report-styles", "월말평가 성적표 지면 스타일", PROD],
  ["content-damaged", "해설 생성 실패 · 본문 손상", PROD],
  ["print-spacing", "인쇄 간격 확인"],
  ["figure-print-size", "그림 인쇄 크기 비교"],
  ["choice-layout", "보기 번호 배치 확인"],
  ["choice-marks", "보기 표지 ㉠ · ① 비교"],
  ["question-formats", "문항 형식 검증"],
  ["descriptive-paper", "서술형 지면 출력 검수"],
  ["katex", "수식 렌더 검수"],
  ["render-a-preview", "문제은행 지면 배치 확인"],
  ["transfer-qa", "OCR · 수식 · 그림 검수"],
  ["card-states", "문제 카드 상태 표본"],
  ["chrome-check", "상단 머리 표본"],
  ["skeletons", "로딩 스켈레톤"],
  ["workspace-alignment", "작업실 화면 검증"],
  ["grading-hifi", "채점 입력 화면 실측"],
  ["class-owner-hifi", "관리자 «누구의 반» 확인"],
  ["plan-screen-hifi", "진도 계획 화면 확인"],
  ["concept-hifi", "오늘 개념 원장 화면 확인"],
  ["learn-hifi", "오늘의 개념 학생 화면 확인"],
  ["daily-journey-qa", "진도판 하루 여정 확인"],
  ["mobile-explorers-qa", "폰 · 수학 탐험 확인"],
  ["mobile-elementary-review-qa", "폰 · 초등 복습 확인"],
  ["mobile-middle-review-qa", "폰 · 중등 복습 확인"],
  ["mobile-practice-qa", "폰 · 연습 문항 확인"],
  ["quick-items/frame", "한 걸음 문항 폰 화면"],
  ["quick-items/stress", "한 걸음 문항 넘침 측정"],
  ["figure-fit", "도형 틀 확인대"],
  ["figure-group-align", "도형 묶기 · 정렬 확인대"],
  ["figure-zorder", "도형 순서 확인대"],
];

/** 자체 출제 엔진과 추출 자료를 펼쳐 보는 자리. */
const ENGINE: Row[] = [
  ["elem-engine", "초등 자체 출제 엔진"],
  ["mid-engine", "중등 자체 출제 엔진"],
  ["tier-bench/g3", "초3 난이도 사다리"],
  ["tier-bench/g4", "초4 난이도 사다리"],
  ["tier-bench/g5", "초5 난이도 사다리"],
  ["tier-bench/g6", "초6 난이도 사다리"],
  ["tier-bench/m2", "중2 난이도 사다리"],
  ["arithmetic-sweep", "연산 유형 전수 보기"],
  ["arithmetic/print", "연산 지면 · 일곱 갈래"],
  ["arithmetic/grade-print", "연산 지면 · 학년별"],
  ["cube-scrape", "큐브수학 개념 3-1 추출 표본"],
];

/** Wire · Hi-fi — 고르신 것도 다시 볼 수 있게 남겨 둔다. */
const MOCKUP: Row[] = [
  ["daily-sets-wire", "일일테스트 메뉴 Wire"],
  ["lecture-watch-teacher-wire", "강의 시청 증빙 · 교사 화면 Wire"],
  ["lecture-watch-teacher-hifi", "강의 시청 증빙 · 교사 화면 Hi-fi"],
  ["exam-analysis-hifi", "기출분석 Hi-fi", PROD],
  ["exam-analysis-hifi/admin", "기출분석 관리 Hi-fi", PROD],
  ["concept-blank-scan-wire", "개념 백지 사진 채점 Wire", PROD],
  ["concept-blank-scan-hifi", "개념 백지 사진 채점 Hi-fi", PROD],
  ["library-filters-wire", "내 자료 거르기 줄 Wire", PROD],
  ["library-filters-hifi", "내 자료 거르기 줄 Hi-fi", PROD],
  ["exam-report-wire", "월말평가 성적표 Wire"],
  ["exam-report-hifi", "월말평가 성적표 Hi-fi", PROD],
  ["exam-report-screen-wire", "성적표 원장 화면 Wire"],
  ["exam-report-screen-hifi", "성적표 원장 화면 Hi-fi", PROD],
  ["report-wire", "성취 리포트 Wire"],
  ["report-hifi", "성취 리포트 Hi-fi", PROD],
  ["report-exam-wire", "리포트 속 월말평가 Wire"],
  ["exam-builder-wire", "시험지 만들기 Wire"],
  ["exam-builder-hifi", "시험지 만들기 Hi-fi"],
  ["exam-builder-simple-wire", "시험지 만들기 간단판 Wire"],
  ["exam-builder-simple-hifi", "시험지 만들기 간단판 Hi-fi"],
  ["exam-builder-steps-wire", "시험지 만들기 단계 분리 Wire"],
  ["exam-builder-steps-hifi", "시험지 만들기 단계 분리 Hi-fi"],
  ["exam-builder-output", "시험지 출력 시안"],
  ["exam-conditions-wire", "시험지 구성 조건 Wire"],
  ["exam-conditions-hifi", "시험지 구성 조건 Hi-fi"],
  ["exam-output-wire", "양식 구성 · 출력 Wire"],
  ["exam-output-hifi", "양식 구성 · 출력 Hi-fi"],
  ["exam-publish-wire", "월말평가 반에 내기 Wire"],
  ["exam-publish-hifi", "월말평가 반에 내기 Hi-fi"],
  ["exam-wire", "기출 2단 폼 Wire"],
  ["exam-hifi", "기출 2단 폼 Hi-fi"],
  ["bank-detail-wire", "문제은행 상세 Wire"],
  ["bank-detail-hifi", "문제은행 상세 Hi-fi"],
  ["bank-source-wire", "문제은행 교과서 거르기 Wire"],
  ["bank-source-hifi", "문제은행 교과서 거르기 Hi-fi"],
  ["basket-hifi", "담기 바구니 하단 바 Hi-fi"],
  ["range-hifi", "확인테스트 범위 Hi-fi"],
  ["review-wire", "검수 콘솔 Wire"],
  ["review-hifi", "검수 콘솔 Hi-fi"],
  ["retry-wire", "오답 표시 Wire"],
  ["ui-wire", "디자인 리뷰 UI 네 건 Wire"],
  ["eywa-daily-wire", "eywa 학생별 확인테스트 Wire"],
  ["eywa-daily-hifi", "eywa 학생별 확인테스트 Hi-fi"],
  ["fading-quota-wire", "오늘의 기억 하루 분량 Wire"],
  ["fading-quota-hifi", "오늘의 기억 하루 분량 Hi-fi"],
  ["fading-teacher-wire", "오늘의 기억 교사 현황 Wire"],
  ["fading-teacher-hifi", "오늘의 기억 교사 현황 Hi-fi"],
  ["descriptive-paper-wire", "서술형 지면 Wire"],
  ["descriptive-paper-hifi", "서술형 지면 Hi-fi"],
  ["elem-numberline-wire", "초등 수직선 Wire"],
  ["elem-numberline-hifi", "초등 수직선 Hi-fi"],
  ["print-color-hifi", "지면 색상 · 정보 구성 Hi-fi"],
];

function pagesOf(group: DevPageGroup, rows: Row[]): DevPage[] {
  return rows.map(([slug, title, prod]) => ({
    path: `/dev/${slug}`,
    title,
    group,
    prod: prod === true,
  }));
}

export const DEV_PAGES: readonly DevPage[] = [
  ...pagesOf("feature", FEATURE),
  ...pagesOf("check", CHECK),
  ...pagesOf("engine", ENGINE),
  ...pagesOf("mockup", MOCKUP),
];

/** 이 빌드에서 실제로 열리는 화면 — 운영은 `prod` 만(나머지는 운영 빌드에 없어 404). */
export function devPagesInBuild(production: boolean): readonly DevPage[] {
  return production ? DEV_PAGES.filter((page) => page.prod) : DEV_PAGES;
}
