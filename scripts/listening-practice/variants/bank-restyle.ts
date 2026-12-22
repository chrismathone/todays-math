/**
 * 이미 쓴 문항의 해설 말투를 «한다» · 따옴표를 «»로 맞춘다(구독, 값 0) — 대본 · 보기 · 정답은 건드리지 않는다.
 * 새 글의 수와 영어 낱말이 앞 글과 같은 것만 받는다. 두 번 해도 안 되는 칸은 찍는다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-restyle.ts --grades 중1,중2 [--jobs 6]
 */
import { existsSync } from "node:fs";
import { z } from "zod";
import { gradesFromArgs } from "./bank-plan";
import { explanationIssue } from "./lib/bankItem";
import {
  gradeRecords,
  recordFile,
  saveRecord,
  type BankRecord,
} from "./lib/bankStore";
import { CliPool, jsonFrom } from "./lib/cliPool";
import { argValue } from "./lib/paths";

const answerSchema = z.array(
  z.object({
    id: z.string(),
    evidence: z.string().min(1),
    notes: z.array(z.string().min(1)).length(5),
    contrast: z.string().nullish(),
  }),
);
const SYSTEM = [
  "당신은 문제집 해설의 말투를 맞추는 교정자입니다. 내용은 한 가지도 더하거나 빼지 않고 말투와 따옴표만 고칩니다.",
  "- 우리말 문장은 모두 «한다» 말투로 맺습니다(말합니다 → 말한다 · 정답입니다 → 정답이다 · 맞지 않습니다 → 맞지 않는다).",
  "- 대본의 말을 옮긴 영어나 한국어는 «»로 감쌉니다. “ ” · ‘ ’ · ' ' 는 쓰지 않습니다.",
  "- 괄호에 넣은 영어는 괄호를 풀어 문장 안에 «»로 넣습니다. 영어 낱말과 수는 글자 그대로 둡니다.",
  "- notes 는 다섯 개 그대로, «정답»은 그대로 «정답»입니다. 이미 맞는 글은 그대로 돌려줍니다.",
  '- JSON 배열 하나만: [{"id":"…","evidence":"…","notes":["…","…","…","…","…"],"contrast":null}]',
].join("\n");

/** 말투를 바꾸며 달라지면 안 되는 것 — 나온 수와 영어 낱말(몇 번 나왔는지는 보지 않는다). */
export const keptTokens = (texts: string[]) =>
  [
    ...new Set(
      texts
        .join(" ")
        .replaceAll("’", "'")
        .toLowerCase()
        .match(/\d+|[a-z]+(?:'[a-z]+)?/g) ?? [],
    ),
  ]
    .sort()
    .join(" ");

async function main() {
  const pool = new CliPool(Number(argValue("--jobs") ?? 6));
  const all = gradesFromArgs()
    .flatMap(gradeRecords)
    .filter((r) => r.draft && explanationIssue(r.draft.item));
  let left = all.slice(0, Number(argValue("--limit") ?? all.length));
  const parts = (r: BankRecord) => {
    const { evidence, distractorNotes, imageContrast } = r.draft!.item;
    return {
      evidence,
      notes: distractorNotes,
      contrast: imageContrast ?? null,
    };
  };
  for (let round = 0; round < 3 && left.length; round++) {
    const failed: BankRecord[] = [];
    await Promise.all(
      Array.from({ length: Math.ceil(left.length / 20) }, async (_, i) => {
        const batch = left.slice(i * 20, i * 20 + 20);
        const answer = answerSchema.safeParse(
          jsonFrom(
            await pool.claude(
              SYSTEM,
              JSON.stringify(
                batch.map((r) => ({ id: r.slot.id, ...parts(r) })),
                null,
                1,
              ),
            ),
          ),
        );
        for (const r of batch) {
          const got = answer.data?.find((a) => a.id === r.slot.id);
          const old = parts(r);
          const flat = (p: {
            evidence: string;
            notes: string[];
            contrast?: string | null;
          }) => keptTokens([p.evidence, ...p.notes, p.contrast ?? ""]);
          const item = got && {
            ...r.draft!.item,
            evidence: got.evidence,
            distractorNotes: got.notes,
            ...(old.contrast && got.contrast
              ? { imageContrast: got.contrast }
              : {}),
          };
          if (
            !item ||
            explanationIssue(item) ||
            flat({ ...got, contrast: old.contrast ? got.contrast : null }) !==
              flat(old)
          ) {
            if (process.argv.includes("--why"))
              console.log(
                r.slot.id,
                !got
                  ? `답 없음 ${answer.error?.message.slice(0, 200) ?? ""}`
                  : (explanationIssue(item!) ??
                      `낱말이 달라짐\n  ${flat(old)}\n  ${flat({ ...got, contrast: old.contrast ? got.contrast : null })}`),
              );
            failed.push(r);
            continue;
          }
          // 그사이 다른 일이 이 칸을 갈아 끼웠으면 옛 글을 되살리지 않는다.
          if (existsSync(recordFile(r.slot)))
            saveRecord({ ...r, draft: { ...r.draft!, item } });
        }
      }),
    );
    left = failed;
  }
  console.log(`맞춘 문항 ${all.length - left.length}/${all.length}`);
  if (left.length)
    console.log(`남은 칸: ${left.map((r) => r.slot.id).join(", ")}`);
  console.log(pool.summary());
}

if (process.argv[1]?.endsWith("bank-restyle.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
