/**
 * 검토용 풀이지 — 정답 · 근거 · 번역 · 인물 이름 없이 «대본(M · W) + 발문 + 보기»만(그림 칸은 그림 설명으로).
 * 검토자가 정답을 모른 채 풀어 «답이 하나로 갈리는가»를 본다.
 *
 *   npx tsx scripts/listening-practice/variants/solve-sheet.ts            # 세 세트 모두
 *   npx tsx scripts/listening-practice/variants/solve-sheet.ts --level mid
 *
 * 내는 것(저장소 밖): `{level}/solve-{level}.md`.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import {
  LEVELS,
  LEVEL_LABELS,
  argValue,
  levelDir,
  type VariantLevel,
} from "./lib/paths";
import { loadSource } from "./synthesize";
import type { VariantSource } from "./lib/source";

const CIRCLED = ["①", "②", "③", "④", "⑤"];

export function solveSheet(source: VariantSource, title: string): string {
  const out: string[] = [
    `# ${title} — 풀이지(정답 없음)`,
    "",
    "> 대본을 읽고 정답을 하나 고르세요. 그림 칸은 아직 그림이 없어 설명으로 적었습니다(그림은 12-11 제작).",
    "",
  ];
  for (const item of source.items) {
    if (item.groupIntroKo)
      out.push(
        `### [${item.number}~${item.number + 1}] ${item.groupIntroKo.replace(/^\d+번과 \d+번\.\s*/, "")}`,
        "",
      );
    out.push(`## ${item.number}. ${item.stemKo}`, "");
    if (item.stemImage)
      out.push(
        `> [발문 그림 ${item.stemImage.width}×${item.stemImage.height}] ${item.stemImage.alt}`,
        "",
      );
    // 화자는 성별 표지(M · W)만 — 역할 이름(«수의사» · «편집자»)은 관계 · 장소 문항의 답을 드러낸다.
    for (const line of item.lines)
      out.push(`- **${source.cast[line.who].speaker}**: ${line.en}`);
    out.push("");
    item.choices.forEach((choice, index) => {
      const body =
        choice.kind === "text" ? choice.text : `[그림] ${choice.image.alt}`;
      out.push(`${CIRCLED[index]} ${body}  `);
    });
    out.push("");
  }
  return `${out.join("\n").trimEnd()}\n`;
}

function main() {
  const only = argValue("--level") as VariantLevel | null;
  for (const level of only ? [only] : LEVELS) {
    const source = loadSource(level);
    const file = path.join(levelDir(level), `solve-${level}.md`);
    writeFileSync(
      file,
      solveSheet(source, `중2 2026년 2회 변형 ${LEVEL_LABELS[level]}`),
    );
    console.log(file);
  }
}

if (process.argv[1]?.endsWith("solve-sheet.ts")) main();
