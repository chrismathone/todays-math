import {
  eq,
  sideLatex,
  toLatex,
  type Eq,
  type Term,
} from "../../../src/lib/stepwise/equation";
import {
  solvePath,
  STEP_KINDS,
  STEP_KIND_LABEL,
  type StepKind,
} from "../../../src/lib/stepwise/generate";
import { neg } from "../../../src/lib/stepwise/rational";
import { scenes, sceneSession } from "./fixtures";
import { readEquation, readTerms } from "./parse";
import { hintNames, nextHints, type Session } from "./session";

const variants = [
  {
    name: "공책 줄 쓰기",
    method: "빈 줄에 식을 쓰고 넣어요.",
    taps: "7번",
    record: "줄마다 쓴 힌트와 틀린 줄의 까닭 표지",
    tradeoff: "매번 등호와 같은 항까지 다시 써요.",
  },
  {
    name: "앞 줄 고쳐 쓰기",
    method: "앞 줄에서 바꿀 항을 누르고 고쳐요.",
    taps: "6번",
    record: "줄마다 쓴 힌트와 틀린 줄의 까닭 표지",
    tradeoff: "바뀌지 않은 항을 놓치거나 앞 줄을 그대로 넣기 쉬워요.",
  },
  {
    name: "할 일 먼저",
    method: "할 일을 고른 뒤 빈 줄에 식을 써요.",
    taps: "8번",
    record: "줄마다 쓴 힌트, 까닭 표지와 고른 할 일",
    tradeoff: "가능한 일이 늘 보여서 학생 혼자 떠올리는 부담은 줄어요.",
  },
  {
    name: "종이에 풀고 화면은 답지",
    method: "공책에 풀고 화면에는 마지막 수만 써요.",
    taps: "줄 입력 없음 · 답 2번",
    record: "답지 줄마다 쓴 힌트와 답을 넣은 결과",
    tradeoff: "종이에 쓴 풀이와 어떤 줄에서 틀렸는지는 화면에 남지 않아요.",
  },
  {
    name: "식 조각 옮기기",
    method: "항을 옮기고 부호와 수를 직접 고쳐요.",
    taps: "8번",
    record: "줄마다 쓴 힌트와 틀린 줄의 까닭 표지",
    tradeoff: "괄호를 풀거나 여러 항을 바꾸면 조각 조작이 늘어요.",
  },
];

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const student = $("#student");
const variantSelect = $<HTMLSelectElement>("#variant");
const sceneSelect = $<HTMLSelectElement>("#scene");
const deviceSelect = $<HTMLSelectElement>("#device");
const escape = (raw: string) =>
  raw.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]!,
  );
const plain = (latex: string) =>
  latex.replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "$1/$2").replaceAll("-", "−");
const math = (latex: string) =>
  `<span class="math">${escape(plain(latex)).replaceAll("x", "<i>x</i>")}</span>`;
const prose = (text: string) =>
  text
    .split("$")
    .map((part, i) => (i % 2 ? math(part) : escape(part)))
    .join("");
const formula = (value: Eq) => math(toLatex(value));
const signedTerm = (term: Term, index: number) => {
  const token = sideLatex([term]);
  return index && !token.startsWith("-") ? `+${token}` : token;
};
const keyboardKeys = [
  "7",
  "8",
  "9",
  "x",
  "(",
  ")",
  "4",
  "5",
  "6",
  "+",
  "−",
  "=",
  "1",
  "2",
  "3",
  "0",
  "지우기",
];
// Six columns: read left to right as 1–6, then 7–9 · 0 · − · 지우기.
const numberKeys = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "0",
  "−",
  "지우기",
];

let session: Session;
let draft = "";
let selectedSpan: { side: number; index: number } | null = null;
let chipSides: [Term[], Term[]];
let selection: Chip | null = null;
let chipEdit: {
  value: string;
  side: number;
  indices: number[];
  error?: string;
} | null = null;
type Chip = { side: number; index: number };

