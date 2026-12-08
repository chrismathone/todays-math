(() => {
  function connectLab() {
    const lab = document.querySelector("#lab.ilab");
    if (!lab) return;

    const track = lab.querySelector("[data-ilab-track]");
    const pin = lab.querySelector("[data-ilab-pin]");
    const controls = lab.querySelector("[data-ilab-controls]");
    const announcement = lab.querySelector("[data-ilab-announcement]");
    const levels = Array.from(controls.querySelectorAll('input[type="radio"]'));
    const scrollLayout = window.matchMedia(
      "(min-width: 58rem) and (min-height: 36rem) and (prefers-reduced-motion: no-preference)",
    );
    let previousScrollStep = -1;
    let frame = 0;

    function updateScrollStep() {
      frame = 0;
      if (!scrollLayout.matches) return;

      const bounds = track.getBoundingClientRect();
      if (bounds.top >= window.innerHeight || bounds.bottom <= 0) return;

      const travel = bounds.height - pin.offsetHeight;
      if (travel <= 0) return;

      const progress = Math.min(1, Math.max(0, -bounds.top / travel));
      const step = Math.min(levels.length - 1, Math.floor(progress * levels.length));
      if (step === previousScrollStep) return;
      previousScrollStep = step;

      // Preserve keyboard selection during a scroll or resize while the group has focus.
      if (controls.querySelector("input:focus-visible")) return;
      levels[step].checked = true;
      announcement.textContent = "";
    }

    function scheduleScrollUpdate() {
      if (!frame && scrollLayout.matches) {
        frame = window.requestAnimationFrame(updateScrollStep);
      }
    }

    function updateScrollLayout() {
      track.toggleAttribute("data-ilab-scroll", scrollLayout.matches);
      previousScrollStep = -1;
      scheduleScrollUpdate();
    }

    controls.addEventListener("change", (event) => {
      const height = Number(event.target.value);
      announcement.textContent = `${height}층, 부피 ${6 * height}세제곱센티미터`;
    });

    window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
    window.addEventListener("resize", scheduleScrollUpdate);
    window.addEventListener("pageshow", scheduleScrollUpdate);
    scrollLayout.addEventListener("change", updateScrollLayout);
    updateScrollLayout();
  }

  function connectRecall() {
    const explore = document.querySelector("#explore.iexplore");
    if (!explore) return;

    const form = explore.querySelector("[data-iexplore-form]");
    const fallback = explore.querySelector("[data-iexplore-fallback]");
    const feedback = form.querySelector("[data-iexplore-feedback]");

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const answer = new FormData(form).get("iexplore-range");
      feedback.textContent = answer === "inclusive"
        ? "맞아요. ‘8 이상’은 8과 8보다 큰 수예요. ‘8 초과’는 8보다 큰 수만 가리켜요."
        : "한 번 더 생각해 보세요. 8보다 큰 수만 고르면 8도 들어갈까요?";
    });
    form.addEventListener("change", () => {
      feedback.textContent = "";
    });

    fallback.hidden = true;
    form.hidden = false;
  }

  connectLab();
  connectRecall();
})();
