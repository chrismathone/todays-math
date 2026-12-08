const studio = document.querySelector("#workroom");
const steps = [...studio.querySelectorAll("[data-go]")];
const panels = studio.querySelectorAll("[data-panel]");
const sourcePreview = document.querySelector("#source-preview");
const sheetPreview = document.querySelector("#sheet-preview");
const importButton = document.querySelector("#import-example");
const reviewForm = document.querySelector("#review-form");
const numerator = document.querySelector("#numerator");
const resetButton = document.querySelector("#reset-demo");
const titleInput = document.querySelector("#worksheet-title");
const paperTitle = document.querySelector("#sheet-paper-title");
const questionList = document.querySelector("#sheet-questions");
const bankQuestion = document.querySelector("#sheet-bank-question");
const questionCount = document.querySelector("#worksheet-count");
const bankButton = document.querySelector("#add-bank");
const nameLine = document.querySelector("#sheet-name");
const answerHeading = document.querySelector("#sheet-answer-label");
const answerParts = sheetPreview.querySelectorAll(".answer");
const columnButtons = [...studio.querySelectorAll("button[data-columns]")];
const viewButtons = [...studio.querySelectorAll("button[data-view]")];
const equations = [...questionList.querySelectorAll(".equation")].map(
  (element) => ({
    element,
    problem: element.getAttribute("aria-label"),
    answer: element.querySelector("[data-answer]").dataset.answer,
  }),
);

let furthestStep = 0;

function showStage(stage) {
  studio.dataset.stage = stage;
  const activeStep = steps.findIndex((button) => button.dataset.go === stage);

  steps.forEach((button, index) => {
    button.disabled = index > furthestStep;
    button.toggleAttribute("data-visited", index < activeStep);
    if (index === activeStep) {
      button.setAttribute("aria-current", "step");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  for (const panel of panels) {
    panel.hidden = panel.dataset.panel !== stage;
  }

  sourcePreview.hidden = stage === "sheet";
  sheetPreview.hidden = stage !== "sheet";
  resetButton.hidden = furthestStep === 0;
  studio.querySelector(`[data-panel="${stage}"] h3`).focus();
}

function setColumns(columns) {
  questionList.dataset.columns = columns;
  for (const button of columnButtons) {
    button.setAttribute("aria-pressed", button.dataset.columns === columns);
  }
}

function setPreview(view) {
  const showingAnswers = view === "answers";
  nameLine.hidden = showingAnswers;
  answerHeading.hidden = !showingAnswers;

  for (const part of answerParts) {
    part.hidden = !showingAnswers;
  }
  for (const { element, problem, answer } of equations) {
    element.setAttribute(
      "aria-label",
      showingAnswers ? `${problem}, 정답 ${answer}` : problem,
    );
  }
  for (const button of viewButtons) {
    button.setAttribute("aria-pressed", button.dataset.view === view);
  }
}

function setBankQuestion(added) {
  bankQuestion.hidden = !added;
  questionCount.textContent = `담은 문항 ${added ? 2 : 1}개`;
  bankButton.classList.toggle("is-added", added);
  bankButton.querySelector(".button-label").textContent = added
    ? "문제은행 예시 빼기"
    : "문제은행 예시 추가";
  bankButton.querySelector(".button-icon").textContent = added ? "−" : "＋";
}

function updatePaperTitle() {
  paperTitle.textContent = titleInput.value.trim() || titleInput.defaultValue;
}

function clearReviewError() {
  numerator.setCustomValidity("");
  numerator.removeAttribute("aria-invalid");
}

for (const button of steps) {
  button.addEventListener("click", () => showStage(button.dataset.go));
}

importButton.addEventListener("click", () => {
  furthestStep = Math.max(furthestStep, 1);
  showStage("review");
});

numerator.addEventListener("input", () => {
  clearReviewError();
  if (numerator.value.trim() !== "3" && furthestStep === 2) {
    furthestStep = 1;
    steps[2].disabled = true;
  }
});

reviewForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (numerator.value.trim() !== "3") {
    numerator.setAttribute("aria-invalid", "true");
    numerator.setCustomValidity("원본의 첫 번째 분자는 3입니다.");
    numerator.reportValidity();
    return;
  }
  furthestStep = 2;
  showStage("sheet");
});

titleInput.addEventListener("input", updatePaperTitle);

for (const button of columnButtons) {
  button.addEventListener("click", () => setColumns(button.dataset.columns));
}
for (const button of viewButtons) {
  button.addEventListener("click", () => setPreview(button.dataset.view));
}

bankButton.addEventListener("click", () =>
  setBankQuestion(bankQuestion.hidden),
);

resetButton.addEventListener("click", () => {
  furthestStep = 0;
  reviewForm.reset();
  clearReviewError();
  titleInput.value = titleInput.defaultValue;
  updatePaperTitle();
  setColumns("1");
  setPreview("student");
  setBankQuestion(false);
  showStage("import");
});

document
  .querySelector(".proof-print")
  .addEventListener("click", () => window.print());
const pageMenu = document.querySelector(".page-menu");
pageMenu.addEventListener("click", (event) => {
  if (event.target.closest("a")) pageMenu.open = false;
});