variantSelect.innerHTML = variants
  .map(({ name }, i) => `<option value="${i + 1}">W${i + 1} · ${name}</option>`)
  .join("");
sceneSelect.innerHTML = scenes
  .map(([value, label]) => `<option value="${value}">${label}</option>`)
  .join("");
deviceSelect.value = matchMedia("(max-width: 600px)").matches ? "phone" : "pc";

function previewInfo() {
  const info = variants[session.variant - 1];
  $("#review").innerHTML = `<h2>${info.name}</h2><dl>
    <dt>입력 방법</dt><dd>${info.method}</dd>
    <dt>폰 누름 수</dt><dd>${math("2x - 6 = 4")} · <strong>${info.taps}</strong></dd>
    <dt>줄 검사</dt><dd>${session.paper ? "마지막 답만 확인해요." : "넣을 때마다 앞 줄과 견줘요."}</dd>
    <dt>교사가 볼 기록</dt><dd>${info.record}</dd>
    <dt>약점</dt><dd>${info.tradeoff}</dd></dl>`;
}

function resetEditor(value = "") {
  const source = readEquation(value)?.equation ?? session.before;
  draft = value
    ? plain(value)
    : session.variant === 2
      ? plain(toLatex(source))
      : "";
  selectedSpan = null;
  chipSides = [[...source.l], [...source.r]];
  selection = null;
  chipEdit = null;
}

function loadScene() {
  const fixture = sceneSession(
    Number(variantSelect.value) as Session["variant"],
    sceneSelect.value,
  );
  session = fixture.session;
  resetEditor(fixture.draft);
  previewInfo();
  draw();
}

function keypad(mode: "equation" | "number" | "term") {
  const keys =
    mode === "number"
      ? numberKeys
      : keyboardKeys.filter((key) => mode !== "term" || key !== "=");
  return `<div class="keypad ${mode === "number" ? "number-pad" : ""}" role="group" aria-label="수식 자판">${keys
    .map(
      (key) =>
        `<button type="button" class="button key${key === "지우기" ? " erase" : ""}" data-key="${key}">${key === "x" ? "<i>x</i>" : key}</button>`,
    )
    .join("")}</div>`;
}

function hints(
  depth: number,
  tried: boolean,
  before: Eq,
  paperIndex?: number,
  choosing = false,
) {
  const info = nextHints(before);
  const next = depth + 1;
  const rows = [
    prose(info.goal),
    prose(info.method),
    `${formula(info.equation)} ${ruleNote(info.note)}`,
  ];
  return `<div class="hints" aria-label="힌트 사다리">
    ${rows
      .map((content, index) => {
        const level = index + 1;
        const open = level <= depth;
        const status = open
          ? "열림"
          : level > 1 && !tried
            ? paperIndex === undefined
              ? "한 번 써 보면 열려요"
              : "답을 한 번 넣으면 열려요"
            : level > 1 && choosing
              ? "할 일을 고르면 보여요"
              : level === next
                ? "열 수 있어요"
                : "앞 힌트부터 열어요";
        return `<div class="hint-row${open ? " hint-open" : ""}"><span class="hint-label"><span>${level}</span> ${hintNames[level]}</span><span class="hint-content">${open ? content : status}</span></div>`;
      })
      .join("")}
    ${depth < 3 ? `<button type="button" class="button hint-button" data-action="${paperIndex === undefined ? "hint" : "paper-hint"}"${paperIndex === undefined ? "" : ` data-index="${paperIndex}"`} ${next > 1 && (!tried || choosing) ? "disabled" : ""}>힌트 ${next} 열기</button>` : ""}
  </div>`;
}

function ruleNote(note?: ReturnType<typeof nextHints>["note"]) {
  return note
    ? `<span class="stepNote"><span class="rule">${note.rule}</span> ${prose(note.act)}</span>`
    : "";
}

