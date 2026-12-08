/**
 * 원고 지문 찍기 — 검산 판정(`review.json`)의 `sectionSha256`을 원고에 맞추는 데 쓴다.
 *
 *   npx tsx scripts/textbook-formats/sha.ts <원고.json> [<원고.json> ...]
 *
 * 줄마다 «지문  파일»을 낸다. 원고 꼴이 틀리면 그 파일에서 멈춘다.
 */
import { readJson, runCli } from "./io";
import { draftSchema, sectionSha256 } from "./schema";

runCli(import.meta.url, (files) => {
  if (!files.length)
    throw new Error(
      "사용법: tsx scripts/textbook-formats/sha.ts <원고.json> ...",
    );
  for (const file of files)
    console.log(`${sectionSha256(draftSchema.parse(readJson(file)))}  ${file}`);
});
