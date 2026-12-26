/**
 * 고등 원작의 저작 형식. 객관식 · 단답형 · 서술형을 한 꼴로 적고 `family.ts`가 출제 유형으로 바꾼다.
 *
 * 발문은 틀에 적고 바뀌는 자리를 `@`로 둔다. 검산은 인쇄된 발문에서 그 자리의 글자를 다시 읽으므로,
 * 저작 쪽의 조건값이나 답을 받지 않는다.
 */
import type { ProblemAbilityDomain } from "@/contracts/problemMetadata.contract";
import type { ReasoningDifficulty } from "@/contracts/difficulty";
import type { ExamStudyFormat } from "@/contracts/examStudy.contract";
import type { MethodMark } from "../reasoning/types";
import type { Sum } from "../reasoning/high/equivalence";
import type { Drawn, Graph } from "./graph";
import type { GraphSpec } from "./plot";
import type { ShapeSpec } from "./shape";

export type Slot = string | number;
/** 오답과 그 오답이 나오는 잘못된 생각 */
export type Wrong = readonly [value: Slot, because: string];
/**
 * 정답 곁의 이웃한 수로 채운 오답(`kit.ts`의 `near` · `split`). 글은 바꾸지 않고 표지만 단다. 확장 판은 이 오답을
 * 보기로 쓰지 않는다(HC10101~10103 검토: «계수를 더할 때 부호를 잘못 읽었다» 같은 채움 보기는 설명대로 해도
 * 그 값이 나오지 않는다).
 */