function homework() {
  return `<section class="answer-sheet" aria-label="답지"><h3>답지</h3>${session.paperLines
    .map(
      (line, index) =>
        `<div class="paper-line"><button type="button" class="paper-toggle" data-action="paper-toggle" data-index="${index}" aria-expanded="${line.open}" aria-controls="paper-${index}">
      <span>${index + 1}번째 줄</span>${line.hint === 3 ? '<span class="tag tagHelp">본 줄</span>' : ""}<span class="caret" aria-hidden="true">${line.open ? "−" : "+"}</span>
    </button><div id="paper-${index}"${line.open ? "" : " hidden"}>${line.open ? hints(line.hint, session.paperAttempts.length > 0, line.before, index) : ""}</div></div>`,
    )
    .join("")}</section>`;
}

function feedback() {
  const message = session.feedback;
  return `<div id="feedback" role="status">${message ? `<p class="feedback ${message.tone}">${prose(message.text)}</p>` : ""}</div>`;
}

function termButtons() {
  const read = readEquation(draft);
  if (!read) return "";
  return read.sides
    .map((side, sideIndex) =>
      side
        .map(
          ({ term }, index) =>
            `<button type="button" class="button term" data-action="term" data-side="${sideIndex}" data-index="${index}" aria-pressed="${selectedSpan?.side === sideIndex && selectedSpan?.index === index}">${math(signedTerm(term, index))}</button>`,
        )
        .join(""),
    )
    .join('<span class="term-equals">=</span>');
}

function inputField(id: string, label: string, value: string) {
  return `<input id="${id}" type="text" inputmode="none" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="96" aria-label="${label}" value="${escape(value)}">`;
}

function editor() {
  if (session.variant === 5) return chips();
  const label = session.paper ? "답의 수" : "다음 줄";
  if (session.hasAnswer)
    return `<div class="answer-confirmed">${math(`x = ${draft}`)}</div>${feedback()}<button type="button" class="button primary" data-action="finish-paper">${session.hintDepth === 3 ? "쌍둥이 풀기" : "마치기"}</button>`;
  return `<form id="write-form">
    ${session.variant === 2 ? `<div id="terms" class="term-picker" aria-label="고칠 항">${termButtons()}</div>` : ""}
    <div class="input-row">
      ${session.paper ? `<span class="answer-prefix">${math("x =")}</span>` : ""}
      ${inputField("line-input", label, draft)}
      <button class="button primary" type="submit">${session.paper ? "답 넣기" : "줄 넣기"}</button>
    </div>${feedback()}${keypad(session.paper ? "number" : "equation")}
  </form>`;
}

function chips() {
  const lanes = chipSides.map((side, lane) => {
    const name = lane ? "오른쪽" : "왼쪽";
    const canMove = !chipEdit && selection && selection.side !== lane;
    return `<div class="lane" data-lane="${lane}"><span class="small">${name}</span><div class="lane-terms">${
      side
        .map((term, index) => {
          const active = selection?.side === lane && selection?.index === index;
          return `<button type="button" class="button term chip" draggable="${!chipEdit}" data-action="chip" data-side="${lane}" data-index="${index}" aria-pressed="${active}" ${chipEdit ? "disabled" : ""}>${math(signedTerm(term, index))}</button>`;
        })
        .join("") || '<span class="math zero">0</span>'
    }</div>
    <div class="lane-tools"><button type="button" class="button lane-button" data-action="add" data-side="${lane}" aria-label="${name} 항 추가" ${chipEdit ? "disabled" : ""}>+ 항</button>
    ${canMove ? `<button type="button" class="button lane-button place" data-action="place" data-side="${lane}" aria-label="${name}에 놓기">여기에 놓기</button>` : ""}</div></div>`;
  });
  return `<div class="chip-board">${lanes.join('<span class="lane-equals">=</span>')}</div>
    ${
      chipEdit
        ? `<form id="chip-form"><label for="chip-input">${chipEdit.indices.length > 1 ? "합친 항" : "바꿀 항"}</label>
      <div class="input-row">${inputField("chip-input", "바꿀 항", chipEdit.value)}<button type="submit" class="button primary">적용</button><button type="button" class="button" data-action="cancel-edit">취소</button></div>
      ${chipEdit.error ? `<p class="feedback" role="status">${chipEdit.error}</p>` : ""}${keypad("term")}</form>`
        : `<div class="chip-actions">${selection ? `<button type="button" class="button" data-action="flip">부호 바꾸기</button><button type="button" class="button" data-action="edit">고치기</button><button type="button" class="button" data-action="remove">지우기</button>` : ""}
      <button type="button" class="button primary" data-action="submit-chips">줄 넣기</button></div>${feedback()}`
    }`;
}

