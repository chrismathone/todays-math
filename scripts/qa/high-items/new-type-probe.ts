/**
 * 새 유형 하나를 등록하지 않고 시험한다:
 *   npx tsx --conditions=react-server --tsconfig tsconfig.json scripts/qa/high-items/new-type-probe.ts \
 *     HC10403 @/lib/examStudy/families/high/common1/matrices/x03new <유형 키> [보일 문항 수]
 * 갈래 상한 · 답 상한은 `pickMore`의 어림(절반 · 삼분의 일)이고 갈래를 고르게 뽑지는 않는다 — 등록 뒤에는 덤프로 다시 본다.
 * each → test → 열쇠 · 갈래 상한 · 답 상한으로 고르고, 고른 것마다 검산(verifyDraft) · 표기 · 변조를 걸어 본다.
 */
import { createHighItemFamily } from "@/lib/examStudy/families/high/family";
import { machine } from "@/lib/examStudy/families/high/more";
import { verifyDraft } from "@/lib/examStudy/evidence";
import type { HighSpec } from "@/lib/examStudy/families/high/spec";
import { mutations } from "./mutations";

const [lesson, file, key, showN] = process.argv.slice(2);
async function main() {
  const mod = await import(file);
  const list = Object.values(mod).find((v) => Array.isArray(v)) as HighSpec[];
  const s = list.find((t) => t.key === key)!;
  const m = s.more!;
  const why = new Map<string, number>();
  const note = (k: string) => why.set(k, (why.get(k) ?? 0) + 1);
  const keys = new Set<string>();
  const branches = new Map<string, number>();
  const answers = new Map<string, number>();
  const want = m.count;
  const picked: unknown[][] = [];
  let tried = 0;
  for (const a of m.each() as Iterable<unknown[]>) {
    if (picked.length >= want) break;
    tried++;
    const t = m.test?.(...(a as never[]));
    if (t) {
      note(`test ${t}`);
      continue;
    }
    const ks = (m.same?.(...(a as never[])) ?? []) as string[];
    if (ks.some((k) => keys.has(k))) {
      note("열쇠");
      continue;
    }
    let item;
    try {
      item = s.make(...(a as never[]));
    } catch (e) {
      note(`던짐 ${(e as Error).message.slice(0, 60)}`);
      continue;
    }
    if ((branches.get(item.branch) ?? 0) >= Math.floor(want / 2)) {
      note("갈래 상한");
      continue;
    }
    if ((answers.get(item.answer) ?? 0) >= Math.floor(want / 3)) {
      note("답 상한");
      continue;
    }
    let f, d;
    try {
      f = createHighItemFamily(lesson, { ...s, args: [a] } as HighSpec);
      d = f.generate(0, 0);
    } catch (e) {
      note(`교정 ${(e as Error).message.split("\n").slice(1, 3).join(" ").slice(0, 90)}`);
      continue;
    }
    const r = verifyDraft(f, d);
    if (!r.valid) {
      note(`검산 ${String(r.errors).slice(0, 90)}`);
      continue;
    }
    const mm = [...machine([d.content, d.answer].join("\n")), ...machine([d.solution, JSON.stringify(d.rubric ?? "").replaceAll("\\\\", "\\")].join("\n"), true)];
    if (mm.length) {
      note(`표기 ${mm[0]}`);
      continue;
    }
    const mu = mutations(f, [d]);
    if (mu.length) {
      note(`변조 ${String(mu[0]).slice(0, 90)}`);
      continue;
    }
    for (const k of ks) keys.add(k);
    branches.set(item.branch, (branches.get(item.branch) ?? 0) + 1);
    answers.set(item.answer, (answers.get(item.answer) ?? 0) + 1);
    picked.push(a);
    if (picked.length <= Number(showN ?? 2)) {
      console.log(`--- ${JSON.stringify(a)} [${item.branch}]\n${d.content}\n정답: ${d.answer}\n${d.solution}`);
      if (d.rubric) console.log(JSON.stringify(d.rubric, null, 1).slice(0, 3000));
    }
  }
  console.log(`\n${key}: ${picked.length}/${want} (본 후보 ${tried})`, Object.fromEntries(branches), Object.fromEntries(answers));
  console.log([...why].sort((a, b) => b[1] - a[1]).slice(0, 12));
}
main();
