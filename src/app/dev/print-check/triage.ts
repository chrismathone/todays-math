/**
 * 실물 출력 검수 — **판정 표.** 통과하지 않은 항목마다 «종이로 봐야 하나, 코드로 되나»를 적는다.
 *
 * 원장님 지시(2026-12-08): «실물 검수 체크툴이 너무 어렵게 되어있는데 정리해줘 프린트해서
 * 한번에 알아보게.» · «알아서 해결 가능한 수준은 실물 출력 검수 없이 코드 상에서 전부
 * 내부적으로 자세하게.» 미통과 110건을 하위 검토자 셋이 가르고, Codex 가 독립으로 검토해
 * 27건을 바꿨다(`codex` 칸). 그 결과가 이 표다.
 *
 * ## 판정 셋
 *
 * - `내부` — 렌더 · 측정 · XML · 시험으로 판정한다. 종이는 필요 없다(`how` 가 방법).
 * - `실물` — 프린터 · 필기 · 휴대폰 · 한글 앱이 꼭 있어야 한다. `paper` 로 확인표 줄에 묶는다.
 * - `낡음` — 다른 항목이나 코드가 대신해 더 볼 것이 없다. 정리를 기다린다.
 *
 * ## 종이 확인표 여섯 줄(`paperSheet.ts`)
 *
 * ① 선과 모눈 · ② 학생이 쓰는 칸 · ③ 작은 표·흑백 무늬 · ④ 개념 백지 사진 · ⑤ 교재 QR ·
 * ⑥ 한글 화면. `paper` 는 그 항목이 어느 줄에 드는가 — **판정이 «내부»여도** 내부로 끝낸 뒤
 * 종이에 한 줄이 남으면(`remainder`) 줄에 묶인다. `paperExtra` 는 같은 견본에 덤으로 넣을
 * 수 있는 것(필수 아님). `hold` 는 «실물»이지만 확인표 밖인 것과 그 까닭.
 *
 * ## 지킬 것
 *
 * - 통과가 아닌 모든 항목은 여기 칸이 있어야 한다(`PrintCheckTriage.test.tsx` 가 막는다).
 * - 여기 id 는 모두 `items.ts` 에 있어야 한다. 항목을 지울 때는 이 표에서도 지운다.
 * - 시험 자료의 학교 · 학생 이름과 지문은 옮겨 적지 않는다.
 * - 지운 항목의 조건은 대체 항목의 `how` 에 «승계» 한 줄로 옮겼다.
 *   지운 것: `print-info-color-20261019`(→ C2 여섯 양식 · `template-a-t2-20261020`) ·
 *   `exam-report-styles`(→ 성적표 네 양식) · `exam-report-hifi`(→ H1 행 · `exam-report-confirmed-print`).
 */

export type Verdict = "내부" | "실물" | "낡음";

/** 종이 확인표의 줄 번호 — 줄의 이름·지면은 `paperSheet.ts`. */
export type PaperLineNo = 1 | 2 | 3 | 4 | 5 | 6;

export type SheetKey =
  | "concept-blank"
  | "math-sheet"
  | "math-templates"
  | "math-specimen"
  | "answer-key"
  | "exam-report"
  | "exam-study"
  | "arithmetic"
  | "textbook"
  | "studio"
  | "hwpx"
  | "english"
  | "english-extract"
  | "english-listening"
  | "other";

export interface TriageEntry {
  verdict: Verdict;
  /** 같이 뽑거나 같이 돌리는 묶음 */
  sheet: SheetKey;
  /** 무엇을 확인하나 — 한 줄(60자 안) */
  line: string;
  /** 준비 — 한 줄 */
  prep: string;
  /** 내부 판정 방법(낡음이면 처리 방법). 길다 — 화면은 펼치기 안에 둔다. */
  how: string;
  /** 종이 확인표에서 이 항목이 드는 줄 */
  paper?: readonly PaperLineNo[];
  /** 같은 견본에 덤으로 넣을 수 있는 줄(필수 아님) */
  paperExtra?: readonly PaperLineNo[];
  /** 판정이 «실물»인데 확인표 밖인 까닭 */
  hold?: string;
  /** 내부로 끝낸 뒤에도 종이에 남는 한 줄 */
  remainder?: string;
  notes?: string;
  /** Codex 가 판정을 바꾼 항목이면 그 근거 한 줄 */
  codex?: string;
}

export const SHEET_ORDER: readonly SheetKey[] = [
  "concept-blank",
  "math-sheet",
  "math-templates",
  "math-specimen",
  "answer-key",
  "exam-report",
  "exam-study",
  "arithmetic",
  "textbook",
  "studio",
  "hwpx",
  "english",
  "english-extract",
  "english-listening",
  "other",
];

export const SHEET_LABEL: Record<SheetKey, string> = {
  "concept-blank": "개념 백지",
  "math-sheet": "수학 문항 지면",
  "math-templates": "수학 시험지 양식",
  "math-specimen": "서술형 답란",
  "answer-key": "정답지 · 채점표",
  "exam-report": "성적표",
  "exam-study": "기출 대비",
  arithmetic: "연산대장",
  textbook: "교재",
  studio: "작업실",
  hwpx: "한글 내보내기",
  english: "오늘 영어",
  "english-extract": "영어 문제 추출",
  "english-listening": "영어 듣기",
  other: "기타",
};

