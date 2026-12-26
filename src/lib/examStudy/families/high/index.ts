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
import { c16, c17 } from "./common1/cuberoots";
import { indeterminateLessons } from "./common1/indeterminate";
import { matrixLessons } from "./common1/matrices";
import { systemLessons } from "./common1/systems";
import { c32, conditionLessons } from "./common1/conditions";
import { inequalityLessons } from "./common1/inequalities";
import { i27 } from "./common1/inequalities/i27";
import { fixPublished } from "./fixes";
import { x01 } from "./common1/x01";
import { x02 } from "./common1/x02";
import { x03 } from "./common1/x03";
import { x04 } from "./common1/x04";
import { x05 } from "./common1/x05";
import { x06 } from "./common1/x06";
import { x07 } from "./common1/x07";
import { x08 } from "./common1/x08";
import { x10 } from "./common1/x10";
import { x11 } from "./common1/x11";
import { x12 } from "./common1/x12";
import { x13 } from "./common1/x13";
import { x01 as e01 } from "./common1/equations/x01";
import { x02 as e02 } from "./common1/equations/x02";
import { x03 as e03 } from "./common1/equations/x03";
import { x204 } from "./common1/x204";
import { x205 } from "./common1/x205";
import { x06 as e06 } from "./common1/equations/x06";
import { x07 as r07 } from "./common1/roots/x07";
import { x08 as r08 } from "./common1/roots/x08";
import { x18 } from "./common1/x18";
import { x19 } from "./common1/systems/x19";
import { x20 } from "./common1/systems/x20";
import { x401 } from "./common1/matrices/x401";
import { xk01 } from "./common1/counting/xk01";
// 2026-12-25 마지막 공개 묶음(high-common1-x1-final-20261225.md): 차시마다 통과한 커밋의 차시 파일.
import { x09 } from "./common1/x09";
import { x09 as r09 } from "./common1/roots/x09";
import { x10 as r10 } from "./common1/roots/x10";
import { x11 as q11 } from "./common1/quadratics/x11";
import { x12 as q12 } from "./common1/quadratics/x12";
import { x13 as q13 } from "./common1/quadratics/x13";
import { x14 as c14 } from "./common1/cubics/x14";
import { x15 } from "./common1/x15";
import { x21 } from "./common1/systems/x21";
import { x223 } from "./common1/inequalities/x223";
import { x224 } from "./common1/inequalities/x224";
import { x25 } from "./common1/x25";
import { x228 } from "./common1/conditions/x228";
import { x229 } from "./common1/conditions/x229";
import { x230 } from "./common1/inequalities/x230";
import { x217 } from "./common1/cuberoots/x217";
import { xk02 } from "./common1/counting/xk02";
import { x303 } from "./common1/x303";
import { x304 } from "./common1/x304";
import { x402 } from "./common1/matrices/x402";
import { x03 as m03 } from "./common1/matrices/x03";
import { x04 as m04 } from "./common1/matrices/x04";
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
  sameKeys,
  Taken,
  widen,
  type Verdict,
} from "./more";
import type { HighExpansion, HighLessonSpecs, HighSpec, More } from "./spec";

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
  // 공개된 HC10228 은 제자리에 두고, 그 뒤에 더한 조건 차시(HC10229 · HC10231)는 공개된 부등식 차시 뒤에 둔다.
  ...conditionLessons.filter((l) => l.lesson === "HC10228"),
  ...inequalityLessons,
  ...conditionLessons.filter((l) => l.lesson !== "HC10228"),
  // 2026-12-24 밤 첫 공개(총괄 msg_db3da14a68cf): 앞 차시의 차례를 그대로 두려고 맨 뒤에 둔다. HC10216 은
  // 7992221cc, HC10222 는 e9fe9c04d 의 차시 파일이다. HC10217(c17)은 올리지 않는다.
  c16,
  ...indeterminateLessons,
  // 2026-12-25 첫 공개(마지막 공개 묶음 — high-common1-x1-final-20261225.md): 앞 차시의 차례를 그대로 두려고 맨 뒤에
  // 둔다. HC10217 은 e495ae402, HC10227 은 915dd045f, HC10232 는 0939538c3 의 차시 파일이다.
  c17,
  i27,
  c32,
];
/**
 * 확장 판. 차시마다 하나, 공개한 차시 파일과 따로 둔다. 이 차례대로 조건을 고른다. 각 차시 파일은 그 차시가 통과한
 * 커밋의 것을 그대로 옮겨 왔다(2026-12-24 통과 표 — `docs/planning/tracks/reports/high-common1-x1-ship-20261224.md`).
 */