function strategy() {
  return `<div class="strategy"><h3>무엇을 할까요?</h3><div class="strategy-choices">${STEP_KINDS.map(
    (kind) =>
      `<button type="button" class="choiceButton" data-action="strategy" data-kind="${kind}">${STEP_KIND_LABEL[kind]}</button>`,
  ).join("")}</div>${feedback()}</div>`;
}

function play() {
  const done = session.paper
    ? Number(session.hasAnswer)
    : solvePath(session.problem).length - solvePath(session.before).length;
  const total = session.paper ? 1 : solvePath(session.problem).length;
  const chooser = session.variant === 3 && !session.strategy;
  const ladder =
    session.twin || session.paper
      ? ""
      : hints(
          session.step.hint,
          session.step.attempts.length > 0,
          session.before,
          undefined,
          chooser,
        );
  const badge = session.twin ? "쌍둥이 문제" : "첫 문제";
  const title = session.paper
    ? "공책에 풀고 답을 써요"
    : chooser
      ? "다음에 할 일을 골라요"
      : "다음 줄을 써요";
  return `<div class="body">
    <div class="progress"><div class="progressHead"><strong>${badge}</strong><span class="count">${session.paper ? "답 확인" : `풀이 ${session.lines.length}줄`}</span></div>
      <div class="track" role="progressbar" aria-label="${badge} 진행" aria-valuenow="${done}" aria-valuemax="${total}"><span class="trackFill" style="width:${(done / total) * 100}%"></span></div></div>
    <section class="workspace">
      <div class="source"><span class="label">방정식</span><p class="question">${formula(session.problem)}</p>
        ${session.twin ? '<p class="small twin-note">이번엔 힌트 없이 한 번 더</p>' : ""}
        ${
          session.lines.length
            ? `<ol class="trailList" aria-label="풀이">${session.lines
                .map(
                  (line, i) =>
                    `<li class="line"><span class="mark${line.shown ? " markHelp" : ""}">${i + 1}줄</span>
            <div class="lineBody"><div class="lineMath">${formula(line.equation)} ${line.shown ? '<span class="tag tagHelp">본 줄</span>' : ""}</div>${!session.twin && line.shown ? ruleNote(line.note) : ""}</div></li>`,
                )
                .join("")}</ol>`
            : ""
        }
      </div>
      <div class="panel">
        ${chooser ? "" : `<div class="entry-head"><h2 tabindex="-1">${title}</h2>${session.strategy ? `<button type="button" class="button strategy-change" data-action="change-strategy">${STEP_KIND_LABEL[session.strategy]} · 바꾸기</button>` : ""}</div>`}
        ${session.variant === 3 ? ladder : ""}
        ${chooser ? strategy() : editor()}
        ${
          session.twin
            ? '<div class="actions"><button class="button quiet" type="button" data-action="stop">아직 모르겠어요</button></div>'
            : session.paper
              ? homework()
              : session.variant === 3
                ? ""
                : ladder
        }
      </div>
    </section></div>`;
}

