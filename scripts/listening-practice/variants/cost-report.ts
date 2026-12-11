/**
 * 든 값 — 받아 둔 것(캐시 · 장부)에서 다시 센다. 값이 드는 호출은 하지 않는다. 세는 법은 `lib/cost.ts`.
 *
 *   npx tsx scripts/listening-practice/variants/cost-report.ts --grade 고1 --round 2025-1 [--cap 2]
 *   npx tsx scripts/listening-practice/variants/cost-report.ts --all [--cap 50]     # 만든 회차 모두의 합
 *
 * `--cap` 을 주면 든 값(합계)이 그 달러를 넘을 때 1 로 끝난다. `--cap` 뒤에 값이 없으면 거절한다(검토 F2).
 * 🔴 이것은 쓴 **뒤에** 세는 것이다. 쓰기 **전에** 막는 문은 값이 드는 명령 넷의 예산 문(`lib/budget.ts` —
 *    상한은 `listening-variants/_shared/budget.json`)이다.
 * 결과: `listening-variants/{학년}/{해-회}/cost.json`(회차를 줄 때만 쓴다).
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { argValue, roundFromArgs, variantRoot } from "./lib/paths";
import { allRoundCosts, checkCap, roundCost } from "./lib/cost";

const usd = (n: number) => `US$${n.toFixed(3)}`;

/** `--cap` 을 넘었으면 1 로 끝낸다. */
function enforceCap(total: number, what: string) {
  const verdict = checkCap(total, argValue("--cap"));
  if (!verdict) return;
  if (verdict.over) {
    console.error(
      `상한을 넘었습니다 — ${what} ${usd(total)} > US$${verdict.cap}`,
    );
    process.exit(1);
  }
  console.log(`상한 안 — ${what} ${usd(total)} ≤ US$${verdict.cap}`);
}

function allRounds() {
  const { rows, unassignedRetryUsd, totalUsd } = allRoundCosts();
  console.log("| 회차 | 다 만든 세트 | 든 값 |\n|---|---:|---:|");
  for (const row of rows)
    console.log(`| ${row.round} | ${row.sets} | ${usd(row.totalUsd)} |`);
  if (unassignedRetryUsd)
    console.log(`| (회차 모름 · 다시 함) | — | ${usd(unassignedRetryUsd)} |`);
  console.log(
    `\n합계 ${usd(totalUsd)} · 다 만든 세트 ${rows.reduce((n, row) => n + row.sets, 0)}개`,
  );
  enforceCap(totalUsd, "만든 회차 모두의 합");
}

function main() {
  if (process.argv.includes("--all")) return allRounds();
  const ref = roundFromArgs();
  const report = roundCost(ref);
  const { complete, ...saved } = report;
  const { openaiTts: tts, transcribe, elevenlabs: eleven } = report.spent;
  const whisperOriginal = report.spent.whisperOriginal;
  const average = report.perSetAverageUsd;
  writeFileSync(
    path.join(variantRoot(ref), "cost.json"),
    `${JSON.stringify(saved, null, 2)}\n`,
  );
  const f = usd;
  console.log(`[${report.round}]`);
  console.log(
    `OpenAI 합성: 녹음 ${tts.clips}개 · ${tts.minutes.toFixed(1)}분 · ${f(tts.usd)}`,
  );
  console.log(
    `전사: ${transcribe.calls}번 · ${transcribe.minutes.toFixed(1)}분 · ${f(transcribe.usd)}${transcribe.estimatedDurations ? ` (길이 어림 ${transcribe.estimatedDurations}번)` : ""}${transcribe.migratedCopies ? ` · 새 열쇠로 옮긴 사본 ${transcribe.migratedCopies}개(값 없음)` : ""}`,
  );
  console.log(
    `ElevenLabs: ${eleven.chars}자 · ${f(eleven.usd)} (+ 전사 ${f(eleven.transcribeUsd)})`,
  );
  console.log(
    `원본 짜임 재기(whisper-1 ×${whisperOriginal.runs}): ${whisperOriginal.minutes.toFixed(1)}분 · ${f(whisperOriginal.usd)}`,
  );
  if (report.spent.retries.usd)
    console.log(
      `다시 함(시간 초과 · 버린 응답): ${f(report.spent.retries.usd)}`,
    );
  console.log(`합계 ${f(report.spent.totalUsd)}`);
  console.log(
    "\n| 세트 | 음원 길이(분) | 조각 | 다시 녹음 | 합성 | 조각 전사 | 문항 전사 | 한 세트 |",
  );
  console.log("|---|---:|---:|---:|---:|---:|---:|---:|");
  for (const s of complete)
    console.log(
      `| ${s.level} | ${s.audioMinutes.toFixed(1)} | ${s.clips} | ${s.retakes} | ${f(s.ttsUsd)} | ${f(s.clipTranscribeUsd)} | ${f(s.itemTranscribeUsd)} | ${f(s.totalUsd)} |`,
    );
  console.log(`\n한 세트 평균 ${f(average)} → 72세트 어림 ${f(average * 72)}`);
  enforceCap(report.spent.totalUsd, `${report.round} 의 든 값`);
}

if (process.argv[1]?.endsWith("cost-report.ts"))
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