export const HIGH_EXPANSIONS: readonly HighExpansion[] = [
  x01,
  x02,
  x03,
  x04,
  x05,
  x06,
  x07,
  x08,
  x10,
  x11,
  x12,
  x13,
  e01,
  e02,
  e03,
  x204,
  x205,
  e06,
  r07,
  r08,
  x18,
  x19,
  x20,
  xk01,
  x401,
  // 2026-12-25 마지막 공개 묶음: 얼린 앞 차시 뒤에 차시 차례로 둔다(얼린 조건은 고르기 전에 모두 겹침 열쇠에 든다).
  x09,
  r09,
  r10,
  q11,
  q12,
  q13,
  c14,
  x15,
  x21,
  x223,
  x224,
  x25,
  x228,
  xk02,
  x303,
  x304,
  x402,
  m03,
  m04,
  // 2026-12-26 늘린 판(총괄 msg_7fe050ace1b0): 얼린 앞 차시의 고르기를 바꾸지 않게 맨 뒤에 둔다.
  x230,
  x229,
  x217,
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

/**
 * 운영에 올린 확장 판 유형 하나의 얼린 값(`expansion.ts` · `publishedX1.json`, `adoption/pin-x1.ts`가 쓴다).
 * `args` 는 고른 조건 그대로, `marks` 는 고를 때 센 객관식 정답 번호의 수(뒤 유형의 정답 번호 고르기에 쓴다).
 */
export type ExpansionPin = {
  version: string;
  cases: readonly string[];
  args: readonly (readonly unknown[])[];
  marks: Readonly<Record<string, number>>;
};
export type ExpansionPins = {
  families: Readonly<Record<string, ExpansionPin>>;
  /**
   * 고르지 않고 쓸 조건(얼리기 전). 갈래마다 따로 고르고 검토를 지난 차시를 한 판에 모을 때(2026-12-25 마지막 공개
   * 묶음), 각 갈래가 고른 조건을 통과본 덤프에서 되찾아(`adoption/final-args.ts`) 여기 둔다 — 모으는 차례 · 겹침
   * 열쇠가 갈래와 달라도 검토한 문항이 그대로 나온다. 얼린 값(`families`)이 있으면 그것이 먼저다. 판 번호 · 글
   * 지문은 얼리지 않는다(`pin-x1.ts` 가 이것으로 만든 유형을 얼린다).
   */
  forced?: Readonly<Record<string, readonly (readonly unknown[])[]>>;
};
const NO_PINS: ExpansionPins = { families: {} };
const expanded = new WeakMap<ExpansionPins, readonly HighItemFamily[]>();
/** 고를 때 센 객관식 정답 번호의 수. 얼릴 때 `marks` 로 적는다. */
const pickedMarks = new WeakMap<HighItemFamily, Record<string, number>>();
export const expansionMarks = (f: HighItemFamily) => pickedMarks.get(f) ?? {};

/**
 * 확장 판(`more.ts`). 공개한 유형마다 `<키>~2`를, 새 구조(`extra`)는 제 키로 만든다.
 * 겹침을 막는 열쇠는 공개한 모든 차시의 발문에서 시작해 `HIGH_EXPANSIONS`의 차례대로 늘어난다. 앞 차시의
 * 확장 판은 뒤에 더한 차시의 영향을 받지 않는다.
 *
 * 얼린 유형(`pins`)은 고르지 않고 얼린 조건을 그대로 쓴다. 얼린 조건은 고르기 전에 모두 겹침 열쇠(`taken`)와
 * 그 차시의 «같은 수» 열쇠에 먼저 넣는다 — 앞의 유형을 고치거나 사이에 유형을 더해도 운영에 올린 문항이 밀리지
 * 않고, 새로 고르는 조건이 올린 문항과 겹치지 않는다. 얼린 유형의 판 번호 · 글 지문은 공개한 판처럼 얼린다
 * (`createHighItemFamily` 의 `frozen`). 앞 차시부터 차례로 얼리면 얼리기 전과 고르는 조건이 같다.
 * `upTo` 를 주면 그 차시까지만 만든다(`adoption/preflight.ts`).
 */
export function highExpansionFamilies(
  pins: ExpansionPins = NO_PINS,
  expansions: readonly HighExpansion[] = HIGH_EXPANSIONS,
  upTo?: string,
): readonly HighItemFamily[] {
  const whole = expansions === HIGH_EXPANSIONS && upTo === undefined;
  const cached = whole ? expanded.get(pins) : undefined;
  if (cached) return cached;
  const taken = publishedKeys();
  const out: HighItemFamily[] = [];
  /** 확장 판 유형 하나: 얼렸으면 그 값, 고를 때 쓰는 꼴(`pick`) */
  const plan = (x: HighExpansion) => {
    const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === x.lesson)?.specs;
    if (!specs) throw Error(`${x.lesson} 공개한 차시가 없습니다.`);
    /** 얼린 조건 가운데 JSON 으로 적을 수 없던 값(`More.revive`)을 되살린다. */
    const revived = (
      pin: ExpansionPin | undefined,
      m: { revive?: (...a: never[]) => readonly unknown[] } | undefined,
    ) =>
      pin && m?.revive
        ? {
            ...pin,
            args: pin.args.map((a) =>
              (m.revive as (...a: readonly unknown[]) => readonly unknown[])(
                ...a,
              ),
            ),
          }
        : pin;
    const wide = specs.flatMap((s) => {
      const m = x.more[s.key];
      if (!m || m.count === 0) return [];
      const spec = widen(s, m);
      const pick = m.pickAs
        ? widen(s, { ...m, ...m.pickAs } as typeof m)
        : spec;
      const id = highFamilyId(x.lesson, spec);
      return [
        {
          id,
          spec,
          pick,
          published: s,
          count: m.count,
          pin: revived(pins.families[id], m),
        },
      ];
    });
    const own = (s: HighSpec) => {
      const old = s.more?.pickAs?.make;
      const pick: HighSpec = old ? { ...s, make: old as HighSpec["make"] } : s;
      const id = highFamilyId(x.lesson, s);
      return {
        id,
        spec: s,
        pick,
        count: s.more?.count ?? 0,
        pin: revived(pins.families[id], s.more),
      };
    };
    const fresh = x.extra.map(own);
    // 둘째 회차의 새 유형(`second`). `late`(HC10403 · 0da39d001)도 같은 차례 — 앞 회차를 모두 고른 뒤에 고른다.
    const second = [...(x.second ?? []), ...(x.late ?? [])].map(own);
    return { specs, wide, fresh, second };
  };
  const until =
    upTo === undefined
      ? expansions.length
      : expansions.findIndex((x) => x.lesson === upTo) + 1;
  if (until === 0) throw Error(`${upTo} 확장 판이 없는 차시입니다.`);
  const plans = expansions.slice(0, until).map((x) => ({ x, ...plan(x) }));
  const used = new Set<string>();
  const look = (
    lesson: string,
    p: { id: string; pick: HighSpec; pin?: ExpansionPin },
  ) =>
    p.pin!.args.map((a) => {
      const l = lookAt(p.pick, a);
      if (!l)
        throw Error(`${p.id} 얼린 조건을 다시 만들 수 없습니다(${lesson}).`);
      return l;
    });
  /** 고르지 않고 쓸 조건(`ExpansionPins.forced`). 얼린 유형이면 없다. JSON 으로 적은 값은 `More.revive` 로 되살린다. */
  const forcedOf = (
    p: { id: string; spec: HighSpec; pin?: ExpansionPin },
    m: More<never> | undefined,
  ) => {
    const list = p.pin ? undefined : pins.forced?.[p.id];
    if (!list) return undefined;
    const back = m?.revive as
      ((...a: readonly unknown[]) => readonly unknown[]) | undefined;
    return list.map((a) => [...(back ? back(...a) : a)]);
  };
  // 얼린 조건과 고르지 않고 쓸 조건은 어느 유형도 고르기 전에 넣는다.
  for (const { x, wide, fresh, second } of plans)
    for (const p of [...wide, ...fresh, ...second]) {
      if (p.pin) {
        used.add(p.id);
        for (const l of look(x.lesson, p)) taken.add(l);
      }
      // 늘린 판(`~2`)의 `spec.more` 도 그 유형의 `More` 다(`widen`).
      const forced = forcedOf(p, p.spec.more as More<never> | undefined);
      if (forced)
        for (const a of forced) {
          const l = lookAt(p.pick, a);
          if (!l)
            throw Error(
              `${p.id} 고르지 않고 쓸 조건을 다시 만들 수 없습니다(${x.lesson}).`,
            );
          taken.add(l);
        }
    }
  for (const {
    x,
    specs,
    wide: wides,
    fresh: firsts,
    second: seconds,
  } of plans) {
    const { lesson, more, same } = x;
    // 차시 안의 확장 객관식 정답 번호를 함께 세어 고르게 한다.
    const places = new Map<string, number>();
    for (const key of Object.keys(more))
      if (!specs.some((s) => s.key === key))
        throw Error(`${lesson} 공개한 유형에 없는 키: ${key}`);
    // «같은 수» 열쇠를 쓰는 차시(HC10104부터)는 공개한 모든 문항의 열쇠에서 시작한다.
    const lessonSame = same ? publishedSame(lesson) : undefined;
    if (lessonSame)
      for (const p of [...wides, ...firsts, ...seconds])
        if (p.pin)
          for (const a of p.pin.args)
            for (const k of sameKeys(p.pick, a)) lessonSame.add(k);
    /** 얼린 유형은 얼린 조건으로, 아니면 고른다. 고를 때 센 정답 번호를 남긴다. */
    const make = (
      p: {
        id: string;
        spec: HighSpec;
        pick: HighSpec;
        count: number;
        pin?: ExpansionPin;
      },
      choose: () => unknown[][],
      base?: string,
    ) => {
      const before = new Map(places);
      let args: unknown[][];
      if (p.pin) {
        // 올린 유형의 문항 수는 바꾸지 않는다. 더 늘리려면 새 유형으로 더한다(새 묶음이 된다).
        if (p.count !== p.pin.args.length)
          throw Error(
            `${p.id} 얼린 유형의 문항 수(count ${p.count})가 얼린 조건 수(${p.pin.args.length})와 다르다`,
          );
        args = p.pin.args.map((a) => [...a]);
        for (const [k, n] of Object.entries(p.pin.marks))
          places.set(k, (places.get(k) ?? 0) + n);
      } else {
        const forced = forcedOf(p, p.spec.more as More<never> | undefined);
        if (forced) {
          // 고르지 않는다. 고를 때처럼 객관식 정답 번호를 세어 둔다(얼릴 때 `marks` 로 적힌다).
          args = forced;
          for (const a of forced) {
            const v = passes(lesson, p.pick, a);
            if (v && v.mark) places.set(v.mark, (places.get(v.mark) ?? 0) + 1);
          }
        } else args = choose();
      }
      const f = createHighItemFamily(
        lesson,
        { ...p.spec, args },
        base,
        p.pin ?? false,
      );
      const marks: Record<string, number> = {};
      for (const [k, n] of places)
        if (n !== (before.get(k) ?? 0)) marks[k] = n - (before.get(k) ?? 0);
      pickedMarks.set(f, marks);
      out.push(f);
    };
    const widened = () => {
      for (const p of wides)
        make(
          p,
          () =>
            pickMore(
              p.pick,
              p.published.args,
              taken,
              (a) => passes(lesson, p.pick, a),
              places,
              (a) => passes(lesson, p.published, a),
              lessonSame,
            ),
          highFamilyId(lesson, p.published),
        );
    };
    const fresh = (freshes: typeof firsts = firsts) => {
      for (const p of freshes) {
        if (p.spec.args.length || !p.spec.more)
          throw Error(`${p.spec.key} 새 구조는 more로만 조건을 고릅니다.`);
        make(p, () =>
          pickMore(
            p.pick,
            [],
            taken,
            (a) => passes(lesson, p.pick, a),
            places,
            undefined,
            lessonSame,
          ),
        );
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
    if (seconds.length) fresh(seconds);
  }
  // 만든 차시의 얼린 유형이 하나라도 안 쓰였으면 그 유형을 코드에서 지운 것이다(ID 에 차시 번호가 든다).
  const codes = plans.map((p) => `-${p.x.lesson.slice(3)}-`);
  const lost = Object.keys(pins.families).filter(
    (id) => !used.has(id) && codes.some((c) => id.includes(c)),
  );
  if (lost.length)
    throw Error(
      `얼린 유형이 코드에 없다(지우거나 count 0 으로 바꾸지 않는다): ${lost.slice(0, 5).join(", ")}`,
    );
  if (whole) expanded.set(pins, out);
  return out;
}
