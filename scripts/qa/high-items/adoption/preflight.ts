/**
 * 늘린 판(x1)의 차시를 올리기 전에 한 번에 본다. DB 를 부르지 않는다. 차시 하나에 1분 남짓.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/preflight.ts --lesson HC10105 [--lesson …] [--json <파일>]
 *
 * 1. 등록부 — 그 차시까지 늘린 판의 등록부를 만든다(앞 차시가 얼려 있으면 얼린 조건을 쓰고 고르지 않는다). 그 차시에
 *    문항이 0인 유형이 있으면 실패.
 * 2. 묶음 — 그 차시의 묶음을 명부 꼴로 만들고(`buildManifest`) 다시 만든 문항이 명부와 같은지 본다(`replayBatch`).
 *    명부 안의 발문 · 외부 ID 겹침(`manifestFaults`).
 * 3. 표기 — 공개한 판의 전수 표기 검사(`scan.ts`의 `marks` — 분모가 1인 분수 · 계수 0 · `machine` 의 꼴)와 같은 규칙.
 *    알려진 거짓 경보(`{}_{` 순열 · 조합 기호, `\mathrm{P}(` 확률)는 따로 세고 실패로 치지 않는다.
 * 4. 연립부등식 — `a < x < b` 꼴에서 작은 끝이 왼쪽인가(`a > b` 면 실패), `a > x > b` 처럼 큰 수부터 쓰지 않았는가.
 * 5. 공개한 판과 겹침 — 공개 명부(`manifest.json.gz`)의 발문 지문과 같은 늘린 문항. 늘린 유형(`high.base`)은 원래
 *    유형과 같은 단원 · 유형 열쇠(`familyIdOf`)여야 시험지 한 장에 함께 나오지 않는다 — 그 열쇠도 본다.
 * 하나라도 실패면 종료 코드 1.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { x1Families } from "@/lib/examStudy/families/high/expansion";
import { manifestFaults, manifestPath, replayBatch, type ItemManifest } from "./manifest";
import { buildManifest, unitsOf } from "./build";
import { marks } from "./scan";

/** 알려진 거짓 경보 — 이 글이 든 수식의 흠은 따로 센다. */
const KNOWN = ["{}_{", "\\mathrm{P}("];

const NUM = String.raw`-?(?:\d+(?:\.\d+)?|\\[dt]?frac\{-?\d+\}\{\d+\})`;
const LESS = String.raw`(?:<|\\le(?:q)?(?![a-z])|≤)`;
const MORE = String.raw`(?:>|\\ge(?:q)?(?![a-z])|≥)`;
const value = (t: string) => {
  const f = t.match(/^(-?)\\[dt]?frac\{(-?\d+)\}\{(\d+)\}$/);
  return f ? (f[1] ? -1 : 1) * (Number(f[2]) / Number(f[3])) : Number(t);
};
/**
 * 수식 하나에서 연립부등식의 차례 흠. 끝은 홀로 선 수여야 하고(앞이 지수 · 괄호 · 글자가 아니다 — `x^2\le -1<0` 은
 * 연립부등식이 아니다) 가운데에는 문자가 있어야 한다.
 */
export function chainFaults(math: string): string[] {
  const out: string[] = [];
  const END = String.raw`(?<![\w^}{)\].])`;
  const at = (rel: string) =>
    new RegExp(`${END}(${NUM})\\s*${rel}\\s*([^<>$≤≥]*?[a-zA-Z][^<>$≤≥]*?)\\s*${rel}\\s*(${NUM})(?![\\d.])`, "g");
  for (const m of math.matchAll(at(LESS)))
    if (value(m[1]!) > value(m[3]!)) out.push(`작은 끝이 오른쪽: ${m[0]} (식 ${math})`);
  for (const m of math.matchAll(at(MORE))) out.push(`큰 수부터 쓴 연립부등식: ${m[0]} (식 ${math})`);
  return out;
}
const maths = (text: string) => [...text.matchAll(/\$([^$\n]+)\$/g)].map(([, m]) => m!);

export type Fault = { lesson: string; check: string; where: string; detail: string };