/** id → 판정. 통과한 항목은 여기 없다. */
export const TRIAGE: Record<string, TriageEntry> = {
  // 강의와 함께 풀기(교재 고정픽) — 스위치 TEXTBOOK_LECTURE_CHECKS 가 꺼져 있다. 켜기 전에 본다.
  "textbook-lecture-check-head": {
    verdict: "실물",
    sheet: "textbook",
    line: "청록 머리 띠가 흑백에서도 윗선·옆선이 갈리고 글이 안 겹친다",
    prep: "운영에서 검수 계정 하나만 TEXTBOOK_LECTURE_CHECKS 목록으로 켜고 중2 삼각형의 닮음 조건 교재 학생용·교사용을 실제 크기 흑백으로 출력",
    how: "띠의 선 굵기와 글 겹침은 렌더 DOM 으로 이미 잰다(textbookLectureRender.test.ts). 남는 것은 흑백 프린터에서 옅은 청록이 회색으로 뭉개지는지다.",
    paper: [3],
  },
  "textbook-lecture-check-continued": {
    verdict: "내부",
    sheet: "textbook",
    line: "두 쪽에 걸친 묶음은 다음 쪽 머리에 «계속»이 있고 코드는 한 번",
    prep: "중1 도수분포표 교재를 학생용·교사용으로 조판",
    how: "조판 HTML 에서 쪽마다 머리·발문·풀이 칸의 쪽 번호를 읽어 머리만 남은 쪽 0, 발문과 풀이 칸이 다른 쪽 0, 둘째 쪽 머리의 «계속» 1, 영상 코드 1을 센다.",
  },
  "textbook-lecture-check-shared": {
    verdict: "내부",
    sheet: "textbook",
    line: "공통 표는 1번 위와 다음 쪽 2번 앞에 한 번씩만 나온다",
    prep: "중1 통학 시간 도수분포표와 1~3번을 학생용·교사용으로 조판",
    how: "조판 HTML 에서 공통 표 블록의 개수와 자리(1번 앞 · «계속» 뒤 2번 앞)를 세고, 두 표의 칸 글이 같은지와 3번 앞에 표가 없는지, «앞쪽 표를 보라» 문구가 없는지 본다.",
  },
  "textbook-lecture-check-answers": {
    verdict: "내부",
    sheet: "textbook",
    line: "학생용에는 답 점이 없고 교사용과 포개면 좌표가 맞는다",
    prep: "중1 좌표평면 · 중2 수직선 교재의 학생용 · 교사용 · 별책을 조판",
    how: "학생용 SVG 에 답 표시 요소 0, 학생용과 교사용의 그림 상자 좌표 차 0.5mm 안, 별책 그림의 글자·눈금 수가 원천과 같은지 렌더로 센다.",
  },
  "textbook-lecture-check-code": {
    verdict: "실물",
    sheet: "textbook",
    line: "머리 오른쪽 강의 코드가 폰으로 읽혀 같은 강의가 열린다",
    prep: "운영에서 검수 계정 하나만 TEXTBOOK_LECTURE_CHECKS 목록으로 켜고 강의 교재를 발행합니다. 배정된 검수용 학생 계정과 폰을 준비합니다.",
    how: "코드가 한 쪽에 한 번인지는 조판 HTML 로 센다. 실제 발행본의 주소가 열리는지 · 제목과 확인 문제가 교재와 같은지는 폰으로 찍어야 안다.",
    paper: [5],
  },
  "textbook-lecture-check-solutions": {
    verdict: "내부",
    sheet: "textbook",
    line: "별책에는 강의 코드가 없고 정답표 번호가 학생용과 같다",
    prep: "중2 삼각형의 닮음 조건 · 중3 통계 교재의 정답과 해설 별책을 조판",
    how: "별책 HTML 에서 강의 코드 0, 정답표의 쪽·번호가 학생용 조판과 같은지, 풀이 블록이 단 경계에서 잘린 것 0 을 센다.",
  },
  "textbook-lecture-check-only": {
    verdict: "내부",
    sheet: "textbook",
    line: "개념·일반 문항을 끈 차시는 확인 문제만 칠판 순서대로 담긴다",
    prep: "개념과 일반 문제 활동을 모두 끈 중1 좌표평면 교재를 조판",
    how: "조판 HTML 에서 상자 수 1 이상, 문제 수와 순서가 원천 checks JSON 과 같음, 일반 문항 0 을 센다.",
  },
  "textbook-lecture-check-mixed": {
    verdict: "내부",
    sheet: "textbook",
    line: "확인 문제와 일반 문항 두 번호 묶음이 한 쪽에서 섞이지 않는다",
    prep: "중2 닮음 조건 확인 문제 셋과 일반 문항 둘을 고른 교재를 조판",
    how: "조판 HTML 에서 일반 1번이 강의 상자 밖에 있는지, 일반 문항 수가 고른 수와 같은지 센다. 흑백 구별은 textbook-lecture-check-head 출력본에서 같이 본다.",
    paperExtra: [3],
  },
  "textbook-lecture-qr-free-recall": {
    verdict: "실물",
    sheet: "textbook",
    line: "자유 개념 백지 우상단 20mm 강의 QR 이 폰으로 읽혀 그 차시 강의가 열린다",
    prep: "강의 QR 삽입을 켜고 게시 강의가 있는 소단원으로 자유 개념 백지를 실제 크기 흑백 A4 로 출력",
    how: "QR 폭 20mm · 큰 번호·제목과 겹침 0 · 300dpi 래스터 해독 = 소단원 주소는 작업자가 쟀다(PDF 대역). 남는 것은 실제 프린터 흑백 출력과 폰 카메라 판독 · 학생 로그인 뒤 재생 또는 차시 목록이 열리는지다.",
    paper: [5],
  },
  "textbook-lecture-check-choice-layout": {
    verdict: "내부",
    sheet: "textbook",
    line: "번호 없는 보기에 ①~, ㄱ·ㄴ 항목은 〈보기〉 상자, 별책 답은 ③, ⑤",
    prep: "중1 소수와 거듭제곱 · 그래프 · 반비례 교재의 학생용·교사용·별책을 조판",
    how: "조판 HTML 에서 13문항의 보기 수·순서가 원천 checks JSON 과 같음, 〈보기〉 상자 안 그림이 제 자모 옆, 별책 정답 «③, ⑤»와 풀이 번호가 보기 값과 맞음을 센다.",
    paperExtra: [3],
  },
  "concept-blank-round": {
    verdict: "실물",
    sheet: "concept-blank",
    line: "제목 옆 회차 네모가 흑백에서도 읽히고 1회와 2회의 문항이 다르다",
    prep: "개념 백지에서 단원 하나를 1회와 2회로 각각 출력(제목이 두 줄인 단원 하나 포함)",
    how: "네모의 테두리와 글자가 흑백에서 또렷한지, 제목과 떨어져 있는지 보고 두 지면의 문항을 견준다.",
    paper: [4],
  },
  "concept-blank-assigned-print": {
    verdict: "실물",
    sheet: "concept-blank",
    line: "배정 QR은 해당 학생으로 열리고 여분은 첫 쪽 이름을 읽는다",
    prep: "운영에서 검수 계정 하나만 CONCEPT_BLANK_ASSIGNED_PRINT 목록으로 켜고 검수 전용 반의 정상 수강 학생 두 명에게 같은 문제와 다른 문제를 각각 두 쪽 이상 출력합니다. 여분과 채점표를 준비합니다.",
    how: "이름 인쇄·빈칸에서 배정 순서와 반, QR과 네 귀를 확인합니다. 여분은 첫 묶음, 채점표는 묶음별 한 부이며 QR이 없습니다. 폰으로 촬영해 배정지의 이름 생략, 여분의 이름 읽기, 다른 학생 지면 중지, 답 칸 위치와 재인쇄 QR을 확인합니다.",
    paper: [4],
    notes:
      "모의 사진 검사는 통과했습니다. 운영의 검수 계정으로 실제 종이와 폰에서 확인합니다.",
  },
  "concept-blank-scan-20261125": {
    verdict: "실물",
    sheet: "concept-blank",
    line: "학생지를 폰으로 찍으면 쪽이 맞게 읽히고 답이 제 번호 칸에 붙는다",
    prep: "개념 백지 A~E 여러 쪽을 발행해 학생지 출력, 그늘·기울기·복사본 촬영",
    how: "(지면 절반은 내부로 이미 쟀고 다시 잴 수 있다) 현재 발행판 scan-paper-v5(학생지만 QR·표식을 싣는다)로 scripts/qa/cb-scan-ship/render.mjs → raster.mjs → registration.mjs 재실행: single/multi/all 학생지 쪽 수 = 기존 지면 쪽 수, 모든 쪽 본문 넘침 «실측 0px»(제품 허용치 «반올림 1 CSS px» 는 따로 적는다), 짧은·40자 제목에서 QR·표식 bbox 가 본문·이름 줄과 겹침 0, 300dpi 래스터에서 학생지 전 쪽 QR 의 exact URL(발행 UUID·쪽·part), 새 채점표 전 쪽 QR·표식 0, 합성 원근·회전 정합 오차 ≤1.25mm(학생지만), 표식 가림·자름 합성 입력은 uncertain(좌표 없음)으로 떨어짐(별도 부정 대조를 합친다). raster.mjs 는 채점표도 QR 값 일치를 강제해 그대로면 채점표 쪽에서 종료한다 — 고쳐서 돌린다.",
    paper: [4],
    notes:
      "결정적 질문이 «실제 폰 카메라로 인쇄된 QR·표식·옅은 필기를 읽나»라 실물. 지면 기하는 cb-scan-ship.md 에 이미 18쪽 넘침 0 · QR 18/18 · 합성 735점 최대 0.27mm 로 남아 있다(채점표 QR 이 있던 판의 기록). 항목 본문의 «채점표 모든 쪽에 QR»은 낡았다 — 채점표 QR·표식은 걷었다(현재 scan-paper-v5). 실제 폰 사진 표본은 아직 몇 장뿐이고(12-04 2쪽 종이 휨 교훈) 손글씨 이름 판독 정확도는 미측정.",
  },
  "concept-blank-pick-20261112": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "직접 고른 문항만 학생지·채점표에 똑같이 나오고 지면 코드가 없다",
    prep: "개념 백지에서 B는 직접·C는 자동으로 골라 저장·다시 연 뒤 출력",
    how: "e2e/concept-blank-paper 의 Vite 하네스(pick.html·pick.tsx) + scripts/qa/concept-blank-pick.mjs 로 A~E 각 형식 직접 고르기(서로 다른 소단원), B 직접(질문 1·○× 1) + C 자동(문장·적용) 혼합을 저장(메모리 대역)·재열기 → 같은 선택을 ConceptBlankPaper 학생지·채점표로 Chromium 인쇄 매체 A4 렌더. 판정: 두 지면의 문항 ID 목록이 저장된 selection.pick 의 ID·차례와 정확히 같음, 고르지 않은 B 문항 0, 지면 코드 요소 0, 넘침 0. 서버 인쇄 경로는 conceptBlankPrintPage API 시험으로 같이 확인. 은행이 코드 데이터라 공유 DB 불필요.",
    notes:
      "지면 CSS 는 안 바뀌었다 — 판정은 «어떤 문항이 찍히나»라 종이가 더 알려 줄 것이 없다.",
  },
  "concept-blank-writing-area-20261020": {
    verdict: "실물",
    sheet: "concept-blank",
    line: "A~E 답란의 줄·모눈·점선 상자가 흑백 출력·복사 뒤에도 보인다",
    prep: "개념 백지 A~E 학생지를 흑백으로 출력하고 한 장은 복사",
    how: "이미 변경 전후 24문서·35쪽 화면/PDF PNG 픽셀 차이 0(concept-blank-writing-area-20261020.md). 지금 main 에서 e2e/concept-blank-paper 의 writing-area.html/tsx + scripts/qa/concept-blank/writing-area-regression.mjs 로 새 질문·옛 자료 A~E 학생지·채점표와 서술형 B 를 인쇄 매체·배경 그래픽 켬 A4 PDF → PNG 재렌더. 판정: planSheet 쪽 나눔 SHA·지면 코드 스냅숏 일치(conceptBlankWritingAreaRegression.test.ts), 줄 30px·그림 모눈 16px·점선 예 상자·○× 아래 까닭 첫 줄·D 가지 줄·E 그림 아래 줄이 페이지 안, 머리말·지면 코드·쪽 번호 잘림 0, 서술형 B 4mm 모눈·16/24/32mm 분할 유지. 회색조 변환 뒤 줄·모눈 선 픽셀 존재와 선색 명도를 기록.",
    paper: [1],
    remainder: "옅은 줄·모눈이 흑백 출력과 복사 뒤에도 보이는지",
    notes:
      "픽셀 불변 공용화라 종이에서 볼 것은 옛 개념 백지 A4 항목들(concept-blank-*-a4)의 «옅은 선» 확인과 같다 — 한 장으로 합칠 것. 지난 증거 PDF 는 다른 기계(/Users/pss/tmp)에 있다.",
    codex:
      "내부→실물: 원문이 복사 뒤 줄·모눈 소실을 불합격으로 적었다 — 1px 옅은 그라디언트가 복사기에서 남는지는 종이만 안다.",
  },
  "descriptive-paper-b-20261020": {
    verdict: "실물",
    sheet: "math-specimen",
    line: "서술형 옅은 모눈이 흑백·복사에서 남고 손풀이가 세 칸에 들어간다",
    prep: "서술형 답란 시연 지면을 학생용으로 흑백 출력, 한 장은 복사",
    how: "이미 PDF 36개·54쪽 통과(descriptive-paper-impl-codex-20261020.md · scripts/qa/measure-descriptive-paper.mjs). 현재 main 에서 /dev/descriptive-paper 의 rectangleDemo 를 학생·교사 × 컬러·흑백으로 Chromium A4 PDF → Poppler PNG 재측정. 판정: 모눈 간격 4mm±0.1(래스터 선 검출), 답란 72mm = 16+24+32mm(DOM 오차 <0.1mm), 문제·그림·답란·푸터가 본문 영역 안, 번호 옆 «8점», 채점표 □·부분점수·합계 텍스트 존재, 쪽 수 일치, 흑백 PDF 채널 차 0.",
    paper: [1, 2],
    remainder:
      "옅은 4mm 모눈이 프린터·복사기에서 남고 손풀이가 세 칸에 들어가는지",
    notes:
      "모눈 선색 #e8e8eb 는 아주 옅어 레이저 프린터에서 날아갈 수 있다 — 이것과 손글씨 크기만 실물. 실제 출제 배선은 범위 밖(시연 지면만).",
    codex:
      "내부→실물: 4mm·72mm·16/24/32mm 는 내부로 끝나지만 옅은 모눈의 복사 후 잔존과 세 칸의 손풀이는 남는다.",
  },
  "template-a-t2-20261020": {
    verdict: "실물",
    sheet: "math-templates",
    line: "여섯 양식 첫 쪽 머리·남색 번호·풀이 칸이 잘림 없이 또렷하다",
    prep: "같은 25문항 시험지를 여섯 양식으로 바꿔 가며 첫 쪽 출력",
    how: "scripts/qa/print-templates/measure-template-t2.mjs(t2-production.tsx·t2-specimen.ts)를 현재 main 에서 재실행: 여섯 양식 × 1·2단 × 짧은·긴 혼합 25문항의 첫 쪽·마지막 쪽. 판정: 번호 1~25 누락·중복·역순 0, 정보표·수식·분수·보기·도형·풀이 공간의 가로 넘침·본문 이탈 0, 1단 워크북 오른쪽 풀이·1단 자습 문항 아래 85px 모눈 존재, 둘째 쪽 머리(LegacyPrintHeader)·빈 정보/개념 상자 미출력 유지, 남색 #1b2a4e 번호·윗선 대비비 계산(종이 위 ≥7:1). 스마트 여백 균등 몫은 scripts/qa/print-spacing 하네스로 같은 시험지에서. C2 여섯 항목의 남은 확인(9색·시험 종류 없음·날짜 숨김·이어지는 쪽 머리)을 같은 실행에 묶는다. 승계(옛 print-info-color-20261019): 밝은 색(사이언·주황·노랑) 위에서 정보줄의 제목·학교·날짜가 흐리지 않고, 날짜 표시를 끄면 정보줄에도 시험일이 없다 — 같은 실행에서 함께 잰다.",
    paper: [1],
    remainder: "옅은 본문·쓰기 선이 흑백 출력에서 보이는지",
    notes:
      "10-20 이후 이 T2 가 첫 쪽 머리(T2PrintHeader)와 번호(흰 바탕 테두리)를 C2 에서 갈아 끼웠다 — print-c2-* 의 첫 쪽 판정은 사실상 이 항목에서 본다.",
    codex:
      "내부→실물: 번호·배치·균등 몫은 내부, 첫 쪽 정보표의 가는 선과 자습 모눈이 출력에 남는 조건은 대표 견본에 남긴다.",
  },
  "answer-quick-key-h2": {
    verdict: "실물",
    sheet: "answer-key",
    line: "빠른 채점표 번호가 빠짐·뒤섞임 없고 긴 답·분수가 칸 안에 든다",
    prep: "분수·긴 답 섞인 50문항을 정답만·정답과 해설 두 가지로 출력",
    how: "scripts/qa/print-templates/measure-h2-production.mjs(h2-production.tsx)로 25·50·100문항 × 정답만/정답·해설 × 1·2단 재측정. 판정: 번호 누락·중복·역순 0, 칸 가로 넘침 0, 이어지는 쪽 표 머리 반복, 정답만 판 해설 0, 정답·해설 판은 표 뒤 전 문항 해설, 수식 글자 computed color 가 기존 정답지 먹색과 같음. 넓은 답 축소는 measure-wide-answer.mjs 가 2026-10-20 에 이미 쟀다(24항까지 0.82배로 칸 안, 25항부터 번호 알림 — print-t2-details-consensus-20261020/wide-answer.json) — 항목의 «브라우저에서 잰 적이 없다»는 낡은 문장이다. HWPX 는 내보낸 ZIP 의 XML 에서 채점표 표의 번호·답 차례를 문자열로 확인.",
    paper: [6],
    remainder: "한글에서 HWPX 를 열어 채점표의 번호·답 차례가 그대로인지",
    notes: "남는 것은 종이가 아니라 한글 앱 — hwpx 묶음 한 줄로 옮겨도 된다.",
    codex:
      "내부→실물: 한글에서 표를 다시 조판한 뒤 번호와 답이 맞는지가 조건이다 — XML 검사는 긴 수식 뒤 행·칸 밀림을 놓친다.",
  },
  "question-smart-spacing-20261020": {
    verdict: "내부",
    sheet: "math-templates",
    line: "문항마다 풀이 여백이 같고 번호가 차례대로 빠짐없이 이어진다",
    prep: "짧은·긴 문항 섞인 25문항을 스마트 여백 2단으로 출력",
    how: "scripts/qa/print-spacing/(measure.mjs·compare.mjs·summarize.mjs)를 현재 main 에서 재실행: 정통·모던(+T2 뒤 나머지 네 양식) × 1·2단 × 짧은/혼합 25문항, 좁게·보통·넓게·최대·스마트, 옛 spacing 4 저장본, 마지막 단에 한 문항. 판정: 같은 단 안 배정 몫(allocated) 최대−최소 ≤1px, 첫 문항 상단 정렬, 번호 순서·누락 0, 잘림 0, 상한 뒤 남은 공간이 몫에 안 섞임, 미리보기 쪽 수 = Chromium page.pdf 쪽 수.",
    notes:
      "종이에서 쪽 나눔이 달라지는 것은 인쇄 배율이 100%가 아닐 때뿐 — 체크리스트 머리의 공통 주의로 둘 것.",
  },
  "exam-report-four-styles-H1-20261019": {
    verdict: "내부",
    sheet: "exam-report",
    line: "H1 성적표 첫 쪽에 점수·재시험·문의가 남고 다음 쪽엔 오답만 잇는다",
    prep: "반 지면 설정에서 H1 저장 후 오답 많은 학생 성적표를 흑백 출력",
    how: "이미 104벌 Chromium PDF(배경 켬) 통과(exam-report-four-styles-codex-20261019.md · scripts/qa/exam-report-styles.mjs). 남은 내부 확인: 제품 정본 buildExamReportPaperHtml → buildPdf 로 H1 × 긴 문장·오답 10/16/20·결시·미채점·만점·0점을 printBackground:false 로 다시 뽑아 회색조 PNG + 텍스트 층 검사. 판정: 첫 쪽에 문장·점수·맞힌 수·추이·재시험·문의 블록 존재·겹침 0, 이어지는 쪽에는 오답 행만, 오답 번호 누락·중복·역순 0, 최소 글자 9pt, 말줄임 0, ○·✕·결시·미채점·원점수·만점이 배경 없이도 글자로 남음, 결시 추이 선 끊김. 옛 확정 보관 PDF 는 SHA 불변. 저장·확정 흐름은 로컬 DB/PGlite 로(공유 DB 쓰기 금지). 승계(옛 exam-report-styles): 네 양식 모두 글자 9pt 이상, 결시 추이 선이 끊기지 않음, 전체 정오 번호·기호가 빠짐없음 — 같은 실행에서 함께 잰다. 비교 시안의 숫자만 구성은 제품으로 넓히지 않는다. 승계(옛 exam-report-hifi): H1 본문의 긴 이름·원장님 문장이 잘리지 않는다.",
    notes:
      "정오 표지가 색이 아니라 글리프(○·✕)라 배경 끔·회색조 렌더로 판정이 닫힌다. 지난 갤러리·CSV 는 다른 기계(/Users/pss/Desktop/creative)에 있다. exam-report-styles 의 «결시 추이 끊김»도 여기서 같이 잰다.",
  },
  "exam-report-four-styles-letter-20261019": {
    verdict: "내부",
    sheet: "exam-report",
    line: "편지형 성적표의 긴 문장이 줄지 않고 첫 쪽에 점수·문의가 남는다",
    prep: "반 지면 설정에서 편지형 저장 후 긴 문장 학생 성적표 출력",
    how: "이미 104벌 Chromium PDF(배경 켬) 통과(exam-report-four-styles-codex-20261019.md · scripts/qa/exam-report-styles.mjs). 남은 내부 확인: 제품 정본 buildExamReportPaperHtml → buildPdf 로 편지형 × 긴 문장·오답 10/16/20·결시·미채점·만점·0점을 printBackground:false 로 다시 뽑아 회색조 PNG + 텍스트 층 검사. 판정: 첫 쪽에 문장·점수·맞힌 수·추이·재시험·문의 블록 존재·겹침 0, 이어지는 쪽에는 오답 행만, 오답 번호 누락·중복·역순 0, 최소 글자 9pt, 말줄임 0, ○·✕·결시·미채점·원점수·만점이 배경 없이도 글자로 남음, 결시 추이 선 끊김. 옛 확정 보관 PDF 는 SHA 불변. 저장·확정 흐름은 로컬 DB/PGlite 로(공유 DB 쓰기 금지). 승계(옛 exam-report-styles): 네 양식 모두 글자 9pt 이상, 결시 추이 선이 끊기지 않음, 전체 정오 번호·기호가 빠짐없음 — 같은 실행에서 함께 잰다. 비교 시안의 숫자만 구성은 제품으로 넓히지 않는다.",
    notes:
      "정오 표지가 색이 아니라 글리프(○·✕)라 배경 끔·회색조 렌더로 판정이 닫힌다. 지난 갤러리·CSV 는 다른 기계(/Users/pss/Desktop/creative)에 있다. exam-report-styles 의 «결시 추이 끊김»도 여기서 같이 잰다.",
  },
  "exam-report-four-styles-grid-20261019": {
    verdict: "내부",
    sheet: "exam-report",
    line: "정오 격자형의 ○·✕와 번호가 흑백에서도 빠짐없이 갈린다",
    prep: "반 지면 설정에서 정오 격자형 저장 후 결시 섞인 반 출력",
    how: "이미 104벌 Chromium PDF(배경 켬) 통과(exam-report-four-styles-codex-20261019.md · scripts/qa/exam-report-styles.mjs). 남은 내부 확인: 제품 정본 buildExamReportPaperHtml → buildPdf 로 정오 격자형 × 긴 문장·오답 10/16/20·결시·미채점·만점·0점을 printBackground:false 로 다시 뽑아 회색조 PNG + 텍스트 층 검사. 판정: 첫 쪽에 문장·점수·맞힌 수·추이·재시험·문의 블록 존재·겹침 0, 이어지는 쪽에는 오답 행만, 오답 번호 누락·중복·역순 0, 최소 글자 9pt, 말줄임 0, ○·✕·결시·미채점·원점수·만점이 배경 없이도 글자로 남음, 결시 추이 선 끊김. 옛 확정 보관 PDF 는 SHA 불변. 저장·확정 흐름은 로컬 DB/PGlite 로(공유 DB 쓰기 금지). 승계(옛 exam-report-styles): 네 양식 모두 글자 9pt 이상, 결시 추이 선이 끊기지 않음, 전체 정오 번호·기호가 빠짐없음 — 같은 실행에서 함께 잰다. 비교 시안의 숫자만 구성은 제품으로 넓히지 않는다.",
    notes:
      "정오 표지가 색이 아니라 글리프(○·✕)라 배경 끔·회색조 렌더로 판정이 닫힌다. 지난 갤러리·CSV 는 다른 기계(/Users/pss/Desktop/creative)에 있다. exam-report-styles 의 «결시 추이 끊김»도 여기서 같이 잰다.",
  },
  "exam-report-four-styles-ledger-20261019": {
    verdict: "내부",
    sheet: "exam-report",
    line: "장부형 오답 표가 이름표 열까지 잘림 없이 다음 쪽에 잇는다",
    prep: "반 지면 설정에서 장부형 저장 후 오답 20개 학생 성적표 출력",
    how: "이미 104벌 Chromium PDF(배경 켬) 통과(exam-report-four-styles-codex-20261019.md · scripts/qa/exam-report-styles.mjs). 남은 내부 확인: 제품 정본 buildExamReportPaperHtml → buildPdf 로 장부형 × 긴 문장·오답 10/16/20·결시·미채점·만점·0점을 printBackground:false 로 다시 뽑아 회색조 PNG + 텍스트 층 검사. 판정: 첫 쪽에 문장·점수·맞힌 수·추이·재시험·문의 블록 존재·겹침 0, 이어지는 쪽에는 오답 행만, 오답 번호 누락·중복·역순 0, 최소 글자 9pt, 말줄임 0, ○·✕·결시·미채점·원점수·만점이 배경 없이도 글자로 남음, 결시 추이 선 끊김. 옛 확정 보관 PDF 는 SHA 불변. 저장·확정 흐름은 로컬 DB/PGlite 로(공유 DB 쓰기 금지). 승계(옛 exam-report-styles): 네 양식 모두 글자 9pt 이상, 결시 추이 선이 끊기지 않음, 전체 정오 번호·기호가 빠짐없음 — 같은 실행에서 함께 잰다. 비교 시안의 숫자만 구성은 제품으로 넓히지 않는다.",
    notes:
      "정오 표지가 색이 아니라 글리프(○·✕)라 배경 끔·회색조 렌더로 판정이 닫힌다. 지난 갤러리·CSV 는 다른 기계(/Users/pss/Desktop/creative)에 있다. exam-report-styles 의 «결시 추이 끊김»도 여기서 같이 잰다.",
  },
  "print-c2-pyeongga-20261019": {
    verdict: "내부",
    sheet: "math-templates",
    line: "평가원 양식 머리·번호 글자가 색을 바꿔도 흑백에서 또렷이 읽힌다",
    prep: "평가원 양식·노랑 색으로 2쪽 넘는 시험지를 흑백 출력",
    how: "scripts/qa/print-color-impl.mjs(+ print-info-color-hifi.mjs)를 현재 main 에서 재실행: 평가원 × 기본 남색 포함 9색 × 시험 종류 있음/없음 × 날짜 켬/끔 × 1·2단 × 연산 회차·긴 제목/개념/전략 × 첫 쪽/이어지는 쪽. 판정: 머리·번호 글자 대비비를 컬러와 회색조(상대 휘도) 양쪽에서 계산해 ≥4.5:1(선택색 위 inkOnColor · 종이 위 readablePaperColor), 찍힌 정보 칸 집합 = templateFields 계약, «없음»·날짜 끔이면 그 텍스트 0, 넘침·겹침·문항 누락 0, PDF 쪽 수 = 실측 쪽 수. HWPX: 생성 ZIP 의 XML 에서 rect faceColor = 선택색, 시험 종류 텍스트 존재. 승계(옛 print-info-color-20261019): 밝은 색(사이언·주황·노랑) 위에서 정보줄의 제목·학교·날짜가 흐리지 않고, 날짜 표시를 끄면 정보줄에도 시험일이 없다 — 같은 실행에서 함께 잰다.",
    paperExtra: [6],
    remainder:
      "한글에서 평가원 양식 HWPX 를 열어 머리 색 면·시험 종류 칸이 보이는지",
    notes:
      "첫 쪽 머리·번호는 10-20 T2(template-a-t2-20261020)가 갈아 끼웠다 — C2 «선택색 머리 면»은 지금 이어지는 쪽 머리(LegacyPrintHeader)에만 남는다. 여섯 항목 + template-a-t2 + paper-readable-accent 를 한 번 실행으로 묶고, 한글 앱 확인도 여섯을 한 줄로 합칠 것. Codex: 첫 쪽 T2 머리는 선만 있어 faceColor 한 번 검출로는 부족하다 — 색이 들어갈 부위·크기를 정하고 XML 장식 좌표·폭·높이를 CSS 와 짝지어 판정한다.",
  },
  "print-c2-jeongtong-20261019": {
    verdict: "내부",
    sheet: "math-templates",
    line: "정통 양식 머리·번호 글자가 색을 바꿔도 흑백에서 또렷이 읽힌다",
    prep: "정통 양식·노랑 색으로 2쪽 넘는 시험지를 흑백 출력",
    how: "scripts/qa/print-color-impl.mjs(+ print-info-color-hifi.mjs)를 현재 main 에서 재실행: 정통 × 기본 남색 포함 9색 × 시험 종류 있음/없음 × 날짜 켬/끔 × 1·2단 × 연산 회차·긴 제목/개념/전략 × 첫 쪽/이어지는 쪽. 판정: 머리·번호 글자 대비비를 컬러와 회색조(상대 휘도) 양쪽에서 계산해 ≥4.5:1(선택색 위 inkOnColor · 종이 위 readablePaperColor), 찍힌 정보 칸 집합 = templateFields 계약, «없음»·날짜 끔이면 그 텍스트 0, 넘침·겹침·문항 누락 0, PDF 쪽 수 = 실측 쪽 수. HWPX: 생성 ZIP 의 XML 에서 rect faceColor = 선택색, 시험 종류 텍스트 존재. 승계(옛 print-info-color-20261019): 밝은 색(사이언·주황·노랑) 위에서 정보줄의 제목·학교·날짜가 흐리지 않고, 날짜 표시를 끄면 정보줄에도 시험일이 없다 — 같은 실행에서 함께 잰다.",
    paperExtra: [6],
    remainder:
      "한글에서 정통 양식 HWPX 를 열어 머리 색 면·시험 종류 칸이 보이는지",
    notes:
      "첫 쪽 머리·번호는 10-20 T2(template-a-t2-20261020)가 갈아 끼웠다 — C2 «선택색 머리 면»은 지금 이어지는 쪽 머리(LegacyPrintHeader)에만 남는다. 여섯 항목 + template-a-t2 + paper-readable-accent 를 한 번 실행으로 묶고, 한글 앱 확인도 여섯을 한 줄로 합칠 것. Codex: 첫 쪽 T2 머리는 선만 있어 faceColor 한 번 검출로는 부족하다 — 색이 들어갈 부위·크기를 정하고 XML 장식 좌표·폭·높이를 CSS 와 짝지어 판정한다.",
  },
  "print-c2-modern-20261019": {
    verdict: "내부",
    sheet: "math-templates",
    line: "모던 양식 머리·번호 글자가 색을 바꿔도 흑백에서 또렷이 읽힌다",
    prep: "모던 양식·노랑 색으로 2쪽 넘는 시험지를 흑백 출력",
    how: "scripts/qa/print-color-impl.mjs(+ print-info-color-hifi.mjs)를 현재 main 에서 재실행: 모던 × 기본 남색 포함 9색 × 시험 종류 있음/없음 × 날짜 켬/끔 × 1·2단 × 연산 회차·긴 제목/개념/전략 × 첫 쪽/이어지는 쪽. 판정: 머리·번호 글자 대비비를 컬러와 회색조(상대 휘도) 양쪽에서 계산해 ≥4.5:1(선택색 위 inkOnColor · 종이 위 readablePaperColor), 찍힌 정보 칸 집합 = templateFields 계약, «없음»·날짜 끔이면 그 텍스트 0, 넘침·겹침·문항 누락 0, PDF 쪽 수 = 실측 쪽 수. HWPX: 생성 ZIP 의 XML 에서 rect faceColor = 선택색, 시험 종류 텍스트 존재. 승계(옛 print-info-color-20261019): 밝은 색(사이언·주황·노랑) 위에서 정보줄의 제목·학교·날짜가 흐리지 않고, 날짜 표시를 끄면 정보줄에도 시험일이 없다 — 같은 실행에서 함께 잰다.",
    paperExtra: [6],
    remainder:
      "한글에서 모던 양식 HWPX 를 열어 머리 색 면·시험 종류 칸이 보이는지",
    notes:
      "첫 쪽 머리·번호는 10-20 T2(template-a-t2-20261020)가 갈아 끼웠다 — C2 «선택색 머리 면»은 지금 이어지는 쪽 머리(LegacyPrintHeader)에만 남는다. 여섯 항목 + template-a-t2 + paper-readable-accent 를 한 번 실행으로 묶고, 한글 앱 확인도 여섯을 한 줄로 합칠 것. Codex: 첫 쪽 T2 머리는 선만 있어 faceColor 한 번 검출로는 부족하다 — 색이 들어갈 부위·크기를 정하고 XML 장식 좌표·폭·높이를 CSS 와 짝지어 판정한다.",
  },
  "print-c2-workbook-20261019": {
    verdict: "내부",
    sheet: "math-templates",
    line: "워크북 양식 머리·번호 글자가 색을 바꿔도 흑백에서 또렷이 읽힌다",
    prep: "워크북 양식·노랑 색으로 2쪽 넘는 시험지를 흑백 출력",
    how: "scripts/qa/print-color-impl.mjs(+ print-info-color-hifi.mjs)를 현재 main 에서 재실행: 워크북 × 기본 남색 포함 9색 × 시험 종류 있음/없음 × 날짜 켬/끔 × 1·2단 × 연산 회차·긴 제목/개념/전략 × 첫 쪽/이어지는 쪽. 판정: 머리·번호 글자 대비비를 컬러와 회색조(상대 휘도) 양쪽에서 계산해 ≥4.5:1(선택색 위 inkOnColor · 종이 위 readablePaperColor), 찍힌 정보 칸 집합 = templateFields 계약, «없음»·날짜 끔이면 그 텍스트 0, 넘침·겹침·문항 누락 0, PDF 쪽 수 = 실측 쪽 수. HWPX: 생성 ZIP 의 XML 에서 rect faceColor = 선택색, 시험 종류 텍스트 존재. 워크북은 유형·전략 상자 텍스트 존재와 넘침 0 을 더 본다. 승계(옛 print-info-color-20261019): 밝은 색(사이언·주황·노랑) 위에서 정보줄의 제목·학교·날짜가 흐리지 않고, 날짜 표시를 끄면 정보줄에도 시험일이 없다 — 같은 실행에서 함께 잰다.",
    paperExtra: [6],
    remainder:
      "한글에서 워크북 양식 HWPX 를 열어 머리 색 면·시험 종류 칸이 보이는지",
    notes:
      "첫 쪽 머리·번호는 10-20 T2(template-a-t2-20261020)가 갈아 끼웠다 — C2 «선택색 머리 면»은 지금 이어지는 쪽 머리(LegacyPrintHeader)에만 남는다. 여섯 항목 + template-a-t2 + paper-readable-accent 를 한 번 실행으로 묶고, 한글 앱 확인도 여섯을 한 줄로 합칠 것. Codex: 첫 쪽 T2 머리는 선만 있어 faceColor 한 번 검출로는 부족하다 — 색이 들어갈 부위·크기를 정하고 XML 장식 좌표·폭·높이를 CSS 와 짝지어 판정한다.",
  },
  "print-c2-jaseup-20261019": {
    verdict: "내부",
    sheet: "math-templates",
    line: "자습 양식 머리·번호 글자가 색을 바꿔도 흑백에서 또렷이 읽힌다",
    prep: "자습 양식·노랑 색으로 2쪽 넘는 시험지를 흑백 출력",
    how: "scripts/qa/print-color-impl.mjs(+ print-info-color-hifi.mjs)를 현재 main 에서 재실행: 자습 × 기본 남색 포함 9색 × 시험 종류 있음/없음 × 날짜 켬/끔 × 1·2단 × 연산 회차·긴 제목/개념/전략 × 첫 쪽/이어지는 쪽. 판정: 머리·번호 글자 대비비를 컬러와 회색조(상대 휘도) 양쪽에서 계산해 ≥4.5:1(선택색 위 inkOnColor · 종이 위 readablePaperColor), 찍힌 정보 칸 집합 = templateFields 계약, «없음»·날짜 끔이면 그 텍스트 0, 넘침·겹침·문항 누락 0, PDF 쪽 수 = 실측 쪽 수. HWPX: 생성 ZIP 의 XML 에서 rect faceColor = 선택색, 시험 종류 텍스트 존재. 승계(옛 print-info-color-20261019): 밝은 색(사이언·주황·노랑) 위에서 정보줄의 제목·학교·날짜가 흐리지 않고, 날짜 표시를 끄면 정보줄에도 시험일이 없다 — 같은 실행에서 함께 잰다.",
    paperExtra: [6],
    remainder:
      "한글에서 자습 양식 HWPX 를 열어 머리 색 면·시험 종류 칸이 보이는지",
    notes:
      "첫 쪽 머리·번호는 10-20 T2(template-a-t2-20261020)가 갈아 끼웠다 — C2 «선택색 머리 면»은 지금 이어지는 쪽 머리(LegacyPrintHeader)에만 남는다. 여섯 항목 + template-a-t2 + paper-readable-accent 를 한 번 실행으로 묶고, 한글 앱 확인도 여섯을 한 줄로 합칠 것. Codex: 첫 쪽 T2 머리는 선만 있어 faceColor 한 번 검출로는 부족하다 — 색이 들어갈 부위·크기를 정하고 XML 장식 좌표·폭·높이를 CSS 와 짝지어 판정한다.",
  },
  "print-c2-yuhyung-20261019": {
    verdict: "내부",
    sheet: "math-templates",
    line: "유형 양식 머리·번호 글자가 색을 바꿔도 흑백에서 또렷이 읽힌다",
    prep: "유형 양식·노랑 색으로 2쪽 넘는 시험지를 흑백 출력",
    how: "scripts/qa/print-color-impl.mjs(+ print-info-color-hifi.mjs)를 현재 main 에서 재실행: 유형 × 기본 남색 포함 9색 × 시험 종류 있음/없음 × 날짜 켬/끔 × 1·2단 × 연산 회차·긴 제목/개념/전략 × 첫 쪽/이어지는 쪽. 판정: 머리·번호 글자 대비비를 컬러와 회색조(상대 휘도) 양쪽에서 계산해 ≥4.5:1(선택색 위 inkOnColor · 종이 위 readablePaperColor), 찍힌 정보 칸 집합 = templateFields 계약, «없음»·날짜 끔이면 그 텍스트 0, 넘침·겹침·문항 누락 0, PDF 쪽 수 = 실측 쪽 수. HWPX: 생성 ZIP 의 XML 에서 rect faceColor = 선택색, 시험 종류 텍스트 존재. 승계(옛 print-info-color-20261019): 밝은 색(사이언·주황·노랑) 위에서 정보줄의 제목·학교·날짜가 흐리지 않고, 날짜 표시를 끄면 정보줄에도 시험일이 없다 — 같은 실행에서 함께 잰다.",
    paperExtra: [6],
    remainder:
      "한글에서 유형 양식 HWPX 를 열어 머리 색 면·시험 종류 칸이 보이는지",
    notes:
      "첫 쪽 머리·번호는 10-20 T2(template-a-t2-20261020)가 갈아 끼웠다 — C2 «선택색 머리 면»은 지금 이어지는 쪽 머리(LegacyPrintHeader)에만 남는다. 여섯 항목 + template-a-t2 + paper-readable-accent 를 한 번 실행으로 묶고, 한글 앱 확인도 여섯을 한 줄로 합칠 것. Codex: 첫 쪽 T2 머리는 선만 있어 faceColor 한 번 검출로는 부족하다 — 색이 들어갈 부위·크기를 정하고 XML 장식 좌표·폭·높이를 CSS 와 짝지어 판정한다.",
  },
  "exam-study-original-graphs-20261018": {
    verdict: "내부",
    sheet: "exam-study",
    line: "기출 대비 그래프의 눈금·점 이름·길이가 화면과 같고 잘리지 않는다",
    prep: "학교별 내신 대비에서 그림 있는 유형을 만들어 2단으로 출력",
    how: "기출 대비 생성은 결정적(src/lib/examStudy · 유료 모델 없음). 그림 필수 가족을 generateExamStudy 로 고정 seed 생성 → ExamPracticeWorkspace 가 쓰는 WorksheetPrint 로 1·2단 Chromium A4 렌더(Vite 하네스 또는 로그인한 로컬 dev). 판정: 화면 SVG 와 지면 SVG 바이트 동일, 그림 bbox 가 단 안·다음 문항과 겹침 0, 그림 라벨(labelTexts — <text> 만 세지 말 것)에 공개 조건의 눈금·점 이름·길이 전부 포함, 음영 영역 path 존재.",
    notes:
      "그림 정보의 «뜻이 맞나»는 엔진의 조건 검산 몫이고 지면은 같은 SVG 를 싣는지만 본다.",
  },
  "exam-study-native-written-20261018": {
    verdict: "내부",
    sheet: "exam-study",
    line: "서술형 학생용엔 답·기준이 없고, 교사용엔 배점이 잘림 없이 잇는다",
    prep: "기출 대비 서술형 연습을 학생용·정답과 해설 포함으로 각각 출력",
    how: "서술형 가족을 생성해 학생용·정답과 해설 포함 두 판을 같은 WorksheetPrint 경로로 Chromium A4 렌더. 판정: 학생 판 DOM 에 정답·채점 기준·부분점수 텍스트 0, 풀이 공간 높이가 기준(WritingArea mm) 이상, 교사 판에 단계별 배점·허용 풀이·오류 항목 수 = rubric 항목 수, 본문 영역 이탈 0, 이어지는 쪽에서 해설이 끊기지 않고 순서대로.",
  },
  "exam-report-v2-20261209": {
    verdict: "실물",
    sheet: "exam-report",
    line: "v2 네 쪽이 흑백에서도 글자로 읽히고 1쪽이 넘치지 않는다",
    prep: "/dev/exam-report-v2 예시와 실제 반 v2 성적표를 A4 100% 흑백으로 출력",
    how: "내부로 먼저: buildExamReportPaperHtml(format V2) → buildPdf(자체 글꼴 모드)로 예시 · 긴 이름 · 긴 문장 · 45문항 · 다시 보기 켬을 뽑아 printBackground:false 회색조 PNG 와 텍스트 층 검사. 판정: 1쪽 블록 겹침 · 이탈 0, 쪽 수 = 요약 1 + 추세 0/1 + 문항표 ⌈n/30⌉ + 다시 보기, ○ · ✕ · ▲ · ▼ · 띠 문장이 텍스트 층에 있음, 금지 낱말(등수 · 백분위 · 등급) 0. 그다음 종이.",
    hold: "흑백 레이저에서 띠의 옅은 회색 · 점선 반 평균 · 막대 위 반 평균 눈금이 구별되는지는 종이만 안다 — 원장님 실물 검수.",
    notes:
      "Hi-fi H1-a(2026-12-09 원장님). 재시험 원천(원기록 연결)이 DB 에 없어 학기 기록의 «재시험 뒤» 열과 재시험 날짜 줄은 숨는다(계획서 §15.6).",
  },
  "exam-report-v2-units-20261209": {
    verdict: "실물",
    sheet: "exam-report",
    line: "소단원이 많아도 1쪽이 넘치지 않고, 41자 이름은 한 줄 · 묶음은 «첫 ~ 끝»",
    prep: "/dev/exam-report-v2 의 소단원 13 · 19 · 32개 상황을 한마디 4줄 · 반 평균 켬으로 A4 100% 흑백 출력",
    how: "내부로 먼저: e2e/exam-report-v2-note/units.spec.ts 가 Chromium 에서 일곱 상황(13×41 · 19×41 · 두 줄 이름 9+1 · 세 줄 이름 6 · 32×41 묶음 · 32×22 묶음 · 차례 모름)의 막대 높이가 판정 몫 안이고, 이름이 단원표 길이인 다섯 상황은 모든 쪽에 v2ReportOverflow = 0, 묶지 않으면 이름 한 줄, 반 평균 눈금이 제 막대 줄 안을 잰다. 상한을 40 으로 바꾸면 묶음 셋이 빨갛다(변이 확인). 그다음 종이.",
    hold: "좁아진 띠 · 촘촘한 막대 사이의 벽돌색 눈금이 흑백 레이저에서 이웃 막대와 구별되는지는 종이만 안다 — 원장님 실물 검수.",
    notes:
      "원장님 2026-12-09: (가) 오른쪽 긴 열 · 넘치면 (B) 교육과정 차례대로 묶음(묶음마다 10개 이하 · 이름은 양 끝 소단원). 차례는 발행본 고정본의 unitOrder, 옛 발행본(칸 없음)은 문항 번호 순 — 은행 단원으로 대신 채우지 않는다(이미 확정한 v2 성적표의 지문 보존 · 리드 2026-12-09). 판 이름 report-v2-h1a 는 올리지 않았다(올리면 모든 v2 확정본이 «바뀜»으로 풀린다) — 그래서 이 판 이름의 확정 PDF 에는 두 짜임(띠가 아래 · 오른쪽 긴 열)이 섞인다.",
  },
  "exam-report-v2-note-symbols-20261209": {
    verdict: "실물",
    sheet: "exam-report",
    line: "성적표 한마디의 글 기호와 뒷장 오답 표시가 빈 네모 없이 읽힌다",
    prep: "글 기호를 넣은 확정 성적표의 1쪽과 3쪽을 A4 실제 크기로 출력합니다.",
    how: "확정 PDF와 인쇄물에서 한마디의 수학 기호와 괄호 글자 크기, 줄 간격, 3쪽의 ✕ 표시를 대조합니다.",
    hold: "확정 성적표의 기호는 같은 성적표를 출력할 때 함께 확인합니다.",
  },
  "exam-report-confirmed-print": {
    verdict: "내부",
    sheet: "exam-report",
    line: "확정 성적표와 반 인쇄의 그 학생 쪽이 같고, 반 격자는 가로 한 장",
    prep: "채점 끝난 반에서 한 명을 확정한 뒤 반 전체 인쇄를 출력",
    how: "로컬 DB(docker 또는 PGlite)에 채점 끝난 반 fixture → 성적표 작업실에서 요약 확정·확정 전 포함 반 인쇄(scripts/qa/exam-report-screen-impl.mjs + exam-report-screen-impl-fixture.tsx 재사용). 판정: 문장 없음·상한 길이·긴 이름·오답 많음에서 첫 쪽 블록 겹침·이탈 0, 풀이 텍스트 0, C2 쪽 크기 가로 A4(842×595pt), printBackground:false 에서 정오 표지 글자 존재, 확정 학생의 반 인쇄 쪽 = 확정 PDF 쪽(텍스트 층·래스터 해시), 옛 M1 보관본 쪽 수·바이트 불변. 공유 DB 는 읽기만 — 확정은 쓰기라 로컬에서. 승계(옛 exam-report-hifi): C2 반 정오 격자의 가로 A4 · 배경 인쇄를 꺼도 정오 기호·수치가 남음 · 아주 긴 이름·문장이 잘리지 않음을 함께 잰다.",
    remainder:
      "반 정오 격자(가로 A4)가 프린터에서 줄거나 돌지 않고 한 장에 찍히는지",
    notes:
      "세로·가로가 섞인 인쇄를 프린터 드라이버가 어떻게 받는지는 종이만 안다. 실제 반 자료로 확정하려면 공유 DB 쓰기가 필요하니 내부 확인은 fixture 로.",
  },
  "math-question-content-repair-20261018": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "고친 도형 문항의 그림·조건이 맞고 학생용에 답이 없다",
    prep: "고친 초4 도형 문항 17개를 담아 학생용·교사용 출력",
    how: "수정 17행은 공유 DB 에 적용됨(math-question-formats-20261018/completion.md · content-repair-r3/). 공유 DB 에서 17행을 읽어 scripts/qa/bank/capture-question-content-paper.mjs(question-content-paper.tsx)로 학생용·교사용 A4 렌더. 판정: ① 이등변삼각형 선택 — 보기 도형마다 SVG 좌표로 변 길이를 재 정답 하나 ② 사다리꼴 오답 보기 둘의 변 기울기 평행쌍 0 ③ 수선 개수 = 본문 수, 직각 표지 bbox 겹침 0 ④ 정다각형 «모든 변·모든 각» 문구 존재·잘림 0 ⑤ 학생 판 정답·해설 텍스트 0, 교사 판 그림 바이트 = 학생 판 그림. scripts/qa/bank/math-question-repair.test.ts 가 수정 조건을 이미 박아 둔다.",
    notes:
      "판정이 «도형이 수학적으로 맞나·지면에 다 나오나»라 종이에서 더 알 것이 없다.",
  },
  "math-question-format-picker-20261018": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "형식을 바꾼 문항이 바꾼 모양(객관/단답)으로 나오고 자리가 그대로",
    prep: "시험지에서 한 문항은 객관→단답, 한 문항은 단답→객관으로 바꿔 출력",
    how: "로컬에서 시험지 만들기(ExamBuilder · QuestionFormatPicker)로 객관→단답·단답→객관 전환 후 저장 → /tests/{id}/print 를 Chromium A4 렌더. 저장은 쓰기라 로컬 DB/PGlite 에서(공유 DB 문항은 읽어 와 쓴다). 판정: 문항 수·자리 불변, 지면 본문·보기 = 고른 형제 행의 content·choices, 교사 판 정답 = 그 행의 answer·보기 번호, 학생 판 정답·해설·형식 창 텍스트 0, 형제 중복이 있는 옛 저장본은 저장된 차례·중복 그대로. API 쪽은 live-api-readback.json 이 이미 확인.",
  },
  "math-question-bounded-reinforcement-20261018": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "보강 문항의 보기·그림·단위가 다 보이고 기준은 교사용에만 있다",
    prep: "보강된 단원 하나로 서술형 섞인 시험지를 학생·교사용 출력",
    how: "146표현(19단원)은 공유 DB 에 적재됐고 TestPrint 로 38 PDF·107쪽 자동 검사 통과(print-final.json — 잘림 0·렌더 오류 0·교사 표식 누출 0). 현재 main 에서 같은 경로로 재실행하고 판정을 더한다: 보기 자체가 조건인 객관식의 지면 보기 수 = 저장 choices 수, 그림·수식·단위 잘림 0, 서술형 답란 높이 ≥ 기준, 채점 기준·부분점수·해설은 교사 판에만, f33/f39 행의 형식이 단답뿐(DB 읽기).",
    notes:
      "항목의 «별도 Claude 실행 검토를 받을 최종 manifest»는 이미 승인·적재됐다(completion.md 2026-10-18).",
  },
  "answer-key-measured-pagination-20261018": {
    verdict: "내부",
    sheet: "answer-key",
    line: "긴 빠른 정답 뒤의 해설·채점 기준이 빠짐없이 번호대로 잇는다",
    prep: "서술형 12문항 시험지의 정답·해설지를 출력",
    how: "scripts/qa/measure-answerkey-overflow.tsx --with-solution 으로 /tests/{id}/print 정답지(TestPrint)를 측정 — 사다리꼴 17문항 혼합·서술형 12문항(보강 적재 행, 공유 DB 읽기; math-bank-reinforcement-20261018 의 root-capture-paper.mjs 픽스처 재사용). 판정: .answerSolutions 밖으로 밀린 해설 0(overflow:hidden 이라 밀리면 통째로 사라진다), 세 번째 단 0, 장당 ≤8항목, 빠른 정답·해설·채점 기준 번호 연속, 쪽 계산 중 인쇄 단추 비활성(RTL).",
  },
  "math-bank-g4-repeat-20261018": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "초4 새 도형 문항의 그림 값과 물음이 맞고 학생용에 답이 없다",
    prep: "초4 정삼각형·사다리꼴 차시로 시험지를 만들어 학생·교사용 출력",
    how: "적재된 초4 4차시 새 문형을 공유 DB 에서 읽어 math-bank-reinforcement-20261018 의 g4-inspect-a4.cjs · root-capture-paper.mjs 로 학생·교사 A4 렌더(이미 18조합 86쪽 통과 — wave1-r5-print-validation.json, 현재 main 재실행). 판정: 넘침·잘림 0, KaTeX 오류 0, 그림 라벨 값 = 발문 조건 값, 그림·답란 겹침 0, 학생 판 정답·해설 0.",
  },
  "math-bank-native-descriptive-20261018": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "서술형 학생용엔 기준이 없고 교사용 부분점수 합이 배점과 같다",
    prep: "초4·중3 본래 서술형 12문항으로 학생·교사용 출력",
    how: "적재된 본래 서술형 12행(초4 6·중3 6)을 공유 DB 에서 읽어 같은 root-capture-paper.mjs 경로로 학생·교사 A4 렌더 + measure-answerkey-overflow.tsx. 판정: 학생 판 조건·수식·풀이 공간 잘림 0, 모범 답·기준 텍스트 0, 교사 판 문항별 모범 풀이·부분점수 항목 수 = rubric 기준 수, 부분점수 합 = totalPoints, 해설이 단·쪽 밖으로 밀림 0.",
  },
  "arithmetic-basic-preset-heading-20261016": {
    verdict: "내부",
    sheet: "arithmetic",
    line: "기초 연산 묶음 머리말이 담은 카드 이름 그대로 한 줄로 나온다",
    prep: "기초 연산에서 3 더하기·두 자리 덧셈 카드를 담아 2단 출력",
    how: "머리말 글자는 arithmeticOutput.test.ts 가 이미 단정. 추가로 연산대장 출력 경로(arithmeticOutput → WorksheetPrint, 2단)를 Vite 하네스(scripts/qa/arithmetic-notation-paper.mjs 계열)로 기초 연산 110유형 카드 이름 전수 렌더. 판정: 머리말 텍스트 = 담은 카드 이름(카드와 다른 직접 설정은 고정 수 포함), 머리말 줄 수 1(Range.getClientRects), 문항과 bbox 겹침 0, 여섯 양식 공통.",
  },
  "arithmetic-figure-first-20261016": {
    verdict: "내부",
    sheet: "arithmetic",
    line: "도형 그림의 x·숫자가 제 변·각 옆에 있고 머리말 번호가 맞다",
    prep: "삼각비·피타고라스·원 유형을 연산대장에 담아 2단 출력",
    how: "이 그림들은 2026-11-12~14 감사에서 Python FigureScene 으로 재컴파일됐다(arithmetic-figure-quality-20261112 — 68유형 26,693개). 그 감사의 생산 경로 재생(scripts/qa/arithmetic-figure-quality/ · arithmetic-full-figure-audit-*.ts)으로 현재 main 의 production.html/pdf 를 다시 만들고 여섯 양식 1·2단으로 렌더. 판정: 라벨 bbox 와 다른 선 잉크 겹침 0(audit-ink·labels), x·숫자가 자기 변·각에 대응(engine-proof), 좁은 자리 지시선 존재, 머리말 «[a~b]» 범위 = 실제 문항 번호, 그림 아래 한 줄(비·넓이·sin)이 그림과 답란 사이에서 잘림 0, 넘침 0.",
    notes:
      "치수 잔존 626개/451 ID 는 본문 줄로 남기는 설계라 결함으로 세지 말 것. 항목이 말하는 10-16 의 TS 그림은 지금 표시되지 않는다 — 현재 출력으로 판정.",
  },
  "arithmetic-figure-first-elementary-20261016": {
    verdict: "내부",
    sheet: "arithmetic",
    line: "초등 도형의 □가 숫자와 같은 크기로 겹침 없이 제자리에 있다",
    prep: "초4 각도·초5 넓이·초6 원 유형을 연산대장에 담아 출력",
    how: "arithmeticFigureFirstElementary.test.ts + scripts/qa/arithmetic-figure-necessity-elementary*.ts 로 42유형 5,025문항 전수 SVG 검사. 판정: □ 사각형 높이·획 굵기 = 같은 그림 숫자 글리프 높이·획(±0.5px), 각 □ 옆 «°» 0, □ bbox 와 호·꼭짓점·같음 표시·직각 표시 겹침 0, 높이 안쪽 «□ cm» 와 점선 간격 ≥2px, 20°·25° 지시선이 변과 교차 0, 둘레·넓이 메모 존재·문항 문장 0, 머리말 범위 = 번호. 연산대장 출력 경로로 A4 렌더해 넘침 0.",
    notes:
      "□ 를 글꼴이 아니라 도형으로 그려 프린터에 따라 달라질 것이 없다. 11-12~14 감사가 초등 도형도 다시 손봤으니 현재 출력으로 잰다.",
  },
  "arithmetic-center-angles-20261016": {
    verdict: "내부",
    sheet: "arithmetic",
    line: "내심·외심 머리말이 쪽 끝에 홀로 남지 않고 각도가 제 각 안에 있다",
    prep: "내심·외심 각도 유형을 연산대장에 담아 여러 쪽 출력",
    how: "내심·외심 14유형 159문항 전수 SVG(centerAngles · 11-12 재컴파일 결과 포함): 각도 숫자·x 라벨이 자기 각 안 또는 지시선 끝, 선 잉크 겹침 0. 연산대장 출력 경로로 여섯 양식 1·2단 여러 쪽 렌더: 머리말 범위 = 실제 번호, 머리말이 쪽·단의 마지막 요소로 홀로 남는 경우 0(머리말 다음 같은 단에 첫 문항 존재), 그림·답란 잘림 0.",
  },
  "arithmetic-paper-20261014": {
    verdict: "내부",
    sheet: "arithmetic",
    line: "연산 문제지에 정답이 없고 문제지·정답지 번호·회차가 맞다",
    prep: "(양식 항목에서 연산 회차를 담아 함께 본다)",
    how: "별도 `ArithmeticPaper`(`src/components/arithmetic/ArithmeticPaper.tsx` · 견본 `/dev/arithmetic/print`)를 12·24·40 밀도 각각 가로/세로·두 회차로 그려 검사: 문제지에 정답 0(학생 답 누출 0), 문제지·정답지의 번호·회차 일치, 밀도별 쪽 수. 현행 연산 지면(WorksheetPrint · C2)은 arithmetic-basic-preset-heading-20261016 · print-c2-*-20261019 · template-a-t2-20261020 이 따로 다룬다. 세로셈 자릿수 맞춤·정답 분리·회차 번호 일치는 C2 실행의 «2회차 40문항 + 빠른 정답지»에도 한 줄 넣는다.",
    codex:
      "낡음→내부: ArithmeticPaper 의 12·24·40 고정 밀도와 문제/답지 분리·회차는 C2 가 대신하지 못해 그대로 접근 가능하다.",
  },
  "product-display-name-20261014": {
    verdict: "내부",
    sheet: "other",
    line: "머리·꼬리말에 오늘 수학·오늘 영어가 띄어 쓰여 잘림 없이 찍힌다",
    prep: "수학 시험지·개념 백지·영어 학생용의 첫 쪽과 둘째 쪽 출력",
    how: "인쇄 부품 전수: 수학 시험지·정답지(PrintAnswerKeyPage)·개념 백지(PaperParts)·영어 학생/교사(EnglishPaper)·듣기(ListeningPrint)를 첫 쪽·이어지는 쪽으로 렌더(기존 RTL·Vite 하네스). 판정: 머리·꼬리말 텍스트에 «오늘 수학»/«오늘 영어»(띄어쓰기 포함) 존재, 찍히는 글자에 «오늘의수학» 0(주석 제외), 머리·꼬리 bbox 잘림 0, 저장된 학습지 제목·사용자 학원명은 입력값 그대로, 문항 번호·답란·쪽 나눔은 변경 전과 같음.",
  },
  "paper-readable-accent-20261005": {
    verdict: "내부",
    sheet: "math-templates",
    line: "노랑·사이언 색 시험지의 번호·총점·안내 글자가 흑백에서도 또렷하다",
    prep: "같은 시험지를 노랑·사이언·남색으로 바꿔 흑백 출력",
    how: "readableColor.ts 의 inkOnColor·readablePaperColor 를 선택 색 8개 + 기본 남색에 대해 계산: 종이 위 번호·총점·학원 표식·안내·쪽수 글자의 대비비 ≥4.5:1, 색 상자 안 글자 ≥4.5:1, 회색조(상대 휘도)에서도 같은 수치. 여섯 양식 렌더(print-color-impl.mjs 확장)에서 그 요소들의 computed color 가 함수 결과와 같은지, A4·열·문항 배치가 색과 무관하게 같은지(쪽 나눔 비교).",
    notes:
      "print-c2-* 여섯 항목과 측정이 겹친다 — 한 번에 돌릴 것. 글자 대비는 계산으로 닫히고 «옅은 색 면이 종이에 남나»만 프린터 몫인데 이 항목은 글자만 본다.",
  },
  "textbook-v15-recovery-20261005": {
    verdict: "실물",
    sheet: "textbook",
    line: "교재 QR 이 폰으로 읽혀 맞는 문제·영상이 열리고 풀이선이 또렷하다",
    prep: "초3·중2 교재 학생용·답지를 A4 양면으로 출력",
    how: "이미 원본 U01 학생 36쪽·답지 50쪽에서 필기선 437개 ±0.5mm · 쪽수 참조 142/142 · 최소 여유 6.4mm, 초3·중2 전 쪽 판독(textbook-v15-recovery-execution-20261005.md). 현재 main 에서 scripts/qa/textbook/(recovery/ · raster-proof.ts · render-smoke.ts)와 scripts/qa/textbook-verify(compare.py)로 U01·초3·중2 학생용/답지 재출력. 판정: 제목·본문·열·푸터·암기 행 좌표 차 ±0.5mm, 은행 풀이선 굵기 0.2~0.35mm·간격 7±0.5mm, 원본 풀이선 7·8mm, 서술형 풀이 폭 ≥ 열의 95%, QR bbox 가 풀이 칸 밖, 답지 예제 묶음 둘째 쪽에 제목·계속 표시·오른쪽 열 확인문제 존재·꼬리말 겹침 0, PDF QR 픽셀 복호 = 예약 URL.",
    paper: [5],
    remainder:
      "휴대폰으로 학생용·답지·펼침면 QR 을 찍어 맞는 문제·영상이 열리는지",
    notes:
      "blockedBy(디지털 조판 검수 먼저)가 그대로다 — 중3-2 답지 EXAMPLE_GROUP_OVERFLOW 같은 디지털 FAIL 이력이 있다. QR 끝단은 실제 배정 학생·게시 영상이 있어야 확인된다. 별도 항목 textbook-a4-qr-20261003 의 폰 확인과 한 줄로 합칠 것.",
    codex:
      "내부→실물: 조판 복구는 내부 관문이지만 학생용·답지·펼침면의 실제 스캔이 별도 조건이고 원장도 휴대폰을 미검으로 남겼다.",
  },
  "elem-factor-figures-20261209": {
    verdict: "실물",
    sheet: "textbook",
    line: "L자 나눗셈 · 바둑돌 배열 · 수직선 점이 종이에서 갈린다",
    prep: "초5 1-2 그림 11장이 든 교재를 개념서 · 칠판 · 흑백으로 출력",
    how: "내부는 끝냈다 — `scripts/figure/test_elem_round5.py`(옛 spec 바이트 같음 · L자 줄 자리 · 빈 칸 <text> 없음 · 묶음 수 · 치수선 · 점 · 단위 · 거절) · 엔진/지면 PNG(e5/figures/engine-preview/1-2-*). 종이에서만 볼 것: 회색 돌과 칠한 점의 흑백 대비.",
    hold: "원고 출력본으로 textbook-concept-figures-20261208 과 같이 본다.",
  },
  "elem-division-frame-20261209": {
    verdict: "실물",
    sheet: "textbook",
    line: "빈 세로 나눗셈 틀의 칸 · 줄 간격이 손글씨에 맞는다",
    prep: "초4 · 초6 1-3 의 세로 나눗셈 틀 7장이 든 교재를 출력",
    how: "내부는 끝냈다 — `scripts/figure/test_elem_division_frame.py`(옛 spec 바이트 같음 · 나누는 수 · 나뉠 수 숫자만 · 칸이 숫자 바로 위 · 가로줄 수 · 화살표 끝 자리 · 거절) · 엔진/지면 PNG(e4 · e6 figures/engine-preview/1-3-*/f2.*). 종이에서만 볼 것: 칸 크기 · 줄 간격이 손으로 쓰기에 넉넉한지.",
    hold: "원고 출력본으로 본다.",
  },
  "elem-solids-marks-20261209": {
    verdict: "실물",
    sheet: "textbook",
    line: "꼭짓점 이름 · 직각 표시 · 면 칠 · 전개도 변 라벨이 종이에서 갈린다",
    prep: "초5 2-5 그림 8장이 든 교재를 개념서 · 칠판 · 흑백으로 출력",
    how: "내부는 끝냈다 — `scripts/figure/test_elem_solids_round4.py`(옛 spec 바이트 같음 · 꼭짓점 이름 자리 · 위아래 면만 칠 · 직각 표시 · 깊이가 높이보다 짧음 · 가려진 모서리 없음 · 변 라벨 안 겹침 · 칸 배치 접는 선 다섯 · 거절) · `src/__tests__/unit/figureSolidsRound4.test.ts`(지면에서 엔진 면 색이 남지 않음 — 옆면 #d4c09e 포함) · 엔진/지면 PNG(e5/figures/engine-preview/2-5-* 의 *.engine.png · *.book.png · *.board.png). 종이에서만 볼 것: 작은 직각 표시와 면 칠이 흑백 인쇄에서 갈리는지.",
    hold: "원고에 spec 이 들어간 뒤 textbook-concept-figures-20261208 과 같은 출력본으로 본다.",
  },
  "textbook-three-editions-teacher-20261209": {
    verdict: "실물",
    sheet: "textbook",
    line: "학생용과 교사용의 같은 쪽 · 벽돌색 답 · 교사용 표지가 종이에서 맞는다",
    prep: "같은 교재를 학생용 · 교사용으로 컬러와 흑백 A4 100% 양면 출력",
    how: "조판 시험과 PNG에서 쓰기선과 답 글의 y 좌표를 잰다. 종이에서는 초3 ‘258 + 134’ 준비 학습의 둘째 답 줄과 첫 쓰기선을 먼저 보고, 서술형과 오류 점검 이유 칸에서도 첫 답 줄부터 쓰기선 바로 위에 놓이는지 확인한다. 컬러·흑백의 색, 굵기, 글자 크기도 확인한다.",
    hold: "실제 원고의 두 조판 PDF 가 나온 뒤 본다.",
  },
  // 쪽 채움 — 스위치 TEXTBOOK_PAGE_FLOW 가 운영에서 꺼져 있다. 켜기 전에 본다.
  "textbook-lesson-page-flow-20261216": {
    verdict: "실물",
    sheet: "textbook",
    line: "이어 실린 활동의 세로선 머리 · 두 쌍(학습 계획 · 유형 색인) · 채운 문항이 양면 종이에서 맞는다",
    prep: "운영에서 검수 계정 하나만 TEXTBOOK_PAGE_FLOW 목록으로 켜고 새로 발행한 초3 또는 중2 전 구성 교재의 학생용 · 교사용 · 정답과 해설을 A4 100% 양면 긴 변 넘김으로 출력",
    how: "조판 시험이 이어 싣기 경계 · 답 노출 조합 · 묶음 상한 · 학생용과 교사용 좌표 · 별책 쪽 인용을 잰다(textbookPageFlow · textbookExerciseFill.integration · textbookFrontBackFlow.integration). 18건 재측정은 docs/planning/tracks/reports/textbook-page-fill-implementation-20261216.md. 종이에서만 볼 것: 흑백에서 세로선 머리가 첫 활동과 갈리는지 · 짝 · 홀수 단원 도입 · 목차 · 색인 · 별책의 쪽을 직접 펴서 맞는지 · 채운 문항의 풀이 칸에 연필로 쓸 수 있는지.",
    hold: "운영 스위치가 꺼져 있다. 검수 계정으로 운영 Chromium의 생성·예약·별책 시간을 잰 뒤 이 출력본으로 본다.",
  },
  "textbook-three-editions-solutions-20261209": {
    verdict: "실물",
    sheet: "textbook",
    line: "정답과 해설 별책의 정답표 · 두 단 풀이 · 학생용 쪽 참조가 종이에서 맞는다",
    prep: "같은 교재의 학생용과 정답과 해설을 컬러와 흑백 A4 100% 양면 출력",
    how: "내부는 조판 시험(`textbookSolutions.integration.test.ts` — 쪽 참조 · 순환소수 점 · 분수 줄 겹침 0)과 PNG 견본으로 본다 — 종이에서만 갈리는 여백 · 색 · 글자 크기가 남는다.",
    hold: "실제 원고의 학생용 · 별책 PDF 가 나온 뒤 본다.",
  },
  "textbook-concept-figures-20261208": {
    verdict: "실물",
    sheet: "textbook",
    line: "개념 그림이 개념서 · 칠판 · 사용자 색 · 흑백에서 읽힌다",
    prep: "개념 그림이 든 교재를 개념서 · 칠판 · 흑백으로 출력",
    how: "내부는 조판 시험과 PNG 미리보기로 본다 — 종이에서만 갈리는 색 · 굵기 · 글자 크기가 남는다.",
    hold: "초등 개념 원고의 그림이 다 그려져 저장된 뒤 한 출력본으로 본다.",
  },
  "elem-numberline-rows-20261209": {
    verdict: "실물",
    sheet: "textbook",
    line: "수직선 눈금 · 화살촉 · 칸 안 점선 · 낱개 동그라미가 종이에서 갈린다",
    prep: "초5 1-1 그림 5장이 든 교재를 개념서 · 칠판 · 흑백으로 출력",
    how: "내부는 끝냈다 — `scripts/figure/test_elem_tape_frac.py`(옛 spec 바이트 같음 · 두 줄 같은 축척 · 47 만 적음 · 긴 눈금은 10 의 배수 · 칸 안 점선은 조각선 · 동그라미 5+4 · 거절) · `src/__tests__/unit/figureTapeFracRound2.test.ts`(줄 · 활 라벨의 조판 치수 수집 · 지면 색) · 엔진/지면 PNG(e5/figures/engine-preview 의 *.engine.png · *.book.png · *.board.png). 종이에서만 볼 것: 1칸 눈금과 화살촉이 흑백 인쇄에서 뭉개지지 않는지.",
    hold: "원고에 spec 이 들어간 뒤 textbook-concept-figures-20261208 과 같은 출력본으로 본다.",
  },
  "elem-tape-frac-20261209": {
    verdict: "실물",
    sheet: "textbook",
    line: "늘어놓은 막대의 띄움 · 작은 등분 칸 · 정사각형 두 채움이 종이에서 갈린다",
    prep: "초6 1-1 그림 6장이 든 교재를 개념서 · 칠판 · 흑백으로 출력",
    how: "내부는 끝냈다 — `scripts/figure/test_elem_tape_frac.py`(옛 spec 바이트 같음 · 띄움 뒤에도 한 축척 · 60칸 · 바깥 라벨 자리 · 라벨 없는 괄호 넷 · 점선은 조각선 · 거절) · `src/__tests__/unit/figureTapeFracRound2.test.ts`(바깥 라벨의 조판 치수 수집 · 두 채움이 채움 두 단계로 · 엔진 색이 남지 않음) · 엔진/지면 PNG(e6/figures/engine-preview 의 *.engine.png · *.book.png · *.board.png). 종이에서만 볼 것: 2mm 남짓한 6등분 칸과 두 채움이 흑백 인쇄에서 갈리는지.",
    hold: "원고에 spec 이 들어간 뒤 textbook-concept-figures-20261208 과 같은 출력본으로 본다.",
  },
  "elem-place-value-marks-20261209": {
    verdict: "실물",
    sheet: "textbook",
    line: "수 모형 고리 · 새 모형 · 세로셈 빗금과 작은 수가 종이에서 갈린다",
    prep: "초3 1-1 그림 9장이 든 교재를 개념서 · 칠판 · 흑백으로 출력",
    how: "내부는 끝냈다 — `scripts/figure/test_elem_place_value.py`(옛 spec 바이트 같음 · 공통 열 · 줄 안 낱개 · 고리 하나 · 점선은 조각선) · `src/__tests__/unit/figurePlaceValueMarks.test.ts`(저장 단계에서 강조 · 채움이 지면 변수로 바뀌고 엔진 색이 남지 않음) · 엔진/지면 PNG(e3/figures/engine-preview 의 *.engine.png · *.book.png · *.board.png). 종이에서만 볼 것: 0.5mm 남짓한 일 모형과 강조색이 흑백 인쇄에서 갈리는지.",
    hold: "원고에 spec 이 들어간 뒤 textbook-concept-figures-20261208 과 같은 출력본으로 본다.",
  },
  "textbook-structure-edit-intro": {
    verdict: "내부",
    sheet: "textbook",
    line: "단원 도입 면에 고친 글이 다 나오고 겹치거나 잘린 곳이 없다",
    prep: "단원 도입 글을 고친 교재 판본을 학생용으로 출력",
    how: "합성 교재(`src/__tests__/helpers/textbookFixture` 의 `auto-unit-intro` 구획)로 `scripts/qa/textbook/preview-browser.ts` · `render-smoke.ts` 를 넓혀 세 판본을 만든다 — ⑴ 여덟 칸 전부 고침 ⑵ 핵심 문구 · 날짜 문구 · 도입 제목 비움 ⑶ 질문 46자 이상 · 설명 99자 이상(두 면 → 한 면). `renderTextbookChunk` 로 PDF 를 떠 pdfjs 글자 추출로 «새 글 전부 있음 · 옛 글 0 · ⑵ 빈 자리는 기본 문구 «단원 도입» · «공부를 시작한 날»만»을 판정. Chromium DOM 에서 왼쪽 면 제목 · 질문 · 삽화 · 설명 · 핵심 문구 상자끼리 교차 0, 오른쪽 면 · 한 면 배치의 목표 · 순서 · 출발점 상자가 쪽 내용 영역 안(잘림 0). ⑶ 은 조판 측정(`recoveryMeasurement.ts`)이 한 면을 골랐을 때 미리보기 칸(`buildSectionPreview` 경로)에 그 알림 문구가 DOM 에 있는지. `raster-proof.ts` 로 PNG 를 떠 겹침을 눈으로 보조. DB 쓰기 없음.",
    notes:
      "운영 DB 에는 원고가 있는 판본이 2개뿐이라 합성 교재로 보는 편이 범위가 넓다.",
  },
  "textbook-structure-edit-writing-board": {
    verdict: "내부",
    sheet: "textbook",
    line: "작성선이 고른 줄 수대로 7mm 간격이고 판서 수식·대화가 안 겹친다",
    prep: "작성선 1·8·30줄과 긴 판서 수식으로 고친 단원을 학생용으로 출력",
    how: "같은 합성 교재에 질문 기록(작성선 1 · 8 · 30줄)과 판서(제목 · 긴 수식 · 주석)를 넣어 `render-smoke.ts` 경로로 학생용 PDF. 판정: `.tb-semantic-line` 개수 = 질문 수 × 고른 줄 수(`semantic.ts` `writingLinesHtml`), 줄 간격 7mm±0.5mm(getBoundingClientRect → mm, PDF 선 좌표로 재확인), 질문 · 선 · 꼬리말 상자 교차 0, 30줄 판본은 미리보기의 넘침 판정(`paginate` · `recoveryMeasurement`)과 발행 결과가 같은 쪽(막히면 PDF 도 안 나와야 한다). 판서: `.katex-error` 0, 수식 상자 오른쪽 끝 ≤ 칸 폭, 대화 블록과 교차 0, 같은 단원 대화의 computed font-size ≥ 9.2pt.",
  },
  "textbook-draft-copy-structure-refs": {
    verdict: "내부",
    sheet: "textbook",
    line: "복사한 교재의 대표예제 풀이·색인 쪽 번호·QR이 원본과 같다",
    prep: "발행한 교재와 그 복사본을 각각 다시 발행해 나란히 출력",
    how: "번호 치환은 PGlite 시험(`textbookSemanticRefs.test.ts` · `textbookDraft` · `textbookFrozenSources`)이 이미 잠근다. 지면 확인은 합성 교재 두 벌(간편 생성 — 대표예제 · 유형 색인 켬 / 원본 복원 — 그림 꼬리말)을 로컬 PGlite 또는 도커 DB 에서 원본 → 새 초안 복사(`server/books.ts`) → 교환 파일 내보내기 · 가져오기(`server/imports.ts`) 세 벌로 만들고 각각 `renderTextbookChunk` 로 PDF. 판정: 세 PDF 의 쪽 수 · 글자 동일, 유형 묶음의 대표예제만 풀이가 붙음, 색인 · 차례 쪽 번호 = 실제 쪽(`pageReferences.ts`), `verifyPdfQrPixels`(`qrVerify.server.ts`)로 QR 을 해독해 복사본의 새 번호가 같은 문항을 가리킴, 꼬리말 · 머리말 그림 자산 존재. 운영 판본은 옛 번호 0(`scripts/qa/textbook/census-stale-structure-refs.ts`) — 운영 DB 쓰기 불필요.",
  },
  "english-listening-native-visual": {
    verdict: "내부",
    sheet: "english-listening",
    line: "발문이 두 번 안 나오고 학생용엔 정답·대본·해설이 없다",
    prep: "그림·표·공통 지시문이 든 듣기 자료를 학생용·교사용으로 출력",
    how: "`src/lib/english/listening/print.ts` · `draftPrint.ts` 로 학생용 · 교사용 문서를 픽스처(문항 전체 이미지 · 그림 보기 · 텍스트 보기 · 공통 지시문 묶음)에서 만들고 `ListeningPrint` 를 Chromium print 매체로 그린다(`e2e/english-listening` 의 vite 하네스 재사용). 판정: 전체 이미지 문항의 h3 은 «원본 N번»이고 발문 · 보기 글이 다시 없음, 그림 · 표 문항은 발문 · 보기 · 이미지가 다 있음, 번호뿐인 그림 보기의 번호 중복 0, 원본 번호와 시험지 번호가 둘 다 찍힘, 공통 지시문 글 존재, 학생용 문서 JSON · DOM 에 대본 · 정답 · 해설 문자열 0(서버 단계에서 빠졌는지), 교사용에는 정답 · 해설 존재. `englishListeningPrint.test.tsx` · `englishListeningQuestionPresentation.test.tsx` 를 넓혀 잠근다. 승계(옛 english-listening-bank-original-crops 의 지면 회귀): 자작·합성한 그림 보기 다섯과 표 글자가 또렷하고 새 번호·원본 번호가 문항 그림과 같은 쪽에 있다.",
  },
  "textbook-a4-qr-20261003": {
    verdict: "실물",
    sheet: "textbook",
    line: "양면 종이에서 짝수 쪽이 왼쪽이고 휴대폰 QR이 맞는 문제를 연다",
    prep: "발행한 교재 학생용을 양면 인쇄하고 휴대폰으로 QR 촬영",
    how: "`scripts/qa/textbook/render-smoke.ts`(`--large` 포함)로 학생용 · 해설 PDF 와 `createTextbookSpreadPdf` 펼침면을 만든다. 판정: 펼침면에서 짝수 쪽 왼쪽 · 홀수 쪽 오른쪽(`firstPhysicalPageIndex` 반영), 대응 행 · 풀이선 · 하단 좌표 차 ≤ 0.5mm(pdfjs 연산자 좌표 또는 300dpi 래스터의 선 검출), 수식 · 그림 · QR 상자가 쪽 재단 안, `verifyPdfQrPixels`(이미 최종 PDF 의 모든 QR 픽셀을 해독)로 QR 글 = 기대 주소. 그 주소를 로컬 서버 라우트 시험에 대어 로그인 복귀 · 배정 범위 · 맞는 문제 · 영상 응답을 확인.",
    paper: [5],
    remainder:
      "양면으로 한 부 뽑아 휴대폰으로 QR 둘을 찍어 맞는 문제·영상이 열리는지",
    notes:
      "실물 몫(휴대폰 촬영)은 실제 발행 원고 · 배정 학생 · 게시 영상이 있어야 한다 — 운영 판본이 2개뿐이라 지금 할 수 있는지부터 확인할 것.",
    codex:
      "내부→실물: 실제 QR 스캔·로그인 복귀·배정·정확한 영상이 조건이다. PDF 픽셀 디코더는 주소만 증명한다.",
  },
  "english-listening-bank-original-crops": {
    verdict: "낡음",
    sheet: "english-listening",
    line: "그림 보기 다섯과 표 글자가 또렷하고 번호와 같은 쪽에 있다",
    prep: "듣기은행에서 그림·표·공통 지시문 문항을 골라 시험지로 출력",
    how: "낡음 — 이 항목이 지정한 외부 6학년 120문항·고1 17문항은 폐기 정책의 역사적 범위다(`docs/listening-production/RETIREMENT.md` · `externalSourcePolicy.ts`). 재수집 제안을 걷는다. 자작·합성 그림 보기와 표의 지면 회귀만 english-listening-native-visual 로 옮겼다. 정리(목록에서 지우기)는 리드 결정을 기다린다.",
    codex:
      "내부→낡음: 지정한 외부 6학년 120문항·고1 17문항은 폐기 정책의 역사적 범위다 — 자작·합성 그림 보기와 표의 회귀만 english-listening-native-visual 로 옮긴다.",
  },
  "bank-choice-figures": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "①~⑤ 번호가 제 그림 왼쪽 위에 두 열로 서고 쪽에서 안 갈린다",
    prep: "그림 보기 문항 둘(하네스 픽스처)을 학생용·교사용으로 쪽 끝에도 놓아 출력",
    how: "이미 있는 하네스 `e2e/body-typeset/choice-figures.{tsx,capture.mjs}`(그림 보기 문항 둘의 실제 그림 — `src/__tests__/fixtures/bankChoiceFigures`)를 print 매체로 돌려 잰다: 번호 글자 상자가 각 그림 칸의 왼쪽 위, 번호 ↔ 그림 짝이 `choiceFigureIndex`(원본)와 같음, 칸 x 좌표가 두 값(2열), 다섯째 홀로 남는 행, 발문 그림 ↔ 보기 간격, 그림 비율 = naturalWidth/Height ±1%, 학생 · 교사 폭 · 순서 동일, 짝 모르는 문항의 안내 줄과 보기 상자 교차 0. 쪽 끝은 실제 시험지 지면(`TestPrint` · `printOverflow.ts`)에서 앞에 높이를 채워 그 문항을 쪽 경계에 걸고 page.pdf 로 번호 · 그림이 다른 쪽으로 갈리거나 잘림 0.",
  },
  "elementary-bank-net-and-hidden-dimensions": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "원기둥 두 원이 반대쪽 긴 변에 붙고 정육면체에 답 길이가 없다",
    prep: "초6 원기둥 전개도·정육면체 문항과 직육면체 문항을 담아 출력",
    how: "엔진 SVG(`elementaryBankFixFigures.test.ts`)와 공유 DB 적재본(읽기) 둘 다 기하로 판정: 원기둥 전개도 — 두 원의 중심 · 반지름과 옆면 직사각형 긴 변 좌표로 «접함(거리 = 반지름 ±0.5) · 서로 반대쪽», 정육면체 역산 — 그 문항 SVG 의 글자에 답 길이 0 · 치수선 요소 0 · 숨은 모서리 점선(dasharray) 존재, 치수를 주는 직육면체 문항은 치수 글자 유지. 🔴 적재본이 고친 엔진과 같은지 `scripts/qa/refresh-engine-content.ts` 드라이런(18 §3.1)으로 먼저 — 엔진만 고치고 적재본은 옛 그림일 수 있다.",
  },
  "listening-practice-a4-report": {
    verdict: "실물",
    sheet: "english-listening",
    line: "듣기 숙제 A4 가 한 장에 들고 흑백에서도 낮음 · 미달이 갈린다",
    prep: "/dev/listening-practice-teacher → 검사표 → 학생 이름 → A4 인쇄(한마디 씀 · 비움)를 A4 100% 컬러 · 흑백",
    how:
      "내부로 먼저: `scripts/qa/listening-practice-teacher/shots.mjs` 가 print 매체로 A4 를 그려 장마다 세로 넘침(scrollHeight − clientHeight) · 한마디 글이 칸 밖으로 나간 몫 · page.pdf 쪽 수 · 글꼴 둘(Pretendard · Noto Serif KR) loaded 를 잰다. " +
      "«넘침 0»의 근거(2026-12-11 2차 검토 뒤 다시 잰 값 — 1차의 «넘침 0»은 이번 달 장만 잰 것이라 지난달 숙제 둘 여섯 장의 넘침을 놓쳤다): 반 전체 A4 의 **기본 기간(지난달)** 기본 장면 12장 · 큰 반 30장(숙제 둘 여섯 장 포함) 모두 0 · PDF 12쪽 · 30쪽, 큰 반 이번 달 31칸 장 0 · 1쪽. " +
      "한마디는 네 줄까지(원장님 2026-12-11) — 칸이 A4 한마디 칸의 폭(654px) · 글꼴로 줄을 세어 다섯째 줄을 막고, «네 줄 가득» 장(288자)은 네 줄 · 칸 밖 0 · 지면 넘침 0 이다(`shots.mjs` · 줄 셈의 보정은 `listeningPracticeNoteFit.test.ts`). " +
      "한 장 예산(`paperBudget`)의 줄 수 · 회차 여섯 줄 · 유형 열둘 상한 · 숙제한 날 24칸 접기 · 숙제 ① ② 머리 · 합격선 점선 둘은 `listeningPracticeTeacher.test.tsx` 가 잠근다(jsdom 은 높이를 못 재 — 높이는 `shots.mjs`). 그다음 종이.",
    hold: "흑백 레이저에서 낮은 유형의 빈 막대 · 미달의 속 빈 점 · 점선 합격선이 구별되는지는 종이만 안다 — 원장님 실물 검수.",
  },
  "listening-practice-a4-steps": {
    verdict: "내부",
    sheet: "english-listening",
    line: "받아쓰기 · 다시 듣기가 없는 과제의 학생 A4 에 빈 그래프나 0 이 없고, 한 장에 든다",
    prep: "/dev/listening-practice-teacher → 과제 틀 → «시험 전날 빠르게» 로 출제 → 며칠 푼 뒤 학생 이름 → A4 인쇄",
    how: "없는 칸의 글 · — 는 `listeningPracticeStepsReports.test.tsx` 가 잠근다. 2026-12-22 에 둘 다 없는 리포트를 794 × 1123px 지면으로 그려 세로 · 가로 넘침 0 · 합격선 없음 · «받아쓰기 점수»와 «실전 모드»의 윗선이 같음(616px)을 쟀다. 옛 지면에서 그래프가 빠져 짧아질 뿐이라 흑백 구별은 학생 A4 항목(listening-practice-a4-report)의 종이로 본다.",
  },
  "listening-practice-class-a4": {
    verdict: "내부",
    sheet: "english-listening",
    line: "반 전체 A4 가 학생 수만큼의 쪽으로 나오고 한 학생이 두 쪽에 걸치지 않는다",
    prep: "/dev/listening-practice-teacher → 검사표 → 반 전체 A4 → 12장 인쇄하기",
    how: "`shots.mjs` 가 반 전체 인쇄 뿌리를 print 매체로 그려 장마다 넘침 0 · page.pdf 쪽 수 = 학생 수(12)를 잰다. 인쇄 뒤 창이 닫히고 afterprint 에 뿌리가 걷히는 것은 `listeningPracticeTeacher.test.tsx` 가 잠근다. 흑백 구별은 학생 A4 항목(listening-practice-a4-report)과 같은 지면이라 그쪽 종이로 본다.",
  },
  "listening-practice-check-sheet": {
    verdict: "내부",
    sheet: "english-listening",
    line: "검사표 인쇄가 A4 가로 한 장에 들고 기호가 모양으로 갈린다",
    prep: "/dev/listening-practice-teacher → 검사표(11월) → 인쇄하기",
    how: "`shots.mjs` 가 print 매체에서 표 머리 칸의 계산된 스타일(높이 · 아래 금 — 화면 CSS 가 인쇄 뿌리에도 걸렸나) · page.pdf 쪽 수 1 · PDF 를 그림으로 바꿔 오른쪽 칸 잘림 0 을 본다. ○ △ 늦 X 는 글자 모양이 달라 색 없이도 갈린다(X · 늦의 옅은 바탕은 덤). 큰 반 장면(`?scene=big&today=2026-12-31` — 31칸 × 30명)은 표가 가로 본문(1047 × 718px) 안(2026-12-11 잰 값 1045 × 608) · page.pdf 1쪽인지 잰다.",
  },
  "english-listening-student-teacher": {
    verdict: "내부",
    sheet: "english-listening",
    line: "학생용엔 대본·정답이 없고 긴 문항도 잘리거나 겹치지 않는다",
    prep: "발행한 듣기 자료를 학생용·교사용으로 각각 출력",
    how: "발행 문서 생성기(`src/lib/english/listening/print.ts`)를 학생용 · 교사용으로 돌려 학생 문서에 대본 · 해석 · 정답 · 해설 필드와 글이 0인지(서버 제거) 확인하고, `ListeningPrint` 를 긴 발문 · 보기 5 · 여러 대화 픽스처로 page.pdf(A4 100%). 판정: 문항 상자가 쪽 경계에 걸려 잘림 0, 상자끼리 교차 0, 여백 = @page 값, 다음 쪽 넘김이 문항 단위, 교사용에 정답 번호 · 대본 존재.",
  },
  "english-reading-result-sheet": {
    verdict: "실물",
    sheet: "english",
    line: "지문 과제 반별 결과가 반마다 새 장이고 흑백에서도 상태가 갈린다",
    prep: "/dev/english-reading-result-sheet → 반별 결과 A4 → 5장 인쇄하기를 A4 100% 컬러 · 흑백",
    how: "장 나누기 · 머리 수치는 `englishReadingResultSheet.test.ts`, 창과 인쇄 뿌리는 `englishReadingResultSheet.test.tsx` 가 잠근다. 2026-12-23 Chromium 인쇄 매체에서 다섯 장면의 세로 넘침 0 · PDF 쪽 수 = 장의 수를 쟀다. 남는 것은 흑백 프린터에서 점선 테두리 · 속 빈 점 · 옅은 회색 띠가 구별되는지다.",
    paper: [3],
  },
  "english-reading-weekly-sheet": {
    verdict: "실물",
    sheet: "english",
    line: "주간 오답이 묶음마다 새 장이고 원래 자리 · 학생 답이 읽힌다",
    prep: "/dev/english-reading-result-sheet?scene=weekly-long → 주간 오답 A4 → 학생용 · 교사용을 A4 100%, 교사용은 흑백도",
    how: "학생용에 정답 · 해설 · 낸 답 0, 묶음 차례와 번호, 이어 싣기, 양면의 빈 쪽은 `englishReadingWeeklySheet.test.tsx`, 쪽 채우기는 `englishPrintLayout.test.ts` 가 잠근다. 2026-12-24 Chromium 인쇄 매체에서 짧은 주 · 긴 주(20문항 · 한 장보다 긴 문항)를 두 벌로 뽑아 장마다 794 × 1123px · 세로 넘침 0 · 반으로 잘린 줄 0 · 낱말 중간 줄바꿈 0 · PDF 쪽 수 = 단추의 수를 쟀다. 남는 것은 종이에서 작은 글자와 흑백 정답 상자가 읽히는지, 양면 급지에서 묶음이 새 종이로 갈리는지다.",
    paper: [3],
  },
  "studio-export-condition-and-solve-layout": {
    verdict: "내부",
    sheet: "studio",
    line: "조건 상자 글이 왼쪽 정렬로 상자 안에 있고 풀이 칸과 안 겹친다",
    prep: "조건 상자 문항을 1단·2단 학습지로 풀이 칸 설정을 바꿔 출력",
    how: "이미 있는 `e2e/export-condition/layout.spec.ts` · `header.spec.ts` · `verify-pdf.py` 하네스를 넓힌다. 판정: 〈조건〉 글머리표 · 이어지는 줄 · 수식의 computed font-weight 400 · text-align left · 상자 안, 번호와 단원 · 난이도 첫 행(top 차 < 2px) · 발문은 다음 행, 1단 풀이 공간(끔 · 빈칸 · 노트 · 칠판) × 2단 구분선 켬 · 끔 × 두 배치 방식에서 머리말 · 문항 상자 교차 0, 미리보기(screen)와 page.pdf(A4 100%)의 위치 차 ≤ 0.5mm, 정통 시험지(`JeongtongTemplate`) 표 아래 시험 정보 반복 글 0, «배점 숨기기» 켬 · 끔에서 본문 · 소문항 배점 글의 있고 없음(원본 이미지는 그대로).",
  },
  "studio-native-hwpx-pdf": {
    verdict: "실물",
    sheet: "hwpx",
    line: "표·그림·배점·보기 열이 미리보기와 같고 빠지거나 겹치지 않는다",
    prep: "표·그림 보기·소문항이 든 가져온 문제 학습지를 PDF·HWPX로 출력",
    how: "`e2e/worksheet-figure/exports.spec.ts` · `hwpxSolving.spec.ts` 재사용. 브라우저 print PDF 와 서버 PDF(`pdfServer.ts`)를 같은 A4 100% 로 래스터해 표 · 그림 존재 · 교차 0, 배점 글이 발문 끝 한 번, 부정어 `strong`+`u` computed, 소문항 풀이 여백 높이 · 보기 열 수가 미리보기 DOM 과 같음. HWPX 는 zip 의 section XML 에서 표(`hp:tbl`) · 그림(`hp:pic`) 개수, 배점 글 개수, 보기 탭 수를 미리보기와 대조.",
    paper: [6],
    remainder: "HWPX를 한글에서 열어 표·그림·보기 열이 미리보기와 같은지",
    notes: "sheet 는 남는 몫(한글) 기준으로 hwpx. PDF 쪽은 전부 내부로 끝난다.",
    codex:
      "내부→실물: 표·보기·답란이 미리보기와 같은 지면에 서는지가 조건 — DOM 의 선·면과 글자는 HWPX 장식·문단으로 재구성된다.",
  },
  "d07-score": {
    verdict: "내부",
    sheet: "other",
    line: "예측 문제지 배점이 문항 머리 오른쪽 끝에 작게 찍힌다",
    prep: "예측 문제지 인쇄 화면이 생긴 뒤 한 장 출력",
    how: "예측 시험지 생성(`src/app/api/tests/predicted/route.ts` · `persistPredictedPaper.ts`)은 `TestProblem.score` 를 저장하고 `/tests/{id}/print` 는 그 시험지를 조회하지만, `toPrintProblem` 이 점수를 `TestPrint` 에 넘기지 않고 `review` 확인테스트로 표시한다. 로컬 픽스처로 «예측 시험지는 배점이 문항 머리 오른쪽 끝에 작게 찍힌다(D-119)»를 시험으로 쓰면 지금은 실패한다 — 내부 실패로 남기고 작업 항목(배점 배선)에 연결한다. 일반 확인테스트에는 배점이 여전히 없어야 한다.",
    notes:
      "배점의 위치·서체는 D-119 로 정해져 기출 지면 항목 exam-2col-h2 가 본다. 이 항목의 일은 예측 시험지의 저장 점수를 지면까지 잇는 배선이다.",
    codex:
      "낡음→내부(실패): 예측 시험지는 저장·조회되지만 /tests/{id}/print 가 점수를 안 넘겨 배점이 지면에서 빠진다 — 내부 실패로 남기고 작업 항목에 연결.",
  },
  "exam-table-crop": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "줄어든 표 안 숫자·√·문자가 읽히고 표 테두리가 잘리지 않는다",
    prep: "표 그림 문항 둘(표 + 〈보기〉 · √ 가 든 표)을 문제은행에서 담아 시험지로 출력",
    how: "공유 DB(읽기)에서 표 그림이 든 기출 문항 일곱 개의 표 그림을 받아 픽셀 크기 · 원본 mm 로 인쇄 폭(`figureWidthStyle` 70mm 상한) · 배율 · 실효 dpi 를 계산하고, 원본 PDF 의 칸 글자 크기(pt) × 배율로 인쇄 글자 크기를 낸다 — 기준: 실효 300dpi 이상이고 칸 숫자가 7pt 상당(숫자 높이 약 1.7mm) 이상이면 합격, 6pt 아래면 원장님께 올림. `ProblemContent` 를 print 매체로 그려 DOM 차례(발문 → 그림 → 보기) 확인, 표 그림 래스터 가장자리 3pt 띠에 검은 픽셀 0(괘선 잘림 0).",
    paper: [3],
    notes:
      "표와 〈보기〉가 함께 든 문항의 «표가 〈보기〉 뒤»는 검수가 아니라 원장님 결정거리다 — 그림 자리 `[그림:n]`(D-164, `figure-slots-20261021`)로 원본 차례를 되살릴 수 있는지 같이 보면 좋다.",
    codex:
      "내부→실물: 실제 표 안 작은 숫자·√·x 가 뭉개지면 불합격. 7pt·300dpi 는 사전 기준일 뿐 합격선이 아니다.",
  },
  "hwpx-hancom-layout": {
    verdict: "실물",
    sheet: "hwpx",
    line: "한글에서 수식 뒤 글자가 안 겹치고 3열 보기의 ③이 혼자 안 내려간다",
    prep: "수식·3열 보기·조건 상자가 든 2쪽 학습지를 HWPX로 받아 한글로 열기",
    how: "먼저 내부: `hwpxHancomLayout.test.ts` 의 XML 검사(수식 폭 eqsize · 넓은 간격 탭 · 줄 고정 · 쪽 위 여백 45.3px)를 실제 2쪽 학습지 HWPX 로 한 번 더 돌린다. 남는 판정 — 한글이 그 값으로 실제 어떻게 그리는가(수식 뒤 겹침 · ③ 줄 넘김 · 배경 상자 자리 · 2쪽 첫 줄)는 한글 앱에서만 보인다.",
    paper: [6],
  },
  "achievement-report-a4": {
    verdict: "실물",
    sheet: "exam-report",
    line: "한 장에 다 나오고 흑백에서 칸 선·얇은 막대가 보인다",
    prep: "학부모 리포트 화면이 생긴 뒤 가장 꽉 찬 달 한 장을 흑백 출력",
    how: "🔴 지금은 볼 지면이 없다 — 진짜 리포트 화면 · 인쇄 경로가 아직 없고 `/dev/report-hifi` 의 H3 은 칸 안 막대가 없는 시안이다(blockedBy 그대로). 경로가 생기면: page.pdf(printBackground:false · A4 · 100%)로 실데이터 · 다 찬 예시(ⓑ) — 쪽 수 1, 맨 아래 «이번 리포트에 담은 기록» 줄 존재, 글 넘침 · «…» 생략 0(scrollWidth > clientWidth 검사), computed font-size 최솟값 ≥ 9pt, 래스터로 칸 선 · 막대 채움 픽셀 존재(배경 그래픽 꺼짐에서), «0문제» 빈 막대 바탕과 «평가 보류» 막대 없음의 픽셀 차, 금색 영역 이름을 회색으로 바꾼 휘도 대비 ≥ 3:1.",
    hold: "화면과 칸 안 막대가 만들어진 뒤에 올린다 — 지금은 뽑을 지면이 없다.",
    remainder: "화면이 생긴 뒤 흑백 프린터에서 얇은 막대·칸 선이 보이는지",
    notes:
      "지금 원장님 확인표에 올릴 것이 없다 — 화면 구현(23 트랙 3)이 먼저다.",
    codex:
      "내부→실물(구현 대기): 얇은 막대가 흑백에서 사라지면 불합격 — 칸 안 막대와 제품 인쇄 경로가 먼저 필요하다.",
  },
  "elementary-mixed-fraction-test-print": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "초등은 대분수, 중학은 가분수 그대로, 이름 묻는 발문은 원문대로다",
    prep: "초3·초5·초6 분수 단원 일일테스트와 중1 시험지를 한 장씩 출력",
    how: "`/tests/{id}/print` 의 `TestPrint` 에 공유 DB(읽기)의 초3 «분수»(가르기 발문) · 초5 «분수의 덧셈과 뺄셈» · 초6 «분수의 나눗셈» 문항과 중1 문항을 `toPrintProblem` 으로 넣어 컴포넌트를 직접 그린다(시험지 행을 만드는 것은 DB 쓰기라 피한다). 판정: 초등 본문 · 빠른 정답 · 해설의 가분수가 KaTeX 대분수 구조, 중학 0, 이름을 부르는 문항은 원문 그대로(19 의 문항 단위 규칙), «2⅝=21/8» 같은 같아지는 단계 미변환, 대분수 정수 ↔ 분수 간격 mm 실측(붙음 · 벌어짐 기준 보고), page.pdf 로 문항 쪽 넘김 · 잘림 0. 근거 시험 `mixedFractionScreens.test.tsx` · `perProblemFractionView.test.tsx`.",
    notes:
      "`elementary-mixed-fraction-per-problem` 이 ③④ 의 규칙을 문항 단위로 바꿨다 — 두 항목을 한 번에 본다.",
  },
  "figure-editor-text-background": {
    verdict: "내부",
    sheet: "studio",
    line: "글자 배경 상자가 글자를 다 덮되 가리지 않고 이웃 점을 안 덮는다",
    prep: "도형 편집에서 글자 셋에 배경색을 준 문항을 학습지로 흑백 출력",
    how: "`figureTextBackground.ts` · `figureTypeset.ts` 로 합성 SVG(수식 라벨 `$x$` · 영문 «일반 글자» · 한글 «넓이», 옅은 노랑 · 진한 파랑, 선 위 글자)를 저장 이미지로 만들어 Chromium 300dpi 래스터. 판정: 글자 잉크 상자 ⊂ 배경 rect, rect 가 text 보다 앞 순서(가림 0), 한글 어림 상자 폭 ↔ 실제 잉크 폭 차 ≤ 15%, rect 와 이웃 꼭짓점 · 점 표식 교차 0. 학습지 print PDF 와 HWPX 속 PNG 에도 같은 검사. 옅은 노랑의 흑백 휘도를 계산해 «거의 흰색»이면 원장님께 여쭐 것으로 보고.",
    paperExtra: [3],
    remainder: "옅은 노랑 글자 배경이 흑백 종이에서 남는지(안 남아도 의견만)",
  },
  "studio-figure-transparent-background": {
    verdict: "실물",
    sheet: "hwpx",
    line: "그림 둘레 라벨이 잘리지 않고 각도 숫자는 곧게 서 있다",
    prep: "AI로 다시 그린 도형 문항 둘을 학습지와 HWPX로 출력",
    how: "`figureEngineBackground.test.ts` · `figureEngineAngleUpright.test.ts` 바탕. 작업실 재작도 경로(`src/lib/dev-ai/figure-spec.ts` → `fitFigureViewport`)로 합성 기하 도형(삼각형 · 60° 각)을 만들어 — 라벨 상자 ⊂ viewBox(가장자리 여백 ≥ 1px), 원본 mm 를 아는 문항은 page.pdf 에서 쪽 넘김 · 잘림 0, 자습 템플릿 print 래스터에서 그림 자리 바탕 = 종이색 #FCFCF8(밝은 사각형 0), HWPX zip 속 PNG 가 RGBA 이고 바깥 픽셀 alpha 0, 각도 라벨 숫자 · ° 의 font-style normal · x 만 italic.",
    paper: [6],
    remainder: "HWPX를 한글에서 열어 그림 바탕이 검거나 회색이 아닌지",
    notes: "sheet 는 남는 몫(한글의 투명 PNG) 기준.",
    codex:
      "내부→실물: PNG 알파는 내부, 한글의 합성 결과가 검정·회색으로 바뀌는지도 명시된 조건이다.",
  },
  "figure-editor-faces": {
    verdict: "내부",
    sheet: "studio",
    line: "채운 면이 선 밖으로 안 새고 흰 틈 없이 선 뒤에 깔린다",
    prep: "도형 편집에서 면 채우기·기울인 사각형 그림 문항을 학습지로 흑백 출력",
    how: "`figureFaceEditing` · `figureFaceSources` · `figureFaceGeometry` · `figureShapeAdjust` 로 needs 의 여섯 경우를 합성 SVG 로 만들어 Chromium 300dpi 래스터: 면 픽셀이 경계 선 밖으로 나간 폭 ≤ 선 굵기 반, 선 ↔ 면 사이 흰 틈 픽셀 0(원 · 호 가장자리 포함), 면 요소가 선 · 글자보다 앞 순서(가림 0), 직각 표시 · 각의 호 안쪽 채움, 꼭짓점 이음 굵기 이상 0. PDF 래스터와 HWPX 속 PNG 를 같은 검사로 견준다. #d9d9d9 의 흑백 농도(약 15%)를 계산해 보고.",
    paperExtra: [3],
    remainder: "기본 회색 면이 흑백 종이에서 보이고 글자를 먹지 않는지",
  },
  "elementary-mixed-fraction-per-problem": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "가분수 나눗셈 문항은 문제지·해설 모두 가분수, 다른 초등은 대분수",
    prep: "초6 가분수 나눗셈 문항과 초5 분수 문항을 문제지·정답지로 출력",
    how: "문항 단위 결정은 `perProblemFractionView.test.tsx` 가 잠근다. 지면 확인: 공유 DB(읽기)의 초6 «(가분수)÷(분수)» 3문항과 대분수로 보이는 초5 문항을 학습지(`NativeProblem` · `AnswerPage`)와 옛 시험지(`TestPrint`) 둘에 그려 — 문제지 본문 KaTeX 에 대분수 0 · 정답지 해설과 같은 분수, 초5 는 대분수, page.pdf 넘침 0.",
    notes: "`elementary-mixed-fraction-test-print` 와 같은 장으로 본다.",
  },
  "choice-number-layout-option": {
    verdict: "내부",
    sheet: "math-templates",
    line: "고른 열 수대로 보기가 서고 긴 보기 문항만 열이 줄어든다",
    prep: "짧은·긴 보기 객관식을 한 시험지에 담아 열 설정 셋으로 출력",
    how: "`choiceLayout.test.ts` · `choiceLayoutRender.test.tsx` 바탕, 브라우저로: 짧은 보기 · 긴 보기 객관식(마크다운 `ProblemContent` + OCR `NativeProblem`)을 «3열 2행» · «5행» · «자동»으로 print 매체에 그려 — 보기 칸마다 getClientRects 줄 수 1, 칸 x 좌표 개수 = 열 수, 긴 문항만 2열 · 1열(다른 문항은 3열 유지), «5행»은 x 좌표 하나, «자동»은 변경 전 커밋과 DOM · 스크린샷 동일(회귀), 3열 칸 사이 gap 실측 mm. 판정 대조에 `scripts/qa/measure-choice-columns.tsx` 재사용.",
    notes:
      "⑤ «3열 간격이 너무 벌어져 보이나»는 종이가 아니라 모양 판단이다 — gap(2rem ≈ 8.5mm)을 수치로 보고하고 화면에서 원장님 의견을 받는다.",
  },
  "studio-svg-figure-width": {
    verdict: "실물",
    sheet: "studio",
    line: "다시 그린 도형의 치수 숫자가 본문 글자보다 작지 않다",
    prep: "작업실에서 다시 그린 도형 문항과 초등 엔진 문항을 함께 출력",
    how: "`e2e/hwpx-figure-scale/scale.spec.ts`(검수 · 화면 · 인쇄 · HWPX 네 자리 실측) 재사용: 다시 그린 도형의 치수 숫자 인쇄 글자 크기 ≥ 본문 13.5px, HWPX `<hp:sz>` 폭(HWPUNIT ÷ 75 = px) = 인쇄 폭 ±1%, 초등 엔진 compact · mid 가 140 · 240px 대비 ±1%, wide 엔진 도형 ≤ 70mm · 문항 열 안.",
    paper: [6],
    notes:
      "형태미확정(blockedBy)은 화면의 wide 엔진 도형이 360 → 264.6px 로 준 것을 원장님이 화면에서 확인하는 일 — 종이와 무관하다. HWPX 크기는 XML 로 충분하다(한글은 hp:sz 를 그대로 쓴다).",
    codex:
      "내부→실물(화면 승인 병행): XML 실측은 기록된 크기만 증명 — 한글에서 연 지면의 실제 표시 폭이 조건이다.",
  },
  "studio-typed-spaces": {
    verdict: "실물",
    sheet: "studio",
    line: "네 칸 띄운 자리가 종이에서도 뚜렷이 벌어지고 넘치지 않는다",
    prep: "편집기에서 한 줄 가운데를 네 칸 띄운 문항을 시험지로 출력",
    how: "`e2e/body-typeset/body-typeset.spec.ts`(편집기 · 검수 카드 · 지면 간격 실측) 재사용: print 매체에서 고정 공백 네 칸 자리 폭 ≈ 보통 공백 폭 × 4(±15%), 그 줄 오른쪽 끝 ≤ 문항 칸, HWPX section XML 에서 그 자리가 탭이고 위치가 미리보기 x 차 ±1mm.",
    paper: [6],
    notes: "한글에서 보는 몫은 `hwpx-grid-order` ⑤ 와 같은 파일로 본다.",
    codex:
      "내부→실물: 미리보기 간격을 XML 탭으로 옮기는 것과 한글에서 그 탭 간격이 유지되는 것은 다른 관측이다.",
  },
  "box-layout-columns": {
    verdict: "내부",
    sheet: "studio",
    line: "〈보기〉 그림 넷이 ㄱㄴ/ㄷㄹ 두 줄로 서고 칸을 넘지 않는다",
    prep: "문제 22와 3열로 고친 9번을 시험지에 담아 출력",
    how: "`e2e/body-typeset/box-layout.spec.ts`(검수 카드 · 지면 · 편집기 그림 자리 실측) 재사용: 문제 22 〈보기〉 그림 넷의 칸 좌표 — ㄱ · ㄴ 같은 y, ㄷ · ㄹ 같은 y, 그림 상자 ⊂ 칸 · 상자 테두리, 렌더 폭 ÷ 원본 mm(줄어든 비율 보고), 9번 `<보기:cols=3>` 은 3열 · `cols` 글 0, 열 표기 없는 1열 상자는 변경 전과 DOM 동일. 자료는 작업실 문서 둘(〈보기〉 그림 넷 문항 · 3열 문항)을 공유 DB 에서 읽고, «3열»은 원문 문자열만 로컬에서 바꿔 렌더(저장 안 함).",
  },
  "side-by-side-columns": {
    verdict: "내부",
    sheet: "studio",
    line: "서답형 소문항이 고른 열대로 나란히 서고 테두리·제목이 없다",
    prep: "서답형 3을 나란히 2열·4열로 묶어 1단·2단 시험지로 출력",
    how: "`e2e/body-typeset/box-side.spec.ts` · `sideBySideParity.test.tsx` 재사용. 서답형 3 원문(공유 DB 읽기)에 `wrapSideBySide`(`conditionBox.ts`)를 로컬로만 적용(저장 안 함): 2열 — (1)(2) · (3)(4) 같은 y, 칸 안 번호 → 그림 → 배점 차례, border-width 0 · 제목 글 0. 4열 · 88mm 단 — 그림 상자 ⊂ 칸 · 단, 줄어든 그림 라벨의 인쇄 글자 크기 계산(작으면 보고), 묶음 위아래 8px. HWPX section XML 에서 한 행이 한 문단 · 칸 차례. 〈보기〉 문제 22 · 9번 회귀.",
  },
  "hwpx-grid-order": {
    verdict: "실물",
    sheet: "hwpx",
    line: "한글에서 (가)~(바) 차례가 원문대로고 분수가 번호 옆에 선다",
    prep: "분수 보기·문제 22·3열 9번을 한 시험지에 담아 HWPX로 열기",
    how: "`hwpxGridRows.test.ts`(9번 실측 좌표 · 분수 보기)와 `e2e/body-typeset/box-layout.spec.ts`(지면 수집 → 파이썬 writer 문단 차례) 재사용. 실제 시험지 HWPX zip 의 section XML 에서: 9번 (가)~(바) 글 차례가 원문과 같고 두 문단(좁은 단이면 세 문단 — 지면 행 수와 같음), 문제 22 는 «ㄱ. ㄴ.» 문단 → 그림 둘 문단 → «ㄷ. ㄹ.» 문단 → 그림 둘, 분수 보기는 번호와 수식이 한 문단, 탭 위치 = 미리보기 x ±1mm, 고정 공백 네 칸 → 탭. 한글은 문단을 XML 차례대로 쓰므로 🔴 차례 결함(원래 문제)은 여기서 판정된다.",
    paper: [6],
    remainder: "한글에서 분수 보기가 번호 옆에 서고 칸 차례가 맞는지",
    codex:
      "내부→실물: 문단·탭 순서는 XML 로 닫고, 분수가 번호 밑으로 내려가는지·칸 간격은 한글 조판 조건이다.",
  },
  "box-narrow-columns": {
    verdict: "내부",
    sheet: "studio",
    line: "2단 시험지의 3열 〈보기〉 식이 칸마다 한 줄이고 칸끼리 안 붙는다",
    prep: "3열로 고친 9번을 1단·2단 시험지로 한 장씩 출력",
    how: "`e2e/body-typeset/box-cols.spec.ts`(88mm · 10.5pt 2열 · 13.2px 3열 좁은 여백 · 180mm 그대로 · HWPX 문단) 재사용, 실제 2단 · 1단 시험지 지면을 print 매체로: 칸마다 getClientRects 줄 1, 3열이면 칸 사이 ≥ 10px · 테두리 ↔ 글 6px, 2열이면 (가)(나) / (다)(라) / (마)(바) 차례, 1단은 3열 · 16/24px, HWPX 문단 수 = 지면 행 수.",
    notes:
      "② «너무 붙어 보이나»는 수치(여백 1.6mm · 간격 2.6mm)로 보고하고 원장님 의견을 받는다.",
  },
  "grid-baseline-align": {
    verdict: "내부",
    sheet: "studio",
    line: "분수 옆 번호·글자가 분수와 같은 바닥줄에 나란히 선다",
    prep: "분수 보기 문항·3열 9번·문제 22를 한 시험지에 담아 출력",
    how: "`e2e/body-typeset/box-cols.spec.ts` 의 «기준선 차 < 1px · 그림 칸 위쪽» 측정을 실제 지면(작업실 `NativeProblem` · 문제은행 `ProblemContent`) print 매체로 돌린다: 행마다 글 칸 기준선 차 < 1px(번호 · «−3» 과 분수 칸), 행 간격 변경 전후 ±2px, 그림 칸(문제 22)은 top 정렬.",
  },
  "hwpx-equation-height": {
    verdict: "실물",
    sheet: "hwpx",
    line: "한글에서 분수 아래가 다음 줄 글자와 겹치지 않고 간격이 고르다",
    prep: "분수·큰 괄호·연립방정식·〈보기〉 분수 든 시험지를 HWPX로 열기",
    how: "먼저 내부: `hwpEquationHeightModel.test.ts`(한글 실측 214건) · `hwpxEquationHeight.test.ts`(분수 줄 고정 높이 ≥ 수식 상자)를 공유 DB 수식 전수(읽기)로 넓혀 «줄 고정 높이 < 수식 상자 높이» 0 을 확인. 남는 판정 — 한글이 그 값을 받아 실제로 분모가 아랫줄을 덮는지 · 간격이 벌어지는지는 한글 앱에서만 보인다(규칙 9 로 한글 COM 은 안 돌린다).",
    paper: [6],
  },
  "hwpx-equation-standard-notation": {
    verdict: "실물",
    sheet: "hwpx",
    line: "한글에서 P·E·V는 곧고 행렬 열이 안 붙으며 ⦁가 제대로 찍힌다",
    prep: "확률·행렬·집합·내적·삼각함수·섭씨 문항을 HWPX로 받아 한글로 열기",
    how: "먼저 내부: `hwpxStandardNotation.test.ts` 를 공유 DB 수식 15,121개 전수 변환(읽기)으로 넓혀 `rm P it` · `^{C}` · `LEFT { … RIGHT }` 짝 · `MATRIX` 문자열을 확인(이미 짝 깨짐 0 실측). 남는 판정 — 행렬 열 간격 · ⦁ 폭(한글 실측 없는 추정값) · 1/4칸이 한글에서 어떻게 보이는지는 한글 앱에서만 보인다.",
    paper: [6],
  },
  "hwpx-factorial-equals": {
    verdict: "실물",
    sheet: "hwpx",
    line: "한글에서 4! = 24 가 ≠ 없이 느낌표와 등호로 찍힌다",
    prep: "4!=24 풀이가 든 경우의 수 문항을 교사용 HWPX로 받아 열기",
    how: "`vendor/hwpx/latex_to_hwpeq.py` 를 공유 DB(읽기)의 133문항 207곳 풀이 수식에 전수로 돌려(`hwpxStandardNotation.test.ts` 확장) 출력에 `!=` 0, `x \\neq 1` → `neq` 유지, `4! =24` · `3! TIMES 2! =12` 꼴 확인.",
    paper: [6],
    remainder: "한글에서 4! = 24 가 ≠ 없이 찍히는지 한 문항만",
    codex:
      "내부→실물: ≠ 제거는 변환기에서 닫고, 등호 앞 가시 간격의 실제 표시는 한글 견본 한 줄로 본다.",
  },
  "table-cell-math": {
    verdict: "내부",
    sheet: "studio",
    line: "표 안 숫자·문자가 발문 수식과 같은 글꼴이고 한글·단위는 그대로다",
    prep: "양초 표가 든 인식 문항을 시험지에 담아 출력",
    how: "`tableCellMath.test.ts` 바탕, `NativeProblem` 지면을 print 매체로: 표의 수 · 한 글자 문자 칸의 computed font-family 가 발문 수식과 같은 KaTeX 글꼴, 한글 · 단위(`cm`) 칸은 본문 글꼴, 표 폭 · 행 높이 변경 전후 ≤ 2px. 자료는 양초 표가 든 작업실 문서(공유 DB 읽기).",
  },
  "figure-label-upright": {
    verdict: "내부",
    sheet: "studio",
    line: "도형 속 30°·2 cm 숫자와 단위가 곧고 x·a만 기울어 있다",
    prep: "각도 표시가 있는 다시 그린 도형 문항을 그대로 출력",
    how: "`figureLabelUpright.test.ts` 바탕, 편집기를 안 거친 AI 재작도 SVG 를 검수 카드 · 지면 렌더 경로로 Chromium 에 그려 숫자 · ° · 단위 조각의 computed font-style normal, 변수(`x` · `a`) italic, 편집기를 열고 닫은 뒤 SVG 글자 조각 동일.",
  },
  "figure-mid-label-line-gap": {
    verdict: "내부",
    sheet: "studio",
    line: "치수선 위 글자 양옆에서 선이 끊기고 틈이 너무 넓지 않다",
    prep: "가운데 글자를 넣은 점선·곧은 선 그림 문항을 학습지로 출력",
    how: "`figureMidLabel.test.ts` 바탕, 점선 곡선 · 곧은 선에 «9 cm» · «x» 가운데 글자(하나는 옮김)를 넣은 합성 SVG 를 `figureTypeset` 으로 조판해 Chromium 300dpi 래스터: 글자 잉크 상자 안 선 픽셀 0, 틈 폭 ÷ 글자 폭(1.3 안쪽이면 합격 · 2 가까우면 보고), 틈 앞뒤 점선 패턴 유지, 옮긴 글자 자리에서 구멍. 지면 PDF 래스터와 HWPX 속 PNG 도 같은 검사.",
  },
  "answer-sheet-solution-postprocess": {
    verdict: "내부",
    sheet: "answer-key",
    line: "해설이 문장마다 줄이 갈리고 $ 같은 날 글자가 하나도 없다",
    prep: "여러 문장·여러 줄 수식 해설 문항을 담아 정답지를 출력",
    how: "`renderPostprocessLeaks.test.tsx` · `solutionExits.test.tsx` 바탕, 학습지 `AnswerPage` 를 print 매체로: 해설이 문장마다 블록으로 갈림(인쇄 정답지 `SolutionText` 결과와 DOM 동일), 글 노드에 `$` · `\\displaystyle` · `\\=` 0 · `.katex-error` 0, 여러 줄 `$$…$$` 의 첫 줄 식이 KaTeX 안에 있음, 쪽 넘김에서 해설 잘림 0(`scripts/qa/measure-answerkey-overflow.tsx` — `.answerSolutions` 가 overflow:hidden 이라 밀린 해설은 통째로 사라진다), PDF 글자 추출과 HWPX XML 에도 날 글자 0. 공유 DB 의 붙은 해설 4행을 읽어 넣는다.",
  },
  "hwpx-repeat-dot": {
    verdict: "실물",
    sheet: "hwpx",
    line: "한글에서 순환소수 점이 숫자 위에 찍히고 엉뚱한 글자가 없다",
    prep: "순환소수가 든 중2 문항을 HWPX로 받아 한글로 열기",
    how: "`hwpxRepeatDot.test.ts` 를 공유 DB(읽기)의 순환소수 문항 전수로 넓혀 HWPX 수식 글에 `repeat-dot` · `htmlClass` 0, `dot {n}` 개수 = 지면의 점 개수, eqsize 폭 계산 통과를 확인.",
    paper: [6],
    remainder: "한글에서 순환마디 점이 첫·끝 숫자 위에 찍히는지",
    codex:
      "내부→실물: dot 스크립트·클래스 유출 0 은 내부, 첫·끝 숫자의 점 위치와 옆 글자 겹침은 한글 화면 판정이다.",
  },
  "english-student-a4": {
    verdict: "내부",
    sheet: "english",
    line: "지문 상자가 잘리지 않고 문항이 쪽에서 안 갈리며 배점·정답이 없다",
    prep: "검토 완료한 영어 세트 하나를 학생용으로 출력",
    how: "`/english/sets/{id}/print?view=student` 의 `EnglishPrintClient` 를 픽스처 세트(객관식 2 · 서술형 1 · 원문 복원 1 · 문단 둘)로 print 매체 + page.pdf: 지문 상자 네 변이 각 쪽 내용 영역 안, 이어질 때 «지문 (이어짐)» 상자, 문항 블록 쪽 경계 분할 0(①~⑤ 같은 쪽), `document.fonts` 로 지면 명조 적재 · 응답 Content-Type 이 글꼴인지(20번 교훈) · computed font-family 첫 글꼴이 실제 쓰임, 답란 border 1px #000, «점» · 배점 글 0, 정답 · 해설 · 근거 글 0, 머리 «검토 완료» · 이름 · 날짜 줄 · 꼬리 «p. N / M» 존재.",
    notes:
      "`english-bundle-sheets`(D-151)가 학생용을 묶음으로 바꾸고 머리 줄을 더했다 — 같은 세트로 두 항목을 함께 본다. «라우트 없음» 조건은 풀렸다.",
  },
  "english-teacher-a4": {
    verdict: "실물",
    sheet: "english",
    line: "교사용 정답 상자의 옅은 회색 바탕이 종이에 보인다",
    prep: "오늘 영어 세트 하나를 교사용으로 출력",
    how: "영어 인쇄용 하네스는 아직 없다 — `e2e/concept-blank-paper` 의 Vite 구성을 본떠 `EnglishPaper`(`useEnglishPages` 가 DOM 으로 쪽을 나눈다)를 띄우는 것을 새로 둔다. 자료는 `src/__tests__/fixtures/englishPrintSet.ts` 에 유형을 더한 고정 세트 + 공유 DB 의 오늘 영어 실제 세트 몇 개(읽기만). Chromium `emulateMedia({media:'print'})` + `page.pdf({format:'A4'})` → 300dpi PNG. view=teacher 로: ① `page.pdf({printBackground:false})` 래스터에서도 정답 상자 영역이 #e8e8eb 근처로 칠해지는가(`.teacherBox` 에 print-color-adjust: exact 가 있다 — 브라우저 «배경 그래픽» 설정과 무관한지 확인) ② 상자 왼쪽 3px 열 픽셀이 연속 ③ 이름표 · 본문 상자 겹침 0, 근거 칸 computed font-family 가 명조 ④ 상자마다 top · bottom 이 같은 A4 쪽 안 · 장마다 넘침 0 ⑤ 지면 글에 «점» · «배점» 0 ⑥ 학생용 · 교사용의 문항 번호 · 보기 순서 배열이 같다. 통과: 모두 0 · 같음.",
    paper: [1],
    remainder:
      "정답 상자의 옅은 회색 바탕이 실제 프린터에서 사라지지 않는가(안 보여도 왼쪽 선 · 이름표는 남는다)",
    notes:
      "항목의 머리 문구 «검토 상태»는 지금 코드에 없다(머리는 «교사용 · 정답 및 해설») — 문구가 낡았다. «라우트는 base 병합 뒤» 조건은 풀렸다(`/english/sets/[id]/print`).",
    codex:
      "내부→실물: 배경 그래픽을 켜고도 회색 면이 안 나오면 불합격이 원문 조건이다(선만 남으면 된다는 완화는 원문과 다르다).",
  },
  "concept-blank-recall-a4": {
    verdict: "실물",
    sheet: "concept-blank",
    line: "완전 백지 줄 칸의 옅은 회색 줄과 모눈이 종이에 보인다",
    prep: "개념 백지 «완전 백지» 학생지를 소단원 하나로 출력",
    how: "하네스 `e2e/concept-blank-paper`(Vite 로 `ConceptBlankPaper` 를 띄워 인쇄 매체로 장마다 넘침 · 빈 틈 · 줄맞춤을 재는 `overflow.spec.ts` · `measure.ts`)를 `?set=counts&view=student` · real-e4 ~ e6 로 돌린다. ① emptyPx ≤ 281(장 1/4) — 칸이 장 아래까지 찬다 ③ align.zoneTop · zoneBottom 0±1px ④ 머리 칸 넘침 0 ⑤ 발 요소(떠올린 개념 · 메모 · p. 1) 존재 ⑥ 다섯 칸 → 3 + 2, 둘째 장 간소 머리 글 ⑦ padding 36/50/20 · 24/50/20 ⑧ 점수 글자 0. 더해 ② `page.pdf({printBackground:false})` 래스터에서 줄 · 모눈이 남는가(A4Page 가 print-color-adjust: exact 를 물려준다 — 그 확인).",
    paper: [1],
    remainder: "옅은 회색 줄 · 16px 모눈이 흑백 프린터에서 사라지지 않는가",
    notes:
      "같은 잔여가 `concept-blank-writing-area-20261020`(공용 답란 · 다섯 형식)에 있다 — 한 장으로 같이 본다.",
    codex:
      "내부→실물: 배경을 켜고도 회색 줄·모눈이 없으면 불합격 — 공용 답란과 같은 종이에 둔다.",
  },
  "concept-blank-term-a4": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "«용어 → 뜻» 쓰기 줄이 장 끝까지 가고 ○× 동그라미가 보인다",
    prep: "«용어 → 뜻» 문항 3개 · 11개로 두 번 출력",
    how: "하네스 `e2e/concept-blank-paper`(Vite 로 `ConceptBlankPaper` 를 띄워 인쇄 매체로 장마다 넘침 · 빈 틈 · 줄맞춤을 재는 `overflow.spec.ts` · `measure.ts`)로 B 지면(counts 문항 3 · 11, real-*): ① align.rulePitch 전부 30px(7.94mm) ② ○× 테두리 1.5px #a0a0a8 — 래스터에서 원 둘레 픽셀 연속 · 흰 바탕 대비 약 2.6:1 ③ qnLeftSpread 0 · qnWidths 같음(문 9 · 문 10) ④ 11문항 → 6 + 5, 번호 연속 ⑤ emptyPx ≤ 281 ⑥ 두 줄 ○× 문장 상자와 동그라미 상자 교차 0 ⑦ 학생지에 답 · 까닭 글 0(`student-clear.spec.ts`).",
    notes:
      "쓰기 줄 7.9mm 가 손글씨에 맞는가는 종이 검수가 아니라 디자인 판단 — mm 값으로 보고한다. 공용 답란 항목과 겹친다.",
  },
  "concept-blank-cloze-a4": {
    verdict: "실물",
    sheet: "concept-blank",
    line: "분수 · 단위가 답인 빈칸에 연필로 답을 써 넣을 수 있다",
    prep: "초3 «분수와 소수» · «들이와 무게» 문장 빈칸 학생지 출력",
    how: "`e2e/concept-blank-paper/ink.spec.ts`(빈칸 폭 ↔ 제품 수식 경로로 그린 답의 실제 폭) + `overflow.spec.ts`(blankDrop · 번호 기준선 · KaTeX 기준선 · leaks · mathErrors · emptyPx) + `student-clear.spec.ts`(학생지에 핵심어 0). 초3 «분수와 소수» · «들이와 무게» 실제 은행 표본을 넣는다. 통과: 빈칸 폭 ≥ 답 잉크 폭 · 최대 240px, 밑줄 깊이 0.2em±, 번호 · 첫 줄 기준선 차 ≤ 1px, 분수 줄의 윗줄 · 아랫줄 겹침 0, 적용 상자 테두리 · «답» 밑줄 존재, emptyPx ≤ 281, `$` · `\\frac` 글자 0.",
    paper: [2],
    remainder: "분수 · «1000 mL» 같은 답의 빈칸이 손글씨로 써 넣을 만한 폭인가",
    codex:
      "내부→실물: 렌더한 수식의 잉크 폭 기준과 학생이 분수·«1000 mL» 를 손으로 쓰는 기준은 다르다 — 후자가 합격 조건이다.",
  },
  "concept-blank-map-a4": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "개념 지도의 금색 원 · 가지 선 · 칸이 겹치지 않고 찍힌다",
    prep: "«개념 지도»를 개념 6개 · 3개로 두 번 출력",
    how: "하네스 `e2e/concept-blank-paper`(Vite 로 `ConceptBlankPaper` 를 띄워 인쇄 매체로 장마다 넘침 · 빈 틈 · 줄맞춤을 재는 `overflow.spec.ts` · `measure.ts`)로 D 지면(counts 가지 1 ~ 6, real-*): ② 가지 곡선과 칸 글 상자 교차 0, 선 끝이 칸 옆변 가운데 근처 ③ 칸끼리 교차 0 · «뜻» 줄 · «예» 칸 존재 ④ align.pairTop 0 ⑤ emptyPx ≤ 281 ⑥ 예 물음 뒤 빈칸 밑줄. ① 금색 원은 `page.pdf({printBackground:false})` 래스터에서도 면이 칠해지는가 + 흰 글씨와 금색(#A57F00)의 회색조 대비 계산(약 3.7:1 — 굵은 큰 글씨 기준 3:1 넘음).",
  },
  "concept-blank-figure-a4": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "그림 카드의 금색 점선 이름표 칸이 보이고 비어 있다",
    prep: "도형 단원 «그림 보고 쓰기»를 2 · 5 · 6문항으로 출력",
    how: "하네스 `e2e/concept-blank-paper`(Vite 로 `ConceptBlankPaper` 를 띄워 인쇄 매체로 장마다 넘침 · 빈 틈 · 줄맞춤을 재는 `overflow.spec.ts` · `measure.ts`)로 E 지면(counts 2 · 5 · 6 · 7, 도형 단원 real-*): ① 그림 SVG 상자가 카드 칸 안 · 선 1.6px ② 금색 점선 네모 존재(래스터 픽셀) ③ 이름 줄 · 쓰기 줄 간격 30px ④ align.pairTop · pairHeight 0 ⑤ emptyPx ≤ 281 ⑥ 학생지 이름표 칸 글 0. 일곱 → 4 + 3 · 다섯 → 마지막 카드 두 줄기.",
  },
  "concept-blank-key-a4": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "채점표의 굵은 핵심어가 흑백에서도 굵기로 갈린다",
    prep: "개념 백지를 «학생지 + 채점표»로 출력",
    how: "하네스 `e2e/concept-blank-paper`(Vite 로 `ConceptBlankPaper` 를 띄워 인쇄 매체로 장마다 넘침 · 빈 틈 · 줄맞춤을 재는 `overflow.spec.ts` · `measure.ts`)로 view=key: ① 핵심어 computed font-weight ≥ 700, 그 안 KaTeX 가 굵은 벌로 그려지는가(`measure.ts` 의 «굵은 핵심어 안 수식의 굵기»가 잰다) · 갈색 #8a3b12 회색조 명도 계산 ② keyCols 같음 · 세 칸 첫 줄 기준선 차 ≤ 1px ③ E 줄 작은 그림 속 이름표의 가장 작은 글자 크기(pt) 보고 · 분수 줄 겹침 0 · 개념 열 넘침 0 ④ 안내 상자가 마지막 장에만 ⑤ 학생지 «문 n» 과 채점표 번호 · 순서 대조 ⑥ «교재 문장» 글 0 ⑦ leaks 0.",
    notes:
      "E 줄 이름표 글씨의 «읽히는 최소 크기» 기준이 정해져 있지 않다 — 잰 최소 pt 를 보고 리드가 정한다.",
  },
  "concept-blank-sheet-code": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "모든 장 맨 아래 코드 줄이 잘리지 않고 쪽 번호가 이어진다",
    prep: "형식 둘 이상 · 여러 장짜리 개념 백지를 «전체»로 출력",
    how: "`e2e/concept-blank-paper/code.spec.ts`(코드 정원) + `overflow.spec.ts` 로 형식 둘 이상 · 여러 장: ① 모든 장에 `data-cb-code` 줄, 줄 아래 끝이 종이 끝에서 ≥ 5mm ③ «n/N» 이 학생지 · 채점표 몫마다 1..N 연속 ④ 코드 줄 상자와 발 · 채점 안내 상자 교차 0 ⑤ 9px #6b6b72 글 대비(흰 바탕 약 5:1) 계산. ② 폰 판독은 하지 않는다(아래).",
    notes:
      "② «폰으로 찍어 코드를 옮겨 적기»는 낡았다 — 사진 채점은 이제 쪽마다 QR 을 읽는다(`concept-blank-scan-20261125`), `decodeSheetCode` 는 시험에서만 쓰인다. 직접 고른 지면(`concept-blank-pick-20261112`)에는 코드 줄이 아예 없다.",
  },
  "concept-blank-ten-per-level": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "하 · 중 · 상 10개씩 뽑은 여러 장이 잘림 · 빈 장 없이 이어진다",
    prep: "소단원 하나 · 형식 다섯 · 처음 값으로 «전체» 출력",
    how: "`CB_PLUS=1` 로 하네스 `e2e/concept-blank-paper`(Vite 로 `ConceptBlankPaper` 를 띄워 인쇄 매체로 장마다 넘침 · 빈 틈 · 줄맞춤을 재는 `overflow.spec.ts` · `measure.ts`)의 plus-* 전수(일흔둘 대단원 · 한 시간 남짓): 넘침 0 · 빈 장 0 · 겹침 0. ② D 지도 «(1) · (2)» 번호는 DOM 글 대조 ③ 소단원 돌려 뽑기(4 · 3 · 3)는 `compose.ts` 단위 시험 ⑤ 학생지 · 채점표의 차례 · 수 대조. ④ «같은 개념의 난이도 짝 용어가 다른 물음으로 읽히는가»는 종이가 아니라 은행 글 검토 — 짝 목록을 뽑아 읽는다.",
    notes:
      "하브루타(26 §11)로 은행이 32,400 → 20,466장으로 줄어 «10개씩»이 안 차는 소단원이 있다(정원 미달 허용) — 표본은 지금 은행으로 다시 고른다. 은행 3차(cb-ten-*)는 main 에 있다.",
  },
  "concept-blank-review-key-notes": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "채점 안내 상자가 잘리지 않고 그림 속 단위 글자가 곧다",
    prep: "채점표만, 소단원 하나 · 형식 넷 · 처음 값으로 출력",
    how: "하네스 `e2e/concept-blank-paper`(Vite 로 `ConceptBlankPaper` 를 띄워 인쇄 매체로 장마다 넘침 · 빈 틈 · 줄맞춤을 재는 `overflow.spec.ts` · `measure.ts`)로 view=key · 소단원 하나 · 형식 넷 · 처음 값 10: ① 채점 안내 상자 넘침 0 · 발/표와 교차 0 ② 안내 상자 글을 코드 문구와 문자열 대조(«핵심어가 다 들어가야» 0) ③ 은행 그림 물음에 «금색» 0(문자열) + 물음이 가리키는 단서(이름표 · 점 이름)가 그 SVG 글에 있는가 대조, 흑백 래스터는 눈으로 한 번 ④ 그림 SVG 단위 글자 font-style normal · 시간 띠 두 구간 길이 비 2:1 ⑤ e5-1-3-3-xc28 지면 글에 «3 m» 있고 «mathrm» 0.",
  },
  "concept-blank-review-terms": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "채점표 좁은 개념 칸의 긴 수식 용어가 겹치지 않고 읽힌다",
    prep: "초3 «들이와 무게» · 초5 «분수의 곱셈» 채점표 출력",
    how: "하네스 `e2e/concept-blank-paper`(Vite 로 `ConceptBlankPaper` 를 띄워 인쇄 매체로 장마다 넘침 · 빈 틈 · 줄맞춤을 재는 `overflow.spec.ts` · `measure.ts`)(real-e3 · e5 · m3, 필요하면 CB_PLUS)로 A ~ D 학생지 + 채점표: ① B 긴 용어 상자와 쓰기 줄 상자 교차 0 ② 채점표 «개념» 열 넘침 0 · 옆 칸 겹침 0 ③ D 가지 이름이 가지 상자 안 ④ 채점표 장 아래 빈 틈 비율을 표로(불합격 아님) ⑤ A 채점표 안내 상자가 장 아래에 붙고 둘째 줄에 «사례 문항은 싣지 않았다». «읽히는가»는 300dpi 래스터에서 세 줄 이상 접힌 굵은 수식 용어 목록과 글자 크기를 뽑아 보고한다(프린터와 무관한 판단).",
    notes:
      "항목의 수치(용어 3,309장 등)는 10-03 기준 — 그 뒤 §11 · §12 로 은행 글이 또 바뀌었다. «용어를 줄이나 칸을 넓히나»는 종이 검수가 아니라 디자인 결정.",
  },
  "concept-blank-havruta-apply": {
    verdict: "내부",
    sheet: "concept-blank",
    line: "«나» 칸 풀 자리에 까닭 한두 문장을 연필로 쓸 수 있다",
    prep: "초3 «1-4 곱셈» 문장 빈칸 학생지 출력",
    how: "하네스 `e2e/concept-blank-paper`(Vite 로 `ConceptBlankPaper` 를 띄워 인쇄 매체로 장마다 넘침 · 빈 틈 · 줄맞춤을 재는 `overflow.spec.ts` · `measure.ts`)로 초3 «1-4-3» C 지면 view=both: ① «나» 머리말 DOM 글이 «방금 쓴 뜻으로 답하고, 까닭을 쓰시오.» · 높이 한 줄 ③ 채점표 «나» 칸 긴 답 문장 넘침 0 · 옆 칸 교차 0 ④ 안내 상자 «나» 줄이 접혀도 상자 넘침 0. ② 풀 자리 높이(120px ≈ 32mm 이상) + «답» 줄을 mm 로 보고.",
    paper: [2],
    remainder: "«나» 풀 자리 · 답 줄에 까닭 한두 문장이 손글씨로 들어가는가",
  },
  "english-bundle-sheets": {
    verdict: "내부",
    sheet: "english",
    line: "묶음마다 따로 뽑은 종이에 다른 묶음 문항 · 원 지문이 없다",
    prep: "여섯 유형이 다 든 영어 세트를 묶음마다 출력",
    how: "영어 인쇄용 하네스는 아직 없다 — `e2e/concept-blank-paper` 의 Vite 구성을 본떠 `EnglishPaper`(`useEnglishPages` 가 DOM 으로 쪽을 나눈다)를 띄우는 것을 새로 둔다. 자료는 `src/__tests__/fixtures/englishPrintSet.ts` 에 유형을 더한 고정 세트 + 공유 DB 의 오늘 영어 실제 세트 몇 개(읽기만). Chromium `emulateMedia({media:'print'})` + `page.pdf({format:'A4'})` → 300dpi PNG. 묶음마다 학생용: ① 변형 묶음 DOM 에 원 지문 상자 0 ② 머리 묶음 줄 글 = 화면 단추 라벨 ③ 지면 문항 번호 집합 = 그 묶음 문항(다른 묶음 0) — 한 묶음이 한 인쇄 작업이라 양면이어도 두 묶음이 한 장에 붙지 않는다 ④ PDF 쪽 수 = 단추 쪽 수, 장마다 넘침 0 ⑤ «걷은 뒤» 같은 안내 글 0 ⑥ 묶음 하나 세트에 묶음 줄 0. 누출로 묶음이 셋인 세트를 공유 DB 에서 읽어 넣는다.",
    notes:
      "«수업에서 묶음 1 → 걷기 → 묶음 2 순서를 따르게 되는가»는 종이 검수가 아니라 실사용 관찰 — 체크리스트에서 뺀다.",
  },
  "english-grammar-underline": {
    verdict: "내부",
    sheet: "english",
    line: "어법 밑줄이 g · y · p 아래 끝에 닿지 않고 꺾쇠 글자가 없다",
    prep: "어법 문항이 든 영어 묶음을 출력",
    how: "영어 인쇄용 하네스는 아직 없다 — `e2e/concept-blank-paper` 의 Vite 구성을 본떠 `EnglishPaper`(`useEnglishPages` 가 DOM 으로 쪽을 나눈다)를 띄우는 것을 새로 둔다. 자료는 `src/__tests__/fixtures/englishPrintSet.ts` 에 유형을 더한 고정 세트 + 공유 DB 의 오늘 영어 실제 세트 몇 개(읽기만). Chromium `emulateMedia({media:'print'})` + `page.pdf({format:'A4'})` → 300dpi PNG. 고정 자료에 g · y · p 가 든 밑줄 구간과 두 줄에 걸친 구간을 일부러 넣는다. 학생용 · 교사용: ① 지면 글에 «<u>» · «</u>» 0 ② 300dpi 래스터에서 g · y · p 아래 끝 픽셀과 밑줄 픽셀이 겹치지 않는다(지면 명조의 내림 깊이 < 0.3em + 1px) ③ 밑줄 ↔ 제 줄 기준선 거리 < 밑줄 ↔ 다음 줄 글자 윗끝 거리 ④ ①~⑤ 번호 상자 아래 밑줄 픽셀 0 ⑤ 줄 바뀐 구간은 getClientRects 줄마다 밑줄 ⑥ 선 색 · 굵기(1px 먹색) 확인 ⑦ 줄 끝 꼬리 길이 px 보고.",
    notes:
      "0.3em 은 «검수 시작값» — 래스터에서 닿으면 0.32em 으로 내리는 것까지 코드로 끝난다.",
  },
  "english-vocab-underline": {
    verdict: "내부",
    sheet: "english",
    line: "어휘 밑줄도 꺾쇠 없이 그어지고 번호 아래엔 선이 없다",
    prep: "어휘 문항이 든 영어 묶음을 출력",
    how: "`english-grammar-underline` 과 같은 하네스 · 같은 자 — 어휘 문항(g · y · p 구간 포함): ① «<u>» 글자 0 ② 내림 글자와 밑줄 픽셀 겹침 0 ③ 번호 아래 밑줄 0. 학생용 · 교사용 둘 다.",
  },
  "english-teacher-head-notes": {
    verdict: "내부",
    sheet: "english",
    line: "교사용 첫 쪽 안내 두 줄이 본문과 겹치지 않는다",
    prep: "묶음이 둘 이상인 영어 세트를 교사용으로 출력",
    how: "영어 인쇄용 하네스는 아직 없다 — `e2e/concept-blank-paper` 의 Vite 구성을 본떠 `EnglishPaper`(`useEnglishPages` 가 DOM 으로 쪽을 나눈다)를 띄우는 것을 새로 둔다. 자료는 `src/__tests__/fixtures/englishPrintSet.ts` 에 유형을 더한 고정 세트 + 공유 DB 의 오늘 영어 실제 세트 몇 개(읽기만). Chromium `emulateMedia({media:'print'})` + `page.pdf({format:'A4'})` → 300dpi PNG. 묶음 둘 이상 · 누출 짝이 있는 세트의 교사용: ① 안내 `dl` 이 첫 쪽에만 ② 이름표(«배부 순서» · «답이 보이는 문항») 높이 한 줄 ③ 값이 접혀도 이름 줄 · 본문 상자 교차 0 ④ 첫 쪽 넘침 0 ⑤ 안내 글을 화면이 쓰는 같은 함수 출력과 문자열 대조 ⑥ 교사용 문항 번호 = 세트 전체(학생용 묶음 선택과 무관).",
  },
  "english-bare-choice-marks": {
    verdict: "내부",
    sheet: "english",
    line: "삽입 · 어법 문항에 «① ①»처럼 번호가 두 번 찍히지 않는다",
    prep: "삽입 · 밑줄형 어법 문항이 든 영어 세트 출력",
    how: "`src/lib/english/options.ts` 단위 시험 + 영어 인쇄용 하네스는 아직 없다 — `e2e/concept-blank-paper` 의 Vite 구성을 본떠 `EnglishPaper`(`useEnglishPages` 가 DOM 으로 쪽을 나눈다)를 띄우는 것을 새로 둔다. 자료는 `src/__tests__/fixtures/englishPrintSet.ts` 에 유형을 더한 고정 세트 + 공유 DB 의 오늘 영어 실제 세트 몇 개(읽기만). Chromium `emulateMedia({media:'print'})` + `page.pdf({format:'A4'})` → 300dpi PNG: ① 삽입 문항 보기 줄 DOM 0 · 글 속 ( ① ) ~ ( ⑤ ) 다섯 ② 밑줄형 어법 보기 줄 0 ③ «① grow» 꼴은 번호 한 번 ④ 교사용 «정답 ③» ⑤ 보기 줄이 빠진 뒤 장마다 넘침 0 · 빈 쪽 0.",
  },
  "english-four-choice-unmentioned": {
    verdict: "내부",
    sheet: "english",
    line: "«언급 없음» 문항 보기가 네 줄이고 다섯째 번호가 없다",
    prep: "«언급 없음»과 다섯 보기 문항이 섞인 세트 출력",
    how: "영어 인쇄용 하네스는 아직 없다 — `e2e/concept-blank-paper` 의 Vite 구성을 본떠 `EnglishPaper`(`useEnglishPages` 가 DOM 으로 쪽을 나눈다)를 띄우는 것을 새로 둔다. 자료는 `src/__tests__/fixtures/englishPrintSet.ts` 에 유형을 더한 고정 세트 + 공유 DB 의 오늘 영어 실제 세트 몇 개(읽기만). Chromium `emulateMedia({media:'print'})` + `page.pdf({format:'A4'})` → 300dpi PNG: ① «언급 없음» 문항 보기 항목 4개 · 다섯째 번호 0 ② 보기 줄 간격 · 번호 열 computed 값이 다섯 보기 문항과 같다 ③ 교사용 정답 번호 ① ~ ④ ④ 문항 사이 간격이 다섯 보기 문항과 같다.",
  },
  "english-open-types-d158": {
    verdict: "실물",
    sheet: "english",
    line: "해석 · 문장 전환 답 한 문장이 한 줄 답란에 손글씨로 들어간다",
    prep: "해석 · 문장 전환 · 단어 배열 문항이 든 세트 출력",
    how: "영어 인쇄용 하네스는 아직 없다 — `e2e/concept-blank-paper` 의 Vite 구성을 본떠 `EnglishPaper`(`useEnglishPages` 가 DOM 으로 쪽을 나눈다)를 띄우는 것을 새로 둔다. 자료는 `src/__tests__/fixtures/englishPrintSet.ts` 에 유형을 더한 고정 세트 + 공유 DB 의 오늘 영어 실제 세트 몇 개(읽기만). Chromium `emulateMedia({media:'print'})` + `page.pdf({format:'A4'})` → 300dpi PNG: ② 공통 빈칸 문장이 줄마다 갈리고 빈칸 밑줄 존재 ③ «( 말 / 말 / 말 )» 에서 닫는 괄호만 다음 줄로 넘어간 줄 0 ④ 공통 빈칸 · 단어 배열이 변형 묶음 — 같은 장에 원 지문 상자 0 ⑤ 여러 줄 안내문 원문의 줄바꿈이 지문 상자에서 유지(white-space). ① 은 공유 DB 세트의 답 길이 분포와 답란 폭(mm)을 대어 «한 줄에 들어갈 손글씨 글자 수» 어림을 보고한다.",
    paper: [2],
    remainder: "해석 · 문장 전환 답 한 문장을 한 줄 답란에 손으로 써 본다",
    notes: "모자라면 «유형별 답란 줄 수»는 원장님 결정(D-07).",
    codex:
      "내부→실물: 실제 답을 한 줄에 쓸 수 있는지가 조건 — 정해지지 않은 필기 폭을 임계값 삼아 합격시키지 않는다.",
  },
  "math-block-tail-break": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "연립식 · 행렬 다음 글이 새 줄에서 시작하고 빈 줄이 안 생긴다",
    prep: "연립식 · 구간별 함수 교과서 문항 시험지와 정답지 출력",
    how: "`scripts/qa/count-block-tail-breaks.ts --list`(공유 DB 읽기)로 218행 번호를 뽑아, `scripts/qa/paperProbe.tsx` 방식(TestPrint CSS · KaTeX · Tailwind 그대로 · 인쇄 매체)으로 문제지와 정답지에 그린다. ① `.katex-display` 바로 뒤 글의 첫 글줄 top ≥ 수식 bottom ② 둘 사이 세로 간격 ≤ 본문 한 줄 높이(빈 줄 추가 0) ③ 정답지 해설의 행렬 뒤 식이 다른 줄. 통과: 218행 전부.",
  },
  "formula-line-center-gap": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "글 다음 식만 있는 줄이 가운데에, 글과 한 줄쯤 떨어져 있다",
    prep: "초4 곱셈 어림 · 중2 등식 문항이 든 시험지 출력",
    how: "E40303-A05-001 · J20106-A04-001 · 보기 있는 객관식 하나(공유 DB 읽기)를 제품 지면 1단 · 2단 인쇄 매체로(`paperProbe.tsx`): ① 식 문단 가운데 x − 칸 가운데 x ≤ 2px ② 글 마지막 줄 아래 ~ 식 위 간격이 한 줄 높이의 0.8 ~ 1.3배 ③ 보기 왼쪽 정렬 ④ `estimateProblemPx` ≥ 잰 높이 · 넘침 0(`scripts/qa/measure-print-overflow.tsx --only`).",
  },
  "elem-columnop-dedup": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "세로셈 그림이 다시 나오지 않고 그림에 정답이 안 보인다",
    prep: "초4 곱셈 · 리본 테이프 · 초5 이등변삼각형 문항 시험지 출력",
    how: '먼저 막힘 확인 — 10-20 지면 전수 반영과 10-21 D-164 초등 적용 뒤 «초등 바뀌는 행 0»이 기록돼 있다(`docs/planning/tracks/reports/problem-display-decisions-20261021/elem-apply-record.md`). `refresh-engine-content.ts --all-plans --families ["elem:*"]` 드라이런(읽기)으로 0 을 다시 확인. 그 뒤 공유 DB 읽기로 초4 1-3-1 · 1-3-2 · 1-3-6 · 2-3-6 · 초5 2-3-2 행: ① «230 × 57 … 일의 자리» 행에 그림 0 ② 리본 SVG 라벨 «? m» · 가운데 금 0 ③ 이등변삼각형 SVG 라벨이 밑변만 + 같은 길이 표시 ④ 지면에 그려 문항 칸 빈 틈 비율 보고.',
    notes:
      "blockedBy(적재본 갱신)는 10-21 적용으로 풀린 것으로 보인다 — 읽기로 확인만 하면 된다.",
  },
  "sheet-second-pass-josa-legend-subq": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "초등 조사가 받침에 맞고 그림그래프 범례가 «□ = ?» 이다",
    prep: "초6 띠그래프 · 초3 그림그래프 문항이 든 시험지 출력",
    how: "공유 DB 읽기로 초6 1-5-1 · 초3 2-6-1 · J10203-D15-001: ① 초등 발문 · 해설 전수에서 받침과 조사 불일치 0(문자열 — 첫 문장 «학생들이 좋아하는») ② 그림그래프 SVG 범례 글 «□ = ?» ③ J10203-D15-001 발문이 한 문단(소문항 머리로 안 갈림 — 파서 단위 시험 + 지면 DOM).",
    notes:
      "blockedBy 는 10-21 초등 적용(«바뀌는 행 0»)으로 풀린 것으로 보인다.",
  },
  "sheet-third-pass-nowrap-symbols-figures": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "긴 식이 칸을 넘지 않고 도 기호가 네모로 안 찍힌다",
    prep: "고등 이차함수 · 지수 분수 · 교과서 각도 문항 시험지 출력",
    how: "공유 DB 읽기 행을 제품 지면 인쇄 매체로: ① 고등 «$y=-2(x^2+2x+2)^2+…$» 행 scrollWidth ≤ 칸 폭 ② «$8^{\\frac14}$» 지수 분수 글자 크기 < 밑 글자 × 0.75 ③ «°» · «∥» 가 지면 글꼴 글리프로 그려지는가(래스터에서 네모 0 · 글리프 폭) ④ 초4 시계 SVG 바늘 선분과 «12» 글 상자 교차 0 ⑤ J10203-D15-001 «⑴ ⑵» 가 등호 위 · 식 상자와 교차 0 ⑥ 〈보기〉 «ㄱ. … ㄴ.» 사이 간격 값.",
    notes:
      "blockedBy 중 초등 그림은 10-21 적용으로 풀렸다. 교과서 이름표(J10203-D15 · D23 · D42) 묶음이 공유 DB 에 들어갔는지는 읽기로 확인.",
  },
  "sheet-fourth-fifth-pass-marks-grids": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "㉠과 식이 한 줄에 있고 점 옮기기 모눈이 칸 수를 다 담는다",
    prep: "초5 기호 보기 · 초4 점의 이동 문항 시험지 출력",
    how: "엔진 문형을 씨앗 여럿으로 돌려 전수: ① 초5 «㉠ 식» 이 nowrap 한 덩어리 — 칸 폭을 흔들어도 ㉠ 과 식 첫 글자의 글줄 top 같음 ② 초4 점의 이동 SVG — 옮긴 점 좌표가 모눈 안 · 이름 글 상자 칸 안 ③ 초6 위에서 본 쌓기나무 viewBox 가 칸 안. 공유 DB 적재본도 같은지 읽기로 대조.",
    notes: "blockedBy 는 10-21 초등 적용으로 풀린 것으로 보인다.",
  },
  "math-particle-join-20261021": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "식 뒤 «의» · «입니다»가 식과 한 줄에 있고 사이에 네모가 없다",
    prep: "식 뒤 조사가 줄 끝에 걸리는 중등 문항 시험지 출력",
    how: "있는 Chrome 시험(`src/__tests__/unit/mathParticleBreakChrome.test.tsx` · `mathNowrap.test.tsx`)을 공유 DB 표본(식 뒤 조사 행 수천 · 칸 폭 여럿)으로 넓힌다: ① 식(마지막 조각)의 마지막 글줄 = 조사의 첫 글줄 ② 긴 식 «…+k$이므로» 행 넘침 0 ③ PDF 래스터 · 텍스트에서 식과 조사 사이 빈칸 · 네모 0 ④ HWPX XML 에 U+2060 0(렌더러만 넣는다 — 0 이면 한글 확인이 필요 없다).",
    notes: "HWPX 에 U+2060 이 실리면 그때만 한글 확인이 남는다.",
  },
  "figure-slots-20261021": {
    verdict: "실물",
    sheet: "hwpx",
    line: "한글에서 그림들이 한 줄, 그 아래 «⑴ ( )» 캡션이 한 줄로 선다",
    prep: "그림 자리 교과서 문항 시험지를 HWPX로 받아 한글로 열기",
    how: "먼저 공유 DB 읽기로 `[그림:` 이 든 교과서 행 수 — 2단계 묶음(`4b21d2983`)이 적용됐는지. 0 이면 아직 막힘. 있으면 J20602-B02-001 · J10505-B30-001 · J10403-A15-001 · J10801-A72-001 · J10405-C47-001 · J10404-C21-001 을 지면 인쇄 매체로: ① 캡션 상자가 제 그림 바로 아래 · 가로 가운데 일치 ② 묶음이 쪽 경계와 교차 0 ③ 그림이 설명과 물음 사이 · 발문 뒤 그림 모음에 같은 그림 0 ④ 캡션 괄호 폭 mm 보고. HWPX XML: 그림 문단 → 캡션 문단 차례 · 캡션 안 전각 공백 보존(문자열). 교재: `scripts/qa/textbookSlotRender.sweep.test.tsx` 로 자리 없는 교재 바이트 동일 · 자리 문항 위치.",
    paper: [2, 6],
    remainder:
      "한글에서 HWPX 를 열어 그림 줄 · 캡션 줄 · 캡션 괄호 폭이 그대로인가",
    notes:
      "지면 쪽은 math-sheet 묶음이다 — 종이 잔여는 없고 한글 확인만 남는다.",
    codex:
      "내부→실물: 그림→캡션 XML 순서·정원은 내부, 한글에서 한 줄씩 서고 괄호가 안 접히는지·실제 응답 폭은 남는다.",
  },
  "elem-consensus-josa-hapsho-column": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "세로셈의 두 수와 기호가 자리에 맞고 빈 답 칸이 충분하다",
    prep: "초3 «세로셈으로 계산하시오» 문항이 든 일일테스트 출력",
    how: "10-21 공유 DB 적용(34,064행 · 확인 «바뀌는 행 0»)으로 막힘은 풀렸다. 공유 DB 읽기로 초3 1-1 · 초4 큰 수 · 초6 비례식 행을 지면에: ① 식과 조사 같은 글줄(`math-particle-join` 과 같은 자) ② «세로셈으로 계산하시오» SVG — 자릿수 열 x 정렬 · 연산 기호 자리 · 빈 답 칸 크기 mm 보고 ③ 합쇼체 물음이 어절에서만 갈림.",
  },
  "math-keep-all-20261021": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "줄 끝에서 낱말이 «구하시 / 오»처럼 갈리지 않는다",
    prep: "서술이 긴 중등 문항과 해설이 든 시험지 · 정답지 출력",
    how: "높이 캐시 전수(118,551행 · 제품 글꼴)는 이미 쟀다. 남은 것: ① 글줄마다 첫 조각이 어절 중간(«오.» · «니다.»)인 줄 0(Range 로 줄 머리 검사) ② 줄 끝 남는 폭 분포 보고 ③ 보기 2열 · 〈보기〉 · 캡션 넘침 0 ④ 늘어난 문항과 다음 문항 · 답란 교차 0 ⑤ 기출 2단 오른쪽 단 ⑥ 정답지는 `TestPrint` 가 쪼갠 **뒤**의 장을 브라우저로 다시 재서 해설 넘침 0(항목이 «다시 잰 적 없다»고 적은 빈칸 — `scripts/qa/measure-answerkey-overflow.tsx` 를 쪼갠 뒤 기준으로).",
  },
  "figure-hatch-fill-20261111": {
    verdict: "실물",
    sheet: "studio",
    line: "빗금 세 방향 · 세 간격이 종이에서 갈리고 회색으로 안 뭉개진다",
    prep: "도형 하나에 빗금 방향 셋×간격 셋을 칠한 시험지와 HWPX",
    how: "종이 전에 할 내부 점검: `figureHatch.ts` 의 간격(긴 변의 1/90 · 1/60 · 1/40) · 굵기(간격의 12%)로 작은 도형 · 큰 도형 안 선 개수와 mm 굵기를 계산(성김이 두세 줄만 남는지), 빗금 굵기 ÷ 테두리 굵기, 패턴 바탕 투명(바탕 사각형 0), 시험지 · HWPX 에 실리는 그림에 빗금이 남는가(래스터라면 해상도). 결정적 물음 «종이에서 세 방향 · 세 간격이 갈리고 회색으로 뭉개지지 않나»는 프린터에 달렸다.",
    paper: [3],
    notes: "한글에서 HWPX 열기(⑤)도 같이 본다.",
  },
  "condition-box-boundary-20261204": {
    verdict: "실물",
    sheet: "hwpx",
    line: "한글에서 (가) · (나) 상자 뒤 발문이 상자 밖에 있고 «•»가 없다",
    prep: "조건 상자 · 〈보기〉 문항 시험지를 HWPX로 받아 한글로 열기",
    how: "`e2e/export-condition` 하네스(PDF 글 · 선 기하를 `verify-pdf.py` 로 잰다)에 13번 꼴 자료를 넣는다 — 다시 인식은 유료 호출이라 하지 않고, 공유 DB 에 저장된 작업실 문서를 읽거나 단위 시험 자료를 쓴다. ① 발문 글 y > 상자 아래 테두리 ② 항목마다 한 줄 · (나) · ㄴ. 앞 «•» 0 ③ 〈보기〉 열 수 전후 같음 ④ 라벨 없는 불릿 상자의 «•» 유지. HWPX XML: 상자(표) 안 문단에 발문 0 · «•» 0.",
    paper: [6],
    remainder: "한글에서 HWPX 를 열어 상자 경계 · 항목 줄이 지면과 같은가",
    codex:
      "내부→실물: 파싱 경계·라벨 불릿은 내부, 선·면 장식과 문단이 따로 나가 한글 지면에서 문단이 상자 밖인지는 한글 견본이 필요하다.",
  },
  "named-quantity-italic-20261205": {
    verdict: "내부",
    sheet: "hwpx",
    line: "한글에서 «넓이를 S라 할 때»의 S는 기울고 점 이름은 곧다",
    prep: "넓이 S · 점 이름 문항 시험지를 HWPX로 받아 한글로 열기",
    how: "단위 시험 + 지면 DOM: «넓이를 S라 할 때 · S의 값»의 S 가 KaTeX 기울임(mathnormal), «점 A» · «원 O» · «ABC» 는 정자(mathrm). HWPX 수식 문자열에서 S 앞 정자 표지(rm) 0 · 점 이름 앞 rm 있음.",
    paperExtra: [6],
    remainder: "한글에서 HWPX 를 열어 S 기울임 · 점 이름 정자가 같은가",
  },
  "exam-analysis-blog-html-20261207": {
    verdict: "실물",
    sheet: "other",
    line: "네이버 블로그 임시 글에 붙인 총평 그림 · 캡션이 차례대로 들어간다",
    prep: "총평 있는 시험지에서 [블로그용 총평지] 눌러 네이버 임시 글에 붙이기",
    how: "가지는 main 에 병합됐다(`d129e4992`) — 배포 여부만 확인. Playwright 로 V3 총평지를 띄워(업로드 길은 모킹): ② 캡처 전에 명조 · Abril 글꼴 적재 완료 + 캡처 PNG 를 글꼴 맞춘 참조와 픽셀 대조 ③ 어두운 테마 블록 PNG 바탕이 흰색이 아님 ⑤ 같은 총평 재클릭 시 재사용 분기(`src/__tests__/unit/examAnalysisBlogSheet.test.ts` 확장) · 클립보드 HTML 이 블록마다 그림 + 캡션 차례. ④ 이미 올라간 그림 주소를 공유 DB 에서 읽어 인증 없이 200 인지 — 새로 올리는 것은 운영 저장소 쓰기라 하지 않는다.",
    hold: "종이가 아니라 네이버 블로그 편집기 확인이다 — 임시 글에 붙여넣기까지만 본다.",
    remainder:
      "네이버 블로그 편집기에 붙였을 때 블록마다 그림 한 장 + 캡션이 들어가는가",
    notes:
      "종이 인쇄가 아니라 외부 앱 확인이다 — 한 장 체크리스트의 «기타» 칸.",
    codex:
      "내부→실물(무인쇄): 코드의 마지막 관측은 클립보드 쓰기 성공 — 붙여넣기 뒤 네이버가 그림·캡션을 어떻게 보존하는지가 첫 질문이다.",
  },
  "english-extract-paper": {
    verdict: "실물",
    sheet: "hwpx",
    line: "한글에서 영어 추출 시험지의 밑줄 · 상자 · 문단이 그대로 남는다",
    prep: "영어 «문제 추출» 견본 지면을 HWPX로 받아 한글로 열기",
    how: "Playwright 로 `/dev/english-extract-paper`(최고관리자 전용 — 로그인한 세션 필요) 1단 · 2단을 인쇄 매체 PDF → 300dpi PNG: ① «[1~2]» 1회 · 2번 위 0 · «[3~4]» 0 ② «<u>» 글자 0 · would · NOT · moving 밑줄 픽셀 · 번호 아래 0 ③ 주어진 문장 · 글 상자 네 변 픽셀 연속 ④ 표 보기 (A) · (B) 열 x 정렬 ⑤ (A) · (B) 문단 사이 빈 줄 · W: / M: 줄마다 갈림 · «$15» · «_____» · «[were/was]» · «( ① )» 가 KaTeX 밖 글자 그대로 ⑥ 그림 모드 원본 이미지 잘림 0 · 크롭 안에 [n~m] 머리 글 없음 ⑦ «배점 숨기기» 켬(기본)이면 글 문항에 «점]» 0 · 끔이면 발문 끝에 1회(2026-12-08 — 수학처럼 · `english-extract-choices-scores-20261208`). HWPX XML: 밑줄 글자 속성 · 상자(표) · 문단 수.",
    paper: [6],
    remainder: "한글에서 HWPX 를 열어 밑줄 · 상자 · 문단이 남는가",
    notes:
      "`english-extract-figures` 와 같은 견본 지면 · 같은 HWPX 한 부로 같이 본다.",
    codex:
      "내부→실물: 그룹 머리·텍스트 모드·정렬은 내부, 한글에서 밑줄·상자·문단이 남는지가 마지막 조건이다.",
  },
  "english-chart-figures-20261208": {
    verdict: "실물",
    sheet: "english-extract",
    line: "빗금 · 점 · 검정 · 회색 · 빈칸 막대와 세 선 무늬가 흑백에서 갈린다",
    prep: "영어 도표 문항을 ③에서 다시 그려 ④로 담아 흑백 출력",
    how: "`scripts/figure/test_elem_charts.py` · `src/__tests__/unit/figureEnglishCharts.test.ts` 에 더해 SVG 를 300dpi 래스터로: ③ 제목 · 범례 · 항목 이름(3줄 접힘 포함) 글 상자가 서로 · 막대 · 점과 교차 0, «Children’s» 의 ’ 가 U+2019 · 기울임 0, «8-10» 사이 간격 = 보통 글자 간격, «(%)» 에 % 존재 ④ 낱말 사이 0.17em 을 mm 로 보고 ⑤ 값 라벨과 보조선 점선이 겹칠 때 라벨 글자 픽셀이 끊기지 않는가. ① ② 는 회색조 래스터에서 채움 평균 명도 · 빗금 주기 · 선 무늬 차이를 계산까지만.",
    paper: [3],
    remainder:
      "흑백 프린터에서 막대 채움 다섯과 실선 · 점선 · 잔점선이 서로 갈리는가",
    notes:
      "«다시 그리기»는 AI 경로(`/api/dev/unified/ai`)라 새로 그리면 유료 — 공유 DB 에 이미 그린 문항이나 엔진 고정 자료로 출력한다.",
    codex:
      "내부→실물: 폭 70mm 에서 0.6 단위 빗금은 약 0.117mm — 실제 흑백에서 점·빗금·잔점선이 갈리는지 종이로 본다.",
  },
  "english-extract-flow-20261208": {
    verdict: "내부",
    sheet: "english-extract",
    line: "단 끝에서 잘린 영어 지문이 반 글줄 없이 다음 단 · 쪽으로 이어진다",
    prep: "긴 지문 문항이 든 영어 추출 시험지 ④ 미리보기 · 인쇄 미리보기",
    how: "Chromium 으로 ④ 미리보기 · 인쇄 PDF: 조각(`[data-flow-piece]`)마다 경계 위아래 4px 안에 글자 잉크 0(반 글줄 없음) · 앞 조각 마지막 글줄 + 뒷 조각 첫 글줄이 원문 차례로 이어짐(글자 대조) · 밑줄(<u>) 아래끝이 앞 조각 안 · 뒷 조각 첫머리에 번호 · 빈 줄 없음 · 1단 · 2단 × 템플릿 둘 · 끔이면 옛 쪽 나누기와 같은 쪽 수. HWPX 는 이어 싣기 끔으로 내보낸다(`hwpxLayout.ts` 가 가린 조각을 아직 담는다).",
    notes:
      "HWPX 이어 싣기는 미지원 — `hwpxLayout.ts` 의 `visible()` 이 `[data-flow-piece]` 창 밖을 건너뛰게 하면 풀린다.",
  },
  "english-extract-answer-20261208": {
    verdict: "내부",
    sheet: "english-extract",
    line: "영어 정답지에 공통 지문 해석이 한 번 · 문항마다 해석 → 해설 → 오답 → 어휘",
    prep: "해설을 만든 영어 추출 시험지 ④ 에서 «정답 · 해설지 포함» 켬",
    how: "`/dev/english-extract-paper` 에서 «정답 · 해설지 포함»을 켜고 1단 · 2단 인쇄 매체 PDF → 300dpi PNG: ① 빠른 채점표 칸 글 = ② · ② · ① · ③ · ⑤ ② «[1~2] 공통 지문» 1회 · 1번 해설 위 · 2번 위 0 ③ 문항 블록 안 차례 [해석] < [해설] < [오답 풀이] < [어휘](DOM 순서) ④ 정답지 안 `.katex` 0 · «<u>» 글자 0 · NOT 밑줄 픽셀 · «$15» 글자 그대로 ⑤ [오답 풀이] 줄 수 = 보기 수 - 1(1번 셋) ⑥ 해설은 글줄 사이에서만 다음 단 · 쪽으로 이어진다(2026-12-26 — `english-answer-flow-20261226`) ⑦ «빠른 정답만»이면 «정답과 해설» 0 ⑧ HWPX XML 정답 쪽 문단 차례. 단위 시험 `EnglishExtractAnswer.test.tsx` · `EnglishExtractPrintGuard.test.tsx` 가 ①~⑤ 의 DOM 쪽을 이미 잡는다.",
    notes:
      "해설 생성은 유료 AI 호출이라 견본은 지어낸 해설을 붙여 둔 판이다(`withEnglishExtractSolutions`). 운영 작업실의 실제 해설 글은 «전체 해설 생성» 뒤 같은 지면으로 본다.",
  },
  "english-extract-descriptive": {
    verdict: "실물",
    sheet: "english-extract",
    line: "영어 서술형 답 줄 밑줄이 단 끝까지 · 손으로 쓸 높이 · 〈보기〉 상자는 수학과 같다",
    prep: "`/dev/english-extract-paper` 맨 끝 서술형 셋을 1단 · 2단으로 출력",
    how: "Chromium 으로 `/dev/english-extract-paper`(최고관리자 전용 — 로그인한 세션 필요) 인쇄 매체 PDF → 300dpi PNG: ① 서술형 3 · 4 · 5 의 답 줄 밑줄(`[data-english-extract-answer-blank]`) 오른쪽 끝 = 단 오른쪽 끝 ± 1mm(마침표가 있는 줄은 마침표 폭만큼 앞) ② «〈보기〉» · «〈조건〉» 상자 테두리 · 머리 자리가 수학 〈보기〉 상자(`StaticBoxQuoteCard` · `boxCardStyle.ts`)와 같은 클래스 · 같은 px ③ 〈조건〉 1. 2. 가 줄마다 · 물음 줄(1) What …)에는 밑줄 픽셀 0 ④ 2단에서 상자 · 답 줄이 단 끝에 걸리게 만든 자료로 «문제 이어 싣기» 조각 경계가 상자 안을 지나지 않음 ⑤ 배점은 «배점 숨기기» 끔일 때 발문 끝에만(2026-12-08 — 수학처럼 · D-148 은 세트 지면의 것). HWPX XML: 상자 테두리 · 답 줄의 아래 테두리가 rect 장식으로 남음.",
    paper: [2, 6],
    remainder: "답 줄 밑줄 사이 높이가 학생이 손으로 쓸 만한가",
    notes:
      "`english-extract-paper` · `english-extract-figures` 와 같은 견본 지면 · 같은 HWPX 한 부로 같이 본다.",
  },
  "english-extract-figures": {
    verdict: "내부",
    sheet: "hwpx",
    line: "한글에서 영어 도표 문항의 도표가 지문 위에 그림으로 남는다",
    prep: "도표 문항을 담은 영어 추출 시험지를 HWPX로 받아 한글로 열기",
    how: "`/dev/english-extract-paper` 의 5번(도표 문항) 1단 · 2단 인쇄 매체: ① 세로 차례 발문 → 도표 → 지문(The above graph …) ② 도표 상자가 단 폭 안 · 가운데 · 글(Weekly Reading Time · 2019 ~ 2021 · 100 · 130) 존재 ③ 도표 폭 = `figureWidthStyle` 결과 · 70mm 이하 ④ 2단에서 넘치게 만든 자료로 «출력을 멈춘다» 문지기 동작. ⑥ 운영 문서는 공유 DB 에 이미 다시 그린 영어 문서를 읽어 같은 지면으로(새로 다시 그리기는 유료 AI 호출이라 하지 않는다). HWPX XML 에 도표가 그림 개체로.",
    paperExtra: [6],
    remainder: "한글에서 HWPX 를 열어 도표가 그림으로 남는가",
    notes: "`english-extract-paper` 와 같은 HWPX 한 부로 같이 본다.",
  },
  "english-extract-choices-scores-20261208": {
    verdict: "실물",
    sheet: "english-extract",
    line: "영어 추출 시험지의 보기가 고른 배치대로 줄 서고 · 배점이 수학처럼 발문 끝에",
    prep: "`/dev/english-extract-paper` 를 «보기 번호 배치» 넷 × «배점 숨기기» 켬/끔으로 출력",
    how: "Chromium 인쇄 매체 지면 DOM: ① 보기 칸(`[data-english-extract-option-row] > li`)의 x 가 행마다 같은 열에서 ±1px · 열 수 = `choiceColumnCount`(수학 함수) 값 · 표 보기는 `table` 그대로 ② 보기 칸 안 글줄 수 — «자동» · «3열 2행»에서 1(접힘 0) ③ 발문(`[data-english-extract-prompt]`) 끝 글이 « [N점]» · 계산된 글꼴이 발문과 같음 · «배점 숨기기» 켬이면 «점]» 0 ④ 2단 이어 싣기에서 조각 경계(`[data-flow-piece]`)가 한 행 안을 지나지 않음 ⑤ HWPX XML 에서 여러 열 보기의 한 행이 한 문단 · 탭 자리 = 미리보기 x ± 1mm. 단위 시험 `EnglishExtractQuestion.choiceLayout.test.tsx` · `EnglishExtractFlowCoverage.test.tsx` · `englishExtractHwpx.test.tsx` 가 ①③④⑤ 의 DOM · 수집 쪽을 이미 잡는다.",
    paper: [6],
    remainder:
      "짧은 영어 보기가 2열이 된 «자동»이 종이에서 원본 시험지처럼 보이는가 · 한글에서 여러 열 보기 · 배점이 남는가",
    notes:
      "`english-extract-paper` · `english-extract-descriptive` 와 같은 견본 지면 · 같은 HWPX 한 부로 같이 본다.",
  },
  "prompt-negation-bold-20261208": {
    verdict: "내부",
    sheet: "math-sheet",
    line: "발문의 «않은 · 않는 · 아닌»이 굵은 밑줄 · 상자 · 보기 · 해설은 그대로",
    prep: "부정어 발문 · 〈보기〉 상자 문항을 담은 수학 시험지 + /dev/english-extract-paper",
    how: "Chromium 인쇄 매체 지면 DOM: ① 부정어 글자의 계산된 font-weight ≥ 600 · text-decoration-line = underline(수학 `strong.underline` · 영어 `u > strong`) ② 〈보기〉 상자 · 보기 칸 · 정답지 해설 · 영어 지문 · 각주 안 부정어는 font-weight 400 · 밑줄 0 ③ 부정어가 든 발문의 줄 수 · 문항 블록 높이를 굵기 끈 렌더와 견주어 넘침 자(`estimateProblemPx`) 안쪽인가 ④ HWPX XML 의 그 글 조각에 굵게 · 밑줄 속성. 단위 시험 `promptNegation.test.ts` · `negationEmphasisMath.test.tsx` · `negationEmphasisEnglish.test.tsx` · `negationEmphasisHwpx.test.tsx` 가 ①②④ 의 DOM · 수집 쪽을 이미 잡는다.",
    paperExtra: [6],
    remainder:
      "수학 밑줄(글꼴 기본 두께)과 영어 밑줄(1px · 0.3em)의 차이가 종이에서 거슬리는가 · 한글에서 굵게 · 밑줄이 남는가",
  },
  "textbook-dialogue-chalkboard-sky-student": {
    verdict: "실물",
    sheet: "textbook",
    line: "칠판 판서 글자 · 수식이 컬러 · 흑백에서 읽히고 두 학생 말풍선이 갈린다",
    prep: "대화 켬으로 만든 교재의 판서 · 두 학생이 든 쪽을 컬러 · 흑백으로 출력",
    how: "코드로 끝낸 것: `textbookRecoveryDialogueRender.test.ts`(TEXTBOOK_VISUAL_TEST=1)가 Chromium 의 계산된 스타일로 칠판 바탕 · 분필 글자 · 제목(8.5pt 700 · 분필 노랑) · 굵은 용어 흰색 · 분수선과 근호의 색 = 분필 색 · 둘째 학생 말풍선 · 테두리 · 꼬리의 하늘색 · 첫째 노랑 · 선생님 흰색 · 나무틀(3pt)과 받침이 최소 간격에서도 이웃 대사와 0.3mm 넘게 떨어짐을 잰다. 출간 경로(PDF)에서 «유리수와 소수» 쪽 나눔이 바꾸기 전과 같았다. 종이에만 남는 것: 짙은 바탕 위 밝은 글자의 번짐(제목 · 덧말 8.5pt, 본문 9.2pt 이상)과 흑백에서 하늘(회색 약 91%) · 노랑(약 93%)의 구별 — 계산으로는 거의 같다.",
    paper: [3],
    remainder:
      "칠판 위 글자 · 수식이 번지지 않고 읽히는가 · 흑백에서 두 학생 말풍선이 갈리는가",
  },
  "textbook-theme-user-colors-20261208": {
    verdict: "실물",
    sheet: "textbook",
    line: "고른 색의 말풍선 · 칠판 · 개념 상자가 종이에서 갈리고 읽힌다",
    prep: "«바다» + 칸마다 하나씩 바꿔 만든 교재의 개념 설명 · 개념 정리 · 유형 문제 쪽을 컬러로 출력",
    how: "코드로 끝낸 것: `textbookThemeRender.test.ts`(Chromium)가 변수 판과 박힌 판의 블록 자리 · 높이 · 계산된 색이 같음(기본색은 바이트까지 같음)을 재고, 대비 4.5:1 미만은 화면 · 서버가 둘 다 거절한다(`textbookQuickCreateLayout.test.ts`). 종이에만 남는 것: 옅은 바탕(말풍선 · 개념 상자)이 프린터에서 사라지지 않는가 · 고른 색끼리 갈리는가.",
    paper: [3],
    remainder: "옅은 바탕 말풍선 · 개념 상자가 종이에서 보이고 서로 갈리는가",
  },
  "textbook-theme-mono-20261208": {
    verdict: "실물",
    sheet: "textbook",
    line: "«흑백 인쇄» 묶음의 두 학생 말풍선 · 칠판 · 개념 상자가 흑백에서 갈린다",
    prep: "«흑백 인쇄»로 만든 교재의 같은 쪽을 흑백 레이저로 출력",
    how: "코드로 끝낸 것: `textbookThemeRender.test.ts` 가 흑백 묶음에서 블록마다 자리 · 높이가 기본색과 같음을 잰다. 종이에만 남는 것: 회색 단계(#eeeeee · #d9d9d9 · #f0f0f0)가 프린터에서 갈리는가 · #333333 칠판의 분필 글자.",
    paper: [3],
    remainder:
      "흑백에서 두 학생 말풍선 · 개념 상자 바탕이 갈리고 칠판 글자가 읽히는가",
  },
  "textbook-component-order-20261208": {
    verdict: "내부",
    sheet: "textbook",
    line: "차례를 바꾼 교재가 모든 소단원 · 목차 · 학습 안내에서 바꾼 차례다",
    prep: "«유형·실전 문제»를 맨 앞으로 옮겨 만든 교재",
    how: "`textbookQuickCreateOrder.test.ts` 가 저장된 교재에서 잰다: 소단원마다 보낸 차례 · 문제 번호도 그 차례 · «대화 읽기 확인»을 «개념 설명» 앞에 두면 쓰기 전에 거절 · 책 앞과 색인이 보낸 차례(목차는 맨 앞) · 학습 안내의 활동 차례 · 차례를 보내지 않으면 지금 차례 · 교재가 차례를 지닌다. 쪽 번호 · 목차는 지금 조판기가 그대로 매긴다(새 지면 모양이 없다).",
  },
  "textbook-figure-size-20261217": {
    verdict: "실물",
    sheet: "textbook",
    line: "엔진 그림 라벨이 종이에서 2.4 ~ 2.5mm 로 고르고, 오른쪽 그림이 글과 안 겹친다",
    prep: "엔진 문항 교재 초안(중2 평행사변형 3 · 4번 쪽 · 중1 · 초등 그림 쪽 · 초6 쌓기나무 · 초5 모눈 쪽 한 장씩)을 새 조판기(v6)로 PDF 내보내 출력",
    how: "코드로 끝낸 것: `textbookFigureSize.test.ts` 가 엔진 그림 <img> 폭이 라벨 기준 폭 그대로(줄이지 않음) · 자리 차례 ①②③ · 같은 문항은 늘 같은 자리 · 발문 «[그림]» 가림을, `textbookFigurePlacement.test.ts` 가 차례 · 경계값을, `figureUnitSize.test.ts` 가 라벨 없는 그림의 반복 단위(쌓기나무 모서리 · 모눈 칸)와 하한을 잰다. `scripts/qa/textbook-figure-size/samples.ts` 가 실제 조판기 · Chromium 으로 표본 79문항의 겹침 0 · 칸 밖 0 · 줄어듦은 «폭 초과»(교재에서 빠질 문항)뿐 · 하한으로 키운 쌓기나무 모서리 6.0mm · 모눈 칸 5.0mm 임을 잰다. 종이에만 남는 것: 2.46mm 라벨이 프린터에서 읽히는가 · 문항마다 라벨 크기가 고르게 보이는가 · 6mm 쌓기나무를 셀 수 있는가.",
    paper: [3],
    remainder:
      "그림 안 라벨 글자가 문항마다 같은 크기로 읽히는가(자로 2.4 ~ 2.5mm)",
  },
  "figure-oversize-engine-20261217": {
    verdict: "실물",
    sheet: "textbook",
    line: "교재 칸에 그림이 제 폭으로 들어가고 흑백에서 눈금·이름·색 표식이 읽힌다",
    prep: "갱신된 그래프·점 모눈·각도기·실물 장면이 든 학습지와 교재를 A4 100%로 출력",
    how: "`test_elem_textbook_fit.py`와 `textbookFigureOversizeEngine.test.ts`로 그림 폭과 라벨 배치를 검사했다. 묶음별 폭과 앞뒤 시안 검수는 `docs/planning/tracks/reports/textbook-figure-oversize-20261217.md`에 있다. 종이에서는 띠 아래 표식과 조각이 짝지어지고 각도기 양끝 눈금과 장면의 치수가 읽히는지 본다.",
    hold: "학습지는 적재본 갱신 후, 교재는 갱신과 칸 판 배선 후 실제 출력본으로 확인한다.",
  },
  "textbook-binding-spread-20261221": {
    verdict: "실물",
    sheet: "textbook",
    line: "제본한 책의 책등이 접는 선 사이에 들고 가장자리에 흰 줄이 없다",
    prep: "스위치를 켠 계정의 발행 교재에서 «제본소 파일» 학생용 묶음을 받아 제본(표지 펼침은 A3 이상)",
    how: "코드로 끝낸 것: `textbookBindingGeometry.test.ts` 가 책등 공식 · 펼침 치수(210 + 책등 + 210 + 6 × 303)를, `textbookBindingSpread.test.ts` 가 꼴 넷의 차례 · 교사용 «· 교사용» · 5mm 미만 글자 없음 · 뒷표지 켠 항목만을, `textbookBindingVerticalText.test.ts` 가 세운 글 숫자 묶음(1자 한 칸 · 2 ~ 3자 줄인 한 칸 · 4자 이상 눕힘 · 빈칸 0.3em)을 잰다. `textbookBindingSpread.integration.test.ts` 가 실제 Chromium PDF 의 쪽 수 · 쪽 크기 · 글꼴(Noto Sans KR 만 · 이름 없는 Type3 없음)을 본다. 종이에만 남는 것: 실제 종이 두께가 어림값(80g 0.10mm)과 맞아 책등이 접는 선에 드는가 · 재단 여백 3mm 로 흰 줄이 안 남는가 · 유광 코팅 위 글자가 읽히는가.",
    hold: "제본소 · 표지 종이(미색 · 백색 모조지 + 유광 코팅)로 실제 책을 한 권 만들어야 보인다 — 원장님 실물 검수.",
  },
  "textbook-academy-name-20261221": {
    verdict: "실물",
    sheet: "textbook",
    line: "긴 학원 이름 · 영문 없음 교재의 열한 자리가 한 줄로 서고 워터마크가 칸 안에 든다",
    prep: "DB 칸 적용 · 배포 뒤 시험 지점의 «교재 표지»를 한글 20자 · 영문 16자로 바꿔 교재 하나, 영문을 비워 교재 하나를 만든다",
    how: "코드로 끝낸 것: `textbookAcademyName.test.ts` 가 열한 자리가 한 함수의 값을 쓰는지(하드코딩 전수 grep) · 영문을 비우면 영문 줄이 빠지는지를, `textbookAcademyName.integration.test.ts` 가 실제 Chromium 에서 20자 · W/M 16자의 넘침 0 · 높이가 기본 이름과 같음(줄 바뀜 0) · 워터마크가 칸 폭에 맞춰 줄어 칸 안을, `textbookAcademyFreeze.test.ts` 가 초안에 얼리기 · 발행 잠금을 본다. 인재원 침산 값의 교재는 지금 main 과 화소로 같다(본문 · 정답과 해설 · 표지 펼침 79쪽). 종이에만 남는 것: 인쇄기의 글꼴 · 여백에서 긴 이름이 읽히는가 · 워터마크의 옅은 색이 종이에서 보이는가.",
    hold: "DB 칸이 운영에 적용되고 배포된 뒤라야 지점 값으로 교재를 만들 수 있다 — 원장님 실물 검수.",
  },
  "worksheet-solution-flow-20261222": {
    verdict: "실물",
    sheet: "answer-key",
    line: "해설 글자 크기가 모두 같고, 긴 풀이가 다음 단으로 줄 잘림 없이 이어진다",
    prep: "시험지 만들기에서 서술형(심화상) 문항이 든 2단 시험지를 정답과 해설까지 뽑는다",
    how: "코드로 끝낸 것: `answerKeyLayout.test.ts` 가 긴 풀이의 문장 나눔 · 배율 1 · 28px 간격을, `nativeDescriptiveAuthorPrint.test.tsx` 가 채점 기준표가 해설지에 없음을 본다. 실제 Chromium 에서 16문항으로 넘침 0 · 줄 잘림 0 을 봤다. 종이에만 남는 것: 단을 넘어 이어지는 풀이가 자연스럽게 읽히는가.",
    hold: "여섯 줄의 견본에 긴 서술형 해설지가 없다 — 시험지 하나를 따로 뽑아 본다.",
  },
  "high-paper-20261223": {
    verdict: "내부",
    sheet: "answer-key",
    line: "고등 시험지의 긴 답 · 행렬 이름 · 로그 밑이 겹치거나 떨어지지 않는다",
    prep: "여섯 과목에서 28문항씩, 견줄 중2 · 중3 한 벌씩",
    how: "2026-12-23 실제 Chromium 으로 여덟 벌 224문항의 시험지와 정답지를 그려 쟀다: 수식 오류 0 · 깨진 그림 0 · 빠진 해설 0 · 빠른 정답이 제 칸을 넘음 0(고치기 전 29) · 다른 줄끼리 글자가 1.5px 넘게 닿는 문항 4. 이름의 글꼴과 로그 밑은 `geometryNotation.test.ts`, 칸 규칙은 `answerKeyOverflow.test.ts` 가 지킨다.",
    remainder:
      "분수가 이어지는 해설 줄(대수 사인법칙 문항)이 종이에서 답답하지 않은가",
  },
  "high-common1-quadratic-graphs-20261223": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "이차함수 그래프의 눈금 수 · 음의 부호 · 점선 · 끝점과 도형의 치수선이 종이에서 또렷하게 읽힌다",
    prep: "문항을 은행에 실은 뒤 HC10211 ~ HC10213 의 그림 문항을 섞은 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: `highQuadraticItems.test.ts` 가 그림에서 다시 읽은 꼭짓점 · 축 · 절편 · 끝점과 발문의 일치, 그림이 빠지거나 라벨이 바뀐 문항의 저장 거절을 본다. 별책 조판기 · 실제 Chromium 으로 450문항을 모두 조판해 넘침 0 을 봤다. 종이에만 남는 것: 작은 라벨과 점선, 굵기 0.9 의 치수선이 프린터에서 읽히는가.",
    hold: "문항이 아직 은행에 없다 — 승인하고 실은 뒤 시험지를 뽑아 본다.",
  },
  "high-engine-choice-figures-20261224": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "보기 다섯의 엔진 그래프가 번호 칸 안에서 또렷하고 번호와 겹치지 않는다",
    prep: "보기 그림 유형의 문항을 실은 뒤 학습지 · 시험지 · 교사용으로 출력(싣기 전에는 본보기 지면)",
    how: "코드로 끝낸 것: `highChoiceFigures.test.ts` 가 그림에서 다시 읽은 판정(조건을 만족하는 그림이 정답 하나) · 그림과 번호의 함께 섞임 · 그림 결함을 본다. `highChoiceFiguresPglite.test.ts` 가 보기 그림 칸 적재 · 승인 뒤 출제 자격을 본다. `choice-figure-sample.tsx paper` 가 학습지 탐침에서 칸 다섯 그려짐 · 번호와 그림의 상자 겹침 0 을 잰다(2026-12-24 통과). 종이에만 남는 것: 칸 폭(약 39mm)으로 줄어든 그래프의 선 · 축 글자가 프린터에서 읽히는가.",
    hold: "보기 그림 유형의 문항이 아직 은행에 없다 — 저작해 실은 뒤 뽑아 본다.",
  },
  "arithmetic-high-common1-20261223": {
    verdict: "실물",
    sheet: "arithmetic",
    line: "고등 연산의 지수 · 근호 안 음의 부호 · 켤레 윗줄 · 행렬이 또렷하고 풀이 자리가 넉넉하다",
    prep: "연산대장에서 공통수학1의 단원마다 두세 유형씩(행렬은 꼭) 담아 «유형» 템플릿 2단으로 문제지와 정답지를 출력",
    how: "코드로 끝낸 것: `arithmeticHighDefinitions.test.ts` 가 98유형의 검산 · 변조 거절 · 중복 없음 · 다시 열기 · KaTeX 조판을 본다. 실제 Chromium 의 출력 화면에서 조판 오류 0 과 줄이 바뀌는 자리를 눈으로 봤다. 종이에만 남는 것: 작은 지수와 근호 안 부호가 읽히는가 · 손으로 풀 자리가 모자라지 않는가.",
    hold: "여섯 줄의 견본에 고등 연산 학습지가 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "arithmetic-high-algebra-20261223": {
    verdict: "실물",
    sheet: "arithmetic",
    line: "대수 연산의 분수 지수 · 로그의 밑 · 합의 기호 위아래 수가 또렷하고 풀이 자리가 넉넉하다",
    prep: "연산대장에서 대수의 단원마다 두세 유형씩(유리수 지수 · 로그부등식 · 삼각부등식 · 수열의 합은 꼭) 담아 «유형» 템플릿 2단으로 문제지와 정답지를 출력",
    how: "코드로 끝낸 것: `arithmeticHighDefinitions.test.ts` 가 111유형의 검산 · 변조 거절 · 중복 없음 · 다시 열기 · KaTeX 조판을 본다. 실제 Chromium 의 출력 화면에서 111유형을 네 문항씩 뽑아 조판 오류 0 과 겹침 · 넘침이 없음을 눈으로 봤다. 종이에만 남는 것: 지수와 로그 밑의 작은 분수가 읽히는가 · 손으로 풀 자리가 모자라지 않는가.",
    hold: "여섯 줄의 견본에 고등 연산 학습지가 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "arithmetic-high-calculus1-20261223": {
    verdict: "실물",
    sheet: "arithmetic",
    line: "미적분1의 극한 기호 아래 글자 · 적분의 위끝과 아래끝 · 묶음 괄호 속 분수가 또렷하고 풀 자리가 있다",
    prep: "연산대장에서 미적분1의 단원마다 두세 유형씩(좌극한과 우극한 · 연속이 되도록 하는 미지수 · 정적분의 성질은 꼭) 담아 «유형» 템플릿 2단으로 문제지와 정답지를 출력",
    how: "코드로 끝낸 것: `arithmeticHighDefinitions.test.ts` 가 102유형의 검산 · 변조 거절 · 중복 없음 · KaTeX 조판을 본다. 실제 Chromium 의 출력 화면에서 102유형을 네 문항씩 뽑아 조판 오류 0 과 겹침 · 넘침이 없음을 눈으로 봤다. 종이에만 남는 것: 극한과 적분의 작은 글자가 읽히는가 · 손으로 풀 자리가 모자라지 않는가.",
    hold: "여섯 줄의 견본에 고등 연산 학습지가 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "arithmetic-high-calculus2-20261223": {
    verdict: "실물",
    sheet: "arithmetic",
    line: "미적분2의 합의 기호 위아래 글자 · 지수 자리의 분수 · 정적분의 위끝과 아래끝이 또렷하고 풀 자리가 있다",
    prep: "연산대장에서 미적분2의 단원마다 두세 유형씩(급수의 합 · 삼각함수의 정적분 · 단면의 넓이로 구하는 부피는 꼭) 담아 «유형» 템플릿 2단으로 문제지와 정답지를 출력",
    how: "코드로 끝낸 것: `arithmeticHighDefinitions.test.ts` 가 157유형의 검산 · 변조 거절 · 중복 없음 · KaTeX 조판을 본다. 실제 Chromium 의 출력 화면에서 157유형을 네 문항씩 뽑아 조판 오류 0 과 겹침 · 넘침이 없음을 눈으로 봤다. 종이에만 남는 것: 지수와 적분 끝의 작은 글자가 읽히는가 · 손으로 풀 자리가 모자라지 않는가.",
    hold: "여섯 줄의 견본에 고등 연산 학습지가 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "arithmetic-high-common2-20261223": {
    verdict: "실물",
    sheet: "arithmetic",
    line: "공통수학2의 집합 기호 · 분수 속의 분수 · 분모의 근호가 또렷하고 풀 자리가 있다",
    prep: "연산대장에서 공통수학2의 단원마다 두세 유형씩(세 집합의 연산 · 분모나 분자에 분수가 있는 유리식 · 무리함수의 정의역과 치역은 꼭) 담아 «유형» 템플릿 2단으로 문제지와 정답지를 출력",
    how: "코드로 끝낸 것: `arithmeticHighDefinitions.test.ts` 가 160유형의 검산 · 변조 거절 · 중복 없음 · KaTeX 조판을 본다. 종이에만 남는 것: 여집합과 분수 속의 작은 글자가 읽히는가 · 손으로 풀 자리가 모자라지 않는가.",
    hold: "여섯 줄의 견본에 고등 연산 학습지가 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "arithmetic-high-geometry-20261223": {
    verdict: "실물",
    sheet: "arithmetic",
    line: "기하의 벡터 화살표 · 선분의 윗줄 · 분수의 제곱식이 또렷하고 풀 자리가 있다",
    prep: "연산대장에서 기하를 고르고 단원마다 두세 유형씩(평행이동한 쌍곡선 · 직육면체에서 이루는 각 · 구와 평면 · 벡터의 크기와 내적은 꼭) 담아 «유형» 템플릿 2단으로 문제지와 정답지를 출력",
    how: "코드로 끝낸 것: `arithmeticHighDefinitions.test.ts` 가 151유형의 검산 · 변조 거절 · 중복 없음 · KaTeX 조판을 본다. 종이에만 남는 것: 화살표와 윗줄이 흐리지 않은가 · 그림을 그려 가며 풀 자리가 모자라지 않는가.",
    hold: "여섯 줄의 견본에 고등 연산 학습지가 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "arithmetic-high-statistics-20261223": {
    verdict: "실물",
    sheet: "arithmetic",
    line: "확률분포표의 분수 · 조합 기호의 아래첨자가 또렷하고 풀 자리가 있다",
    prep: "연산대장에서 확률과 통계를 고르고 단원마다 두세 유형씩(확률분포표에서 분산 · 조건부확률의 표 · 정규분포에서 확률 · 모평균의 신뢰구간은 꼭) 담아 «유형» 템플릿 2단으로 문제지와 정답지를 출력",
    how: "코드로 끝낸 것: `arithmeticHighDefinitions.test.ts` 가 108유형의 검산 · 변조 거절 · 중복 없음 · KaTeX 조판을 본다. 종이에만 남는 것: 표 속의 분수와 아래첨자가 읽히는가 · 표를 보며 계산할 자리가 모자라지 않는가.",
    hold: "여섯 줄의 견본에 고등 연산 학습지가 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "high-common1-second-half-20261224": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "행렬의 성분 · 조합 기호의 작은 숫자 · 부등식 그래프의 라벨이 또렷하게 읽힌다",
    prep: "공통수학1에서 연립이차방정식 · 이차부등식(그래프 문항은 꼭) · 조합 · 행렬의 곱셈을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: `highSystemItems` · `highInequalityItems` · `highCountingItems` · `highMatrixItems` 시험이 답의 검산 · 변조 거절 · 그림과 발문의 일치를 본다. 종이에만 남는 것: 작은 첨자와 그래프 라벨이 프린터에서 읽히는가 · 행렬이 줄 간격에 눌리지 않는가.",
    hold: "여섯 줄의 견본에 이 차시들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "textbook-choice-fraction-size-20261224": {
    verdict: "실물",
    sheet: "textbook",
    line: "보기 다섯의 분수 크기가 같고 커진 분수가 위아래 줄에 닿지 않는다",
    prep: "분수가 답인 중1 일차방정식 · 중2 연립방정식 · 중3 이차방정식 객관식을 넣어 새로 발행한 교재의 학생용과 교사용을 출력",
    how: "코드로 끝낸 것: `textbookFractionChoices.test.ts` 가 크기가 섞인 보기만 큰 분수로 맞추고 발문 · 지수와 분모 안의 작은 분수 · 섞이지 않은 보기 · 옛 교재는 그대로 두는지 본다. 종이에만 남는 것: 커진 분수가 번호나 위아래 보기와 붙어 보이지 않는가.",
    hold: "여섯 줄의 견본에 새로 발행한 교재가 없다 — 교재 하나를 따로 뽑아 본다.",
  },
  "high-five-revision-20261224": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "고등 다섯 과목의 극한 · 로그의 밑 · 조합 기호와 그래프 라벨이 또렷하게 읽힌다",
    prep: "다섯 과목마다 서너 문항씩(미적분1의 그래프 · 기하의 포물선은 꼭) 객관식과 단답형을 섞은 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: `highGapFive.test.ts` 가 명부의 글과 지금 생성 코드의 글이 같은지 · 보기가 다섯인지 · 오답마다 까닭이 있는지를 본다. 정답은 짓지 않은 작업자가 가리고 다시 풀어 맞췄다. 종이에만 남는 것: 작은 기호와 그래프의 눈금 이름이 프린터에서 읽히는가.",
    hold: "여섯 줄의 견본에 이 과목들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "high-common1-x1-first-20261224": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "조립제법 표 · 바둑판 길 그림 · 정수 조건의 경우 나눔이 단 폭 안에서 또렷하다",
    prep: "공통수학1에서 조립제법(HC10105 · HC10106) · 바둑판 길(HC10301) · 삼차방정식의 근의 조건(HC10216) · 부정방정식(HC10222)을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 늘린 판 25차시를 통과본 덤프와 문항마다 견주었고(발문 · 정답 · 보기 같음), 첫 공개 두 차시는 모든 칸이 같다 · `highCubicRootItems` · `highIndeterminateItems` 시험이 표기와 검산을 본다. 종이에만 남는 것: 표와 그림이 단 폭에 드는가 · 긴 채점 기준이 정답지에서 잘리지 않는가.",
    hold: "여섯 줄의 견본에 이 차시들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "high-common1-x1-final-20261225": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "실근의 위치 그래프의 라벨 · 행렬의 칸 · 순열과 조합 기호 · 가우스 기호가 단 폭 안에서 또렷하다",
    prep: "공통수학1에서 이차방정식의 실근의 위치(HC10232) · 가우스 기호 부등식(HC10227) · 순열(HC10302) · 조 나누기(HC10304) · 행렬의 곱셈(HC10403)을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 24차시를 통과본 덤프와 문항마다 견주었고(발문 · 정답 · 보기 같음), 서술형 해설의 높이를 모두 재어 한 쪽을 넘는 것이 없다. 종이에만 남는 것: 그래프의 라벨이 겹치지 않는가 · 행렬과 작은 첨자가 읽히는가 · 한도에 가까운 채점 기준이 정답지에서 잘리지 않는가.",
    hold: "여섯 줄의 견본에 이 차시들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-first-20261225": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "원과 접선 · 평행사변형 · 포물선 그림의 점 이름과 길이 표시가 겹치지 않고 읽힌다",
    prep: "중3 삼각비의 활용 · 원주각의 활용 · 원의 접선과 공통수학1 이차함수의 최대 · 최소의 새 유형을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 226문항의 정답을 발문만 보고 따로 풀어 견주었고, 그림은 모두 화면으로 보았다. 종이에만 남는 것: 가는 치수선과 점 이름이 읽히는가 · 서술형 채점 기준이 정답지에서 잘리지 않는가.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-second-20261225": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "근호 안의 분수와 분모가 두 항인 분수가 줄을 넘지 않고 읽힌다",
    prep: "중3 근호를 포함한 식의 계산 · 다항식의 곱셈 · 이차방정식의 활용의 새 유형을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 262문항의 정답을 발문만 보고 따로 풀어 견주었고, 깨진 수식과 짝이 안 맞는 수식 표시가 없다. 종이에만 남는 것: 근호의 윗줄과 작은 분수가 읽히는가 · 긴 발문의 줄바꿈이 자연스러운가.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-third-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "전개도 치수의 근호와 작은 정사각형의 넓이가 읽히고, 색칠한 부분이 흑백에서도 구별된다",
    prep: "중3 근호를 포함한 식의 계산 · 다항식의 곱셈 · 인수분해의 응용의 그림 유형을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 230문항의 정답을 발문만 보고 따로 풀어 견주었고, 그림 78장을 화면으로 보고 좌표의 비율을 발문과 견주었다. 종이에만 남는 것: 근호의 윗줄과 가는 치수선이 읽히는가 · 옅은 색칠이 흑백에서 보이는가.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-fourth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "두 반의 도수분포다각형이 흑백에서 구별되고 줄기와 잎 사이의 세로줄이 보인다",
    prep: "중1 도수분포다각형 · 줄기와 잎 그림 · 다각형의 내각과 외각 · 원과 부채꼴의 그림 유형을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 338문항의 정답을 발문과 그림만 보고 따로 풀어 견주었고, 그림의 수와 각과 비율을 좌표로 발문과 견주었다. 종이에만 남는 것: 점선과 1명마다의 눈금선이 보이는가 · 옅은 색칠이 흑백에서 보이는가.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "listening-practice-exam-homework": {
    verdict: "실물",
    sheet: "english-listening",
    line: "«실전처럼» 과제의 A4 가 한 장이고 검사표의 기호 아래 점수가 읽힌다",
    prep: "/dev/listening-practice-teacher?scene=exam → 검사표 → 김도현 → «A4 인쇄», 그리고 검사표의 «인쇄하기»",
    how: "종이에만 남는 것: A4 가 한 장을 넘거나 꼬리말이 잘리는가 · 기호 아래 점수가 읽히는가 · 한 반이 두 장으로 갈리면 머리 줄이 다음 장에 다시 서는가.",
    hold: "여섯 줄의 견본에 «실전처럼» 낸 과제가 없다 — 위 두 장을 따로 뽑아 본다.",
  },
  "english-bank-exam-20261226": {
    verdict: "실물",
    sheet: "english-extract",
    line: "은행 문항의 밑줄 · 도표 글자 · <조건> 상자와 답란이 또렷하고 정답 번호가 맞는다",
    prep: "오늘 영어 시험지 만들기에서 한 학년의 갈래 일곱을 모두 켜 25문항으로 구성하고, 정통 1단과 평가원 2단으로 문제지와 정답지를 출력",
    how: "코드로 끝낸 것: `englishBankPaper.test.ts` 가 유형마다 지면 칸 · 정답 자리 · 발문을 보고, 여섯 학년 48문항씩을 1단 · 2단 PDF 로 뽑아 가로로 넘친 글과 남은 표시 글자가 없는지 읽었다. 종이에만 남는 것: 밑줄이 낱말에 붙어 읽히는가 · 도표의 작은 글자가 읽히는가.",
    hold: "여섯 줄의 견본에 은행 시험지가 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "english-answer-flow-20261226": {
    verdict: "실물",
    sheet: "english-extract",
    line: "영어 정답지의 해설이 단 · 쪽 끝에서 잘리지 않고 이어지고 글자 크기가 모두 같다",
    prep: "`english-bank-exam-20261226` 에서 뽑은 1단 · 2단 정답지",
    how: "코드로 끝낸 것: 여섯 학년 48문항씩을 1단 · 2단으로 뽑아 조각마다 글줄 상자를 재서 인쇄본과 미리보기 모두 반쯤 잘린 글줄 0 · 빠지거나 겹친 글줄 0 을 확인했다. 단위 시험은 `answerKeyLayout.test.ts` · `flowMeasure.test.ts` · `EnglishExtractAnswer.test.tsx`. 종이에만 남는 것: 쪽을 넘겨 읽을 때 글이 자연스럽게 이어지는가.",
    hold: "여섯 줄의 견본에 은행 시험지가 없다 — 은행 시험지 한 벌과 같이 본다.",
  },
  "english-notice-box-20261226": {
    verdict: "실물",
    sheet: "english-extract",
    line: "안내문 상자의 테두리가 끊기지 않고 넘어간 줄이 항목 이름 아래로 맞는다",
    prep: "오늘 영어 시험지 만들기에서 고1 «내용 일치»만 켜고 다섯 문항 이상 담아 정통 1단과 2단으로 문제지를 출력",
    how: "코드로 끝낸 것: 은행 5,024지문 전수에서 안내문 108지문에 모두 상자가 서고 다른 글에는 서지 않는다. 1단 · 2단 지면을 화면으로 열어 쪽과 단에 걸친 상자를 보았다. 단위 시험은 `englishNotice.test.ts` · `EnglishNotice.test.tsx` · `flowMeasure.test.ts` · `englishBankNotes.test.ts`. 종이에만 남는 것: 가는 테두리가 끊기지 않고 찍히는가.",
    hold: "여섯 줄의 견본에 은행 시험지가 없다 — 은행 시험지 한 벌과 같이 본다.",
  },
  "figure-table-dividers-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "표의 세로줄이 맨 아래 줄까지 이어지고 칸 안의 글자에 겹치지 않는다",
    prep: "초4 꺾은선그래프 · 초5 대응 관계 · 초5 평균 · 중1 줄기와 잎 그림의 표 문항을 둘씩 섞어 2단 시험지로 출력",
    how: "코드로 끝낸 것: 2,053개 모두 그림 조각은 그대로이고 세로줄의 차례만 바뀐 것을 견주었다. 종이에만 남는 것: 가는 세로줄이 옅은 색 위와 흰 칸 위에서 고르게 보이는가.",
    hold: "여섯 줄의 견본에 이 표들이 다 있지 않다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-fifth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "두 반의 상대도수 그래프가 흑백에서 구별되고 입체의 긴 발문이 읽힌다",
    prep: "중1 상대도수 · 뿔의 겉넓이와 부피 · 회전체 · 정다면체의 새 유형을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 114문항의 정답을 발문과 그림만 보고 따로 풀어 견주었고, 굴리기와 단면은 좌표로 다시 셈했다. 종이에만 남는 것: 점선과 0.05 눈금이 보이는가 · 긴 발문의 줄바꿈이 읽기 쉬운가.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-sixth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "분수 꼴 방정식과 빈칸의 식이 잘리지 않고 긴 활용 발문이 읽힌다",
    prep: "중1 일차방정식의 풀이 · 유리수의 덧셈과 뺄셈 · 유리수의 나눗셈 · 일차방정식의 활용의 새 유형을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 179문항의 정답을 발문만 보고 따로 풀어 견주었고, 해설의 등식을 모두 셈했다. 종이에만 남는 것: 작은 분수가 또렷한가 · 여러 줄 발문의 간격이 고른가.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-seventh-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "«보기» 네 줄과 A=B=C 꼴 식이 끊기지 않고 긴 활용 발문이 읽힌다",
    prep: "중1 정비례 관계 y=ax의 그래프 · 중2 여러 가지 연립방정식의 풀이 · 연립방정식의 활용 · 일차함수의 활용의 새 유형을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 102문항의 정답을 발문만 보고 따로 풀어 견주었고, 해설의 등식을 셈했다. 종이에만 남는 것: «보기»와 보기 다섯의 간격 · 긴 발문의 읽기.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-eighth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "연립방정식의 중괄호가 단 안에 서고 서술형 채점 기준이 정답지에서 안 잘린다",
    prep: "중2 해가 특수한 연립방정식 · 일차함수의 그래프의 성질 · 일차부등식의 활용의 새 유형에 서술형 두 문항을 섞어 2단 시험지를 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 54문항의 정답을 발문만 보고 따로 풀어 견주었고, 채점 기준을 모두 읽었다. 종이에만 남는 것: 중괄호와 보기의 간격 · 긴 채점 기준의 읽기.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-ninth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "접기 그림의 점선 · 치수와 삼각비의 표가 단 안에서 또렷하다",
    prep: "중3 삼각비의 뜻 · 삼각비의 값의 새 유형에서 접기 · 연달은 수선 · 사분원 · 표를 두 문항씩 2단 시험지로 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 발문만 보고 따로 풀어 정답을 견주었고, 그림 27장의 점 · 각 · 길이의 비와 표의 값을 확인했다. 종이에만 남는 것: 얇은 점선과 표의 작은 소수의 읽기.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-tenth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "직육면체 그림의 점선 · 점 이름과 겹친 직각삼각형의 각 이름표가 단 안에서 또렷하다",
    prep: "중3 삼각비의 활용의 새 유형에서 원 · 이등분선 · 겹친 직각삼각형 · 직육면체를 두 문항씩 2단 시험지로 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 발문만 보고 따로 풀어 정답을 견주었고, 그림 30장의 점 · 각 · 길이의 비를 확인했다. 종이에만 남는 것: 얇은 점선과 작은 각 이름표의 읽기.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "high-common1-six-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "공통수학1 새 서술형의 정답과 해설이 한 쪽 안에 들어가고 연립부등식의 괄호가 또렷하다",
    prep: "공통수학1 연립이차부등식 · 삼차방정식의 근과 계수의 관계의 서술형 세 문항씩과 새 유형 두 문항씩을 2단 시험지로 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 발문만 보고 따로 풀어 정답을 견주었고, 서술형의 높이는 가장 큰 것이 228.2mm로 한 쪽 안이다. 종이에만 남는 것: 가득 찬 쪽의 아래 여백과 괄호의 선.",
    hold: "여섯 줄의 견본에 이 문항들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-eleventh-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "원의 중심 · 접점의 점과 가까이 모인 점 이름표가 단 안에서 또렷하다",
    prep: "중3 원과 현 · 원의 접선의 새 유형에서 두 원 · 직사각형 안의 원 · 반원 · 직각삼각형 바깥의 원을 두 문항씩 2단 시험지로 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 발문만 보고 따로 풀어 정답을 견주었고, 그림의 점 · 접점 · 길이의 비를 확인했다. 종이에만 남는 것: 가까이 모인 이름표와 작은 점의 읽기.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-twelfth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "세 원이 겹친 그림의 점 이름표, 상자그림의 눈금, 산점도의 점과 축 이름이 단 안에서 또렷하다",
    prep: "중3 원주각 · 원주각의 활용 · 상자그림 · 산점도와 상관관계의 새 유형에서 두 문항씩 2단 시험지로 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 발문만 보고 따로 풀어 정답을 견주었고, 원 위의 점과 산점도의 좌표를 그림에서 다시 읽었다. 종이에만 남는 것: 겹친 원의 이름표와 작은 점의 읽기.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-thirteenth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "수선의 발과 연장선 끝의 점 이름표가 또렷하고, 서술형의 채점 기준이 정답지에서 잘리지 않는다",
    prep: "중2 등변사다리꼴 · 평행사변형의 새 유형 두 문항씩, 중3 원과 현 · 원의 접선의 서술형 두 문항을 2단 시험지로 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 발문만 보고 따로 풀어 정답을 견주었고, 그림의 좌표에서 길이의 비와 각을 다시 읽었고, 서술형의 높이가 한 쪽 안에 드는지 쟀다. 종이에만 남는 것: 작은 이름표의 읽기와 정답지의 쪽 넘김.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-fourteenth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "접점과 수선의 발의 이름표가 선과 겹치지 않고 읽히며, 긴 해설이 정답지에서 잘리지 않는다",
    prep: "중2 피타고라스 정리의 활용의 새 유형 네 문항, 삼각형의 무게중심의 새 유형 두 문항을 2단 시험지로 정답과 해설까지 출력",
    how: "코드로 끝낸 것: 발문만 보고 따로 풀어 정답을 견주었고, 그림의 좌표에서 길이와 각, 접점을 다시 읽었다. 종이에만 남는 것: 작은 이름표의 읽기와 정답지의 쪽 넘김.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "middle-gap4-fifteenth-20261226": {
    verdict: "실물",
    sheet: "math-sheet",
    line: "사면체의 점선과 중점 이름표가 구별되고, 서술형 채점표의 긴 기준이 쪽 안에 든다",
    prep: "중2 사면체의 중점 서술형 두 문항, 마름모의 네 거리의 합 서술형 두 문항을 문제지 · 정답지 · 서술형 채점표로 출력",
    how: "코드로 끝낸 것: 발문만 보고 따로 풀어 정답을 견주었고, 그림의 좌표에서 길이와 각을 다시 읽었고, 풀이와 기준을 합친 높이가 한 쪽 안에 드는지 쟀다. 종이에만 남는 것: 점선과 작은 이름표의 읽기, 채점표의 쪽 넘김.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
  "answer-key-no-rubric-20261226": {
    verdict: "실물",
    sheet: "answer-key",
    line: "서술형 해설이 풀이 몇 줄로 끝나고, 채점 기준표는 서술형 채점표 쪽에만 찍힌다",
    prep: "서술형 두세 문항과 단답형이 섞인 시험지의 문제지 · 정답지 · 서술형 채점표를 뽑는다",
    how: "코드로 끝낸 것: `nativeDescriptive20261018Render.test.tsx` 가 정답지에 «채점 기준» · «흔한 오류»가 없음을 본다. 종이에만 남는 것: 해설이 짧아져 쪽 수가 줄어든 정답지의 빈칸과 겹침.",
    hold: "여섯 줄의 견본에 긴 서술형 해설지가 없다 — 시험지 하나를 따로 뽑아 본다.",
  },
  "high-common2-items-20261226": {
    verdict: "실물",
    sheet: "answer-key",
    line: "그래프의 좌표 이름표와 벤 다이어그램의 수가 읽히고, 큰 분수가 든 괄호가 단 안에서 잘리지 않는다",
    prep: "점과 직선 · 원 · 집합 · 유리함수 · 무리함수에서 그림 문항을 셋씩, 서술형을 둘씩 담아 문제지와 정답지를 뽑는다",
    how: "코드로 끝낸 것: 4,906문항의 정답과 해설 등식을 다시 셈했고, 서술형의 높이가 한 쪽 안에 드는지 쟀다. 종이에만 남는 것: 작은 이름표의 읽기 · 큰 분수의 줄 간격 · 정답지의 쪽 넘김.",
    hold: "여섯 줄의 견본에 이 유형들이 없다 — 한 벌을 따로 뽑아 본다.",
  },
};

