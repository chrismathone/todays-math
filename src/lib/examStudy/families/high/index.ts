/**
 * 공통수학1 원작(객관식 · 단답형 · 서술형)의 별도 등록부.
 *
 * 운영 등록부, 공개 학년, 출제 자격 목록 어디에서도 부르지 않는다. 검수와 로컬 채택 시험만 쓴다.
 */
import { choiceFigureKey } from "./figureKey";
import { p01 } from "./common1/p01";
import { p02 } from "./common1/p02";
import { p03 } from "./common1/p03";
import { p04 } from "./common1/p04";
import { p05 } from "./common1/p05";
import { p06 } from "./common1/p06";
import { p07 } from "./common1/p07";
import { p08 } from "./common1/p08";
import { p09 } from "./common1/p09";
import { p10 } from "./common1/p10";
import { p11 } from "./common1/p11";
import { p12 } from "./common1/p12";
import { p13 } from "./common1/p13";
import { equationLessons } from "./common1/equations";
import { rootLessons } from "./common1/roots";
import { quadraticLessons } from "./common1/quadratics";
import { cubicLessons } from "./common1/cubics";
import { countingLessons } from "./common1/counting";
import { matrixLessons } from "./common1/matrices";
import { systemLessons } from "./common1/systems";
import { conditionLessons } from "./common1/conditions";
import { inequalityLessons } from "./common1/inequalities";
import { fixPublished } from "./fixes";
import { x01 } from "./common1/x01";
import { x02 } from "./common1/x02";
import { x03 } from "./common1/x03";
import { x04 } from "./common1/x04";
import { x05 } from "./common1/x05";
import { x06 } from "./common1/x06";
import { verifyDraft } from "../../evidence";
import {
  createHighItemFamily,
  highFamilyId,
  type HighItemFamily,
} from "./family";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { answerKey } from "./check";
import { lookAt, machine, pickMore, Taken, widen, type Verdict } from "./more";
import type { HighExpansion, HighLessonSpecs, HighSpec } from "./spec";

export const HIGH_LESSON_SPECS: readonly HighLessonSpecs[] = [
  p01,
  p02,
  p03,
  p04,
  p05,
  p06,
  p07,
  p08,
  p09,
  p10,
  p11,
  p12,
  p13,
  ...equationLessons,
  ...rootLessons,
  ...quadraticLessons,
  ...cubicLessons,
  ...countingLessons,
  ...matrixLessons,
  ...systemLessons,
  ...conditionLessons,
  ...inequalityLessons,
];
/** 확장 판. 차시마다 하나, 공개한 차시 파일과 따로 둔다. 이 차례대로 조건을 고른다. */
export const HIGH_EXPANSIONS: readonly HighExpansion[] = [
  x01,
  x02,
  x03,
  x04,
  x05,
  x06,
];

let built: readonly HighItemFamily[] | undefined;
/** 공개한 판. 확장 판은 읽지 않으므로 확장 판을 더해도 이 목록과 판 번호는 그대로다. */
export function highItemFamilies(): readonly HighItemFamily[] {
  // 공개한 판에만 글 고침을 덧씌운다(`fixes.ts`). 확장 판은 고치지 않은 풀이 함수를 그대로 쓴다.
  return (built ??= HIGH_LESSON_SPECS.flatMap(({ lesson, specs }) =>
    specs.map((s) =>
      createHighItemFamily(lesson, fixPublished(lesson, s), undefined, true),
    ),
  ));
}

/** 제품의 검산까지 지나는 조건인가. 조건 하나로 유형을 만들어 생성과 검산을 그대로 지난다. */
/** 검산과 표기 검사를 지나면 객관식은 정답 번호를, 그 밖은 `true`를 돌려준다. */
export function passes(
  lesson: string,
  s: HighSpec,
  args: readonly unknown[],
): Verdict {
  try {
    const f = createHighItemFamily(lesson, { ...s, args: [args] });
    const d = f.generate(0, 0);
    // 문제은행 칸의 상한(풀이 10,000자) 안에 들어야 싣는다(HC10103 integers-from-sum-and-cubes 의 긴 풀이).
    const stored = d.rubric
      ? serializeNativeSolution(d.solution, d.rubric)
      : d.solution;
    const ok =
      stored.length <= 10_000 &&
      verifyDraft(f, d).valid &&
      !machine([d.content, d.answer].join("\n")).length &&
      !machine(
        [
          d.solution,
          JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\"),
        ].join("\n"),
        true,
      ).length;
    if (!ok) return false;
    if (s.format !== "객관식") return { mark: "", twin: "" };
    return { mark: d.answer, twin: choiceTwin(d) };
  } catch {
    return false;
  }
}
/** 객관식의 보기 다섯과 정답의 열쇠. 보기의 차례는 보지 않는다. */
export function choiceTwin(d: {
  content: string;
  answer: string;
  choiceFigureSpecs?: readonly unknown[];
}): string {
  const { choices: raw } = parseProblemContent(d.content);
  // 보기마다 그림인 문항은 보기 글이 모두 «[그림]»이라 그림의 내용으로 견준다.
  const choices = d.choiceFigureSpecs?.length
    ? d.choiceFigureSpecs.map(choiceFigureKey)
    : raw.map((c) => answerKey(c.trim()));
  const at = "①②③④⑤".indexOf(d.answer.trim());
  // ㄱㄴㄷ 문항은 보기가 늘 같은 글자 묶음이어서, 참인 묶음과 진술의 식이 함께 같아야 같은 문항이다.
  const statements = raw.every((c) => /^[ㄱ-ㅎ](,\s*[ㄱ-ㅎ])*$/.test(c.trim()))
    ? d.content.split("\n").filter((l) => /^\s*[ㄱ-ㅎ]\./.test(l))
    : [];
  return JSON.stringify([
    [...choices].sort(),
    choices[at] ?? d.answer,
    statements,
  ]);
}