export async function preflight(lesson: string, published: ItemManifest) {
  const faults: Fault[] = [];
  const known: Fault[] = [];
  const fail = (check: string, where: string, detail: string) =>
    faults.push({ lesson, check, where, detail });
  const t0 = Date.now();
  // 1. 등록부
  const families = x1Families(undefined, lesson);
  const mine = families.filter((f) => f.high.lesson === lesson);
  if (!mine.length) fail("등록부", lesson, "이 차시의 유형이 없다");
  for (const f of mine) {
    const n = f.paramDomain.kind === "finite" ? f.paramDomain.size : 0;
    if (n === 0) fail("빈 유형", f.id, "문항이 0");
  }
  const registryMs = Date.now() - t0;
  // 2. 묶음
  const units = unitsOf(published);
  const m = await buildManifest(units, "x1", new Set([lesson]), { families });
  for (const x of manifestFaults(m)) fail("명부", lesson, x);
  // 3 · 4. 문항마다
  let items = 0;
  for (const b of m.batches)
    for (const item of await replayBatch(b, families)) {
      items++;
      const details = (item.metadata as { details?: { distractorMarks?: string[] } }).details;
      const fields: Record<string, string> = {
        content: item.content,
        answer: item.answer,
        solution: item.solution.replaceAll("\\\\", "\\"),
        distractors: (details?.distractorMarks ?? []).join("\n"),
      };
      for (const [field, text] of Object.entries(fields)) {
        for (const mark of marks(text, field === "solution")) {
          const f = { lesson, check: "표기", where: `${item.externalId} ${field}`, detail: mark };
          (KNOWN.some((k) => mark.includes(k)) ? known : faults).push(f);
        }
        for (const math of maths(text))
          for (const c of chainFaults(math)) fail("연립부등식", `${item.externalId} ${field}`, c);
      }
    }
  // 5. 공개한 판과 겹침
  const seen = new Map(
    published.batches.flatMap((b) => b.rows.map((r) => [r.textDigest, r.externalId] as const)),
  );
  for (const b of m.batches)
    for (const r of b.rows) {
      const twin = seen.get(r.textDigest);
      if (twin && twin !== r.externalId) fail("공개 판과 같은 발문", r.externalId, twin);
    }
  // 늘린 유형(`high.base` 가 있는 것)은 원래 유형과 같은 유형 열쇠여야 한 시험지에 함께 나오지 않는다
  // (`familyIdOf` = 단원 + 유형 열쇠).
  const keyOf = new Map(
    published.batches.flatMap((b) => b.rows.map((r) => [r.familyId, `${b.unitId}\n${r.familyKey}`] as const)),
  );
  for (const b of m.batches)
    for (const id of new Set(b.rows.map((r) => r.familyId))) {
      const base = mine.find((x) => x.id === id)!.high.base;
      const keys = new Set(b.rows.filter((r) => r.familyId === id).map((r) => `${b.unitId}\n${r.familyKey}`));
      if (base && (keys.size !== 1 || !keys.has(keyOf.get(base) ?? "")))
        fail("유형 열쇠", id, `원래 유형 ${base} 와 열쇠가 달라 한 시험지에 함께 나올 수 있다`);
    }
  return {
    lesson,
    families: mine.length,
    batches: m.batches.length,
    items,
    registryMs,
    totalMs: Date.now() - t0,
    faults,
    known,
  };
}

async function main() {
  const lessons = process.argv.flatMap((a, i) => (process.argv[i - 1] === "--lesson" ? [a] : []));
  if (!lessons.length) throw new Error("--lesson <차시> 를 준다");
  const published = JSON.parse(gunzipSync(readFileSync(manifestPath())).toString("utf8")) as ItemManifest;
  const out = [];
  for (const l of lessons) {
    const r = await preflight(l, published);
    out.push(r);
    console.log(
      JSON.stringify({
        lesson: r.lesson,
        families: r.families,
        batches: r.batches,
        items: r.items,
        seconds: Math.round(r.totalMs / 1000),
        registrySeconds: Math.round(r.registryMs / 1000),
        faults: r.faults.length,
        known: r.known.length,
        first: r.faults.slice(0, 5),
      }),
    );
  }
  const j = process.argv.indexOf("--json");
  if (j >= 0) writeFileSync(process.argv[j + 1]!, JSON.stringify(out, null, 1));
  if (out.some((r) => r.faults.length)) process.exitCode = 1;
}
if (process.argv[1]?.endsWith("adoption/preflight.ts"))
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