/** 확인표 한 줄에 묶인 항목 id — 표에 적힌 차례대로. `extra` 면 덤(선택)만. */
export function idsOnLine(
  no: PaperLineNo,
  kind: "paper" | "paperExtra" = "paper",
): string[] {
  return Object.entries(TRIAGE)
    .filter(([, e]) => e[kind]?.includes(no))
    .map(([id]) => id);
}

/** «실물»인데 확인표 밖인 항목(구현 대기 · 외부 앱). */
export function heldIds(): string[] {
  return Object.entries(TRIAGE)
    .filter(([, e]) => e.verdict === "실물" && !e.paper && e.hold)
    .map(([id]) => id);
}

export interface ItemPartition<T> {
  /** 확인표 줄에 묶인 항목 + 확인표 밖 실물 */
  onSheet: T[];
  /** 코드로 확인하는 항목 */
  internal: T[];
  /** 정리를 기다리는 «낡음» */
  stale: T[];
  /** 통과하지 않았는데 판정 칸이 없는 항목 — 새로 들어온 것. 비어 있어야 한다. */
  undecided: T[];
  passed: T[];
}

/**
 * 항목을 다섯 칸으로 가른다. 합은 항상 입력 전체다 — 어느 항목도 두 칸에 들지 않고, 빠지지 않는다.
 * 판정 칸이 없는 새 항목은 `undecided` 로 떨어진다(조용히 «내부» 가 되지 않는다).
 */
export function partitionItems<T extends { id: string; status: string }>(
  items: readonly T[],
): ItemPartition<T> {
  const out: ItemPartition<T> = {
    onSheet: [],
    internal: [],
    stale: [],
    undecided: [],
    passed: [],
  };
  for (const item of items) {
    if (item.status === "통과") {
      out.passed.push(item);
      continue;
    }
    const entry = TRIAGE[item.id];
    if (!entry) out.undecided.push(item);
    else if (entry.verdict === "낡음") out.stale.push(item);
    else if (entry.paper || entry.verdict === "실물") out.onSheet.push(item);
    else out.internal.push(item);
  }
  return out;
}