export const FILLED = new WeakSet<object>();
/** 채점 줄: 해설 문단, 부분점수 1점의 조건, 다른 풀이, 잦은 오류 */
export type Marked = readonly [
  full: string,
  partial: string,
  alternative: string,
  error: string,
  /**
   * 이 기준이 기대는 앞 채점 줄의 차례(0부터). 없으면 앞의 모든 채점 줄이다(공개한 판은 모두 이것). 앞 값을 쓰지
   * 않는 기준은 `[]`(HC10104 검토 83~91: 겉넓이 식은 모서리의 합을 쓰지 않는다).
   */
  after?: readonly number[],
  /**
   * 선택 칸(맨 끝). `points` 는 이 기준의 배점(1 · 2 · 3, 없으면 2 — 1점이면 부분 점수 없음), `evidence` 는 채점
   * 기준표의 «근거» 글(없으면 «풀이 근거 n»). `after` 를 안 쓰면 그 자리에 `undefined` 를 둔다.
   */
  extra?: { points?: 1 | 2 | 3; evidence?: string },
];
export type HighCase = {
  /** 풀이가 갈라지는 조건. 수만 다른 것은 같은 갈래이다. */
  branch: string;
  slots: readonly Slot[];
  /** 발문 틀이 여럿일 때의 차례 */
  form?: number;
  answer: string;
  /** 문단형 해설. 서술형에서 배열인 줄은 채점 기준이 된다. */
  steps: readonly (string | Marked)[];
  /** 서술형만. 답 기준의 흔한 오류(없으면 공통 글). 답 기준의 배점 1점은 그대로. */
  answerError?: string;
  /** 객관식만. 서로 다르고 정답과도 다른 넷이 남아야 한다. */
  wrong?: readonly Wrong[];
  /**
   * 객관식만. 보기에 `\sqrt{n}`, `a\sqrt{n}` 꼴의 무리수가 섞일 때 그 값까지 크기 차례로 놓는다(없으면 무리수
   * 보기는 맨 뒤 — 공개한 판은 모두 이것). 정답 근처의 무리수 오답을 둘 때 쓴다(HC10104 검토 158~166).
   */
  roots?: boolean;
  /** 그림이 필요한 유형만. 그래프는 `plot.ts`, 길이가 적힌 도형은 `shape.ts`로 만든다. */
  figure?: GraphSpec | ShapeSpec;
  /**
   * 객관식만 · 보기마다 그림인 문항(«그래프 다섯 가운데 함수의 그래프인 것은?»). 그림 사양 다섯 — 0번은 정답
   * (`answer`)의 그림, 1 ~ 4번은 `wrong` 의 차례대로의 그림이다. 보기 글은 «[그림]»으로 찍혀 지면이 그림을 번호 칸
   * 안에 넣고(D-156), 보기를 섞으면 그림과 정답 번호가 함께 움직인다. 이때 `answer` · `wrong` 의 값은 지면에 찍히지
   * 않는 그림의 이름이다(서로 달라야 한다). 이 칸을 쓰는 유형은 `HighSpec.choiceFigure` 로 그림마다 조건을 다시 판정한다.
   */
  choiceFigures?: readonly GraphSpec[];
  /**
   * 이 문항의 난도 근거. 같은 유형 안에서 갈래에 따라 판단할 것이 다를 때만 쓴다
   * (예: 종목이 두 개뿐이라 생기지 않는 경우). 없으면 유형의 `why`. 객관식 · 단답형만.
   */
  why?: string;
};
export type Fact = number | Sum | { name: string; value: number | Sum };
/** 검산이 발문에서 다시 구한 답과, 해설에 있어야 하는 중간값 */
export type Checked = {
  answer: string | number | Sum;
  /** 객관식 · 단답형은 한 줄, 서술형은 채점 줄마다 한 줄 */
  facts: readonly (readonly Fact[])[];
  /** 그림이 있는 유형에서, 발문과 그림에 적힌 수로 다시 구한 그림의 내용 */
  drawn?: Drawn;
};
export type HighSpec<A extends readonly unknown[] = readonly unknown[]> = {
  key: string;
  format: ExamStudyFormat;
  difficulty: ReasoningDifficulty;
  title: string;
  ability: ProblemAbilityDomain;
  /** 풀이 전략 한 줄 */
  plan: string;
  /** 난도 근거 */
  why: string;
  /** 공통수학2에서 별책 한 쪽을 채우는 유형만 해설의 분수와 괄호를 저작한 대로 둔다. */
  keepSolutionFractions?: boolean;
  /** 차시 안의 핵심 개념 번호 */
  concepts: readonly number[];
  /** 선수 개념의 전체 번호 */
  pre: readonly string[];
  /** 차시의 기준 말고 풀이에 더 쓰는 성취기준 */
  standards?: readonly string[];
  /** 바꾸어도 답이 그대로인 수가 든 발문의 자리와 그 까닭. 변조 시험이 이 자리에만 허용한다. */
  idle?: { slots: readonly number[]; why: string };
  /**
   * 그림이 있어야 하는 유형. 그림에만 있는 조건(only)과 발문에도 있는 조건(both)을 적는다.
   * 이 칸이 있으면 모든 문항에 그림이 있어야 하고, 그림이 빠진 문항은 검산과 저장에서 거절된다.
   */
  figure?: { only?: string; both?: string };
  prompt: string | readonly string[];
  /**
   * 발문의 «+@» 자리에 음수가 들어가면 «+-6» 대신 «-6»으로 찍는다(`template`의 `signed`). 조건값(자리의 값)은
   * 그대로이므로 양수인 문항의 글과 외부 ID는 바뀌지 않는다. 공개 판의 고침(`published.ts`)이 켠다.
   */
  signed?: boolean;
  /** 문항마다의 조건값. 공개한 유형에서는 얼린다. 늘릴 조건은 확장 판(`HighExpansion`)에 적는다. */
  args: readonly A[];
  /** 확장 판의 새 구조만. `args`를 비우고 이 칸으로 조건을 고른다(`more.ts`). */
  more?: More<A>;
  /**
   * 공통수학2 부터. 결정적인 판단이 같은 유형들의 묶음 이름(차시 안에서). 한 묶음은 문항 마흔까지이고(과목의
   * `perBundle` — 공용 시험 `highCourseItems`), 묶음 안의 유형은 주어진 것 · 묻는 것 · 더해지는 판단 가운데 하나가
   * 실제로 달라야 한다. 더해지는 판단이 있으면 `more.drop`으로 그 판단을 뺀 풀이가 정답과 달라짐을 보인다.
   * 묶음에 들지 않는 유형은 이 칸이 없다.
   */
  bundle?: string;
  make(...args: A): HighCase;
  check(
    slots: readonly string[],
    form: number,
    choices: readonly string[],
    /** 그림에서 읽은 수와 이름. 그림이 있는 유형에서만 온다. */
    graph: Graph,
    /** 인쇄되는 그림 스펙 그대로. 점을 잇는 길처럼 `graph`가 담지 않는 것을 읽는 유형만 쓴다. */
    figure?: unknown,
  ): Checked;
  /**
   * 보기마다 그림인 유형만(`HighCase.choiceFigures`). 보기 그림 하나를 인쇄되는 스펙에서 다시 읽어 발문의 조건을
   * 만족하는지(`meets`)와, 그 그림에 있어야 하는 것(`drawn` — 그림 검사 `graphFaults` 가 견준다)을 돌려준다.
   * 저작한 이름이나 정답 번호는 받지 않는다 — 다섯 가운데 `meets` 가 하나뿐이고 그것이 정답 번호여야 한다.
   */
  choiceFigure?(
    slots: readonly string[],
    form: number,
    graph: Graph,
    figure: unknown,
  ): { meets: boolean; drawn: Drawn };
};
/** 조건값의 꼴을 추론하기 위한 껍데기 */
export const spec = <A extends readonly [unknown] | readonly unknown[]>(
  s: HighSpec<A>,
) => s as unknown as HighSpec;
export type HighLessonSpecs = {
  lesson: string;
  specs: readonly HighSpec[];
};
/**
 * 한 차시의 확장 판. 공개한 차시 파일은 고치지 않고 따로 적는다.
 * - `more`: 공개한 유형의 키마다 새 조건을 고르는 법. 같은 풀이 함수로 `<키>~2` 유형을 만든다.
 * - `extra`: 새 구조. `args`는 비우고 제 `more`로 조건을 고른다.
 */
