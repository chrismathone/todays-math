/**
 * 마지막 공개 묶음(2026-12-25)의 «고르지 않고 쓸 조건»을 통과본 덤프에서 되찾는다. DB 를 부르지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/final-args.ts --dumps <round 폴더> [--write]
 *
 * 차시마다 검토를 지난 커밋이 서로 다른 갈래에 있었다. 갈래마다 등록한 차시 · 공개한 차시 목록이 달라서, 한 판에 모아
 * 다시 고르면 겹침 열쇠(`Taken`)와 고르는 차례가 갈래와 달라 다른 조건이 뽑힌다(HC10304 는 아예 모자랐다).
 * 그래서 고르지 않고, 통과본 덤프의 문항마다 그 문항을 내는 조건을 그 유형의 후보(`more.each()`)에서 찾는다.
 *   - 후보마다 풀이 함수로 만든 «조건값»(`{ form, slots }` — 한 유형 안에서 하나뿐)이 덤프 행의 것과 같은 것
 *   - 조건값이 같은 후보가 여럿이면(보기 자리를 정하는 인자 등) 그 자리에서 만든 발문 · 정답이 덤프와 같은 것
 * 덤프의 차례가 곧 그 유형의 조건 차례다(객관식 보기의 배열이 차례에 따라 정해지므로 발문까지 견주어 확인한다).
 * 찾은 것을 `src/lib/examStudy/families/high/x1FinalArgs.json` 에 적는다(`--write`). 얼린 유형(`publishedX1.json`)은
 * 건드리지 않는다 — 그 유형은 얼린 조건으로 만든다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  HIGH_EXPANSIONS,
  HIGH_LESSON_SPECS,
} from "@/lib/examStudy/families/high";
import {
  createHighItemFamily,
  highFamilyId,
} from "@/lib/examStudy/families/high/family";
import { widen } from "@/lib/examStudy/families/high/more";
import type { HighSpec, More } from "@/lib/examStudy/families/high/spec";
import { X1_PINS } from "@/lib/examStudy/families/high/expansion";
import { stableStringify } from "@/lib/examStudy/identity";
import { FINAL_PASSED } from "./against-dumps";

const OUT = "src/lib/examStudy/families/high/x1FinalArgs.json";
type Row = {
  externalId: string;
  content: string;
  answer: string;
  metadata: {
    details?: { generation?: { familyId?: string; parameters?: unknown } };
  };
};
const arg = (name: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? undefined : process.argv[i + 1];
};

type Type = {
  lesson: string;
  id: string;
  spec: HighSpec;
  base?: string;
  more: More<never>;
};

/** 한 차시의 확장 유형(공개한 유형을 늘린 것 · 새 구조 · 둘째 회차 · 뒤에 고르는 것) */
function typesOf(lesson: string): Type[] {
  const x = HIGH_EXPANSIONS.find((e) => e.lesson === lesson);
  const specs = HIGH_LESSON_SPECS.find((l) => l.lesson === lesson)?.specs;
  if (!x || !specs)
    throw new Error(`${lesson}: 확장 판 또는 공개한 차시가 없다`);
  const wide = specs.flatMap((s): Type[] => {
    const m = x.more[s.key];
    if (!m || m.count === 0) return [];
    const spec = widen(s, m);
    return [
      {
        lesson,
        id: highFamilyId(lesson, spec),
        spec,
        base: highFamilyId(lesson, s),
        more: m,
      },
    ];
  });
  const own = [...x.extra, ...(x.second ?? []), ...(x.late ?? [])].map(
    (s): Type => ({
      lesson,
      id: highFamilyId(lesson, s),
      spec: s,
      more: s.more as More<never>,
    }),
  );
  return [...wide, ...own];
}

const keyOf = (form: number | undefined, slots: readonly unknown[]) =>
  stableStringify({ form: form ?? 0, slots: slots.map(String) });

