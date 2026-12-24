/**
 * 엔진이 만든 문항을 사람이 읽는 검수본(HTML 한 장)으로 — 유형마다 몇 개씩, 시험지 꼴 + 정답 · 해설. 받아 둔 초안으로 바꾼 해설은 그렇다고 적는다.
 *
 *   npx tsx scripts/english-item-engine/report.ts --dir <make.ts 의 --out 폴더> --out <파일> [--per 5] [--many 고1-5-20]
 *
 * `--dir` 에 `solved.json` 이 있으면 답을 가리고 푼 결과도 적는다. `--many` 는 그 글 하나에서 어법 문항을 여럿 뽑아 보인다.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { asUnit, makeMany } from "../../src/lib/english/item-engine/generate";
import { preparePassage } from "../../src/lib/english/item-engine/passage";
import {
  marksOf,
  originalsOf,
  showUnit,
  type ShownText,
  type Span,
} from "../../src/lib/english/passage-engine/item";
import { typeSpec } from "../../src/lib/english/passage-engine/types";
import { bankTexts, type EngineRecord } from "./make";
import type { Solved } from "./solve";

const esc = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const CIRCLED = ["①", "②", "③", "④", "⑤"];
const mark = (label: string) =>
  label ? `<b class="mark">${esc(label)}</b>` : "";
const spanHtml = (span: Span) => {
  if (span.kind === "text") return esc(span.text);
  if (span.kind === "under")
    return `${mark(span.label)}<u>${esc(span.text)}</u>`;
  if (span.kind === "point") return ` ${mark(span.label)} `;
  return `${mark(span.label)}<span class="blank" aria-label="빈칸"></span>`;
};
const textHtml = ({ label, spans }: ShownText) =>
  `<div class="text">${label ? `<b class="part">${esc(label)}</b>` : ""}${spans
    .map(spanHtml)
    .join("")
    .split(/\n+/)
    .filter((part) => part.trim())
    .map((part) => `<p>${part}</p>`)
    .join("")}</div>`;

function unitHtml(record: EngineRecord, no: number): string {
  const { slot, draft, type, level, told } = record;
  const shown = showUnit(slot, draft);
  const [question] = shown.questions;
  const [written] = draft.questions;
  const isMark = typeSpec(type).shape === "mark";
  const marks = marksOf(draft, 1);
  const why = written.distractors
    .map(({ n, why: reason }) => {
      const said = marks.find(({ key }) => key === String(n))?.shown ?? "";
      return `<li>${CIRCLED[(n ?? 1) - 1]} ${said ? `<q>${esc(said)}</q> ` : ""}${esc(reason)}</li>`;
    })
    .join("");
  const { answer, answerText, choices } = question;
  const accepted = written.open?.accepted.flat() ?? [];
  return `<article class="unit question" id="q${no}" data-type="${type}">
<header><h2>${no}. ${typeSpec(type).ko}</h2><p>난이도 ${level}/5 · ${esc(written.levelReason)}${told ? " · 해설은 AI가 쓴 초안" : ""}</p></header>
<div class="sheet"><div class="passage">${shown.texts.map(textHtml).join("")}</div>
<div><h3>${esc(question.stem)}</h3>
${question.box.map((text) => `<p class="box">${esc(text)}</p>`).join("")}
${choices.length ? `<ol class="choices${choices.every((c) => c.length < 16) ? " short" : ""}">${choices.map((choice, i) => `<li${i === answer - 1 ? ' class="right"' : ""}><span>${CIRCLED[i]}</span> ${esc(choice)}</li>`).join("")}</ol>` : ""}
<div class="answer"><p class="key"><b>정답</b> ${answer ? (isMark ? question.marks[answer - 1] : CIRCLED[answer - 1]) : ""} ${answer && !isMark ? "" : esc(answerText)}</p>
${accepted.length ? `<p>인정 답: ${esc(accepted.join(" / "))}</p>` : ""}
<p>${esc(written.explanation)}</p>
${why ? `<details><summary>나머지 넷의 까닭</summary><ul>${why}</ul></details>` : ""}</div></div></div></article>`;
}

/** 글 하나에서 묻는 것이 서로 다른 어법 문항들 */
function manyHtml(id: string): string {
  const unit = bankTexts(id.split("-")[0], null).find(
    ({ slot }) => slot.id === id,
  );
  if (!unit) throw new Error(`은행에 없는 글입니다: ${id}`);
  const passage = preparePassage({
    id,
    text: originalsOf(unit.draft)[0],
    translation: unit.draft.translation,
  });
  const rows = makeMany("grammar", passage, 8, { seed: 1 }).map((made) => {
    const { draft } = asUnit(made, unit.slot, unit.draft);
    const odd = marksOf(draft, 1).find(
      ({ shown, original }) => shown !== original,
    )!;
    const [sentence] = made.question.evidence;
    const at = sentence.indexOf(odd.original);
    return { made, odd, sentence, at };
  });
  return `<section class="many"><h2>글 하나에서 어법 문항 ${rows.length}개</h2>
<p>같은 글을 다른 씨앗으로 부른 것입니다. 밑줄이 틀린 자리이고, 문항마다 나머지 밑줄 넷도 다릅니다.</p>
<ol>${rows
    .map(
      ({ made, odd, sentence, at }) =>
        `<li><p lang="en">${esc(sentence.slice(0, at))}<u>${esc(odd.shown)}</u>${esc(sentence.slice(at + odd.original.length))}</p><p class="fix">${esc(odd.shown)} → <b>${esc(odd.original)}</b> · ${esc(made.question.skills[0])}</p></li>`,
    )
    .join("")}</ol></section>`;
}

