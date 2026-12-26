/**
 * 한 판으로 만드는 과목(공통수학2 부터)의 공용 검사. 차시마다 다시 짓지 않고 이것을 쓴다 —
 * `src/__tests__/unit/highCourseItems.test.ts`가 차시마다 부르고, 아래 명령이 한 차시를 따로 본다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/courseChecks.ts 공통수학2 HC20103
 *
 * 공통수학1 확장 판의 시험(`highExpansion.test.ts`)이 차시를 지나며 하나씩 더한 검사를 모았다. 판정은 모두
 * 인쇄되는 글(발문 · 정답 · 해설 · 채점 기준 · 오답 설명)과 유형이 스스로 적은 것(`more.audit` · `more.drop`)으로 한다.
 */
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { normalizeTaskText } from "@/lib/examStudy/identity";
import { answerKey } from "@/lib/examStudy/families/high/check";
import {
  courseLessonSpecs,
  highLessonFamilies,
} from "@/lib/examStudy/families/high/course";
import {
  createHighItemFamily,
  type HighItemFamily,
} from "@/lib/examStudy/families/high/family";
import { stemWithFigure } from "@/lib/examStudy/families/high/figureKey";
import {
  echoes,
  lookAt,
  machine,
  realWrong,
  sameKeys,
  Taken,
} from "@/lib/examStudy/families/high/more";
import { fitJosa } from "@/lib/examStudy/families/high/spec";
import { highCourse } from "@/lib/examStudy/families/reasoning/high/courses";
import { highLesson } from "@/lib/examStudy/families/reasoning/high/curriculum";
import { mutations } from "./mutations";

export type Made = { f: HighItemFamily; items: ExamStudyDraft[] };
const sizeOf = (f: HighItemFamily) =>
  f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
const draftsOf = (f: HighItemFamily) =>
  Array.from({ length: sizeOf(f) }, (_, v) => f.generate(0, v));
export const made = (fs: readonly HighItemFamily[]): Made[] =>
  fs.map((f) => ({ f, items: draftsOf(f) }));

type Crit = {
  expected: string;
  alternatives?: string[];
  errors?: string[];
  scoring?: { partial?: { condition: string }[] };
};
/** 숫자 하나(정수 · 소수 · `\dfrac{a}{b}`, 앞의 부호 포함)의 값. 아니면 NaN. */
const valueOf = (s: string) => {
  const t = s.replace(/\s/g, "");
  const frac = /^(-?)\\d?frac\{(\d+)\}\{(\d+)\}$/.exec(t);
  if (frac) return (frac[1] ? -1 : 1) * (Number(frac[2]) / Number(frac[3]));
  return /^-?\d+(?:\.\d+)?$/.test(t) ? Number(t) : NaN;
};
const NUM = String.raw`-?(?:\d+(?:\.\d+)?|\\d?frac\{\d+\}\{\d+\})`;
const LT = String.raw`(?:<|\\le(?:q)?\b|\\leqslant\b)`;
const GT = String.raw`(?:>|\\ge(?:q)?\b|\\geqslant\b)`;
const VAR = String.raw`[^$<>=]{1,24}?`;
/**
 * 겹부등식의 차례: `a<x<b` 꼴은 왼쪽 수가 오른쪽 수보다 작아야 하고, 큰 쪽에서 내려오는 `a>x>b`는 쓰지 않는다
 * (교과서는 작은 수를 왼쪽에 둔다).
 */
export function chainFaults(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(
    new RegExp(`(${NUM})\\s*${LT}\\s*${VAR}\\s*${LT}\\s*(${NUM})`, "g"),
  )) {
    const [a, b] = [valueOf(m[1]!), valueOf(m[2]!)];
    if (!(a < b)) out.push(`겹부등식의 양 끝이 거꾸로다: ${m[0]}`);
  }
  for (const m of text.matchAll(
    new RegExp(`(${NUM})\\s*${GT}\\s*${VAR}\\s*${GT}\\s*(${NUM})`, "g"),
  ))
    out.push(`겹부등식을 큰 쪽에서 내려 적었다: ${m[0]}`);
  return out;
}