function end() {
  const { label } = session.schedule;
  const stopped = session.twinOutcome === "stopped";
  const title = stopped ? "오늘은 여기까지" : "풀이를 마쳤어요";
  const result = stopped
    ? "내일 다시 만나요."
    : session.twinOutcome === "solved"
      ? "쌍둥이 문제도 풀었어요."
      : "";
  const rows = session.paper
    ? session.paperLines.map((line, i) => ({
        hint: line.hint,
        title: `${i + 1}번째 답지 줄`,
        equation: line.hint === 3 ? nextHints(line.before).equation : null,
      }))
    : session.mainLines.map((line, i) => ({
        hint: line.hint,
        title: `${i + 1}번째 줄`,
        equation: line.equation,
      }));
  return `<div class="body"><section class="card summary">
    <h2 class="resultTitle">${title}</h2>${result ? `<p class="muted">${result}</p>` : ""}
    <div class="review-date"><span>다시 만날 날</span><strong>${label}</strong></div>
    <table><caption>줄마다 쓴 힌트</caption><thead><tr><th scope="col">${session.paper ? "답지" : "풀이"}</th><th scope="col">힌트</th></tr></thead>
      <tbody>${rows.map((row) => `<tr><th scope="row"><span>${row.title}</span>${row.equation ? formula(row.equation) : ""}</th><td><span class="tag ${row.hint ? "tagHelp" : "tagGood"}">${hintNames[row.hint]}</span></td></tr>`).join("")}</tbody>
    </table><div class="actions"><button type="button" class="button" data-action="restart">처음부터 풀기</button></div>
  </section></div>`;
}