export type HighExpansion = {
  lesson: string;
  more: Readonly<Record<string, More<never>>>;
  extra: readonly HighSpec[];
  /**
   * 늘리지 않는 공개 유형의 «같은 수» 열쇠(`More.same`과 같은 뜻). 있으면 이 차시의 확장 판은 공개한 모든 문항과
   * 늘린 모든 문항의 열쇠가 겹치지 않게 고른다.
   */
  same?: Readonly<Record<string, (...args: never[]) => readonly string[]>>;
  /**
   * 둘째 회차의 새 유형(2026-12-24 시범 — 수가 아니라 유형을 늘린다). `extra`처럼 `args`를 비우고 제 `more`로
   * 조건을 고르되, 앞 회차(공개 · 늘린 판 · `extra`)를 모두 고른 뒤에 고른다. 그래서 앞 회차의 문항은 글자까지
   * 그대로이고, 새 유형은 앞 회차의 모든 «같은 수» 열쇠를 피한다.
   */
  second?: readonly HighSpec[];
  /**
   * 새 구조 가운데 공개한 유형을 늘린 판(`~2`)과 `extra`를 다 고른 뒤에 고르는 것(HC10403 확장 — 0da39d001). 고르는
   * 차례는 `second` 와 같다(`second` 다음).
   */
  late?: readonly HighSpec[];
};
/** 조건값의 꼴을 손으로 적는 `More` 껍데기 */
export const more = <A extends readonly unknown[]>(m: More<A>) =>
  m as unknown as More<never>;
/**
 * 확장 판에서 조건을 고르는 법. 난수 없이 `each`의 차례대로 세고, 갈래(`make`의 `branch`)마다 고르게 앞에서부터 뽑는다.
 * 네 설명 칸은 사람이 읽는 기록이고, 실제로 거르는 것은 `each`와 `test`이다.
 */
