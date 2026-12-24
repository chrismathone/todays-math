/**
 * 공개한 명부의 문항을 모두 다시 만들어 인쇄되면 안 되는 표기를 센다. DB 를 부르지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-items/adoption/scan.ts [--edition x1] [--json <파일>]
 *
 * 발문 · 보기 · 정답 · 해설 · 채점 기준 · 오답 설명을 본다. 수식(`$…$`) 안만 본다.
 * 규칙은 확장 판의 표기 시험(`machine`)과 같고, 계수 0(«0x»)을 더 본다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { machine } from "@/lib/examStudy/families/high/more";
import { manifestPath, replayBatch, type ItemManifest } from "./manifest";

/** `machine` 에 없는 꼴. */
const MORE: readonly (readonly [string, RegExp])[] = [
  ["계수 0", /(?<![\d.^_{,])0(?=[a-zA-Z(])/],
  // 2026-12-24: 복소수의 나눗셈(`kit.ts`의 `quotient`)이 분모가 1인 분수 «\dfrac{-2-i}{1}»을 낸다.
  ["분모 1", /\\[dt]?frac\{[^{}]*\}\{1\}/],
];
export function marks(text: string, solution = false): string[] {
  const extra = [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MORE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );
  return [...machine(text, solution), ...extra];
}

export type Hit = {
  externalId: string;
  familyId: string;
  field: "content" | "answer" | "solution" | "distractors";
  mark: string;
};

/** 다시 만든 문항 하나의 표기 흠. `solution` 은 문제은행에 저장되는 꼴(채점 기준이 든 해설)이다. */
export function scanItem(item: {
  externalId: string;
  content: string;
  answer: string;
  solution: string;
  metadata: { typeKey?: string | null; details: unknown };
}): Hit[] {
  const familyId = item.metadata.typeKey ?? "";
  const details = item.metadata.details as { distractorMarks?: string[] };
  const fields = {
    content: marks(item.content),
    answer: marks(item.answer),
    // 저장된 해설은 JSON 이라 역슬래시가 겹친다.
    solution: marks(item.solution.replaceAll("\\\\", "\\"), true).filter(
      (m) => m !== "해설의 물음표" || !/^\{/.test(item.solution),
    ),
    distractors: marks((details.distractorMarks ?? []).join("\n")),
  };
  return Object.entries(fields).flatMap(([field, list]) =>
    list.map((mark) => ({
      externalId: item.externalId,
      familyId,
      field: field as Hit["field"],
      mark,
    })),
  );
}

async function main() {
  const at = process.argv.indexOf("--edition");
  const m = JSON.parse(
    gunzipSync(
      readFileSync(manifestPath(at < 0 ? undefined : process.argv[at + 1])),
    ).toString("utf8"),
  ) as ItemManifest;
  const hits: Hit[] = [];
  let items = 0;
  for (const b of m.batches)
    for (const item of await replayBatch(b)) {
      items++;
      hits.push(...scanItem(item));
    }
  const by = (key: (h: Hit) => string) =>
    Object.fromEntries(
      [...Map.groupBy(hits, key)].map(([k, list]) => [k, list.length]),
    );
  const out = {
    items,
    hits: hits.length,
    rows: new Set(hits.map((h) => h.externalId)).size,
    byMark: by((h) => h.mark.split(":")[0]!),
    byField: by((h) => h.field),
    byFamily: by((h) => h.familyId),
  };
  console.log(JSON.stringify(out, null, 1));
  const j = process.argv.indexOf("--json");
  if (j >= 0)
    writeFileSync(process.argv[j + 1]!, JSON.stringify({ ...out, list: hits }, null, 1));
}
if (process.argv[1]?.endsWith("adoption/scan.ts"))
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  });
