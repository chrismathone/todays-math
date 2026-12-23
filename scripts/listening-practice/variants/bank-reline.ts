/**
 * 두 번 다시 녹음해도 길이 · 멈춤의 흠이 남은 조각 — 그 한 줄을 같은 뜻의 다른 말로 바꾼다(구독 · 값 0).
 * 바꾼 문항은 «open» 이 되어 `bank-run.ts` 가 정답 없이 다시 푼다. 풀이를 지나면 `bank-voice.ts` 가 바뀐 조각만 산다.
 *
 *   npx tsx scripts/listening-practice/variants/bank-reline.ts [--dry]
 */
import { z } from "zod";
import { askedPhrase } from "./bank-run";
import { checkBankItem } from "./lib/bankItem";
import { gradeSlots } from "./lib/bankPlan";
import {
  heardLines,
  leftVerdicts,
  loadIndexes,
  loadRecord,
  saveRecord,
  spokenLines,
  voiceLines,
} from "./lib/bankStore";
import { CliPool, jsonFrom } from "./lib/cliPool";
import { parseBankRef, type GradeKo, type VariantLevel } from "./lib/paths";
import { loadSource } from "./synthesize";

const answerSchema = z.object({
  en: z.string().trim().min(1).max(400),
  ko: z.string().trim().min(1).max(400),
  evidence: z.string().trim().min(1).max(600),
  notes: z.array(z.string().trim().min(1).max(300)).length(5),
});
const SYSTEM = [
  "영어 듣기 문항의 대본에서 한 줄만 같은 뜻의 다른 말로 바꿉니다. 음성 합성이 그 줄을 자꾸 두 번 읽거나 늘여 읽어서입니다.",
  "- 뜻 · 정보 · 수 · 이름은 그대로 두고 낱말이나 짜임을 바꿉니다. 앞뒤 줄과 자연스럽게 이어져야 합니다. 어려운 낱말을 새로 들이지 않습니다.",
  "- 아주 짧은 물음이면 조금 길게 써도 됩니다(Oh, why is that? → Really? What makes you say that?).",
  "- 정답과 오답이 그대로여야 합니다. 정답 보기의 문장을 대본에 넣지 않습니다.",
  "- evidence 와 notes 는 그 줄의 말을 «»로 옮긴 곳만 새 줄에 맞게 고치고 나머지는 글자 그대로 돌려줍니다.",
  '- JSON 하나만: {"en":"…","ko":"…","evidence":"…","notes":["…","…","…","…","…"]}',
].join("\n");

async function main() {
  const dry = process.argv.includes("--dry");
  const heard = heardLines();
  const last = new Map(voiceLines().map((l) => [l.set, l]));
  const pool = new CliPool(3);
  const indexes = loadIndexes();
  let changed = 0;
  const todo = [...last.values()].flatMap((line) =>
    leftVerdicts(line, heard)
      .filter((v) => v.act === "바꿈")
      .map((v) => ({ set: line.set, ...v })),
  );
  // 한 문항에 둘이면 차례로 — 앞의 고침 위에 얹는다.
  for (const { set, clip, left } of todo) {
    const [grade, bank, level] = set.split(" ");
    const [, number, index] = /^q(\d+)-l(\d+)$/.exec(clip) ?? [];
    const slot = gradeSlots(grade as GradeKo).find(
      (s) =>
        s.id === `${grade}-${bank}-${level}-${String(number).padStart(2, "0")}`,
    );
    const record = slot && loadRecord(slot);
    if (!slot || !number || !record?.draft) {
      console.log(`${set} ${clip}: 바꿀 수 없는 조각 — ${left.join(" · ")}`);
      continue;
    }
    // 이미 바꾸고 새 음성을 기다리는 칸.
    if (record.relined?.includes(`${clip}@${last.get(set)!.at}`)) continue;
    const item = record.draft.item;
    const line = item.lines[Number(index)];
    // 그 음성 뒤에 문항이 새로 쓰였으면 새 음성에서 다시 본다.
    const voiced = loadSource(parseBankRef(grade, bank), level as VariantLevel);
    if (voiced.items[Number(number) - 1]?.lines[Number(index)]?.en !== line?.en)
      continue;
    const phrase = askedPhrase(item.stemKo);
    if (line.who.endsWith("_n") || (phrase && line.en.includes(phrase))) {
      console.log(`${slot.id} ${clip}: 말을 바꿀 수 없는 줄 «${line.en}»`);
      continue;
    }
    if (dry) {
      console.log(`${slot.id} ${clip} «${line.en}» — ${left.join(" · ")}`);
      continue;
    }
    let issues: string[] = [];
    for (let tries = 0; tries < 3; tries++) {
      const parsed = answerSchema.safeParse(
        jsonFrom(
          await pool.claude(
            SYSTEM,
            [
              `학년 ${grade} · 발문: ${item.stemKo}`,
              ...item.lines.map(
                (l, i) =>
                  `${i === Number(index) ? "▶ 바꿀 줄 " : ""}${l.who}: ${l.en} (${l.ko})`,
              ),
              `보기: ${JSON.stringify(item.choices.map((c) => (c.kind === "text" ? c.text : c.image.alt)))} · 정답 ${item.answer}번`,
              `evidence: ${item.evidence}`,
              `notes: ${JSON.stringify(item.distractorNotes)}`,
              ...(issues.length
                ? [`앞의 답에서 고칠 것: ${issues.join(" / ")}`]
                : []),
            ].join("\n"),
          ),
        ),
      );
      if (!parsed.success) {
        issues = ["답의 꼴이 맞지 않습니다."];
        continue;
      }
      const { en, ko, evidence, notes } = parsed.data;
      const lines = item.lines.map((l, i) =>
        i === Number(index) ? { ...l, en, ko } : l,
      );
      const draft = {
        ...record.draft,
        item: { ...item, lines, evidence, distractorNotes: notes },
      };
      issues = checkBankItem(draft, indexes);
      if (en === line.en) issues.push("같은 줄입니다 — 다른 말로 쓰세요.");
      // 해설에 옮긴 말이 대본에 있던 것이면 새 대본에도 있어야 한다.
      const had = item.lines.map((l) => l.en).join(" ");
      const has = lines.map((l) => l.en).join(" ");
      for (const text of [
        item.evidence,
        ...item.distractorNotes,
        evidence,
        ...notes,
      ])
        for (const [, quote] of text.matchAll(/«([^»]*[a-z][^»]*)»/g))
          if (
            had.includes(quote) &&
            !has.includes(quote) &&
            [evidence, ...notes].some((t) => t.includes(`«${quote}»`))
          )
            issues.push(`해설의 «${quote}» 가 새 대본에 없습니다.`);
      if (issues.length) continue;
      indexes.bank.add(slot.id, spokenLines(draft));
      saveRecord({
        ...record,
        draft,
        issues: [],
        state: "open",
        relined: [...(record.relined ?? []), `${clip}@${last.get(set)!.at}`],
      });
      changed++;
      console.log(`${slot.id} ${clip}\n  «${line.en}»\n  → «${en}» (${ko})`);
      break;
    }
    if (issues.length)
      console.log(`${slot.id} ${clip}: 못 바꿈 — ${issues.join(" / ")}`);
  }
  console.log(`바꾼 줄 ${changed} · 대상 ${todo.length} · ${pool.summary()}`);
}

if (process.argv[1]?.endsWith("bank-reline.ts"))
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
