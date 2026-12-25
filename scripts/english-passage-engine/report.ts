/**
 * 지은 글과 문항을 사람이 읽는 검수본(HTML 한 장)으로 — 시험지 꼴 + 정답 · 해설 · 메타데이터.
 *
 *   npx tsx scripts/english-passage-engine/report.ts --grade 고1 --batch 1 --out <파일>
 *   npx tsx scripts/english-passage-engine/report.ts --grade 중1,중2,중3 --batch 1 --out <파일>
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  ENGLISH_ABILITY_DOMAIN_LABELS,
  ENGLISH_QUESTION_TYPE_LABELS,
} from "../../src/lib/exam-analysis/english/constants";
import {
  SUBTYPE_LABELS,
  THINKING_LABELS,
} from "../../src/lib/exam-analysis/english/question-evidence";
import { ENGLISH_ITEM_THEMES } from "../../src/contracts/englishItem.contract";
import { measureUnit } from "../../src/lib/english/passage-engine/check";
import {
  chartToDraw,
  DISTRACTOR_KINDS,
  markName,
  marksOf,
  originalsOf,
  showUnit,
  type ShownText,
  type Span,
} from "../../src/lib/english/passage-engine/item";
import { knownWords } from "../../src/lib/english/passage-engine/middle";
import {
  PASSAGE_FIELDS,
  planBatch,
} from "../../src/lib/english/passage-engine/plan";
import {
  isMiddle,
  LEVEL_KO,
  PASSAGE_GRADES,
  PASSAGE_TYPES,
  topicOf,
  typeSpec,
  type PassageGrade,
  type PassageLevel,
  type PassageType,
} from "../../src/lib/english/passage-engine/types";
import { vocabularyOf } from "../../src/lib/english/text/measure";
import { renderFigureSpec } from "../../src/lib/figure/renderFigureSpec";
import { READING_BANK_ROOT, type UnitRecord } from "./run";

const esc = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const CIRCLED = ["①", "②", "③", "④", "⑤"];
const spanHtml = (span: Span) => {
  if (span.kind === "text") return esc(span.text);
  if (span.kind === "under")
    return `${span.label ? `<b class="mark">${esc(span.label)}</b>` : ""}<u>${esc(span.text)}</u>`;
  if (span.kind === "point") return ` <b class="mark">${esc(span.label)}</b> `;
  return `${span.label ? `<b class="mark">${esc(span.label)}</b>` : ""}<span class="blank" aria-label="빈칸"></span>`;
};
const textHtml = ({ label, spans }: ShownText) => {
  const body = spans.map(spanHtml).join("");
  const paragraphs = body.split(/\n+/).filter((part) => part.trim());
  return `<div class="text">${label ? `<b class="part">${esc(label)}</b>` : ""}${paragraphs.map((p) => `<p>${p}</p>`).join("")}</div>`;
};
const percent = (value: number | null) =>
  value === null ? "—" : `${Math.round(value * 100)}%`;
const row = (name: string, value: string) =>
  `<div><dt>${name}</dt><dd>${esc(value)}</dd></div>`;

async function unitHtml(record: UnitRecord): Promise<string> {
  const { slot, scenario, rounds, state } = record;
  const draft = record.draft!;
  const shown = showUnit(slot, draft);
  const measured = measureUnit(slot, draft);
  let chart = "";
  if (draft.chart) {
    const drawn = await renderFigureSpec(chartToDraw(draft.chart));
    chart = drawn.ok
      ? `<figure>${drawn.svg}</figure>`
      : `<p class="warn">도표를 그리지 못했습니다: ${esc(drawn.error)}</p>`;
  }
  const questions = shown.questions.map((question) => {
    const { q, type, stem, box, choices, answer, answerText } = question;
    const written = draft.questions.find((one) => one.q === q)!;
    const planned = slot.questions.find((one) => one.q === q)!;
    const spec = typeSpec(type);
    const size = measured.questions.find((one) => one.q === q)!;
    const isMark = spec.shape === "mark";
    const marks = marksOf(draft, q);
    const nameOf = (n: number | null) =>
      isMark ? markName(slot, draft, q, n ?? 0) : "";
    const why = [...written.distractors]
      .sort(
        (a, b) =>
          question.marks.indexOf(nameOf(a.n)) -
          question.marks.indexOf(nameOf(b.n)),
      )
      .map(({ n, text, kind, why: reason }) => {
        const said =
          text ?? marks.find(({ key }) => key === String(n))?.shown ?? "";
        const name = isMark ? `${nameOf(n)} ${said || "자리"}` : said;
        return `<li><q>${esc(name.length > 70 ? `${name.slice(0, 68)}…` : name)}</q> ${esc(reason)}${kind === "fits" ? "" : ` <i>${esc(DISTRACTOR_KINDS[kind])}</i>`}</li>`;
      })
      .join("");
    const first = rounds[0]?.right.find((one) => one.q === q);
    return `<section class="question" data-type="${type}" data-level="${planned.level}">
<h3>${shown.questions.length > 1 ? `<span class="no">${q}</span>` : ""}${esc(stem)}</h3>
${box.map((text) => `<p class="box">${esc(text)}</p>`).join("")}
${choices.length ? `<ol class="choices${choices.every((c) => c.length < 16) ? " short" : ""}">${choices.map((choice, i) => `<li${i === answer - 1 ? ' class="right"' : ""}><span>${CIRCLED[i]}</span> ${esc(choice)}</li>`).join("")}</ol>` : ""}
<div class="answer">
<p class="key"><b>정답</b> ${answer ? `${isMark ? question.marks[answer - 1] : CIRCLED[answer - 1]} ` : ""}${esc(answer && !isMark ? "" : answerText)}</p>
<p>${esc(written.explanation)}</p>
${why ? `<details><summary>오답 까닭</summary><ul>${why}</ul></details>` : ""}
${
  written.open
    ? `<details><summary>인정 답 · 채점 기준</summary><ul>${written.open.accepted.flatMap((list, i) => (list.length ? [`<li>${esc(written.open!.answers[i])} — ${esc(list.join(" / "))}</li>`] : [])).join("")}${written.open.criteria.map(({ what, share }) => `<li>${esc(what)} ${share}%</li>`).join("")}</ul></details>`
    : ""
}
<details><summary>메타데이터</summary><dl>
${row("유형", `${spec.ko} · ${LEVEL_KO[planned.level]}(${written.level}/5) — ${written.levelReason}`)}
${row("분석 영역", `${ENGLISH_QUESTION_TYPE_LABELS[spec.area]} · ${SUBTYPE_LABELS[spec.subtype]}`)}
${row("평가 능력", `${ENGLISH_ABILITY_DOMAIN_LABELS[spec.ability]} · 요구 사고 ${THINKING_LABELS[spec.thinking]}`)}
${row("단원", topicOf(slot.grade, type, slot.grammarTopic) ?? "단원표 밖")}
${row("확인하는 것", written.skills.join(" · "))}
${row("근거", `${written.evidence.join(" / ")}${size.evidenceAt === null ? "" : ` (글의 ${percent(size.evidenceAt)} 지점)`}`)}
${size.answerOverlap === null ? "" : row("본문 낱말 겹침", `정답 ${percent(size.answerOverlap)} · 오답 가운데 가장 많은 것 ${percent(size.distractorOverlap)}`)}
${first ? row("답을 안 보고 푼 첫 결과", first.ok ? "맞음" : `틀림(${first.answer ? `${first.answer}번` : first.written.join(" / ") || "답 없음"}) — 고친 뒤 다시 풂`) : ""}
</dl></details>
</div></section>`;
  });
  const names = shown.questions.map(({ type, q }) => {
    const { level } = slot.questions.find((one) => one.q === q)!;
    return `${typeSpec(type).ko} ${LEVEL_KO[level]}`;
  });
  const { targets, shape, readingGrade } = measured;
  const vocabulary = isMiddle(slot.grade)
    ? vocabularyOf(originalsOf(draft), knownWords(slot.grade))
    : measured.vocabulary;
  return `<article class="unit" id="u${slot.id}" data-grade="${slot.grade}" data-types="${slot.questions.map(({ type }) => type).join(" ")}" data-levels="${slot.questions.map(({ level }) => level).join(" ")}">
<header><h2>${isMiddle(slot.grade) ? `${slot.grade} ` : ""}${slot.number}. ${esc(names.join(" · "))}</h2><p>${esc(scenario.situation)}${state === "passed" ? "" : ' <strong class="warn">검수를 다 지나지 못함</strong>'}</p></header>
<div class="sheet"><div class="passage">${chart}${shown.texts.map(textHtml).join("")}${draft.notes.length ? `<p class="notes">${draft.notes.map(({ word, ko }) => `* ${esc(word)}: ${esc(ko)}`).join("&emsp;")}</p>` : ""}</div>
<div class="questions">${questions.join("")}</div></div>
<div class="more">
<details><summary>해석</summary><table>${draft.translation.map(({ en, ko }) => `<tr><td lang="en">${esc(en)}</td><td>${esc(ko)}</td></tr>`).join("")}</table></details>
<details><summary>낱말 · 구문</summary><ul class="words">${draft.glossary.map(({ word, ko }) => `<li><b lang="en">${esc(word)}</b> ${esc(ko)}</li>`).join("")}</ul><ul>${draft.structures.map(({ en, ko }) => `<li><span lang="en">${esc(en)}</span> — ${esc(ko)}</li>`).join("")}</ul></details>
<details><summary>글의 메타데이터</summary><dl>
${row("분야 · 소재", `${slot.field ? `${PASSAGE_FIELDS[slot.field][0]} · ` : ""}${ENGLISH_ITEM_THEMES[slot.theme]}`)}
${row("크기", `${shape.words}낱말 · ${shape.sentences}문장 · 한 문장 평균 ${shape.averageSentenceWords}낱말 · 미국 학년 ${readingGrade ?? "—"}`)}
${row(isMiddle(slot.grade) ? `${slot.grade}까지의 낱말 밖` : "기본 어휘 밖", `${percent(vocabulary.beyondBasicShare)}${vocabulary.hardWords.length ? ` — ${vocabulary.hardWords.join(", ")}` : ""}`)}
${row("심은 필수 낱말", targets.words.join(", "))}
${row("심은 숙어", targets.phrases.join(" / "))}
${row("익힐 문법", slot.grammarTopic)}
${row("글이 하려는 말", scenario.point)}
${draft.claims.length ? row("사실로 말하는 것", draft.claims.join(" / ")) : ""}
</dl></details>
${rounds.some(({ issues }) => issues.length) ? `<details><summary>검수에서 고친 것</summary><ul>${rounds.flatMap(({ issues }) => issues.map((issue) => `<li>${esc(issue)}</li>`)).join("")}</ul></details>` : ""}
</div></article>`;
}

const CSS = readFileSync(
  path.join("scripts/english-passage-engine", "report.css"),
  "utf8",
);
const JS = `{
const $=(id)=>document.getElementById(id),units=[...document.querySelectorAll('.unit')];
const draw=()=>{const t=$('type').value,l=$('level').value,g=$('grade')?.value;let n=0;
for(const u of units){const hit=(!g||u.dataset.grade===g)&&[...u.querySelectorAll('.question')].some(q=>(!t||q.dataset.type===t)&&(!l||q.dataset.level===l));u.hidden=!hit;if(hit)n++}
$('count').textContent='글 '+n+'편'};
$('grade')?.addEventListener('change',draw);$('type').addEventListener('change',draw);$('level').addEventListener('change',draw);
$('answers').addEventListener('change',e=>document.body.classList.toggle('hide',!e.target.checked));
draw();}`;

/** 유형 × 난이도마다 문항이 몇인가 — 빈 칸은 이 묶음에 없는 자리다 */
function coverageHtml(records: UnitRecord[], grades: PassageGrade[]): string {
  const levels = Object.entries(LEVEL_KO) as [PassageLevel, string][];
  const all = records.flatMap(({ slot }) =>
    slot.questions.map(({ type, level }) => `${slot.grade}|${type}|${level}`),
  );
  const count = (...key: string[]) =>
    all.filter((one) => one === key.join("|")).length;
  const rows = (Object.keys(PASSAGE_TYPES) as PassageType[]).filter((type) =>
    all.some((one) => one.split("|")[1] === type),
  );
  return `<details class="coverage"><summary>유형 · 난이도마다의 문항 수</summary><div class="scroll"><table>
<thead><tr><th rowspan="2" scope="col">유형</th>${grades.map((grade) => `<th colspan="3" scope="colgroup">${grade}</th>`).join("")}</tr>
<tr>${grades.map(() => levels.map(([, ko]) => `<th scope="col">${ko}</th>`).join("")).join("")}</tr></thead>
<tbody>${rows.map((type) => `<tr><th scope="row">${typeSpec(type).ko}</th>${grades.map((grade) => levels.map(([level]) => `<td>${count(grade, type, level) || ""}</td>`).join("")).join("")}</tr>`).join("")}</tbody>
</table></div></details>`;
}

