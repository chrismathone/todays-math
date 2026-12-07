/**
 * 기출분석 Hi-fi 의 예시 자료 — 학교 · 사람 이름 · 점수는 **지어낸 것**이다.
 * DB 를 읽지 않고, mathlab 의 실제 시험지도 쓰지 않는다.
 */

export type Tone = "ok" | "run" | "warn" | "err" | "plain";
export type Status = readonly [Tone, string];

export type Paper = {
  title: string;
  grade: string;
  questions: number;
  owner: string;
  analysis: Status;
  summary: Status;
  uploaded: string;
  /** H2 — 총평 첫 줄(없으면 까닭) */
  preview: readonly [muted: boolean, text: string];
  /** H3 — 분석 · 총평 · 블로그 글 */
  flow: readonly FlowStep[];
  /** H3 — 줄 끝 단추 */
  next: string;
};

export type FlowKind = "done" | "now" | "run" | "err" | "wait" | "todo";
export type FlowStep = readonly [FlowKind, string];

const F = (a: FlowKind, b: FlowKind, c: FlowKind): FlowStep[] => [
  [a, "분석"],
  [b, "총평"],
  [c, "블로그 글"],
];

export const PAPERS: readonly Paper[] = [
  {
    title: "한빛중 2026 1학기 중간",
    grade: "중1 수학",
    questions: 22,
    owner: "김서연",
    analysis: ["ok", "완료"],
    summary: ["ok", "있음"],
    uploaded: "2026.05.02",
    preview: [
      false,
      "정수와 유리수의 계산이 35점(7문항)으로 가장 크다. 객관식 16문항 가운데 9문항이 1~2단계다.",
    ],
    flow: F("done", "done", "now"),
    next: "글 작성",
  },
  {
    title: "새봄고 2026 1학기 기말",
    grade: "고1 공통수학1",
    questions: 21,
    owner: "이도윤",
    analysis: ["ok", "완료"],
    summary: ["run", "만드는 중"],
    uploaded: "2026.07.09",
    preview: [true, "총평 만드는 중 — 다 되면 여기에 첫 줄이 보입니다."],
    flow: F("done", "run", "todo"),
    next: "열기",
  },
  {
    title: "다온중 2026 1학기 중간",
    grade: "중2 수학",
    questions: 20,
    owner: "박지호",
    analysis: ["run", "분석 중"],
    summary: ["plain", "없음"],
    uploaded: "2026.05.01",
    preview: [true, "분석이 끝나면 총평을 만들 수 있습니다."],
    flow: F("run", "todo", "todo"),
    next: "열기",
  },
  {
    title: "가람고 2026 1학기 중간",
    grade: "고1 영어",
    questions: 29,
    owner: "김서연",
    analysis: ["ok", "완료"],
    summary: ["ok", "있음"],
    uploaded: "2026.04.30",
    preview: [
      false,
      "어법 문항이 8개로 늘었고 빈칸 추론 두 문항이 점수를 가른다.",
    ],
    flow: F("done", "done", "done"),
    next: "열기",
  },
  {
    title: "누리중 2025 2학기 기말",
    grade: "중3 수학",
    questions: 23,
    owner: "이도윤",
    analysis: ["plain", "대기"],
    summary: ["plain", "없음"],
    uploaded: "2025.12.18",
    preview: [true, "분석 대기"],
    flow: F("wait", "todo", "todo"),
    next: "열기",
  },
  {
    title: "별빛중 2025 2학기 중간",
    grade: "중1 수학",
    questions: 18,
    owner: "박지호",
    analysis: ["err", "실패"],
    summary: ["plain", "없음"],
    uploaded: "2025.10.21",
    preview: [true, "분석 실패 — 열어서 다시 하기"],
    flow: F("err", "todo", "todo"),
    next: "다시 분석",
  },
  {
    title: "솔내고 2025 2학기 기말",
    grade: "고2 수학Ⅰ",
    questions: 24,
    owner: "김서연",
    analysis: ["ok", "완료"],
    summary: ["ok", "있음"],
    uploaded: "2025.12.15",
    preview: [
      false,
      "삼각함수 그래프 활용이 서술형 두 문항에 걸쳐 나왔다. 지난 시험보다 어렵다.",
    ],
    flow: F("done", "done", "done"),
    next: "열기",
  },
  {
    title: "하늘중 2025 2학기 기말",
    grade: "중2 수학",
    questions: 21,
    owner: "이도윤",
    analysis: ["ok", "완료"],
    summary: ["plain", "없음"],
    uploaded: "2025.12.12",
    preview: [true, "총평 없음 — 열어서 만들 수 있습니다."],
    flow: F("done", "now", "todo"),
    next: "총평 만들기",
  },
  {
    title: "바른중 2025 2학기 중간",
    grade: "중3 수학",
    questions: 20,
    owner: "박지호",
    analysis: ["ok", "완료"],
    summary: ["ok", "있음"],
    uploaded: "2025.10.20",
    preview: [false, "이차방정식 활용 서술형이 12점으로 가장 크다."],
    flow: F("done", "done", "now"),
    next: "글 작성",
  },
  {
    title: "푸른고 2025 2학기 중간",
    grade: "고1 수학",
    questions: 22,
    owner: "김서연",
    analysis: ["ok", "완료"],
    summary: ["plain", "없음"],
    uploaded: "2025.10.17",
    preview: [true, "총평 없음 — 열어서 만들 수 있습니다."],
    flow: F("done", "now", "todo"),
    next: "총평 만들기",
  },
  {
    title: "한빛중 2025 2학기 기말",
    grade: "중1 수학",
    questions: 21,
    owner: "김서연",
    analysis: ["ok", "완료"],
    summary: ["ok", "있음"],
    uploaded: "2025.12.10",
    preview: [
      false,
      "좌표평면과 그래프가 절반을 차지했다. 정비례 · 반비례 활용이 변별 문항이다.",
    ],
    flow: F("done", "done", "done"),
    next: "열기",
  },
  {
    title: "새봄고 2025 2학기 중간",
    grade: "고1 수학",
    questions: 21,
    owner: "이도윤",
    analysis: ["ok", "완료"],
    summary: ["ok", "있음"],
    uploaded: "2025.10.15",
    preview: [false, "경우의 수와 순열 · 조합이 서술형 세 문항에 나왔다."],
    flow: F("done", "done", "now"),
    next: "글 작성",
  },
];

