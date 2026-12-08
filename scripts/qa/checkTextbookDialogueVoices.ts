import { readFileSync } from "node:fs";
import { readDialoguePersonas } from "../../src/lib/textbook/scripts/personas/personas.node";
import { checkDialogueVoices } from "../../src/lib/textbook/scripts/voiceCheck";

function main(paths: string[]) {
  if (paths.length !== 3) {
    console.error(
      "사용법  tsx scripts/qa/checkTextbookDialogueVoices.ts <뼈대.json> <교사 말씨.json> <학생 말씨.json>",
    );
    process.exitCode = 1;
    return;
  }

  const [skeleton, teacher, student] = paths.map((path) => readFileSync(path));
  const result = checkDialogueVoices(
    { skeleton, teacher, student },
    readDialoguePersonas(),
  );
  console.log(
    `검사판 ${result.checkerVersion} · 말씨 ${result.checkedLines}줄 · 막힘 ${result.issues.length}건 · 두 번째 읽기 신호 ${result.signals.length}건`,
  );
  for (const [label, findings] of [
    ["막힘", result.issues],
    ["읽기", result.signals],
  ] as const) {
    for (const { characterId, slot, index, message } of findings) {
      console.log(
        [
          label,
          characterId,
          slot,
          index === undefined ? undefined : `대사 ${index}`,
          message,
        ]
          .filter(Boolean)
          .join(" · "),
      );
    }
  }
  if (result.issues.length) process.exitCode = 1;
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
