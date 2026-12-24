/**
 * 다섯 과목 새 판(`gapRevision/five`)을 저장된 행과 견주어 검사한다. DB 에 붙지 않는다.
 *
 *   npx tsx --conditions=react-server scripts/qa/high-gap-audit/five/check.ts <유형 자료 폴더> <새 판 파일 이름> [유형…] [--md <출력.md>] [--json <출력.json>]
 *
 * 유형 자료는 유형마다 저장된 행 · 검수 지적 · 연 여부를 담은 json 이다(저장소 밖). 새 판 파일은 `BOOK` 을 내보낸다.
 * «흠»은 고쳐야 하고 «눈여겨볼 것»은 사람이 판단한다.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { renderFigureSpec } from "../../../../src/lib/figure/renderFigureSpec";
import {
  FIVE_SEED,
  type FiveBook,
  UnusableVariant,
} from "../../../../src/lib/high/gapRevision/five/shared";
import { generateHighGapProblem } from "../../../../src/lib/high/gap";
import { HIGH_GAP_BOOK } from "../../../../src/lib/high/gap/shared";
import { notation } from "../replay";
import { faceOf, formsOf, type StoredForm } from "./forms";

type Stored = {
  v: number;
  형식: "객관식" | "단답형";
  "연 것": boolean;
  difficulty: string;
  content: string;
  answer: string;
  solution: string;
};
type TypeFile = { type: string; section: string; rows: Stored[] };
export type Made = {
  type: string;
  variant: number;
  questionType: "객관식" | "단답형";
  /** 그대로 = 저장된 행을 고치지 않고 연다 · 새 행 = 새 판의 행을 넣는다 */
  action: "그대로" | "새 행";
  externalId: string;
  oldExternalId: string | null;
  section: string;
  difficulty: string;
  branch: string;
  content: string;
  answer: string;
  solution: string;
  figureSvg: string | null;
  mistakes: readonly { value: string; why: string }[];
};

