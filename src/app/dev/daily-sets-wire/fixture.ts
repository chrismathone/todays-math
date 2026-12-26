/**
 * 일일테스트 메뉴 Wire 의 예시 자료 — DB 를 읽지 않는다(지어낸 값).
 *
 * 꼴은 실제 일일테스트 세트(`src/lib/dailySets/pickSets.ts`)를 따른다: 한 차시에 회차 넷(1회 기본 · 2~4회 숫자 바꿈),
 * 한 회차 다섯 자리, 자리 번호가 곧 난이도 단계(1 쉬움 → 5 어려움), 같은 자리는 회차끼리 같은 유형.
 * 본문을 다 적은 차시는 둘이다 — 중1 «정수와 유리수의 덧셈» · 공통수학1 «다항식의 덧셈과 뺄셈».
 * 나머지 세트가 있는 차시는 유형 이름만 적고 본문은 «시안 생략»으로 둔다.
 */

export const AS_OF = "2026-12-26(금)";

export type Item = {
  /** 난이도 단계 1~5 = 자리 번호 */
  level: number;
  type: string;
  content: string;
  answer: string;
};

export type Sheet = { round: number; items: Item[] };

export type Unit = {
  id: string;
  grade: string;
  chapter: string;
  section: string;
  /** 세트가 없으면 null — 화면에는 «아직 없음» */
  sheets: Sheet[] | null;
};

export const ROUND_LABEL = ["1회 기본", "2회", "3회", "4회"] as const;

/* ───────────── 수 다루기 ───────────── */

type Frac = { n: number; d: number };
const gcd = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcd(b, a % b);
const frac = (n: number, d = 1): Frac => {
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return { n: (s * n) / g, d: (s * d) / g };
};
const add = (...xs: Frac[]) =>
  xs.reduce((acc, x) => frac(acc.n * x.d + x.n * acc.d, acc.d * x.d), frac(0));
const texFrac = ({ n, d }: Frac) =>
  d === 1 ? `${n}` : `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`;
const signed = (n: number) => (n < 0 ? `(-${-n})` : `(+${n})`);
const signedFrac = ({ n, d }: Frac) =>
  d === 1
    ? signed(n)
    : `\\left(${n < 0 ? "-" : "+"}\\frac{${Math.abs(n)}}{${d}}\\right)`;

/* ───────────── 중1 정수와 유리수의 덧셈 ───────────── */

const INT_ADD = [
  {
    a: 3,
    b: 8,
    c: [4, 9, 6],
    f: [frac(-2, 3), frac(5, 6)],
    m: [frac(3, 2), frac(-3, 4), -2],
    p: [-3, 7, frac(5, 2)],
  },
  {
    a: 5,
    b: 9,
    c: [7, 2, 8],
    f: [frac(-3, 4), frac(1, 6)],
    m: [frac(5, 2), frac(-2, 3), -1],
    p: [-4, 9, frac(7, 2)],
  },
  {
    a: 7,
    b: 4,
    c: [6, 11, 3],
    f: [frac(-5, 6), frac(3, 4)],
    m: [frac(-1, 2), frac(5, 4), 3],
    p: [2, -6, frac(3, 2)],
  },
  {
    a: 6,
    b: 11,
    c: [9, 5, 12],
    f: [frac(-1, 4), frac(-5, 6)],
    m: [frac(7, 2), frac(-4, 3), -2],
    p: [-5, 8, frac(9, 4)],
  },
] as const;

function intAddSheet(r: number): Sheet {
  const q = INT_ADD[r]!;
  const [c1, c2, c3] = q.c;
  const [f1, f2] = q.f;
  const [m1, m2, m3] = q.m;
  const [start, right, left] = q.p;
  const end = add(frac(start), frac(right), frac(-left.n, left.d));
  return {
    round: r + 1,
    items: [
      {
        level: 1,
        type: "부호가 다른 두 정수의 덧셈",
        content: `$${signed(q.a)}+${signed(-q.b)}$ 를 계산하시오.`,
        answer: `$${q.a - q.b}$`,
      },
      {
        level: 2,
        type: "세 정수의 덧셈",
        content: `$${signed(-c1)}+${signed(c2)}+${signed(-c3)}$ 를 계산하시오.`,
        answer: `$${-c1 + c2 - c3}$`,
      },
      {
        level: 3,
        type: "분모가 다른 두 분수의 덧셈",
        content: `$${signedFrac(f1)}+${signedFrac(f2)}$ 를 계산하시오.`,
        answer: `$${texFrac(add(f1, f2))}$`,
      },
      {
        level: 4,
        type: "소수 · 분수 · 정수가 섞인 덧셈",
        content: `$${signed(m1.n / m1.d)}+${signedFrac(m2)}+${signed(m3)}$ 를 계산하시오.`,
        answer: `$${texFrac(add(m1, m2, frac(m3)))}$`,
      },
      {
        level: 5,
        type: "수직선 위의 이동",
        content: `수직선 위의 점 P 가 $${start}$ 을 나타내는 점에서 ${right > 0 ? "오른쪽" : "왼쪽"}으로 $${Math.abs(right)}$ 만큼 이동한 뒤, 다시 왼쪽으로 $${texFrac(left)}$ 만큼 이동하였다. 점 P 가 나타내는 수를 구하시오.`,
        answer: `$${texFrac(end)}$`,
      },
    ],
  };
}

