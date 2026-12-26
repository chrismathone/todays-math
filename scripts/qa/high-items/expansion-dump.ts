/**
 * 확장 판 한 차시의 문항을 읽기 좋게 적고, 칸마다의 수와 유형마다 고를 수 있는 수를 센다. DB를 부르지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/expansion-dump.ts <차시코드> [출력 파일] [--probe]
 *
 * `--probe`: `more.count`가 모자라 고르기가 멈추는 유형을 찾는다. 그 유형만 고를 수 있는 만큼으로 줄여
 * 이어 가며, 줄인 유형과 고른 수를 알린다(저작 파일은 고치지 않는다).
 */
import { writeFileSync } from "node:fs";
import {
  HIGH_EXPANSIONS,
  HIGH_LESSON_SPECS,
  highItemFamilies,
  publishedKeys,
  publishedSame,
} from "@/lib/examStudy/families/high";
import {
  createHighItemFamily,
  highFamilyId,
  type HighItemFamily,
} from "@/lib/examStudy/families/high/family";
import { pickMore, widen, type Verdict } from "@/lib/examStudy/families/high/more";
import { verifyDraft } from "@/lib/examStudy/evidence";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";

const lesson = process.argv[2];
const out = process.argv[3] && !process.argv[3].startsWith("--") ? process.argv[3] : undefined;
const probe = process.argv.includes("--probe");
if (!lesson) throw Error("차시코드를 적는다");

/** index.ts 의 passes 와 같은 판정(객관식 정답 번호까지) */
async function main() {
  const { choiceTwin } = await import("@/lib/examStudy/families/high");
  const { machine } = await import("@/lib/examStudy/families/high/more");
  const { serializeNativeSolution } = await import("@/contracts/nativeDescriptive.contract");
  const passes = (l: string, s: HighSpec, args: readonly unknown[]): Verdict => {
    try {
      const f = createHighItemFamily(l, { ...s, args: [args] });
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
  let taken = publishedKeys();
  const lines: string[] = [];
  const cells = new Map<string, number>();
  const short: string[] = [];
  const add = (k: string, v: number) => cells.set(k, (cells.get(k) ?? 0) + v);
  for (const f of highItemFamilies())
    if (f.high.lesson === lesson) add(`${f.difficulties[0]} ${f.formats[0]}`, f.high.spec.args.length);
  for (const x of HIGH_EXPANSIONS) {
    const places = new Map<string, number>();
    const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === x.lesson)!.specs;
    // index.ts 와 같게: «같은 수» 열쇠를 쓰는 차시는 공개 문항의 열쇠에서 시작하고 새 구조를 먼저 고른다.
    const same = x.same ? publishedSame(x.lesson) : undefined;
    const run = (s: HighSpec, prior: readonly (readonly unknown[])[], judge: (a: readonly unknown[]) => Verdict, pub?: (a: readonly unknown[]) => Verdict) => {
      // 수를 줄이면 갈래 · 답의 상한도 줄어 고르는 것이 달라진다. 지나는 수를 아래로 찾는다.
      for (let n = s.more!.count; n > 0; n--) {
        const snap = taken.clone();
        const seats = new Map(places);
        const keys = same && new Set(same);
        try {
          const t = { ...s, more: { ...s.more!, count: n } } as HighSpec;
          const got = pickMore(t, prior, taken, judge, places, pub, same);
          if (n < s.more!.count) short.push(`${x.lesson} ${s.key} ${n}/${s.more!.count}`);
          return got;
        } catch (e) {
          if (!probe || !/모자랍니다/.test(String(e))) throw e;
          if (n === s.more!.count) console.error(String((e as Error).message));
          taken = snap;
          places.clear();
          for (const [k, v] of seats) places.set(k, v);
          if (same && keys) {
            same.clear();
            for (const k of keys) same.add(k);
          }
        }
      }
      short.push(`${x.lesson} ${s.key} 0/${s.more!.count}`);
      return [];
    };
    const fams: HighItemFamily[] = [];
    const widened = () => {
      for (const s of specs) {
        const m = x.more[s.key];
        if (!m || m.count === 0) continue;
        const wide = widen(s, m);
        // index.ts 와 같게: 고를 때만 `More.pickAs`(고치기 전의 판)로 정답 번호를 센다.
        const pick = m.pickAs ? widen(s, { ...m, ...m.pickAs } as typeof m) : wide;
        const args = run(pick, s.args, (a) => passes(x.lesson, pick, a), (a) => passes(x.lesson, s, a));
        if (args.length) fams.push(createHighItemFamily(x.lesson, { ...wide, args }, highFamilyId(x.lesson, s)));
      }
    };
    const fresh = (list: readonly HighSpec[] = x.extra) => {
      for (const s of list) {
        const old = s.more?.pickAs?.make;
        const pick: HighSpec = old ? { ...s, make: old as HighSpec["make"] } : s;
        const args = run(pick, [], (a) => passes(x.lesson, pick, a));
        if (args.length) fams.push(createHighItemFamily(x.lesson, { ...s, args }));
      }
    };
    if (same) {
      fresh();
      widened();
    } else {
      widened();
      fresh();
    }
    // index.ts 와 같게: 둘째 회차의 새 유형은 앞 회차를 모두 고른 뒤에 고른다.
    if (x.second?.length) fresh(x.second);
    if (x.lesson !== lesson) continue;
    // 검토자의 번호와 같게 난이도 → 형식 → 유형 id 차례로 이어 센다.
    const D = ["기본", "응용", "심화하", "심화중", "심화상"];
    const F = ["객관식", "단답형", "서술형"];
    fams.sort(
      (a, b) =>
        D.indexOf(a.high.spec.difficulty) - D.indexOf(b.high.spec.difficulty) ||
        F.indexOf(a.high.spec.format) - F.indexOf(b.high.spec.format) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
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
  }
  const total = [...cells.values()].reduce((a, b) => a + b, 0);
  const head = [
    `${lesson} 합 ${total}`,
    ...[...cells].sort().map(([k, v]) => `${k}: ${v}`),
    ...(short.length ? ["모자란 유형:", ...short] : []),
  ];
  console.log(head.join("\n"));
  if (out) writeFileSync(out, [...head, ...lines].join("\n"));
}
main();