/** 공개한 모든 발문의 열쇠. 확장 판은 이것과 겹치지 않게 고른다. */
export function publishedKeys(): Taken {
  const taken = new Taken();
  for (const { specs } of HIGH_LESSON_SPECS)
    for (const s of specs)
      for (const args of s.args) {
        const look = lookAt(s, args);
        if (!look) throw Error(`${s.key} 공개한 조건을 다시 만들 수 없습니다.`);
        taken.add(look);
      }
  return taken;
}

/**
 * 공개한 유형 하나의 «같은 수» 열쇠를 구하는 함수: 늘린 판의 `more.same`, 없으면 차시의 `same`.
 * 열쇠를 쓰지 않는 차시나 유형이면 undefined.
 */
export function sameOfPublished(
  lesson: string,
  key: string,
): ((args: readonly unknown[]) => readonly string[]) | undefined {
  const x = HIGH_EXPANSIONS.find((e) => e.lesson === lesson);
  const f = (x?.more[key]?.same ?? x?.same?.[key]) as
    ((...a: unknown[]) => readonly string[]) | undefined;
  return f && ((args) => f(...args));
}
/** 한 차시의 공개한 모든 문항의 «같은 수» 열쇠 */
export function publishedSame(lesson: string): Set<string> {
  const out = new Set<string>();
  const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === lesson)?.specs ?? [];
  for (const s of specs) {
    const f = sameOfPublished(lesson, s.key);
    if (f) for (const args of s.args) for (const k of f(args)) out.add(k);
  }
  return out;
}

let expanded: readonly HighItemFamily[] | undefined;
/**
 * 확장 판(`more.ts`). 공개한 유형마다 `<키>~2`를, 새 구조(`extra`)는 제 키로 만든다.
 * 겹침을 막는 열쇠는 공개한 모든 차시의 발문에서 시작해 `HIGH_EXPANSIONS`의 차례대로 늘어난다. 앞 차시의
 * 확장 판은 뒤에 더한 차시의 영향을 받지 않는다.
 */
export function highExpansionFamilies(): readonly HighItemFamily[] {
  if (expanded) return expanded;
  const taken = publishedKeys();
  const out: HighItemFamily[] = [];
  for (const { lesson, more, extra, same, second } of HIGH_EXPANSIONS) {
    // 차시 안의 확장 객관식 정답 번호를 함께 세어 고르게 한다.
    const places = new Map<string, number>();
    const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === lesson)?.specs;
    if (!specs) throw Error(`${lesson} 공개한 차시가 없습니다.`);
    for (const key of Object.keys(more))
      if (!specs.some((s) => s.key === key))
        throw Error(`${lesson} 공개한 유형에 없는 키: ${key}`);
    // «같은 수» 열쇠를 쓰는 차시(HC10104부터)는 공개한 모든 문항의 열쇠에서 시작한다.
    const lessonSame = same ? publishedSame(lesson) : undefined;
    const widened = () => {
      for (const s of specs) {
        const m = more[s.key];
        // count 0: 늘릴 조건이 남지 않아 늘리지 않는 유형(설명은 그 more에 적는다).
        if (!m || m.count === 0) continue;
        const wide = widen(s, m);
        // 고를 때만 고치기 전의 오답 · 손질로 정답 번호를 센다(`More.pickAs` — 낸 조건을 그대로 둔다).
        const pick = m.pickAs
          ? widen(s, { ...m, ...m.pickAs } as typeof m)
          : wide;
        const args = pickMore(
          pick,
          s.args,
          taken,
          (a) => passes(lesson, pick, a),
          places,
          (a) => passes(lesson, s, a),
          lessonSame,
        );
        out.push(
          createHighItemFamily(
            lesson,
            { ...wide, args },
            highFamilyId(lesson, s),
          ),
        );
      }
    };
    const fresh = (list: readonly HighSpec[] = extra) => {
      for (const s of list) {
        if (s.args.length || !s.more)
          throw Error(`${s.key} 새 구조는 more로만 조건을 고릅니다.`);
        const old = s.more.pickAs?.make;
        const pick: HighSpec = old
          ? { ...s, make: old as HighSpec["make"] }
          : s;
        const args = pickMore(
          pick,
          [],
          taken,
          (a) => passes(lesson, pick, a),
          places,
          undefined,
          lessonSame,
        );
        out.push(createHighItemFamily(lesson, { ...s, args }));
      }
    };
    // «같은 수» 열쇠를 쓰는 차시는 두 수 · 세 수가 차시 전체에서 모자라므로 새 구조를 먼저 고른다(«문항 수를
    // 채우는 것보다 서로 다른 구조가 먼저다» — HC10104 검토). 그 앞 차시는 지금까지의 차례 그대로다.
    if (lessonSame) {
      fresh();
      widened();
    } else {
      widened();
      fresh();
    }
    // 둘째 회차의 새 유형은 앞 회차를 모두 고른 뒤에 고른다 — 앞 회차의 조건과 정답 번호가 그대로 남는다.
    if (second?.length) fresh(second);
  }
  return (expanded = out);
}