export const TOTAL_PAPERS = 26;

/** H3 의 진행 칩 — 합이 26 */
export const CHIPS: readonly (readonly [string, number])[] = [
  ["전체", 26],
  ["대기", 2],
  ["분석 중", 2],
  ["실패", 2],
  ["총평 차례", 6],
  ["글 차례", 5],
  ["끝", 9],
];

/* ───────── 시험지 한 장 — mathlab «기본 분석»이 읽는 문항 꼴 그대로(question_number · 형식 · 배점 · 난이도 1~5 · 유형 · 능력 · 단원 · 신뢰도) ───────── */

export type QFormat = "objective" | "short_answer" | "essay";
export type QType =
  "number" | "change_relation" | "shape_measure" | "data_possibility";
export type Ability =
  "calculation" | "understanding" | "problem_solving" | "reasoning";
export type Level = 1 | 2 | 3 | 4 | 5;

export type AQ = {
  no: string;
  format: QFormat;
  points: number;
  diff: Level;
  /** AI 가 처음 매긴 난이도 — 선생님이 고쳤을 때만 */
  aiDiff?: Level;
  type: QType;
  aiType?: QType;
  ability: Ability;
  aiAbility?: Ability;
  /** «과목 > 중단원 > 소단원» — mathlab 이 저장하는 꼴 */
  topic: string;
  /** 0~1 */
  conf: number;
  /** AI 코멘트 탭 예시 */
  comment?: string;
};

const T = (mid: string, minor: string) => `중1 수학 > ${mid} > ${minor}`;

