/**
 * 확장 판 한 차시만 고른다(앞 차시의 확장 판은 만들지 않는다 — 공개한 모든 발문과만 견준다). 저작 중에 빨리 돌려 보는
 * 도구이다. 결과의 칸마다의 수는 `expansion-dump.ts`와 같아야 한다(앞 차시의 확장 판과 겹치는 발문이 없을 때).
 *   npx tsx --conditions=react-server scripts/qa/high-items/expansion-lesson.ts <차시코드> [출력 파일] [--why <유형 key>]
 *
 * `--why <key,key,…>`: 그 유형의 후보가 고르기에서 떨어진 까닭(test · audit · 같은 수 · 겹침 · 정답이 발문에 있음 · 오답 ·
 * 검산)을 센다.
 */
import { writeFileSync } from "node:fs";
import {
  HIGH_EXPANSIONS,
  HIGH_LESSON_SPECS,
  choiceTwin,
  publishedKeys,
  publishedSame,
} from "@/lib/examStudy/families/high";
import { createHighItemFamily, highFamilyId, type HighItemFamily } from "@/lib/examStudy/families/high/family";
import {
  echoes,
  lookAt,
  machine,
  pickMore,
  realWrong,
  sameKeys,
  widen,
  type Verdict,
} from "@/lib/examStudy/families/high/more";
import { fitJosa, type HighSpec } from "@/lib/examStudy/families/high/spec";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { serializeNativeSolution } from "@/contracts/nativeDescriptive.contract";

const lesson = process.argv[2];
const out = process.argv[3] && !process.argv[3].startsWith("--") ? process.argv[3] : undefined;
const whyAt = process.argv.indexOf("--why");
const why = whyAt > 0 ? process.argv[whyAt + 1] : undefined;
const x = HIGH_EXPANSIONS.find((e) => e.lesson === lesson);
if (!x) throw Error(`확장 판이 없는 차시: ${lesson}`);
const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === lesson)!.specs;

