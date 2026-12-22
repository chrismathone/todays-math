/**
 * 뽑아 둔 high-gap 행(extract.ts 의 출력)을 엔진으로 다시 만들어 글자까지 견준다. DB 에 붙지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/replay.ts <rows.json> <적재 원장.json[,둘째 원장.json]> <출력 json>
 * 지면 검사는 교재 렌더러로 한다 — 화면은 모든 수식을 크게 그려 `\frac` · `\dfrac` 차이를 숨긴다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { buildTargetRows, type Row } from "../../import/load-engine-problems";
import {
  classifyFact,
  formatRuleVersion,
  sha256,
  type FormatRow,
} from "../../db/problem-actual-format";
import {
  parseHighExternalId,
  highFamilyKey,
} from "../../../src/lib/high/loadKey";
import { renderFigureSpec } from "../../../src/lib/figure/renderFigureSpec";
import { renderTextbookMarkdown } from "../../../src/lib/textbook/render/markdown";
import { josaFaults, pageSmells } from "../../../src/__tests__/helpers/midPage";
import {
  highJosaMismatches,
  roMismatches,
} from "../../../src/__tests__/helpers/highPage";

type Stored = Record<string, string | null> &
  Pick<
    FormatRow,
    "actualFormat" | "actualFormatVersion" | "actualFormatDigest"
  > & {
    id: string;
    externalId: string;
    familyKey: string;
    grade: string;
    section: string;
    unitId: string;
    content: string;
    answer: string;
    solution: string;
    questionType: string;
    difficulty: string;
    problemType: string;
    figureSvg: string | null;
    questionGroupKey: string | null;
    metadata: null | {
      type_key: string;
      provenance: string;
      schema_version: number;
      details: {
        generation?: {
          seed?: number;
          variant?: number;
          familyId?: string;
          parameters?: unknown;
          origin?: string;
        };
      };
    };
  };
type Evidence = NonNullable<
  NonNullable<Parameters<typeof buildTargetRows>[2]>["evidence"]
>;

/** 키 차례를 없앤 JSON — jsonb 는 키를 다시 줄 세운다. */
const canon = (v: unknown): string =>
  JSON.stringify(v, (_, x) =>
    x && typeof x === "object" && !Array.isArray(x)
      ? Object.fromEntries(
          Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : x,
  );
/** 전체 재현 지문 — 화면에 나가는 모든 칸과 열쇠. */
export const replayDigest = (
  r: {
    externalId: string;
    familyKey: string;
    grade: string;
    section: string;
    content: string;
    answer: string;
    solution: string;
    difficulty: string;
    questionType: string;
    problemType: string;
  },
  svg: string | null,
) =>
  sha256(
    JSON.stringify([
      "high-gap-replay-v1",
      r.externalId,
      r.familyKey,
      r.grade,
      r.section,
      r.content,
      r.answer,
      r.solution,
      r.difficulty,
      r.questionType,
      r.problemType,
      svg,
    ]),
  );

const CHOICE = /^[①②③④⑤]/;

export function notation(
  r: Pick<Stored, "content" | "answer" | "solution" | "questionType">,
): string[] {
  const out: string[] = [];
  for (const [name, text] of [
    ["발문", r.content],
    ["답", r.answer],
    ["해설", r.solution],
  ] as const) {
    try {
      const html = renderTextbookMarkdown(text.replaceAll("\n", "\n\n"));
      if (/katex-error|#cc0000/i.test(html))
        out.push(`${name}: 수식 렌더 실패`);
    } catch (e) {
      out.push(`${name}: 렌더 예외 ${(e as Error).message}`);
    }
    if (/\\[a-zA-Z]+/.test(text.replace(/\$[^$]*\$/g, "")))
      out.push(`${name}: 수식 밖 TeX`);
    if ((text.match(/\$/g) ?? []).length % 2) out.push(`${name}: $ 짝`);
    for (const f of new Set([
      ...josaFaults(text),
      ...highJosaMismatches(text),
      ...roMismatches(text),
    ]))
      out.push(`${name}: 조사 ${f}`);
    for (const f of pageSmells(text)) out.push(`${name}: 지면 ${f}`);
  }
  for (const line of r.solution.split("\n"))
    if (/^\s*(?:\d+[.)]|[①-⑳]|\(\d+\)|[-*•]\s|\[?\d단계|STEP)/i.test(line))
      out.push(`해설: 번호 매김 ${line.slice(0, 20)}`);
  const choices = r.content.split("\n").filter((l) => CHOICE.test(l));
  if (r.questionType === "객관식") {
    if (choices.length !== 5) out.push(`보기 ${choices.length}개`);
    const small = choices.filter((l) => /\\frac/.test(l)),
      big = choices.filter((l) => /\\dfrac/.test(l));
    // 정답만 큰 분수 꼴이면 풀지 않고도 답이 보인다.
    if (small.length && big.length)
      out.push(
        big.length === 1 && big[0]!.startsWith(r.answer)
          ? "보기: 정답만 큰 분수(\\dfrac), 나머지 분수는 \\frac"
          : "보기: 분수 크기 섞임",
      );
  } else if (choices.length) out.push("단답형에 보기");
  return out;
}

async function main() {
  const [rowsFile, ledgerFile, out] = process.argv.slice(2);
  if (!rowsFile || !ledgerFile || !out)
    throw new Error("rows · ledger · output 이 필요하다");
  const { rows, units } = JSON.parse(readFileSync(rowsFile, "utf8")) as {
    rows: Stored[];
    units: { id: string; section: string }[];
  };
  const ledger = new Map(
    ledgerFile
      .split(",")
      .flatMap(
        (file) =>
          (
            JSON.parse(readFileSync(file, "utf8")) as {
              rows: {
                externalId: string;
                problemId: string;
                origin: string;
                unitKey: string;
              }[];
            }
          ).rows,
      )
      .map((r) => [r.externalId, r]),
  );
  const version = formatRuleVersion();
  const byType = new Map<string, Stored[]>();
  for (const r of rows) {
    const key = parseHighExternalId(r.externalId)?.typeKey;
    if (!key) throw new Error(`열쇠를 못 읽음: ${r.externalId}`);
    byType.set(key, [...(byType.get(key) ?? []), r]);
  }
  const svgCache = new Map<string, string | null>();
  const report: unknown[] = [];
  const unstored: string[] = [];
  for (const [typeKey, stored] of byType) {
    const ids = stored.map((r) => parseHighExternalId(r.externalId)!);
    const seeds = new Set(ids.map((i) => i.seed));
    if (seeds.size !== 1) throw new Error(`씨앗이 둘 이상: ${typeKey}`);
    // 적재기는 변형 «번호»가 아니라 «개수»를 받는다 — 겹친 변형은 건너뛰고 개수를 채운다.
    const evidence: Evidence = new Map();
    const made = new Map<string, Row>(
      buildTargetRows(
        {
          engine: "high-gap",
          typeKeys: [typeKey],
          variants: new Set(ids.map((i) => i.variant)).size,
        },
        [...seeds][0]!,
        { evidence },
      ).map((r) => [r.externalId, r]),
    );
    for (const id of made.keys())
      if (!stored.some((r) => r.externalId === id)) unstored.push(id);
    for (const r of stored) {
      const faults: string[] = [];
      const m = made.get(r.externalId),
        id = parseHighExternalId(r.externalId)!,
        meta = r.metadata,
        g = meta?.details.generation;
      const eq = (name: string, a: unknown, b: unknown) => {
        if (canon(a) !== canon(b)) faults.push(`${name} 불일치`);
      };
      let svg: string | null = null;
      if (!m) faults.push("재현 행 없음");
      else {
        for (const k of [
          "content",
          "answer",
          "solution",
          "difficulty",
          "questionType",
          "problemType",
          "familyKey",
          "grade",
          "section",
        ] as const)
          eq(k, m[k], r[k]);
        if (m.figureSpec) {
          const k = JSON.stringify(m.figureSpec);
          if (!svgCache.has(k)) {
            const d = await renderFigureSpec(m.figureSpec);
            svgCache.set(k, d.ok ? d.svg : null);
          }
          svg = svgCache.get(k) ?? null;
        }
        eq("figureSvg", svg, r.figureSvg);
        const want = evidence.get(r.externalId);
        eq(
          "metadata.parameters",
          want?.details.generation?.parameters,
          g?.parameters,
        );
        eq("metadata.origin", m.origin, g?.origin);
      }
      eq("familyKey(열쇠)", highFamilyKey(id.typeKey), r.familyKey);
      eq("형식(열쇠)", id.questionType, r.questionType);
      eq("metadata.type_key", id.typeKey, meta?.type_key);
      eq("metadata.familyId", id.typeKey, g?.familyId);
      eq("metadata.seed", id.seed, g?.seed);
      eq("metadata.variant", id.variant, g?.variant);
      eq("metadata.provenance", "engine", meta?.provenance);
      eq(
        "unitId",
        units.filter((u) => u.section === r.section).map((u) => u.id),
        [r.unitId],
      );
      const l = ledger.get(r.externalId);
      eq("원장 problemId", l?.problemId, r.id);
      eq("원장 origin", l?.origin, g?.origin);
      const fact = classifyFact(r, version);
      report.push({
        externalId: r.externalId,
        id: r.id,
        typeKey: id.typeKey,
        seed: id.seed,
        variant: id.variant,
        replayFaults: faults,
        notationFaults: notation(r),
        format: fact,
        rowDigest: replayDigest(r, r.figureSvg),
        replayDigest: m ? replayDigest(m, svg) : null,
      });
    }
  }
  writeFileSync(
    out,
    JSON.stringify({ version, unstored, rows: report }, null, 1) + "\n",
  );
  const bad = report as { replayFaults: string[]; notationFaults: string[] }[];
  const count = (f: (r: (typeof bad)[number]) => string[]) => {
    const c: Record<string, number> = {};
    for (const r of bad) for (const x of f(r)) c[x] = (c[x] ?? 0) + 1;
    return c;
  };
  console.log(
    JSON.stringify(
      {
        rows: bad.length,
        version,
        unstored,
        replay: count((r) => r.replayFaults),
        notation: count((r) => r.notationFaults),
      },
      null,
      1,
    ),
  );
}
if (process.argv[1]?.endsWith("replay.ts"))
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