export type More<A extends readonly unknown[] = readonly unknown[]> = {
  /** 조건마다의 범위 */
  domain: string;
  /** 문제가 성립하고 뜻이 있을 조건, 그리고 조건을 넓힐 때 생기는 경계 */
  when: string;
  /** 풀이가 갈라지는 기준 */
  branch: string;
  /** 계산 부담의 상한 */
  load: string;
  /** 후보를 정해진 차례로 낸다. 같은 차례는 언제나 같은 문항을 낸다. */
  each(): Iterable<A>;
  /** `when`과 `load`를 어긴 후보는 그 까닭을 돌려준다. */
  test?(...args: A): string | false | null | undefined;
  /** 더할 문항 수 */
  count: number;
  /**
   * 객관식만. 확장 판에서 이웃한 수로 채운 오답(`near`) 대신 쓸, 실제 잘못된 풀이에서 나오는 오답.
   * 풀이 함수가 적은 오답 뒤에 붙는다. 공개한 판의 보기는 바뀌지 않는다.
   */
  wrong?(...args: A): readonly Wrong[];
  /**
   * 공개한 유형을 늘린 판에서만. 풀이 함수가 만든 문항의 글을 확장 판에서만 고친다(공개한 판의 글은 그대로).
   * 검토가 «이 갈래에서는 거짓»이라 한 문장, 쓰이지 않는 줄, 표기를 고칠 때 쓴다.
   */
  patch?(item: HighCase, ...args: A): HighCase;
  /**
   * 공개한 유형을 늘린 판에서만. 확장 판의 발문 틀을 바꾼다(공개한 판의 발문은 그대로 — 칸 `@`의 수와 차례는 같아야
   * 한다 — 검산은 공개한 판의 `check`가 칸만 읽는다). 검토가 «풀이가 쓰는 조건이 발문에 없다»(HC10403 검토 117~121 —
   * «x, y는 자연수»)거나 «쓰이지 않는 조건»(HC10304 검토 112 ~ 116)이라 한 말을 고칠 때 쓴다.
   */
  prompt?: string | readonly string[];
  /** 공개한 유형을 늘린 판에서만. 확장 판의 난이도 근거(`why`)를 바꾼다(HC10304 검토 139 ~ 143). */
  why?: string;
  /**
   * 답에 쓰이는 값의 열쇠. 같은 유형(공개한 판 포함)에서 열쇠가 같은 두 조건은 한 문항으로 본다 — 답에 쓰이지
   * 않는 수만 바꾼 것, 두 식의 이름만 바꾼 것이 같은 열쇠가 되게 쓴다.
   */
  twin?(...args: A): string | readonly string[];
  /**
   * 차시 전체에서 견주는 «같은 수» 열쇠(HC10104 검토 뒤). 문항이 실제로 다루는 두 수 · 세 수(또는 도형의 변)를
   * 구해, 배수 · 부호 · 순서(또 차만 쓰는 유형은 모든 수에 같은 수를 더한 것)를 지운 열쇠로 돌려준다. 다른
   * 유형이라도 열쇠가 같으면 «묻는 값만 다른 문항» 또는 «조건과 답을 맞바꾼 문항»이므로 고르지 않는다.
   */
  same?(...args: A): readonly string[];
  /**
   * 조건 하나의 흠을 스스로 견준다(오답 설명대로 계산한 값 = 보기, «오류»대로 한 결과 ≠ 정답, «대안»의 결과 = 정답).
   * 흠이 있으면 그 까닭을 돌려준다. 고르는 단계가 버리고, 시험이 확장 판 전체에 다시 돌린다.
   */
  audit?(...args: A): string | false | null | undefined;
  /**
   * 공개한 유형을 늘린 판에서만. 검산기가 발문의 칸(`slots`)만 읽고 다시 확인할 성립 조건. 거짓이면 확장 판의
   * 검산이 던진다(공개한 판의 검산은 그대로). 만들기의 `test`와 같은 조건을 인쇄된 글로 한 번 더 지킨다.
   */
  guard?(slots: string[]): boolean;
  /**
   * 공개한 유형을 늘린 판에서만. 늘린 판의 해설을 다른 풀이로 바꾸어(뒤 차시의 도구를 걷어 낼 때 — HC10106 검토의
   * 수치대입) 공개한 판의 검산이 찾는 중간값이 해설에 없게 될 때, 공개한 판의 검산 대신 쓴다. 발문의 칸만 읽어 답과
   * 새 해설의 중간값을 다시 구한다. 공개한 판의 검산은 그대로다.
   */
  recheck?(slots: readonly string[]): Checked;
  /**
   * 공통수학2 부터, 묶음(`HighSpec.bundle`)에 든 유형만. 이 유형이 묶음에 더하는 판단을 빼고 푼 답. 공용 시험이
   * 모든 문항에서 이 값이 정답과 다른지 본다 — 같으면 그 판단이 답을 가르지 않으므로 다른 유형과 합친다.
   */
  drop?(...args: A): string | number;
  /**
   * 고를 때만 쓰는 판(검토 뒤 보기만 고칠 때 — HC10104 89047474a 재검토). 고르는 일은 객관식 정답 번호를 세어
   * 후보를 견주므로(`pickMore`), 보기를 고치면 이 유형과 뒤에 고르는 유형들의 조건이 함께 바뀐다. 이미 낸 조건을
   * 그대로 두려고 고치기 전의 오답(`wrong`) · 손질(`patch`) · 만들기(`make`, 새 구조)를 여기 옮겨 두면, 고를 때만
   * 그것으로 정답 번호를 센다. 낸 문항은 고친 판으로 나간다. 옮겨 둔 칸만 바뀐다.
   */
  pickAs?: {
    wrong?(...args: A): readonly Wrong[];
    patch?(item: HighCase, ...args: A): HighCase;
    make?(...args: A): HighCase;
  };
  /**
   * 조건에 JSON 으로 적을 수 없는 값(식의 글에서 만든 함수 — HC10401 x401)이 있을 때. 얼린 조건(`publishedX1.json`)은
   * JSON 으로 적혀 그 값이 `null` 이 되므로, 읽을 때 이것으로 되살린다. 되살린 조건은 고른 조건과 같은 문항을 내야 한다
   * (`pin-x1.ts` 가 얼린 값으로 다시 만들어 행이 같은지 본다).
   */
  revive?(...stored: never[]): A;
  /**
   * 고정표(2026-12-24 결정 — 검토를 지난 문항을 다시 뽑지 않는다). 있으면 `each`와 `count`도 이 조건으로 두고, 고른 것이
   * 이 조건과 다르면 멈추며, 이 차례로 낸다. 객관식 정답 번호는 차시 전체에서 함께 세므로 다른 유형을 고치면 움직였다.
   */
  pinned?: readonly (readonly unknown[])[];
  /**
   * 갈래마다 둘 수 있는 문항 수(공개한 판과 함께 센다). 적은 갈래만 바꾸고, 적지 않은 갈래와 이 칸이 없는 유형은 지금까지와
   * 같이 전체의 절반이다. 한 갈래를 일부러 적게 둘 때 쓴다(HC10211 마감 77 · 79 — «접하는 k가 없음»은 한 문항만 — 5f3de374b).
   */
  caps?: Readonly<Record<string, number>>;
  /**
   * 고를 때만 쓰는 정답 번호(객관식). 검토 뒤 한 자리의 조건을 바꾸면 그 정답 번호가 달라져, 차시 전체의 정답 번호를
   * 세는 고르기(`pickMore`)가 뒤에 고르는 유형까지 바꾼다. 바꾼 자리의 조건에 바꾸기 전 문항의 번호를 돌려주면 고를
   * 때만 그 번호로 센다. 낸 문항은 제 번호로 나간다. 돌려주지 않는(undefined) 조건과 이 칸이 없는 유형은 지금과 같다
   * (HC10211 마감 5 · 91).
   */
  pickMark?(...args: A): string | undefined;
  /**
   * 검토 뒤 뺀 문항의 정답 번호(객관식). 이 유형을 다 고른 뒤 차시 전체의 정답 번호 수에 그대로 더해, 뺀 문항 때문에
   * 뒤에 고르는 유형이 바뀌지 않게 한다. 낸 문항에는 없다. 없으면 지금과 같다(HC10211 마감 5).
   */
  keepMarks?: readonly string[];
};
export const marked = (m: Marked): MethodMark => ({
  full: m[0],
  partial: m[1],
  alternative: m[2],
  error: m[3],
  ...(m[4] ? { after: m[4] } : {}),
  ...(m[5]?.points !== undefined && { points: m[5].points }),
  ...(m[5]?.evidence !== undefined && { evidence: m[5].evidence }),
});