/* ───────────── 공통수학1 다항식의 덧셈과 뺄셈 ───────────── */

/** 계수 [상수, x, x², x³] */
type Poly = readonly number[];
function texPoly(p: Poly): string {
  const terms: string[] = [];
  for (let k = p.length - 1; k >= 0; k -= 1) {
    const c = p[k]!;
    if (c === 0) continue;
    const v = k === 0 ? "" : k === 1 ? "x" : `x^${k}`;
    const abs = Math.abs(c);
    const body = k > 0 && abs === 1 ? v : `${abs}${v}`;
    terms.push(
      terms.length === 0
        ? c < 0
          ? `-${body}`
          : body
        : `${c < 0 ? "-" : "+"}${body}`,
    );
  }
  return terms.length ? terms.join("") : "0";
}
const lin = (...ps: [number, Poly][]): Poly =>
  [0, 1, 2, 3].map((k) => ps.reduce((s, [m, p]) => s + m * (p[k] ?? 0), 0));

/** 내림차순이 아닌 차례로 쓴 다항식(1단계 문항) */
function shuffled(p: Poly): string {
  const order = [1, 3, 0, 2];
  const parts = order
    .filter((k) => p[k] !== 0)
    .map((k, i) => {
      const c = p[k]!;
      const v = k === 0 ? "" : k === 1 ? "x" : `x^${k}`;
      const abs = Math.abs(c);
      const body = k > 0 && abs === 1 ? v : `${abs}${v}`;
      return i === 0
        ? c < 0
          ? `-${body}`
          : body
        : `${c < 0 ? "-" : "+"}${body}`;
    });
  return parts.join("");
}

const POLY = [
  { o: [2, 3, -1, -5], A: [1, -2, 3, 0], B: [-4, 5, -1, 0], C: [2, 0, 1, -1] },
  { o: [-4, 5, 2, -3], A: [3, 1, -2, 0], B: [2, -4, 5, 0], C: [-1, 2, 0, 1] },
  { o: [7, -2, 4, 1], A: [-2, 4, 1, 0], B: [5, -3, -2, 0], C: [1, -1, 3, 0] },
  { o: [-1, 6, -3, 2], A: [4, -3, 2, 0], B: [-1, 2, -3, 0], C: [0, 3, -1, 2] },
] as const;

function polySheet(r: number): Sheet {
  const { o, A, B, C } = POLY[r]!;
  const given = `$A=${texPoly(A)}$, $B=${texPoly(B)}$`;
  return {
    round: r + 1,
    items: [
      {
        level: 1,
        type: "내림차순으로 정리",
        content: `다항식 $${shuffled(o)}$ 을 $x$ 에 대하여 내림차순으로 정리하시오.`,
        answer: `$${texPoly(o)}$`,
      },
      {
        level: 2,
        type: "두 다항식의 덧셈",
        content: `${given} 일 때, $A+B$ 를 계산하시오.`,
        answer: `$${texPoly(lin([1, A], [1, B]))}$`,
      },
      {
        level: 3,
        type: "실수배가 있는 뺄셈",
        content: `${given} 일 때, $2A-B$ 를 계산하시오.`,
        answer: `$${texPoly(lin([2, A], [-1, B]))}$`,
      },
      {
        level: 4,
        type: "괄호가 겹친 식의 계산",
        content: `${given}, $C=${texPoly(C)}$ 일 때, $A-\\{2B-(C+A)\\}$ 를 계산하시오.`,
        answer: `$${texPoly(lin([2, A], [-2, B], [1, C]))}$`,
      },
      {
        level: 5,
        type: "조건을 만족하는 다항식",
        content: `${given} 일 때, $3X-A=2(X+B)$ 를 만족하는 다항식 $X$ 를 구하시오.`,
        answer: `$${texPoly(lin([1, A], [2, B]))}$`,
      },
    ],
  };
}

