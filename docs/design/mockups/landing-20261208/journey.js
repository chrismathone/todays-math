const book = document.querySelector("[data-activity-book]");
const tabList = book.querySelector(".book-tabs");
const tabs = Array.from(tabList.querySelectorAll("a"));
const pages = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));

function selectActivity(index) {
  tabs.forEach((tab, position) => {
    const selected = position === index;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    pages[position].hidden = !selected;
  });
}

function followActivityHash() {
  const index = tabs.findIndex((tab) => tab.hash === location.hash);
  if (index !== -1) {
    selectActivity(index);
    requestAnimationFrame(() => tabList.scrollIntoView({ block: "start" }));
  }
}

function rememberActivity(index) {
  selectActivity(index);
  history.replaceState(null, "", tabs[index].hash);
}

tabList.setAttribute("role", "tablist");
tabs.forEach((tab, index) => {
  const page = pages[index];
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", page.id);
  page.setAttribute("role", "tabpanel");
  page.setAttribute("aria-labelledby", tab.id);
  page.tabIndex = 0;
  tab.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    rememberActivity(index);
  });

  tab.addEventListener("keydown", (event) => {
    let nextIndex = index;
    switch (event.key) {
      case "ArrowLeft":
        nextIndex = (index - 1 + tabs.length) % tabs.length;
        break;
      case "ArrowRight":
        nextIndex = (index + 1) % tabs.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabs.length - 1;
        break;
      case " ":
        break;
      default:
        return;
    }
    event.preventDefault();
    rememberActivity(nextIndex);
    tabs[nextIndex].focus();
  });
});

document.querySelectorAll(".atlas-stop, .field-note-copy a").forEach((link) => {
  const index = tabs.findIndex((tab) => tab.hash === link.hash);
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    selectActivity(index);
    tabList.scrollIntoView({ block: "start" });
    tabs[index].focus({ preventScroll: true });
  });
});

selectActivity(0);
followActivityHash();
window.addEventListener("hashchange", followActivityHash);

const reviewOptions = document.querySelector("[data-review-options]");
const reviewFeedback = document.querySelector("[data-review-feedback]");
const reviewSolution = document.querySelector("[data-review-solution]");
const reviewReset = document.querySelector("[data-review-reset]");
let retried = false;

reviewOptions.hidden = false;
reviewSolution.hidden = true;

reviewOptions.querySelectorAll("button").forEach((button) => {
  button.addEventListener("click", () => {
    const answer = button.dataset.answer;
    if (answer === "both" && !retried) {
      retried = true;
      reviewFeedback.textContent = "한 번 더 생각해 봐요. ‘8 초과’에 8이 들어갈까요?";
      return;
    }

    reviewFeedback.textContent = answer === "upper"
      ? "맞아요. 12만 들어가요."
      : "풀이에서 기준 수를 같이 확인해요.";
    reviewOptions.hidden = true;
    reviewSolution.hidden = false;
    reviewSolution.open = true;
    reviewReset.hidden = false;
    reviewSolution.querySelector("summary").focus();
  });
});

reviewReset.addEventListener("click", () => {
  retried = false;
  reviewFeedback.textContent = "";
  reviewSolution.open = false;
  reviewSolution.hidden = true;
  reviewReset.hidden = true;
  reviewOptions.hidden = false;
  reviewOptions.querySelector("button").focus();
});