/* ── 조사 ─────────────────────────────────────────────────────────────── */

const pairs = ["을를", "은는", "이가", "과와"] as const;
/** 수식의 끝을 읽었을 때의 받침. 0 없음, 8 ㄹ, 1 그 밖. 모르면 null. */
export function lastSound(tex: string): 0 | 1 | 8 | null {
  const t = tex
    .replace(/\\(?:right|left|,|;|!)/g, "")
    .replace(/\s+/g, "")
    .replace(/[)}\]|]+$/, (tail) =>
      /^\}+$/.test(tail) ? tail : tail.replace(/[)\]|]/g, ""),
    );
  const fraction =
    /\\d?frac\{((?:[^{}]|\{[^{}]*\})*)\}\{((?:[^{}]|\{[^{}]*\})*)\}$/.exec(t);
  if (fraction) return lastSound(fraction[1]);
  if (/\\(?:varnothing|emptyset)$/.test(t)) return 1; // 공집합
  const m = /(\^)?\{?([0-9]+|[a-zA-Z])[)}\]|]*$/.exec(t);
  if (!m) return null;
  if (m[1]) return 1; // 제곱, 세제곱, 네제곱
  const s = m[2];
  if (/^\d+$/.test(s)) {
    const d = s[s.length - 1];
    if (d === "0") return 1; // 영, 십, 백, 천
    return "178".includes(d) ? 8 : "36".includes(d) ? 1 : 0;
  }
  if (/[lrLR]/.test(s)) return 8;
  return /[mnMN]/.test(s) ? 1 : 0;
}
/** 문자나 괄호 앞의 계수 1은 쓰지 않는다. */
const hideOnes = (text: string) =>
  text.replace(/\$[^$\n]+\$/g, (math) =>
    math.replace(/(?<![\d.^_{])1(?=[a-zA-Z(])/g, ""),
  );
/** 계수 1을 지우고, 수식 바로 뒤의 조사를 읽는 대로 맞춘다. */
export function fitJosa(text: string): string {
  return hideOnes(text).replace(
    /\$([^$\n]+)\$(?:(이라|라)(?= )|(으로|로)(?=(?:부터|서|써|만|도|는)?(?![가-힣]))|(과|와|을|를|은|는|이|가)(?=의(?![가-힣])|(?![가-힣])))?/g,
    (whole, math: string, name?: string, by?: string, one?: string) => {
      if (!name && !by && !one) return whole;
      const sound = lastSound(math);
      if (sound === null) throw Error(`조사를 정할 수 없습니다. ${whole}`);
      if (name) return `$${math}$${sound ? "이라" : "라"}`;
      if (by) return `$${math}$${sound === 1 ? "으로" : "로"}`;
      const pair = pairs.find((q) => q.includes(one!))!;
      return `$${math}$${pair[sound ? 0 : 1]}`;
    },
  );
}

/** 난도 근거나 오답의 까닭처럼 짧은 글에 쓴 맨 숫자를 수식으로 감싼다. */
export const plainMath = (text: string): string =>
  fitJosa(
    text.replace(/\$[^$]*\$|\d+/g, (t) => (t.startsWith("$") ? t : `$${t}$`)),
  );

/* ── 발문 틀───────────────────────────────────────────────────────────── */

const neutral = (text: string) =>
  text.replace(
    /\$(?:(?:이라|라)(?= )|(?:으로|로)(?=(?:부터|서|써|만|도|는)?(?![가-힣]))|(?:과|와|을|를|은|는|이|가)(?=의(?![가-힣])|(?![가-힣])))/g,
    "$~",
  );
const literal = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * `signed`이면 «+@» 자리에 음수가 오면 «+»를 지운다(«kA+-6B» → «kA-6B»). 읽을 때는 그 자리의 «+»를
 * «+ 또는 뒤에 오는 -»로 읽어 자리의 값을 «-6» 그대로 돌려준다. 양수인 자리의 글은 `signed`가 없을 때와 같다.
 */
export function template(source: string, signed = false) {
  const parts = source.split("@");
  // 조사를 가린 뒤에도 자리의 차례는 같다.
  // 문자나 괄호 앞의 자리는 계수이므로 1이 지워져 비어 있을 수 있다.
  const bits = neutral(source).split("@");
  const coefficient = bits.map((bit, i) => i > 0 && /^[a-zA-Z(]/.test(bit));
  const plus = (bit: string, i: number) =>
    signed && i < bits.length - 1 && bit.endsWith("+");
  const pattern = new RegExp(
    `^${bits
      .map(
        (bit, i) =>
          (i ? (coefficient[i] ? "([^$]*?)" : "([^$]+?)") : "") +
          (plus(bit, i)
            ? `${literal(bit.slice(0, -1))}(?:\\+|(?=-))`
            : literal(bit)),
      )
      .join("")}$`,
  );
  const print = (slots: readonly Slot[]) => {
    if (slots.length !== parts.length - 1)
      throw Error(`발문의 자리 ${parts.length - 1}개, 값 ${slots.length}개`);
    return fitJosa(
      parts.reduce((out, part, i) => {
        const value = String(slots[i - 1]);
        return (
          (signed && out.endsWith("+") && value.startsWith("-")
            ? out.slice(0, -1)
            : out) +
          value +
          part
        );
      }),
    );
  };
  return {
    print,
    read(content: string): string[] | undefined {
      const hit = pattern.exec(neutral(content));
      const slots = hit
        ?.slice(1)
        .map((s, i) => (coefficient[i + 1] && /^[+-]?$/.test(s) ? `${s}1` : s));
      return slots && print(slots) === content ? slots : undefined;
    },
  };
}