/* ───────────── 본문을 생략한 세트 ───────────── */

function outlineSheets(types: readonly string[]): Sheet[] {
  return [0, 1, 2, 3].map((r) => ({
    round: r + 1,
    items: types.map((type, i) => ({
      level: i + 1,
      type,
      content: `(시안 생략) ${type} — ${r + 1}회 문항`,
      answer: "—",
    })),
  }));
}

const make = (n: number, f: (r: number) => Sheet) =>
  Array.from({ length: n }, (_, r) => f(r));

/* ───────────── 차시 ───────────── */

type Row = [chapter: string, section: string, sheets: Sheet[] | null];

const M1: Row[] = [
  [
    "소인수분해",
    "소수와 합성수",
    outlineSheets([
      "소수 찾기",
      "거듭제곱으로 나타내기",
      "소인수분해",
      "약수의 개수",
      "제곱수 만들기",
    ]),
  ],
  [
    "소인수분해",
    "최대공약수와 최소공배수",
    outlineSheets([
      "최대공약수 구하기",
      "최소공배수 구하기",
      "공약수의 개수",
      "두 수 구하기",
      "활용 문제",
    ]),
  ],
  [
    "정수와 유리수",
    "정수와 유리수의 뜻",
    outlineSheets([
      "양수 · 음수로 나타내기",
      "정수 고르기",
      "수직선 위의 점",
      "절댓값",
      "대소 관계",
    ]),
  ],
  ["정수와 유리수", "정수와 유리수의 덧셈", make(4, intAddSheet)],
  [
    "정수와 유리수",
    "정수와 유리수의 뺄셈",
    outlineSheets([
      "두 정수의 뺄셈",
      "덧셈 · 뺄셈 혼합",
      "분수의 뺄셈",
      "괄호 없는 식",
      "어떤 수 구하기",
    ]),
  ],
  [
    "정수와 유리수",
    "정수와 유리수의 곱셈",
    outlineSheets([
      "두 정수의 곱셈",
      "세 수의 곱셈",
      "거듭제곱의 계산",
      "분배법칙",
      "곱이 가장 큰 경우",
    ]),
  ],
  ["정수와 유리수", "정수와 유리수의 나눗셈", null],
  ["정수와 유리수", "혼합 계산", null],
  [
    "문자와 식",
    "문자의 사용과 식의 값",
    outlineSheets([
      "곱셈 기호 생략",
      "나눗셈 기호 생략",
      "식의 값",
      "문자로 나타내기",
      "활용 식의 값",
    ]),
  ],
  [
    "문자와 식",
    "일차식의 계산",
    outlineSheets([
      "항과 계수",
      "동류항 정리",
      "일차식과 수의 곱셈",
      "괄호가 있는 일차식",
      "분수 꼴 일차식",
    ]),
  ],
];

const H1: Row[] = [
  ["다항식의 연산", "다항식의 덧셈과 뺄셈", make(4, polySheet)],
  [
    "다항식의 연산",
    "다항식의 곱셈",
    outlineSheets([
      "단항식 × 다항식",
      "다항식의 전개",
      "곱셈 공식",
      "계수 구하기",
      "곱셈 공식의 변형",
    ]),
  ],
  [
    "다항식의 연산",
    "다항식의 나눗셈",
    outlineSheets([
      "몫과 나머지",
      "조립제법",
      "나눗셈의 관계식",
      "나누는 식 구하기",
      "활용",
    ]),
  ],
  [
    "나머지정리와 인수분해",
    "항등식과 미정계수법",
    outlineSheets([
      "항등식 판별",
      "계수비교법",
      "수치대입법",
      "조건이 있는 항등식",
      "나눗셈과 항등식",
    ]),
  ],
  [
    "나머지정리와 인수분해",
    "나머지정리",
    outlineSheets([
      "나머지 구하기",
      "인수정리",
      "미정계수 구하기",
      "두 식으로 나눈 나머지",
      "몫을 다시 나누기",
    ]),
  ],
  ["나머지정리와 인수분해", "인수분해", null],
  [
    "복소수와 이차방정식",
    "복소수와 그 연산",
    outlineSheets([
      "실수부분 · 허수부분",
      "복소수의 사칙연산",
      "켤레복소수",
      "i 의 거듭제곱",
      "복소수가 같을 조건",
    ]),
  ],
  ["복소수와 이차방정식", "이차방정식의 판별식", null],
];

