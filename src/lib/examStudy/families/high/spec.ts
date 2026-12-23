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
/** 채점 줄: 해설 문단, 부분점수 1점의 조건, 다른 풀이, 잦은 오류 */
export type Marked = readonly [
  full: string,
  partial: string,
  alternative: string,
  error: string,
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
  /** 객관식만. 서로 다르고 정답과도 다른 넷이 남아야 한다. */
  wrong?: readonly Wrong[];
  /** 그림이 필요한 유형만. 그래프는 `plot.ts`, 길이가 적힌 도형은 `shape.ts`로 만든다. */
  figure?: GraphSpec | ShapeSpec;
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
  /** 문항마다의 조건값 */
  args: readonly A[];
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
};
/** 조건값의 꼴을 추론하기 위한 껍데기 */
export const spec = <A extends readonly [unknown] | readonly unknown[]>(
  s: HighSpec<A>,
) => s as unknown as HighSpec;
export type HighLessonSpecs = {
  lesson: string;
  specs: readonly HighSpec[];
};
export const marked = (m: Marked): MethodMark => ({
  full: m[0],
  partial: m[1],
  alternative: m[2],
  error: m[3],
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
export function template(source: string) {
  const parts = source.split("@");
  // 조사를 가린 뒤에도 자리의 차례는 같다.
  // 문자나 괄호 앞의 자리는 계수이므로 1이 지워져 비어 있을 수 있다.
  const bits = neutral(source).split("@");
  const coefficient = bits.map((bit, i) => i > 0 && /^[a-zA-Z(]/.test(bit));
  const pattern = new RegExp(
    `^${bits
      .map(
        (bit, i) =>
          (i ? (coefficient[i] ? "([^$]*?)" : "([^$]+?)") : "") + literal(bit),
      )
      .join("")}$`,
  );
  const print = (slots: readonly Slot[]) => {
    if (slots.length !== parts.length - 1)
      throw Error(`발문의 자리 ${parts.length - 1}개, 값 ${slots.length}개`);
    return fitJosa(
      parts.reduce((out, part, i) => out + String(slots[i - 1]) + part),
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