function draw(focus?: string) {
  student.dataset.phase = session.phase;
  student.dataset.variant = String(session.variant);
  student.innerHTML = `<header class="top"><h1 class="brand">단계별 풀이</h1></header>${session.phase === "end" ? end() : play()}`;
  const field = student.querySelector<HTMLInputElement>("input");
  if (field) field.setSelectionRange(field.value.length, field.value.length);
  if (focus)
    document.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

function send(text: string) {
  const priorPhase = session.phase;
  if (session.submit(text)) {
    if (session.hasAnswer) draft = text.trim();
    else resetEditor();
    draw(
      session.phase !== priorPhase
        ? ".workspace h2, .summary .button"
        : session.variant === 3 || session.variant === 5
          ? ".panel button"
          : "#line-input",
    );
    if (!matchMedia("(pointer: fine)").matches && session.phase === "end")
      student.scrollIntoView({ block: "start" });
  } else if (!session.twin && student.querySelector(".hints")) {
    draw(
      session.variant === 5 ? '[data-action="submit-chips"]' : "#line-input",
    );
  } else $("#feedback").outerHTML = feedback();
}

function applyKey(key: string) {
  const field = $<HTMLInputElement>(chipEdit ? "#chip-input" : "#line-input");
  const from = field.selectionStart ?? field.value.length;
  const to = field.selectionEnd ?? from;
  if (key === "지우기" && selectedSpan && deleteTerm(field)) return;
  if (key === "지우기")
    field.setRangeText(
      "",
      from === to ? Math.max(0, from - 1) : from,
      to,
      "end",
    );
  else if (field.value.length - (to - from) < field.maxLength)
    field.setRangeText(key, from, to, "end");
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.focus({ preventScroll: true });
}

function selectionStart(span: { start: number; bodyStart: number }) {
  return /^[-−]$/.test(draft[span.start]) ? span.start : span.bodyStart;
}

function selectTerm(side: number, index: number) {
  const span = readEquation(draft)?.sides[side][index];
  if (!span) return;
  selectedSpan = { side, index };
  $("#terms").innerHTML = termButtons();
  const field = $<HTMLInputElement>("#line-input");
  field.focus({ preventScroll: true });
  field.setSelectionRange(selectionStart(span), span.end);
}

function deleteTerm(field: HTMLInputElement) {
  if (!selectedSpan || field.selectionStart === field.selectionEnd)
    return false;
  const side = readEquation(draft)?.sides[selectedSpan.side];
  if (!side) return false;
  const index = selectedSpan.index;
  const current = side[index];
  if (
    field.selectionStart !== selectionStart(current) ||
    field.selectionEnd !== current.end
  )
    return false;
  const next = side[index + 1];
  const from = index ? side[index - 1].end : current.start;
  const to =
    !index && next
      ? draft[next.start] === "+"
        ? next.bodyStart
        : next.start
      : current.end;
  field.setRangeText(side.length === 1 ? "0" : "", from, to, "end");
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.focus({ preventScroll: true });
  return true;
}

function moveChip(chip: Chip, side: number) {
  if (chip.side === side || chipEdit) return;
  const [term] = chipSides[chip.side].splice(chip.index, 1);
  if (!term) return;
  chipSides[side].push(term);
  selection = { side, index: chipSides[side].length - 1 };
  draw('[data-action="flip"]');
}

function selectChip(chip: Chip) {
  if (selection?.side === chip.side && selection.index === chip.index)
    selection = null;
  else if (
    selection?.side === chip.side &&
    chipSides[chip.side][selection.index].k ===
      chipSides[chip.side][chip.index].k
  ) {
    startChipEdit(
      chip.side,
      [selection.index, chip.index].sort((a, b) => a - b),
    );
    return;
  } else selection = chip;
  draw(
    `[data-action="chip"][data-side="${chip.side}"][data-index="${chip.index}"]`,
  );
}

function startChipEdit(side: number, indices: number[], value = "") {
  chipEdit = { side, indices, value };
  draw("#chip-input");
  $<HTMLInputElement>("#chip-input").select();
}

function applyChipEdit() {
  if (!chipEdit) return;
  const terms = readTerms(chipEdit.value);
  if (!terms) {
    chipEdit.error = "식으로 읽지 못했어요.";
    draw("#chip-input");
    return;
  }
  const side = chipSides[chipEdit.side];
  const at = chipEdit.indices[0] ?? side.length;
  for (const index of [...chipEdit.indices].reverse()) side.splice(index, 1);
  side.splice(at, 0, ...terms);
  chipEdit = null;
  selection = null;
  draw('[data-action="submit-chips"]');
}

// PC 자판: 한글 상태의 x 키는 «ㅌ», Shift 와 함께면 «X», 곱하기는 «*» 나 «×» 로 들어온다.
// 학생이 보는 칸에서 바로 x · 3x · 3(x − 2) 꼴로 바꾼다. 한글을 조합하는 동안에는 건드리지 않는다.
function tidyTyped(field: HTMLInputElement) {
  const tidy = field.value
    .replace(/[ㅌX]/g, "x")
    .replace(/(\d)\s*[*×·]\s*(?=[x(])/g, "$1");
  if (tidy === field.value) return false;
  const caret =
    (field.selectionEnd ?? field.value.length) -
    (field.value.length - tidy.length);
  field.value = tidy;
  field.setSelectionRange(Math.max(0, caret), Math.max(0, caret));
  return true;
}

student.addEventListener("compositionend", (event) => {
  const field = event.target as HTMLInputElement;
  if (field.tagName === "INPUT" && tidyTyped(field))
    field.dispatchEvent(new Event("input", { bubbles: true }));
});

student.addEventListener("input", (event) => {
  const field = event.target as HTMLInputElement;
  if (field.tagName === "INPUT" && !(event as InputEvent).isComposing)
    tidyTyped(field);
  if (field.id === "chip-input" && chipEdit) chipEdit.value = field.value;
  if (field.id === "line-input") {
    draft = field.value;
    selectedSpan = null;
    if (session.variant === 2) $("#terms").innerHTML = termButtons();
  }
});

student.addEventListener("keydown", (event) => {
  if (
    event.key === "Backspace" &&
    event.target === $("#line-input") &&
    deleteTerm(event.target as HTMLInputElement)
  )
    event.preventDefault();
});

student.addEventListener("submit", (event) => {
  event.preventDefault();
  if ((event.target as HTMLElement).id === "chip-form") applyChipEdit();
  else send(draft);
});

student.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>(
    "button",
  );
  if (!button || button.disabled) return;
  const { action, key, side, index, kind } = button.dataset;
  const chip = { side: Number(side), index: Number(index) };
  if (key) {
    applyKey(key);
    return;
  }
  switch (action) {
    case "hint": {
      const before = session.before;
      session.openHint();
      if (session.before !== before) resetEditor();
      draw(
        session.before !== before
          ? ".panel button"
          : ".hint-button:not(:disabled)",
      );
      break;
    }
    case "paper-toggle":
      session.togglePaper(chip.index);
      draw(`[data-action="paper-toggle"][data-index="${index}"]`);
      break;
    case "paper-hint":
      session.openPaperHint(chip.index);
      draw(
        `[data-action="${session.paperLines[chip.index].hint === 3 ? "paper-toggle" : "paper-hint"}"][data-index="${index}"]`,
      );
      break;
    case "finish-paper":
      session.finishMain();
      resetEditor();
      draw("#line-input, .summary .button");
      break;
    case "strategy":
      session.pick(kind as StepKind);
      draw(session.strategy ? "#line-input" : `[data-kind="${kind}"]`);
      break;
    case "change-strategy":
      session.strategy = null;
      session.feedback = null;
      draw(".strategy-choices button");
      break;
    case "term":
      selectTerm(chip.side, chip.index);
      break;
    case "chip":
      selectChip(chip);
      break;
    case "place":
      if (selection) moveChip(selection, chip.side);
      break;
    case "add":
      startChipEdit(chip.side, []);
      break;
    case "edit":
      if (selection)
        startChipEdit(
          selection.side,
          [selection.index],
          plain(sideLatex([chipSides[selection.side][selection.index]])),
        );
      break;
    case "cancel-edit":
      chipEdit = null;
      draw('[data-action="submit-chips"]');
      break;
    case "flip": {
      if (!selection) break;
      const term = chipSides[selection.side][selection.index];
      chipSides[selection.side][selection.index] =
        term.k === "x"
          ? { ...term, c: neg(term.c) }
          : term.k === "n"
            ? { ...term, v: neg(term.v) }
            : { ...term, m: neg(term.m) };
      draw('[data-action="flip"]');
      break;
    }
    case "remove":
      if (selection) chipSides[selection.side].splice(selection.index, 1);
      selection = null;
      draw('[data-action="submit-chips"]');
      break;
    case "submit-chips":
      send(toLatex(eq(...chipSides)));
      break;
    case "stop":
      session.stopTwin();
      draw(".summary .button");
      break;
    case "restart":
      sceneSelect.value = "entry";
      loadScene();
      break;
  }
});

student.addEventListener("dragstart", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLElement>(".chip");
  if (!button || !event.dataTransfer) return;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData(
    "application/x-stepwise-chip",
    `${button.dataset.side}:${button.dataset.index}`,
  );
});
student.addEventListener("dragover", (event) => {
  if (
    (event.target as HTMLElement).closest(".lane") &&
    event.dataTransfer?.types.includes("application/x-stepwise-chip")
  )
    event.preventDefault();
});
student.addEventListener("drop", (event) => {
  const lane = (event.target as HTMLElement).closest<HTMLElement>(".lane");
  const source = event.dataTransfer?.getData("application/x-stepwise-chip");
  if (!lane || !source) return;
  event.preventDefault();
  const [side, index] = source.split(":").map(Number);
  if (chipSides[side]?.[index])
    moveChip({ side, index }, Number(lane.dataset.lane));
});

variantSelect.addEventListener("change", loadScene);
sceneSelect.addEventListener("change", loadScene);
deviceSelect.addEventListener("change", () => {
  document.body.dataset.device = deviceSelect.value;
});
document.body.dataset.device = deviceSelect.value;
loadScene();
