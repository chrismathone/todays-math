let frame = document.querySelector("#preview");
const selector = document.querySelector("#chooser");
const standalone = document.querySelector("#standalone");
const overviewLink = document.querySelector(".all-link");
const navigation = [...document.querySelectorAll(".toolbar nav [data-view]")];

function render() {
  const id = location.hash.slice(1);
  const overview = id === "all";
  const link =
    navigation.find((item) => item.dataset.view === id) ?? navigation[0];
  document.body.classList.toggle("all", overview);
  selector.value = overview ? "all" : link.dataset.view;
  for (const item of [...navigation, overviewLink]) {
    const active = item === (overview ? overviewLink : link);
    if (active) item.setAttribute("aria-current", "true");
    else item.removeAttribute("aria-current");
  }
  if (!overview) {
    const url = link.getAttribute("href");
    if (frame.getAttribute("src") !== url) {
      // Replacing the frame keeps each design switch to a single Back entry.
      const next = frame.cloneNode(false);
      next.src = url;
      next.title = link.textContent.trim() + " 시안";
      frame.replaceWith(next);
      frame = next;
    }
    standalone.href = url;
  }
}

for (const link of document.querySelectorAll("[data-view]")) {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    location.hash = link.dataset.view;
  });
}
selector.hidden = false;
selector.addEventListener("change", () => {
  location.hash = selector.value;
});
window.addEventListener("hashchange", render);
render();