function resolve(t: Type, rows: readonly Row[]) {
  const byKey = new Map<string, unknown[][]>();
  for (const a of t.more.each()) {
    const list = [...(a as readonly unknown[])];
    try {
      const item = t.spec.make(...list);
      const k = keyOf(item.form, item.slots);
      byKey.set(k, [...(byKey.get(k) ?? []), list]);
    } catch {
      // 풀이 함수가 던지는 후보는 고를 때도 버린다.
    }
  }
  const wants = rows.map((r) =>
    stableStringify(r.metadata.details!.generation!.parameters),
  );
  // 혼자서도 유형을 만들 수 없는 후보(보기 넷을 못 채우는 것 등)는 뺀다 — 고를 때도 `passes` 가 버린다.
  const builds = (a: unknown[]) => {
    try {
      createHighItemFamily(t.lesson, { ...t.spec, args: [a] }, t.base);
      return true;
    } catch {
      return false;
    }
  };
  const options = wants.map((k) => {
    const all = byKey.get(k) ?? [];
    return all.length > 1 ? all.filter(builds) : all;
  });
  const missing = wants.filter((_, i) => !options[i]!.length);
  if (missing.length)
    return {
      ok: false as const,
      why: `후보에 없는 조건값 ${missing.length}: ${missing.slice(0, 2).join(" · ")}`,
    };
  // 유형은 문항을 조건값 차례로 늘어놓으므로 덤프의 차례는 조건의 차례가 아니다. 객관식 보기의 배열은 조건의 자리
  // (`args` 의 몇 번째)로 정해진다. 그래서 덤프 행 j 를 자리 i 에 두었을 때 발문 · 정답이 같은지(ok[j][i])를 모두 재고
  // (행을 한 칸씩 돌린 n 판을 만든다), 행마다 자리 하나씩 겹치지 않게 짝짓는다.
  const n = rows.length;
  const pick = options.map(() => 0);
  const rounds = Math.max(1, ...options.map((o) => o.length)) + 1;
  for (let round = 0; round < rounds; round++) {
    const ok = rows.map(() => new Array<boolean>(n).fill(false));
    for (let k = 0; k < n; k++) {
      const order = Array.from({ length: n }, (_, i) => (i - k + n) % n); // 자리 i 에 둘 행
      let f: ReturnType<typeof createHighItemFamily>;
      try {
        f = createHighItemFamily(
          t.lesson,
          { ...t.spec, args: order.map((j) => options[j]![pick[j]!]!) },
          t.base,
        );
      } catch (e) {
        return {
          ok: false as const,
          why: `만들 수 없다: ${e instanceof Error ? e.message : e}`,
        };
      }
      const made = new Map<string, { content: string; answer: string }>();
      for (let i = 0; i < n; i++) {
        const d = f.generate(i, 0);
        made.set(stableStringify(d.parameters), d);
      }
      order.forEach((j, i) => {
        const d = made.get(wants[j]!);
        ok[j]![i] =
          !!d && d.content === rows[j]!.content && d.answer === rows[j]!.answer;
      });
    }
    // 짝짓기(늘림 길)
    const at = new Array<number>(n).fill(-1); // 자리 → 행
    const tryRow = (j: number, seen: boolean[]): boolean => {
      for (let i = 0; i < n; i++)
        if (ok[j]![i] && !seen[i]) {
          seen[i] = true;
          if (at[i]! < 0 || tryRow(at[i]!, seen)) {
            at[i] = j;
            return true;
          }
        }
      return false;
    };
    const lost = rows.flatMap((_, j) =>
      tryRow(j, new Array<boolean>(n).fill(false)) ? [] : [j],
    );
    if (!lost.length)
      return { ok: true as const, args: at.map((j) => options[j]![pick[j]!]!) };
    // 어느 자리에도 맞지 않는 행은 같은 조건값의 다른 후보로 바꾸어 본다.
    let moved = false;
    for (const j of lost)
      if (pick[j]! + 1 < options[j]!.length) {
        pick[j]!++;
        moved = true;
      }
    if (!moved)
      return {
        ok: false as const,
        why: `어느 자리에서도 발문 · 정답이 덤프와 같지 않은 행 ${lost.length}(${lost.slice(0, 5).join(", ")})`,
      };
  }
  return { ok: false as const, why: "후보를 다 견주지 못했다" };
}