/** 검사 이름 → 걸린 것. 빈 목록이면 지난 것이다. `info`는 막지 않는 보고(모자란 수)다. */
export function lessonFaults(
  course: string,
  lesson: string,
  ds: readonly Made[],
) {
  const info = highCourse(course);
  const faults: Record<string, string[]> = {
    범위: [],
    문항수: [],
    검산: [],
    변조: [],
    겹침: [],
    같은수: [],
    쏠림: [],
    표기: [],
    겹부등식: [],
    객관식: [],
    채점기준: [],
    오답추적: [],
    묶음: [],
  };
  const l = highLesson(lesson);
  if (l.scope !== "linked" && ds.length)
    faults.범위!.push(`${lesson} ${l.scope} 차시에 유형이 있다`);
  const seen = new Set<string>();
  const taken = new Taken();
  const same = new Map<string, string>();
  const bundles = new Map<string, { items: number; types: string[] }>();
  for (const { f, items } of ds) {
    const s = f.high.spec;
    const id = f.id;
    if (!items.length) faults.문항수!.push(`${id} 문항이 없다`);
    if (items.length > info.perType!)
      faults.문항수!.push(`${id} ${items.length} > ${info.perType}`);
    for (const d of items) {
      const r = verifyDraft(f, d);
      if (!r.valid) faults.검산!.push(`${id} ${r.errors}`);
      // 발문이 같아도 그림의 내용이 다르면 다른 문항이다(family.ts 의 중복 검사와 같은 열쇠).
      const t = stemWithFigure(
        normalizeTaskText(d.content),
        d.figureSpec,
        d.choiceFigureSpecs,
      );
      if (seen.has(t))
        faults.겹침!.push(`${id} 같은 발문: ${d.content.slice(0, 60)}`);
      seen.add(t);
      const note = [...f.high.notes.values()][items.indexOf(d)];
      const text = [
        d.content,
        d.answer,
        d.solution,
        JSON.stringify(d.rubric ?? ""),
        ...(note?.distractors ?? []),
      ].join("\n");
      faults.표기!.push(
        ...machine([d.content, d.answer].join("\n")).map((m) => `${id} ${m}`),
        ...machine(
          [
            d.solution,
            JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\"),
          ].join("\n"),
          true,
        ).map((m) => `${id} 해설 ${m}`),
      );
      const hit = /\$\{(?!\}_)|undefined|NaN|\[object/.exec(text);
      if (hit)
        faults.표기!.push(
          `${id} 치환되지 않은 틀: ${text.slice(Math.max(0, hit.index - 20), hit.index + 20)}`,
        );
      faults.겹부등식!.push(
        ...chainFaults([d.content, d.answer, d.solution].join("\n")).map(
          (m) => `${id} ${m}`,
        ),
      );
      for (const c of ((d.rubric as { criteria?: Crit[] } | undefined)
        ?.criteria ?? []) as Crit[]) {
        const alt = new Set(c.alternatives ?? []);
        const part = (c.scoring?.partial ?? []).map((p) => p.condition);
        for (const p of part)
          if (alt.has(p)) faults.채점기준!.push(`${id} 부분 점수 = 대안: ${p}`);
        for (const e of c.errors ?? [])
          if (alt.has(e) || part.includes(e) || e === c.expected)
            faults.채점기준!.push(
              `${id} 오류가 만점 · 대안 · 부분과 같다: ${e}`,
            );
        if (alt.has(c.expected))
          faults.채점기준!.push(`${id} 대안이 만점 줄과 같다: ${c.expected}`);
      }
    }
    // 인쇄본은 글이 다르면 계산 전에 거절한다. 변조는 저작본에서 수와 그림을 다시 읽어 판정한다.
    const original = createHighItemFamily(lesson, s);
    faults.변조!.push(...mutations(original, draftsOf(original)));
    // 발문의 꼴 열쇠(배수 · 부호 · 평행이동 · 좌우 뒤집기 · 이름)와 «같은 수» 열쇠가 차시 안에서 겹치지 않는다.
    const branches = new Map<string, number>();
    const answers = new Map<string, number>();
    for (const args of s.args) {
      const look = lookAt(s, args);
      if (!look) {
        faults.검산!.push(
          `${id} 조건을 다시 만들 수 없다: ${JSON.stringify(args)}`,
        );
        continue;
      }
      if (taken.has(look))
        faults.겹침!.push(`${id} 꼴이 같은 발문: ${look.stem.slice(0, 60)}`);
      taken.add(look);
      if (echoes(fitJosa(look.item.answer), look.stem))
        faults.표기!.push(
          `${id} 정답이 발문에 있다: ${look.stem.slice(0, 60)}`,
        );
      for (const k of sameKeys(s, args as unknown[])) {
        if (k.startsWith("!"))
          faults.같은수!.push(
            `${id} 실수가 아닌 조건: ${JSON.stringify(args)}`,
          );
        const other = same.get(k);
        if (other) faults.같은수!.push(`${id} · ${other} 같은 수: ${k}`);
        same.set(k, id);
      }
      branches.set(look.item.branch, (branches.get(look.item.branch) ?? 0) + 1);
      answers.set(look.answer, (answers.get(look.answer) ?? 0) + 1);
      const audit = s.more?.audit?.(...(args as never[]));
      if (audit) faults.오답추적!.push(`${id} ${audit}`);
      if (s.format === "객관식" && !realWrong(look.item))
        faults.객관식!.push(
          `${id} 이웃한 수로 채운 보기: ${JSON.stringify(args)}`,
        );
      if (s.bundle && s.more?.drop) {
        const dropped = answerKey(
          fitJosa(String(s.more.drop(...(args as never[])))),
        );
        if (dropped === look.answer)
          faults.묶음!.push(
            `${id} 더해지는 판단을 빼도 답이 같다: ${JSON.stringify(args)}`,
          );
      }
    }
    // 고를 때의 상한(`pickMore`)과 같은 분모 — 유형의 `more.count`.
    const n = s.more?.count ?? s.args.length;
    for (const [b, k] of branches)
      if (k > Math.floor(n / 2)) faults.쏠림!.push(`${id} 갈래 ${b} ${k}/${n}`);
    for (const [a, k] of answers)
      if (k > Math.max(1, Math.floor(n / 3)))
        faults.쏠림!.push(`${id} 같은 답 ${a} ${k}/${n}`);
    // 흔한 오류와 오답 설명은 유형이 스스로 따라가 본다(`more.audit`): 설명대로 계산한 값 = 보기, 오류대로 한
    // 결과 ≠ 정답, 대안의 결과 = 정답.
    if (s.format !== "단답형" && !s.more?.audit)
      faults.오답추적!.push(`${id} more.audit 이 없다`);
    if (s.format === "객관식") {
      for (const x of f.high.notes.values())
        if (new Set(x.distractors).size !== 4)
          faults.객관식!.push(`${id} 오답 설명이 넷이 아니다`);
      const marks = new Set(items.map((d) => d.answer.trim()));
      if (items.length >= 5 && marks.size < 3)
        faults.객관식!.push(`${id} 정답 번호가 ${[...marks].join("")}뿐이다`);
    }
    if (s.bundle) {
      const b = bundles.get(s.bundle) ?? { items: 0, types: [] };
      b.items += items.length;
      b.types.push(id);
      bundles.set(s.bundle, b);
      if (!s.more?.drop && b.types.length > 1)
        faults.묶음!.push(`${id} 묶음 «${s.bundle}»의 more.drop 이 없다`);
    }
  }
  for (const [name, b] of bundles)
    if (b.items > info.perBundle!)
      faults.묶음!.push(`묶음 «${name}» ${b.items} > ${info.perBundle}`);
  const total = ds.reduce((n, d) => n + d.items.length, 0);
  return {
    faults,
    info: {
      lesson,
      types: ds.length,
      items: total,
      short: ds
        .filter((d) => d.items.length < (d.f.high.spec.more?.count ?? 0))
        .map((d) => `${d.f.id} ${d.items.length}/${d.f.high.spec.more!.count}`),
      wanted: info.perLesson,
    },
  };
}

/** 등록한 유형이 있는 차시(과목의 차시 표 차례) */
export const authoredLessons = (course: string) =>
  courseLessonSpecs(course)
    .filter((l) => l.specs.length)
    .map((l) => l.lesson);

if (process.argv[1]?.endsWith("courseChecks.ts")) {
  const [course, ...lessons] = process.argv.slice(2);
  if (!course)
    throw Error("과목과 차시를 적는다: courseChecks.ts 공통수학2 HC20103");
  for (const lesson of lessons.length ? lessons : authoredLessons(course)) {
    const { faults, info } = lessonFaults(
      course,
      lesson,
      made(highLessonFamilies(course, lesson)),
    );
    const bad = Object.fromEntries(
      Object.entries(faults).filter(([, v]) => v.length),
    );
    console.log(JSON.stringify({ ...info, faults: bad }, null, 1));
    if (Object.keys(bad).length) process.exitCode = 1;
  }
}
