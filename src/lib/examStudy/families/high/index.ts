/**
 * 공통수학1 원작(객관식 · 단답형 · 서술형)의 별도 등록부.
 *
 * 운영 등록부, 공개 학년, 출제 자격 목록 어디에서도 부르지 않는다. 검수와 로컬 채택 시험만 쓴다.
 */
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
import { x01 } from "./common1/x01";
import { x02 } from "./common1/x02";
import { x03 } from "./common1/x03";
import { x07 } from "./common1/x07";
import { x08 } from "./common1/x08";
import { x09 } from "./common1/x09";
import { x01 as e01 } from "./common1/equations/x01";
import { x02 as e02 } from "./common1/equations/x02";
import { x03 as e03 } from "./common1/equations/x03";
import { verifyDraft } from "../../evidence";
import {
  createHighItemFamily,
  highFamilyId,
  type HighItemFamily,
} from "./family";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";
import { answerKey } from "./check";
import {
  lookAt,
  machine,
  pickMore,
  Taken,
  widen,
  type Verdict,
} from "./more";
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
];
/** 확장 판. 차시마다 하나, 공개한 차시 파일과 따로 둔다. 이 차례대로 조건을 고른다. */
// HC10211 통합 유형 시범(`x11mix`)은 총괄 결정(2026-12-24)으로 쓰지 않는다 — 파일만 남기고 등록하지 않는다.
export const HIGH_EXPANSIONS: readonly HighExpansion[] = [x01, x02, x03, x07, x08, x09, e01, e02, e03];

let built: readonly HighItemFamily[] | undefined;
/** 공개한 판. 확장 판은 읽지 않으므로 확장 판을 더해도 이 목록과 판 번호는 그대로다. */
export function highItemFamilies(): readonly HighItemFamily[] {
  return (built ??= HIGH_LESSON_SPECS.flatMap(({ lesson, specs }) =>
    specs.map((s) => createHighItemFamily(lesson, s)),
  ));
}

/** 제품의 검산까지 지나는 조건인가. 조건 하나로 유형을 만들어 생성과 검산을 그대로 지난다. */
/** 검산과 표기 검사를 지나면 객관식은 정답 번호를, 그 밖은 `true`를 돌려준다. */
function passes(
  lesson: string,
  s: HighSpec,
  args: readonly unknown[],
): Verdict {
  try {
    const f = createHighItemFamily(lesson, { ...s, args: [args] });
    const d = f.generate(0, 0);
    // 문제은행 칸의 상한(풀이 10,000자) 안에 들어야 싣는다(HC10103 integers-from-sum-and-cubes 의 긴 풀이).
    const stored = d.rubric ? serializeNativeSolution(d.solution, d.rubric) : d.solution;
    const ok =
      stored.length <= 10_000 &&
      verifyDraft(f, d).valid &&
      !machine([d.content, d.answer].join("\n")).length &&
      !machine(
        [d.solution, JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\")]
          .join("\n"),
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
export function choiceTwin(d: { content: string; answer: string }): string {
  const { choices: raw } = parseProblemContent(d.content);
  const choices = raw.map((c) => answerKey(c.trim()));
  const at = "①②③④⑤".indexOf(d.answer.trim());
  // ㄱㄴㄷ 문항은 보기가 늘 같은 글자 묶음이어서, 참인 묶음과 진술의 식이 함께 같아야 같은 문항이다.
  const statements = raw.every((c) => /^[ㄱ-ㅎ](,\s*[ㄱ-ㅎ])*$/.test(c.trim()))
    ? d.content.split("\n").filter((l) => /^\s*[ㄱ-ㅎ]\./.test(l))
    : [];
  return JSON.stringify([[...choices].sort(), choices[at] ?? d.answer, statements]);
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
  for (const { lesson, more, extra } of HIGH_EXPANSIONS) {
    // 차시 안의 확장 객관식 정답 번호를 함께 세어 고르게 한다.
    const places = new Map<string, number>();
    const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === lesson)?.specs;
    if (!specs) throw Error(`${lesson} 공개한 차시가 없습니다.`);
    for (const key of Object.keys(more))
      if (!specs.some((s) => s.key === key))
        throw Error(`${lesson} 공개한 유형에 없는 키: ${key}`);
    for (const s of specs) {
      const m = more[s.key];
      if (!m) continue;
      const wide = widen(s, m);
      const args = pickMore(
        wide,
        s.args,
        taken,
        (a) => passes(lesson, wide, a),
        places,
        (a) => passes(lesson, s, a),
      );
      out.push(
        createHighItemFamily(
          lesson,
          { ...wide, args },
          highFamilyId(lesson, s),
        ),
      );
    }
    for (const s of extra) {
      if (s.args.length || !s.more)
        throw Error(`${s.key} 새 구조는 more로만 조건을 고릅니다.`);
      const args = pickMore(s, [], taken, (a) => passes(lesson, s, a), places);
      out.push(createHighItemFamily(lesson, { ...s, args }));
    }
  }
  return (expanded = out);
}