const passes = (s: HighSpec, args: readonly unknown[]): Verdict => {
  try {
    const f = createHighItemFamily(lesson, { ...s, args: [args] });
    const d = f.generate(0, 0);
    const stored = d.rubric ? serializeNativeSolution(d.solution, d.rubric) : d.solution;
    const ok =
      stored.length <= 10_000 &&
      verifyDraft(f, d).valid &&
      !machine([d.content, d.answer].join("\n")).length &&
      !machine([d.solution, JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\")].join("\n"), true).length;
    if (!ok) return false;
    if (s.format !== "객관식") return { mark: "", twin: "" };
    return { mark: d.answer, twin: choiceTwin(d) };
  } catch {
    return false;
  }
};
const reason = (s: HighSpec, args: readonly unknown[]): string => {
  try {
    const f = createHighItemFamily(lesson, { ...s, args: [args] });
    const d = f.generate(0, 0);
    const v = verifyDraft(f, d);
    if (!v.valid) return `검산 ${JSON.stringify(v.errors ?? v).slice(0, 160)}`;
    const m = [
      ...machine([d.content, d.answer].join("\n")),
      ...machine([d.solution, JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\")].join("\n"), true),
    ];
    if (m.length) return `표기 ${m.join(",")}`;
    return "지남";
  } catch (e) {
    return `던짐 ${String(e).slice(0, 160)}`;
  }
};

const taken = publishedKeys();
const places = new Map<string, number>();
const same = x.same ? publishedSame(lesson) : undefined;
const fams: HighItemFamily[] = [];
const short: string[] = [];
const run = (s: HighSpec, prior: readonly (readonly unknown[])[], pub?: HighSpec) => {
  if (why?.split(",").includes(s.key.replace(/~2$/, ""))) {
    const tally = new Map<string, number>();
    const samples: string[] = [];
    for (const a of s.more!.each()) {
      const list = [...(a as unknown[])];
      const t = s.more!.test?.(...(list as never[]));
      const au = !t && s.more!.audit?.(...(list as never[]));
      const keys = sameKeys(s, list);
      const look = !t && !au ? lookAt(s, list) : undefined;
      const k = t
        ? `test:${t}`
        : au
          ? `audit:${au}`
          : keys.some((v) => v.startsWith("!"))
            ? "실수 아님"
            : same && keys.some((v) => same.has(v))
              ? "같은 수"
              : !look
                ? `만들기 실패 ${reason(s, list)}`
                : taken.has(look)
                  ? "발문 겹침"
                  : echoes(fitJosa(look.item.answer), look.stem)
                    ? "정답이 발문에"
                    : s.format === "객관식" && !realWrong(look.item)
                      ? "오답 모자람"
                      : !passes(s, list)
                        ? reason(s, list)
                        : "고를 수 있음";
      const head = k.split(" ")[0];
      tally.set(head, (tally.get(head) ?? 0) + 1);
      if (samples.length < 12 && !k.startsWith("test")) samples.push(`${JSON.stringify(list)} ${k}`);
    }
    console.log(s.key, Object.fromEntries(tally));
    console.log(samples.join("\n"));
  }
  for (let n = s.more!.count; n > 0; n--) {
    const snap = taken.clone();
    const seats = new Map(places);
    const keys = same && new Set(same);
    try {
      const t = { ...s, more: { ...s.more!, count: n } } as HighSpec;
      const got = pickMore(t, prior, taken, (a) => passes(s, a), places, pub && ((a) => passes(pub, a)), same);
      if (n < s.more!.count) short.push(`${s.key} ${n}/${s.more!.count}`);
      return got;
    } catch {
      for (const [k, v] of seats) places.set(k, v);
      if (same && keys) {
        same.clear();
        for (const k of keys) same.add(k);
      }
      Object.assign(taken, snap);
    }
  }
  short.push(`${s.key} 0/${s.more!.count}`);
  return [];
};
const fresh = () => {
  for (const s of x.extra) {
    const args = run(s, []);
    if (args.length) fams.push(createHighItemFamily(lesson, { ...s, args }));
  }
};
const widened = () => {
  for (const s of specs) {
    const m = x.more[s.key];
    if (!m || m.count === 0) continue;
    const wide = widen(s, m);
    const args = run(wide, s.args, s);
    if (args.length) fams.push(createHighItemFamily(lesson, { ...wide, args }, highFamilyId(lesson, s)));
  }
};
if (same) {
  fresh();
  widened();
} else {
  widened();
  fresh();
}
const cells = new Map<string, number>();
const add = (k: string, v: number) => cells.set(k, (cells.get(k) ?? 0) + v);
for (const s of specs) add(`${s.difficulty} ${s.format}`, s.args.length);
const D = ["기본", "응용", "심화하", "심화중", "심화상"];
const F = ["객관식", "단답형", "서술형"];
fams.sort(
  (a, b) =>
    D.indexOf(a.high.spec.difficulty) - D.indexOf(b.high.spec.difficulty) ||
    F.indexOf(a.high.spec.format) - F.indexOf(b.high.spec.format) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
);
const lines: string[] = [];
let at = 1;
for (const f of fams) {
  const n = f.high.spec.args.length;
  add(`${f.difficulties[0]} ${f.formats[0]}`, n);
  lines.push(`\n######## ${at}-${at + n - 1} ${f.id} (${f.difficulties[0]} ${f.formats[0]}) ${n}문항`);
  for (let v = 0; v < n; v++, at++) {
    const d = f.generate(0, v);
    lines.push(`\n--- #${at} (${v + 1}) ${JSON.stringify(f.high.spec.args[v])}`);
    lines.push(d.content, `정답: ${d.answer}`, d.solution);
    if (d.rubric) lines.push(JSON.stringify(d.rubric, null, 1));
    const note = [...f.high.notes.values()][v];
    if (note?.distractors?.length) lines.push(`오답: ${note.distractors.join(" | ")}`);
  }
}
const total = [...cells.values()].reduce((a, b) => a + b, 0);
const head = [
  `${lesson} 합 ${total} (늘린 것 ${at - 1})`,
  ...D.map((d) => `${d}: ${F.map((f) => cells.get(`${d} ${f}`) ?? 0).join(" · ")}`),
  ...(short.length ? ["모자란 유형:", ...short] : []),
];
console.log(head.join("\n"));
if (out) writeFileSync(out, [...head, ...lines].join("\n"));