async function main() {
  const value = (flag: string) => {
    const at = process.argv.indexOf(flag);
    return at < 0 ? null : (process.argv[at + 1]?.normalize("NFC") ?? null);
  };
  const wanted = value("--grade")?.split(",") ?? [];
  const grades = PASSAGE_GRADES.filter((g) => wanted.includes(g));
  const batch = Number(value("--batch"));
  const out = value("--out");
  if (!grades.length || !batch || !out)
    throw new Error("--grade · --batch · --out 을 주세요.");
  const records = grades.flatMap((grade) =>
    planBatch(grade, batch).flatMap(({ id }) => {
      const file = path.join(
        READING_BANK_ROOT,
        grade,
        String(batch),
        `${id}.json`,
      );
      if (!existsSync(file)) return [];
      const record = JSON.parse(readFileSync(file, "utf8")) as UnitRecord;
      return record.draft ? [record] : [];
    }),
  );
  const all = records.flatMap(({ slot }) => slot.questions);
  const first = records.flatMap(({ rounds }) => rounds[0]?.right ?? []);
  const passed = records.filter(({ state }) => state === "passed");
  const types = [...new Set(all.map(({ type }) => type))];
  const stat = (name: string, number: string) =>
    `<div><b>${number}</b><span>${name}</span></div>`;
  const body = [];
  for (const record of records) body.push(await unitHtml(record));
  const title =
    grades.length > 1
      ? `${grades[0]} ~ ${grades.at(-1)} 지문 ${batch}묶음씩`
      : `${grades[0]} 지문 ${batch}묶음`;
  writeFileSync(
    out,
    `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<meta name="claude:search" content="${grades.every(isMiddle) ? "중학생용" : "고등학생용"} 영어 독해 문항의 검수본입니다. 글과 문항을 시험지 꼴로 보고 정답 · 해설 · 메타데이터를 펼쳐 읽으며, 유형과 난이도로 고를 수 있습니다.">
<style>${CSS}</style></head><body>
<div class="top"><div class="wrap"><h1>${title}, 문항 ${all.length}개</h1>
<div class="stats">${stat("글", `${records.length}편`)}${stat("검수를 다 지난 글", `${passed.length}편`)}${stat("답을 안 보고 푼 첫 결과", `${first.filter(({ ok }) => ok).length}/${first.length} 맞음`)}${stat("한 번에 지난 글", `${records.filter(({ rounds }) => rounds[0] && !rounds[0].issues.length).length}편`)}</div></div></div>
<div class="bar"><div class="wrap">${grades.length > 1 ? `<label for="grade">학년</label><select id="grade"><option value="">모두</option>${grades.map((grade) => `<option>${grade}</option>`).join("")}</select>` : ""}<label for="type">유형</label><select id="type"><option value="">모두</option>${types.map((type) => `<option value="${type}">${typeSpec(type).ko}</option>`).join("")}</select>
<label for="level">난이도</label><select id="level"><option value="">모두</option>${Object.entries(
      LEVEL_KO,
    )
      .map(([key, ko]) => `<option value="${key}">${ko}</option>`)
      .join("")}</select>
<label class="check"><input type="checkbox" id="answers" checked> 정답 · 해설</label><span id="count"></span></div></div>
<main class="wrap">${coverageHtml(records, grades)}${body.join("\n")}</main>
<script>${JS}</script></body></html>\n`,
  );
  console.log(`${out} — 글 ${records.length} · 문항 ${all.length}`);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
