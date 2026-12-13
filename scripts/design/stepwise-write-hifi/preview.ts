import { sameForm, toLatex, type Eq } from "../../../src/lib/stepwise/equation";
import {
  applicableKinds,
  applyKind,
  solvePath,
  STEP_KIND_LABEL,
  STEP_RULE,
  type StepKind,
} from "../../../src/lib/stepwise/generate";
import { scenes, sceneSession } from "../stepwise-write-wire/fixtures";
import {
  hintNames,
  nextHints,
  type Session,
} from "../stepwise-write-wire/session";

const variants = [
  "칠판 좌우",
  "화이트보드 좌우",
  "공책과 빨간 펜",
  "앱 카드",
  "칠판 + 답지 쪽지",
];
const keys = [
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
const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const student = $("#student");
const variant = $<HTMLSelectElement>("#variant");
const scene = $<HTMLSelectElement>("#scene");
const device = $<HTMLSelectElement>("#device");
const ruleToggle = $<HTMLButtonElement>("#rules");
const coarse = matchMedia("(pointer: coarse)");
let session: Session;
let draft = "";
let keypadExpanded = false;
let showRules = true;
let composing = false;

variant.innerHTML = variants
  .map(
    (label, index) =>
      `<option value="${index + 1}">H${index + 1} · ${label}</option>`,
  )
  .join("");
scene.innerHTML = scenes
  .map(([value, label]) => `<option value="${value}">${label}</option>`)
  .join("");
device.value = coarse.matches ? "phone" : "pc";
document.body.dataset.device = device.value;

const escape = (text: string) =>
  text.replace(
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
const ink = (text: string) => escape(text).replaceAll("x", "<i>x</i>");
const prose = (text: string) =>
  text
    .split("$")
    .map((part, index) =>
      index % 2
        ? `<span class="math inline">${ink(plain(part))}</span>`
        : escape(part),
    )
    .join("");

function equation(value: Eq) {
  const text = plain(toLatex(value));
  const [left, right] = text.split(" = ");
  return `<span class="equation math" role="math" aria-label="${escape(text)}">
    <span class="side left">${ink(left)}</span><span class="equals">=</span><span class="side right">${ink(right)}</span>
  </span>`;
}

// 등호 맞춤: 한 판(문제 + 쓴 줄)의 식들이 등호 하나의 세로줄을 같이 쓴다.
// 자리는 고정 비율이 아니라 실제 글 폭으로 정한다 — 가장 긴 왼쪽 · 오른쪽이 들어가는
// 한에서 무리를 가운데에 둔다. 고정 53% 였을 때는 짧은 줄도 한쪽이 넘쳐 맞춤에서 빠졌다.
// 문제 식은 넘치면 이름표 칸까지 넓혀 한 줄로 쓰고, 그래도 넘칠 때만 줄을 바꾼다.
const textWidth = (node: Element) => {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range.getBoundingClientRect().width;
};

function alignEquations() {
  const equations = [...student.querySelectorAll<HTMLElement>(".equation")];
  for (const row of equations) {
    row.classList.remove("wrap", "wide");
    row.style.removeProperty("--axis");
  }
  const groups = new Map<Element, HTMLElement[]>();
  for (const row of equations) {
    const owner = row.closest(".hint-content") ?? row.closest(".surface");
    if (!owner) continue;
    groups.set(owner, [...(groups.get(owner) ?? []), row]);
  }
  for (const rows of groups.values()) {
    const sizes = rows.map((row) => {
      const [left, right] = [...row.querySelectorAll(".side")];
      const equals = row.querySelector(".equals")!;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      return {
        row,
        left: textWidth(left),
        right: textWidth(right),
        middle: textWidth(equals) + gap * 2,
      };
    });
    const fits = (s: (typeof sizes)[number]) =>
      s.left + s.middle + s.right <= s.row.clientWidth + 0.5;
    for (const s of sizes) {
      if (fits(s)) continue;
      // 문제 식은 이름표 칸까지 넓혀 본다.
      if (s.row.parentElement?.classList.contains("question")) {
        s.row.classList.add("wide");
        if (fits(s)) continue;
      }
      s.row.classList.add("wrap");
    }
    const shared = sizes.filter(
      (s) =>
        !s.row.classList.contains("wrap") && !s.row.classList.contains("wide"),
    );
    if (!shared.length) continue;
    const maxLeft = Math.max(...shared.map((s) => s.left));
    const maxRight = Math.max(...shared.map((s) => s.right));
    const middle = Math.max(...shared.map((s) => s.middle));
    const width = Math.min(...shared.map((s) => s.row.clientWidth));
    const spare = width - (maxLeft + middle + maxRight);
    if (spare < 0) {
      // 따로는 들어가도 함께는 안 들어간다 — 등호를 가장 긴 왼쪽 끝에 두고, 그래도 넘치는 줄만 바꾼다.
      for (const s of shared) {
        if (maxLeft + middle + s.right <= width + 0.5)
          s.row.style.setProperty("--axis", `${maxLeft}px`);
        else s.row.classList.add("wrap");
      }
      continue;
    }
    const axis = maxLeft + spare / 2;
    for (const s of shared) s.row.style.setProperty("--axis", `${axis}px`);
  }
}

function rulePath(before: Eq, answer: Eq): StepKind[] {
  const firstSteps = applicableKinds(before).map((kind) => ({
    kind,
    eq: applyKind(before, kind),
  }));
  const direct = firstSteps.find((step) => sameForm(step.eq, answer));
  if (direct) return [direct.kind];
  for (const step of firstSteps) {
    const after = applicableKinds(step.eq).find((kind) =>
      sameForm(applyKind(step.eq, kind), answer),
    );
    if (after) return [step.kind, after];
  }
  return [];
}

function ruleNote(before: Eq, line: Session["lines"][number]) {
  if (!showRules || line.shown) return "";
  const path = rulePath(before, line.equation);
  if (!path.length) return "";
  const labels = path.map((kind) => STEP_KIND_LABEL[kind]).join(" · ");
  const rules = [...new Set(path.map((kind) => STEP_RULE[kind]))].join(" · ");
  return `<span class="rule-note"><span>${labels}</span><span class="rule-name">${rules}</span></span>`;
}

const onPhone = () => device.value === "phone";
const withNote = () => variant.value === "5";
function board(markup: string, type: string, tray = false) {
  if (variant.value === "3" || variant.value === "4") {
    return `<section class="surface ${type}">${markup}</section>`;
  }
  const theme = variant.value === "2" ? "boardWhite" : "boardChalk";
  return `<div class="board-unit ${theme}"><section class="board surface ${type}">${markup}</section>${tray ? '<div class="tray" aria-hidden="true"></div>' : ""}</div>`;
}

function progress() {
  const total = solvePath(session.problem).length;
  const done = total - solvePath(session.before).length;
  const label = session.twin ? "쌍둥이 문제" : "첫 문제";
  return `<div class="progress">
    <div class="progressHead"><strong>${label}</strong><span>풀이 ${session.lines.length}줄</span></div>
    <div class="track" role="progressbar" aria-label="${label} 진행" aria-valuenow="${done}" aria-valuemax="${total}"><span class="trackFill" style="width:${(done / total) * 100}%"></span></div>
  </div>`;
}

function solution() {
  const lines = session.lines
    .map((line, index) => {
      const before = session.lines[index - 1]?.equation ?? session.problem;
      return `<li class="written-line${line.shown ? " viewed" : ""}">
      <span class="line-number" aria-label="${index + 1}번째 줄">${index + 1}</span>
      ${equation(line.equation)}
      ${line.shown ? '<span class="viewed-tag">본 줄</span>' : ruleNote(before, line)}
    </li>`;
    })
    .join("");
  return board(
    `
    <h2 class="surface-label">방정식</h2>
    <div class="question">${equation(session.problem)}</div>
    ${session.twin ? '<p class="twin-note">이번엔 힌트 없이 한 번 더</p>' : ""}
    ${lines ? `<ol class="written-lines" aria-label="풀이">${lines}</ol>` : ""}
  `,
    "solution",
    true,
  );
}

function keypad() {
  return `<div id="keypad" class="keypad" role="group" aria-label="수식 자판"${onPhone() || keypadExpanded ? "" : " hidden"}>
    ${keys.map((key) => `<button class="key" type="button" data-key="${key}">${ink(key)}</button>`).join("")}
  </div>`;
}

function hintLadder() {
  const { hint, attempts } = session.step;
  const last = session.lines.at(-1);
  // Keep the opened answer in the paper slip until the next submission or hint.
  const showViewed = withNote() && last?.shown && !hint && !session.feedback;
  const before = showViewed
    ? (session.lines.at(-2)?.equation ?? session.problem)
    : session.before;
  const info = nextHints(before);
  const depth = showViewed ? 3 : hint;
  const contents = [
    prose(info.goal),
    prose(info.method),
    equation(info.equation),
  ];
  const rows = contents
    .map((content, index) => {
      const level = index + 1;
      const open = level <= depth;
      const status =
        !attempts.length && level > 1
          ? "한 번 써 보면 열려요"
          : level === hint + 1
            ? "열 수 있어요"
            : "앞 힌트부터 열어요";
      return `<div class="hint-row" data-open="${open}"><span class="hint-label">${hintNames[level]}</span><div class="hint-content">${open ? content : status}</div></div>`;
    })
    .join("");
  return `<section class="hints${withNote() ? " answer-note" : ""}" aria-label="${withNote() ? "답지" : "힌트 사다리"}">
    ${withNote() ? '<h3 class="surface-label">답지</h3>' : ""}
    <div class="hint-rows">${rows}</div>
    <button class="hint-button" type="button" data-action="hint"${hint && !attempts.length ? " disabled" : ""}>
      ${showViewed ? "다음 줄 힌트" : `힌트 ${hint + 1} 열기`}
    </button>
  </section>`;
}

function editor() {
  const hints = session.twin
    ? '<button class="quiet-button" type="button" data-action="stop">아직 모르겠어요</button>'
    : hintLadder();
  const write = `
    <form id="write-form">
      <label for="line-input">다음 줄을 써요</label>
      <div class="input-row">
        <input type="text" id="line-input"${onPhone() ? ' inputmode="none"' : ""} autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="96" value="${escape(draft)}"${onPhone() ? "" : ' aria-describedby="key-help"'}>
        <button class="primary-button" type="submit">줄 넣기</button>
      </div>
      <div id="feedback" class="feedback" data-tone="${session.feedback?.tone ?? ""}" role="status">${session.feedback ? prose(session.feedback.text) : ""}</div>
      ${
        onPhone()
          ? ""
          : `<div class="keyboard-options"><p id="key-help">자판으로 쳐요 · Enter로 넣어요</p>
        <button class="quiet-button" type="button" data-action="keypad" aria-controls="keypad" aria-expanded="${keypadExpanded}">화면 자판</button></div>`
      }
      ${keypad()}
    </form>`;
  const separateNote = withNote() && !session.twin;
  return `<div class="write-column">${board(write + (separateNote ? "" : hints), "write")}${separateNote ? hints : ""}</div>`;
}

function end() {
  const stopped = session.twinOutcome === "stopped";
  const title = stopped ? "오늘은 여기까지" : "풀이를 마쳤어요";
  const result = stopped
    ? "내일 다시 만나요."
    : session.twinOutcome === "solved"
      ? "쌍둥이 문제도 풀었어요."
      : "";
  const rows = session.mainLines
    .map((line, index) => {
      const before = session.mainLines[index - 1]?.equation ?? session.problem;
      return `<li class="written-line${line.shown ? " viewed" : ""}">
      <span class="line-number" aria-label="${index + 1}번째 줄">${index + 1}</span>
      ${equation(line.equation)}
      <span class="result-hint" data-hint="${line.hint}">${hintNames[line.hint]}</span>
      ${ruleNote(before, line)}
    </li>`;
    })
    .join("");
  return `<div class="layout end-layout">${board(
    `
    <h2 class="surface-label">줄마다 쓴 힌트</h2>
    <div class="question">${equation(session.problem)}</div>
    <ol class="written-lines" aria-label="줄마다 쓴 힌트">${rows}</ol>`,
    "solution",
    true,
  )}
    ${board(
      `<div class="finish">
      <h2>${title}</h2>
      ${result ? `<p>${result}</p>` : ""}
      <div class="review-date"><span>다시 만날 날</span><strong>${session.schedule.label}</strong></div>
      <button class="primary-button" type="button" data-action="restart">처음부터 풀기</button>
    </div>`,
      "end-panel",
    )}</div>`;
}

function draw(focus?: string) {
  composing = false;
  student.dataset.phase = session.phase;
  student.dataset.variant = variant.value;
  student.innerHTML = `<header class="top"><p class="brand">단계별 풀이</p></header><div class="body">
    ${session.phase === "end" ? end() : `${progress()}<div class="layout">${solution()}${editor()}</div>`}
  </div>`;
  alignEquations();
  if (focus)
    student.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

function loadScene() {
  const fixture = sceneSession(1, scene.value);
  session = fixture.session;
  // The Hi-fi wrong-line preset shows the method already open.
  if (scene.value === "wrong") session.openHint();
  draft = plain(fixture.draft);
  draw();
}

function tidyTyped(field: HTMLInputElement) {
  // Keep the caret where the student left it, including when they fix an earlier term.
  const matches = [
    ...field.value.matchAll(/[ㅌX]|(\d)\s*[*×·]\s*(?=[xXㅌ(])/g),
  ];
  if (!matches.length) return;
  const direction = field.selectionDirection ?? "none";
  let value = field.value;
  let start = field.selectionStart ?? value.length;
  let end = field.selectionEnd ?? value.length;
  for (const match of matches.reverse()) {
    const replacement = match[1] ?? "x";
    const from = match.index;
    const to = from + match[0].length;
    const move = (position: number) =>
      position >= to
        ? position + replacement.length - (to - from)
        : Math.min(position, from + replacement.length);
    value = value.slice(0, from) + replacement + value.slice(to);
    start = move(start);
    end = move(end);
  }
  field.value = value;
  field.setSelectionRange(start, end, direction);
}

student.addEventListener("compositionstart", () => {
  composing = true;
});
student.addEventListener("compositionend", (event) => {
  composing = false;
  const field = event.target as HTMLInputElement;
  tidyTyped(field);
  draft = field.value;
});
student.addEventListener("input", (event) => {
  const field = event.target as HTMLInputElement;
  if (!composing && !(event as InputEvent).isComposing) tidyTyped(field);
  draft = field.value;
});
student.addEventListener("keydown", (event) => {
  if (
    event.key === "Enter" &&
    (composing || event.isComposing || event.keyCode === 229)
  ) {
    event.preventDefault();
  }
});
student.addEventListener("submit", (event) => {
  event.preventDefault();
  if (composing) return;
  const field = $<HTMLInputElement>("#line-input");
  tidyTyped(field);
  const caret = field.selectionEnd;
  const accepted = session.submit(field.value);
  draft = accepted ? "" : field.value;
  draw(session.phase === "end" ? '[data-action="restart"]' : "#line-input");
  if (!accepted)
    $<HTMLInputElement>("#line-input").setSelectionRange(caret, caret);
});

// On touch and mouse, keep the text selection while pressing a keypad key.
student.addEventListener("pointerdown", (event) => {
  if ((event.target as HTMLElement).closest("[data-key]"))
    event.preventDefault();
});

function useKey(key: string, focusField: boolean) {
  const field = $<HTMLInputElement>("#line-input");
  const start = field.selectionStart ?? field.value.length;
  const end = field.selectionEnd ?? field.value.length;
  if (key === "지우기") {
    field.setRangeText(
      "",
      start === end ? Math.max(0, start - 1) : start,
      end,
      "end",
    );
  } else if (field.value.length - (end - start) < field.maxLength) {
    field.setRangeText(key, start, end, "end");
  }
  tidyTyped(field);
  draft = field.value;
  if (focusField) field.focus({ preventScroll: true });
}

student.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest("button");
  if (!button) return;
  if (button.dataset.key) useKey(button.dataset.key, event.detail > 0);
  switch (button.dataset.action) {
    case "keypad":
      keypadExpanded = !keypadExpanded;
      $("#keypad").hidden = !keypadExpanded;
      button.setAttribute("aria-expanded", String(keypadExpanded));
      break;
    case "hint": {
      const count = session.mainLines.length;
      session.openHint();
      if (session.mainLines.length > count) draft = "";
      draw(session.phase === "end" ? '[data-action="restart"]' : "#line-input");
      break;
    }
    case "stop":
      session.stopTwin();
      draw('[data-action="restart"]');
      break;
    case "restart":
      scene.value = "entry";
      loadScene();
      $("#line-input").focus({ preventScroll: true });
      break;
  }
});

variant.addEventListener("change", () => {
  keypadExpanded = false;
  loadScene();
});
scene.addEventListener("change", loadScene);
device.addEventListener("change", () => {
  document.body.dataset.device = device.value;
  keypadExpanded = false;
  draw();
});
ruleToggle.addEventListener("click", () => {
  showRules = !showRules;
  ruleToggle.setAttribute("aria-pressed", String(showRules));
  ruleToggle.querySelector("span")!.textContent = showRules ? "켬" : "끔";
  draw();
});
let width = 0;
new ResizeObserver(([entry]) => {
  if (width === entry.contentRect.width) return;
  width = entry.contentRect.width;
  alignEquations();
}).observe(student);
void document.fonts.ready.then(alignEquations);
loadScene();
