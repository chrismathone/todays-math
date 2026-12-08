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
    requestAnimationFrame(() => tabList.scrollIntoView());
  }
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
    event.preventDefault();
    selectActivity(index);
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
    selectActivity(nextIndex);
    tabs[nextIndex].focus();
  });
});

document.querySelectorAll(".atlas-stop").forEach((stop) => {
  const index = tabs.findIndex((tab) => tab.hash === stop.hash);
  stop.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    selectActivity(index);
    tabList.scrollIntoView();
    tabs[index].focus({ preventScroll: true });
  });
});

selectActivity(0);
followActivityHash();
window.addEventListener("hashchange", followActivityHash);