/** 보기의 값 — 분수 · 근호 · π 만 셈하고 모르는 글자가 있으면 null */
export function valueOf(tex: string): number | null {
  let s = tex.replace(/^\$|\$$/g, "").replaceAll(" ", "");
  for (let i = 0; i < 6; i += 1)
    s = s
      .replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))")
      .replace(/\\sqrt\{([^{}]*)\}/g, "R($1)");
  s = s
    .replaceAll("\\pi", "P")
    .replaceAll("\\times", "*")
    .replace(/\^\{([^{}]*)\}/g, "**($1)")
    .replaceAll("\\left", "")
    .replaceAll("\\right", "")
    .replace(/(\d|\)|P)(?=[(RP])/g, "$1*")
    .replace(/(\)|P)(?=\d)/g, "$1*");
  if (!/^[\d+\-*/().RP]+$/.test(s)) return null;
  try {
    const v = Number(new Function("R", "P", `return ${s}`)(Math.sqrt, Math.PI));
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const take = (name: string) => {
    const i = argv.indexOf(name);
    return i < 0 ? undefined : argv.splice(i, 2)[1];
  };
  // 한 유형이 여러 차시에 걸리면(GE-002) 차시마다 따로 내보낸 이름을 `--book` 으로 고른다.
  const [md, jsonOut, book] = [take("--md"), take("--json"), take("--book")];
  const [dir, name, ...only] = argv;
  if (!dir || !name)
    throw new Error("유형 자료 폴더와 새 판 파일 이름이 필요하다");
  const mod = (await import(
    path.resolve(`src/lib/high/gapRevision/five/${name}.ts`)
  )) as Record<string, FiveBook>;
  const BOOK = mod[book ?? "BOOK"];
  if (!BOOK) throw new Error(`${name}: ${book ?? "BOOK"} 을 내보내지 않는다`);
  const made: Made[] = [];
  const faults: string[] = [];
  const watch: string[] = [];
  const dropped: string[] = [];
  for (const type of only.length ? only : Object.keys(BOOK)) {
    const file = path.join(dir, `${type}.json`);
    if (!existsSync(file)) throw new Error(`유형 자료가 없다: ${type}`);
    const t = JSON.parse(readFileSync(file, "utf8")) as TypeFile;
    const entry = BOOK[type];
    if (!entry) {
      faults.push(`${type}: BOOK 에 없다`);
      continue;
    }
    const seed = entry.seed ?? FIVE_SEED;
    if (entry.section !== t.section)
      faults.push(`${type}: 처음 판의 차시는 ${t.section}`);
    const stored = new Map(t.rows.map((r) => [`${r.v}|${r.형식}`, r]));
    const stems = new Map<string, number>();
    for (const r of t.rows)
      if (r["연 것"]) {
        const spec = generateHighGapProblem(
          `${HIGH_GAP_BOOK}|${entry.section}|${type}`,
          seed,
          r.v,
        ).figureSpec;
        for (const builtIn of [false, true])
          stems.set(
            faceOf({ content: r.content, figureSpec: spec, builtIn }),
            r.v,
          );
      }
    const variants = [
      ...new Set(t.rows.map((r) => r.v)),
      ...(entry.extra ?? []),
    ].sort((a, b) => a - b);
    for (const v of variants) {
      const at = `${type} v${v}`;
      const olds = (["단답형", "객관식"] as const).map((k) =>
        stored.get(`${v}|${k}`),
      );
      if (olds.some((o) => o) && olds.every((o) => !o || o["연 것"])) continue;
      let spread;
      const form = (o: Stored | undefined): StoredForm | undefined =>
        o && { ...o, open: o["연 것"] };
      try {
        spread = formsOf(BOOK, type, v, {
          단답형: form(olds[0]),
          객관식: form(olds[1]),
        });
      } catch (e) {
        if (e instanceof UnusableVariant && entry.drop?.[v]) {
          if (olds.some((o) => o?.["연 것"]))
            faults.push(`${at}: 이미 연 짝이 있는데 발문을 버렸다`);
          dropped.push(`${at}: ${e.message}`);
          continue;
        }
        faults.push(`${at}: ${(e as Error).message}`);
        continue;
      }
      const { problem: p, builtIn } = spread;
      faults.push(...spread.faults.map((f) => `${at}: ${f}`));
      let svg: string | null = null;
      if (p.figureSpec) {
        const d = await renderFigureSpec(p.figureSpec as never);
        if (d.ok) svg = d.svg;
        else faults.push(`${at}: 그림을 못 그렸다`);
      }
      const same = faceOf({ ...p, builtIn });
      const other = stems.get(same);
      if (other !== undefined && other !== v)
        faults.push(`${at}: v${other} 와 발문이 같다`);
      stems.set(same, v);
      for (const f of spread.forms) {
        const kind = f.kind;
        const row: Made = {
          type,
          variant: v,
          questionType: kind,
          action: f.action,
          externalId: f.externalId,
          oldExternalId: f.oldExternalId,
          section: p.unitSection,
          difficulty: p.difficulty,
          branch: p.branch,
          content: f.content,
          answer: f.answer,
          solution: f.solution,
          figureSvg: svg,
          mistakes: kind === "객관식" ? p.mistakes : [],
        };
        for (const x of notation(row as never))
          if (!/^해설: 번호 매김 \s*[①②③④⑤]/.test(x))
            faults.push(`${at} ${kind}: ${x}`);
        if (kind === "객관식" && !builtIn) {
          const ans = valueOf(p.answer);
          const vals = p.distractors.map(valueOf);
          if (ans !== null)
            vals.forEach((x, i) => {
              if (x === null) return;
              const d = p.distractors[i]!;
              if (Math.abs(x - ans) < 1e-9)
                faults.push(`${at}: 오답 ${d} 의 값이 정답과 같다`);
              if (
                vals.some(
                  (y, j) => j < i && y !== null && Math.abs(x - y) < 1e-9,
                )
              )
                faults.push(`${at}: 오답 ${d} 와 값이 같은 보기가 있다`);
              if (ans > 0 && x <= 0)
                watch.push(`${at}: 정답은 양수인데 오답 ${d}`);
              else if (ans !== 0 && x !== 0) {
                const r = Math.abs(x / ans);
                if (r > 12 || r < 1 / 12)
                  watch.push(`${at}: 정답 ${p.answer} 와 크기가 먼 오답 ${d}`);
              }
            });
          for (const m of p.mistakes)
            if (!/다$/.test(m.why)) faults.push(`${at}: 까닭의 끝 «${m.why}»`);
        }
        made.push(row);
      }
    }
  }
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(made, null, 1) + "\n");
  if (md) {
    const out: string[] = [];
    let last = "";
    const byStem = new Map<string, Made[]>();
    for (const r of made) {
      const k = `${r.type}|${r.variant}`;
      byStem.set(k, [...(byStem.get(k) ?? []), r]);
    }
    for (const rs of byStem.values()) {
      const r = rs.find((x) => x.questionType === "객관식") ?? rs[0]!;
      if (r.type !== last) out.push(`# ${r.type} — ${r.section}`, "");
      last = r.type;
      out.push(
        `## v${r.variant} · ${r.difficulty} · ${rs.map((x) => `${x.questionType} ${x.action}`).join(" · ")}${r.figureSvg ? " · 그림 있음" : ""}`,
        r.content,
        `[정답] ${r.answer}`,
        ...(r.mistakes.length
          ? [
              `[오답의 까닭] ${r.mistakes.map((m) => `${m.value} ${m.why}`).join(" / ")}`,
            ]
          : []),
        `[해설] ${r.solution}`,
        "",
      );
    }
    writeFileSync(md, out.join("\n"));
  }
  const tally: Record<string, number> = {};
  for (const r of made) {
    const k = `${r.questionType} ${r.action}`;
    tally[k] = (tally[k] ?? 0) + 1;
  }
  console.log(
    JSON.stringify(
      { rows: made.length, tally, dropped, watch, faults },
      null,
      1,
    ),
  );
  if (faults.length) process.exitCode = 1;
}
main().catch((e: unknown) => {
  console.error(e);
  process.exitCode = 1;
});
