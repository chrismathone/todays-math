/**
 * 서술형 «짧은 풀이»의 기계 문 — 원장님 2026-12-22 «이정도 해설이면 되는거 아닌가»(3~6줄) · «긴 풀이부터 줄이는 작업 시작해».
 *
 *   npx tsx --conditions=react-server scripts/qa/brief-solutions/gate.ts <입력.json> <출력.json>
 *
 * 입력은 `[{ key, content, answer, body, … }]`, 출력은 `[{ key, text }]`. DB 를 보지 않는다.
 * 여기서 보는 것은 길이 · 표기 · 셈뿐이다. 논리가 맞는지는 쓴 사람이 아닌 검토자가 발문에서 다시 푼다.
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import katex from "katex";
import { josaFaults } from "../../../src/lib/elementary/rules";
import { checkNumericProof } from "../../../src/lib/examStudy/families/reasoning/numericProof";
import { checkSolutionProse } from "../../../src/lib/examStudy/families/reasoning/proofread";
import { reasoningJosa } from "../../../src/lib/examStudy/families/reasoning/reasoningJosa";
import { deadBackslashHits } from "../../../src/lib/problem/latexIntegrity";
import { splitSolutionSteps } from "../../../src/lib/solutionSteps";

export const MAX_SENTENCES = 8;
export const MAX_VISIBLE = 360;

/** 지면에 보이는 글자 수 — 수식 명령과 괄호를 뺀다. */
export const visibleLength = (text: string) =>
  text.replace(/\\[a-zA-Z]+|\\.|[{}$^_\s]/g, "").length;

export function briefFaults(text: string): string[] {
  const faults: string[] = [];
  const steps = splitSolutionSteps(text);
  if (steps.length < 2 || steps.length > MAX_SENTENCES)
    faults.push(`문장 ${steps.length}개`);
  if (visibleLength(text) > MAX_VISIBLE)
    faults.push(`글자 ${visibleLength(text)}`);
  if (text !== text.trim() || /\n\s*\n/.test(text)) faults.push("빈 줄");
  if (text.includes("채점 기준")) faults.push("채점 기준이 섞임");
  if ((text.match(/\$/g) ?? []).length % 2 || text.includes("$$"))
    faults.push("수식 경계");
  const prose = text.replace(/\$[^$\n]*\$/g, " ");
  if (/[\d°\\]/.test(prose)) faults.push("수식 밖의 숫자 · 명령");
  const dead = deadBackslashHits(text);
  if (dead.length) faults.push(`역슬래시 빠짐 ${dead.join(" ")}`);
  try {
    checkSolutionProse(steps);
  } catch (error) {
    faults.push((error as Error).message);
  }
  if (reasoningJosa(text) !== text) faults.push("수식 뒤 조사");
  faults.push(...josaFaults(text));
  for (const [, formula] of text.matchAll(/\$([^$\n]+)\$/g)) {
    try {
      katex.renderToString(formula, { strict: "error", throwOnError: true });
      checkNumericProof(formula);
    } catch (error) {
      faults.push(`${formula} — ${(error as Error).message.slice(0, 120)}`);
    }
  }
  return faults;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
  const input: { key: string }[] = read(process.argv[2]!);
  const output: { key: string; text: string }[] = read(process.argv[3]!);
  const texts = new Map(output.map((row) => [row.key, row.text]));
  let bad = 0;
  const report = (key: string, faults: string[]) => {
    if (faults.length === 0) return;
    bad++;
    console.log(key, "|", faults.join(" | "));
  };
  if (texts.size !== output.length) report("-", ["열쇠가 겹친다"]);
  for (const { key } of input) {
    const text = texts.get(key);
    texts.delete(key);
    report(key, text ? briefFaults(text) : ["풀이가 없다"]);
  }
  for (const key of texts.keys()) report(key, ["입력에 없다"]);
  console.log(`${input.length}개 가운데 걸린 것 ${bad}개`);
  process.exitCode = bad ? 1 : 0;
}