/** 지문 검수본의 차림에 더하는 것 */
const MORE = `.many{padding-block:36px;border-bottom:1px solid var(--line)}.many h2{margin:0 0 4px;font-size:21px}.many>p{margin:0 0 14px;color:var(--muted)}.many ol{margin:0;padding-left:1.6em;display:grid;gap:12px 40px}.many li p{margin:0}.many li p:first-child{font-family:"Times New Roman",Times,serif;font-size:17px}.many u{text-decoration-color:var(--accent);text-decoration-thickness:2px;text-underline-offset:4px}.fix{font-size:15px;color:var(--muted)}.fix b{color:var(--accent)}@media(min-width:980px){.many ol{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}`;
const JS = `{
const $=(id)=>document.getElementById(id),units=[...document.querySelectorAll('.unit')];
const draw=()=>{const t=$('type').value;let n=0;for(const u of units){u.hidden=!!t&&u.dataset.type!==t;if(!u.hidden)n++}
$('count').textContent='문항 '+n+'개'};
$('type').addEventListener('change',draw);
$('answers').addEventListener('change',e=>document.body.classList.toggle('hide',!e.target.checked));
draw();}`;

function main() {
  const value = (flag: string) => {
    const at = process.argv.indexOf(flag);
    return at < 0 ? null : (process.argv[at + 1]?.normalize("NFC") ?? null);
  };
  const dir = value("--dir");
  const out = value("--out");
  if (!dir || !out) throw new Error("--dir · --out 을 주세요.");
  const per = Number(value("--per") ?? 5);
  const many = value("--many");
  const items = JSON.parse(
    readFileSync(path.join(dir, "items.json"), "utf8"),
  ) as EngineRecord[];
  const solvedAt = path.join(dir, "solved.json");
  const solved = existsSync(solvedAt)
    ? (JSON.parse(readFileSync(solvedAt, "utf8")) as Solved[])
    : [];
  const types = [...new Set(items.map(({ type }) => type))];
  // 유형마다 목록의 처음부터 끝까지 고르게 — 좋은 것만 골라 보이지 않는다
  const picked = types.flatMap((type) => {
    const own = items.filter((one) => one.type === type);
    const count = Math.min(per, own.length);
    return Array.from(
      { length: count },
      (_, i) => own[Math.floor((i * own.length) / count)],
    );
  });
  const stat = (name: string, number: string) =>
    `<div><b>${number}</b><span>${name}</span></div>`;
  const title = "영어 문항 엔진 검수본";
  writeFileSync(
    out,
    `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<meta name="claude:search" content="코드가 만든 고등학교 영어 문항의 검수본입니다. 순서 · 삽입 · 어법 · 단어 배열 · 어형 바꾸기를 시험지 꼴로 보고 정답과 해설을 펼쳐 읽으며, 유형으로 고를 수 있습니다.">
<style>${readFileSync(path.join("scripts/english-passage-engine", "report.css"), "utf8")}${MORE}</style></head><body>
<div class="top"><div class="wrap"><h1>코드가 만든 영어 문항</h1>
<div class="stats">${stat("만드는 유형", `${types.length}가지`)}${stat("이번에 만든 문항", `${items.length}개`)}${solved.length ? stat("AI가 답을 모르고 푼 결과", `${solved.filter(({ right }) => right).length}/${solved.length} 맞음`) : ""}${stat("여기 실은 문항", `${picked.length}개`)}</div></div></div>
<div class="bar"><div class="wrap"><label for="type">유형</label><select id="type"><option value="">모두</option>${types.map((type) => `<option value="${type}">${typeSpec(type).ko}</option>`).join("")}</select>
<label class="check"><input type="checkbox" id="answers" checked> 정답 · 해설</label><span id="count"></span></div></div>
<main class="wrap">${many ? manyHtml(many) : ""}${picked.map((one, i) => unitHtml(one, i + 1)).join("\n")}</main>
<script>${JS}</script></body></html>\n`,
  );
  console.log(`${out} — 문항 ${picked.length}/${items.length}`);
}
main();