const H2: Row[] = [
  [
    "도형의 방정식",
    "두 점 사이의 거리",
    outlineSheets([
      "두 점 사이의 거리",
      "같은 거리에 있는 점",
      "삼각형의 모양",
      "최솟값",
      "좌표를 잡아 증명",
    ]),
  ],
  [
    "도형의 방정식",
    "선분의 내분점",
    outlineSheets([
      "내분점",
      "중점",
      "무게중심",
      "내분점의 활용",
      "평행사변형의 꼭짓점",
    ]),
  ],
  ["도형의 방정식", "직선의 방정식", null],
  ["도형의 방정식", "두 직선의 위치 관계", null],
  ["도형의 방정식", "원의 방정식", null],
  ["도형의 방정식", "도형의 이동", null],
  ["집합과 명제", "집합의 뜻과 표현", null],
  ["집합과 명제", "명제와 조건", null],
];

function build(grade: string, rows: Row[], prefix: string): Unit[] {
  return rows.map(([chapter, section, sheets], i) => ({
    id: `${prefix}-${i + 1}`,
    grade,
    chapter,
    section,
    sheets,
  }));
}

export const UNITS: Unit[] = [
  ...build("중1", M1, "m1"),
  ...build("공통수학1", H1, "h1"),
  ...build("공통수학2", H2, "h2"),
];

export const DETAIL_GRADES = ["중1", "공통수학1", "공통수학2"] as const;

/** 학년마다 세트가 있는 차시 / 전체 차시 — 예시 수(실측: 초3~6 · 중등 대부분 · 공통수학1 은 있음). */
export const GRADE_COVERAGE: { grade: string; ready: number; total: number }[] =
  [
    { grade: "초1", ready: 0, total: 34 },
    { grade: "초2", ready: 2, total: 36 },
    { grade: "초3", ready: 33, total: 38 },
    { grade: "초4", ready: 36, total: 40 },
    { grade: "초5", ready: 38, total: 42 },
    { grade: "초6", ready: 35, total: 38 },
    { grade: "중1", ready: 44, total: 50 },
    { grade: "중2", ready: 41, total: 46 },
    { grade: "중3", ready: 37, total: 44 },
    { grade: "공통수학1", ready: 28, total: 31 },
    { grade: "공통수학2", ready: 2, total: 32 },
    { grade: "대수", ready: 0, total: 30 },
    { grade: "미적분I", ready: 0, total: 24 },
    { grade: "확률과 통계", ready: 0, total: 22 },
    { grade: "기하", ready: 0, total: 20 },
  ];

export const unitsOf = (grade: string) =>
  UNITS.filter((u) => u.grade === grade);
export const unitById = (id: string) => UNITS.find((u) => u.id === id)!;

/* ───────────── 반 · 학생 배정 ───────────── */

export type RoundState = "치름" | "오늘" | "남음";

export type ClassRow = {
  id: string;
  name: string;
  students: number;
  days: string;
  unitId: string;
  /** 회차 1~4 의 상태 — 세트 없는 차시는 빈 배열 */
  rounds: { state: RoundState; date?: string }[];
};

export const CLASSES: ClassRow[] = [
  {
    id: "c1",
    name: "중1 A반",
    students: 12,
    days: "월 · 수 · 금",
    unitId: "m1-4",
    rounds: [
      { state: "치름", date: "12-22" },
      { state: "치름", date: "12-24" },
      { state: "오늘", date: "12-26" },
      { state: "남음" },
    ],
  },
  {
    id: "c2",
    name: "중1 B반",
    students: 9,
    days: "화 · 목",
    unitId: "m1-5",
    rounds: [
      { state: "오늘", date: "12-26" },
      { state: "남음" },
      { state: "남음" },
      { state: "남음" },
    ],
  },
  {
    id: "c3",
    name: "고1 공통 반",
    students: 14,
    days: "월 · 수 · 금",
    unitId: "h1-1",
    rounds: [
      { state: "치름", date: "12-24" },
      { state: "오늘", date: "12-26" },
      { state: "남음" },
      { state: "남음" },
    ],
  },
  {
    id: "c4",
    name: "고1 심화반",
    students: 7,
    days: "화 · 금",
    unitId: "h2-3",
    rounds: [],
  },
  {
    id: "c5",
    name: "중1 C반",
    students: 11,
    days: "월 · 목",
    unitId: "m1-7",
    rounds: [],
  },
];

/** 반과 다른 진도로 따로 배정된 학생 */
export const SOLO: {
  name: string;
  className: string;
  unitId: string;
  round: number;
}[] = [
  { name: "김도윤", className: "중1 A반", unitId: "m1-6", round: 1 },
  { name: "이서연", className: "고1 공통 반", unitId: "h1-2", round: 2 },
];

export const classesOn = (unitId: string) =>
  CLASSES.filter((c) => c.unitId === unitId);
