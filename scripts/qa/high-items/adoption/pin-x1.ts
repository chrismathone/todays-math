/**
 * 늘린 판(x1)에서 운영에 올릴 차시를 얼린다(`src/lib/examStudy/families/high/publishedX1.json`). DB 를 부르지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/pin-x1.ts --lessons HC10104,HC10105 [--write]
 *
 * 차례: `build.ts --edition x1 --write`(명부) → 이 명령(`--write`) → `build.ts --edition x1 --offline`(같음 확인)
 * → `run.ts write --edition x1 --batches <그 차시의 묶음>` …. 이미 얼린 묶음 · 유형은 고치지 않는다.
 *
 * 얼리는 것: 그 차시의 묶음마다 든 유형(`batches`), 유형마다 판 번호 · 문항별 글 지문 · 고른 조건 · 고를 때 센 정답
 * 번호의 수(`families`). 얼린 뒤에는 앞의 유형을 고치거나 같은 차시에 유형을 더해도 올린 문항의 외부 ID 와 행 지문이
 * 그대로다 — 더한 유형은 새 묶음(`HC10104-2/객관식`)이 된다. 올린 유형의 글을 고치면 그 문항만 새 외부 ID 를 받는다
 * (공개한 판과 같다).
 *
 * 얼리기 전에 지금 코드로 명부를 다시 만들어 저장된 명부와 같은지 보고, 얼린 값으로 다시 만들어 얼린 묶음의 행이
 * 외부 ID 와 행 지문까지 같은지 본다. 앞 차시부터 차례로 얼리면 명부 전체가 그대로다. 앞 차시를 두고 뒤 차시를
 * 먼저 얼리면 앞 차시의 아직 올리지 않은 조건이 바뀔 수 있다(올린 문항과 겹치지 않게 고르므로) — 그 묶음을 알린다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  expansionMarks,
  HIGH_EXPANSIONS,
  highExpansionFamilies,
} from "@/lib/examStudy/families/high";
import { EXPANSION_SUFFIX } from "@/lib/examStudy/families/high/more";
import type { HighExpansion } from "@/lib/examStudy/families/high/spec";
import {
  X1_PIN_PATH,
  X1_PINS,
  type X1Pins,
} from "@/lib/examStudy/families/high/expansion";
import { stableStringify } from "@/lib/examStudy/identity";
import { sha256 } from "../../../db/problem-actual-format";
import { buildManifest, unitsOf } from "./build";
import { EXPANSION, type ItemManifest } from "./manifest";

const render = (m: ItemManifest) => JSON.stringify(m, null, 1) + "\n";

/** 그 유형이 JSON 으로 적은 조건을 되살리는 길(`More.revive`)을 가졌는가 */
function reviveOf(
  expansions: readonly HighExpansion[],
  lesson: string,
  key: string,
) {
  const x = expansions.find((e) => e.lesson === lesson);
  if (!x) return undefined;
  const own = [...x.extra, ...(x.second ?? []), ...(x.late ?? [])].find(
    (s) => s.key === key,
  );
  // 공개한 유형을 늘린 것은 키 끝에 `EXPANSION_SUFFIX`(~2)가 붙어 있다.
  const base = key.endsWith(EXPANSION_SUFFIX)
    ? key.slice(0, -EXPANSION_SUFFIX.length)
    : key;
  return (x.more[base] ?? own?.more)?.revive;
}