async function main() {
  const dumps = arg("dumps");
  if (!dumps) throw new Error("--dumps <round 폴더>");
  const only = arg("only")?.split(",");
  const out: Record<string, unknown[][]> = {};
  const problems: string[] = [];
  for (const p of FINAL_PASSED) {
    if (only && !only.includes(p.lesson)) continue;
    const rows = (
      JSON.parse(
        readFileSync(path.join(dumps, p.dump, `${p.lesson}.json`), "utf8"),
      ) as { rows: Row[] }
    ).rows;
    const byFamily = new Map<string, Row[]>();
    for (const r of rows) {
      const id = r.metadata.details?.generation?.familyId;
      if (!id) throw new Error(`생성 정보가 없다: ${r.externalId}`);
      byFamily.set(id, [...(byFamily.get(id) ?? []), r]);
    }
    const types = typesOf(p.lesson);
    const known = new Set(types.map((t) => t.id));
    let forced = 0;
    let pinned = 0;
    for (const t of types) {
      const mine = byFamily.get(t.id) ?? [];
      if (X1_PINS.families[t.id]) {
        pinned++;
        continue;
      }
      if (!mine.length) {
        problems.push(`${p.lesson} ${t.id}: 덤프에 없는 유형(코드에는 있다)`);
        continue;
      }
      const r = resolve(t, mine);
      if (!r.ok) {
        problems.push(`${p.lesson} ${t.id}: ${r.why}`);
        continue;
      }
      // 조건은 JSON 으로 적는다(함수는 null — `More.revive` 가 되살린다).
      out[t.id] = JSON.parse(JSON.stringify(r.args)) as unknown[][];
      forced += mine.length;
    }
    // 공개한 판의 행(늘린 판이 아닌 유형)은 덤프에 없다. 덤프에만 있는 유형은 알린다.
    const strangers = [...byFamily.keys()].filter((id) => !known.has(id));
    for (const id of strangers)
      problems.push(
        `${p.lesson} ${id}: 덤프에만 있는 유형(${byFamily.get(id)!.length}행)`,
      );
    console.log(
      `${p.lesson} 덤프 ${rows.length} · 되찾음 ${forced} · 얼린 유형 ${pinned}`,
    );
  }
  for (const m of problems) console.log(`✖ ${m}`);
  if (process.argv.includes("--write")) {
    const prev = JSON.parse(readFileSync(OUT, "utf8")) as {
      families: Record<string, unknown[][]>;
    };
    const families = Object.fromEntries(
      Object.entries({ ...(only ? prev.families : {}), ...out }).sort(
        ([a], [b]) => (a < b ? -1 : 1),
      ),
    );
    const note =
      "마지막 공개 묶음(2026-12-25)의 «고르지 않고 쓸 조건» — 통과본 덤프에서 되찾았다(scripts/qa/high-items/adoption/final-args.ts). 얼린 뒤(pin-x1.ts)에는 publishedX1.json 이 먼저다.";
    const body = Object.entries(families)
      .map(([id, v]) => `  ${JSON.stringify(id)}: ${JSON.stringify(v)}`)
      .join(",\n");
    writeFileSync(
      OUT,
      `{\n "note": ${JSON.stringify(note)},\n "families": {\n${body}\n }\n}\n`,
    );
    console.log(`적음 ${Object.keys(families).length}유형`);
  }
  if (problems.length) process.exitCode = 1;
}
if (process.argv[1]?.endsWith("adoption/final-args.ts"))
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? (e.stack ?? e.message) : e);
    process.exitCode = 1;
  });