/** 22문항 · 100점 — 객관식 1~16(61점) · 서술형 17~22(39점). 단원 넷 18 · 24 · 23 · 35점. 15번은 선생님이 난이도를 3 → 4 로 고친 문항 */
export const PAPER_QUESTIONS: readonly AQ[] = [
  {
    no: "1",
    format: "objective",
    points: 3,
    diff: 1,
    type: "number",
    ability: "understanding",
    topic: T("소인수분해", "소수와 합성수"),
    conf: 0.97,
    comment:
      "소수와 합성수의 뜻을 묻는 기본 문항. 1이 소수도 합성수도 아님을 아는지 본다.",
  },
  {
    no: "2",
    format: "objective",
    points: 3,
    diff: 1,
    type: "number",
    ability: "calculation",
    topic: T("소인수분해", "거듭제곱"),
    conf: 0.98,
    comment:
      "같은 수의 곱을 거듭제곱으로 나타낸다. 밑과 지수를 바꿔 쓰는 실수가 잦다.",
  },
  {
    no: "3",
    format: "objective",
    points: 3.5,
    diff: 2,
    type: "number",
    ability: "calculation",
    topic: T("소인수분해", "소인수분해"),
    conf: 0.95,
    comment:
      "자연수를 소인수의 곱으로 나타낸다. 작은 소인수부터 거듭제곱으로 정리하는지 본다.",
  },
  {
    no: "4",
    format: "objective",
    points: 3.5,
    diff: 2,
    type: "number",
    ability: "understanding",
    topic: T("소인수분해", "약수의 개수"),
    conf: 0.94,
    comment:
      "약수의 개수를 소인수분해로 구한다. 지수에 1을 더하는 까닭을 알아야 한다.",
  },
  {
    no: "5",
    format: "objective",
    points: 4,
    diff: 2,
    type: "number",
    ability: "calculation",
    topic: T("최대공약수와 최소공배수", "최대공약수"),
    conf: 0.96,
    comment:
      "최대공약수를 소인수분해로 구한다. 공통인 소인수의 작은 지수를 고르는지 본다.",
  },
  {
    no: "6",
    format: "objective",
    points: 4,
    diff: 2,
    type: "number",
    ability: "calculation",
    topic: T("최대공약수와 최소공배수", "최소공배수"),
    conf: 0.95,
  },
  {
    no: "7",
    format: "objective",
    points: 4.5,
    diff: 3,
    type: "number",
    ability: "reasoning",
    topic: T("최대공약수와 최소공배수", "최대공약수와 최소공배수의 관계"),
    conf: 0.88,
  },
  {
    no: "8",
    format: "objective",
    points: 4.5,
    diff: 3,
    type: "number",
    ability: "problem_solving",
    topic: T("최대공약수와 최소공배수", "최소공배수의 활용"),
    conf: 0.86,
  },
  {
    no: "9",
    format: "objective",
    points: 3,
    diff: 1,
    type: "number",
    ability: "understanding",
    topic: T("정수와 유리수", "정수와 유리수의 뜻"),
    conf: 0.99,
  },
  {
    no: "10",
    format: "objective",
    points: 5,
    diff: 3,
    type: "number",
    ability: "reasoning",
    topic: T("정수와 유리수", "절댓값"),
    conf: 0.9,
  },
  {
    no: "11",
    format: "objective",
    points: 4,
    diff: 2,
    type: "number",
    ability: "understanding",
    topic: T("정수와 유리수", "수직선"),
    conf: 0.93,
  },
  {
    no: "12",
    format: "objective",
    points: 5,
    diff: 3,
    type: "number",
    ability: "understanding",
    topic: T("정수와 유리수", "수의 대소 관계"),
    conf: 0.91,
  },
  {
    no: "13",
    format: "objective",
    points: 3,
    diff: 2,
    type: "number",
    ability: "calculation",
    topic: T("정수와 유리수의 계산", "덧셈과 뺄셈"),
    conf: 0.97,
  },
  {
    no: "14",
    format: "objective",
    points: 3.5,
    diff: 3,
    type: "number",
    ability: "calculation",
    topic: T("정수와 유리수의 계산", "곱셈과 나눗셈"),
    conf: 0.94,
  },
  {
    no: "15",
    format: "objective",
    points: 3.5,
    diff: 4,
    aiDiff: 3,
    type: "number",
    ability: "calculation",
    topic: T("정수와 유리수의 계산", "거듭제곱의 계산"),
    conf: 0.92,
  },
  {
    no: "16",
    format: "objective",
    points: 4,
    diff: 4,
    type: "number",
    ability: "calculation",
    topic: T("정수와 유리수의 계산", "혼합 계산"),
    conf: 0.89,
  },
  {
    no: "17",
    format: "essay",
    points: 5,
    diff: 3,
    type: "number",
    ability: "understanding",
    topic: T("소인수분해", "소인수분해"),
    conf: 0.93,
  },
  {
    no: "18",
    format: "essay",
    points: 7,
    diff: 4,
    type: "number",
    ability: "problem_solving",
    topic: T("최대공약수와 최소공배수", "최대공약수의 활용"),
    conf: 0.87,
  },
  {
    no: "19",
    format: "essay",
    points: 6,
    diff: 4,
    type: "number",
    ability: "reasoning",
    topic: T("정수와 유리수", "절댓값"),
    conf: 0.84,
  },
  {
    no: "20",
    format: "essay",
    points: 6,
    diff: 3,
    type: "number",
    ability: "calculation",
    topic: T("정수와 유리수의 계산", "혼합 계산"),
    conf: 0.91,
  },
  {
    no: "21",
    format: "essay",
    points: 7,
    diff: 5,
    type: "number",
    ability: "problem_solving",
    topic: T("정수와 유리수의 계산", "곱셈과 나눗셈"),
    conf: 0.78,
  },
  {
    no: "22",
    format: "essay",
    points: 8,
    diff: 5,
    type: "number",
    ability: "reasoning",
    topic: T("정수와 유리수의 계산", "혼합 계산"),
    conf: 0.87,
  },
];