/** 얼릴 값을 만든다. 저장은 하지 않는다. */
export async function pinLessons(
  json: string,
  lessons: readonly string[],
  pins: X1Pins = X1_PINS,
  /** 시험이 작은 확장 판을 줄 때 */
  expansions: readonly HighExpansion[] = HIGH_EXPANSIONS,
) {
  const saved = JSON.parse(json) as ItemManifest;
  const units = unitsOf(saved);
  const families = highExpansionFamilies(pins, expansions);
  const now = render(
    await buildManifest(units, "x1", undefined, {
      families,
      frozen: pins.batches,
    }),
  );
  if (now !== json)
    throw new Error(
      "지금 코드로 만든 명부가 저장된 명부와 다르다 — build.ts --edition x1 --write 를 먼저",
    );
  const known = new Set(saved.batches.map((b) => b.lesson));
  const unknown = lessons.filter((l) => !known.has(l));
  if (unknown.length)
    throw new Error(`명부에 없는 차시: ${unknown.join(", ")}`);
  const byId = new Map(families.map((f) => [f.id, f]));
  const next: X1Pins = {
    ...pins,
    batches: { ...pins.batches },
    families: { ...pins.families },
    manifests: [...pins.manifests],
  };
  const frozenBatches: string[] = [];
  let added = 0;
  for (const b of saved.batches) {
    if (!lessons.includes(b.lesson) || pins.batches[b.key]) continue;
    next.batches = {
      ...next.batches,
      [b.key]: { lesson: b.lesson, format: b.format, familyIds: b.familyIds },
    };
    frozenBatches.push(b.key);
    for (const id of b.familyIds) {
      if (next.families[id])
        throw new Error(`${id}: 이미 다른 묶음에 얼린 유형`);
      const f = byId.get(id)!;
      const raw = f.high.spec.args;
      // 조건은 JSON 으로 적는다. 다시 읽은 값이 같아야 한다. JSON 으로 적을 수 없는 값(함수)은 그 유형이 되살리는
      // 길(`More.revive`)을 가질 때만 받는다 — 되살린 값이 같은 문항을 내는지는 아래에서 얼린 값으로 다시 만들어 본다.
      const args = JSON.parse(JSON.stringify(raw)) as typeof raw;
      let plain = true;
      try {
        plain = stableStringify(args) === stableStringify(raw);
      } catch {
        plain = false;
      }
      if (!plain && !reviveOf(expansions, f.high.lesson, f.high.spec.key))
        throw new Error(`${id}: 조건을 JSON 으로 그대로 적을 수 없다`);
      next.families = {
        ...next.families,
        [id]: {
          version: f.version,
          cases: [...f.high.caseDigests],
          args,
          marks: expansionMarks(f),
        },
      };
      added++;
    }
  }
  next.manifests = [
    ...next.manifests,
    { sha256: sha256(json), lessons: [...lessons], families: added },
  ];
  // 얼린 값으로 다시 만든다(얼린 조건을 고르기 전에 넣으므로 고르는 차례가 바뀐다).
  const again = await buildManifest(units, "x1", undefined, {
    families: highExpansionFamilies(next, expansions),
    frozen: next.batches,
  });
  const before = new Map(saved.batches.map((b) => [b.key, b]));
  const moved = again.batches.filter(
    (b) => stableStringify(b) !== stableStringify(before.get(b.key)),
  );
  const broken = moved.filter((b) => next.batches[b.key]);
  if (broken.length)
    throw new Error(
      `얼린 묶음의 행이 바뀐다: ${broken.map((b) => b.key).join(", ")}`,
    );
  return {
    next,
    frozenBatches,
    families: added,
    /** 얼린 차시 밖에서 조건이 바뀌는 묶음(아직 올리지 않은 것). 있으면 명부를 다시 만든다. */
    moved: moved.map((b) => b.key),
    manifest: render(again),
  };
}

/** 유형 하나가 한 줄이다. 차시를 더할 때 바뀐 줄만 보인다. */
export function renderX1Pins(p: X1Pins) {
  const line = (rec: Readonly<Record<string, unknown>>) =>
    Object.entries(rec)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([id, v]) => `  ${JSON.stringify(id)}: ${JSON.stringify(v)}`)
      .join(",\n");
  return `{
 "note": ${JSON.stringify(p.note)},
 "manifests": ${JSON.stringify(p.manifests)},
 "batches": {
${line(p.batches)}
 },
 "families": {
${line(p.families)}
 }
}
`;
}

async function main() {
  const at = process.argv.indexOf("--lessons");
  const lessons =
    at < 0 ? [] : (process.argv[at + 1] ?? "").split(",").filter(Boolean);
  if (!lessons.length) throw new Error("--lessons HC10104,… 가 필요하다");
  const json = gunzipSync(readFileSync(EXPANSION.path)).toString("utf8");
  const made = await pinLessons(json, lessons);
  console.log(
    JSON.stringify({
      manifest: sha256(json),
      lessons,
      frozenBatches: made.frozenBatches,
      families: made.families,
      moved: made.moved,
      write: process.argv.includes("--write"),
    }),
  );
  if (process.argv.includes("--write")) {
    writeFileSync(X1_PIN_PATH, renderX1Pins(made.next));
    // 렌더한 파일을 다시 읽어 같은 값인지 본다.
    const back = JSON.parse(readFileSync(X1_PIN_PATH, "utf8")) as X1Pins;
    // «고르지 않고 쓸 조건»(`forced`)은 얼린 값이 아니어서 이 파일에 적지 않는다.
    const { forced: _forced, ...written } = made.next;
    if (stableStringify(back) !== stableStringify(written))
      throw new Error("적은 얼린 값이 다르다");
    if (made.moved.length)
      console.log(
        "얼린 차시 밖의 묶음이 바뀐다 — build.ts --edition x1 --write 로 명부를 다시 만든다",
      );
  }
}
if (process.argv[1]?.endsWith("adoption/pin-x1.ts"))
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