/** 단원 고치기 고르기 창 — 중1 «수와 연산» */
export const TOPIC_OPTIONS: readonly {
  group: string;
  items: readonly string[];
}[] = [
  {
    group: "소인수분해",
    items: ["소수와 합성수", "거듭제곱", "소인수분해", "약수의 개수"],
  },
  {
    group: "최대공약수와 최소공배수",
    items: [
      "최대공약수",
      "최소공배수",
      "최대공약수와 최소공배수의 관계",
      "최대공약수의 활용",
      "최소공배수의 활용",
    ],
  },
  {
    group: "정수와 유리수",
    items: ["정수와 유리수의 뜻", "수직선", "절댓값", "수의 대소 관계"],
  },
  {
    group: "정수와 유리수의 계산",
    items: ["덧셈과 뺄셈", "곱셈과 나눗셈", "거듭제곱의 계산", "혼합 계산"],
  },
];

export const TOTAL =
  "정수와 유리수의 계산이 35점(7문항)으로 가장 크다. 객관식 16문항 가운데 9문항이 1~2단계라 기본 개념 확인에 가깝고, 점수는 서술형 20~22번(21점)에서 갈린다. 지난해 같은 시험보다 서술형 배점이 6점 늘었고, 주변 3개 학교보다 최대공약수 · 최소공배수 활용 문항이 많다.";
export const TOTAL_NOTE =
  "2026.05.03 만듦 · 주변 학교 3곳 · 지난 시험 2건과 견줌";

export const PLAN = [
  "정수와 유리수의 혼합 계산을 부호 · 괄호 순서별로 나눠 매일 10문항씩 푼다.",
  "최소공배수 활용(일정 · 톱니바퀴) 문장제를 식으로 옮기는 연습을 따로 한다.",
  "서술형은 풀이 과정 배점이 크다. 식과 단위를 빠뜨리지 않게 답안 쓰기를 본다.",
];

export type Look = "H1" | "H2" | "H3" | "H4";
export const LOOKS: readonly { id: Look; name: string; note: string }[] = [
  {
    id: "H1",
    name: "기본",
    note: "목록은 상태 두 칸(분석 · 총평). 시험지는 mathlab 화면 그대로 — 머리(학년 · 과목 · 신뢰도 · 시험 난이도 칸) → 학교 공지 지표 한 줄 → AI 시험 총평 띠(접힘) → 기본 분석 · AI 코멘트 · 학습 대책. 기본 분석의 차례 · 차트 · 표도 mathlab 그대로.",
  },
  {
    id: "H2",
    name: "총평 중심",
    note: "목록은 시험지 이름 아래 총평 첫 줄. 시험지는 총평을 큰 글로 왼쪽에, «시험 한눈»을 오른쪽에. 학습 대책이 총평 바로 아래. 기본 분석 탭은 H1 과 같다.",
  },
  {
    id: "H3",
    name: "진행 칸",
    note: "목록은 진행 칩(대기 · 분석 중 · 실패 · 총평 차례 · 글 차례 · 끝)과 «진행» 칸, 줄 끝에 다음 할 일. 시험지 머리 아래에 분석 → 총평 → 블로그 글과 [다음 할 일]. 나머지는 H1 과 같다.",
  },
  {
    id: "H4",
    name: "문항 중심",
    note: "목록은 한 줄짜리 빽빽한 표(한 화면 12개). 시험지는 H1 과 같고, 기본 분석 탭에서 «문항별 분석» 표를 맨 위로 올린다(차트는 그 아래, 차례만 다름).",
  },
];
